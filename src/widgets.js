// -----------------------------------------------------------------------------
// Dashboard widget: heating overview. One status row per thermostat (current
// temperature, target and mode), a row for the account connection and a button
// refreshing everything. Declared in the manifest `widgets`.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { isHeating } from './devices/thermostat.js';
import { typeOf } from './devices/index.js';

const logger = createLogger({ name: 'widgets' });

export const HEATING_OVERVIEW_WIDGET = 'heating_overview';
const ACTIONS = { REFRESH: 'refresh' };
const MAX_ROWS = 9; // a status component holds 10 rows, one is the connection

const fmt = (value) => (typeof value === 'number' ? `${Math.round(value * 10) / 10}°` : '–');
const clip = (text) => String(text).slice(0, 40);

function thermostatRow(watts) {
  const mode = watts.thermostatMode ?? 'Off';
  let color = WIDGET_COLORS.NEUTRAL;
  if (!watts.isOnline) color = WIDGET_COLORS.DANGER;
  else if (isHeating(watts)) color = WIDGET_COLORS.WARNING;
  return {
    label: clip(watts.roomName || watts.deviceName),
    icon: 'thermometer',
    value: clip(
      watts.isOnline
        ? `${fmt(watts.currentTemperature)} → ${fmt(watts.setpoint)} · ${mode}`
        : 'Offline',
    ),
    color,
  };
}

export const WIDGETS = {
  [HEATING_OVERVIEW_WIDGET]: {
    async get(gladys, { config, hub }) {
      logger.debug(`onWidgetGet <- ${HEATING_OVERVIEW_WIDGET}`);
      const thermostats = hub.devices().filter((watts) => typeOf(watts)?.type.key === 'thermostat');
      const connection = isConfigured(config)
        ? {
            value: { en: 'Connected', fr: 'Connecté', de: 'Verbunden', es: 'Conectado' },
            color: WIDGET_COLORS.SUCCESS,
          }
        : {
            value: {
              en: 'Not configured',
              fr: 'Non configuré',
              de: 'Nicht konfiguriert',
              es: 'Sin configurar',
            },
            color: WIDGET_COLORS.WARNING,
          };
      return {
        ttl_seconds: 120,
        components: [
          {
            type: 'status',
            items: [
              {
                label: {
                  en: 'Watts Vision+',
                  fr: 'Watts Vision+',
                  de: 'Watts Vision+',
                  es: 'Watts Vision+',
                },
                icon: 'wifi',
                ...connection,
              },
              ...thermostats.slice(0, MAX_ROWS).map(thermostatRow),
            ],
          },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config, hub }) {
      logger.info(`onWidgetAction <- ${HEATING_OVERVIEW_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await hub.refresh(gladys, config, { force: true });
        return {
          en: 'Thermostats refreshed.',
          fr: 'Thermostats rafraîchis.',
          de: 'Thermostate aktualisiert.',
          es: 'Termostatos actualizados.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
