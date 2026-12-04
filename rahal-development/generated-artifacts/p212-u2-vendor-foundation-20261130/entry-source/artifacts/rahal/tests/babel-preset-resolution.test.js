const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const appRoot = path.join(__dirname, "..");
const app = require(path.join(appRoot, "package.json"));
const expo = require(path.join(appRoot, "node_modules/expo/package.json"));

test("RAHAL directly declares the Babel preset compatible with its installed Expo SDK", () => {
  const presetVersion = app.devDependencies["babel-preset-expo"];
  assert.equal(presetVersion, expo.dependencies["babel-preset-expo"].replace(/^~/, ""));
  assert.equal(
    require(require.resolve("babel-preset-expo/package.json", { paths: [appRoot] })).version,
    presetVersion,
  );
});

test("the Expo Babel configuration uses the app-resolvable preset", () => {
  const babel = require(path.join(appRoot, "babel.config.js"))({ cache() {} });
  assert.equal(babel.presets[0][0], "babel-preset-expo");
  assert.equal(babel.presets[0][1].unstable_transformImportMeta, true);
  assert.ok(require.resolve(babel.presets[0][0], { paths: [appRoot] }));
});