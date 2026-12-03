import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices, resolveFeature } from '../src/devices/index.js';
import { thermostat } from '../src/devices/thermostat.js';
import { TRIGGERS } from '../src/hub.js';
import { fakeClient, heater, livingRoom, readyHub, config } from './helpers.js';

const gladys = createFakeGladys();

test('Gladys accepts the discovery payload (one device per supported cloud device)', async () => {
  const fresh = createFakeGladys();
  const devices = buildDiscoveredDevices(fresh, [
    livingRoom(),
    heater(),
    { deviceId: 'x', interface: 'unknown' },
  ]);
  await fresh.publishDiscoveredDevices(devices);
  assert.equal(fresh.fake.discoveredDevices.length, 2);
});

test('every feature carries the columns Gladys needs to create it', () => {
  for (const device of buildDiscoveredDevices(gladys, [livingRoom(), heater()])) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name, `${where}: name`);
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), `${where}: range`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the thermostat takes its range, unit and name from the cloud', () => {
  const device = thermostat.buildDevice(gladys, {
    ...livingRoom(),
    temperatureUnit: '°F',
    minAllowedTemperature: 7,
  });
  assert.equal(device.name, 'Thermostat (Living room)');
  const target = device.features.find((f) => f.name === 'Target temperature');
  assert.equal(target.min, 7);
  assert.equal(target.unit, 'fahrenheit');
  const mode = device.features.find((f) => f.name === 'Mode');
  assert.equal(mode.supported_options.length, 6);
});

test('external ids derive from the cloud device id, not from its name', () => {
  const a = thermostat.externalId(gladys, livingRoom());
  const b = thermostat.externalId(gladys, { ...livingRoom(), deviceName: 'Renamed' });
  assert.equal(a, b);
});

test('refresh publishes the states of every device, and is throttled by the interval', async () => {
  const client = fakeClient();
  const { gladys: g, hub, time } = await readyHub(client);
  client.reports = [
    { ...livingRoom(), currentTemperature: 20 },
    { ...heater(), isTurnedOn: true },
  ];
  assert.equal(await hub.refresh(g, config), false, 'discovery just ran: not due');
  time.t += 61_000;
  assert.equal(await hub.refresh(g, config), true);
  const published = Object.fromEntries(
    g.fake.states.map((s) => [s.device_feature_external_id, s.state]),
  );
  assert.ok(Object.values(published).includes(20));
  assert.ok(Object.values(published).includes(1));
  assert.equal(await hub.refresh(g, config), false, 'a second poll in the same tick is skipped');
});

test('onSetValue reaches the cloud and publishes the new state without any trigger', async () => {
  const { gladys: g, hub, client } = await readyHub();
  const ids = g.externalIds('thermostat', 'th-1');
  await hub.setValue(g, { external_id: ids.feature('target') }, 23);
  await hub.setValue(g, { external_id: ids.feature('mode') }, 3);
  await hub.setValue(g, { external_id: g.externalIds('switch', 'sw-1').feature('on-off') }, 1);
  assert.deepEqual(client.calls, [
    ['setTemperature', 'th-1', 23],
    ['setMode', 'th-1', 3],
    ['setSwitch', 'sw-1', true],
  ]);
  assert.equal(hub.get('th-1').setpoint, 23);
  assert.equal(hub.get('th-1').thermostatMode, 'Eco');
  assert.equal(g.fake.sceneEvents.length, 0, 'a command never fires a trigger');
});

test('invalid commands are refused before reaching the cloud', async () => {
  const { gladys: g, hub, client } = await readyHub();
  const ids = g.externalIds('thermostat', 'th-1');
  await assert.rejects(hub.setValue(g, { external_id: ids.feature('target') }, 99), /outside/);
  await assert.rejects(
    hub.setValue(g, { external_id: ids.feature('temperature') }, 20),
    /read-only/,
  );
  await assert.rejects(hub.setValue(g, { external_id: 'ext:nope' }, 1), /No command handler/);
  assert.deepEqual(client.calls, []);
  assert.equal(resolveFeature(g, hub.devices(), { external_id: 'ext:nope' }), undefined);
});

test('a refresh fires the triggers for what changed, not for the first read', async () => {
  const client = fakeClient();
  const { gladys: g, hub, time } = await readyHub(client);
  client.reports = [
    { ...livingRoom(), thermostatMode: 'Eco', hvacAction: 'Idle', isOnline: false },
    heater(),
  ];
  time.t += 61_000;
  await hub.refresh(g, config);
  const keys = g.fake.sceneEvents.map((e) => e.key).sort();
  assert.deepEqual(
    keys,
    [TRIGGERS.AVAILABILITY_CHANGED, TRIGGERS.HEATING_CHANGED, TRIGGERS.MODE_CHANGED].sort(),
  );
  const mode = g.fake.sceneEvents.find((e) => e.key === TRIGGERS.MODE_CHANGED).data;
  assert.equal(mode.mode, 'Eco');
  assert.equal(mode.previous_mode, 'Comfort');
  assert.equal(mode.device, thermostat.externalId(g, livingRoom()));

  const before = g.fake.sceneEvents.length;
  time.t += 61_000;
  await hub.refresh(g, config);
  assert.equal(g.fake.sceneEvents.length, before, 'unchanged: nothing fired');
});
