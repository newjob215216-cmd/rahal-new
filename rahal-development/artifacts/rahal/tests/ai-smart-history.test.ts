import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { aiErrorKind } from "../lib/aiPhase15Policy.ts";
import { getRuntimeConfig } from "../lib/runtimeConfig.ts";

const originalEnv = { ...process.env };

test.afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in originalEnv)) delete process.env[key];
  }
  Object.assign(process.env, originalEnv);
});

test("the active injected domain replaces a stale explicit API URL", () => {
  process.env.EXPO_PUBLIC_APP_ENV = "development";
  process.env.EXPO_PUBLIC_API_URL = "https://stale-preview.replit.dev";
  process.env.EXPO_PUBLIC_DOMAIN = "active-preview.replit.dev";
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY = "pk_test_runtime";

  const config = getRuntimeConfig();
  assert.equal(config.apiBaseUrl, "https://active-preview.replit.dev");
  assert.equal(config.errors.length, 0);
});

test("an explicit API URL is a normalized fallback when no domain is injected", () => {
  process.env.EXPO_PUBLIC_APP_ENV = "development";
  process.env.EXPO_PUBLIC_API_URL = " https://api.example.com/// ";
  delete process.env.EXPO_PUBLIC_DOMAIN;
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY = "pk_test_runtime";

  const config = getRuntimeConfig();
  assert.equal(config.apiBaseUrl, "https://api.example.com");
  assert.equal(config.errors.length, 0);
});

test("the Expo packager hostname resolves to the shared physical-device API origin", () => {
  process.env.EXPO_PUBLIC_APP_ENV = "development";
  process.env.EXPO_PUBLIC_DOMAIN = "active-preview.expo.replit.dev";
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY = "pk_test_runtime";

  const config = getRuntimeConfig();
  assert.equal(config.apiBaseUrl, "https://active-preview.replit.dev");
  assert.equal(config.errors.length, 0);
});

test("production rejects insecure and Replit development API origins", () => {
  process.env.EXPO_PUBLIC_APP_ENV = "production";
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY = "pk_live_runtime";
  process.env.EXPO_PUBLIC_CLERK_PROXY_URL = "https://api.example.com/api/__clerk";
  delete process.env.EXPO_PUBLIC_DOMAIN;

  for (const url of ["http://api.example.com", "https://project.replit.dev", "https://localhost"]) {
    process.env.EXPO_PUBLIC_API_URL = url;
    const config = getRuntimeConfig();
    assert.equal(config.apiBaseUrl, null);
    assert.match(config.errors.join(" "), /Production cannot use a development API domain/);
  }
});


test("credit exhaustion opens the localized Plus sheet while rate limits remain distinct", async () => {
  assert.equal(aiErrorKind({ status: 402 }), "credits");
  assert.equal(aiErrorKind({ status: 429 }), "rate_limit");

  const [screen, localization] = await Promise.all([
    readFile(new URL("../app/(tabs)/ai.tsx", import.meta.url), "utf8"),
    readFile(new URL("../localization/index.ts", import.meta.url), "utf8"),
  ]);

  assert.match(screen, /<Modal[\s\S]*visible=\{showCreditUpsell\}/);
  assert.match(screen, /router\.push\("\/monetization"\)/);
  assert.match(screen, /testID="ai-new-chat"/);
  assert.match(screen, /stored\[contextId\] = item\.id/);
  assert.match(screen, /item\.title \|\| \(item\.motorcycleId \? t\("ai\.historyCurrent"\) : t\("ai\.generalMode"\)\)/);
  assert.match(localization, /"ai\.creditsUpsellTitle": "لقد استهلكت جميع نقاطك المتاحة!"/);
  assert.match(localization, /"ai\.creditsUpsellAction": "اشترك في رحال Plus للحصول على 130 نقطة فورية"/);
});

test("credit badge stays docked, shows remaining over capacity, and opens Plus", async () => {
  const [screen, localization] = await Promise.all([
    readFile(new URL("../app/(tabs)/ai.tsx", import.meta.url), "utf8"),
    readFile(new URL("../localization/index.ts", import.meta.url), "utf8"),
  ]);

  const scrollEnd = screen.indexOf("</ScrollView>");
  const badge = screen.indexOf('testID="ai-credit-badge"');
  const dockedFooter = screen.indexOf("styles.dockedFooterContainer");
  assert.ok(scrollEnd >= 0 && dockedFooter > scrollEnd && badge > dockedFooter, "credit badge must live in the fixed composer footer");
  assert.match(screen, /credits\.cap \?\? credits\.allowance/);
  assert.match(screen, /\{creditRemaining\} \/ \{creditCapacity\}/);
  assert.match(screen, /accessibilityLabel=\{creditBadgeLabel\}/);
  assert.match(screen, /accessibilityHint=\{t\("ai\.creditBadgeHint"\)\}/);
  assert.match(screen, /onPress=\{\(\) => router\.push\("\/monetization"\)\}/);
  assert.match(screen, /flexDirection: rtl \? "row-reverse" : "row"/);
  for (const key of ["ai.creditBadgeAccessibility", "ai.creditBadgeHint"]) {
    const count = [...localization.matchAll(new RegExp(`"${key.replaceAll(".", "\\.")}"\\s*:\\s*"`, "g"))].length;
    assert.ok(count >= 3, `${key} must have EN/AR/TR base values`);
  }
});

test("Assistant hides unreachable API endpoint details from riders", async () => {
  const screen = await readFile(new URL("../app/(tabs)/ai.tsx", import.meta.url), "utf8");
  assert.match(screen, /getApiFailureKind\(error\) === "offline"/);
  assert.match(screen, /return unavailableMessage/);
  assert.doesNotMatch(screen, /setError\(errorMessage\([^,]+\)\)/);
});
