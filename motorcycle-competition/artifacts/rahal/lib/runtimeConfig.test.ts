import assert from "node:assert/strict";
import test from "node:test";
import { resolveRuntimeConfig } from "./runtimeConfig.ts";

const API = "https://api.example.test";
const WEB = "https://app.example.test";

function configured(environment: "development" | "preview" | "production") {
  return {
    EXPO_PUBLIC_APP_ENV: environment,
    EXPO_PUBLIC_API_URL: API,
    EXPO_PUBLIC_DOMAIN: "another-origin.replit.dev",
    EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: environment === "production"
      ? "pk_live_acceptance"
      : "pk_test_acceptance",
    EXPO_PUBLIC_CLERK_PROXY_URL: `${API}/api/__clerk`,
    EXPO_PUBLIC_WEB_ORIGIN: WEB,
  };
}

test("development honors the explicit backend instead of an inherited Metro domain", () => {
  const config = resolveRuntimeConfig({
    ...configured("development"),
    EXPO_PUBLIC_API_URL: "https://explicit-api.example.test",
    EXPO_PUBLIC_DOMAIN: "metro-session.replit.dev",
    EXPO_PUBLIC_CLERK_PROXY_URL: undefined,
  });
  assert.equal(config.apiBaseUrl, "https://explicit-api.example.test");
  assert.equal(config.clerkPublishableKey, "pk_test_acceptance");
  assert.deepEqual(config.errors, []);
});

test("development retains the legacy domain fallback without an explicit API URL", () => {
  const config = resolveRuntimeConfig({
    ...configured("development"),
    EXPO_PUBLIC_API_URL: undefined,
    EXPO_PUBLIC_DOMAIN: "metro-session.expo.replit.dev",
    EXPO_PUBLIC_CLERK_PROXY_URL: undefined,
  });
  assert.equal(config.apiBaseUrl, "https://metro-session.replit.dev");
  assert.deepEqual(config.errors, []);
});

test("an invalid explicit backend cannot silently fall back to the old domain", () => {
  const config = resolveRuntimeConfig({
    ...configured("development"),
    EXPO_PUBLIC_API_URL: "https://api.example.test/api",
  });
  assert.equal(config.apiBaseUrl, null);
  assert.match(config.errors.join(" "), /without credentials or a path/);
});

test("preview uses its explicit API, preview Clerk tenant, and matching proxy", () => {
  const config = resolveRuntimeConfig(configured("preview"));
  assert.equal(config.apiBaseUrl, API);
  assert.equal(config.clerkPublishableKey, "pk_test_acceptance");
  assert.equal(config.clerkProxyUrl, `${API}/api/__clerk`);
  assert.deepEqual(config.errors, []);
});

test("production uses its explicit API, live Clerk tenant, and matching proxy", () => {
  const config = resolveRuntimeConfig(configured("production"));
  assert.equal(config.apiBaseUrl, API);
  assert.equal(config.clerkPublishableKey, "pk_live_acceptance");
  assert.equal(config.clerkProxyUrl, `${API}/api/__clerk`);
  assert.deepEqual(config.errors, []);
});

test("standalone environments never fall back to EXPO_PUBLIC_DOMAIN", () => {
  for (const environment of ["preview", "production"] as const) {
    const values = configured(environment);
    const config = resolveRuntimeConfig({ ...values, EXPO_PUBLIC_API_URL: undefined });
    assert.equal(config.apiBaseUrl, null);
    assert.match(config.errors.join(" "), /API URL is not configured/);
  }
});

test("standalone environments reject localhost and Replit development API origins", () => {
  for (const origin of ["http://localhost:8080", "https://localhost", "https://workspace.replit.dev"]) {
    for (const environment of ["preview", "production"] as const) {
      const config = resolveRuntimeConfig({
        ...configured(environment),
        EXPO_PUBLIC_API_URL: origin,
      });
      assert.equal(config.apiBaseUrl, null, `${environment} unexpectedly accepted ${origin}`);
      assert.match(config.errors.join(" "), /development API domain/);
    }
  }
});

test("Clerk tenant and proxy origin must match the selected environment and API", () => {
  const wrongTenant = resolveRuntimeConfig({
    ...configured("production"),
    EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_acceptance",
  });
  assert.equal(wrongTenant.clerkPublishableKey, null);
  assert.match(wrongTenant.errors.join(" "), /matching Clerk publishable key tenant/);

  const wrongProxy = resolveRuntimeConfig({
    ...configured("preview"),
    EXPO_PUBLIC_CLERK_PROXY_URL: "https://other-api.example.test/api/__clerk",
  });
  assert.equal(wrongProxy.clerkProxyUrl, undefined);
  assert.match(wrongProxy.errors.join(" "), /selected API origin/);
});