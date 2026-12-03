import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, isConfigured } from '../src/config.js';

test('normalizeConfig applies the default refresh interval', () => {
  assert.equal(normalizeConfig().poll_frequency, 60);
});

test('normalizeConfig coerces and bounds the refresh interval', () => {
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.equal(normalizeConfig({ poll_frequency: 5 }).poll_frequency, 60);
  assert.equal(normalizeConfig({ poll_frequency: 99999 }).poll_frequency, 3600);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 60);
});

test('isConfigured needs the token URL, the client ID and the refresh token', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  const ok = { token_url: 'https://x/token', client_id: 'id', refresh_token: 'r' };
  assert.equal(isConfigured(normalizeConfig(ok)), true);
  assert.equal(isConfigured(normalizeConfig({ ...ok, client_id: '  ' })), false);
});
