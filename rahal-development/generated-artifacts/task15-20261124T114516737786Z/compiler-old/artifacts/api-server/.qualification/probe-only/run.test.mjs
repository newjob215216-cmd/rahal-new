import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";

// This exercises only run.sh against a synthetic "node" shell script.
// No actual Node payload, compiled probe, pg, Secret or database is loaded.
const source = readFileSync(new URL("./run.sh", import.meta.url));
function fixture(body) {
  const dir = mkdtempSync(join(tmpdir(), "rahal-probe-shell-offline-"));
  writeFileSync(join(dir, "run.sh"), source);
  writeFileSync(join(dir, "node"), "#!/bin/bash\n" + body, { mode: 0o755 });
  const hashes = ["run.sh", "node"].map(name =>
    createHash("sha256").update(readFileSync(join(dir, name))).digest("hex") + "  " + name);
  writeFileSync(join(dir, "SHA256SUMS"), hashes.join("\n") + "\n");
  return { dir, run(args = ["--execute-separately-authorized-probe"]) {
    return spawnSync("/bin/bash", [join(dir, "run.sh"), ...args], {
      encoding: "utf8", timeout: 15_000, maxBuffer: 2048,
      env: {
        RAHAL_PROBE_EXECUTION_APPROVAL_REF: "SYNTHETIC-ONLY",
        RAHAL_QUALIFICATION_DATABASE_URL: "SYNTHETIC_PRIVATE_INPUT",
        RAHAL_QUALIFICATION_RDS_CA_PEM: "SYNTHETIC_CA",
        DATABASE_URL: "PRIVATE_MARKER", PGHOST: "127.0.0.1",
        NODE_OPTIONS: "PRIVATE_MARKER", NODE_PG_FORCE_NATIVE: "1",
      },
    });
  }, close() { rmSync(dir, { recursive: true, force: true }); } };
}
test("shell default refuses without launching even the synthetic runtime", () => {
  const f = fixture("printf 'PRIVATE_MARKER\\n'\n");
  try {
    const r = f.run([]);
    assert.equal(r.status, 2);
    assert.equal(r.stdout, "PROBE_NOT_AUTHORIZED\n");
    assert.equal(r.stderr, "");
  } finally { f.close(); }
});
test("shell private environment survives only as environment, never argv", () => {
  const f = fixture(`
[[ "$#" == 3 && "$1" == "--no-addons" && "$2" == "./launch.mjs" && "$3" == "--execute-separately-authorized-probe" ]] || exit 9
[[ "\${RAHAL_PROBE_EXECUTION_APPROVAL_REF-}" == "SYNTHETIC-ONLY" ]] || exit 9
[[ "\${RAHAL_QUALIFICATION_DATABASE_URL-}" == "SYNTHETIC_PRIVATE_INPUT" ]] || exit 9
[[ "\${RAHAL_QUALIFICATION_RDS_CA_PEM-}" == "SYNTHETIC_CA" ]] || exit 9
[[ -z "\${DATABASE_URL+x}" && -z "\${PGHOST+x}" && -z "\${NODE_OPTIONS+x}" && -z "\${NODE_PG_FORCE_NATIVE+x}" ]] || exit 9
printf 'PROBE_CONNECTED\\n'
`);
  try {
    const r = f.run();
    assert.equal(r.status, 0);
    assert.equal(r.stdout, "PROBE_CONNECTED\n");
    assert.equal(r.stderr, "");
  } finally { f.close(); }
});
test("shell checksum mismatch stops before the synthetic runtime", () => {
  const f = fixture("printf 'PRIVATE_MARKER\\n'\n");
  try {
    writeFileSync(join(f.dir, "node"), "#!/bin/bash\nprintf 'PRIVATE_MARKER\\n'\n# tampered\n");
    const r = f.run();
    assert.equal(r.status, 2);
    assert.equal(r.stdout, "PROBE_PACKAGE_REFUSED\n");
    assert.equal(r.stderr, "");
  } finally { f.close(); }
});
test("unexpected synthetic runtime output cannot enter evidence", () => {
  const f = fixture("printf 'PRIVATE_MARKER\\n'\nexit 1\n");
  try {
    const r = f.run();
    assert.equal(r.status, 1);
    assert.equal(r.stdout, "PROBE_FAILED\n");
    assert.equal(r.stderr, "");
  } finally { f.close(); }
});
test("external timeout bounds a stalled synthetic runtime, not a probe", () => {
  const f = fixture("/usr/bin/sleep 30\n");
  try {
    const started = Date.now();
    const r = f.run();
    assert.equal(r.status, 1);
    assert.equal(r.stdout, "PROBE_PROCESS_TIMEOUT\n");
    assert.equal(r.stderr, "");
    assert.ok(Date.now() - started < 14_000);
  } finally { f.close(); }
});
