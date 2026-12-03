// -----------------------------------------------------------------------------
// Device type: WATTS SWITCH (a BT-WR02-RF receiver paired as a standalone switch).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'switch';
export const FEATURE = { ON_OFF: 'on-off' };

export const switchDevice = {
  key: DEVICE_TYPE,

  externalId(gladys, watts) {
    return gladys.externalIds(DEVICE_TYPE, watts.deviceId).device;
  },

  buildDevice(gladys, watts) {
    const ids = gladys.externalIds(DEVICE_TYPE, watts.deviceId);
    return {
      name: watts.roomName ? `${watts.deviceName} (${watts.roomName})` : watts.deviceName,
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'On/Off',
          external_id: ids.feature(FEATURE.ON_OFF),
          category: DEVICE_FEATURE_CATEGORIES.SWITCH,
          type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          min: 0,
          max: 1,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
      ],
    };
  },

  states(gladys, watts) {
    const ids = gladys.externalIds(DEVICE_TYPE, watts.deviceId);
    return { [ids.feature(FEATURE.ON_OFF)]: watts.isTurnedOn ? 1 : 0 };
  },

  async command(client, watts, featureKey, value) {
    if (featureKey !== FEATURE.ON_OFF) throw new Error(`Feature ${featureKey} is read-only`);
    await client.setSwitch(watts.deviceId, value === 1);
    return { isTurnedOn: value === 1 };
  },
};
