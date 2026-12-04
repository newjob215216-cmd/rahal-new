import { EventEmitter } from "node:events";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { describe, expect, it, vi } from "vitest";
import {
  collectPostgresIdentity, diagnosticConfiguration, evidenceFields, evidenceQueries,
} from "./postgresIdentity";
import {
  prepareIdentityRun, runIdentityRunner, validateIdentityOutput, outputDirectory,
} from "../../scripts/runPostgresIdentity.mjs";
import { assertDiagnosticGraph, diagnosticProjectInputs } from "../../build.mjs";

// Synthetic credentials only. Never inspect the real process environment.
const args = ["--mode", "postgres-identity", "--ack", "read-only-no-workers",
  "--expect-database", "heliumdb"];
const environment = {
  NODE_ENV: "development",
  DATABASE_URL: "postgres://synthetic:synthetic@helium:5432/heliumdb",
};
const sourceIdentity = "a".repeat(64);
const buildIdentity = "b".repeat(64);
const booleanFields = new Set(["superuser", "create_database", "create_role", "bypass_rls",
  "inherits", "admin_option", "inherit_option", "set_option", "session_member", "session_usage",
  "session_set", "current_member", "current_usage", "current_set", "allows_connections",
  "session_connect", "current_connect", "session_create", "current_create", "security_definer",
  "session_execute", "current_execute"]);

function fixture() {
  const events: string[] = [];
  const rows = Object.fromEntries(Object.entries(evidenceFields).map(([name, fields]) => [
    name, [Object.fromEntries(fields.map(field => [field,
      field === "database_name" ? "heliumdb" : field.endsWith("_pid") || field.endsWith("_oid")
        ? 123 : booleanFields.has(field) ? true : field === "postgres_version" ? "16.10" : "synthetic"]))],
  ]));
  const client = {
    query: vi.fn(async ({ text }: { text: string; query_timeout: number }) => {
      events.push(text);
      const name = Object.entries(evidenceQueries).find(([, sql]) => sql === text)?.[0];
      return { rows: name ? rows[name] : [] };
    }),
    release: vi.fn((destroy?: boolean) => { events.push(`release:${Boolean(destroy)}`); }),
  };
  const pool = {
    options: {} as { connectionTimeoutMillis?: number },
    connect: vi.fn(async () => client),
    end: vi.fn(async () => { events.push("pool.end"); }),
  };
  const dependencies = { loadPool: vi.fn(async () => pool), sourceIdentity, buildIdentity };
  return { rows, client, pool, dependencies, events };
}

describe("configuration, without spawning any process", () => {
  const invalid = [
    ["missing mode", args.slice(2), environment],
    ["invalid acknowledgement", args.map(x => x === "read-only-no-workers" ? "yes" : x), environment],
    ["missing expected database", args.slice(0, 4), environment],
    ["unexpected target", args, { ...environment, RAHAL_DB_TARGET: "qualification" }],
    ["missing database configuration", args, { NODE_ENV: "development" }],
    ["production", args, { ...environment, NODE_ENV: "production" }],
    ["unexpected host", args, { ...environment, DATABASE_URL: environment.DATABASE_URL.replace("@helium:", "@elsewhere:") }],
    ["different database", args, { ...environment, DATABASE_URL: environment.DATABASE_URL.replace("/heliumdb", "/different") }],
    ["implicit port with invalid ambient configuration", args, {
      ...environment, DATABASE_URL: environment.DATABASE_URL.replace(":5432", ""), PGPORT: "invalid",
    }],
    ["unapproved URL settings", args, { ...environment, DATABASE_URL: environment.DATABASE_URL + "?sslmode=require" }],
    ["ambient application name", args, { ...environment, PGAPPNAME: "unsupported" }],
    ["native driver", args, { ...environment, NODE_PG_FORCE_NATIVE: "1" }],
    ["extra CLI SQL", [...args, "--sql", "synthetic"], environment],
  ] as const;
  it.each(invalid)("rejects %s consistently before pool import", (_, inputArgs, inputEnv) => {
    expect(() => prepareIdentityRun([...inputArgs], inputEnv)).toThrow();
    expect(() => diagnosticConfiguration([...inputArgs], inputEnv)).toThrow();
  });
  it("uses exactly the reviewed minimal environment and no shell", () => {
    const prepared = prepareIdentityRun(args, {
      ...environment, RAHAL_DB_TARGET: "default", NODE_OPTIONS: "--require=untrusted",
      LD_PRELOAD: "untrusted", CLERK_SECRET_KEY: "synthetic", AWS_SECRET_ACCESS_KEY: "synthetic",
      RAHAL_QUALIFICATION_DATABASE_URL: "synthetic", PGHOST: "ignored-by-explicit-url",
    });
    expect(prepared.options.env).toEqual({ ...environment, RAHAL_DB_TARGET: "default" });
    expect(prepared.options.shell).toBe(false);
    expect(prepared.command).toBe(process.execPath);
    expect(prepared.args[0]).toMatch(/generated-artifacts\/postgres-identity\/postgresIdentity.mjs$/);
    expect(prepared.args.join(" ")).not.toContain("synthetic:synthetic");
    expect(diagnosticConfiguration(args, prepared.options.env)).toEqual({ expectedDatabase: "heliumdb" });
  });
  it("does not turn an omitted target into a different configuration", () => {
    expect(prepareIdentityRun(args, environment).options.env).not.toHaveProperty("RAHAL_DB_TARGET");
  });
});

