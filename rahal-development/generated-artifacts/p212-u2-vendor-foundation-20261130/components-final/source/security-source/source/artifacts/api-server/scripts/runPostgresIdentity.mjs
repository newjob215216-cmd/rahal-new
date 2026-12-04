import { spawn as nodeSpawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { validateIdentityConfiguration } from "../src/diagnostics/postgresIdentityConfiguration.mjs";

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const outputDirectory = path.join(workspace, "generated-artifacts/postgres-identity");
const artifact = path.join(outputDirectory, "postgresIdentity.mjs");

export function prepareIdentityRun(args, environment) {
  const { childEnvironment: env } = validateIdentityConfiguration(args, environment);
  return { command: process.execPath, args: [artifact, ...args], options: {
    shell: false, env, cwd: workspace, stdio: ["ignore", "pipe", "ignore"],
    timeout: 90000, killSignal: "SIGTERM",
  } };
}

export async function verifyIdentityArtifact() {
  const manifest = JSON.parse(await readFile(path.join(outputDirectory, "build.json"), "utf8"));
  const bytes = await readFile(artifact);
  if (!/^[a-f0-9]{64}$/.test(manifest.sourceIdentity) ||
    createHash("sha256").update(bytes).digest("hex") !== manifest.bundleSha256) {
    throw new Error("ARTIFACT_REJECTED");
  }
  return { sourceIdentity: manifest.sourceIdentity, buildIdentity: manifest.bundleSha256 };
}

const rootFields = ["mode", "runId", "processPid", "sourceIdentity", "buildIdentity", "status", "failure",
  "evidence", "transaction", "clientRelease", "poolShutdown"];
const fields = {
  identity: ["backend_pid", "database_name", "database_oid", "session_role", "current_role",
    "current_schema", "search_path", "application_name", "postgres_version"],
  roles: ["role_name", "superuser", "create_database", "create_role", "bypass_rls", "inherits"],
  grantedMemberships: ["role_name", "member_name", "admin_option", "inherit_option", "set_option"],
  effectiveMemberships: ["role_name", "session_member", "session_usage", "session_set",
    "current_member", "current_usage", "current_set"],
  databases: ["database_name", "database_oid", "allows_connections", "session_connect", "current_connect"],
  schemas: ["schema_name", "session_usage", "session_create", "current_usage", "current_create"],
  functions: ["schema_name", "function_name", "function_oid", "security_definer",
    "session_execute", "current_execute"],
};
const codes = new Set(["INVALID_CONFIGURATION", "DEADLINE_EXCEEDED", "ACQUISITION_EXPIRED",
  "EVIDENCE_LIMIT_EXCEEDED", "INVALID_EVIDENCE", "DATABASE_IDENTITY_MISMATCH",
  "OPERATION_FAILED", "RELEASE_FAILED", "SHUTDOWN_FAILED"]);
const phases = new Set(["VALIDATION", "POOL_INITIALIZATION", "ACQUISITION", "BEGIN", "COMMIT",
  "CLIENT_RELEASE", "POOL_SHUTDOWN", ...Object.keys(fields).map(name => `EVIDENCE_${name}`)]);
const exactKeys = (value, names) => value && typeof value === "object" && !Array.isArray(value) &&
  Object.keys(value).length === names.length && Object.keys(value).every(key => names.includes(key));

export function validateIdentityOutput(value, sourceIdentity, pid, expectedDatabase, buildIdentity) {
  if (!exactKeys(value, rootFields) || value.mode !== "postgres-identity" ||
    value.sourceIdentity !== sourceIdentity || value.buildIdentity !== buildIdentity ||
    value.processPid !== pid ||
    !/^[a-f0-9-]{36}$/.test(value.runId) || !["PASS", "FAIL"].includes(value.status) ||
    !["NOT_STARTED", "UNCONFIRMED", "ACTIVE", "ROLLED_BACK", "COMMITTED_READ_ONLY"].includes(value.transaction) ||
    !["NOT_ACQUIRED", "OWNED", "REMOVAL_REQUESTED", "RELEASED", "UNCONFIRMED"].includes(value.clientRelease) ||
    !["NOT_INITIALIZED", "COMPLETED", "UNCONFIRMED"].includes(value.poolShutdown)) return false;
  if (value.failure !== null && (!exactKeys(value.failure, ["code", "phase"]) ||
    !codes.has(value.failure.code) || !phases.has(value.failure.phase))) return false;
  if (!value.evidence || typeof value.evidence !== "object" || Array.isArray(value.evidence)) return false;
  for (const [name, rows] of Object.entries(value.evidence)) {
    if (!Object.hasOwn(fields, name) || !Array.isArray(rows) || rows.length > 2000 ||
      !rows.every(row => exactKeys(row, fields[name]) && Object.entries(row).every(([key, v]) =>
        (v === null && key === "current_schema") ||
        typeof v === "boolean" || (typeof v === "number" && Number.isFinite(v)) ||
        (typeof v === "string" && v.length <= 4096)))) return false;
  }
  if (value.status === "PASS") {
    if (value.failure !== null || value.transaction !== "COMMITTED_READ_ONLY" ||
      value.clientRelease !== "RELEASED" || value.poolShutdown !== "COMPLETED" ||
      !exactKeys(value.evidence, Object.keys(fields)) || value.evidence.identity.length !== 1 ||
      value.evidence.identity[0].database_name !== expectedDatabase ||
      !Number.isInteger(value.evidence.identity[0].backend_pid)) return false;
  } else if (!value.failure) return false;
  return true;
}

export async function runIdentityRunner(args, environment, dependencies = {}) {
  const spawn = dependencies.spawn ?? nodeSpawn;
  const verify = dependencies.verify ?? verifyIdentityArtifact;
  const emit = dependencies.emit ?? (value => process.stdout.write(JSON.stringify(value) + "\n"));
  try {
    const prepared = prepareIdentityRun(args, environment);
    const { sourceIdentity, buildIdentity } = await verify();
    return await new Promise(resolve => {
      let output = "", oversized = false, settled = false;
      const child = spawn(prepared.command, prepared.args, prepared.options);
      child.stdout.setEncoding?.("utf8");
      child.stdout.on("data", chunk => {
        if (Buffer.byteLength(output) + Buffer.byteLength(chunk) > 512 * 1024) oversized = true;
        else if (!oversized) output += chunk.toString("utf8");
      });
      const rejectOutput = () => {
        emit({ mode: "postgres-identity", status: "FAIL",
          failure: { code: "CHILD_RESULT_REJECTED", phase: "RUNNER" } });
        resolve(70);
      };
      child.once("error", () => {
        if (settled) return;
        settled = true;
        rejectOutput();
      });
      child.once("close", (code, signal) => {
        if (settled) return;
        settled = true;
        try {
          if (oversized || signal || !Number.isInteger(code)) return rejectOutput();
          const value = JSON.parse(output);
          if (!validateIdentityOutput(value, sourceIdentity, child.pid, args[5], buildIdentity) ||
            ((code === 0) !== (value.status === "PASS"))) return rejectOutput();
          emit(value);
          resolve(code);
        } catch { rejectOutput(); }
      });
    });
  } catch {
    emit({ mode: "postgres-identity", status: "FAIL",
      failure: { code: "RUNNER_CONFIGURATION_REJECTED", phase: "RUNNER" } });
    return 78;
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  process.exitCode = await runIdentityRunner(process.argv.slice(2), process.env);
}
