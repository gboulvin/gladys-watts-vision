// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Declared in the
// manifest `scene_actions` and handled here by key. The `device` fields hold the
// Gladys device external_id (`"source": "devices"`).
//
// Scene TRIGGERS are fired by the hub (src/hub.js) when a refresh sees a change.
// A command never fires a trigger itself: a scene would loop through us.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { THERMOSTAT_MODES } from './watts.js';
import { typeOf } from './devices/index.js';

const logger = createLogger({ name: 'scenes' });

/** Cloud device behind a Gladys device external id. */
export function findWatts(gladys, hub, externalId) {
  const watts = hub.devices().find((candidate) => {
    const entry = typeOf(candidate);
    return entry && entry.type.externalId(gladys, candidate) === externalId;
  });
  if (!watts) throw new Error(`Unknown device ${externalId}`);
  return watts;
}

export const SCENE_ACTIONS = {
  async set_thermostat_mode(gladys, { fields, hub }) {
    const mode = THERMOSTAT_MODES[fields.mode];
    if (mode === undefined) throw new Error(`Unknown mode ${fields.mode}`);
    const watts = findWatts(gladys, hub, fields.device);
    logger.info(`Scene action set_thermostat_mode <- ${watts.deviceId} ${fields.mode}`);
    await hub.command(gladys, watts.deviceId, 'mode', mode);
    return { mode: fields.mode };
  },

  async set_thermostat_temperature(gladys, { fields, hub }) {
    const watts = findWatts(gladys, hub, fields.device);
    const temperature = Number(fields.temperature);
    logger.info(`Scene action set_thermostat_temperature <- ${watts.deviceId}`);
    await hub.command(gladys, watts.deviceId, 'target', temperature);
    return { temperature };
  },

  async activate_timer(gladys, { fields, hub }) {
    const watts = findWatts(gladys, hub, fields.device);
    const temperature = Number(fields.temperature);
    const minutes = Number(fields.duration);
    logger.info(`Scene action activate_timer <- ${watts.deviceId}`);
    await hub.activateTimer(gladys, watts.deviceId, temperature, minutes);
    return { temperature, duration: minutes };
  },

  async refresh_thermostats(gladys, { hub, config }) {
    const refreshed = await hub.refresh(gladys, config, { force: true });
    return { refreshed, devices: hub.devices().length };
  },
};
