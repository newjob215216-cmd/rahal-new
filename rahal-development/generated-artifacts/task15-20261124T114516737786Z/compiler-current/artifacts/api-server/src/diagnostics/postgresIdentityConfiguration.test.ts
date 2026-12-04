import { readFile } from "node:fs/promises";
import { describe, expect, it, vi } from "vitest";
import { diagnosticConfiguration } from "./postgresIdentity";
import { validateIdentityConfiguration } from "./postgresIdentityConfiguration.mjs";
import { prepareIdentityRun, runIdentityRunner } from "../../scripts/runPostgresIdentity.mjs";

// If a validation path imports the real pool, fail instead of opening a connection.
vi.mock("@workspace/db", () => { throw new Error("POOL_IMPORT_FORBIDDEN"); });

// Entirely synthetic; no actual environment, credentials, driver or URL parser.
const args = ["--mode", "postgres-identity", "--ack", "read-only-no-workers",
  "--expect-database", "heliumdb"];
const baseUrl = "postgres://synthetic:synthetic@helium/heliumdb";
const approvedUrl = baseUrl + "?sslmode=disable";
type Environment = Record<string, string | undefined>;
const env: Environment = { NODE_ENV: "development", DATABASE_URL: approvedUrl };
const withUrl = (url: string): Environment => ({ ...env, DATABASE_URL: url });

