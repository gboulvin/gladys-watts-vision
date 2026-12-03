// Shared fixtures: a fake cloud client and sample cloud devices.
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { INTERFACE_SWITCH, INTERFACE_THERMOSTAT } from '../src/watts.js';
import { createHub } from '../src/hub.js';
import { normalizeConfig } from '../src/config.js';

export const config = normalizeConfig({
  token_url: 'https://auth.example/token',
  client_id: 'client',
  refresh_token: 'refresh',
});

export const livingRoom = () => ({
  deviceId: 'th-1',
  deviceName: 'Thermostat',
  roomName: 'Living room',
  interface: INTERFACE_THERMOSTAT,
  isOnline: true,
  currentTemperature: 19.5,
  setpoint: 21,
  thermostatMode: 'Comfort',
  hvacAction: 'Heating',
  minAllowedTemperature: 5,
  maxAllowedTemperature: 30,
  temperatureUnit: '°C',
  availableThermostatModes: ['Comfort', 'Off', 'Eco', 'Defrost', 'Timer', 'Program'],
});

export const heater = () => ({
  deviceId: 'sw-1',
  deviceName: 'Heater',
  interface: INTERFACE_SWITCH,
  isOnline: true,
  isTurnedOn: false,
});

/** A client recording its calls; `reports` is what the next report() returns. */
export function fakeClient(devices = [livingRoom(), heater()]) {
  const client = {
    calls: [],
    devices,
    reports: [],
    discover: async () => client.devices,
    report: async () => client.reports,
    setTemperature: async (...args) => client.calls.push(['setTemperature', ...args]),
    setMode: async (...args) => client.calls.push(['setMode', ...args]),
    activateTimer: async (...args) => client.calls.push(['activateTimer', ...args]),
    setSwitch: async (...args) => client.calls.push(['setSwitch', ...args]),
  };
  return client;
}

export async function readyHub(client = fakeClient(), time = { t: 1_000_000 }) {
  const gladys = createFakeGladys();
  const hub = createHub({ now: () => time.t });
  hub.setClient(client);
  await hub.discover();
  return { gladys, hub, client, time };
}
