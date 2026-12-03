import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const auth = readFileSync(new URL('../app/auth.tsx', import.meta.url), 'utf8');
const layout = readFileSync(new URL('../app/_layout.tsx', import.meta.url), 'utf8');

test('root auth hides X; contextual X and hardware Back dismiss to the previous screen', () => {
  assert.match(layout, /<Stack\.Screen name="auth" options=\{\{ presentation: 'modal' \}\}/);
  assert.match(auth, /const showClose = entry === "guest" \|\| entry === "protected"/);
  assert.match(auth, /if \(!showClose\) return/);
  assert.match(auth, /router\.canDismiss\(\)\) router\.dismiss\(\)/);
  assert.match(auth, /router\.canGoBack\(\)\) router\.back\(\)/);
  assert.match(auth, /router\.replace\(guestSession \? "\/\(tabs\)" as never : "\/auth" as never\)/);
  assert.doesNotMatch(auth, /router\.replace\("\/guest" as never\)/);
  assert.match(auth, /BackHandler\.addEventListener\("hardwareBackPress"/);
  assert.match(auth, /if \(Platform\.OS !== "android" \|\| !showClose\) return/);
  assert.match(auth, /\{showClose \? <Pressable/);
  assert.match(auth, /testID="auth-close"/);
  assert.match(auth, /accessibilityLabel=\{t\("common\.close"\)\}/);
  assert.match(auth, /closeButton: \{ width: 44, height: 44/);
  assert.match(auth, /pressed && \{ backgroundColor: colors\.secondary \}/);
});

test('Google returns fixed stage codes while Arabic error copy never shows raw provider errors', () => {
  const browserGoogle = readFileSync(new URL('../hooks/useGoogleAuthentication.ts', import.meta.url), 'utf8');
  assert.match(browserGoogle, /completeGoogleSSO\(flow, recordAuthDiagnostic\)/);
  assert.match(browserGoogle, /'GOOGLE_REDIRECT_CONFIG_FAILED'/);
  assert.match(browserGoogle, /'GOOGLE_SSO_FLOW_STAGE_UNKNOWN'/);
  assert.match(auth, /oauthBrowserOrigin\(Platform\.OS === "web" \? "web" : "native"/);
  assert.match(auth, /testID=\{__DEV__ && diagnosticCode \? `auth-diagnostic-\$\{diagnosticCode\}`/);
  assert.match(auth, /setError\(Platform\.OS === "android" \? GOOGLE_NATIVE_ERROR : t\('auth\.googleRetry'\)\)/);
  assert.doesNotMatch(auth, /\{error\}\{diagnosticCode/);
  assert.match(auth, /setError\(localizedAuthError\(providerError, t, "auth\.retryProvider"\)\)/);
  assert.match(layout, /recordAuthDiagnostic\('ACCOUNT_BOOTSTRAP_READY'\)/);
  assert.match(layout, /recordAuthDiagnostic\(unauthorized \? 'ACCOUNT_BOOTSTRAP_UNAUTHORIZED' : 'ACCOUNT_BOOTSTRAP_FAILED'\)/);
  assert.doesNotMatch(layout, /console\.error\('RAHAL account bootstrap failed', error\)/);
});

test('standalone custom callback agrees with package, scheme, and fixed diagnostics', () => {
  const config = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
  const callback = readFileSync(new URL('../lib/oauthCallback.ts', import.meta.url), 'utf8');
  const runtime = readFileSync(new URL('../lib/runtimeConfig.ts', import.meta.url), 'utf8');
  const guidance = readFileSync(new URL('../docs/device-development-builds.md', import.meta.url), 'utf8');
  assert.equal(config.expo.android.package, 'com.rahal.app');
  assert.equal(config.expo.scheme, 'rahal');
  assert.match(runtime, /APP_SCHEME\s*=\s*"rahal"/);
  assert.match(callback, /NATIVE_SSO_CALLBACK_PATH\s*=\s*"auth"/);
  assert.match(callback, /NATIVE_SSO_CALLBACK_SHAPE\s*=\s*"rahal:\/\/auth"/);
  assert.match(auth, /AuthSession\.makeRedirectUri\(\{ scheme: APP_SCHEME, path: NATIVE_SSO_CALLBACK_PATH \}\)/);
  assert.match(auth, /nativeSsoCallbackDiagnostic\(redirectUrl\)/);
  assert.match(guidance, /rahal:\/\/auth[\s\S]*?must be allowlisted/);
});

test('email send, resend, verification, activation and session restore path remain observable without code logging', () => {
  for (const stage of ['EMAIL_CODE_SENT', 'EMAIL_CODE_RESENT', 'EMAIL_CODE_INVALID', 'EMAIL_CODE_EXPIRED', 'EMAIL_CODE_VERIFIED', 'EMAIL_SESSION_ACTIVATED', 'EMAIL_SESSION_ACTIVATION_FAILED']) {
    assert.ok(auth.includes(stage) || readFileSync(new URL('../lib/authDiagnostics.ts', import.meta.url), 'utf8').includes(stage), stage);
  }
  assert.match(layout, /recordAuthDiagnostic\('ACCOUNT_BOOTSTRAP_STARTED'\)/);
  assert.match(layout, /readyUserIdRef\.current === user\.id/);
  assert.match(layout, /waitForAuthToken\(\(\) => getToken\(\)/);
});