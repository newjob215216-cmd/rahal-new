import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const read = (file: string) => readFileSync(file, "utf8");
const auth = read("app/auth.tsx");
const garage = read("app/(tabs)/garage.tsx");
const context = read("context/GarageContext.tsx");
const translations = read("localization/index.ts");

test("signup enforces Clerk's minimum password policy and localizes provider failures", () => {
  assert.match(auth, /password\.length < 15/);
  assert.match(auth, /signUp\.password\(\{\s*emailAddress: email\.trim\(\),\s*password/s);
  assert.match(auth, /signupProviderError\(result\)/);
  assert.match(auth, /candidate\.errors\?\.length/);
  assert.match(auth, /auth\.passwordMinimum/);
  assert.match(auth, /isBreachedPasswordError/);
  assert.match(auth, /auth\.passwordBreached/);
  assert.match(auth, /auth\.createError/);
  assert.doesNotMatch(auth, /Use at least 8 characters for your password/);
  assert.doesNotMatch(auth, /errorMessage\(result\.error, "We could not create/);
});

test("all signup validation and verification failures use localized safe messages", () => {
  const signup = auth.slice(auth.indexOf("const submitSignUp"), auth.indexOf("const startForgotPassword"));
  for (const key of [
    "auth.fullNameRequired",
    "auth.validEmail",
    "auth.passwordConfirmation",
    "auth.enterEmailCode",
    "auth.verificationError",
  ]) assert.match(signup, new RegExp(`t\\("${key.replaceAll(".", "\\.")}"\\)`), `${key} must be used by signup`);
  assert.match(signup, /localizedAuthError\([^\n]+t, "auth\.verificationSendError"\)/);
  assert.doesNotMatch(signup, /errorMessage\(codeResult\.error/);
  assert.doesNotMatch(signup, /errorMessage\(result\.error/);
  assert.doesNotMatch(signup, /errorMessage\(verifyError/);
  assert.doesNotMatch(signup, /errorMessage\(resendError/);
});

test("password reset enforces the same 15-character policy and maps Clerk failures safely", () => {
  const reset = auth.slice(auth.indexOf("const finishForgotPassword"), auth.indexOf("const title"));
  assert.match(reset, /password\.length < 15/);
  assert.match(reset, /setError\(t\("auth\.passwordMinimum"\)\)/);
  assert.match(reset, /isBreachedPasswordError/);
  assert.match(reset, /isPasswordLengthError/);
  assert.match(reset, /t\("auth\.resetError"\)/);
  assert.doesNotMatch(reset, /Use at least 8 characters/);
  assert.doesNotMatch(reset, /errorMessage\(result\.error/);
  assert.doesNotMatch(reset, /errorMessage\(passwordError/);
});

test("accepted unique signup passwords continue to Clerk and verification", () => {
  const submit = auth.slice(auth.indexOf("const submitSignUp"), auth.indexOf("const verifySignUpCode"));
  assert.match(submit, /await signUp\.password/);
  assert.match(submit, /setMode\("signup-verify"\)/);
  assert.doesNotMatch(submit, /errorMessage\(providerError/);
});

test("signup and Garage sync copy covers every supported rider locale", () => {
  const catalog = translations.slice(translations.indexOf("const coreTranslations"), translations.indexOf("const commonTranslations"));
  for (const key of ["auth.fullNameRequired", "auth.passwordConfirmation", "auth.verificationSendError", "auth.verificationError", "auth.resetError", "auth.passwordMinimum", "auth.passwordBreached", "auth.createError", "garage.syncError"]) {
    assert.equal([...catalog.matchAll(new RegExp(`"${key.replaceAll(".", "\\.")}"\\s*:`, "g"))].length, 3, `${key} needs EN/AR/TR values`);
  }
  assert.match(translations.slice(translations.indexOf("const saudiTranslations"), translations.indexOf('commonTranslations["ar-SA"]')), /"garage\.syncError"\s*:/);
  assert.match(translations.slice(translations.indexOf("const saudiTranslations"), translations.indexOf('commonTranslations["ar-SA"]')), /"auth\.passwordBreached"\s*:/);
  assert.match(translations.slice(translations.indexOf("const saudiTranslations"), translations.indexOf('commonTranslations["ar-SA"]')), /"auth\.verificationError"\s*:/);
  assert.match(translations.slice(translations.indexOf("const saudiTranslations"), translations.indexOf('commonTranslations["ar-SA"]')), /"auth\.resetError"\s*:/);
});

test("Garage exposes a localized retry and retries transient authenticated reconciliation", () => {
  assert.match(garage, /testID="garage-sync-retry"/);
  assert.match(garage, /onPress=\{refreshHistory\}/);
  assert.match(context, /syncRetryAttempt\.current < 2/);
  assert.match(context, /failure === 'expired-auth' \|\| failure === 'unauthorized' \|\| failure === 'offline' \|\| failure === 'unavailable'/);
  assert.match(context, /!active \|\| capturedUserId !== syncUserId \|\| capturedGeneration !== generation\.current/);
  assert.match(context, /setSyncError\('GARAGE_SYNC_FAILED'\)/);
  assert.match(context, /syncUserId === effectiveUserId/);
});