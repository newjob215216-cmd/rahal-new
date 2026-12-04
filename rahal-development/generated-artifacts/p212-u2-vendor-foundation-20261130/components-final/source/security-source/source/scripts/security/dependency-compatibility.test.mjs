import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../../", import.meta.url));
const api = createRequire(path.join(root, "artifacts/api-server/package.json"));
const mobile = createRequire(path.join(root, "artifacts/rahal/package.json"));
const expo = createRequire(mobile.resolve("expo/package.json"));
const cli = createRequire(expo.resolve("@expo/cli/package.json"));
const plugins = createRequire(expo.resolve("@expo/config-plugins/package.json"));

test("scoped UUID upgrade preserves ngrok; upgraded xcode uses native UUIDs", () => {
  for (const parent of [mobile.resolve("@expo/ngrok/package.json")]) {
    const require = createRequire(parent);
    const uuid = require("uuid");
    assert.match(uuid.v4(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.equal(uuid.validate(uuid.v4()), true);
    assert.match(require("uuid/package.json").version, /^11\./);
  }
  const xcode = plugins("xcode");
  const project = xcode.project(path.join(root, "generated-artifacts/unused-uuid-fixture.pbxproj"));
  assert.equal(plugins("xcode/package.json").dependencies?.uuid, undefined);
  project.hash = { project: { objects: {} } };
  assert.match(project.generateUuid(), /^[A-F0-9]{24}$/);
});

test("glob and minimatch major migrations preserve used matching surfaces", async () => {
  const base = path.join(root, "generated-artifacts/security-dependency-compatibility");
  mkdirSync(base, { recursive: true });
  const dir = mkdtempSync(path.join(base, "owned-"));
  try {
    for (const name of ["a.ts", "b.tsx", "c.js", ".hidden.ts"]) writeFileSync(path.join(dir, name), "");
    const glob = cli("glob");
    assert.deepEqual(glob.globSync("*.{ts,tsx}", { cwd: dir }).sort(), ["a.ts", "b.tsx"]);
    assert.deepEqual((await glob.glob("*.js", { cwd: dir })).sort(), ["c.js"]);
    const mm = createRequire(cli.resolve("glob/package.json"))("minimatch");
    assert.equal(mm.minimatch("src/a.ts", "**/*.{ts,tsx}"), true);
    assert.equal(mm.minimatch("src/a.js", "**/*.ts"), false);
    assert.equal(new mm.Minimatch("**/*.ts").match("src/a.ts"), true);
  } finally { rmSync(dir, { recursive: true }); }
});

test("patched workspace validation preserves ordinary public schema behavior", () => {
  const { z } = api("zod");
  const schema = z.object({ n: z.coerce.number().int().positive(), tags: z.array(z.string()) });
  assert.deepEqual(schema.parse({ n: "3", tags: ["a"], ignored: true }), { n: 3, tags: ["a"] });
  assert.equal(schema.safeParse({ n: "-1", tags: [] }).success, false);
  assert.match(api("zod/package.json").version, /^4\./);
});
