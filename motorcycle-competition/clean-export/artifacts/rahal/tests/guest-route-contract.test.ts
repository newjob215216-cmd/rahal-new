import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
test('all main tabs render the shared screen without a separate guest component', () => {
  for (const tab of ['index', 'garage', 'map', 'ride', 'ai']) {
    const source = readFileSync(new URL(`../app/(tabs)/${tab}.tsx`, import.meta.url), 'utf8');
    assert.match(source, /return <Authenticated\w+Screen/);
    assert.doesNotMatch(source, /function Guest\w+Screen|GuestAuthGate|PublicExplore|guest-bike/);
  }
});
test('guest entry uses the real tab home and auth has contextual close', () => {
  const entry = readFileSync(new URL('../app/guest.tsx', import.meta.url), 'utf8');
  assert.match(entry, /await enterGuest\(\)/);
  assert.match(entry, /router.replace\('\/\(tabs\)'/);
  const auth = readFileSync(new URL('../app/auth.tsx', import.meta.url), 'utf8');
  assert.match(auth, /entry === "guest" \|\| entry === "protected"/);
  assert.match(auth, /router.back\(\)/);
});