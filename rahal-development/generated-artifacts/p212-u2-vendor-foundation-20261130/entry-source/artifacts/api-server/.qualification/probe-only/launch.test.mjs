import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";

const source = readFileSync(new URL("./launch.mjs", import.meta.url), "utf8")
  .replace(/^import .*;\n/gm, "");
const ca = "SYNTHETIC CA BYTES, NOT A CERTIFICATE";
const testSource = source.replace(
  "d46e1bdfda05c8e7644e50930806a19b139a222542bf0348082fb59ece2b5fa5",
  createHash("sha256").update(ca).digest("hex"),
);
const endpoint = "rahal-health-v9-qualification.cxc4qqkg8k0l.us-east-2.rds.amazonaws.com";
const valid = {
  RAHAL_PROBE_EXECUTION_APPROVAL_REF: "SYNTHETIC-OFFLINE-RECORD",
  RAHAL_QUALIFICATION_DATABASE_URL: `postgresql://rahal_setup:SYNTHETIC_PASSWORD@${endpoint}:5432/postgres`,
  RAHAL_QUALIFICATION_RDS_CA_PEM: ca,
};
function inspect({ env = valid, args = ["--execute-separately-authorized-probe"],
  response = { stdout: "PROBE_CONNECTED\n", status: 0 }, realDigest = false } = {}) {
  const calls = [];
  let output = "";
  const process = {
    argv: ["/package/node", "/package/launch.mjs", ...args],
    execPath: "/package/node", env, exitCode: undefined,
    stdout: { write(value) { output += value; } },
  };
  runInNewContext(realDigest ? source : testSource, {
    process, URL, createHash, dirname, join,
    spawnSync(...args) { calls.push(args); return response; },
  });
  return { calls, output, status: process.exitCode };
}
test("default invocation refuses before reading any private input", () => {
  const env = new Proxy({}, { get() { throw Error("private input read"); } });
  const r = inspect({ env, args: [] });
  assert.equal(r.output, "PROBE_NOT_AUTHORIZED\n");
  assert.equal(r.calls.length, 0);
});
test("an approval reference is necessary but synthetic labels confer no approval", () => {
  const r = inspect({ env: { ...valid, RAHAL_PROBE_EXECUTION_APPROVAL_REF: "" } });
  assert.equal(r.output, "PROBE_NOT_AUTHORIZED\n");
  assert.equal(r.calls.length, 0);
});
test("real pinned CA digest refuses synthetic bytes", () => {
  const r = inspect({ realDigest: true });
  assert.equal(r.output, "PROBE_BINDING_REFUSED\n");
  assert.equal(r.calls.length, 0);
});
for (const [name, url] of [
  ["local", "postgresql://rahal_setup:x@127.0.0.1:5432/postgres"],
  ["other instance", "postgresql://rahal_setup:x@other.us-east-2.rds.amazonaws.com:5432/postgres"],
  ["wrong port", valid.RAHAL_QUALIFICATION_DATABASE_URL.replace(":5432", ":5433")],
  ["implicit port", valid.RAHAL_QUALIFICATION_DATABASE_URL.replace(":5432", "")],
  ["wrong role", valid.RAHAL_QUALIFICATION_DATABASE_URL.replace("rahal_setup", "other")],
  ["wrong database", valid.RAHAL_QUALIFICATION_DATABASE_URL.replace("/postgres", "/other")],
  ["SSL override", valid.RAHAL_QUALIFICATION_DATABASE_URL + "?sslmode=disable"],
  ["fragment", valid.RAHAL_QUALIFICATION_DATABASE_URL + "#x"],
  ["empty password", valid.RAHAL_QUALIFICATION_DATABASE_URL.replace("SYNTHETIC_PASSWORD", "")],
]) {
  test(`${name} is refused without a child`, () => {
    const r = inspect({ env: { ...valid, RAHAL_QUALIFICATION_DATABASE_URL: url } });
    assert.equal(r.output, "PROBE_BINDING_REFUSED\n");
    assert.equal(r.calls.length, 0);
  });
}
test("minimal child environment and bounded CLI delegation; no real subprocess", () => {
  const r = inspect({ env: { ...valid, DATABASE_URL: "PRIVATE_MARKER",
    NODE_OPTIONS: "--require PRIVATE_MARKER", NODE_PG_FORCE_NATIVE: "1",
    PGHOST: "127.0.0.1", HOME: "/PRIVATE_MARKER" } });
  assert.equal(r.output, "PROBE_CONNECTED\n");
  assert.equal(r.calls.length, 1);
  const [binary, args, options] = r.calls[0];
  assert.equal(binary, "/package/node");
  assert.deepEqual(Array.from(args), ["--no-addons", "/package/probe.mjs", "--connect"]);
  assert.deepEqual(Object.keys(options.env).sort(), [
    "NODE_ENV", "RAHAL_DB_TARGET", "RAHAL_QUALIFICATION_DATABASE_URL", "RAHAL_QUALIFICATION_RDS_CA_PEM",
  ]);
  assert.equal(options.env.RAHAL_DB_TARGET, "qualification");
  assert.equal(options.timeout, 9000);
  assert.equal(options.killSignal, "SIGKILL");
  assert.equal(options.maxBuffer, 128);
  assert.deepEqual(Array.from(options.stdio), ["ignore", "pipe", "ignore"]);
});
for (const response of [
  { stdout: "PRIVATE_MARKER", status: 1 },
  { stdout: "PROBE_CONNECTED\n", status: 1 },
  { stdout: "PROBE_CONNECT_FAILED\n", status: 0 },
  { stdout: "PROBE_CONNECTED\nPRIVATE_MARKER\n", status: 0 },
  { stdout: "PROBE_CONNECTED\n", status: 0, signal: "SIGTERM" },
  { stdout: "", status: null, error: { code: "PRIVATE_MARKER" } },
]) {
  test("unexpected child result is reduced to a fixed failure", () => {
    const r = inspect({ response });
    assert.equal(r.output, "PROBE_FAILED\n");
    assert.equal(r.status, 1);
  });
}
test("child process timeout is sanitized", () => {
  const r = inspect({ response: { error: { code: "ETIMEDOUT" }, status: null } });
  assert.equal(r.output, "PROBE_PROCESS_TIMEOUT\n");
});
for (const outcome of ["PROBE_CONNECT_FAILED", "PROBE_CONNECT_TIMEOUT",
  "PROBE_CLEANUP_FAILED", "PROBE_CLEANUP_TIMEOUT", "PROBE_PROCESS_TIMEOUT"]) {
  test(`${outcome} remains a failure`, () => {
    const r = inspect({ response: { stdout: outcome + "\n", status: 1 } });
    assert.equal(r.output, outcome + "\n");
    assert.equal(r.status, 1);
  });
}
