const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const plugin = require(path.join(root, "plugins/withGoogleMapsNavigation.js"));
const source = fs.readFileSync(path.join(root, "plugins/withGoogleMapsNavigation.js"), "utf8");
const app = fs.readFileSync(path.join(root, "app.config.js"), "utf8");
const json = JSON.parse(fs.readFileSync(path.join(root, "app.json"), "utf8"));

test("native navigation configuration has platform-separated keys and requirements", () => {
  assert.match(source, /GOOGLE_MAPS_IOS_API_KEY/);
  assert.match(source, /GOOGLE_MAPS_ANDROID_API_KEY/);
  assert.doesNotMatch(source, /EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY/);
  assert.doesNotMatch(source, /EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_API_KEY/);
  assert.match(app, /EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY/);
  assert.equal("newArchEnabled" in json.expo, false);
  assert.equal("deploymentTarget" in json.expo.ios, false);
  assert.equal("minSdkVersion" in json.expo.android, false);
  assert.match(source, /coreLibraryDesugaring/);
  assert.match(source, /RCT_NEW_ARCH_ENABLED/);
  assert.equal("googleMapsWebApiKey" in json.expo.extra, false);
});

test("web map metadata only uses an explicitly public environment key", () => {
  const configPath = path.join(root, "app.config.js");
  const names = ["EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY", "EXPO_PUBLIC_GOOGLE_MAPS_API_KEY", "GOOGLE_MAPS_API_KEY"];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  try {
    for (const name of names) delete process.env[name];
    process.env.GOOGLE_MAPS_API_KEY = "server-only-test-key";
    delete require.cache[require.resolve(configPath)];
    assert.equal("googleMapsWebApiKey" in require(configPath)({ config: { extra: {} } }).extra, false);
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY = "public-test-key";
    delete require.cache[require.resolve(configPath)];
    assert.equal(require(configPath)({ config: { extra: {} } }).extra.googleMapsWebApiKey, "public-test-key");
  } finally {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
    delete require.cache[require.resolve(configPath)];
  }
});

test("plugin avoids duplicate native edits", () => {
  assert.match(source, /includes\(marker\)/);
  assert.match(source, /new Set/);
  assert.match(JSON.stringify(json.expo.plugins), /withGoogleMapsNavigation/);
});

test("MapLibre beta prebuild profile excludes Google config plugin", () => {
  const configPath = path.join(root, "app.config.js");
  const previous = process.env.RAHAL_NATIVE_PROFILE;
  try {
    process.env.RAHAL_NATIVE_PROFILE = "maplibre-beta";
    delete require.cache[require.resolve(configPath)];
    const config = require(configPath)({ config: { plugins: [
      "@maplibre/maplibre-react-native",
      "./plugins/withGoogleMapsNavigation",
    ] } });
    assert.deepEqual(config.plugins, [
      "@maplibre/maplibre-react-native",
      "./plugins/withAndroidCoreLibraryDesugaring",
    ]);
    assert.equal(config.extra.nativeBuildProfile, "maplibre-beta");
    assert.equal(config.extra.mapStack, "beta");
    assert.deepEqual(config.autolinking.exclude, [
      "@googlemaps/react-native-navigation-sdk",
    ]);
    assert.ok(config.mods?.android?.settingsGradle, "beta profile must patch React Native Android autolinking");
    assert.match(app, /rahalRnConfigCommand/);
    assert.match(app, /expoAutolinking\.rnConfigCommand \+ \["--exclude"/);
    assert.match(app, /GOOGLE_NAVIGATION_PACKAGE/);
    assert.doesNotMatch(app, /System\.getenv\('RAHAL_NATIVE_PROFILE'\)/, "the beta's generated native profile must not depend on build-time shell variables");
  } finally {
    if (previous === undefined) delete process.env.RAHAL_NATIVE_PROFILE;
    else process.env.RAHAL_NATIVE_PROFILE = previous;
    delete require.cache[require.resolve(configPath)];
  }
});

test("default profile keeps Google plugin and default stack metadata", () => {
  const configPath = path.join(root, "app.config.js");
  const previous = process.env.RAHAL_NATIVE_PROFILE;
  try {
    delete process.env.RAHAL_NATIVE_PROFILE;
    delete require.cache[require.resolve(configPath)];
    const config = require(configPath)({ config: { plugins: [
      "@maplibre/maplibre-react-native",
      "./plugins/withGoogleMapsNavigation",
    ] } });
    assert.deepEqual(config.plugins, [
      "@maplibre/maplibre-react-native",
      "./plugins/withGoogleMapsNavigation",
    ]);
    assert.equal(config.extra.nativeBuildProfile, "google-default");
    assert.equal(config.extra.mapStack, "default");
    assert.equal(config.autolinking, undefined);
    assert.equal(config.mods, undefined);
  } finally {
    if (previous === undefined) delete process.env.RAHAL_NATIVE_PROFILE;
    else process.env.RAHAL_NATIVE_PROFILE = previous;
    delete require.cache[require.resolve(configPath)];
  }
});

test("unknown native profiles fail closed", () => {
  const configPath = path.join(root, "app.config.js");
  const previous = process.env.RAHAL_NATIVE_PROFILE;
  try {
    process.env.RAHAL_NATIVE_PROFILE = "typo-profile";
    delete require.cache[require.resolve(configPath)];
    assert.throws(() => require(configPath), /Unsupported RAHAL_NATIVE_PROFILE: typo-profile/);
  } finally {
    if (previous === undefined) delete process.env.RAHAL_NATIVE_PROFILE;
    else process.env.RAHAL_NATIVE_PROFILE = previous;
    delete require.cache[require.resolve(configPath)];
  }
});

test("Swift and Objective-C calls are inside launch methods and imports are once", () => {
  const swift = 'import UIKit\nclass AppDelegate: NSObject {\n  func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {\n    return true\n  }\n}';
  const objc = '#import <UIKit/UIKit.h>\n@implementation AppDelegate\n- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions {\n return YES;\n}\n@end';
  for (const [input, call, mapsCount] of [[swift, "GMSServices.provideAPIKey", 1], [objc, "[GMSServices provideAPIKey", 2]]) {
    const output = plugin.injectAppDelegate(input, "test-key");
    assert.equal((output.match(/GoogleMaps/g) || []).length, mapsCount);
    assert.equal((output.match(new RegExp(call.replace(/[()[\].]/g, "\\$&"), "g")) || []).length, 1);
    assert.ok(output.indexOf(call) > output.indexOf("didFinishLaunchingWithOptions"));
    assert.equal(plugin.injectAppDelegate(output, "test-key"), output);
  }
});

test("Gradle edits reuse existing blocks", () => {
  const gradle = "android {\n compileOptions {\n }\n defaultConfig { minSdkVersion 21 }\n}\ndependencies {\n}";
  const output = plugin.editGradle(gradle, "android-key");
  assert.equal((output.match(/compileOptions/g) || []).length, 1);
  assert.equal((output.match(/dependencies/g) || []).length, 1);
  assert.match(output, /minSdkVersion 24/);
  assert.match(output, /desugar_jdk_libs_nio:2.0.4/);
});