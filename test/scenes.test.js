import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS } from '../src/actions.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { thermostat } from '../src/devices/thermostat.js';
import { config, fakeClient, livingRoom, readyHub } from './helpers.js';

const idOf = (gladys) => thermostat.externalId(gladys, livingRoom());

test('set_thermostat_mode sends the mode and returns it', async () => {
  const { gladys, hub, client } = await readyHub();
  const out = await SCENE_ACTIONS.set_thermostat_mode(gladys, {
    fields: { device: idOf(gladys), mode: 'Eco' },
    hub,
  });
  assert.deepEqual(out, { mode: 'Eco' });
  assert.deepEqual(client.calls, [['setMode', 'th-1', 3]]);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('set_thermostat_temperature sends the target and refuses out-of-range values', async () => {
  const { gladys, hub, client } = await readyHub();
  const device = idOf(gladys);
  assert.deepEqual(
    await SCENE_ACTIONS.set_thermostat_temperature(gladys, {
      fields: { device, temperature: 22 },
      hub,
    }),
    { temperature: 22 },
  );
  await assert.rejects(
    SCENE_ACTIONS.set_thermostat_temperature(gladys, { fields: { device, temperature: 40 }, hub }),
    /outside/,
  );
  assert.deepEqual(client.calls, [['setTemperature', 'th-1', 22]]);
});

test('activate_timer starts the timer mode', async () => {
  const { gladys, hub, client } = await readyHub();
  const device = idOf(gladys);
  const out = await SCENE_ACTIONS.activate_timer(gladys, {
    fields: { device, temperature: 24, duration: 45 },
    hub,
  });
  assert.deepEqual(out, { temperature: 24, duration: 45 });
  assert.deepEqual(client.calls, [['activateTimer', 'th-1', 24, 45]]);
  assert.equal(hub.get('th-1').thermostatMode, 'Timer');
  await assert.rejects(
    SCENE_ACTIONS.activate_timer(gladys, { fields: { device, temperature: 24, duration: 0 }, hub }),
    /positive/,
  );
});

test('scene actions reject an unknown device or mode', async () => {
  const { gladys, hub } = await readyHub();
  await assert.rejects(
    SCENE_ACTIONS.set_thermostat_mode(gladys, { fields: { device: 'ext:nope', mode: 'Eco' }, hub }),
    /Unknown device/,
  );
  await assert.rejects(
    SCENE_ACTIONS.set_thermostat_mode(gladys, {
      fields: { device: idOf(gladys), mode: 'Turbo' },
      hub,
    }),
    /Unknown mode/,
  );
});

test('refresh_thermostats forces a refresh', async () => {
  const client = fakeClient();
  const { gladys, hub } = await readyHub(client);
  client.reports = [livingRoom()];
  assert.deepEqual(await SCENE_ACTIONS.refresh_thermostats(gladys, { hub, config }), {
    refreshed: true,
    devices: 2,
  });
});

test('test_connection reports the device count, or why it failed', async () => {
  const ok = await ACTIONS.test_connection(null, { config, createClient: () => fakeClient() });
  assert.match(ok.en, /2 device/);
  const failing = await ACTIONS.test_connection(null, {
    config,
    createClient: () => ({
      discover: async () => {
        throw new Error('boom');
      },
    }),
  });
  assert.match(failing.fr, /boom/);
  const empty = await ACTIONS.test_connection(null, { config: { ...config, client_id: '' } });
  assert.ok(empty.de && empty.es);
});
