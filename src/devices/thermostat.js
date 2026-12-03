// -----------------------------------------------------------------------------
// Device type: WATTS THERMOSTAT (one Gladys device per thermostat of the cloud).
// Features: measured temperature (read-only), target temperature and operating
// mode (commands, with feedback).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { THERMOSTAT_MODES } from '../watts.js';

export const DEVICE_TYPE = 'thermostat';
export const FEATURE = { TEMPERATURE: 'temperature', TARGET: 'target', MODE: 'mode' };

const MODE_LABELS = {
  Comfort: 'Comfort',
  Off: 'Off',
  Eco: 'Eco',
  Defrost: 'Defrost',
  Timer: 'Timer',
  Program: 'Program',
};

const unitOf = (watts) =>
  watts.temperatureUnit === '°F' ? DEVICE_FEATURE_UNITS.FAHRENHEIT : DEVICE_FEATURE_UNITS.CELSIUS;

const modeNumber = (name) => THERMOSTAT_MODES[name] ?? THERMOSTAT_MODES.Off;

export function isHeating(watts) {
  return String(watts.hvacAction ?? '').toLowerCase() === 'heating';
}

export const thermostat = {
  key: DEVICE_TYPE,

  /** Platform id -> Gladys device external id (platformId: the cloud device id). */
  externalId(gladys, watts) {
    return gladys.externalIds(DEVICE_TYPE, watts.deviceId).device;
  },

  buildDevice(gladys, watts) {
    const ids = gladys.externalIds(DEVICE_TYPE, watts.deviceId);
    const unit = unitOf(watts);
    const min = Number(watts.minAllowedTemperature ?? 5);
    const max = Number(watts.maxAllowedTemperature ?? 30);
    const modes = watts.availableThermostatModes ?? Object.keys(MODE_LABELS);
    return {
      name: watts.roomName ? `${watts.deviceName} (${watts.roomName})` : watts.deviceName,
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Temperature',
          external_id: ids.feature(FEATURE.TEMPERATURE),
          category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
          unit,
          min: -50,
          max: 100,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Target temperature',
          external_id: ids.feature(FEATURE.TARGET),
          category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
          type: DEVICE_FEATURE_TYPES.THERMOSTAT.TARGET_TEMPERATURE,
          unit,
          min,
          max,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
        {
          name: 'Mode',
          external_id: ids.feature(FEATURE.MODE),
          category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
          type: DEVICE_FEATURE_TYPES.THERMOSTAT.PRESET,
          min: 1,
          max: 6,
          read_only: false,
          has_feedback: true,
          keep_history: true,
          supported_options: modes
            .filter((mode) => THERMOSTAT_MODES[mode] !== undefined)
            .map((mode) => ({ value: THERMOSTAT_MODES[mode], label: MODE_LABELS[mode] })),
        },
      ],
    };
  },

  /** The states to publish: feature external id -> value (null values skipped). */
  states(gladys, watts) {
    const ids = gladys.externalIds(DEVICE_TYPE, watts.deviceId);
    const states = {};
    if (typeof watts.currentTemperature === 'number') {
      states[ids.feature(FEATURE.TEMPERATURE)] = watts.currentTemperature;
    }
    if (typeof watts.setpoint === 'number') states[ids.feature(FEATURE.TARGET)] = watts.setpoint;
    if (watts.thermostatMode) states[ids.feature(FEATURE.MODE)] = modeNumber(watts.thermostatMode);
    return states;
  },

  /** Run a command received on one of the features; resolves the patch of the new state. */
  async command(client, watts, featureKey, value) {
    if (featureKey === FEATURE.TARGET) {
      const target = Number(value);
      if (
        !Number.isFinite(target) ||
        target < watts.minAllowedTemperature ||
        target > watts.maxAllowedTemperature
      ) {
        throw new Error(
          `Temperature ${value} is outside the allowed range (${watts.minAllowedTemperature}-${watts.maxAllowedTemperature})`,
        );
      }
      await client.setTemperature(watts.deviceId, target);
      return { setpoint: target };
    }
    if (featureKey === FEATURE.MODE) {
      const name = Object.keys(THERMOSTAT_MODES).find((key) => THERMOSTAT_MODES[key] === value);
      if (!name) throw new Error(`Unknown thermostat mode ${value}`);
      await client.setMode(watts.deviceId, value);
      return { thermostatMode: name };
    }
    throw new Error(`Feature ${featureKey} is read-only`);
  },
};
