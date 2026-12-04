import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const source = readFileSync(new URL('../app/(tabs)/map.tsx', import.meta.url), 'utf8');
test('public discovery is integrated into the real map, with no guest identifiers or coordinates sent', () => {
  assert.match(source, /if \(!canPersistHistory\) \{\s*const data = await searchPublicMapPlaces\(\{ q: text \}\)/);
  assert.match(source, /getGoldenRoads\(/);
  assert.match(source, /getGoldenRoadRegions\(/);
  assert.match(source, /resolveNativeMapStack\(/);
  assert.match(source, /RahalMapLibreView.native/);
  assert.doesNotMatch(source, /AsyncStorage|startLocationUpdatesAsync|requestBackgroundPermissionsAsync/);
});
test('map watcher releases when tab loses focus and route guidance is account gated', () => {
  assert.match(source, /useFocusEffect\(useCallback/);
  assert.match(source, /mapRelease.current\?\.\(\); mapRelease.current = null/);
  assert.match(source, /if \(!requireCapability\('canTrackRide'\)\) return/);
  assert.match(source, /active = false; operation.current \+= 1/);
  assert.match(source, /if \(!isCurrent\(token\) \|\| \(!canPersistHistory && AppState.currentState !== 'active'\)\) return null/);
});
test('text search renders results and localized empty/error states without requiring a filter or location', () => {
  assert.match(source, /setSearchSubmitted\(true\)/);
  assert.match(source, /\(searchSubmitted \|\| activeFilter\)/);
  assert.match(source, /t\(searchSubmitted \? 'map.empty' : 'map.nearbyEmpty'\)/);
  assert.match(source, /t\('map.error'\)/);
  assert.match(source, /testID="map-search-results"/);
  assert.match(source, /places.map\(place =>/);
  assert.match(source, /setSelected\(place\); setFocusPoint\(place\)/);
});