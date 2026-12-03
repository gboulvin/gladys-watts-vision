// -----------------------------------------------------------------------------
// Device registry: the two kinds of Watts device, told apart by the `interface`
// the cloud reports.
// -----------------------------------------------------------------------------

import { INTERFACE_SWITCH, INTERFACE_THERMOSTAT } from '../watts.js';
import { thermostat, FEATURE as THERMOSTAT_FEATURE } from './thermostat.js';
import { switchDevice, FEATURE as SWITCH_FEATURE } from './switchDevice.js';

export const DEVICE_TYPES = [
  { type: thermostat, interface: INTERFACE_THERMOSTAT, features: THERMOSTAT_FEATURE },
  { type: switchDevice, interface: INTERFACE_SWITCH, features: SWITCH_FEATURE },
];

/** The device type handling a cloud device, or undefined (unsupported hardware). */
export function typeOf(watts) {
  return DEVICE_TYPES.find((entry) => entry.interface === watts.interface);
}

/** Discovery payload for Gladys. */
export function buildDiscoveredDevices(gladys, wattsDevices) {
  return wattsDevices.flatMap((watts) => {
    const entry = typeOf(watts);
    return entry ? [entry.type.buildDevice(gladys, watts)] : [];
  });
}

/** Find the cloud device and the feature key targeted by a Gladys feature. */
export function resolveFeature(gladys, wattsDevices, feature) {
  for (const watts of wattsDevices) {
    const entry = typeOf(watts);
    if (!entry) continue;
    const ids = gladys.externalIds(entry.type.key, watts.deviceId);
    const featureKey = Object.values(entry.features).find(
      (key) => ids.feature(key) === feature.external_id,
    );
    if (featureKey) return { watts, entry, featureKey };
  }
  return undefined;
}
