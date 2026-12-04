import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { authenticateNativeGoogle, GOOGLE_NATIVE_ERROR } from '../lib/nativeGoogleAuthentication.ts';
import { consumeGoogleBootstrapForSession } from '../lib/authDiagnostics.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('Android production retains native Google while managed Development uses hosted SSO', () => {
  const native = read('../hooks/useGoogleAuthentication.android.ts');
  const runner = read('../lib/nativeGoogleAuthentication.ts');
  assert.match(native, /from '@clerk\/expo\/google'/);
  assert.match(native, /useSignInWithGoogle\(\)/);
  assert.match(runner, /await startGoogleAuthenticationFlow\(\)/);
  assert.match(native, /process\.env\.EXPO_PUBLIC_APP_ENV !== 'production'/);
  assert.match(native, /startSSOFlow\(\{ strategy: 'oauth_google' \}\)/);
  assert.match(native, /authenticateManagedDevelopmentGoogle/);
  assert.doesNotMatch(native + runner, /makeRedirectUri|window\.location|expo-web-browser|rahal:\/\/auth|router\./);
  const shell = read('../app/auth.tsx');
  assert.doesNotMatch(shell, /oauth_google|completeGoogleSSO|GOOGLE_REDIRECT_CONFIG_FAILED/);
  assert.equal((shell.match(/void signInWithGoogle\(\)/g) || []).length, 2);
  assert.match(shell, /startAppleAuthenticationFlow\(\)/);
  assert.match(shell, /signIn\.emailCode/);
  assert.match(read('../hooks/useGoogleAuthentication.ts'), /strategy: 'oauth_google'/);
  assert.equal(GOOGLE_NATIVE_ERROR, 'تعذر تسجيل الدخول باستخدام Google. تأكد من إعداد Google وحاول مرة أخرى.');
});

test('native result activates Clerk then marks existing account bootstrap, without browser result', async () => {
  const stages: string[] = [];
  const original = console.info;
  console.info = (stage: string) => stages.push(stage);
  try {
    let activated = false;
    await authenticateNativeGoogle(true, async () => ({
      createdSessionId: 'test-native-session',
      setActive: async ({ session }) => {
        assert.equal(session, 'test-native-session');
        activated = true;
      },
    }));
    assert.equal(activated, true);
    assert.equal(consumeGoogleBootstrapForSession('test-native-session'), true);
    assert.ok(stages.includes('[RAHAL_AUTH:GOOGLE_NATIVE_RETURNED]'));
    assert.ok(stages.includes('[RAHAL_AUTH:GOOGLE_SESSION_ACTIVATED]'));
    assert.doesNotMatch(stages.join(' '), /test-native-session|BROWSER|CALLBACK|PROVIDER_OPENED/);
  } finally {
    console.info = original;
  }
});

test('missing IDs, cancellation, incomplete and rejected flows fail closed with exact Arabic', async () => {
  let invoked = false;
  await assert.rejects(authenticateNativeGoogle(false, async () => { invoked = true; return {}; }), { message: GOOGLE_NATIVE_ERROR });
  assert.equal(invoked, false);
  for (const result of [{}, { createdSessionId: null }, { createdSessionId: 'test-incomplete' }]) {
    await assert.rejects(authenticateNativeGoogle(true, async () => result), { message: GOOGLE_NATIVE_ERROR });
  }
  await assert.rejects(authenticateNativeGoogle(true, async () => { throw new Error('private provider detail'); }), { message: GOOGLE_NATIVE_ERROR });
  await assert.rejects(authenticateNativeGoogle(true, async () => ({
    createdSessionId: 'test-failed',
    setActive: async () => { throw new Error('private activation detail'); },
  })), { message: GOOGLE_NATIVE_ERROR });
  assert.equal(consumeGoogleBootstrapForSession('test-failed'), false);
});

test('canonical config includes plugins once and exposes only environment-present IDs', () => {
  const require = createRequire(import.meta.url);
  const app = JSON.parse(read('../app.json')).expo;
  for (const plugin of ['@clerk/expo', '@clerk/expo-google-signin']) {
    assert.equal(app.plugins.filter((entry: unknown) => entry === plugin).length, 1);
  }
  assert.equal(app.android.package, 'com.rahal.app');
  const configure = require('../app.config.js');
  const keys = ['WEB', 'ANDROID', 'IOS'].map((platform) => `EXPO_PUBLIC_CLERK_GOOGLE_${platform}_CLIENT_ID`);
  const prior = keys.map((key) => process.env[key]);
  try {
    keys.forEach((key) => delete process.env[key]);
    const missing = configure({ config: app });
    keys.forEach((key) => assert.equal(key in missing.extra, false));
    // Synthetic test input only; never used for prebuild/export or production.
    keys.forEach((key) => { process.env[key] = 'test-only-config-value'; });
    const present = configure({ config: app });
    keys.forEach((key) => assert.equal(present.extra[key], process.env[key]));
  } finally {
    keys.forEach((key, index) => {
      if (prior[index] === undefined) delete process.env[key];
      else process.env[key] = prior[index];
    });
  }
});