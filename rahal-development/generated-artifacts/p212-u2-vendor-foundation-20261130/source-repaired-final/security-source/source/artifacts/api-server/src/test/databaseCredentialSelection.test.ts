import { readFileSync } from "node:fs";
import { randomBytes, createHmac } from "node:crypto";
import { X509Certificate } from "node:crypto";
import { checkServerIdentity, rootCertificates } from "node:tls";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";

const root = new URL("../../../../", import.meta.url);
const runtimeUrl = "postgresql://runtime:runtime-canary@runtime.invalid/app";
const migrationUrl = "postgresql://migration:migration-canary@migration.invalid/app";
type Env = Record<string, string | undefined>;
const source = (path: string) => readFileSync(new URL(path, root), "utf8");

/**
 * Execute the real source with a synthetic process and an allowlisted loader.
 * Never import @workspace/db, pg, Drizzle, or a child-process implementation.
 * No real process.env is read, changed or forwarded.
 */
function evaluate(text: string, env: Env, modules: Record<string, unknown>, globals = {}) {
  const exports: Record<string, any> = {};
  const compiled = ts.transpileModule(text, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText;
  runInNewContext(compiled, {
    exports, URL, process: { env, pid: 12345 },
    require: (name: string) => {
      if (!Object.prototype.hasOwnProperty.call(modules, name)) {
        throw new Error(`Test blocked non-allowlisted import: ${name}`);
      }
      return modules[name];
    },
    ...globals,
  }, { timeout: 1000 });
  return exports;
}

function config(env: Env) {
  return evaluate(source("lib/db/drizzle.config.ts"), env, {
    "drizzle-kit": { defineConfig: (value: unknown) => value },
  }).default;
}

function resolver() {
  return evaluate(source("lib/db/src/databaseConfig.ts"), {}, {
    "node:crypto": { X509Certificate },
    "node:tls": { checkServerIdentity },
  });
}

function runtime(env: Env, Pool: any, dependencies: Record<string, unknown> = {}) {
  return evaluate(source("lib/db/src/index.ts"), env, {
    pg: { Pool },
    "node:fs": { writeSync: vi.fn() },
    "drizzle-orm/node-postgres": { drizzle: vi.fn(() => ({})) },
    "./schema": {},
    "./transactionDisposition": { createD1TransactionExecutor: vi.fn() },
    "./healthTransactionDisposition": { createHealthTransactionExecutor: vi.fn() },
    "./databaseConfig": resolver(),
    "./migrationReadiness": {},
    ...dependencies,
  });
}

function expectCredentialFreeFailure(work: () => unknown, requiredKey: string) {
  let message = "";
  try { work(); } catch (error) { message = String(error); }
  expect(message).toContain(requiredKey);
  for (const marker of [runtimeUrl, migrationUrl, "runtime-canary", "migration-canary"]) {
    expect(message).not.toContain(marker);
  }
}

describe("runtime/migration credential selection (no connections)", () => {
  it.each([undefined, ""])("rejects missing/empty runtime credential (%s) before Pool construction", (value) => {
    const Pool = vi.fn();
    expectCredentialFreeFailure(() => runtime({
      DATABASE_URL: value, MIGRATION_DATABASE_URL: migrationUrl,
    }, Pool), "DATABASE_URL");
    expect(Pool).not.toHaveBeenCalled();
  });

  it.each([undefined, ""])("rejects missing/empty migration credential (%s) without runtime fallback", (value) => {
    expectCredentialFreeFailure(() => config({
      DATABASE_URL: runtimeUrl, MIGRATION_DATABASE_URL: value,
    }), "MIGRATION_DATABASE_URL");
  });

  it.each([undefined, migrationUrl])("runtime uses DATABASE_URL only (maintenance=%s)", (maintenance) => {
    const Pool = vi.fn(function () { return { on: vi.fn() }; });
    runtime({ DATABASE_URL: runtimeUrl, MIGRATION_DATABASE_URL: maintenance }, Pool);
    expect(Pool).toHaveBeenCalledExactlyOnceWith({ connectionString: runtimeUrl });
  });

  it.each([undefined, runtimeUrl])("migration uses MIGRATION_DATABASE_URL only (runtime=%s)", (app) => {
    expect(config({ DATABASE_URL: app, MIGRATION_DATABASE_URL: migrationUrl }).dbCredentials.url)
      .toBe(migrationUrl);
  });

  it.each([
    ["phase1Harness.ts", "createPhase1Database", 2],
    ["replayPresentationDatabase.ts", "createReplayDatabase", 1],
  ] as const)("binds every disposable migration subprocess in %s", async (file, factory, count) => {
    const original = "postgresql://fixture@127.0.0.1:55439/postgres";
    const env: Env = { NODE_ENV: "test", DATABASE_URL: original, MIGRATION_DATABASE_URL: migrationUrl };
    const execFileSync = vi.fn();
    const query = vi.fn(async () => ({ rows: [] }));
    const end = vi.fn(async () => undefined);
    const Pool = vi.fn(function () { return { query, end }; });
    const fixture = evaluate(source(`artifacts/api-server/src/test/${file}`), env, {
      pg: { Pool },
      "node:child_process": { execFileSync },
      "node:crypto": { randomBytes, createHmac },
      "@workspace/db": { pool: { end } },
    });
    const result = await fixture[factory]();
    try {
      expect(execFileSync).toHaveBeenCalledTimes(count);
      for (const [program, args, options] of execFileSync.mock.calls as any[]) {
        expect(program).toBe("pnpm");
        expect(args).toEqual(["--filter", "@workspace/db", "run", "db:migrate"]);
        expect(options.env.DATABASE_URL).toBe(result.databaseUrl);
        expect(options.env.MIGRATION_DATABASE_URL).toBe(result.databaseUrl);
        expect(options.env.NODE_ENV).toBe("test");
        expect(config(options.env).dbCredentials.url).toBe(result.databaseUrl);
        expect(new URL(result.databaseUrl).pathname).toMatch(/^\/phase1_test_/);
      }
      expect(env.DATABASE_URL).toBe(result.databaseUrl);
      expect(env.MIGRATION_DATABASE_URL).toBe(migrationUrl);
    } finally { await result.destroy(); }
    expect(env.DATABASE_URL).toBe(original);
    expect(env.MIGRATION_DATABASE_URL).toBe(migrationUrl);
  });
});

const qualificationHost = "fixture.abc.us-east-2.rds.amazonaws.com";
const qualificationUrl = `postgresql://qualification:qualification-canary@${qualificationHost}:5432/qualification`;
// Public Node trust-store certificate; not a project credential or RDS attestation.
const qualificationCA = rootCertificates[0];
function qualificationEnv(extra: Env = {}): Env {
  return {
    RAHAL_DB_TARGET: "qualification",
    RAHAL_QUALIFICATION_DATABASE_URL: qualificationUrl,
    RAHAL_QUALIFICATION_RDS_CA_PEM: qualificationCA,
    DATABASE_URL: runtimeUrl, MIGRATION_DATABASE_URL: migrationUrl, ...extra,
  };
}

function rejectQualification(env: Env, message: string) {
  const Pool = vi.fn();
  let failure = "";
  try { runtime(env, Pool); } catch (error) { failure = String(error); }
  expect(failure.includes(message)).toBe(true);
  for (const privateValue of [runtimeUrl, migrationUrl, qualificationUrl, qualificationCA,
    "runtime-canary", "migration-canary", "qualification-canary",
    env.RAHAL_QUALIFICATION_DATABASE_URL, env.RAHAL_QUALIFICATION_RDS_CA_PEM]) {
    if (privateValue?.trim()) expect(failure.includes(privateValue)).toBe(false);
  }
  expect(Pool).not.toHaveBeenCalled();
}

describe("opt-in RDS configuration and actual pool wiring (no connections)", () => {
  it.each([undefined, "default"])("preserves default mode (%s), ignoring unselected qualification settings", target => {
    const Pool = vi.fn(function (_options?: unknown) { return { on: vi.fn() }; });
    runtime(qualificationEnv({ RAHAL_DB_TARGET: target,
      RAHAL_QUALIFICATION_DATABASE_URL: "bad", RAHAL_QUALIFICATION_RDS_CA_PEM: "bad" }), Pool);
    expect(Pool).toHaveBeenCalledExactlyOnceWith({ connectionString: runtimeUrl });
  });

  it.each(["", "other", " qualification", "QUALIFICATION"])("rejects ambiguous target selector (%s)", target => {
    rejectQualification(qualificationEnv({ RAHAL_DB_TARGET: target }), "RAHAL_DB_TARGET");
  });

  it.each(["RAHAL_QUALIFICATION_DATABASE_URL", "RAHAL_QUALIFICATION_RDS_CA_PEM"] as const)(
    "requires %s without runtime fallback", key => {
      for (const value of [undefined, "", " "]) {
        rejectQualification(qualificationEnv({ [key]: value }), key);
      }
    });

  it("default mode never uses qualification credentials to replace missing DATABASE_URL", () => {
    rejectQualification(qualificationEnv({ RAHAL_DB_TARGET: undefined, DATABASE_URL: undefined }), "DATABASE_URL");
  });

  it("selects qualification exclusively and explicitly enforces TLS and identity fields", () => {
    const Pool = vi.fn(function (_options?: unknown) { return { on: vi.fn() }; });
    runtime(qualificationEnv({ DATABASE_URL: undefined }), Pool);
    expect(Pool).toHaveBeenCalledTimes(1);
    const options = Pool.mock.calls[0][0] as any;
    expect(options.host).toBe(qualificationHost);
    expect(options.port).toBe(5432);
    expect(options.database).toBe("qualification");
    expect(options.user).toBe("qualification");
    expect(options.password === "qualification-canary").toBe(true);
    expect(options.connectionString).toBeUndefined();
    expect(options.sslnegotiation).toBe("postgres");
    expect(options.ssl.ca === qualificationCA).toBe(true);
    expect(options.ssl.rejectUnauthorized).toBe(true);
    expect(options.ssl.minVersion).toBe("TLSv1.2");
    expect(options.ssl.servername).toBe(qualificationHost);
    expect(options.ssl.checkServerIdentity).toBe(checkServerIdentity);
    expect(options.ssl.checkServerIdentity(qualificationHost,
      { subjectaltname: `DNS:${qualificationHost}` })).toBeUndefined();
    expect(options.ssl.checkServerIdentity(qualificationHost,
      { subjectaltname: "DNS:wrong.invalid" }) instanceof Error).toBe(true);
  });

  it("decodes explicit URL components without ambient PG identity fallback", () => {
    const options = resolver().resolveDatabaseConfig(qualificationEnv({
      RAHAL_QUALIFICATION_DATABASE_URL: `postgres://qual%20user:pass%40word@${qualificationHost}/qual%20database`,
      PGHOST: "other.invalid", PGPORT: "1234", PGDATABASE: "other", PGUSER: "other", PGPASSWORD: "other",
    }));
    expect(options.host).toBe(qualificationHost);
    expect(options.port).toBe(5432);
    expect(options.user).toBe("qual user");
    expect(options.password === "pass@word").toBe(true);
    expect(options.database).toBe("qual database");
  });

  it("resolves a frozen synthetic environment without changing it", () => {
    const env = Object.freeze(qualificationEnv());
    const before = { ...env };
    resolver().resolveDatabaseConfig(env);
    expect(Object.keys(env)).toEqual(Object.keys(before));
    expect(Object.keys(env).every(key => env[key] === before[key])).toBe(true);
  });

  it.each([
    "not-a-url", `https://u:p@${qualificationHost}/db`,
    `postgresql://u:p@${qualificationHost}:1234/db`,
    "postgresql://u:p@other.invalid/db", "postgresql://u:p@127.0.0.1/db",
    "postgresql://u:p@fixture..abc.us-east-2.rds.amazonaws.com/db",
    "postgresql://u:p@-fixture.abc.us-east-2.rds.amazonaws.com/db",
    "postgresql://u:p@fixture-.abc.us-east-2.rds.amazonaws.com/db",
    `postgresql://u:p@${qualificationHost}/`, `postgresql://u:p@${qualificationHost}/db/extra`,
    `postgresql://u:p@${qualificationHost}/db%2Fextra`,
    `postgresql://u:p@${qualificationHost}/db#fragment`,
    `postgresql://u:p@${qualificationHost}/db?`, `postgresql://u:p@${qualificationHost}/db#`,
    `postgresql://u:p@${qualificationHost}/db\n`,
    `postgresql://u:p@${qualificationHost}/%ZZ`,
    `postgresql://u:p@${qualificationHost}/%00`,
    `postgresql://u%ZZ:p@${qualificationHost}/db`,
    `postgresql://u:p%ZZ@${qualificationHost}/db`,
    `postgresql://u@${qualificationHost}/db`, `postgresql://:p@${qualificationHost}/db`,
    "postgresql://u:p@fixture.abc.us-west-2.rds.amazonaws.com/db",
  ])("rejects malformed qualification URL case %# without exposing input or constructing a pool", value => {
    rejectQualification(qualificationEnv({ RAHAL_QUALIFICATION_DATABASE_URL: value }),
      "RAHAL_QUALIFICATION_DATABASE_URL");
  });

  it.each(["sslmode=disable", "sslmode=require", "sslmode=verify-full", "ssl=no-verify",
    "sslrootcert=private-path", "sslcert=private-path", "sslkey=private-path",
    "host=other.invalid", "sslnegotiation=direct", "options=private-options"])(
    "rejects URL overrides (%s), even seemingly secure alternatives", query => {
      rejectQualification(qualificationEnv({ RAHAL_QUALIFICATION_DATABASE_URL: `${qualificationUrl}?${query}` }),
        "RAHAL_QUALIFICATION_DATABASE_URL");
    });

  it.each([
    { PGSSLMODE: "disable" }, { PGSSLMODE: "require" }, { PGSSLMODE: "no-verify" },
    { PGSSLNEGOTIATION: "direct" }, { NODE_TLS_REJECT_UNAUTHORIZED: "0" },
    { PGSSLROOTCERT: "private-path" }, { PGSSLCERT: "private-path" }, { PGSSLKEY: "private-path" },
  ])("rejects conflicting ambient TLS settings case %#", settings => {
    rejectQualification(qualificationEnv(settings), "Conflicting qualification TLS configuration");
  });

  it("accepts ambient declarations consistent with the explicit policy", () => {
    const options = resolver().resolveDatabaseConfig(qualificationEnv({
      PGSSLMODE: "verify-full", PGSSLNEGOTIATION: "postgres", NODE_TLS_REJECT_UNAUTHORIZED: "1",
    }));
    expect(options.ssl.rejectUnauthorized).toBe(true);
  });

  it.each(["private malformed CA", "-----BEGIN CERTIFICATE-----\nnot-a-certificate\n-----END CERTIFICATE-----",
    `${qualificationCA}\nprivate extra material`])("rejects malformed/ambiguous CA case %# without parser diagnostics", ca => {
      rejectQualification(qualificationEnv({ RAHAL_QUALIFICATION_RDS_CA_PEM: ca }),
        "RAHAL_QUALIFICATION_RDS_CA_PEM");
    });

  it("accepts an explicit CA bundle and rejects non-CA certificates", () => {
    const bundle = `${qualificationCA}\n${rootCertificates[1]}`;
    const options = resolver().resolveDatabaseConfig(qualificationEnv({ RAHAL_QUALIFICATION_RDS_CA_PEM: bundle }));
    expect(options.ssl.ca === bundle).toBe(true);
    const nonCAResolver = evaluate(source("lib/db/src/databaseConfig.ts"), {}, {
      "node:crypto": { X509Certificate: class { ca = false; } },
      "node:tls": { checkServerIdentity },
    });
    expect(() => nonCAResolver.resolveDatabaseConfig(qualificationEnv()))
      .toThrow("Invalid RAHAL_QUALIFICATION_RDS_CA_PEM");
  });

  it.each([undefined, "qualification"])("preserves idle-error ownership, Drizzle and both transaction executors (%s)", target => {
    const pool = { on: vi.fn() };
    const Pool = vi.fn(function (_options?: unknown) { return pool; });
    const schema = { __esModule: true };
    const drizzle = vi.fn(() => ({ kind: "orm" }));
    const createD1TransactionExecutor = vi.fn(() => "d1-executor");
    const createHealthTransactionExecutor = vi.fn(() => "health-executor");
    const writeSync = vi.fn((_fd: number, text: string) => text.length);
    const result = runtime(qualificationEnv({ RAHAL_DB_TARGET: target }), Pool, {
      "node:fs": { writeSync }, "./schema": schema,
      "drizzle-orm/node-postgres": { drizzle },
      "./transactionDisposition": { createD1TransactionExecutor },
      "./healthTransactionDisposition": { createHealthTransactionExecutor },
    });
    expect(result.pool).toBe(pool);
    expect(pool.on).toHaveBeenCalledTimes(1);
    expect(pool.on.mock.calls[0][0]).toBe("error");
    expect(pool.on.mock.invocationCallOrder[0]).toBeLessThan(drizzle.mock.invocationCallOrder[0]);
    expect(drizzle).toHaveBeenCalledExactlyOnceWith(pool, { schema });
    expect(createD1TransactionExecutor).toHaveBeenCalledExactlyOnceWith(pool, schema);
    expect(createHealthTransactionExecutor).toHaveBeenCalledExactlyOnceWith(pool, schema);
    expect(result.runD1Transaction).toBe("d1-executor");
    expect(result.runHealthTransaction).toBe("health-executor");
    pool.on.mock.calls[0][1](Error("private diagnostic"), { privateClient: "never serialize" });
    expect(result.poolIdleErrorDiagnostics.observedPoolErrors).toBe(1);
    expect(writeSync).toHaveBeenCalledExactlyOnceWith(2,
      '{"event":"DB_POOL_IDLE_ERROR","scope":"shared-db-pool"}\n');
    expect(Pool).toHaveBeenCalledTimes(1);
  });
});

// Execute the actual Phase-2 guard and migration function without evaluating
// its CLI dispatch/import.meta or loading any operational database code.
function phase2(env: Env, command = vi.fn(async (..._args: any[]): Promise<void> => {})) {
  const text = source("lib/db/src/phase2.ts");
  const tree = ts.createSourceFile("phase2.ts", text, ts.ScriptTarget.Latest, true);
  const names = ["assertPhase2TestUrl", "migrateWithLock"];
  const declarations = tree.statements.filter((node) =>
    ts.isFunctionDeclaration(node) && names.includes(node.name?.text ?? "")
    || ts.isVariableStatement(node) && node.declarationList.declarations.some((d) =>
      ts.isIdentifier(d.name) && d.name.text === "PHASE2_MIGRATION_LOCK"));
  expect(declarations).toHaveLength(3);
  const query = vi.fn(async (..._args: any[]) => ({ rows: [] }));
  const connect = vi.fn(async () => undefined);
  const end = vi.fn(async () => undefined);
  const Client = vi.fn(function () { return { connect, query, end }; });
  const validateMetadata = vi.fn(async () => undefined);
  const validateMigrationsAreSafe = vi.fn(async () => undefined);
  const exported = evaluate(
    declarations.map((node) => node.getText(tree)).join("\n") + "\nexports.migrateWithLock = migrateWithLock;",
    env, {}, { pg: { Client }, command, validateMetadata, validateMigrationsAreSafe },
  );
  return {
    assertPhase2TestUrl: exported.assertPhase2TestUrl, migrateWithLock: exported.migrateWithLock,
    Client, connect, query, end, command, validateMetadata, validateMigrationsAreSafe,
  };
}

describe("Phase-2 disposable migration credential forwarding (mocked I/O)", () => {
  it.each([false, true])("overrides inherited maintenance credentials and preserves lock cleanup (failure=%s)", async (fail) => {
    const env: Env = { DATABASE_URL: runtimeUrl, MIGRATION_DATABASE_URL: migrationUrl };
    const command = vi.fn(async (..._args: any[]) => { if (fail) throw new Error("synthetic child failure"); });
    const f = phase2(env, command);
    const target = f.assertPhase2TestUrl("postgresql://fixture@127.0.0.1/phase2_test_credentials");
    if (fail) await expect(f.migrateWithLock(target)).rejects.toThrow("synthetic child failure");
    else await f.migrateWithLock(target);
    expect(f.validateMetadata).toHaveBeenCalledOnce();
    expect(f.validateMigrationsAreSafe).toHaveBeenCalledOnce();
    expect(f.validateMigrationsAreSafe.mock.invocationCallOrder[0]).toBeLessThan(f.Client.mock.invocationCallOrder[0]);
    expect(f.Client).toHaveBeenCalledExactlyOnceWith({ connectionString: target.toString() });
    expect(f.connect).toHaveBeenCalledOnce();
    expect(command).toHaveBeenCalledExactlyOnceWith("pnpm",
      ["--filter", "@workspace/db", "exec", "drizzle-kit", "migrate", "--config", "./drizzle.config.ts"],
      { ...env, DATABASE_URL: target.toString(), MIGRATION_DATABASE_URL: target.toString(), NODE_ENV: "test" });
    expect(f.query.mock.calls).toEqual([
      ["select pg_advisory_lock($1::bigint)", [2147483647]],
      ["select pg_advisory_unlock($1::bigint)", [2147483647]],
    ]);
    expect(f.query.mock.invocationCallOrder[0]).toBeLessThan(command.mock.invocationCallOrder[0]);
    expect(f.query.mock.invocationCallOrder[1]).toBeGreaterThan(command.mock.invocationCallOrder[0]);
    expect(f.end).toHaveBeenCalledOnce();
    expect(env).toEqual({ DATABASE_URL: runtimeUrl, MIGRATION_DATABASE_URL: migrationUrl });
  });

  it.each([undefined, "invalid", "postgresql://fixture@host/app", "postgresql://fixture@prod/phase2_test_x"])(
    "retains disposable-target rejection (%s) without constructing a client", (target) => {
      const f = phase2({ DATABASE_URL: runtimeUrl });
      expect(() => f.assertPhase2TestUrl(target)).toThrow();
      expect(f.Client).not.toHaveBeenCalled();
      expect(f.command).not.toHaveBeenCalled();
    },
  );

  it("retains the configured runtime-target exclusion", () => {
    const target = "postgresql://fixture@127.0.0.1/phase2_test_credentials";
    const f = phase2({ DATABASE_URL: target });
    expect(() => f.assertPhase2TestUrl(target)).toThrow("Refusing the configured");
    expect(f.Client).not.toHaveBeenCalled();
  });
});
