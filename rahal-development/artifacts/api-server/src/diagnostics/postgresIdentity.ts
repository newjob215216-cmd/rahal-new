import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { validateIdentityConfiguration } from "./postgresIdentityConfiguration.mjs";

declare const __POSTGRES_IDENTITY_SOURCE_ID__: string;

type Row = Record<string, unknown>;
type Client = {
  query(config: { text: string; query_timeout: number }): Promise<{ rows: Row[] }>;
  release(destroy?: boolean): void;
};
type Pool = {
  options: { connectionTimeoutMillis?: number };
  connect(): Promise<Client>;
  end(): Promise<void>;
};
type Dependencies = {
  loadPool(): Promise<Pool>;
  sourceIdentity: string;
  buildIdentity: string;
  deadlineMs?: number;
};
export type IdentityConfig = { expectedDatabase: string };

export function diagnosticConfiguration(
  args: string[], environment: Readonly<Record<string, string | undefined>>,
): IdentityConfig {
  try {
    const { expectedDatabase } = validateIdentityConfiguration(args, environment);
    return { expectedDatabase };
  } catch {
    throw new SafeFailure("INVALID_CONFIGURATION");
  }
}

// Fixed catalog-only statements. No application function or caller SQL is admitted.
export const evidenceQueries = Object.freeze({
  identity: `SELECT pg_catalog.pg_backend_pid() AS backend_pid,
    pg_catalog.current_database() AS database_name, d.oid::integer AS database_oid,
    session_user::text AS session_role, current_user::text AS current_role,
    pg_catalog.current_schema() AS current_schema,
    pg_catalog.current_setting('search_path') AS search_path,
    pg_catalog.current_setting('application_name') AS application_name,
    pg_catalog.current_setting('server_version') AS postgres_version
    FROM pg_catalog.pg_database d WHERE d.datname = pg_catalog.current_database()`,
  roles: `SELECT rolname::text AS role_name, rolsuper AS superuser,
    rolcreatedb AS create_database, rolcreaterole AS create_role,
    rolbypassrls AS bypass_rls, rolinherit AS inherits
    FROM pg_catalog.pg_roles WHERE rolname IN (session_user, current_user)
    ORDER BY rolname LIMIT 2001`,
  grantedMemberships: `SELECT r.rolname::text AS role_name, m.rolname::text AS member_name,
    a.admin_option, a.inherit_option, a.set_option
    FROM pg_catalog.pg_auth_members a
    JOIN pg_catalog.pg_roles r ON r.oid = a.roleid
    JOIN pg_catalog.pg_roles m ON m.oid = a.member
    WHERE m.rolname IN (session_user, current_user)
      OR pg_catalog.pg_has_role(session_user, m.oid, 'MEMBER')
      OR pg_catalog.pg_has_role(current_user, m.oid, 'MEMBER')
    ORDER BY r.rolname, m.rolname LIMIT 2001`,
  effectiveMemberships: `SELECT rolname::text AS role_name,
    pg_catalog.pg_has_role(session_user, oid, 'MEMBER') AS session_member,
    pg_catalog.pg_has_role(session_user, oid, 'USAGE') AS session_usage,
    pg_catalog.pg_has_role(session_user, oid, 'SET') AS session_set,
    pg_catalog.pg_has_role(current_user, oid, 'MEMBER') AS current_member,
    pg_catalog.pg_has_role(current_user, oid, 'USAGE') AS current_usage,
    pg_catalog.pg_has_role(current_user, oid, 'SET') AS current_set
    FROM pg_catalog.pg_roles ORDER BY rolname LIMIT 2001`,
  databases: `SELECT datname::text AS database_name, oid::integer AS database_oid,
    datallowconn AS allows_connections,
    pg_catalog.has_database_privilege(session_user, oid, 'CONNECT') AS session_connect,
    pg_catalog.has_database_privilege(current_user, oid, 'CONNECT') AS current_connect
    FROM pg_catalog.pg_database ORDER BY datname LIMIT 2001`,
  schemas: `SELECT nspname::text AS schema_name,
    pg_catalog.has_schema_privilege(session_user, oid, 'USAGE') AS session_usage,
    pg_catalog.has_schema_privilege(session_user, oid, 'CREATE') AS session_create,
    pg_catalog.has_schema_privilege(current_user, oid, 'USAGE') AS current_usage,
    pg_catalog.has_schema_privilege(current_user, oid, 'CREATE') AS current_create
    FROM pg_catalog.pg_namespace
    WHERE nspname !~ '^pg_' AND nspname <> 'information_schema'
    ORDER BY nspname LIMIT 2001`,
  functions: `SELECT n.nspname::text AS schema_name, p.proname::text AS function_name,
    p.oid::integer AS function_oid, p.prosecdef AS security_definer,
    pg_catalog.has_function_privilege(session_user, p.oid, 'EXECUTE') AS session_execute,
    pg_catalog.has_function_privilege(current_user, p.oid, 'EXECUTE') AS current_execute
    FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
    ORDER BY n.nspname, p.proname, p.oid LIMIT 2001`,
});

