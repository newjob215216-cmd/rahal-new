import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeGoogleRoute } from './adapters/normalizers/googleWebView.ts';
import { normalizeServerRoute } from './adapters/normalizers/serverMap.ts';
import { normalizeRoute } from './mapDomain.ts';

test('map screen owns navigation through the canonical domain FSM', () => {
  const source = readFileSync(new URL('../app/(tabs)/map.tsx', import.meta.url), 'utf8');
  assert.match(source, /createNavigationSession/);
  assert.match(source, /transitionNavigation/);
  assert.match(source, /normalizeServerRoute/);
  assert.match(source, /normalizeGoogleRoute/);
  assert.match(source, /routeGeneration/);
  assert.match(source, /setNavigationSession\(null\)/);
  assert.match(source, /setLoading\(false\)/);
  assert.match(source, /summary\.origin \?\? summary\.coordinates\[0\]/);
});

test('server and native route boundaries produce canonical routes', () => {
  const server = normalizeServerRoute({
    origin: { latitude: 24, longitude: 46 },
    destination: { latitude: 25, longitude: 47 },
    coordinates: [{ latitude: 24, longitude: 46 }, { latitude: 25, longitude: 47 }],
    distanceMeters: 10,
    durationSeconds: 20,
    provider: 'server',
  } as never);
  const native = normalizeGoogleRoute({
    origin: { latitude: 24, longitude: 46 },
    destination: { latitude: 25, longitude: 47 },
    coordinates: [{ latitude: 24, longitude: 46 }, { latitude: 25, longitude: 47 }],
    distanceMeters: 11,
    durationSeconds: 21,
  });
  assert.ok(server && native);
  const mode = { mode: 'driving', requestedMode: 'motorcycle', source: 'fallback', fallbackReason: 'unsupported' };
  assert.ok(normalizeRoute({ ...server, maneuvers: [], travelMode: mode }));
  assert.ok(normalizeRoute({ ...native, maneuvers: [], travelMode: mode }));
});