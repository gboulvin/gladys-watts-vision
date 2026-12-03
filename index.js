// -----------------------------------------------------------------------------
// Entry point of the Watts Vision+ integration. SDK wiring only: the handlers
// are registered BEFORE connect(); the work lives in src/.
//
// The Gladys supervisor provides GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN
// and GLADYS_INTEGRATION_SELECTOR: `new GladysIntegration()` reads them.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { ACTIONS } from './src/actions.js';
import { isConfigured, normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices } from './src/devices/index.js';
import { createHub } from './src/hub.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { createWattsClient } from './src/watts.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const hub = createHub();
let config = normalizeConfig();

// (Re)build the cloud client from the config, list the devices and publish them.
// publishDiscoveredDevices is idempotent (upsert by external_id).
async function syncFromCloud() {
  if (!isConfigured(config)) {
    hub.setClient(null);
    await gladys.setConnectionStatus(false, {
      en: 'Fill in the OAuth2 settings in the configuration.',
      fr: 'Renseignez les paramètres OAuth2 dans la configuration.',
      de: 'Tragen Sie die OAuth2-Einstellungen in der Konfiguration ein.',
      es: 'Rellene los ajustes OAuth2 en la configuración.',
    });
    return;
  }
  hub.setClient(createWattsClient({ config }));
  try {
    const devices = await hub.discover();
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, devices));
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('Watts cloud discovery failed', err);
    await gladys.setConnectionStatus(false, {
      en: 'Cannot reach the Watts cloud: check the OAuth2 settings.',
      fr: 'Le cloud Watts est injoignable : vérifiez les paramètres OAuth2.',
      de: 'Watts-Cloud nicht erreichbar: Prüfen Sie die OAuth2-Einstellungen.',
      es: 'No se puede acceder a la nube de Watts: revise los ajustes OAuth2.',
    });
  }
  refreshWidgets(gladys);
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  if (isConfigured(config) && !hub.hasClient()) hub.setClient(createWattsClient({ config }));
  const devices = hub.hasClient() ? await hub.discover() : [];
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, devices));
});

gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  await hub.setValue(gladys, feature, value);
});

// Gladys polls once a minute; the hub refreshes all devices at the user's pace.
gladys.onPoll(async () => {
  try {
    await hub.refresh(gladys, config);
  } catch (err) {
    logger.warn(`Refresh failed: ${err.message}`);
    throw err;
  }
});

for (const [actionKey, handler] of Object.entries(ACTIONS)) {
  gladys.onAction(actionKey, () => handler(gladys, { config }));
}

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config, hub }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config, hub }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config, hub }),
    );
  }
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await syncFromCloud();
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await syncFromCloud();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, siehe Logs der Integration.',
        es: 'Falló la inicialización, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Watts Vision+ integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
