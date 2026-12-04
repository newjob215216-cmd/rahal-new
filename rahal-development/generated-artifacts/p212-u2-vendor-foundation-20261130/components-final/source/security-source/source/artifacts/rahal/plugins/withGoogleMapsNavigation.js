const {
  withAndroidManifest,
  withAppBuildGradle,
  withGradleProperties,
  withInfoPlist,
  withPodfile,
} = require("expo/config-plugins");

const IOS_KEY = "GOOGLE_MAPS_IOS_API_KEY";
const ANDROID_KEY = "GOOGLE_MAPS_ANDROID_API_KEY";

function nativeKey(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}; configure it before native prebuild.`);
  return value;
}

function addOnce(source, marker, insertion) {
  return source.includes(marker) ? source : `${source.trimEnd()}\n${insertion}\n`;
}

function injectAppDelegate(source, key) {
  const swift = /\bimport\s+(Expo|UIKit|React)\b/.test(source);
  const importLine = swift ? "import GoogleMaps" : "#import <GoogleMaps/GoogleMaps.h>";
  let result = source;
  if (!result.includes(swift ? "import GoogleMaps" : "#import <GoogleMaps/GoogleMaps.h>")) {
    const imports = result.match(/^(?:#import.*|import .*)$/gm);
    result = imports?.length
      ? result.replace(imports[imports.length - 1], `${imports[imports.length - 1]}\n${importLine}`)
      : `${importLine}\n${result}`;
  }
  const call = swift
    ? `GMSServices.provideAPIKey("${key}")`
    : `[GMSServices provideAPIKey:@"${key}"];`;
  if (result.includes(call)) return result;
  const method = swift
    ? /((?:override\s+)?func application\([^{}]*didFinishLaunchingWithOptions[^{}]*\)\s*->\s*Bool\s*\{)/
    : /(-\s*\(BOOL\)application:[^{]*didFinishLaunchingWithOptions:[^{]*\{)/;
  if (!method.test(result)) {
    throw new Error("Could not find AppDelegate didFinishLaunchingWithOptions method.");
  }
  return result.replace(method, `$1\n  ${call}`);
}

function editGradle(source, key) {
  let result = source.replace(
    /minSdkVersion\s+[^\s\n]+/,
    "minSdkVersion 24",
  );
  if (!result.includes("coreLibraryDesugaringEnabled")) {
    const compileOptions = /compileOptions\s*\{([\s\S]*?)\n\s*\}/m;
    result = compileOptions.test(result)
      ? result.replace(compileOptions, (block) =>
          block.replace(/\n\s*\}/, "\n        coreLibraryDesugaringEnabled true\n    }"),
        )
      : result.replace(
          /android\s*\{/,
          "android {\n    compileOptions {\n        coreLibraryDesugaringEnabled true\n    }",
        );
  }
  if (!result.includes("desugar_jdk_libs_nio:2.0.4")) {
    const dependencies = /dependencies\s*\{([\s\S]*?)\n\}/m;
    result = dependencies.test(result)
      ? result.replace(dependencies, (block) =>
          block.replace(/\n\}/, "\n    coreLibraryDesugaring 'com.android.tools:desugar_jdk_libs_nio:2.0.4'\n}"),
        )
      : `${result.trimEnd()}\ndependencies {\n    coreLibraryDesugaring 'com.android.tools:desugar_jdk_libs_nio:2.0.4'\n}\n`;
  }
  if (!result.includes("googleMapsApiKey")) {
    result = `${result.trimEnd()}\nandroid.defaultConfig.manifestPlaceholders = [googleMapsApiKey: "${key}"]\n`;
  }
  return result;
}

function withGoogleMapsNavigation(config) {
  config = withInfoPlist(config, (mod) => {
    nativeKey(IOS_KEY);
    mod.modResults.UIBackgroundModes = Array.from(
      new Set([...(mod.modResults.UIBackgroundModes || []), "location", "audio"]),
    );
    return mod;
  });
  config = withAndroidManifest(config, (mod) => {
    const key = nativeKey(ANDROID_KEY);
    const permissions = mod.modResults.manifest["uses-permission"] || [];
    for (const name of [
      "android.permission.ACCESS_COARSE_LOCATION",
      "android.permission.ACCESS_FINE_LOCATION",
      "android.permission.ACCESS_BACKGROUND_LOCATION",
      "android.permission.FOREGROUND_SERVICE",
      "android.permission.FOREGROUND_SERVICE_LOCATION",
      "android.permission.RECORD_AUDIO",
    ]) {
      if (!permissions.some((p) => p.$?.["android:name"] === name))
        permissions.push({ $: { "android:name": name } });
    }
    mod.modResults.manifest["uses-permission"] = permissions;
    const application = mod.modResults.manifest.application?.[0];
    if (application) {
      const metadata = application["meta-data"] || [];
      if (!metadata.some((m) => m.$?.["android:name"] === "com.google.android.geo.API_KEY"))
        metadata.push({ $: { "android:name": "com.google.android.geo.API_KEY", "android:value": "${googleMapsApiKey}" } });
      application["meta-data"] = metadata;
    }
    return mod;
  });
  config = withGradleProperties(config, (mod) => {
    for (const key of ["android.useAndroidX", "android.enableJetifier"]) {
      if (!mod.modResults.some((p) => p.key === key))
        mod.modResults.push({ type: "property", key, value: "true" });
    }
    return mod;
  });
  config = withAppBuildGradle(config, (mod) => {
    mod.modResults.contents = editGradle(mod.modResults.contents, nativeKey(ANDROID_KEY));
    return mod;
  });
  config = require("expo/config-plugins").withPodfile(config, (mod) => {
    nativeKey(IOS_KEY);
    let contents = mod.modResults.contents;
    contents = contents.replace(/platform :ios,\s*['"][^'"]+['"]/, "platform :ios, '16.0'");
    contents = addOnce(contents, "RCT_NEW_ARCH_ENABLED", "ENV['RCT_NEW_ARCH_ENABLED'] = '1'");
    mod.modResults.contents = contents;
    return mod;
  });
  config = require("expo/config-plugins").withAppDelegate(config, (mod) => {
    mod.modResults.contents = injectAppDelegate(mod.modResults.contents, nativeKey(IOS_KEY));
    return mod;
  });
  return config;
}

module.exports = withGoogleMapsNavigation;
module.exports.withGoogleMapsNavigation = withGoogleMapsNavigation;
module.exports.injectAppDelegate = injectAppDelegate;
module.exports.editGradle = editGradle;