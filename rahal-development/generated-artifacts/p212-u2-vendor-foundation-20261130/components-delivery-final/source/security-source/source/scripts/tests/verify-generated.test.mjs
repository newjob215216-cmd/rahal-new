import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { generatedPaths, snapshot, compare, verifyGenerated } from "../verify-generated.mjs";
import { validateOpenApi } from "../validate-openapi.mjs";

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "rahal-verifier-test-"));
  for (const path of [...generatedPaths, "lib/api-spec"]) mkdirSync(join(root, path), { recursive: true });
  for (const path of generatedPaths) writeFileSync(join(root, path, "retained.ts"), "original bytes\n");
  writeFileSync(join(root, "lib/api-spec/openapi.yaml"), 'openapi: 3.0.3\ninfo: {title: Test, version: "1"}\npaths: {}\n');
  return root;
}

test("invalid OpenAPI is rejected before generation; tracked output stays byte-identical", async () => {
  const root = fixture(), before = snapshot(root);
  let called = false;
  writeFileSync(join(root, "lib/api-spec/openapi.yaml"), 'openapi: 3.0.3\ninfo: {title: Test, version: "1"}\npaths:\n  /test:\n    get:\n      responses:\n        "409": {description: Invalid, expired}\n');
  try {
    await assert.rejects(verifyGenerated(root, {
      validate: (path) => validateOpenApi(path, resolve(".")),
      generate: () => { called = true; },
    }), /validation failed/);
    assert.equal(called, false);
    assert.deepEqual(snapshot(root), before);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("generator failure after partial output cannot rewrite the checkout", async () => {
  const root = fixture(), before = snapshot(root);
  try {
    await assert.rejects(verifyGenerated(root, {
      validate: async () => {},
      generate: async (scratch) => {
        for (const path of generatedPaths) {
          rmSync(join(scratch, path), { recursive: true });
          mkdirSync(join(scratch, path));
          writeFileSync(join(scratch, path, "partial.ts"), "partial output");
        }
        throw new Error("injected generator failure");
      },
    }), /injected generator failure/);
    assert.deepEqual(snapshot(root), before);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("verification detects missing, extra and changed generated files", () => {
  assert.deepEqual(compare(new Map([["missing", "a"], ["changed", "b"]]),
    new Map([["extra", "c"], ["changed", "d"]])), {
    missing: ["missing"], extra: ["extra"], changed: ["changed"],
  });
});

test("matching isolated generation succeeds without modifying checked-in files", async () => {
  const root = fixture(), before = snapshot(root);
  try {
    await verifyGenerated(root, { validate: async () => {}, generate: async (scratch) => {
      for (const path of generatedPaths) cpSync(join(root, path), join(scratch, path), { recursive: true });
    } });
    assert.deepEqual(snapshot(root), before);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
