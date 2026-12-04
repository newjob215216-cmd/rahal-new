import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalogColumnAttributes } from './catalogColumnAttributes.node.ts';

test('catalog columns: predicates in a stored expression do not become column constraints', () => {
  assert.deepEqual(catalogColumnAttributes(
    'marker INTEGER GENERATED ALWAYS AS (CASE WHEN input IS NOT NULL THEN 1 ELSE NULL END) STORED', 7),
  [7, 'marker', 'INTEGER', 0, null, 0, 3]);
});
test('catalog columns: explicit constraints before a stored expression remain enforced', () => {
  assert.deepEqual(catalogColumnAttributes('marker INTEGER NOT NULL GENERATED ALWAYS AS (1) STORED', 2),
    [2, 'marker', 'INTEGER', 1, null, 0, 3]);
});
test('catalog columns: retained STRICT text and integer primary keys have distinct PRAGMA attributes', () => {
  assert.deepEqual(catalogColumnAttributes('id TEXT PRIMARY KEY', 0), [0, 'id', 'TEXT', 1, null, 1, 0]);
  assert.deepEqual(catalogColumnAttributes('id INTEGER PRIMARY KEY', 0), [0, 'id', 'INTEGER', 0, null, 1, 0]);
  assert.deepEqual(catalogColumnAttributes('n INTEGER NOT NULL', 1), [1, 'n', 'INTEGER', 1, null, 0, 0]);
});
