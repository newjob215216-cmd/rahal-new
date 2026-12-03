import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('locate button requests a fresh position rather than reusing a cached coordinate', () => {
  const source = readFileSync('app/(tabs)/map.tsx', 'utf8');
  const action = source.slice(source.indexOf('const requestLocation = async'), source.indexOf('const locateForAction = async'));
  assert.match(action, /locateForAction\(\+\+operation\.current, true\)/);
});