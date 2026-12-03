// -----------------------------------------------------------------------------
// Manifest actions: buttons of the Configuration screen.
// -----------------------------------------------------------------------------

import { isConfigured } from './config.js';
import { createWattsClient } from './watts.js';

export const ACTIONS = {
  /** Try the OAuth2 settings against the cloud and count the devices found. */
  async test_connection(gladys, { config, createClient = createWattsClient }) {
    if (!isConfigured(config)) {
      return {
        en: 'Fill in and save the token URL, client ID and refresh token first.',
        fr: "Renseignez et enregistrez d'abord l'URL du jeton, l'identifiant client et le jeton de rafraîchissement.",
        de: 'Tragen Sie zuerst Token-URL, Client-ID und Refresh-Token ein und speichern Sie.',
        es: 'Rellene y guarde primero la URL del token, el ID de cliente y el token de actualización.',
      };
    }
    try {
      const found = await createClient({ config }).discover();
      const count = found.length;
      return {
        en: `Connected: ${count} device(s) found.`,
        fr: `Connecté : ${count} appareil(s) trouvé(s).`,
        de: `Verbunden: ${count} Gerät(e) gefunden.`,
        es: `Conectado: ${count} dispositivo(s) encontrado(s).`,
      };
    } catch (err) {
      return {
        en: `Connection failed: ${err.message}`,
        fr: `Échec de la connexion : ${err.message}`,
        de: `Verbindung fehlgeschlagen: ${err.message}`,
        es: `Error de conexión: ${err.message}`,
      };
    }
  },
};
