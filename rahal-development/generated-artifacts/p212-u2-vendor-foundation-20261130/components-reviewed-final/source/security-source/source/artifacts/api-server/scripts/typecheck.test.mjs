import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import ts from "typescript";
import { compilationInputs, compileBoundary, validationInputs, selectedBoundaries, runBoundaries } from "./typecheck.mjs";

const apiRoot = path.resolve(import.meta.dirname, "..");

test("all original roots belong to exactly one compilation boundary", () => {
  const files = [
    "src/app.ts", "src/test/phase9.integration.test.ts",
    "src/test/healthV9Oracle/currentOperationDriver.config.ts",
    "src/test/healthV9Oracle/currentOperationDriver.test.ts",
  ].map(file => path.join(apiRoot, file));
  const split = compilationInputs(files);
  assert.deepEqual(split.current, files.slice(0, 2));
  assert.deepEqual(split.historical, files.slice(2));
  assert.deepEqual([...split.current, ...split.historical].sort(), [...files].sort());
});

test("the live API config loses no compilation roots", () => {
  const config = ts.readConfigFile(path.join(apiRoot, "tsconfig.json"), ts.sys.readFile);
  assert.equal(config.error, undefined);
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, apiRoot);
  assert.deepEqual(parsed.errors, []);
  const split = compilationInputs(parsed.fileNames);
  assert.equal(split.historical.length, 2);
  assert.deepEqual([...split.current, ...split.historical].sort(), [...parsed.fileNames].sort());
  assert.equal(new Set([...split.current, ...split.historical]).size, parsed.fileNames.length);
});

test("application, tests and historical roots form a complete disjoint partition", () => {
  const files = ["src/app.ts", "src/test/phase9.integration.test.ts", "src/lib/mapProviders.test.ts",
    "src/test/qualificationDependencies.d.ts",
    "src/test/healthV9Oracle/currentOperationDriver.test.ts",
    "src/test/healthV9Oracle/currentOperationDriver.config.ts"].map(file => path.join(apiRoot, file));
  const split = validationInputs(files);
  assert.deepEqual(split.application, files.slice(0, 1));
  assert.deepEqual(split.tests, files.slice(1, 4));
  assert.deepEqual(split.historical, files.slice(4));
  assert.deepEqual(Object.values(split).flat().sort(), [...files].sort());
});

test("routine checks select both current boundaries, never historical qualification", () => {
  assert.deepEqual(selectedBoundaries(), ["application", "tests"]);
  assert.deepEqual(selectedBoundaries("historical"), ["historical"]);
  assert.deepEqual(selectedBoundaries("all"), ["application", "tests", "historical"]);
  assert.throws(() => selectedBoundaries("ignore-errors"), /Unknown typecheck scope/);
});

test("combined checking retains a historical failure and continues after current errors", () => {
  const visited = [];
  const result = runBoundaries("all", { application: [], tests: [], historical: [] }, {}, (name, files, options, historical) => {
    visited.push([name, historical, Boolean(options.paths?.["@workspace/db"])]);
    return name === "tests" ? 3 : name === "historical" ? 1 : 0;
  });
  assert.equal(result, 4);
  assert.deepEqual(visited, [["application", false, false], ["tests", false, false], ["historical", true, true]]);
});

test("routine checking cannot silently succeed when current tests fail", () => {
  const visited = [];
  assert.equal(runBoundaries("current", { application: [], tests: [], historical: [] }, {}, name => {
    visited.push(name);
    return name === "tests" ? 1 : 0;
  }), 1);
  assert.deepEqual(visited, ["application", "tests"]);
});

function check(source, historical = false, options = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), "rahal-typecheck-"));
  const file = path.join(dir, "input.ts");
  writeFileSync(file, source);
  try {
    return compileBoundary("regression fixture", [file], {
      noEmit: true, strict: true, skipLibCheck: true,
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler, types: [],
      ...options,
    }, historical);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test("current compilation rejects an ordinary type error", () => {
  assert.ok(check('const value: number = "not a number"; export { value };') > 0);
});

test("ambient Node types resolve in the API context when called from workspace root", () => {
  assert.equal(check('import type { IncomingMessage } from "node:http"; let message: IncomingMessage | undefined; export { message };', false, { types: ["node"] }), 0);
});

test("historical compilation also rejects an ordinary type error", () => {
  assert.ok(check('const value: number = "not a number"; export { value };', true) > 0);
});

test("historical dependency fallback preserves installed package declarations", () => {
  assert.equal(check('import type { PoolClient } from "pg"; let value: PoolClient | undefined; export { value };', true), 0);
});

test("dependency fallback does not hide invalid installed-package types", () => {
  assert.ok(check('import type { PoolClient } from "pg"; const value: PoolClient = 123; export { value };', true) > 0);
});

test("the historical dependency fallback is not enabled for current compilation", () => {
  assert.ok(check('import type { PoolClient } from "pg"; let value: PoolClient | undefined; export { value };') > 0);
});

test("implicit parameters are still rejected in historical compilation", () => {
  assert.ok(check('export function observe(value) { return value; }', true) > 0);
});

test("missing relative historical source imports are never substituted", () => {
  assert.ok(check('import { missing } from "./not-a-source-file"; export { missing };', true) > 0);
});

test("current checking refuses an accidental transitive historical source dependency", () => {
  const source = path.resolve(apiRoot, "../../docs/health-v9-native-qualification/native.vitest.config.ts");
  assert.ok(check(`export { default } from ${JSON.stringify(source)};`, false,
    { types: ["node"], allowImportingTsExtensions: true }) > 0);
});

test("compilation does not execute a qualification fixture", () => {
  assert.equal(check('throw new Error("MUST_NOT_EXECUTE"); export {};', true), 0);
});
