import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync('app/(tabs)/map.tsx', 'utf8');

test('every rider service filter uses current coordinates and the bounded nearby API', () => {
  assert.match(source, /listNearbyMapPlaces\(/);
  assert.match(source, /radius: 10000/);
  for (const category of ['fuel', 'motorcycle_workshop', 'motorcycle_dealer', 'motorcycle_wash', 'cafe', 'rest_area']) {
    assert.match(source, new RegExp(`['"]${category}['"]`));
  }
  assert.match(source, /locateForAction\(token, true\)/);
  assert.doesNotMatch(source, /searchMapPlaces\(\{\s*q:\s*filter/);
  assert.doesNotMatch(source, /type: filter === 'hotspots'/);
});

test('service sheet includes maintenance, dealers, and rest areas', () => {
  assert.match(source, /'service', 'tool', isBetaStack \? 'map\.workshop' : 'map\.maintenance'/);
  assert.match(source, /'dealer', 'briefcase', 'map\.dealers'/);
  assert.match(source, /'wash', 'cloud-rain', isBetaStack \? 'map\.wash' : 'map\.washStations'/);
  assert.match(source, /'cafes', 'coffee', isBetaStack \? 'map\.cafes' : 'map\.cafesStops'/);
  assert.match(source, /'restAreas', 'map-pin', 'map\.restAreas'/);
  assert.match(source, /map\.nearbyEmpty/);
});

test('Golden Roads rider picker suppresses regions with no verified published road', () => {
  assert.match(source, /riderVisibleGoldenRoadRegions\(goldenRegions\)/);
  assert.match(source, /goldenRoadsGloballyEmpty/);
  assert.match(source, /golden-roads-global-empty/);
  assert.match(source, /نعمل على تجهيز طرق ذهبية موثقة للانطلاق/);
});