describe("collector with an exclusively mocked pool and client", () => {
  it("uses one leased client and finishes read-only before release and shutdown", async () => {
    const f = fixture();
    const result = await collectPostgresIdentity({ expectedDatabase: "heliumdb" }, f.dependencies);
    expect(result.status).toBe("PASS");
    expect(f.dependencies.loadPool).toHaveBeenCalledOnce();
    expect(f.pool.connect).toHaveBeenCalledOnce();
    expect(f.pool.options.connectionTimeoutMillis).toBe(5000);
    expect(f.events[0]).toBe("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
    for (const sql of Object.values(evidenceQueries)) {
      expect(f.client.query.mock.calls.filter(([query]) => query.text === sql)).toHaveLength(1);
    }
    expect(f.events.slice(-3)).toEqual(["COMMIT", "release:false", "pool.end"]);
    expect(validateIdentityOutput(result, sourceIdentity, process.pid, "heliumdb", buildIdentity)).toBe(true);
  });
  it("rejects invalid configuration before loading a pool", async () => {
    const f = fixture();
    const result = await collectPostgresIdentity({ expectedDatabase: "" }, f.dependencies);
    expect(result.status).toBe("FAIL");
    expect(f.dependencies.loadPool).not.toHaveBeenCalled();
  });
  it("rolls back before release, closes pool and suppresses raw database errors", async () => {
    const f = fixture();
    const original = f.client.query.getMockImplementation()!;
    f.client.query.mockImplementation(async query => {
      if (query.text === evidenceQueries.roles) throw new Error("SECRET connection string / query / personal data");
      return original(query);
    });
    const result = await collectPostgresIdentity({ expectedDatabase: "heliumdb" }, f.dependencies);
    expect(result.status).toBe("FAIL");
    expect(result.failure).toEqual({ code: "OPERATION_FAILED", phase: "EVIDENCE_roles" });
    expect(result.transaction).toBe("ROLLED_BACK");
    expect(f.events.slice(-3)).toEqual(["ROLLBACK", "release:true", "pool.end"]);
    expect(JSON.stringify(result)).not.toMatch(/SECRET|connection string|personal data/);
  });
  it("does not query other evidence after a database identity mismatch", async () => {
    const f = fixture();
    f.rows.identity[0].database_name = "different";
    const result = await collectPostgresIdentity({ expectedDatabase: "heliumdb" }, f.dependencies);
    expect(result.failure?.code).toBe("DATABASE_IDENTITY_MISMATCH");
    expect(f.client.query.mock.calls.some(([q]) => q.text === evidenceQueries.roles)).toBe(false);
    expect(f.pool.end).toHaveBeenCalledOnce();
  });
  it("closes the pool on acquisition rejection without inventing a released client", async () => {
    const f = fixture();
    f.pool.connect.mockRejectedValue(new Error("SECRET"));
    const result = await collectPostgresIdentity({ expectedDatabase: "heliumdb" }, f.dependencies);
    expect(result.clientRelease).toBe("NOT_ACQUIRED");
    expect(result.poolShutdown).toBe("COMPLETED");
    expect(result.failure?.phase).toBe("ACQUISITION");
  });
  it("never reports PASS on shutdown failure", async () => {
    const f = fixture();
    f.pool.end.mockRejectedValue(new Error("SECRET"));
    const result = await collectPostgresIdentity({ expectedDatabase: "heliumdb" }, f.dependencies);
    expect(result.status).toBe("FAIL");
    expect(result.poolShutdown).toBe("UNCONFIRMED");
    expect(result.failure?.code).toBe("SHUTDOWN_FAILED");
  });
  it("destroys an uncertain lease if rollback fails", async () => {
    const f = fixture();
    const original = f.client.query.getMockImplementation()!;
    f.client.query.mockImplementation(async query => {
      if (query.text === evidenceQueries.roles || query.text === "ROLLBACK") throw new Error("SECRET");
      return original(query);
    });
    const result = await collectPostgresIdentity({ expectedDatabase: "heliumdb" }, f.dependencies);
    expect(result.transaction).toBe("UNCONFIRMED");
    expect(f.client.release).toHaveBeenCalledWith(true);
    expect(f.pool.end).toHaveBeenCalledOnce();
  });
  it("projects out all unapproved metadata fields", async () => {
    const f = fixture();
    f.rows.identity[0].password = "SECRET";
    const result = await collectPostgresIdentity({ expectedDatabase: "heliumdb" }, f.dependencies);
    expect(Object.keys(result)).toEqual(["mode", "runId", "processPid", "sourceIdentity", "buildIdentity", "status",
      "failure", "evidence", "transaction", "clientRelease", "poolShutdown"]);
    expect(JSON.stringify(result)).not.toContain("SECRET");
  });
  it("fails rather than silently truncating evidence", async () => {
    const f = fixture();
    f.rows.roles = Array.from({ length: 2001 }, () => f.rows.roles[0]);
    const result = await collectPostgresIdentity({ expectedDatabase: "heliumdb" }, f.dependencies);
    expect(result.failure?.code).toBe("EVIDENCE_LIMIT_EXCEEDED");
  });
  it("bounds a hung acquisition and destroys a late lease", async () => {
    vi.useFakeTimers();
    try {
      const f = fixture();
      let late!: (client: typeof f.client) => void;
      f.pool.connect.mockReturnValue(new Promise(resolve => { late = resolve; }));
      const pending = collectPostgresIdentity({ expectedDatabase: "heliumdb" },
        { ...f.dependencies, deadlineMs: 5 });
      await vi.advanceTimersByTimeAsync(10);
      const result = await pending;
      expect(result.status).toBe("FAIL");
      expect(result.failure?.code).toBe("DEADLINE_EXCEEDED");
      late(f.client);
      await vi.advanceTimersByTimeAsync(1);
      expect(f.client.release).toHaveBeenCalledWith(true);
      expect(f.client.query).not.toHaveBeenCalled();
    } finally { vi.useRealTimers(); }
  });
});

describe("runner orchestration, using a mocked spawn only", () => {
  async function mockRun(exitCode: number, mutate?: (result: any) => void, signal: string | null = null) {
    const f = fixture();
    if (exitCode) f.pool.connect.mockRejectedValue(new Error("SECRET"));
    const result = await collectPostgresIdentity({ expectedDatabase: "heliumdb" }, f.dependencies);
    mutate?.(result);
    const child = Object.assign(new EventEmitter(), { pid: process.pid, stdout: new EventEmitter() });
    const spawn = vi.fn((_command: string, _arguments: string[], _options: { shell: boolean }) => {
      queueMicrotask(() => {
        child.stdout.emit("data", Buffer.from(JSON.stringify(result)));
        child.emit("close", exitCode, signal);
      });
      return child;
    });
    const emit = vi.fn();
    const code = await runIdentityRunner(args, environment, {
      spawn, verify: async () => ({ sourceIdentity, buildIdentity }), emit,
    });
    return { code, emit, spawn };
  }
  it("propagates a successful child status without a real process", async () => {
    const outcome = await mockRun(0);
    expect(outcome.code).toBe(0);
    expect(outcome.spawn.mock.calls[0][2].shell).toBe(false);
  });
  it("propagates a valid nonzero child status", async () => {
    expect((await mockRun(7)).code).toBe(7);
  });
  it("never accepts a signal termination as PASS", async () => {
    expect((await mockRun(0, undefined, "SIGTERM")).code).toBe(70);
  });
  it("rejects unexpected output fields without echoing their values", async () => {
    const outcome = await mockRun(0, result => { result.secret = "SECRET"; });
    expect(outcome.code).toBe(70);
    expect(JSON.stringify(outcome.emit.mock.calls)).not.toContain("SECRET");
  });
  it("rejects forged process provenance", async () => {
    expect((await mockRun(0, result => { result.processPid = -1; })).code).toBe(70);
  });
  it("rejects forged build provenance", async () => {
    expect((await mockRun(0, result => { result.buildIdentity = "c".repeat(64); })).code).toBe(70);
  });
  it("does not spawn on missing mode", async () => {
    const spawn = vi.fn();
    expect(await runIdentityRunner([], environment, { spawn, emit: vi.fn() })).toBe(78);
    expect(spawn).not.toHaveBeenCalled();
  });
});

describe("build and source boundaries (no build or application execution here)", () => {
  it("preserves the normal build body except deferred Pino plugin loading", async () => {
    const source = await readFile(new URL("../../build.mjs", import.meta.url), "utf8");
    const normal = source.slice(source.indexOf("async function buildAll()"),
      source.indexOf("\nexport const diagnosticProjectInputs"))
      .replace('  const { default: esbuildPluginPino } = await import("esbuild-plugin-pino");\n', "");
    expect(createHash("sha256").update(normal).digest("hex"))
      .toBe("809dd73759f316ada4b6fab9706aaefa59235e95bbe2a815d6344004488d99e2");
    const diagnostic = source.slice(source.indexOf("export async function buildPostgresIdentity()"));
    expect(diagnostic).not.toMatch(/await rm|plugins:|distDir/);
    expect(diagnostic).toContain('args[0] === "--postgres-identity-only"');
    expect(diagnostic).toContain("args.length === 0");
    expect(outputDirectory).toMatch(/generated-artifacts\/postgres-identity$/);
  });
  it("allows only the diagnostic and the reviewed database source closure", () => {
    expect(diagnosticProjectInputs).toHaveLength(10);
    expect(diagnosticProjectInputs.filter((p: string) => p.startsWith("artifacts/")))
      .toEqual(["artifacts/api-server/src/diagnostics/postgresIdentity.ts",
        "artifacts/api-server/src/diagnostics/postgresIdentityConfiguration.mjs"]);
    assertDiagnosticGraph({
      inputs: Object.fromEntries(diagnosticProjectInputs.map((p: string) => [p, {}])), outputs: {},
    });
  });
  it.each(["src/index.ts", "src/app.ts", "src/routes/storage.ts", "src/lib/objectStorage.ts",
    "src/lib/creditRecovery.ts", "src/lib/aiMediaCleanup.ts", "src/workers/example.ts"])(
    "rejects forbidden graph module %s", file => {
      expect(() => assertDiagnosticGraph({ inputs: { [`artifacts/api-server/${file}`]: {} }, outputs: {} }))
        .toThrow("DIAGNOSTIC_PROJECT_IMPORT_REJECTED");
    });
  it("rejects external providers and unknown external imports", () => {
    expect(() => assertDiagnosticGraph({
      inputs: { "node_modules/@aws-sdk/client-s3/index.js": {} }, outputs: {},
    })).toThrow("DIAGNOSTIC_DEPENDENCY_REJECTED");
    expect(() => assertDiagnosticGraph({
      inputs: { "node_modules/pg-cloudflare/dist/index.js": {} }, outputs: {},
    })).toThrow("DIAGNOSTIC_PROVIDER_DRIVER_REJECTED");
    expect(() => assertDiagnosticGraph({ inputs: {}, outputs: {
      bundle: { imports: [{ external: true, path: "unreviewed" }] },
    } })).toThrow("DIAGNOSTIC_EXTERNAL_IMPORT_REJECTED");
  });
  it("has one application pool creation path and only fixed catalog queries", async () => {
    const source = await readFile(new URL("./postgresIdentity.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/new Pool|from .*routes|from .*logger|from .*storage|setInterval/);
    expect(source.match(/await import\("@workspace\/db"\)/g)).toHaveLength(1);
    const poolSource = await readFile(new URL("../../../../lib/db/src/index.ts", import.meta.url), "utf8");
    expect(poolSource.match(/new Pool\(/g)).toHaveLength(1);
    for (const sql of Object.values(evidenceQueries)) {
      expect(sql).toMatch(/^SELECT /);
      expect(sql.replace(/'[^']*'/g, "''")).not.toMatch(/\b(INSERT|UPDATE|DELETE|CALL|CREATE|ALTER|DROP)\b/);
      expect(sql).toContain("pg_catalog.");
    }
  });
});
