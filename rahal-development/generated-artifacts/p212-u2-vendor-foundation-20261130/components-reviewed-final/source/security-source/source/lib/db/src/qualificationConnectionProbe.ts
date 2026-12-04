import { writeSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import pg from "pg";
import { resolveDatabaseConfig } from "./databaseConfig";

const CONNECT_MS = 5_000;
const CLEANUP_MS = 1_500;
const PROCESS_MS = 8_000;

type Outcome =
  | "PROBE_CONNECTED"
  | "PROBE_CONFIG_INVALID"
  | "PROBE_CLIENT_SETUP_FAILED"
  | "PROBE_CONNECT_FAILED"
  | "PROBE_CONNECT_TIMEOUT"
  | "PROBE_CLEANUP_FAILED"
  | "PROBE_CLEANUP_TIMEOUT"
  | "PROBE_PROCESS_TIMEOUT"
  | "PROBE_USAGE"
  | "PROBE_FAILED";
type Status = "ok" | "failed" | "timeout";
type Environment = Readonly<Record<string, string | undefined>>;
type Configuration = ReturnType<typeof resolveDatabaseConfig>;
interface ProbeClient {
  connect(): Promise<unknown>;
  end(): Promise<unknown>;
  on(event: "error", listener: () => void): unknown;
}
type ClientFactory = (configuration: Configuration) => ProbeClient;

async function bounded(
  work: () => Promise<unknown>,
  milliseconds: number,
  errorSignal?: Promise<Status>,
): Promise<Status> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      // Also own synchronous throws and late rejections after the deadline.
      Promise.resolve().then(work).then(() => "ok" as const, () => "failed" as const),
      new Promise<Status>(done => {
        timer = setTimeout(() => done("timeout"), milliseconds);
      }),
      ...(errorSignal ? [errorSignal] : []),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/**
 * One connection, no SQL. Importing this module does not execute the probe.
 * A caller may supply a mock client; no shared pool or application is loaded.
 */
export async function runQualificationConnectionProbe(
  environment: Environment,
  createClient: ClientFactory = configuration => new pg.Client(configuration),
): Promise<Outcome> {
  let configuration: Configuration;
  try {
    // Select only for this invocation; never assign process.env or persist it.
    configuration = resolveDatabaseConfig({
      ...environment, RAHAL_DB_TARGET: "qualification",
    });
  } catch {
    return "PROBE_CONFIG_INVALID";
  }

  let client: ProbeClient;
  try {
    client = createClient({ ...configuration, connectionTimeoutMillis: CONNECT_MS });
  } catch {
    return "PROBE_CLIENT_SETUP_FAILED";
  }

  let observedError = false;
  let connection: Status = "failed";
  let cleanup: Status;
  try {
    let signalError!: (status: Status) => void;
    const errorSignal = new Promise<Status>(done => { signalError = done; });
    // Persistent ownership, including idle/cleanup errors; never inspect them.
    client.on("error", () => { observedError = true; signalError("failed"); });
    connection = await bounded(() => client.connect(), CONNECT_MS, errorSignal);
  } catch {
    connection = "failed";
  } finally {
    cleanup = await bounded(() => client.end(), CLEANUP_MS);
  }
  // A connection alone is not reported as success if cleanup failed/timed out.
  if (cleanup === "timeout") return "PROBE_CLEANUP_TIMEOUT";
  if (cleanup === "failed") return "PROBE_CLEANUP_FAILED";
  if (connection === "timeout") return "PROBE_CONNECT_TIMEOUT";
  if (connection === "failed" || observedError) return "PROBE_CONNECT_FAILED";
  return "PROBE_CONNECTED";
}

function emit(outcome: Outcome): boolean {
  const line = `${outcome}\n`;
  try { return writeSync(1, line) === line.length; } catch { return false; }
}

async function main(): Promise<void> {
  // Explicit execution opt-in. Do not accept connection strings in arguments.
  if (process.argv.length !== 3 || process.argv[2] !== "--connect") {
    emit("PROBE_USAGE");
    process.exitCode = 2;
    return;
  }
  const watchdog = setTimeout(() => {
    emit("PROBE_PROCESS_TIMEOUT");
    process.exit(1); // OS closes outstanding sockets even if pg cleanup stalled.
  }, PROCESS_MS);
  let outcome: Outcome;
  try {
    outcome = await runQualificationConnectionProbe(process.env);
  } catch {
    outcome = "PROBE_FAILED";
  }
  clearTimeout(watchdog);
  const emitted = emit(outcome);
  // Dedicated CLI only: never leave a timed-out socket keeping the process alive.
  process.exit(outcome === "PROBE_CONNECTED" && emitted ? 0 : 1);
}

// The additional external `timeout` in the documented command bounds even
// synchronous stalls; the in-process watchdog cannot interrupt a blocked loop.
// Later, from the project root (requires separate execution authorization):
// env -u NODE_OPTIONS timeout --signal=TERM --kill-after=2s 10s scripts/node_modules/.bin/tsx lib/db/src/qualificationConnectionProbe.ts --connect
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  void main();
}
