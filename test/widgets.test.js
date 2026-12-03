import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { HEATING_OVERVIEW_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { config, fakeClient, livingRoom, readyHub } from './helpers.js';

const widget = WIDGETS[HEATING_OVERVIEW_WIDGET];
const getContent = (gladys, hub, cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg, hub });

test('the overview lists the thermostats and is valid widget content', async () => {
  const { gladys, hub } = await readyHub();
  const content = await getContent(gladys, hub);
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items.length, 2, 'connection + one thermostat (the switch is not listed)');
  assert.match(status.items[1].value, /19\.5° → 21° · Comfort/);
  assert.equal(status.items[1].color, 'warning', 'heating');
});

test('an offline thermostat is flagged, and an unconfigured integration says so', async () => {
  const client = fakeClient([{ ...livingRoom(), isOnline: false }]);
  const { gladys, hub } = await readyHub(client);
  const content = await getContent(gladys, hub, normalizeConfig());
  assert.deepEqual(validateWidgetContent(content), []);
  const items = content.components[0].items;
  assert.equal(items[0].color, 'warning');
  assert.equal(items[1].color, 'danger');
});

test('many thermostats stay within the status budget', async () => {
  const many = Array.from({ length: 15 }, (_, i) => ({ ...livingRoom(), deviceId: `t${i}` }));
  const { gladys, hub } = await readyHub(fakeClient(many));
  assert.deepEqual(validateWidgetContent(await getContent(gladys, hub)), []);
});

test('the refresh button refreshes and answers a short multi-language toast', async () => {
  const client = fakeClient();
  const { gladys, hub } = await readyHub(client);
  client.reports = [{ ...livingRoom(), currentTemperature: 22 }];
  const button = (await getContent(gladys, hub)).components.find((c) => c.type === 'button');
  const message = await widget.action(gladys, {
    actionKey: button.action.key,
    params: {},
    config,
    hub,
  });
  assert.ok(message.en && message.fr && message.de && message.es);
  assert.equal(hub.get('th-1').currentTemperature, 22);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  const { gladys, hub } = await readyHub();
  await assert.rejects(
    widget.action(gladys, { actionKey: 'nope', params: {}, config, hub }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
