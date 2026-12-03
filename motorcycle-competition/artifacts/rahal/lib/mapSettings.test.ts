import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MAP_SETTINGS, MAP_SPEED_MODE_THRESHOLD_KMH, MAX_MAP_SPEED_MODE_THRESHOLD_KMH, MIN_MAP_SPEED_MODE_THRESHOLD_KMH, resolveMapSettings } from './mapSettings.ts';
import { normalizeGooglePlace, normalizeGooglePlaces, normalizeGoogleRoute } from './adapters/normalizers/googleWebView.ts';
import { normalizeServerPlace, normalizeServerRoute } from './adapters/normalizers/serverMap.ts';
import { fallbackPlaceLabel } from './providers/places.ts';
import { geoJsonBounds, getMapRenderer } from './mapRenderer.ts';

test('map settings use conservative defaults and never enable unsupported features', () => {
  const settings = resolveMapSettings();
  assert.equal(settings.speedModeThresholdKmh, MAP_SPEED_MODE_THRESHOLD_KMH);
  assert.deepEqual(settings, DEFAULT_MAP_SETTINGS);
  assert.equal(resolveMapSettings({ traffic: 'unsupported' }).traffic, 'unsupported');
  assert.equal(resolveMapSettings({ voiceGuidance: 'unavailable' }).voiceGuidance, 'unsupported');
});

test('MapLibre is explicitly opt-in and GeoJSON bounds are deterministic', () => {
  assert.equal(getMapRenderer(), 'raster');
  assert.equal(getMapRenderer('maplibre'), 'maplibre');
  assert.equal(getMapRenderer('MAPLIBRE'), 'raster');
  assert.deepEqual(geoJsonBounds([{ latitude: 24, longitude: 46 }, { latitude: 25, longitude: 47 }]), [[46, 24], [47, 25]]);
  assert.equal(geoJsonBounds([{ latitude: 99, longitude: 47 }]), null);
});

test('map speed threshold is bounded deterministically', () => {
  assert.equal(resolveMapSettings({ speedModeThresholdKmh: 0 }).speedModeThresholdKmh, MIN_MAP_SPEED_MODE_THRESHOLD_KMH);
  assert.equal(resolveMapSettings({ speedModeThresholdKmh: 999 }).speedModeThresholdKmh, MAX_MAP_SPEED_MODE_THRESHOLD_KMH);
  assert.equal(resolveMapSettings({ speedModeThresholdKmh: Number.NaN }).speedModeThresholdKmh, MAP_SPEED_MODE_THRESHOLD_KMH);
});

test('Google place normalizer supplies stable provider ids and rejects incomplete places', () => {
  const place = normalizeGooglePlace({
    place_id: 'abc', name: '  Workshop  ',
    geometry: { location: { lat: 24.7, lng: 46.7 } },
    formatted_address: 'Riyadh', types: ['car_repair'],
  });
  assert.deepEqual(place, {
    id: 'google:abc', name: 'Workshop', latitude: 24.7, longitude: 46.7,
    address: 'Riyadh', phone: null, website: null, category: 'car_repair', source: 'google_places',
  });
  assert.deepEqual(normalizeGooglePlaces([{ place_id: 'missing-name', latitude: 24, longitude: 46 }, { place_id: 'ok', name: 'Cafe', latitude: 24, longitude: 46 }]), [
    { id: 'google:missing-name', name: 'Unnamed place', latitude: 24, longitude: 46, address: null, phone: null, website: null, category: undefined, source: 'google_places' },
    { id: 'google:ok', name: 'Cafe', latitude: 24, longitude: 46, address: null, phone: null, website: null, category: undefined, source: 'google_places' },
  ]);
});

test('place labels have a deterministic fallback', () => {
  assert.equal(fallbackPlaceLabel('  Garage  '), 'Garage');
  assert.equal(fallbackPlaceLabel(''), 'Unnamed place');
  assert.equal(fallbackPlaceLabel(undefined), 'Unnamed place');
});

test('Google route normalizer retains coordinates and marks unsupported options', () => {
  const route = normalizeGoogleRoute({
    distanceMeters: 1000, durationSeconds: 120,
    coordinates: [{ lat: 1, lng: 2 }, { latitude: 3, longitude: 4 }],
  }, { origin: { latitude: 1, longitude: 2 }, destination: { latitude: 3, longitude: 4 } });
  assert.equal(route?.provider, 'google_webview');
  assert.equal(route?.options.traffic, 'unsupported');
  assert.equal(route?.coordinates.length, 2);
});

test('server normalizers preserve generated API values and fallback source labels', () => {
  const place = normalizeServerPlace({ id: 'p', name: 'Station', latitude: 1, longitude: 2 });
  assert.equal(place?.source, 'server');
  assert.equal(normalizeServerPlace({ id: '', name: 'bad', latitude: 1, longitude: 2 }), null);
  const route = normalizeServerRoute({
    origin: { latitude: 1, longitude: 2 }, destination: { latitude: 3, longitude: 4 },
    distanceMeters: 10, durationSeconds: 5, coordinates: [{ latitude: 1, longitude: 2 }, { latitude: 3, longitude: 4 }],
    provider: 'server', metadata: { attribution: 'x', tileUrlTemplate: 'x', tileKind: 'raster', providerStack: 'osm', providers: { search: 'search', nearby: 'nearby', routing: 'routing', guidance: 'none' }, availability: { search: true, nearby: true, routing: true, tiles: true }, capabilities: { forwardGeocoding: true, reverseGeocoding: true, waypoints: false, nearestSuitableEndpoint: false, turnInstructions: false, cancellation: false } },
  });
  assert.equal(route?.provider, 'server');
  assert.equal(route?.options.avoidTolls, 'unsupported');
});