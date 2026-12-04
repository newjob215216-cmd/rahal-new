// Isolated local infrastructure checks; never uses the application's database.
// Usage: node preflight.mjs --provision
// Or: node preflight.mjs --bin /verified/postgresql-17/bin
// Add --schema for the reviewed migration chain and read-only metadata inventory.
// Add --purge-guard for the targeted synthetic purge qualification after migrations.
// Add --controlled-purge for the isolated controlled-function privilege experiment.
// Add --transaction-grant for the disposable cryptographic grant experiment.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const self = fileURLToPath(import.meta.url);
const cleanEnv = Object.fromEntries(
  ["PATH", "HOME", "LANG", "LOCALE_ARCHIVE", "TMPDIR"]
    .filter(key => process.env[key])
    .map(key => [key, process.env[key]]),
);
cleanEnv.LC_ALL = "C";
const packageExpression = `let
  p = import (builtins.fetchTarball {
    url = "https://github.com/NixOS/nixpkgs/archive/650e572363c091045cdbc5b36b0f4c1f614d3058.tar.gz";
    sha256 = "150ip7d1izr4falxvnidgjmisbfja17rp4afigigld2hlhndafm7";
  }) {};
in (p.postgresql_17.override { jitSupport = false; }).overrideAttrs (old: {
  version = "17.11";
  src = p.fetchurl {
    url = "https://ftp.postgresql.org/pub/source/v17.11/postgresql-17.11.tar.bz2";
    sha256 = "dd27f2b3c59e73ed14aa3324901242bf69a032a6347805f274e6260322d42979";
  };
})`;
const binIndex = process.argv.indexOf("--bin");
let bin = binIndex >= 0 ? process.argv[binIndex + 1] : undefined;
if (!bin && process.argv.includes("--provision") && !process.argv.includes("--isolated-worker")) {
  // Package-manager routing is needed by Nix in this runtime. Never forward
  // these settings (or any inherited DB settings) into the database worker.
  const packageEnv = { ...cleanEnv };
  for (const key of ["NIX_CONFIG", "NIX_REMOTE", "NIX_PATH"]) {
    if (process.env[key]) packageEnv[key] = process.env[key];
  }
  const build = spawnSync("nix-build", ["--no-out-link", "--max-jobs", "2", "--cores", "2",
    "--expr", packageExpression], {
    cwd: os.tmpdir(), env: packageEnv, encoding: "utf8", timeout: 600_000, maxBuffer: 32_000_000,
  });
  if (build.status !== 0) {
    console.error("LOCAL_PACKAGE_BUILD_FAILED", JSON.stringify({
      status: build.status, signal: build.signal, error: build.error?.code,
      diagnostics: (build.stderr ?? "").split("\n")
        .filter(line => /error:|Permission denied|cannot connect/.test(line)).slice(-6)
        .map(line => line.replace(/https?:\/\/\S+/g, "[package URL]").slice(0, 400)),
    }));
    process.exit(2);
  }
  const output = build.stdout.trim().split("\n").at(-1);
  if (!/^\/nix\/store\/[a-z0-9]+-postgresql-17\.11$/.test(output)) {
    throw new Error("Unexpected package output path");
  }
  bin = path.join(output, "bin");
  console.log(JSON.stringify({ event: "package", version: "17.11", output,
    jitSupport: false,
    source: "https://ftp.postgresql.org/pub/source/v17.11/postgresql-17.11.tar.bz2",
    sha256: "dd27f2b3c59e73ed14aa3324901242bf69a032a6347805f274e6260322d42979",
    nixpkgsRevision: "650e572363c091045cdbc5b36b0f4c1f614d3058" }));
}
if (!bin || !path.isAbsolute(bin)) throw new Error("Explicit absolute --bin is required");

