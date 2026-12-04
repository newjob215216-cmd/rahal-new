import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEV_GOLDEN_ROAD_FIXTURE,
  devGoldenRoadFixtureEnabled,
  nearestDevFixtureEndpoint,
} from './goldenRoadDevFixture.ts';

test('development fixture is a provider route, not a published Golden Road', () => {
  assert.equal(DEV_GOLDEN_ROAD_FIXTURE.unverified, true);
  assert.equal(DEV_GOLDEN_ROAD_FIXTURE.coordinates.length, 0);
  assert.match(DEV_GOLDEN_ROAD_FIXTURE.label, /UNVERIFIED/);
  assert.match(DEV_GOLDEN_ROAD_FIXTURE.source, /Valhalla|OpenStreetMap/);
  assert.match(DEV_GOLDEN_ROAD_FIXTURE.observedAt, /^\d{4}-\d{2}-\d{2}$/);
});

test('fixture policy requires native beta, dev mode and explicit opt-in', () => {
  assert.equal(devGoldenRoadFixtureEnabled('web', true, true, '1'), false);
  assert.equal(devGoldenRoadFixtureEnabled('ios', false, true, '1'), false);
  assert.equal(devGoldenRoadFixtureEnabled('ios', true, false, '1'), false);
  assert.equal(devGoldenRoadFixtureEnabled('ios', true, true, '0'), false);
  assert.equal(devGoldenRoadFixtureEnabled('android', true, true, '1'), true);
});

test('nearest endpoint is approximate and always one of the real route endpoints', () => {
  const endpoint = nearestDevFixtureEndpoint({ latitude: 31.949, longitude: 35.903 });
  assert.ok(endpoint === DEV_GOLDEN_ROAD_FIXTURE.startPoint || endpoint === DEV_GOLDEN_ROAD_FIXTURE.endPoint);
});