describe("shared, pure Helium development configuration", () => {
  const accepted: [string, Environment][] = [
    ["exact approved profile with driver default port", env],
    ["approved profile with ambient port", { ...env, PGPORT: "5432" }],
    ["approved profile with explicit port", withUrl(approvedUrl.replace("@helium/", "@helium:5432/"))],
    ["consistent explicit and ambient port", {
      ...withUrl(approvedUrl.replace("@helium/", "@helium:5432/")), PGPORT: "5432",
    }],
    ["alternate supported protocol", withUrl(approvedUrl.replace("postgres:", "postgresql:"))],
    ["explicit default target", { ...env, RAHAL_DB_TARGET: "default" }],
    ["legacy parameter-free explicit port", withUrl(baseUrl.replace("@helium/", "@helium:5432/"))],
    ["legacy parameter-free implicit default", withUrl(baseUrl)],
    ["legacy parameter-free ambient port", { ...withUrl(baseUrl), PGPORT: "5432" }],
  ];
  it.each(accepted)("accepts %s with validator parity and an unchanged URL", (_, input) => {
    const before = { ...input };
    const validated = validateIdentityConfiguration(args, input);
    const prepared = prepareIdentityRun(args, input);
    expect(diagnosticConfiguration(args, input)).toEqual({ expectedDatabase: "heliumdb" });
    expect(validated.expectedDatabase).toBe("heliumdb");
    expect(prepared.options.env).toEqual(validated.childEnvironment);
    expect(prepared.options.env.DATABASE_URL).toBe(input.DATABASE_URL);
    expect(input).toEqual(before);
    // The minimal child environment must make the exact same decision on revalidation.
    expect(diagnosticConfiguration(args, prepared.options.env)).toEqual({ expectedDatabase: "heliumdb" });
    expect(validateIdentityConfiguration(args, prepared.options.env)).toEqual(validated);
  });

  const rejected: [string, Environment][] = [
    ["production", { ...env, NODE_ENV: "production" }],
    ["test environment", { ...env, NODE_ENV: "test" }],
    ["missing mode environment", { ...env, NODE_ENV: undefined }],
    ["missing URL", { NODE_ENV: "development" }],
    ["empty URL", withUrl("")],
    ["malformed URL", withUrl("synthetic-secret-invalid-url")],
    ["wrong host", withUrl(approvedUrl.replace("@helium/", "@remote/"))],
    ["wrong URL port", withUrl(approvedUrl.replace("@helium/", "@helium:5433/"))],
    ["wrong database", withUrl(approvedUrl.replace("/heliumdb", "/other"))],
    ["qualification target", { ...env, RAHAL_DB_TARGET: "qualification" }],
    ["other target", { ...env, RAHAL_DB_TARGET: "other" }],
    ["empty target", { ...env, RAHAL_DB_TARGET: "" }],
    ["unsupported protocol", withUrl(approvedUrl.replace("postgres:", "socket:"))],
    ["missing username", withUrl(approvedUrl.replace("synthetic:synthetic@", ":synthetic@"))],
    ["missing password", withUrl(approvedUrl.replace("synthetic:synthetic@", "synthetic@"))],
    ["malformed encoded credential", withUrl(approvedUrl.replace("synthetic:", "%ff:"))],
    ["encoded control in credential", withUrl(approvedUrl.replace("synthetic:", "%00:"))],
    ["raw control in URL", withUrl(approvedUrl + "\n")],
    ["fragment", withUrl(approvedUrl + "#synthetic")],
    ["empty fragment", withUrl(approvedUrl + "#")],
    ["empty query", withUrl(baseUrl + "?")],
    ["empty SSL mode", withUrl(baseUrl + "?sslmode=")],
    ["different SSL mode", withUrl(baseUrl + "?sslmode=require")],
    ["verification-bypassing SSL mode", withUrl(baseUrl + "?sslmode=no-verify")],
    ["unreviewed verified SSL mode", withUrl(baseUrl + "?sslmode=verify-full")],
    ["duplicate SSL mode", withUrl(approvedUrl + "&sslmode=disable")],
    ["encoded duplicate SSL mode", withUrl(approvedUrl + "&ssl%6dode=disable")],
    ["invalid ambient port", { ...env, PGPORT: "invalid" }],
    ["partially numeric ambient port", { ...env, PGPORT: "5432suffix" }],
    ["empty ambient port", { ...env, PGPORT: "" }],
    ["whitespace ambient port", { ...env, PGPORT: " 5432" }],
    ["zero ambient port", { ...env, PGPORT: "0" }],
    ["out-of-range ambient port", { ...env, PGPORT: "65536" }],
    ["wrong effective ambient port", { ...env, PGPORT: "5433" }],
    ["conflicting explicit and ambient ports", {
      ...withUrl(approvedUrl.replace("@helium/", "@helium:5432/")), PGPORT: "5433",
    }],
    ["malformed ambient port despite explicit port", {
      ...withUrl(approvedUrl.replace("@helium/", "@helium:5432/")), PGPORT: "5432suffix",
    }],
  ];
  it.each(rejected)("rejects %s before any child launch or pool import", async (_, input) => {
    expect(() => validateIdentityConfiguration(args, input)).toThrow(/^CONFIGURATION_REJECTED$/);
    expect(() => prepareIdentityRun(args, input)).toThrow(/^CONFIGURATION_REJECTED$/);
    expect(() => diagnosticConfiguration(args, input)).toThrow(/^Diagnostic failed$/);
    const spawn = vi.fn(() => { throw new Error("CHILD_LAUNCH_FORBIDDEN"); });
    const verify = vi.fn();
    const emit = vi.fn();
    expect(await runIdentityRunner(args, input, { spawn, verify, emit })).toBe(78);
    expect(spawn).not.toHaveBeenCalled();
    expect(verify).not.toHaveBeenCalled();
    expect(emit).toHaveBeenCalledWith({
      mode: "postgres-identity", status: "FAIL",
      failure: { code: "RUNNER_CONFIGURATION_REJECTED", phase: "RUNNER" },
    });
    expect(JSON.stringify(emit.mock.calls)).not.toMatch(/synthetic|postgres:|sslmode|PGPORT/);
  });

  it.each([
    "unknown", "host", "port", "database", "dbname", "user", "username", "password",
    "ssl", "sslcert", "sslkey", "sslrootcert", "sslnegotiation", "uselibpqcompat",
    "service", "servicefile", "passfile", "options", "role", "search_path",
    "application_name", "replication", "client_encoding", "native",
  ])("rejects unapproved parameter %s without parsing files or importing a driver", name => {
    for (const url of [baseUrl + `?${name}=synthetic`, approvedUrl + `&${name}=synthetic`]) {
      expect(() => prepareIdentityRun(args, withUrl(url))).toThrow(/^CONFIGURATION_REJECTED$/);
      expect(() => diagnosticConfiguration(args, withUrl(url))).toThrow(/^Diagnostic failed$/);
    }
  });

  it.each([
    "PGSSLMODE", "PGSSLNEGOTIATION", "PGSSLROOTCERT", "PGSSLCERT", "PGSSLKEY",
    "PGAPPNAME", "PGOPTIONS", "PGCONNECT_TIMEOUT", "PGBINARY", "PGREPLICATION",
    "PGCLIENT_ENCODING", "PGSTATEMENT_TIMEOUT", "PGLOCK_TIMEOUT",
    "PGIDLE_IN_TRANSACTION_SESSION_TIMEOUT", "PGQUERY_TIMEOUT", "PGCHANNELBINDING",
    "PGSERVICE", "PGSERVICEFILE", "PGPASSFILE", "PGHOSTADDR", "PGUNREVIEWED",
    "NODE_PG_FORCE_NATIVE", "NODE_EXTRA_CA_CERTS", "NODE_TLS_REJECT_UNAUTHORIZED",
  ])("rejects unsupported ambient setting %s even when empty", name => {
    const input = { ...env, [name]: "" };
    expect(() => prepareIdentityRun(args, input)).toThrow(/^CONFIGURATION_REJECTED$/);
    expect(() => diagnosticConfiguration(args, input)).toThrow(/^Diagnostic failed$/);
  });

  it("rejects a caller-selected different expected database even when it matches the URL", () => {
    const otherArgs = [...args.slice(0, -1), "other"];
    const otherEnv = withUrl(approvedUrl.replace("/heliumdb", "/other"));
    expect(() => prepareIdentityRun(otherArgs, otherEnv)).toThrow();
    expect(() => diagnosticConfiguration(otherArgs, otherEnv)).toThrow();
  });
  it("copies only the participating validated ambient port", () => {
    expect(prepareIdentityRun(args, { ...env, PGPORT: "5432" }).options.env.PGPORT).toBe("5432");
    const explicit = { ...withUrl(approvedUrl.replace("@helium/", "@helium:5432/")), PGPORT: "5432" };
    expect(prepareIdentityRun(args, explicit).options.env).not.toHaveProperty("PGPORT");
  });
  it("excludes execution flags, provider secrets and shadowed identity settings", () => {
    const input = {
      ...env, PGPORT: "5432", RAHAL_DB_TARGET: "default",
      PGHOST: "synthetic-other-host", PGDATABASE: "synthetic-other-db",
      PGUSER: "synthetic-other-user", PGPASSWORD: "synthetic-other-password",
      NODE_OPTIONS: "--require=synthetic", LD_PRELOAD: "synthetic",
      CLERK_SECRET_KEY: "synthetic", AWS_SECRET_ACCESS_KEY: "synthetic",
      RAHAL_QUALIFICATION_DATABASE_URL: "synthetic", SESSION_SECRET: "synthetic",
    };
    const prepared = prepareIdentityRun(args, input);
    expect(prepared.options.env).toEqual({ ...env, PGPORT: "5432", RAHAL_DB_TARGET: "default" });
    expect(prepared.options.shell).toBe(false);
    expect(prepared.args).not.toContain(approvedUrl);
  });
  it("does not disclose parser errors or retain their cause", () => {
    const input = withUrl("postgres://synthetic-secret:%ff@helium/heliumdb");
    for (const validate of [prepareIdentityRun, diagnosticConfiguration, validateIdentityConfiguration]) {
      try {
        validate(args, input);
        throw new Error("Expected rejection");
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
        expect(String(error)).not.toMatch(/synthetic-secret|postgres:|%ff/);
        expect((error as Error).cause).toBeUndefined();
      }
    }
  });
  it("keeps shared validation dependency-free and both entry points wired before side effects", async () => {
    const shared = await readFile(new URL("./postgresIdentityConfiguration.mjs", import.meta.url), "utf8");
    expect(shared).not.toMatch(/^\s*import\s|require\s*\(|process\.|setTimeout|setInterval/m);
    const diagnostic = await readFile(new URL("./postgresIdentity.ts", import.meta.url), "utf8");
    const runner = await readFile(new URL("../../scripts/runPostgresIdentity.mjs", import.meta.url), "utf8");
    for (const source of [diagnostic, runner]) {
      expect(source).toContain('postgresIdentityConfiguration.mjs"');
      expect(source).not.toContain("new URL(");
    }
    expect(diagnostic.indexOf("config = diagnosticConfiguration("))
      .toBeLessThan(diagnostic.indexOf('loadPool: async () => (await import("@workspace/db"))'));
    expect(runner.indexOf("const prepared = prepareIdentityRun("))
      .toBeLessThan(runner.indexOf("const child = spawn("));
  });
});
