// Focused B1 launcher. Never inherits database credentials or uses hosted data.
// node artifacts/api-server/src/test/b1-permanent-delete/run.mjs /absolute/pg/bin
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const api = path.resolve(here, "../../..");
const require = createRequire(path.join(api, "package.json"));
const bin = process.argv[2];
if (!bin || !path.isAbsolute(bin) || process.getuid() === 0) {
  throw new Error("Explicit PostgreSQL bin directory and unprivileged OS user required");
}
const env = Object.fromEntries(["PATH", "HOME", "LANG", "LOCALE_ARCHIVE", "TMPDIR"]
  .filter(key => process.env[key]).map(key => [key, process.env[key]]));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "b1-"));
fs.chmodSync(dir, 0o700);
const data = path.join(dir, "data");
const password = randomBytes(32).toString("hex");
const pwfile = path.join(dir, "pw");
let started = false;
let exit = 2;
function command(name, args) {
  const result = spawnSync(path.join(bin, name), args, {
    env, encoding: "utf8", timeout: 30000, maxBuffer: 2_000_000,
  });
  if (result.status !== 0) {
    throw new Error(`${name} failed: ${(result.stderr ?? "").replaceAll(password, "[redacted]")}`);
  }
  return result.stdout.trim();
}
try {
  if (Buffer.byteLength(path.join(dir, ".s.PGSQL.5432")) > 107) throw new Error("Socket path too long");
  const version = command("postgres", ["--version"]);
  if (!/17\.11\b/.test(version)) throw new Error("Expected existing PostgreSQL 17.11");
  fs.writeFileSync(pwfile, password, { mode: 0o600 });
  command("initdb", ["-D", data, "-U", "b1_admin", "--pwfile", pwfile,
    "--auth-local=scram-sha-256", "--auth-host=reject", "--no-locale", "--encoding=UTF8"]);
  fs.unlinkSync(pwfile);
  fs.appendFileSync(path.join(data, "postgresql.conf"),
    `\nlisten_addresses=''\nunix_socket_directories='${dir}'\nunix_socket_permissions=0700\nlog_min_error_statement='panic'\n`);
  command("pg_ctl", ["-D", data, "-l", path.join(dir, "postgres.log"), "-w", "-t", "15", "start"]);
  started = true;
  const url = new URL("postgresql://b1_admin@localhost/postgres");
  url.password = password;
  url.searchParams.set("host", dir);
  url.searchParams.set("sslmode", "disable");
  const args = [require.resolve("vitest/vitest.mjs"), "run", "--no-cache",
    "--maxWorkers=1", "--minWorkers=1", "--no-file-parallelism",
    "--testTimeout=20000", "--hookTimeout=120000", "--reporter=verbose",
    "src/test/b1-permanent-delete.integration.test.ts"];
  console.log("B1_TARGET", JSON.stringify({ version, privateSocket: true, tcp: false,
    disposable: true, hostedDatabase: false }));
  console.log("B1_COMMAND", "node", args.join(" "));
  const result = spawnSync(process.execPath, args, {
    cwd: api, env: { ...env, NODE_ENV: "test", RAHAL_DB_TARGET: "default",
      DATABASE_URL: url.toString(), B1_PRIVATE_SOCKET: dir },
    encoding: "utf8", timeout: 240000, maxBuffer: 8_000_000,
  });
  process.stdout.write((result.stdout ?? "").replaceAll(password, "[redacted]"));
  process.stderr.write((result.stderr ?? "").replaceAll(password, "[redacted]"));
  exit = result.status ?? 2;
  console.log("B1_RUNNER_EXIT", exit);
} catch (error) {
  console.error("B1_PREPARATION_FAILURE", String(error.message).replaceAll(password, "[redacted]"));
} finally {
  // Also stop a cluster whose startup command failed after the server forked.
  if (started || fs.existsSync(path.join(data, "postmaster.pid"))) {
    try {
      command("pg_ctl", ["-D", data, "-m", "fast", "-w", "-t", "15", "stop"]);
      started = false;
    } catch (error) {
      console.error("B1_CLEANUP_FAILURE", String(error.message));
      exit = 2;
      started = true;
    }
  }
  if (!started) {
    fs.rmSync(dir, { recursive: true, force: true });
    console.log("B1_CLEANUP", JSON.stringify({ serverStopped: true, directoryRemoved: !fs.existsSync(dir) }));
  }
}
process.exitCode = exit;