// Load pg only in a child with no inherited database credentials/settings.
if (!process.argv.includes("--isolated-worker")) {
  const root = path.resolve(path.dirname(self), "../../../../..");
  function protectedHashes() {
    const hashes = {};
    function walk(file) {
      if (!fs.existsSync(file) || file === self) return;
      if (fs.statSync(file).isDirectory()) {
        for (const name of fs.readdirSync(file).sort()) walk(path.join(file, name));
      } else {
        hashes[path.relative(root, file)] = crypto.createHash("sha256")
          .update(fs.readFileSync(file)).digest("hex");
      }
    }
    for (const relative of ["artifacts/api-server/src", "lib/db/src", "lib/db/migrations",
      "artifacts/rahal/context", "artifacts/rahal/lib", "package.json", "pnpm-lock.yaml",
      "pnpm-workspace.yaml", "artifacts/api-server/package.json", "lib/db/package.json", ".replit"]) {
      walk(path.join(root, relative));
    }
    return hashes;
  }
  const leaseIntegrity = process.argv.includes("--lease-guard")
    ? await import("./lease-guard-integrity.mjs") : null;
  const before = leaseIntegrity ? leaseIntegrity.establishBaseline().files : protectedHashes();
  const child = spawnSync(process.execPath, [
    ...(process.argv.includes("--workflow") || process.argv.includes("--restart") ? ["--experimental-transform-types"] : []),
    self, "--isolated-worker", "--bin", bin,
    ...(process.argv.includes("--schema") ? ["--schema"] : []),
    ...(process.argv.includes("--purge-guard") ? ["--purge-guard"] : []),
    ...(process.argv.includes("--controlled-purge") ? ["--controlled-purge"] : []),
    ...(process.argv.includes("--workflow") ? ["--workflow"] : []),
    ...(process.argv.includes("--restart") ? ["--restart"] : []),
    ...(process.argv.includes("--lease-guard") ? ["--lease-guard"] : []),
    ...(process.argv.includes("--h4-local") ? ["--h4-local"] : []),
    ...(process.argv.includes("--h4-boundary") ? ["--h4-boundary"] : []),
    ...(process.argv.includes("--r6-transport") ? ["--r6-transport"] : []),
    ...(process.argv.includes("--r6-rollback") ? ["--r6-rollback"] : []),
    ...(process.argv.includes("--r7-http") ? ["--r7-http"] : []),
    ...(process.argv.includes("--r1-installed") ? ["--r1-installed"] : []),
    ...(process.argv.includes("--r2-population") ? ["--r2-population"] : []),
    ...(process.argv.includes("--r6-restart") ? ["--r6-restart"] : []),
    ...(process.argv.includes("--r5-reindex") ? ["--r5-reindex"] : []),
    ...(process.argv.includes("--r5-rollback-contention") ? ["--r5-rollback-contention"] : []),
    ...(process.argv.includes("--r5-maintenance-first") ? ["--r5-maintenance-first"] : []),
    ...(process.argv.includes("--durable-one-shot") ? ["--durable-one-shot"] : []),
    ...(process.argv.includes("--durable-admission") ? ["--durable-admission"] : []),
    ...(process.argv.includes("--r5-writer") ? ["--r5-writer"] : []),
    ...(process.argv.includes("--transaction-grant") ? ["--transaction-grant"] : [])], {
    env: cleanEnv, stdio: "inherit", timeout: 180_000, killSignal: "SIGTERM",
  });
  if (child.error) console.error("PREFLIGHT_WORKER_FAILURE", child.error.code);
  const unchanged = leaseIntegrity ? leaseIntegrity.recordIntegrity("parent-after-worker").unchanged
    : JSON.stringify(before) === JSON.stringify(protectedHashes());
  console.log(JSON.stringify({ event: "protected_files", count: Object.keys(before).length, unchanged }));
  process.exit(unchanged ? child.status ?? 2 : 2);
}

const { Client } = createRequire(import.meta.url)("pg");
const assert = (condition, label) => { if (!condition) throw new Error(label); };
const report = (event, facts) => console.log(JSON.stringify({ event, ...facts }));
function command(name, args) {
  const result = spawnSync(path.join(bin, name), args, {
    env: cleanEnv, encoding: "utf8", timeout: 25_000, maxBuffer: 2_000_000,
  });
  if (process.argv.includes("--h4-local")) report("local_command", {
    executable: path.join(bin, name), args, cwd: process.cwd(),
    status: result.status, signal: result.signal, error: result.error?.code,
  });
  // Do not emit subprocess output: private server errors can contain SQL values.
  assert(result.status === 0, `${name}: failed (${result.error?.code ?? result.status})`);
  return result.stdout.trim();
}
function alive(pid) {
  try { process.kill(pid, 0); return true; } catch (error) {
    if (error.code === "ESRCH") return false;
    throw error;
  }
}
function mode(file) { return fs.statSync(file).mode & 0o777; }
function ownTcpListeners(pid) {
  const inodes = new Set(fs.readdirSync(`/proc/${pid}/fd`).flatMap(fd => {
    try {
      const match = fs.readlinkSync(`/proc/${pid}/fd/${fd}`).match(/^socket:\[(\d+)\]$/);
      return match ? [match[1]] : [];
    } catch (error) { if (error.code === "ENOENT") return []; throw error; }
  }));
  const listeners = [];
  for (const table of ["/proc/net/tcp", "/proc/net/tcp6"]) {
    if (!fs.existsSync(table)) continue;
    for (const line of fs.readFileSync(table, "utf8").trim().split("\n").slice(1)) {
      const fields = line.trim().split(/\s+/);
      if (fields[3] === "0A" && inodes.has(fields[9])) listeners.push(fields[1]);
    }
  }
  return listeners;
}
async function denied(client, text) {
  let code;
  try { await client.query(text); } catch (error) { code = error.code; }
  assert(code === "42501", "Expected insufficient_privilege");
}

