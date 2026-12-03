import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const authSource = readFileSync(new URL("../app/auth.tsx", import.meta.url), "utf8");
const config = JSON.parse(readFileSync(new URL("../app.json", import.meta.url), "utf8")).expo;
const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("iOS Apple button uses Clerk's native Apple flow, not the OAuth strategy", () => {
  assert.match(authSource, /import \{ useSignInWithApple \} from "@clerk\/expo\/apple"/);
  assert.match(authSource, /if \(Platform\.OS !== "ios"\) \{\s*await signInWithProvider\("oauth_apple"\);\s*return;/);
  assert.match(authSource, /await startAppleAuthenticationFlow\(\)/);
  assert.match(authSource, /await setActive\(\{ session: createdSessionId \}\)/);
  assert.equal(
    (authSource.match(/provider="Apple" onPress=\{\(\) => void signInWithApple\(\)\}/g) || []).length,
    2,
  );
  assert.equal(authSource.includes('signInWithProvider("oauth_apple")}'), false);
});

test("native Apple dependency and entitlement plugins are configured; Google flow remains", () => {
  assert.ok(packageJson.dependencies["expo-apple-authentication"]);
  assert.ok(packageJson.dependencies["expo-crypto"]);
  assert.ok(config.plugins.includes("expo-apple-authentication"));
  assert.ok(config.plugins.includes("@clerk/expo"));
  assert.equal(config.ios.bundleIdentifier, "com.rahal.app");
  assert.equal(
    (authSource.match(/provider="Google" onPress=\{\(\) => void signInWithGoogle\(\)\}/g) || []).length,
    2,
  );
});

test("Clerk v4 password signup sends only supported credentials and preserves Unicode name after verification", () => {
  const passwordCall = authSource.match(/signUp\.password\(\{([\s\S]*?)\}\)/)?.[1] ?? "";
  assert.match(passwordCall, /emailAddress:\s*email\.trim\(\)/);
  assert.match(passwordCall, /password/);
  assert.doesNotMatch(passwordCall, /\b(firstName|lastName|username)\s*:/);
  assert.match(authSource, /pendingDisplayName/);
  assert.match(authSource, /currentUser[\s\S]*?\.update\(\{[\s\S]*?firstName: pendingDisplayName\.firstName/);
  assert.match(authSource, /setPendingDisplayName\(\{ firstName, lastName \}\)/);
});