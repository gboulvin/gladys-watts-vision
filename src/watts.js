// -----------------------------------------------------------------------------
// Client of the Watts Vision+ cloud API (https://prod-vision.watts.io/api), the
// one used by the Home Assistant integration. Authentication is OAuth2: the user
// provides a refresh token, exchanged here for short-lived access tokens.
//
// The network is injected (`fetchImpl`) so the tests never touch it. The rotated
// refresh token is kept under /data (the only writable volume of the container).
// Tokens are never logged.
// -----------------------------------------------------------------------------

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export const API_BASE_URL = 'https://prod-vision.watts.io/api';
export const TOKEN_FILE = '/data/token.json';
const REQUEST_TIMEOUT_MS = 20_000;
const EXPIRY_MARGIN_MS = 60_000;

export const INTERFACE_THERMOSTAT = 'homeassistant.components.THERMOSTAT';
export const INTERFACE_SWITCH = 'homeassistant.components.SWITCH';

// Mode numbers expected by the `set-mode` endpoint.
export const THERMOSTAT_MODES = {
  Comfort: 1,
  Off: 2,
  Eco: 3,
  Defrost: 4,
  Timer: 5,
  Program: 6,
};

export class WattsError extends Error {}

export function createWattsClient({
  config,
  fetchImpl = globalThis.fetch,
  tokenFile = TOKEN_FILE,
  now = () => Date.now(),
}) {
  let accessToken = null;
  let expiresAt = 0;
  let refreshToken = null;

  async function loadRefreshToken() {
    if (refreshToken) return refreshToken;
    // A rotated token saved earlier wins, unless the user typed a new one.
    try {
      const saved = JSON.parse(await readFile(tokenFile, 'utf8'));
      if (saved.seed === config.refresh_token && saved.refresh_token) {
        refreshToken = saved.refresh_token;
        return refreshToken;
      }
    } catch {
      // No saved token yet.
    }
    refreshToken = config.refresh_token;
    return refreshToken;
  }

  async function saveRefreshToken(token) {
    try {
      await mkdir(dirname(tokenFile), { recursive: true });
      await writeFile(
        tokenFile,
        JSON.stringify({ seed: config.refresh_token, refresh_token: token }),
        {
          mode: 0o600,
        },
      );
    } catch {
      // Not fatal: the configured token is used again at the next start.
    }
  }

  async function getAccessToken() {
    if (accessToken && now() < expiresAt - EXPIRY_MARGIN_MS) return accessToken;
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: await loadRefreshToken(),
      client_id: config.client_id,
    });
    if (config.client_secret) body.set('client_secret', config.client_secret);
    const response = await fetchImpl(config.token_url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new WattsError(`Token refresh refused (HTTP ${response.status})`);
    }
    const data = await response.json();
    if (!data.access_token) throw new WattsError('Token refresh returned no access token');
    accessToken = data.access_token;
    expiresAt = now() + (Number(data.expires_in) || 3600) * 1000;
    if (data.refresh_token && data.refresh_token !== refreshToken) {
      refreshToken = data.refresh_token;
      await saveRefreshToken(refreshToken);
    }
    return accessToken;
  }

  async function request(method, path, { body, query } = {}) {
    const url = new URL(`${API_BASE_URL}${path}`);
    for (const [key, value] of query ?? []) url.searchParams.append(key, value);
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await fetchImpl(url, {
        method,
        headers: {
          Authorization: `Bearer ${await getAccessToken()}`,
          'Content-Type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (response.status === 401 && attempt === 0) {
        accessToken = null; // expired early: refresh once and retry
        continue;
      }
      if (!response.ok) throw new WattsError(`${method} ${path} failed (HTTP ${response.status})`);
      const text = await response.text();
      return text ? JSON.parse(text) : {};
    }
    throw new WattsError(`${method} ${path} unauthorized`);
  }

  const control = (kind, id, action, body) =>
    request(
      'POST',
      `/integrations/home-assistant/control/${kind}/${encodeURIComponent(id)}/${action}`,
      {
        body,
      },
    );

  return {
    /** Every device with its state. */
    async discover() {
      const data = await request('GET', '/integrations/home-assistant/discover');
      const states = new Map((data.deviceStates ?? []).map((s) => [s.deviceId, s]));
      return (data.devices ?? []).map((d) => ({ ...d, ...states.get(d.deviceId) }));
    },
    /** States of the given devices. */
    async report(ids) {
      if (ids.length === 0) return [];
      const data = await request('GET', '/integrations/home-assistant/report', {
        query: ids.map((id) => ['deviceIds', id]),
      });
      return data.deviceStates ?? [];
    },
    setTemperature: (id, targetTemperature) =>
      control('thermostat', id, 'set-temperature', { targetTemperature }),
    setMode: (id, mode) => control('thermostat', id, 'set-mode', { mode }),
    activateTimer: (id, setpoint, durationMinutes) =>
      control('thermostat', id, 'activate-timer', {
        setpoint,
        timerExpiry: Math.floor(now() / 1000) + durationMinutes * 60,
      }),
    setSwitch: (id, isTurnedOn) => control('switch', id, 'change-state', { isTurnedOn }),
  };
}
