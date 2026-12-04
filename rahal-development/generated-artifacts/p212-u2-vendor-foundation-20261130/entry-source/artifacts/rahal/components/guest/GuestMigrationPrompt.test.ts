import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./GuestMigrationPrompt.tsx', import.meta.url), 'utf8');

test('migration prompt requires explicit user click and authenticated ready garage', () => {
  assert.match(source, /احفظ دراجتك في حسابك/);
  assert.match(source, /isSignedIn && userId/);
  assert.match(source, /isSessionReady && isSessionSignedIn/);
  assert.match(source, /onPress=\{\(\) => void startMigration\(\)\}/);
  assert.doesNotMatch(source, /useEffect/);
});

test('prompt uses friendly messages and refreshes history after successful migration', () => {
  assert.match(source, /تعذر حفظ دراجتك الآن/);
  assert.match(source, /refreshHistory\(\)/);
  assert.doesNotMatch(source, /catch\s*\(\s*error\s*\).*error\.message/s);
});