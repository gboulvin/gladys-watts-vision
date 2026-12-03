import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createWattsClient, WattsError } from '../src/watts.js';
import { config } from './helpers.js';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

async function setup(handler) {
  const dir = await mkdtemp(join(tmpdir(), 'watts-'));
  const requests = [];
  const fetchImpl = async (url, init) => {
    requests.push({ url: String(url), init });
    return handler(String(url), init, requests);
  };
  const tokenFile = join(dir, 'token.json');
  return { requests, tokenFile, client: createWattsClient({ config, fetchImpl, tokenFile }) };
}

const tokenOrApi = (api) => (url) =>
  url === config.token_url
    ? json({ access_token: 'access-1', expires_in: 3600, refresh_token: 'refresh-2' })
    : api(url);

test('discover merges the states into the devices, with a bearer token', async () => {
  const { client, requests } = await setup(
    tokenOrApi(() =>
      json({
        devices: [{ deviceId: 'a', deviceName: 'A' }],
        deviceStates: [{ deviceId: 'a', setpoint: 20 }],
      }),
    ),
  );
  assert.deepEqual(await client.discover(), [{ deviceId: 'a', deviceName: 'A', setpoint: 20 }]);
  assert.equal(requests[1].init.headers.Authorization, 'Bearer access-1');
  assert.match(requests[1].url, /\/integrations\/home-assistant\/discover$/);
});

test('the rotated refresh token is saved, and the access token reused', async () => {
  const { client, requests, tokenFile } = await setup(tokenOrApi(() => json({ devices: [] })));
  await client.discover();
  await client.discover();
  assert.equal(requests.filter((r) => r.url === config.token_url).length, 1);
  const saved = JSON.parse(await readFile(tokenFile, 'utf8'));
  assert.equal(saved.refresh_token, 'refresh-2');
});

test('a 401 refreshes the token once and retries', async () => {
  let calls = 0;
  const { client, requests } = await setup(
    tokenOrApi(() => (++calls === 1 ? json({}, 401) : json({ devices: [] }))),
  );
  assert.deepEqual(await client.discover(), []);
  assert.equal(requests.filter((r) => r.url === config.token_url).length, 2);
});

test('a refused token or an API error throws a WattsError', async () => {
  const refused = await setup(() => json({}, 400));
  await assert.rejects(refused.client.discover(), WattsError);
  const broken = await setup(tokenOrApi(() => json({}, 500)));
  await assert.rejects(broken.client.discover(), /HTTP 500/);
});

test('commands post the expected bodies', async () => {
  const { client, requests } = await setup(tokenOrApi(() => json({})));
  await client.setTemperature('a b', 21);
  await client.setMode('a', 3);
  await client.setSwitch('a', true);
  await client.activateTimer('a', 22, 30);
  const posts = requests.filter((r) => r.init.method === 'POST' && r.url !== config.token_url);
  assert.match(posts[0].url, /thermostat\/a%20b\/set-temperature$/);
  assert.deepEqual(JSON.parse(posts[0].init.body), { targetTemperature: 21 });
  assert.deepEqual(JSON.parse(posts[1].init.body), { mode: 3 });
  assert.deepEqual(JSON.parse(posts[2].init.body), { isTurnedOn: true });
  const timer = JSON.parse(posts[3].init.body);
  assert.equal(timer.setpoint, 22);
  assert.ok(timer.timerExpiry > Date.now() / 1000 + 29 * 60);
});

test('report sends one deviceIds parameter per device, and none without devices', async () => {
  const { client, requests } = await setup(
    tokenOrApi(() => json({ deviceStates: [{ deviceId: 'a' }] })),
  );
  assert.deepEqual(await client.report([]), []);
  assert.equal(requests.length, 0);
  await client.report(['a', 'b']);
  assert.match(requests[1].url, /deviceIds=a&deviceIds=b$/);
});
