import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canUseDeveloperMockSession,
  DEVELOPMENT_MOCK_USER_ID,
  getSessionMode,
  setSessionMode,
  subscribeSessionMode,
} from '../lib/sessionMode.ts';

test('developer mock session is limited to development bundles', () => {
  assert.equal(canUseDeveloperMockSession('development', true), true);
  assert.equal(canUseDeveloperMockSession('development', false), false);
  assert.equal(canUseDeveloperMockSession('preview', true), false);
  assert.equal(canUseDeveloperMockSession('production', true), false);
});

test('developer session publishes one fixed owner identity', () => {
  const observed: string[] = [];
  const unsubscribe = subscribeSessionMode((mode) => {
    observed.push(mode.kind === 'developer' ? mode.userId : mode.kind);
  });
  setSessionMode({ kind: 'developer', userId: DEVELOPMENT_MOCK_USER_ID });
  assert.deepEqual(getSessionMode(), { kind: 'developer', userId: 'dev_local_tester' });
  setSessionMode({ kind: 'guest' });
  unsubscribe();
  assert.deepEqual(observed, ['dev_local_tester', 'guest']);
});