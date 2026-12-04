import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = (name: string) => readFileSync(new URL(`../app/(tabs)/${name}.tsx`, import.meta.url), 'utf8');

test('map and ride delegate foreground watcher ownership to LocationContext', () => {
  const map = source('map');
  const ride = source('ride');
  assert.match(map, /useLocationController/);
  assert.match(ride, /useLocationController/);
  assert.doesNotMatch(map, /watchPosition(?:Async)?\s*\(/);
  assert.doesNotMatch(ride, /watchPosition(?:Async)?\s*\(/);
  assert.match(ride, /ingestRidePoint/);
  assert.match(ride, /acquire\('ride'\)/);
  assert.match(map, /acquire\('map'\)/);
  assert.match(map, /retry\(\)/);
  assert.match(ride, /retry\(\)/);
});

test('foreground controller remains separate from Phase 17 mileage authority', () => {
  const controller = readFileSync(new URL('../lib/foregroundLocationController.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(controller, /ingestRidePoint/);
  assert.match(source('ride'), /ingestRidePoint\(storage/);
});