let activeCleanup;
let interrupted = false;
for (const signal of ["SIGTERM", "SIGINT"]) process.once(signal, () => {
  interrupted = true;
  void (activeCleanup?.() ?? Promise.resolve()).finally(() => process.exit(2));
});

async function cycle(index) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rhp-"));
  fs.chmodSync(dir, 0o700);
  const data = path.join(dir, "data");
  const manifestFile = path.join(dir, "run.json");
  const passwordFile = path.join(dir, "bootstrap-pw");
  const purgeMode = process.argv.includes("--purge-guard");
  const controlledMode = process.argv.includes("--controlled-purge");
  const grantMode = process.argv.includes("--transaction-grant");
  const workflowMode = process.argv.includes("--workflow");
  const restartMode = process.argv.includes("--restart");
  const leaseMode = process.argv.includes("--lease-guard");
  const h4Mode = process.argv.includes("--h4-local");
  const boundaryMode = process.argv.includes("--h4-boundary");
  const r6Mode = process.argv.includes("--r6-transport");
  const r6RollbackMode = process.argv.includes("--r6-rollback");
  const r7HttpMode = process.argv.includes("--r7-http");
  const r1InstalledMode = process.argv.includes("--r1-installed");
  const r2PopulationMode = process.argv.includes("--r2-population");
  const r6RestartMode = process.argv.includes("--r6-restart");
  const r5ReindexMode = process.argv.includes("--r5-reindex");
  const r5RollbackContentionMode = process.argv.includes("--r5-rollback-contention");
  const r5MaintenanceFirstMode = process.argv.includes("--r5-maintenance-first");
  const durableOneShotMode = process.argv.includes("--durable-one-shot");
  const durableAdmissionMode = process.argv.includes("--durable-admission");
  const r5WriterMode = process.argv.includes("--r5-writer");
  const schemaMode = process.argv.includes("--schema") || r2PopulationMode || purgeMode || controlledMode || grantMode || workflowMode || restartMode || leaseMode || h4Mode || boundaryMode || r6Mode || r6RollbackMode || r7HttpMode || r1InstalledMode || r6RestartMode || r5ReindexMode || r5WriterMode || r5RollbackContentionMode || r5MaintenanceFirstMode || durableOneShotMode || durableAdmissionMode;
  const database = schemaMode ? "phase2_test_qualification" : "qualification";
  const adminUser = "lab_admin";
  const appUser = "qual_app";
  const clients = new Set();
  const backendPids = new Set();
  const unexpectedClientErrors = [];
  let pid;
  let systemId;
  let cleanupPromise;
  const manifest = { index, dir, data, database, socketDirectory: dir, serverPid: null };
  const writeManifest = () => fs.writeFileSync(manifestFile, JSON.stringify(manifest), { mode: 0o600 });

  const cleanup = () => cleanupPromise ??= (async () => {
    const failures = [];
    for (const client of clients) {
      try { await client.end(); } catch { failures.push("client close"); }
    }
    if (unexpectedClientErrors.length) failures.push("unexpected client error");
    if (fs.existsSync(path.join(data, "postmaster.pid"))) {
      try { command("pg_ctl", ["-D", data, "-m", "fast", "-w", "-t", "10", "stop"]); }
      catch { failures.push("server stop"); }
    }
    const backendsStopped = [...backendPids].every(backend => !alive(backend));
    const stopped = !fs.existsSync(path.join(data, "postmaster.pid")) && (!pid || !alive(pid)) && backendsStopped;
    if (!stopped) failures.push("termination not confirmed");
    if (stopped && failures.length === 0) fs.rmSync(dir, { recursive: true });
    const removed = !fs.existsSync(dir);
    report("cleanup", { index, pid, serverStopped: stopped, backendsStopped, directoryRemoved: removed, failures,
      ...(removed ? {} : { retainedDirectory: dir }) });
    assert(stopped && removed && failures.length === 0, "Cleanup incomplete");
  })();
  activeCleanup = cleanup;
  let facts;
  try {
    writeManifest();
    assert(Buffer.byteLength(path.join(dir, ".s.PGSQL.5432")) <= 107, "Unix socket path too long");
    assert(process.getuid() !== 0, "Unprivileged OS user required");
    const version = command("postgres", ["--version"]);
    assert(/^postgres \(PostgreSQL\) 17\./.test(version), "PostgreSQL major 17 required");
    const adminPassword = crypto.randomBytes(32).toString("hex");
    const appPassword = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(passwordFile, adminPassword, { mode: 0o600 });
    command("initdb", ["-D", data, "-U", adminUser, "--pwfile", passwordFile,
      "--auth-local=scram-sha-256", "--auth-host=scram-sha-256", "--no-locale", "--encoding=UTF8"]);
    fs.unlinkSync(passwordFile);
    fs.appendFileSync(path.join(data, "postgresql.conf"), [
      "", "listen_addresses=''", `unix_socket_directories='${dir}'`,
      "unix_socket_permissions=0700", "max_connections=12", "password_encryption='scram-sha-256'",
      "log_statement='none'", "log_min_error_statement='panic'", "logging_collector=off", "",
    ].join("\n"));
    fs.writeFileSync(path.join(data, "pg_hba.conf"), [
      `local all ${adminUser} scram-sha-256`,
      `local ${database} ${appUser} scram-sha-256`,
      ...(purgeMode ? [`local ${database} qual_restricted scram-sha-256`] : []),
      "local all all reject", "host all all 0.0.0.0/0 reject", "host all all ::/0 reject", "",
    ].join("\n"), { mode: 0o600 });
    assert(!interrupted, "Interrupted");
    command("pg_ctl", ["-D", data, "-l", path.join(dir, "postgres.log"), "-w", "-t", "15", "start"]);
    pid = Number(fs.readFileSync(path.join(data, "postmaster.pid"), "utf8").split("\n")[0]);
    manifest.serverPid = pid;
    writeManifest();
    assert(Number.isInteger(pid) && alive(pid), "Postmaster not alive");
    const connect = async (user, targetDatabase, password) => {
      const client = new Client({
        host: dir, port: 5432, database: targetDatabase, user, password,
        ssl: false, application_name: "rahal-local-infrastructure-preflight",
        connectionTimeoutMillis: 3000, statement_timeout: 2500,
        query_timeout: 3500, idle_in_transaction_session_timeout: 8000,
      });
      client.on("error", error => unexpectedClientErrors.push(error.code ?? "client_error"));
      clients.add(client);
      await client.connect();
      backendPids.add(client.processID);
      return client;
    };
    const bootstrap = await connect(adminUser, "postgres", adminPassword);
    const identity = (await bootstrap.query(`
      select version() as version, current_setting('server_version_num') as version_num,
        current_setting('data_directory') as data_directory,
        current_setting('listen_addresses') as listen_addresses,
        current_setting('unix_socket_directories') as socket_directory,
        current_setting('unix_socket_permissions') as socket_permissions,
        current_setting('transaction_isolation') as isolation,
        current_setting('password_encryption') as password_encryption,
        pg_postmaster_start_time() as started_at,
        (pg_control_system()).system_identifier::text as system_id,
        current_user, current_database(), pg_backend_pid() as backend_pid,
        inet_server_addr() as server_address, inet_server_port() as server_port
    `)).rows[0];
    const control = command("pg_controldata", [data]);
    systemId = control.match(/Database system identifier:\s+(\d+)/)?.[1];
    assert(systemId && identity.system_id === systemId, "System identifier mismatch");
    assert(identity.data_directory === data && identity.socket_directory === dir, "Target directory mismatch");
    assert(identity.current_user === adminUser && identity.current_database === "postgres", "Bootstrap identity mismatch");
    assert(identity.version_num.startsWith("17") && identity.listen_addresses === "", "Wrong server/listening configuration");
    assert(identity.server_address === null && identity.server_port === null, "Not a Unix socket connection");
    assert(identity.password_encryption === "scram-sha-256", "Wrong password encryption");
    assert(mode(dir) === 0o700 && mode(data) === 0o700 && mode(manifestFile) === 0o600, "Unsafe directory/manifest permissions");
    assert(fs.statSync(dir).uid === process.getuid() && fs.statSync(data).uid === process.getuid(), "Wrong directory owner");
    const processStatus = fs.readFileSync(`/proc/${pid}/status`, "utf8");
    const uid = Number(processStatus.match(/^Uid:\s+(\d+)/m)?.[1]);
    assert(uid === process.getuid() && uid !== 0, "Wrong server OS user");
    assert(fs.readFileSync(`/proc/${pid}/cmdline`, "utf8").split("\0").includes(data), "Wrong postmaster data path");
    const socket = path.join(dir, ".s.PGSQL.5432");
    assert(fs.statSync(socket).isSocket() && mode(socket) === 0o700, "Private socket missing or unsafe");
    assert(ownTcpListeners(pid).length === 0, "Postmaster has TCP listeners");
    const hba = (await bootstrap.query("select type, auth_method, error from pg_hba_file_rules")).rows;
    assert(hba.every(row => !row.error && ["scram-sha-256", "reject"].includes(row.auth_method)), "Unsafe HBA");

    await bootstrap.query(`create role ${appUser} login nosuperuser nocreatedb nocreaterole
      noinherit noreplication nobypassrls connection limit 6 password '${appPassword}'`);
    await bootstrap.query(`create database ${database} owner ${adminUser}`);
    await bootstrap.query("revoke all on database postgres, template1 from public");
    await bootstrap.query(`revoke all on database ${database} from public`);
    await bootstrap.query(`grant connect on database ${database} to ${appUser}`);
    const admin = await connect(adminUser, database, adminPassword);
    if (schemaMode) {
      report("schema_target", { version, identity, systemId, postmasterPid: pid, osUid: uid,
        database, socket, tcpListeners: [], authentication: "scram-sha-256" });
      const { qualifySchema } = await import("./schema-qualification.mjs");
      const afterMigrations = r2PopulationMode ? async () => {
        const { qualifyPopulation } = await import("./r2-population/qualification.mjs");
        return qualifyPopulation({admin,database,adminUser,adminPassword,appUser,appPassword,
          dir,cleanEnv,report,identity});
      } : durableAdmissionMode ? async () => {
        const { qualifyAdmission } = await import("./durable-admission/qualification.mjs");
        return qualifyAdmission({admin,database,adminUser,adminPassword,appUser,appPassword,
          dir,cleanEnv,report,identity});
      } : durableOneShotMode ? async () => {
        const { qualifyDurableAuthority } = await import("./durable-one-shot/qualification.mjs");
        return qualifyDurableAuthority({admin,database,adminUser,adminPassword,appUser,appPassword,
          dir,cleanEnv,report,identity});
      } : r5MaintenanceFirstMode ? async () => {
        const { qualifyMaintenanceFirst } = await import("./r5-maintenance-first/qualification.mjs");
        return qualifyMaintenanceFirst({admin,database,adminUser,adminPassword,appUser,appPassword,
          dir,cleanEnv,report,identity});
      } : r5RollbackContentionMode ? async () => {
        const { qualifyR5RollbackContention } = await import("./r5-rollback-contention/qualification.mjs");
        return qualifyR5RollbackContention({admin,database,adminUser,adminPassword,appUser,appPassword,
          dir,cleanEnv,report,identity});
      } : r1InstalledMode ? async () => {
        const { qualifyInstalled } = await import("./r1-installed/qualification.mjs");
        return qualifyInstalled({admin,database,adminUser,adminPassword,appUser,appPassword,
          dir,cleanEnv,report,identity});
      } : r7HttpMode ? async () => {
        const { qualifyHttp } = await import("./r7-http/qualification.mjs");
        return qualifyHttp({admin,database,adminUser,adminPassword,appUser,appPassword,
          dir,cleanEnv,report,identity});
      } : r6RollbackMode ? async () => {
        const { qualifyRollback } = await import("./r6-rollback/qualification.mjs");
        return qualifyRollback({admin,database,adminUser,adminPassword,appUser,appPassword,
          dir,cleanEnv,report,identity});
      } : r5WriterMode ? async () => {
        const { qualifyR5Writer } = await import("./r5-writer/qualification.mjs");
        return qualifyR5Writer({admin,database,adminUser,adminPassword,appUser,appPassword,
          dir,cleanEnv,report,identity});
      } : r5ReindexMode ? async () => {
        const { qualifyR5Reindex } = await import("./r5-reindex/qualification.mjs");
        return qualifyR5Reindex({admin,database,adminUser,adminPassword,appUser,appPassword,
          dir,cleanEnv,report,identity});
      } : r6RestartMode ? async () => {
        const { qualifyR6Restart } = await import("./r6-restart/qualification.mjs");
        return qualifyR6Restart({admin,database,adminUser,adminPassword,appUser,appPassword,
          dir,cleanEnv,report,identity});
      } : r6Mode ? async () => {
        const { qualifyR6Transport } = await import("./r6/qualification.mjs");
        return qualifyR6Transport({admin,database,adminUser,adminPassword,appUser,appPassword,
          dir,cleanEnv,report,identity});
      } : boundaryMode ? async () => {
        const { qualifyBoundary } = await import("./boundary/qualification.mjs");
        return qualifyBoundary({admin,database,adminUser,adminPassword,appUser,appPassword,
          dir,cleanEnv,report,identity});
      } : h4Mode ? async () => {
        const { qualifyH4Local } = await import("./h4-local-qualification.mjs");
        return qualifyH4Local({ admin, database, adminUser, adminPassword, appUser, appPassword,
          dir, cleanEnv, report, identity });
      } : leaseMode ? async () => {
        const { qualifyLeaseGuard } = await import("./lease-guard-qualification.mjs");
        return qualifyLeaseGuard({ admin, connect, database, appUser, appPassword, dir, report });
      } : restartMode ? async () => {
        const { qualifyRestart } = await import("./restart-qualification.mjs");
        return qualifyRestart({ admin, connect, database, adminUser, appUser, appPassword, dir, cleanEnv, report });
      } : workflowMode ? async () => {
        const { qualifyPurgeWorkflows } = await import("./workflow-qualification.mjs");
        return qualifyPurgeWorkflows({ admin, connect, database, adminUser, appUser, appPassword, dir, report });
      } : purgeMode ? async () => {
        const { qualifyPurgeGuard } = await import("./purge-guard-qualification.mjs");
        return qualifyPurgeGuard({ admin, connect, database, adminUser, appUser, appPassword, report });
      } : controlledMode ? async () => {
        const { qualifyControlledPurge } = await import("./controlled-purge-qualification.mjs");
        return qualifyControlledPurge({ admin, connect, database, adminUser, appUser, appPassword, report });
      } : grantMode ? async () => {
        const { qualifyTransactionGrant } = await import("./transaction-grant-qualification.mjs");
        return qualifyTransactionGrant({ admin, connect, database, adminUser, appUser, appPassword, cleanEnv, report });
      } : undefined;
      const qualified = await qualifySchema({ admin, dir, database, adminUser, adminPassword,
        appUser, cleanEnv, Client, report, afterMigrations,
        ...(r2PopulationMode || h4Mode || boundaryMode || r6Mode || r6RollbackMode || r7HttpMode || r1InstalledMode || r6RestartMode || r5ReindexMode || r5WriterMode || r5RollbackContentionMode || r5MaintenanceFirstMode || durableOneShotMode || durableAdmissionMode ? { reviewedMigrationCount: 68 } : {}) });
      return leaseMode ? {...qualified,cluster:{systemId,directory:dir,postmasterPid:pid}} : qualified;
    }
    await admin.query("revoke all on schema public from public");
    await admin.query(`create schema preflight authorization ${adminUser}`);
    await admin.query(`grant usage, create on schema preflight to ${appUser}`);
    await admin.query("create table preflight.lock_probe (id integer primary key, v integer not null)");
    await admin.query("insert into preflight.lock_probe values (1, 0)");
    await admin.query("create table preflight.private_probe (id integer)");
    await admin.query(`grant select on preflight.lock_probe to ${appUser}`);
    await admin.query(`grant update(v) on preflight.lock_probe to ${appUser}`);

    const a = await connect(appUser, database, appPassword);
    const b = await connect(appUser, database, appPassword);
    // A deliberately wrong password must fail, independently of configured HBA text.
    const bad = new Client({ host: dir, port: 5432, database, user: appUser,
      password: crypto.randomBytes(32).toString("hex"), ssl: false, connectionTimeoutMillis: 3000 });
    let authenticationCode;
    try { await bad.connect(); } catch (error) { authenticationCode = error.code; }
    finally { await bad.end(); }
    assert(authenticationCode === "28P01", "Wrong password was not rejected");
    const sessions = [];
    for (const client of [admin, a, b]) {
      const row = (await client.query(`select pg_backend_pid() as pid, current_user,
        session_user, current_database(), inet_server_addr() as server_address,
        current_setting('transaction_isolation') as isolation`)).rows[0];
      const parent = Number(fs.readFileSync(`/proc/${row.pid}/status`, "utf8").match(/^PPid:\s+(\d+)/m)?.[1]);
      assert(parent === pid && row.current_database === database && row.server_address === null, "Session is not attached to this cluster");
      assert(row.current_user === row.session_user, "Unexpected role switching");
      sessions.push(row);
    }
    assert(new Set(sessions.map(row => row.pid)).size === 3, "Independent sessions not established");
    const roles = (await admin.query(`select rolname, rolsuper, rolinherit, rolcreaterole,
      rolcreatedb, rolcanlogin, rolreplication, rolbypassrls, rolconnlimit
      from pg_roles where rolname in ($1,$2) order by rolname`, [adminUser, appUser])).rows;
    const memberships = (await admin.query(`select parent.rolname as parent, member.rolname as member
      from pg_auth_members m join pg_roles parent on parent.oid=m.roleid
      join pg_roles member on member.oid=m.member where member.rolname=$1`, [appUser])).rows;
    const appRole = roles.find(row => row.rolname === appUser);
    assert(appRole && !appRole.rolsuper && !appRole.rolinherit && !appRole.rolcreaterole
      && !appRole.rolcreatedb && !appRole.rolreplication && !appRole.rolbypassrls
      && memberships.length === 0, "Unexpected application role authority");
    const privileges = (await a.query(`select
      has_database_privilege(current_user,current_database(),'CONNECT') as db_connect,
      has_database_privilege(current_user,current_database(),'CREATE') as db_create,
      has_database_privilege(current_user,current_database(),'TEMP') as db_temp,
      has_schema_privilege(current_user,'preflight','USAGE') as fixture_usage,
      has_schema_privilege(current_user,'preflight','CREATE') as fixture_create,
      has_schema_privilege(current_user,'public','CREATE') as public_create,
      has_table_privilege(current_user,'preflight.lock_probe','SELECT') as fixture_select,
      has_column_privilege(current_user,'preflight.lock_probe','v','UPDATE') as value_update,
      has_column_privilege(current_user,'preflight.lock_probe','id','UPDATE') as id_update,
      has_table_privilege(current_user,'preflight.lock_probe','INSERT') as fixture_insert,
      has_table_privilege(current_user,'preflight.lock_probe','DELETE') as fixture_delete,
      has_table_privilege(current_user,'preflight.lock_probe','TRUNCATE') as fixture_truncate,
      has_table_privilege(current_user,'preflight.private_probe','SELECT') as private_select
    `)).rows[0];
    const allowed = new Set(["db_connect", "fixture_usage", "fixture_create", "fixture_select", "value_update"]);
    assert(Object.entries(privileges).every(([key, value]) => value === allowed.has(key)), "Effective privilege mismatch");
    for (const sql of [
      "create role forbidden_role", "create database forbidden_database", "set role lab_admin",
      "select * from preflight.private_probe", "insert into preflight.lock_probe values(2,0)",
      "delete from preflight.lock_probe", "truncate preflight.lock_probe",
      "update preflight.lock_probe set id=2 where id=1", "create table public.forbidden(id int)",
    ]) await denied(a, sql);
    const adminPrivileges = (await admin.query(`select
      (select bool_and(has_database_privilege(current_user,current_database(),p))
        from unnest(array['CONNECT','CREATE','TEMP']) p) as database_all,
      (select bool_and(has_schema_privilege(current_user,'preflight',p))
        from unnest(array['USAGE','CREATE']) p) as schema_all,
      (select bool_and(has_table_privilege(current_user,'preflight.lock_probe',p))
        from unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p) as table_all
    `)).rows[0];
    assert(Object.values(adminPrivileges).every(Boolean), "Bootstrap authority mismatch");

    await a.query("begin");
    await a.query("create table preflight.ddl_rollback_probe(id integer)");
    await a.query("insert into preflight.ddl_rollback_probe values(1)");
    await a.query("rollback");
    assert((await a.query("select to_regclass('preflight.ddl_rollback_probe') as relation")).rows[0].relation === null,
      "Transactional DDL did not roll back");
    await a.query("begin");
    await a.query("select * from preflight.lock_probe where id=1 for update");
    await b.query("begin");
    await b.query("set local lock_timeout='700ms'");
    const conflict = b.query("update preflight.lock_probe set v=1 where id=1")
      .then(() => ({ code: null }), error => ({ code: error.code }));
    let observedWait = false;
    for (let attempt = 0; attempt < 30; attempt++) {
      const state = (await admin.query("select wait_event_type from pg_stat_activity where pid=$1", [sessions[2].pid])).rows[0];
      if (state?.wait_event_type === "Lock") { observedWait = true; break; }
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    const outcome = await conflict;
    assert(observedWait && outcome.code === "55P03", "Expected observed bounded row-lock conflict");
    let aborted;
    try { await b.query("select 1"); } catch (error) { aborted = error.code; }
    assert(aborted === "25P02", "Conflicting transaction was not aborted");
    await b.query("rollback");
    await a.query("rollback");
    await b.query("begin");
    await b.query("update preflight.lock_probe set v=2 where id=1");
    await b.query("rollback");
    assert((await a.query("select v from preflight.lock_probe where id=1")).rows[0].v === 0, "Rollback/release failed");
    facts = { index, dir, data, systemId, version, identity, postmasterPid: pid, osUid: uid,
      socket, directoryMode: "0700", dataMode: "0700", manifestMode: "0600", socketMode: "0700",
      tcpListeners: [], hba, wrongPasswordRejected: true, sessions, roles, memberships,
      appPrivileges: privileges, bootstrapPrivileges: adminPrivileges,
      negativePrivilegeChecks: 9, transactionalDdlRollback: true, rowLockWaitObserved: true,
      conflictSqlstate: outcome.code, abortedSqlstate: aborted,
      conflictingTransactionOutcome: "ROLLBACK_ACKNOWLEDGED",
      postReleaseUpdateRolledBack: true };
    report("preflight", facts);
  } finally {
    await cleanup();
    activeCleanup = undefined;
  }
  return facts;
}

