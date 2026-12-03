import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { consumeGoogleBootstrapForSession } from '../lib/authDiagnostics.ts';
import { authenticateManagedDevelopmentGoogle } from '../lib/managedDevelopmentGoogle.ts';

test('Android Development delegates redirect handling to Clerk, before native credential preflight', () => {
  const source = readFileSync(new URL('../hooks/useGoogleAuthentication.android.ts', import.meta.url), 'utf8');
  const branch = source.indexOf("process.env.EXPO_PUBLIC_APP_ENV !== 'production'");
  const native = source.indexOf('const webClientId');
  assert.ok(branch >= 0 && native > branch);
  assert.match(source.slice(branch, native), /startSSOFlow\(\{ strategy: 'oauth_google' \}\)/);
  assert.doesNotMatch(source.slice(branch, native), /startGoogleAuthenticationFlow\(|CLIENT_ID|redirectUrl|makeRedirectUri|rahal:\/\/auth|window\.location/);
  assert.match(source.slice(branch, native), /return;/);
});

test('hosted Google activates Clerk session and marks the existing bootstrap', async () => {
  let activated = false;
  await authenticateManagedDevelopmentGoogle(async () => ({
    authSessionResult: { type: 'success' },
    createdSessionId: 'managed-test-session',
    setActive: async ({ session }) => {
      assert.equal(session, 'managed-test-session');
      activated = true;
    },
  }));
  assert.equal(activated, true);
  assert.equal(consumeGoogleBootstrapForSession('managed-test-session'), true);
});

test('hosted Google rejects cancellation, missing session, or failed activation without marking bootstrap', async () => {
  await assert.rejects(authenticateManagedDevelopmentGoogle(async () => ({
    authSessionResult: { type: 'cancel' },
    createdSessionId: null,
  })));
  await assert.rejects(authenticateManagedDevelopmentGoogle(async () => ({
    authSessionResult: { type: 'success' },
    createdSessionId: null,
  })));
  await assert.rejects(authenticateManagedDevelopmentGoogle(async () => ({
    authSessionResult: { type: 'success' },
    createdSessionId: 'managed-rejected-session',
    setActive: async () => { throw new Error('private detail'); },
  })), { message: 'Managed Google sign-in failed' });
  assert.equal(consumeGoogleBootstrapForSession('managed-rejected-session'), false);
});