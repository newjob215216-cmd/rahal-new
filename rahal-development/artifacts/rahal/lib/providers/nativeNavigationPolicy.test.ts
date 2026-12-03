import assert from 'node:assert/strict';
import test from 'node:test';
import { applyNativeMetrics, chooseRouteByMetrics, classifyNativeRouteStatus, flattenNativeSegments, resolveNativeRouteMode } from './nativeNavigationPolicy.ts';

test('only NO_ROUTE_FOUND permits two-wheeler fallback', () => {
  assert.deepEqual(classifyNativeRouteStatus('NO_ROUTE_FOUND'), { ok: true, fallback: true, reason: 'unavailable' });
  for (const status of ['NETWORK_ERROR', 'QUOTA_CHECK_FAILED', 'ROUTE_CANCELED', 'UNKNOWN'] as const) {
    assert.deepEqual(classifyNativeRouteStatus(status), { ok: false, reason: status });
  }
  assert.deepEqual(resolveNativeRouteMode(true).fallbackReason, 'unavailable');
});

test('native segments reject invalid points and dedupe boundaries', () => {
  assert.deepEqual(flattenNativeSegments([
    { segmentLatLngList: [{ lat: 1, lng: 2 }, { lat: 1, lng: 2 }] },
    { segmentLatLngList: [{ lat: 1, lng: 2 }, { lat: 3, lng: 4 }] },
  ]), [{ latitude: 1, longitude: 2 }, { latitude: 3, longitude: 4 }]);
  assert.equal(flattenNativeSegments([{ segmentLatLngList: [{ lat: 1, lng: 2 }] }]), null);
  assert.equal(flattenNativeSegments([{ segmentLatLngList: [{ lat: 1, lng: 2 }, { lat: 99, lng: 2 }] }]), null);
});

test('provider-managed pending route accepts canonical metrics', () => {
  const route = {
    origin: { latitude: 1, longitude: 2 }, destination: { latitude: 3, longitude: 4 },
    coordinates: [], distanceMeters: 0, durationSeconds: 0, maneuvers: [],
    travelMode: resolveNativeRouteMode(false), providerManaged: true, metricsPending: true,
  } as any;
  assert.deepEqual(applyNativeMetrics(route, 120, 30), { ...route, distanceMeters: 120, durationSeconds: 30, metricsPending: false });
});

test('endpoint comparison prefers road distance, then duration, and rejects unavailable metrics', () => {
  const start = { id: 'start' };
  const end = { id: 'end' };
  assert.deepEqual(chooseRouteByMetrics([
    { endpoint: start, value: { distanceMeters: 1200, durationSeconds: 60 } },
    { endpoint: end, value: { distanceMeters: 900, durationSeconds: 90 } },
  ]), end);
  assert.deepEqual(chooseRouteByMetrics([
    { endpoint: start, value: { distanceMeters: 900, durationSeconds: 60 } },
    { endpoint: end, value: { distanceMeters: 900, durationSeconds: 40 } },
  ]), end);
  assert.equal(chooseRouteByMetrics([{ endpoint: start, value: { distanceMeters: NaN, durationSeconds: 1 } }]), null);
});