try {
  if (process.argv.includes("--lease-guard")) {
    const {recordIntegrity}=await import("./lease-guard-integrity.mjs");
    const results=[];
    for(const index of [1,2]) {
      let outcome;
      try { outcome=await cycle(index); }
      catch(error) {
        outcome={verdict:"FAIL",failure:{name:error.name,message:error.message,
          stack:error.stack,expected:error.expected,actual:error.actual,case:error.case}};
        report("lease_cluster_failure",{index,...outcome,cleanupConfirmed:activeCleanup===undefined});
      }
      const integrity=recordIntegrity(`cluster-${index}-after-cleanup`);
      results.push({index,...outcome,integrity});
      report("lease_cluster_result",results.at(-1));
      if(activeCleanup!==undefined || !integrity.unchanged)break;
    }
    const distinct=results.length===2 && results.every(r=>r.cluster)
      && results[0].cluster.systemId!==results[1].cluster.systemId
      && results[0].cluster.directory!==results[1].cluster.directory;
    const passed=distinct && results.every(r=>r.verdict==="PASS" && r.integrity.unchanged);
    report("result", { verdict: passed?"PASS":"FAIL", mode: "lease-guard", cycles: results.length,
      distinctFreshClusters:distinct,bothClustersRemoved:results.length===2&&activeCleanup===undefined,
      applicationStarted:false,healthQualified:false });
    process.exitCode=passed?0:2;
  } else {
  const first = await cycle(1);
  if (process.argv.includes("--schema") || process.argv.includes("--purge-guard")
    || process.argv.includes("--r6-rollback")
    || process.argv.includes("--r7-http")
    || process.argv.includes("--r1-installed")
    || process.argv.includes("--r2-population")
    || process.argv.includes("--r5-rollback-contention")
    || process.argv.includes("--r5-maintenance-first")
    || process.argv.includes("--durable-one-shot")
    || process.argv.includes("--durable-admission")
    || process.argv.includes("--h4-local") || process.argv.includes("--h4-boundary") || process.argv.includes("--r6-transport") || process.argv.includes("--r6-restart") || process.argv.includes("--r5-reindex") || process.argv.includes("--r5-writer")
    || process.argv.includes("--controlled-purge") || process.argv.includes("--transaction-grant")
    || process.argv.includes("--workflow") || process.argv.includes("--restart")) {
    report("result", { verdict: process.argv.includes("--restart") ? first.verdict
        : process.argv.includes("--controlled-purge") ? "PARTIAL" : "PASS",
      qualificationMode: process.argv.includes("--r2-population") ? "r2-population" : process.argv.includes("--durable-admission") ? "durable-admission" : undefined,
      mode: process.argv.includes("--r5-maintenance-first") ? "r5-maintenance-first" : process.argv.includes("--r5-rollback-contention") ? "r5-rollback-contention" : process.argv.includes("--r1-installed") ? "r1-installed" : process.argv.includes("--r7-http") ? "r7-http" : process.argv.includes("--r6-rollback") ? "r6-rollback" : process.argv.includes("--r5-writer") ? "r5-writer" : process.argv.includes("--r5-reindex") ? "r5-reindex" : process.argv.includes("--r6-restart") ? "r6-restart" : process.argv.includes("--r6-transport") ? "r6-transport" : process.argv.includes("--h4-boundary") ? "h4-boundary" : process.argv.includes("--h4-local") ? "h4-local" : process.argv.includes("--restart") ? "restart-security"
        : process.argv.includes("--workflow") ? "purge-workflow"
        : process.argv.includes("--transaction-grant") ? "transaction-grant"
        : process.argv.includes("--controlled-purge") ? "controlled-purge"
        : process.argv.includes("--purge-guard") ? "purge-guard" : "schema", clusterRemoved: true,
      applicationStarted: false, healthQualified: false,
      ...(process.argv.includes("--r2-population") ? {mode:"r2-population"} : {}) });
    process.exitCode = process.argv.includes("--restart") && first.verdict !== "PASS" ? 2 : 0;
  } else {
    const second = await cycle(2);
    assert(first.dir !== second.dir && first.systemId !== second.systemId, "Stale cluster state reused");
    report("result", { verdict: "PASS", cycles: 2, freshDirectories: true,
      distinctSystemIdentifiers: true, bothClustersRemoved: true,
      applicationImported: false, applicationSchemaInstalled: false, healthQualified: false });
  }
  }
} catch (error) {
  report("result", { verdict: "FAIL", reason: error.message?.startsWith("Cleanup") ? error.message
    : error.code ?? (error.constructor === Error ? error.message : "preflight failure") });
  process.exitCode = 2;
}
