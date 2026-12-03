import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyMapLibreError } from './mapRenderer.ts';

test('classifies MapLibre failures into stable actionable codes', () => {
  assert.equal(classifyMapLibreError(new Error('WebGL is not supported')), 'WEBGL_UNAVAILABLE');
  assert.equal(classifyMapLibreError(new Error('Failed to load style')), 'PROVIDER_STYLE_UNAVAILABLE');
  assert.equal(classifyMapLibreError({ message: 'tile request returned 404' }), 'TILE_UNAVAILABLE');
  assert.equal(classifyMapLibreError(new Error('Map constructor failed')), 'INITIALIZATION_FAILURE');
  assert.equal(classifyMapLibreError(new Error('Failed to fetch resource')), 'NETWORK_FAILURE');
});