// Projection is intentional: neither driver objects nor unreviewed fields escape.
export const evidenceFields = Object.freeze({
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
});

class SafeFailure extends Error {
  constructor(readonly safeCode: string) { super("Diagnostic failed"); }
}

async function bounded<T>(operation: Promise<T>, milliseconds: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new SafeFailure("DEADLINE_EXCEEDED")), milliseconds);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function project(rows: Row[], fields: readonly string[]): Row[] {
  if (rows.length > 2000) throw new SafeFailure("EVIDENCE_LIMIT_EXCEEDED");
  return rows.map(row => Object.fromEntries(fields.map(field => {
    const value = row[field];
    if (!(typeof value === "string" || typeof value === "boolean" ||
      (typeof value === "number" && Number.isFinite(value)) ||
      (value === null && field === "current_schema"))) {
      throw new SafeFailure("INVALID_EVIDENCE");
    }
    if (typeof value === "string" && value.length > 4096) throw new SafeFailure("INVALID_EVIDENCE");
    return [field, value];
  })));
}

export async function collectPostgresIdentity(config: IdentityConfig, deps: Dependencies) {
  const result = {
    mode: "postgres-identity" as const,
    runId: randomUUID(),
    processPid: process.pid,
    sourceIdentity: deps.sourceIdentity,
    buildIdentity: deps.buildIdentity,
    status: "FAIL",
    failure: null as null | { code: string; phase: string },
    evidence: {} as Partial<Record<keyof typeof evidenceQueries, Row[]>>,
    transaction: "NOT_STARTED",
    clientRelease: "NOT_ACQUIRED",
    poolShutdown: "NOT_INITIALIZED",
  };
  let pool: Pool | undefined;
  let client: Client | undefined;
  let phase = "VALIDATION";
  const deadline = deps.deadlineMs ?? 7000;
  try {
    if (!/^[a-zA-Z_][a-zA-Z0-9_]{0,62}$/.test(config.expectedDatabase) ||
      !/^[a-f0-9]{64}$/.test(deps.sourceIdentity) ||
      !/^[a-f0-9]{64}$/.test(deps.buildIdentity)) throw new SafeFailure("INVALID_CONFIGURATION");
    phase = "POOL_INITIALIZATION";
    pool = await deps.loadPool();
    // Only this new process's pool is affected; target/credentials are untouched.
    pool.options.connectionTimeoutMillis = 5000;
    phase = "ACQUISITION";
    let acquisitionExpired = false;
    const acquisition = pool.connect().then(leased => {
      if (acquisitionExpired) {
        leased.release(true);
        throw new SafeFailure("ACQUISITION_EXPIRED");
      }
      return leased;
    });
    try {
      client = await bounded(acquisition, deadline);
    } catch (error) {
      acquisitionExpired = true;
      throw error;
    }
    result.clientRelease = "OWNED";
    const query = (text: string) => bounded(client!.query({ text, query_timeout: 6000 }), deadline);
    phase = "BEGIN";
    result.transaction = "UNCONFIRMED";
    await query("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
    result.transaction = "ACTIVE";
    await query("SET LOCAL statement_timeout = '5000ms'");
    await query("SET LOCAL lock_timeout = '1000ms'");
    for (const name of Object.keys(evidenceQueries) as (keyof typeof evidenceQueries)[]) {
      phase = `EVIDENCE_${name}`;
      const rows = project((await query(evidenceQueries[name])).rows, evidenceFields[name]);
      if (name === "identity" && (rows.length !== 1 ||
        rows[0].database_name !== config.expectedDatabase ||
        !Number.isInteger(rows[0].backend_pid) || !Number.isInteger(rows[0].database_oid))) {
        throw new SafeFailure("DATABASE_IDENTITY_MISMATCH");
      }
      result.evidence[name] = rows;
    }
    phase = "COMMIT";
    result.transaction = "UNCONFIRMED";
    await query("COMMIT");
    result.transaction = "COMMITTED_READ_ONLY";
  } catch (error) {
    result.failure = {
      code: error instanceof SafeFailure ? error.safeCode : "OPERATION_FAILED",
      phase,
    };
  } finally {
    if (client && ["ACTIVE", "UNCONFIRMED"].includes(result.transaction)) {
      try {
        await bounded(client.query({ text: "ROLLBACK", query_timeout: 6000 }), deadline);
        result.transaction = "ROLLED_BACK";
      } catch {
        result.transaction = "UNCONFIRMED";
      }
    }
    if (client) {
      try {
        const destroy = result.failure !== null || result.transaction !== "COMMITTED_READ_ONLY";
        client.release(destroy);
        result.clientRelease = destroy ? "REMOVAL_REQUESTED" : "RELEASED";
      } catch {
        result.clientRelease = "UNCONFIRMED";
        result.failure ??= { code: "RELEASE_FAILED", phase: "CLIENT_RELEASE" };
      }
    }
    if (pool) {
      try {
        await bounded(pool.end(), deadline);
        result.poolShutdown = "COMPLETED";
      } catch {
        result.poolShutdown = "UNCONFIRMED";
        result.failure ??= { code: "SHUTDOWN_FAILED", phase: "POOL_SHUTDOWN" };
      }
    }
  }
  if (!result.failure && result.transaction === "COMMITTED_READ_ONLY" &&
    result.clientRelease === "RELEASED" && result.poolShutdown === "COMPLETED") result.status = "PASS";
  return result;
}

// Importing for synthetic tests never loads @workspace/db or executes this path.
if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  void (async () => {
    let config: IdentityConfig;
    try {
      config = diagnosticConfiguration(process.argv.slice(2), process.env);
      if (typeof __POSTGRES_IDENTITY_SOURCE_ID__ !== "string") throw new Error();
    } catch {
      process.stdout.write(JSON.stringify({ mode: "postgres-identity", status: "FAIL",
        failure: { code: "CONFIGURATION_REJECTED", phase: "BEFORE_POOL_IMPORT" } }) + "\n");
      process.exitCode = 78;
      return;
    }
    const result = await collectPostgresIdentity(config, {
      sourceIdentity: __POSTGRES_IDENTITY_SOURCE_ID__,
      buildIdentity: createHash("sha256")
        .update(await readFile(fileURLToPath(import.meta.url))).digest("hex"),
      loadPool: async () => (await import("@workspace/db")).pool,
    });
    process.stdout.write(JSON.stringify(result) + "\n");
    process.exitCode = result.status === "PASS" ? 0 : 1;
  })().catch(() => {
    process.stdout.write('{"mode":"postgres-identity","status":"FAIL","failure":{"code":"UNEXPECTED_FAILURE","phase":"DIAGNOSTIC"}}\n');
    process.exitCode = 1;
  });
}
