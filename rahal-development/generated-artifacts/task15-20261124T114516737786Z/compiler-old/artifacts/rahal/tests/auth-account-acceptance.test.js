import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const auth = readFileSync(new URL("../app/auth.tsx", import.meta.url), "utf8");
const account = readFileSync(new URL("../app/account.tsx", import.meta.url), "utf8");
const translations = readFileSync(new URL("../localization/index.ts", import.meta.url), "utf8");

test("auth validates bad and duplicate email with localized, actionable messages", () => {
  assert.match(auth, /if \(!validEmail\(email\)\)\s*\{\s*setError\(t\("auth\.validEmail"\)\)/);
  assert.match(auth, /isDuplicateEmailError/);
  assert.match(auth, /auth\.emailAlreadyRegistered/);
  assert.match(translations, /"auth\.emailAlreadyRegistered": "An account already uses this email\. Sign in or use another email\."/);
  assert.match(translations, /"auth\.emailAlreadyRegistered": "هذا البريد الإلكتروني مرتبط بحساب بالفعل/);
});

test("authentication verification keeps the established Clerk code flow and name handoff", () => {
  assert.match(auth, /signUp\.password\(\{\s*emailAddress: email\.trim\(\),\s*password/s);
  assert.match(auth, /signUp\.verifications\.sendEmailCode\(\)/);
  assert.match(auth, /signUp\.verifications\.verifyEmailCode\(\{ code: code\.trim\(\) \}\)/);
  assert.match(auth, /await signUp\.finalize\(\)/);
  assert.match(auth, /PENDING_DISPLAY_NAME_KEY/);
  assert.match(auth, /password\.length < 15/);
  assert.match(auth, /auth\.passwordBreached/);
  assert.match(auth, /auth\.passwordConfirmation/);
});

test("Clerk auth failures use localized safe copy instead of raw provider messages", () => {
  assert.match(auth, /function localizedAuthError/);
  assert.match(auth, /return t\(fallbackKey\)/);
  assert.doesNotMatch(auth, /function errorMessage/);
  assert.doesNotMatch(auth, /setError\(errorMessage\(/);
  for (const key of ["auth.signInError", "auth.retryProvider", "auth.providerNeedsDetails", "auth.verificationSendError", "auth.verificationError", "auth.resetError"]) {
    assert.ok(auth.includes(key), `${key} should cover a user-visible auth error`);
  }
});

test("account screen reports bootstrap states and allows retry without claiming unverified email", () => {
  assert.match(account, /account\.bootstrapLoading/);
  assert.match(account, /account\.bootstrapSuccess/);
  assert.match(account, /account\.bootstrapError/);
  assert.match(account, /testID="account-bootstrap-retry"/);
  assert.match(account, /user\.primaryEmailAddress\?\.verification\?\.status === "verified"/);
  assert.match(account, /account\.emailUnverified/);
});

test("account password changes retain the secure 15-character and breached-password policy", () => {
  assert.match(account, /newPassword\.length < 15/);
  assert.match(account, /auth\.passwordMinimum/);
  assert.match(account, /auth\.passwordBreached/);
  assert.match(account, /account\.changePasswordError/);
});

test("new auth and account status messages are present for every selectable locale", () => {
  for (const locale of ["en", "ar", "tr"]) {
    const block = translations.slice(
      translations.indexOf(`Object.assign(commonTranslations.${locale}, {`),
      translations.indexOf("});", translations.indexOf(`Object.assign(commonTranslations.${locale}, {`)),
    );
    for (const key of [
      "auth.emailAlreadyRegistered",
      "auth.signInError",
      "auth.providerNeedsDetails",
      "auth.exploreGuest",
      "account.bootstrapLoading",
      "account.bootstrapSuccess",
      "account.bootstrapError",
      "account.emailUnverified",
      "account.changePasswordError",
      "account.signOutError",
    ]) {
      assert.ok(block.includes(`"${key}"`), `${locale} must translate ${key}`);
    }
  }
});