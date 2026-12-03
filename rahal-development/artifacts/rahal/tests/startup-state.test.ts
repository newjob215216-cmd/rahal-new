import assert from "node:assert/strict";
import test from "node:test";
import {
  ACCOUNT_BOOTSTRAP_TIMEOUT_MS,
  AUTH_TOKEN_STARTUP_TIMEOUT_MS,
  FONT_STARTUP_TIMEOUT_MS,
  GARAGE_ROUTE,
  isUnauthorizedAccountError,
  bypassStartupFailure,
  canRetryStartupFailure,
  canUseDevelopmentStartupBypass,
  resetStartupFailure,
  retryStartupFailure,
  startupRedirect,
  startupRoute,
  waitForAuthToken,
  withStartupTimeout,
} from "../lib/startupState.ts";
import {
  NATIVE_SSO_CALLBACK_SHAPE,
  approvedWebOrigin,
  nativeSsoCallbackDiagnostic,
  resolveOAuthCallback,
} from "../lib/oauthCallback.ts";

test("startup routing has one deterministic owner", () => {
  assert.equal(startupRoute(false), "auth");
  assert.equal(startupRoute(true), "authenticated");
  assert.equal(startupRedirect(false, false), "/auth");
  assert.equal(startupRedirect(false, true), null);
  assert.equal(startupRedirect(false, false, true), null);
  assert.equal(startupRedirect(true, true), GARAGE_ROUTE);
  assert.equal(startupRedirect(true, false), null);
});

test("development startup bypass is explicit, bounded, and production-denied", () => {
  const initial = resetStartupFailure();
  assert.equal(canRetryStartupFailure(initial, "transport"), true);
  const retried = retryStartupFailure(initial, "transport");
  assert.deepEqual(retried, { attempts: { transport: 1, account: 0 }, bypassed: false });
  assert.equal(canRetryStartupFailure(retried, "transport"), false);
  assert.equal(canRetryStartupFailure(retried, "account"), true);
  assert.deepEqual(retryStartupFailure(retried, "transport"), retried);
  assert.equal(canUseDevelopmentStartupBypass("development"), true);
  assert.equal(canUseDevelopmentStartupBypass("preview"), false);
  assert.equal(canUseDevelopmentStartupBypass("production"), false);
  assert.deepEqual(bypassStartupFailure(retried, "production"), retried);
  assert.deepEqual(bypassStartupFailure(retried, "preview"), retried);
  assert.deepEqual(resetStartupFailure(), initial);
});

test("startup dependency timeouts are finite", () => {
  assert.ok(FONT_STARTUP_TIMEOUT_MS > 0);
  assert.ok(ACCOUNT_BOOTSTRAP_TIMEOUT_MS > 0);
  assert.ok(AUTH_TOKEN_STARTUP_TIMEOUT_MS > 0);
  assert.ok(FONT_STARTUP_TIMEOUT_MS <= 15_000);
  assert.ok(ACCOUNT_BOOTSTRAP_TIMEOUT_MS <= 20_000);
});

test("account bootstrap 401 cannot be recovered from cached data", () => {
  assert.equal(isUnauthorizedAccountError({ status: 401 }), true);
  assert.equal(isUnauthorizedAccountError({ status: 503 }), false);
  assert.equal(isUnauthorizedAccountError(new Error("offline")), false);
  assert.equal(isUnauthorizedAccountError(null), false);
});

test("native startup waits for an active Clerk token", async () => {
  let attempts = 0;
  const token = await waitForAuthToken(async () => {
    attempts += 1;
    return attempts === 2 ? "session-token" : null;
  }, 100, 1);
  assert.equal(token, "session-token");
  assert.equal(attempts, 2);
});

test("native startup fails visibly when Clerk never supplies a token", async () => {
  await assert.rejects(waitForAuthToken(async () => null, 5, 1), /session is not ready/i);
  await assert.rejects(
    waitForAuthToken(() => new Promise(() => undefined), 5, 1),
    /session is not ready/i,
  );
});

test("startup operations resolve normally before their deadline", async () => {
  assert.equal(await withStartupTimeout(Promise.resolve("ready"), 50, "timeout"), "ready");
});

test("startup operations fail visibly after their deadline", async () => {
  await assert.rejects(
    withStartupTimeout(new Promise(() => undefined), 5, "Account setup timed out."),
    /Account setup timed out/,
  );
});

test("web OAuth callbacks stay on an approved active RAHAL origin", () => {
  const webOrigin = "https://rahal.example.test";
  assert.equal(
    resolveOAuthCallback({
      platform: "web",
      browserOrigin: webOrigin,
      configuredWebOrigin: webOrigin,
    }),
    `${webOrigin}/auth`,
  );
  assert.equal(
    approvedWebOrigin("https://active-rahal-preview.replit.dev", "https://active-rahal-preview.replit.dev"),
    "https://active-rahal-preview.replit.dev",
  );
});

test("web OAuth callbacks reject stale, arbitrary, and invalid origins", () => {
  for (const origin of [
    "https://stale-preview.replit.dev",
    "https://unrelated.replit.app",
    "http://active-rahal-preview.replit.dev",
    "not a URL",
  ]) {
    assert.equal(approvedWebOrigin(origin, "https://active-rahal-preview.replit.dev"), null);
  }
  assert.equal(approvedWebOrigin("https://unconfigured.example.test", undefined), null);
  assert.throws(
    () => resolveOAuthCallback({ platform: "web", browserOrigin: "https://unconfigured.example.test" }),
    /EXPO_PUBLIC_WEB_ORIGIN/,
  );
});

test("native OAuth preserves the RAHAL custom scheme", () => {
  assert.match(
    resolveOAuthCallback({ platform: "native", nativeRedirectUri: "rahal://auth" }),
    /^rahal:\/\/auth(?:[/?#]|$)/,
  );
});

test("native callback mode reports only the expected shape, never callback parameters", () => {
  assert.equal(
    nativeSsoCallbackDiagnostic(NATIVE_SSO_CALLBACK_SHAPE),
    "CALLBACK_MODE=CUSTOM;CALLBACK_SHAPE=rahal://auth",
  );
  const unexpected = nativeSsoCallbackDiagnostic("rahal://auth?code=private-code");
  assert.equal(unexpected, "CALLBACK_MODE=CUSTOM;CALLBACK_SHAPE=UNEXPECTED");
  assert.doesNotMatch(unexpected, /private-code/);
});