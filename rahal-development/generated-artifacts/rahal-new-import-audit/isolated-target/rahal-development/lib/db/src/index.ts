import { writeSync } from "node:fs";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";
import { createD1TransactionExecutor } from "./transactionDisposition";
import { createHealthTransactionExecutor } from "./healthTransactionDisposition";
import { resolveDatabaseConfig } from "./databaseConfig";
import { createPostgresPort } from "./relationalPort";

const { Pool } = pg;

export const pool = new Pool(resolveDatabaseConfig(process.env));

const idleErrorDiagnostic = '{"event":"DB_POOL_IDLE_ERROR","scope":"shared-db-pool"}\n';
let observedPoolErrors = 0;
let diagnosticWriteFailures = 0;
let suppressedReentrantDiagnosticAttempts = 0;
let reportingIdleError = false;

// pg-pool has already removed the failed idle client before emitting this
// event. Own only the notification: never inspect/retain its error or client,
// dispose again, execute SQL, or involve an active borrower's error owner.
function onSharedPoolIdleError(): void {
  if (observedPoolErrors < Number.MAX_SAFE_INTEGER) observedPoolErrors += 1;
  if (reportingIdleError) {
    if (suppressedReentrantDiagnosticAttempts < Number.MAX_SAFE_INTEGER) {
      suppressedReentrantDiagnosticAttempts += 1;
    }
    return;
  }
  reportingIdleError = true;
  try {
    // Fixed ASCII only; one synchronous attempt, including on a short write.
    // No logger, asynchronous stream callback, error serialization or retry.
    if (writeSync(2, idleErrorDiagnostic) !== idleErrorDiagnostic.length) {
      if (diagnosticWriteFailures < Number.MAX_SAFE_INTEGER) diagnosticWriteFailures += 1;
    }
  } catch {
    if (diagnosticWriteFailures < Number.MAX_SAFE_INTEGER) diagnosticWriteFailures += 1;
  } finally {
    reportingIdleError = false;
  }
}

// Attach before Drizzle or ordinary consumers can use the exported Pool.
// Persistent through release/end; native client and pool listeners are intact.
pool.on("error", onSharedPoolIdleError);

// Reuse the existing pool and transport. No new role/configuration or Health
// executor changes. UNKNOWN deliberately refuses session/prepared/migration
// requirements until an adapter's actual connection mode is documented.
export const applicationDatabasePort = createPostgresPort({
  async connect() {
    const client = await pool.connect();
    return {
      query: (sql, values) => client.query(sql, values ? [...values] : undefined),
      release: discard => client.release(discard),
    };
  },
}, "UNKNOWN");
export { createPostgresPort, postgresCapabilities } from "./relationalPort";

export const poolIdleErrorDiagnostics = Object.freeze({
  get observedPoolErrors() { return observedPoolErrors; },
  get diagnosticWriteFailures() { return diagnosticWriteFailures; },
  get suppressedReentrantDiagnosticAttempts() { return suppressedReentrantDiagnosticAttempts; },
});

export const db = drizzle(pool, { schema });
export const runD1Transaction = createD1TransactionExecutor(pool, schema);
// Opt-in only: no new pool, credentials, receipt semantics or initialization.
export const runHealthTransaction = createHealthTransactionExecutor(pool, schema);
export type { HealthTransactionResult } from "./healthTransactionDisposition";

export * from "./schema";
export * from "./migrationReadiness";
