import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  getApiFailureKind,
  ResponseParseError,
} from "../../../lib/api-client-react/src/custom-fetch.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file: string) => readFileSync(join(root, file), "utf8");
const config = JSON.parse(read("app.json")) as {
  expo: {
    name: string;
    slug: string;
    version: string;
    scheme: string;
    ios: { bundleIdentifier: string; buildNumber: string; infoPlist: Record<string, string> };
    android: { package: string; versionCode: number; permissions: string[] };
    plugins: Array<string | [string, Record<string, unknown>]>;
  };
};

test("Phase 16 mobile store identifiers and build metadata are explicit", () => {
  assert.equal(config.expo.name, "RAHAL Motorcycle");
  assert.equal(config.expo.slug, "rahal");
  assert.match(config.expo.version, /^\d+\.\d+\.\d+$/);
  assert.equal(config.expo.scheme, "rahal");
  assert.equal(config.expo.ios.bundleIdentifier, "com.rahal.app");
  assert.match(config.expo.ios.buildNumber, /^\d+$/);
  assert.equal(config.expo.android.package, config.expo.ios.bundleIdentifier);
  assert.equal(config.expo.android.versionCode, 1);
});

test("Phase 16 declares only the permissions used by the mobile app", () => {
  const picker = config.expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === "expo-image-picker") as
    | [string, Record<string, unknown>]
    | undefined;
  const location = config.expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === "expo-location") as
    | [string, Record<string, unknown>]
    | undefined;
  assert.ok(picker);
  assert.equal(picker[1].cameraPermission, config.expo.ios.infoPlist.NSCameraUsageDescription);
  assert.equal(typeof picker[1].microphonePermission, "string");
  assert.equal(typeof picker[1].photosPermission, "string");
  assert.ok(location);
  assert.equal(typeof location[1].locationWhenInUsePermission, "string");
  assert.equal(config.expo.ios.infoPlist.NSLocationWhenInUseUsageDescription.length > 0, true);
  assert.equal(config.expo.ios.infoPlist.NSPhotoLibraryUsageDescription.length > 0, true);
  assert.equal(config.expo.ios.infoPlist.NSCameraUsageDescription.length > 0, true);
  assert.deepEqual(config.expo.android.permissions.sort(), [
    "ACCESS_BACKGROUND_LOCATION",
    "ACCESS_COARSE_LOCATION",
    "ACCESS_FINE_LOCATION",
    "FOREGROUND_SERVICE",
    "FOREGROUND_SERVICE_LOCATION",
    "POST_NOTIFICATIONS",
    "android.permission.CAMERA",
    "android.permission.RECORD_AUDIO",
  ]);
});

test("Phase 16 client source separates public configuration from server secrets", () => {
  const files = [
    "app.json",
    "app/_layout.tsx",
    "app/auth.tsx",
    "lib/runtimeConfig.ts",
    "lib/privateUpload.ts",
  ];
  const source = files.map(read).join("\n");
  assert.match(source, /EXPO_PUBLIC_DOMAIN/);
  assert.match(source, /EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY/);
  assert.doesNotMatch(source, /(?:CLERK_SECRET_KEY|DATABASE_URL|OPENAI_API_KEY|STRIPE_SECRET|SERVICE_ROLE_KEY)/);
  assert.match(read("package.json"), /EXPO_PUBLIC_APP_ENV=development/);
  assert.match(read("app/_layout.tsx"), /getRuntimeConfig\(\)[\s\S]*ConfigurationGate/);
});

test("Phase 16 shared API failure interpretation preserves graceful states", () => {
  assert.equal(getApiFailureKind(new TypeError("Failed to fetch")), "offline");
  assert.equal(getApiFailureKind({ status: 401 }), "expired-auth");
  assert.equal(getApiFailureKind({ status: 403 }), "unauthorized");
  assert.equal(getApiFailureKind({ status: 503 }), "unavailable");
  assert.equal(getApiFailureKind({ status: 422 }), "request");
  assert.equal(
    getApiFailureKind(new ResponseParseError(
      new Response("not-json", { status: 200, statusText: "OK" }),
      "not-json",
      new SyntaxError("Unexpected token"),
      { method: "GET", url: "https://api.example.test/api/health" },
    )),
    "malformed-response",
  );
  assert.equal(getApiFailureKind(new Error("unexpected response")), "unknown");

  assert.match(read("context/MaintenanceContext.tsx"), /return 'offline'/);
  assert.match(read("app/(tabs)/map.tsx"), /setLocationState\('denied'\)/);
  assert.match(read("app/(tabs)/ride.tsx"), /t\('ride\.permissionDenied'\)/);
  assert.match(read("app/(tabs)/ai.tsx"), /setError/);
});

test("account bootstrap uses authenticated Expo transport and a bounded explicit retry", () => {
  const layout = read("app/_layout.tsx");
  assert.doesNotMatch(layout, /Bearer transport is native-only/);
  assert.match(layout, /await waitForAuthToken\(\(\) => getToken\(\)/);
  assert.match(layout, /setAuthTokenGetter\(\(\) => getToken\(\)\)/);
  assert.match(layout, /transportState === 'error'/);
  assert.match(layout, /Retry sign-in/);
  assert.match(layout, /Continue to Garage \(development only\)/);
  assert.match(layout, /const expectedUserId = developmentMockEnabled[\s\S]*DEVELOPMENT_MOCK_USER_ID[\s\S]*startupFailure\.bypassed \|\| !isSignedIn[\s\S]*null/);
  assert.match(layout, /canUseDevelopmentStartupBypass\(runtimeConfig\.environment\)/);
  assert.match(layout, /if \(retryingRef\.current\) return/);
  assert.match(layout, /setBootstrapState\('ready'\)/);
  assert.match(layout, /setBootstrapError\(null\)/);
  assert.doesNotMatch(layout, /setInterval\([^)]*bootstrap/);
});

test("development fallback leaves the primary mobile shell mounted without API authority", () => {
  const layout = read("app/_layout.tsx");
  const tabs = read("app/(tabs)/_layout.tsx");
  const garage = read("app/(tabs)/garage.tsx");
  const home = read("app/(tabs)/index.tsx");
  assert.match(layout, /startupFailure\.bypassed\) return children/);
  assert.match(layout, /setAuthTokenGetter\(null\)/);
  assert.match(layout, /setSyncUserId\(developmentMockEnabled \? DEVELOPMENT_MOCK_USER_ID : null\)/);
  assert.match(layout, /<GarageProvider>/);
  for (const route of ["index", "garage", "ride", "map", "ai"]) {
    assert.match(tabs, new RegExp(`name=["']${route}["']`));
  }
  assert.match(garage, /testID="add-bike"/);
  assert.match(home, /testID="home-profile"/);
  assert.match(home, /router\.push\('\/account'/);
});

test("OAuth activates Clerk before authenticated startup owns garage navigation", () => {
  const auth = read("app/auth.tsx");
  const layout = read("app/_layout.tsx");
  const startup = read("lib/startupState.ts");
  assert.match(auth, /await setActive\(\{ session: createdSessionId \}\)/);
  assert.match(auth, /resolveOAuthCallback/);
  assert.match(auth, /setError\(localizedAuthError\(providerError, t, "auth\.retryProvider"\)\)/);
  assert.match(startup, /if \(isSignedIn && \(onAuthRoute \|\| onGuestRoute\)\) return GARAGE_ROUTE/);
  assert.match(layout, /<ClerkAuthTokenBridge>\s*\{contentWithConfiguration\}\s*<\/ClerkAuthTokenBridge>/);
});
