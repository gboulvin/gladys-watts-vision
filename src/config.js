// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. This module only provides defaults and normalizes the received
// object, so the rest of the code never has to deal with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  // Seconds between two refreshes of the thermostats. Gladys polls at most once
  // a minute: slower intervals are applied by skipping polls (see src/hub.js).
  poll_frequency: 60,
};

const text = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    token_url: text(raw.token_url),
    client_id: text(raw.client_id),
    client_secret: text(raw.client_secret),
    refresh_token: text(raw.refresh_token),
    poll_frequency: Number.isFinite(poll) ? Math.min(3600, Math.max(60, poll)) : 60,
  };
}

/** True when the OAuth2 settings needed to reach the Watts cloud are filled in. */
export function isConfigured(config) {
  return Boolean(config.token_url && config.client_id && config.refresh_token);
}
