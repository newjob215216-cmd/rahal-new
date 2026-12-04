import test from 'node:test';
import assert from 'node:assert/strict';
import { haversineDistanceMeters, normalizeCoordinates, normalizeRoute, resolveTravelMode } from './mapDomain.ts';

test('coordinates and routes are strictly normalized', () => {
  assert.deepEqual(normalizeCoordinates({ latitude: 24, longitude: 46 }), { latitude: 24, longitude: 46 });
  assert.equal(normalizeCoordinates({ latitude: 91, longitude: 46 }), null);
  const route = normalizeRoute({ origin: { latitude: 0, longitude: 0 }, destination: { latitude: 1, longitude: 1 }, coordinates: [{ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 1 }], distanceMeters: 2, durationSeconds: 3, maneuvers: [], travelMode: { mode: 'driving', requestedMode: 'motorcycle', source: 'fallback', fallbackReason: 'unsupported' } });
  assert.equal(route?.travelMode.source, 'fallback');
  assert.equal(normalizeRoute({ ...route, distanceMeters: -1 }), null);
});

test('mode fallback provenance and haversine distance are deterministic', () => {
  assert.deepEqual(resolveTravelMode('motorcycle', ['driving']), { mode: 'driving', requestedMode: 'motorcycle', source: 'fallback', fallbackReason: 'unsupported' });
  assert.ok(Math.abs(haversineDistanceMeters({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 }) - 111195.08) < 1);
});