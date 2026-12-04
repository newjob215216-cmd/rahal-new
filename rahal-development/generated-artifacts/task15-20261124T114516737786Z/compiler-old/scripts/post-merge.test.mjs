import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, chmodSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const script = fileURLToPath(new URL("./post-merge.sh", import.meta.url));
function runSetup(failure = "") {
  const dir = mkdtempSync(join(tmpdir(), "rahal-post-merge-"));
  try {
    const log = join(dir, "commands.jsonl");
    const pnpm = join(dir, "pnpm");
    writeFileSync(pnpm, `#!/usr/bin/env node
import { appendFileSync } from "node:fs";
const args = process.argv.slice(2);
appendFileSync(process.env.SETUP_TEST_LOG, JSON.stringify(args) + "\\n");
if (args[0] === "install" && process.env.SETUP_TEST_FAILURE === "install") process.exit(17);
if (args.includes("build") && process.env.SETUP_TEST_FAILURE === "build") process.exit(23);
`);
    // Explicit extension-independent ESM marker for the executable fixture.
    writeFileSync(join(dir, "package.json"), '{"type":"module"}');
    chmodSync(pnpm, 0o700);
    writeFileSync(log, "");
    const result = spawnSync("bash", [script], {
      cwd: resolve(fileURLToPath(new URL("..", import.meta.url))),
      env: { ...process.env, PATH: `${dir}:${process.env.PATH}`,
        SETUP_TEST_LOG: log, SETUP_TEST_FAILURE: failure },
      encoding: "utf8",
    });
    assert.ifError(result.error);
    return { ...result, commands: readFileSync(log, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("post-merge installs without lifecycle hooks, builds only the API, and requires explicit migrations", () => {
  const result = runSetup();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.commands, [
    ["install", "--frozen-lockfile", "--ignore-scripts"],
    ["--filter", "@workspace/api-server", "run", "build"],
  ]);
  assert.match(result.stdout, /Database migrations were not run/);
  assert.match(result.stdout, /separate, explicitly authorized operation/);
});
test("post-merge stops when installation fails without building or migrating", () => {
  const result = runSetup("install");
  assert.equal(result.status, 17);
  assert.deepEqual(result.commands, [["install", "--frozen-lockfile", "--ignore-scripts"]]);
  assert.doesNotMatch(result.stdout, /setup complete/);
});
test("post-merge propagates build failure without continuing or claiming success", () => {
  const result = runSetup("build");
  assert.equal(result.status, 23);
  assert.equal(result.commands.length, 2);
  assert.doesNotMatch(result.stdout, /setup complete/);
});
