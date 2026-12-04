import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

test('AI screen uses GarageContext effective session identity instead of bypassing Clerk', () => {
  const source = fs.readFileSync('app/(tabs)/ai.tsx', 'utf8');
  assert.match(source, /isSessionSignedIn,\s*sessionUserId/);
  assert.match(source, /const isSignedIn = isSessionSignedIn && Boolean\(sessionUserId\)/);
  assert.match(source, /const userId = sessionUserId/);
  assert.doesNotMatch(source, /from ["']@clerk\/expo["']/);
});

test('GarageContext keeps developer identity bound to the fixed sync identity', () => {
  const source = fs.readFileSync('context/GarageContext.tsx', 'utf8');
  assert.match(source, /sessionMode\.kind === ['"]developer['"]/);
  assert.match(source, /sessionMode\.userId === DEVELOPMENT_MOCK_USER_ID/);
  assert.match(source, /syncUserId === DEVELOPMENT_MOCK_USER_ID/);
});