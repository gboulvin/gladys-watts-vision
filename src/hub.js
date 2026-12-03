// -----------------------------------------------------------------------------
// The hub keeps the last known state of every Watts device, refreshes it from
// the cloud, publishes it to Gladys and fires the scene triggers when something
// changed. One cloud request refreshes all the devices, whichever one Gladys
// polls, so N thermostats cost one request per interval.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { isHeating } from './devices/thermostat.js';
import { resolveFeature, typeOf } from './devices/index.js';
import { isConfigured } from './config.js';

const logger = createLogger({ name: 'hub' });

// Gladys' poll ticks drift by a few milliseconds: a refresh due within the
// next half-minute runs now.
const POLL_TOLERANCE_MS = 30_000;
const STATE_HEARTBEAT_MS = 30 * 60 * 1000;

export const TRIGGERS = {
  MODE_CHANGED: 'thermostat_mode_changed',
  HEATING_CHANGED: 'thermostat_heating_changed',
  AVAILABILITY_CHANGED: 'device_availability_changed',
};

export const SCENE_TRIGGER_KEYS = Object.values(TRIGGERS);

export function createHub({ now = () => Date.now() } = {}) {
  let client = null;
  let devices = new Map(); // cloud device id -> last known cloud device
  let lastRefresh = 0;
  let inflight = null;

  const list = () => [...devices.values()];

  function events(gladys, previous, next) {
    const out = [];
    if (!previous) return out; // first sight of a device: nothing "changed"
    const entry = typeOf(next);
    if (!entry) return out;
    // `device` is the Gladys external id: it is what the scene filter compares.
    const base = { device: entry.type.externalId(gladys, next), name: next.deviceName };
    if (Boolean(previous.isOnline) !== Boolean(next.isOnline)) {
      out.push([
        TRIGGERS.AVAILABILITY_CHANGED,
        { ...base, status: next.isOnline ? 'online' : 'offline' },
      ]);
    }
    if (previous.thermostatMode !== next.thermostatMode && next.thermostatMode !== undefined) {
      out.push([
        TRIGGERS.MODE_CHANGED,
        { ...base, mode: next.thermostatMode, previous_mode: previous.thermostatMode ?? '' },
      ]);
    }
    if (entry.type.key === 'thermostat' && isHeating(previous) !== isHeating(next)) {
      out.push([
        TRIGGERS.HEATING_CHANGED,
        { ...base, state: isHeating(next) ? 'heating' : 'idle' },
      ]);
    }
    return out;
  }

  async function publishStates(gladys, watts) {
    const entry = typeOf(watts);
    if (!entry) return;
    const states = Object.entries(entry.type.states(gladys, watts)).map(([id, state]) => ({
      device_feature_external_id: id,
      state,
    }));
    if (states.length > 0)
      await gladys.publishChangedStates(states, { heartbeat: STATE_HEARTBEAT_MS });
  }

  return {
    setClient(newClient) {
      client = newClient;
      devices = new Map();
      lastRefresh = 0;
    },
    hasClient: () => client !== null,
    devices: list,
    get: (id) => devices.get(id),

    /** Full discovery: the list of devices of the account, with their states. */
    async discover() {
      if (!client) throw new Error('Not configured');
      const found = await client.discover();
      devices = new Map(found.filter((d) => d.deviceId).map((d) => [d.deviceId, d]));
      lastRefresh = now();
      return list();
    },

    /**
     * Refresh the states of every known device (one request), publish them and
     * fire the scene triggers for what changed. `force` skips the interval.
     */
    async refresh(gladys, config, { force = false } = {}) {
      if (!client || !isConfigured(config)) return false;
      if (
        !force &&
        lastRefresh &&
        now() - lastRefresh < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
      ) {
        return false;
      }
      if (inflight) return inflight;
      inflight = (async () => {
        try {
          const reports = await client.report([...devices.keys()]);
          lastRefresh = now();
          const fired = [];
          for (const report of reports) {
            const previous = devices.get(report.deviceId);
            const next = { ...previous, ...report };
            devices.set(report.deviceId, next);
            fired.push(...events(gladys, previous, next));
            await publishStates(gladys, next);
          }
          for (const [key, data] of fired) {
            await gladys
              .publishSceneEvent(key, data)
              .catch((err) => logger.warn(`Trigger ${key} failed: ${err.message}`));
          }
          return true;
        } finally {
          inflight = null;
        }
      })();
      return inflight;
    },

    /**
     * Run a command. The cache and the state are updated silently, with NO scene
     * trigger: a scene reacting to its own command would loop.
     */
    async command(gladys, deviceId, featureKey, value) {
      const watts = devices.get(deviceId);
      const entry = watts && typeOf(watts);
      if (!entry) throw new Error(`Unknown device ${deviceId}`);
      const patch = await entry.type.command(client, watts, featureKey, value);
      const next = { ...watts, ...patch };
      devices.set(deviceId, next);
      await publishStates(gladys, next);
      return next;
    },

    /** Timer mode: hold `setpoint` for `minutes`, then go back to the schedule. */
    async activateTimer(gladys, deviceId, setpoint, minutes) {
      const watts = devices.get(deviceId);
      if (!watts || typeOf(watts)?.type.key !== 'thermostat') {
        throw new Error(`${deviceId} is not a thermostat`);
      }
      if (!(minutes > 0)) throw new Error('The timer duration must be positive');
      if (setpoint < watts.minAllowedTemperature || setpoint > watts.maxAllowedTemperature) {
        throw new Error(
          `Temperature ${setpoint} is outside the allowed range (${watts.minAllowedTemperature}-${watts.maxAllowedTemperature})`,
        );
      }
      await client.activateTimer(deviceId, setpoint, minutes);
      const next = { ...watts, setpoint, thermostatMode: 'Timer' };
      devices.set(deviceId, next);
      await publishStates(gladys, next);
      return next;
    },

    /** Command received from Gladys on a feature. */
    async setValue(gladys, feature, value) {
      const found = resolveFeature(gladys, list(), feature);
      if (!found) throw new Error(`No command handler for ${feature.external_id}`);
      await this.command(gladys, found.watts.deviceId, found.featureKey, value);
    },
  };
}
