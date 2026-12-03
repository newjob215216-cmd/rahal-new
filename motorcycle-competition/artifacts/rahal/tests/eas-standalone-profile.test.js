const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const profiles = JSON.parse(fs.readFileSync(path.join(root, "eas.json"), "utf8")).build;

test("standalone beta makes a release-mode installable APK using the existing native isolation", () => {
  const preview = profiles["preview-maplibre-beta"];
  assert.ok(preview);
  assert.equal(preview.developmentClient, false);
  assert.equal(preview.distribution, "internal");
  assert.equal(preview.android.buildType, "apk");
  assert.equal(preview.env.RAHAL_NATIVE_PROFILE, "maplibre-beta");
  assert.equal(preview.env.EXPO_PUBLIC_MAP_STACK, "beta");
  assert.equal(preview.env.EXPO_PUBLIC_APP_ENV, "preview");
  assert.equal(preview.environment, "preview");
  assert.equal(preview.android.gradleCommand, undefined);
});

test("production MapLibre profile is a standalone production-environment APK", () => {
  const production = profiles["production-maplibre"];
  assert.ok(production);
  assert.equal(production.developmentClient, false);
  assert.equal(production.distribution, "internal");
  assert.equal(production.android.buildType, "apk");
  assert.equal(production.environment, "production");
  assert.equal(production.env.EXPO_PUBLIC_APP_ENV, "production");
  assert.equal(production.env.RAHAL_NATIVE_PROFILE, "maplibre-beta");
  assert.equal(production.env.EXPO_PUBLIC_MAP_STACK, "beta");
});

test("existing development and Google-default profiles remain development clients", () => {
  assert.equal(profiles["development-maplibre-beta"].developmentClient, true);
  assert.equal(profiles["development-maplibre-beta"].env.RAHAL_NATIVE_PROFILE, "maplibre-beta");
  assert.equal(profiles["development-google-default"].developmentClient, true);
  assert.equal(profiles["development-google-default"].env.RAHAL_NATIVE_PROFILE, "google-default");
  assert.equal(profiles["development-google-default"].env.EXPO_PUBLIC_MAP_STACK, "default");
});

test("standalone profiles require explicit API, tenant key, proxy, and web origin before build", () => {
  const configPath = path.join(root, "app.config.js");
  for (const [name, environment, key] of [
    ["preview-maplibre-beta", "preview", "pk_test_acceptance"],
    ["production-maplibre", "production", "pk_live_acceptance"],
  ]) {
    const previous = {
      EAS_BUILD_PROFILE: process.env.EAS_BUILD_PROFILE,
      RAHAL_NATIVE_PROFILE: process.env.RAHAL_NATIVE_PROFILE,
      EXPO_PUBLIC_MAP_STACK: process.env.EXPO_PUBLIC_MAP_STACK,
      EXPO_PUBLIC_APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
      EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
      EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY,
      EXPO_PUBLIC_CLERK_PROXY_URL: process.env.EXPO_PUBLIC_CLERK_PROXY_URL,
      EXPO_PUBLIC_WEB_ORIGIN: process.env.EXPO_PUBLIC_WEB_ORIGIN,
    };
    try {
      process.env.EAS_BUILD_PROFILE = name;
      process.env.RAHAL_NATIVE_PROFILE = "maplibre-beta";
      process.env.EXPO_PUBLIC_MAP_STACK = "beta";
      process.env.EXPO_PUBLIC_APP_ENV = environment;
      delete process.env.EXPO_PUBLIC_API_URL;
      delete process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
      delete process.env.EXPO_PUBLIC_CLERK_PROXY_URL;
      delete process.env.EXPO_PUBLIC_WEB_ORIGIN;
      delete require.cache[require.resolve(configPath)];
      assert.throws(() => require(configPath), /EXPO_PUBLIC_API_URL/);
      process.env.EXPO_PUBLIC_API_URL = "https://api.example.test";
      process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY = key;
      process.env.EXPO_PUBLIC_CLERK_PROXY_URL = "https://api.example.test/api/__clerk";
      process.env.EXPO_PUBLIC_WEB_ORIGIN = "https://app.example.test";
      delete require.cache[require.resolve(configPath)];
      assert.doesNotThrow(() => require(configPath));

      process.env.EXPO_PUBLIC_API_URL = "https://localhost";
      delete require.cache[require.resolve(configPath)];
      assert.throws(() => require(configPath), /EXPO_PUBLIC_API_URL/);

      process.env.EXPO_PUBLIC_API_URL = "https://api.example.test";
      process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY = environment === "production"
        ? "pk_test_acceptance"
        : "pk_live_acceptance";
      delete require.cache[require.resolve(configPath)];
      assert.throws(() => require(configPath), /EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY/);
    } finally {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
      delete require.cache[require.resolve(configPath)];
    }
  }
});