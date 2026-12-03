import assert from 'node:assert/strict';
import test from 'node:test';
import { getMapStyleUrl, MAP_STYLE_URLS } from './mapStyles.ts';
import { isSatelliteAvailable } from './mapSatellite.ts';
import { isTrafficAvailable } from './mapTraffic.ts';

test('MapLibre exposes distinct provider-neutral day and night styles', () => {
  assert.notEqual(getMapStyleUrl('day'), getMapStyleUrl('night'));
  assert.match(MAP_STYLE_URLS.day, /openfreemap/);
  assert.match(MAP_STYLE_URLS.night, /openfreemap/);
});

test('beta traffic and satellite adapters remain unavailable until configured', () => {
  assert.equal(isTrafficAvailable(), false);
  assert.equal(isSatelliteAvailable(), false);
});