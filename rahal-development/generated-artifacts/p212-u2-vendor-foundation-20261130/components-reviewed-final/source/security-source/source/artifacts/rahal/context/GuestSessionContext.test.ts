import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('provider owns volatile state, clears at authenticated transition and unmount', () => {
  const source = readFileSync(new URL('./GuestSessionContext.tsx', import.meta.url), 'utf8');
  assert.match(source, /useState\(\(\) => new GuestMotorcycleStore\(\)\)/);
  assert.match(source, /if \(isSignedIn\) void exitGuest\(\)/);
  assert.match(source, /return \(\) => .*store.exitGuest/);
  assert.match(source, /captured !== generation.current/);
  assert.doesNotMatch(source, /AsyncStorage|SecureStore|localStorage|api-client|fetch\(|completeMigration/);
});