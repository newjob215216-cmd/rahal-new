import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../../", import.meta.url));
const base = "9dc3d2528491836f2ec71f1d002fb62ec2042126";
const exports = ["motorcycle-competition", "rahal-development"];
const repaired = "rahal-development/artifacts/api-server/build.mjs";
const git = args => execFileSync("git", [
  "--no-optional-locks", "-c", "core.fsmonitor=false", "-c", "core.untrackedCache=false",
  "-c", "diff.autoRefreshIndex=false", ...args,
], { cwd: root, env: { PATH: process.env.PATH, HOME: process.env.HOME },
  maxBuffer: 64 * 1024 * 1024 });
const paths = args => git(args).toString().split("\0").filter(Boolean);
const baseline = paths(["ls-tree", "-r", "--name-only", "-z", base, "--", ...exports]);
const current = paths(["ls-files", "-z", "--", ...exports]);
assert.deepEqual(current, baseline);
const changes = git(["diff", "--name-status", base, "--", ...exports]).toString().trim();
assert.equal(changes, `M\t${repaired}`);
console.log(JSON.stringify({ base, retainedPaths: current.length,
  companion: current.filter(p => p.startsWith(exports[0] + "/")).length,
  development: current.filter(p => p.startsWith(exports[1] + "/")).length,
  exportChanges: changes, deleted: 0, renamed: 0 }, null, 2));
const six = git(["diff", "--name-only", "998f45b2c26f1ebc328793bdc17794b533c5adb1", base,
  "--", ...exports]).toString().trim().split("\n");
assert.equal(six.length, 6);
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
for (const file of six) console.log(JSON.stringify({
  file, implementationSha256: hash(git(["show", `${base}:${file}`])),
  handoffSha256: hash(readFileSync(path.join(root, file))),
}));
console.log("Historical manifests/evidence/native/Health/lockfiles are outside the sole changed path.");
