import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  completeGoogleSSO,
  consumeGoogleBootstrapForSession,
  emailCodeFailure,
  googleBrowserOutcome,
  markGoogleSessionForBootstrap,
} from './authDiagnostics.ts';

test('Google SSO distinguishes no browser handoff from a returned non-success handoff', async () => {
  assert.equal(googleBrowserOutcome(null), 'GOOGLE_PROVIDER_NOT_OPENED');
  assert.equal(googleBrowserOutcome({ type: 'cancel' }), 'GOOGLE_PROVIDER_NO_CALLBACK');
  assert.equal(googleBrowserOutcome({ type: 'success' }), null);
  assert.equal(await completeGoogleSSO({ authSessionResult: null }), 'GOOGLE_PROVIDER_NOT_OPENED');
  assert.equal(await completeGoogleSSO({ authSessionResult: { type: 'dismiss' } }), 'GOOGLE_PROVIDER_NO_CALLBACK');
});

test('Google callback, Clerk session activation and failures have distinct codes', async () => {
  assert.equal(await completeGoogleSSO({ authSessionResult: { type: 'success' } }), 'GOOGLE_CALLBACK_NO_SESSION');
  const activated: string[] = [];
  const result = { authSessionResult: { type: 'success' }, createdSessionId: 'test-session', setActive: async ({ session }: { session: string }) => { activated.push(session); } };
  assert.equal(await completeGoogleSSO(result), 'GOOGLE_SESSION_ACTIVATED');
  assert.deepEqual(activated, ['test-session']);
  assert.equal(await completeGoogleSSO({ ...result, setActive: async () => { throw new Error('private provider text'); } }), 'GOOGLE_SESSION_ACTIVATION_FAILED');
});

test('fixed stages show returned browser, callback, session creation and activation in order', async () => {
  const stages: string[] = [];
  const outcome = await completeGoogleSSO({
    authSessionResult: { type: 'success' },
    createdSessionId: 'private-session',
    setActive: async () => {},
  }, (code) => stages.push(code));
  assert.equal(outcome, 'GOOGLE_SESSION_ACTIVATED');
  assert.deepEqual(stages, [
    'BROWSER_RESULT',
    'GOOGLE_PROVIDER_OPENED',
    'CALLBACK_RECEIVED',
    'GOOGLE_CALLBACK_RECEIVED',
    'SESSION_CREATED',
    'GOOGLE_SESSION_CREATED',
    'SESSION_ACTIVATED',
  ]);
  assert.equal(await completeGoogleSSO({ authSessionResult: null }, (code) => stages.push(code)), 'GOOGLE_PROVIDER_NOT_OPENED');
  assert.equal(stages.length, 7);
});

test('Google stage codes only describe observed returned browser and session results', async () => {
  const stages: string[] = [];
  assert.equal(
    await completeGoogleSSO({ authSessionResult: { type: 'cancel' } }, (code) => stages.push(code)),
    'GOOGLE_PROVIDER_NO_CALLBACK',
  );
  assert.deepEqual(stages, ['BROWSER_RESULT', 'GOOGLE_PROVIDER_OPENED']);

  stages.length = 0;
  assert.equal(
    await completeGoogleSSO({ authSessionResult: { type: 'success' } }, (code) => stages.push(code)),
    'GOOGLE_CALLBACK_NO_SESSION',
  );
  assert.deepEqual(stages, ['BROWSER_RESULT', 'GOOGLE_PROVIDER_OPENED', 'CALLBACK_RECEIVED', 'GOOGLE_CALLBACK_RECEIVED']);

  stages.length = 0;
  assert.equal(
    await completeGoogleSSO({
      authSessionResult: { type: 'success' },
      createdSessionId: 'private-session',
    }, (code) => stages.push(code)),
    'GOOGLE_CALLBACK_NO_SESSION',
  );
  assert.deepEqual(stages, [
    'BROWSER_RESULT',
    'GOOGLE_PROVIDER_OPENED',
    'CALLBACK_RECEIVED',
    'GOOGLE_CALLBACK_RECEIVED',
    'SESSION_CREATED',
    'GOOGLE_SESSION_CREATED',
  ]);
});

test('Google bootstrap markers are session-bound, one-time, TTL-limited and bounded', () => {
  assert.equal(consumeGoogleBootstrapForSession(null), false);
  markGoogleSessionForBootstrap('session-a');
  assert.equal(consumeGoogleBootstrapForSession('session-b'), false);
  assert.equal(consumeGoogleBootstrapForSession('session-a'), true);
  assert.equal(consumeGoogleBootstrapForSession('session-a'), false);

  const originalNow = Date.now;
  let now = 1_000;
  Date.now = () => now;
  try {
    markGoogleSessionForBootstrap('expires');
    now += 2 * 60 * 1000;
    assert.equal(consumeGoogleBootstrapForSession('expires'), false);

    markGoogleSessionForBootstrap('oldest');
    for (let index = 0; index < 32; index += 1) {
      markGoogleSessionForBootstrap(`bounded-${index}`);
    }
    assert.equal(consumeGoogleBootstrapForSession('oldest'), false);
    assert.equal(consumeGoogleBootstrapForSession('bounded-31'), true);
  } finally {
    Date.now = originalNow;
  }
});

test('email verification diagnostics classify expired, invalid and unknown provider codes without their payload', () => {
  assert.equal(emailCodeFailure({ errors: [{ code: 'verification_expired', message: 'do not log this' }] }), 'EMAIL_CODE_EXPIRED');
  assert.equal(emailCodeFailure({ code: 'form_code_incorrect' }), 'EMAIL_CODE_INVALID');
  assert.equal(emailCodeFailure({ code: 'different_failure' }), 'EMAIL_CODE_VERIFICATION_FAILED');
});