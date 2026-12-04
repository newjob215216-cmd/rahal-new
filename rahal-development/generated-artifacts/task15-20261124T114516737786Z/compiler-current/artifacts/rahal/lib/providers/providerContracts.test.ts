import assert from 'node:assert/strict';
import test from 'node:test';
import type { MapCapabilities, MapFailureState } from './map.ts';
import type { RouteCapabilities, RoutingFailureState } from './routes.ts';
import type { GpsFailureState, NavigationCapabilities, NavigationFailureState } from './navigation.ts';

test('provider capability contracts make support explicit', () => {
  const map: MapCapabilities = {
    rendering: 'supported',
    basemap: 'supported',
    geocode: 'unsupported',
    reverseGeocode: 'unavailable',
    search: 'supported',
  };
  const routes: RouteCapabilities = {
    geometry: 'supported',
    eta: 'supported',
    distance: 'supported',
    turnInstructions: 'unsupported',
    reroute: 'unavailable',
    mapMatching: 'unsupported',
    nearestEndpoint: 'unsupported',
    waypoints: 'supported',
    cancellation: 'supported',
    retry: 'supported',
  };
  const navigation: NavigationCapabilities = {
    gps: 'supported',
    turnInstructions: 'supported',
    reroute: 'supported',
    mapMatching: 'supported',
    nearestEndpoint: 'unsupported',
    waypoints: 'unsupported',
    cancellation: 'supported',
    retry: 'supported',
  };

  assert.equal(map.geocode, 'unsupported');
  assert.equal(map.reverseGeocode, 'unavailable');
  assert.equal(routes.turnInstructions, 'unsupported');
  assert.equal(routes.reroute, 'unavailable');
  assert.equal(navigation.nearestEndpoint, 'unsupported');
});

test('failure states are deterministic and provider-neutral', () => {
  const failures: Array<MapFailureState | RoutingFailureState | NavigationFailureState | GpsFailureState> = [
    { kind: 'basemap', reason: 'unavailable' },
    { kind: 'search', reason: 'error', message: 'provider request failed' },
    { kind: 'routing', reason: 'cancelled' },
    { kind: 'navigation', reason: 'unsupported' },
    { kind: 'gps', reason: 'permission-denied' },
  ];

  assert.deepEqual(failures.map(({ kind, reason }) => `${kind}:${reason}`), [
    'basemap:unavailable',
    'search:error',
    'routing:cancelled',
    'navigation:unsupported',
    'gps:permission-denied',
  ]);
});