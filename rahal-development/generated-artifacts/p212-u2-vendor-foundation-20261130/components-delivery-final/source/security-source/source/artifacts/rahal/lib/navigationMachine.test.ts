import test from 'node:test';
import assert from 'node:assert/strict';
import { createNavigationSession, transitionNavigation } from './navigationMachine.ts';
import type { Place, Route } from './mapDomain.ts';

const place: Place = { id: 'p', name: 'Destination', coordinates: { latitude: 1, longitude: 1 } };
const route: Route = { origin: { latitude: 0, longitude: 0 }, destination: place.coordinates, coordinates: [{ latitude: 0, longitude: 0 }, place.coordinates], distanceMeters: 1, durationSeconds: 1, maneuvers: [], travelMode: { mode: 'driving', requestedMode: 'driving', source: 'requested' } };
const mode = route.travelMode;

test('FSM preserves invalid transitions with typed reasons', () => {
  let session = createNavigationSession('s', route.origin, place, mode);
  let result = transitionNavigation(session, { type: 'start' });
  assert.equal(result.accepted, false);
  assert.equal(result.reason, 'route-required');
  session = transitionNavigation(session, { type: 'routeReady', route, generation: 0 }).session;
  session = transitionNavigation(session, { type: 'start' }).session;
  result = transitionNavigation(session, { type: 'start' });
  assert.equal(result.reason, 'already-started');
});

test('stale reroute results are rejected', () => {
  let session = createNavigationSession('s', route.origin, place, mode);
  session = transitionNavigation(session, { type: 'routeReady', route, generation: 0 }).session;
  session = transitionNavigation(session, { type: 'start' }).session;
  session = transitionNavigation(session, { type: 'rerouteRequested' }).session;
  const stale = transitionNavigation(session, { type: 'routeReady', route, generation: 0 });
  assert.equal(stale.accepted, false);
  assert.equal(stale.reason, 'stale-reroute-generation');
  assert.equal(stale.session.route, null);
});

test('locationless sessions adopt the provider effective origin from a route', () => {
  let session = createNavigationSession('s', null, place, mode);
  const effectiveOrigin = { latitude: 2, longitude: 2 };
  const result = transitionNavigation(session, { type: 'routeReady', route: { ...route, origin: effectiveOrigin }, generation: 0 });
  assert.equal(result.accepted, true);
  assert.deepEqual(result.session.origin, null);
  assert.deepEqual(result.session.route?.origin, effectiveOrigin);
});