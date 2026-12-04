const test = require("node:test");
const assert = require("node:assert/strict");
const { enableCoreLibraryDesugaring } = require("../plugins/withAndroidCoreLibraryDesugaring");

test("adds core library desugaring to the app module exactly once", () => {
  const input = [
    "android {",
    "    kotlinOptions { jvmTarget = '17' }",
    "}",
    "dependencies {",
    "    implementation('com.facebook.react:react-android')",
    "}",
  ].join("\n");
  const output = enableCoreLibraryDesugaring(input);
  assert.match(output, /android\s*\{\s*compileOptions\s*\{\s*coreLibraryDesugaringEnabled true/);
  assert.match(output, /dependencies\s*\{\s*coreLibraryDesugaring 'com\.android\.tools:desugar_jdk_libs_nio:2\.0\.4'/);
  assert.doesNotMatch(output, /com\.android\.tools:desugar_jdk_libs:2\.0\.4/);
  assert.equal(enableCoreLibraryDesugaring(output), output);
});

test("reuses existing compile options and rejects conflicting dependencies", () => {
  const input = "android {\n    compileOptions {\n        sourceCompatibility JavaVersion.VERSION_17\n    }\n}\ndependencies {\n}\n";
  const output = enableCoreLibraryDesugaring(input);
  assert.equal((output.match(/compileOptions/g) || []).length, 1);
  assert.match(output, /sourceCompatibility JavaVersion.VERSION_17/);
  assert.equal((output.match(/coreLibraryDesugaringEnabled true/g) || []).length, 1);
  assert.throws(
    () => enableCoreLibraryDesugaring("android {}\ndependencies {\n    coreLibraryDesugaring 'com.android.tools:desugar_jdk_libs:1.0.0'\n}"),
    /Unexpected existing/,
  );
});