// Test-only extension of preflight.mjs. Never imports the application database.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");
const migrationDir = path.join(root, "lib/db/migrations");
const hash = value => crypto.createHash("sha256").update(value).digest("hex");
export const normalizeType = value => String(value ?? "").replace(/\s+/g, " ")
  .replace(/\s*,\s*/g, ",").trim().toLowerCase();
const stable = value => JSON.stringify(value, (_key, item) =>
  item && !Array.isArray(item) && typeof item === "object"
    ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b))) : item);

// Only prove equivalence for known literal/cast forms. Preserve literal case.
// Undefined means unresolved, never a speculative semantic match.
export function defaultsEquivalent(declared, installed, type) {
  if (declared === null || installed === null) return declared === installed;
  if (typeof declared !== "object" && String(declared) === installed) return true;
  const literal = installed.match(/^'((?:[^']|'')*)'::(text|numeric(?:\(\d+(?:,\d+)?\))?|jsonb?|character varying(?:\(\d+\))?)$/s);
  if (!literal) return undefined;
  const value = literal[1].replaceAll("''", "'");
  if (/^jsonb?$/.test(type)) {
    try { return stable(declared) === stable(JSON.parse(value)); } catch { return undefined; }
  }
  if (typeof declared === "string" || typeof declared === "number") return String(declared) === value;
  return undefined;
}
const healthTables = ["health_snapshots", "health_category_results", "motorcycles",
  "motorcycle_ownerships", "sync_owner_state", "maintenance_records", "motorcycle_history_events",
  "billing_entitlements", "billing_subscriptions", "motorcycle_configurations",
  "motorcycle_sources", "manufacturer_source_versions", "manufacturer_facts", "manufacturer_fact_conflicts"];

export async function qualifySchema({ admin, dir, database, adminUser, adminPassword,
  appUser, cleanEnv, Client, report, afterMigrations, reviewedMigrationCount = 64 }) {
  const journalText = fs.readFileSync(path.join(migrationDir, "meta/_journal.json"), "utf8");
  const journal = JSON.parse(journalText);
  const migrations = journal.entries.map(entry => {
    const text = fs.readFileSync(path.join(migrationDir, `${entry.tag}.sql`), "utf8");
    return { ...entry, hash: hash(text), text };
  });
  if (migrations.length !== reviewedMigrationCount || migrations.some((m, i) => m.idx !== i ||
    (i > 0 && m.when <= migrations[i - 1].when))) throw new Error("Reviewed migration chain changed");
  report("migration_plan", { runner: "lib/db/src/phase2.ts migrate", count: migrations.length,
    journalSha256: hash(journalText), order: migrations.map(({ idx, tag, when, hash }) => ({ idx, tag, when, hash })),
    destructiveOperations: "Reviewed; confined to this fresh disposable database",
    runtimeStartup: false });
  const url = new URL(`postgresql://localhost/${database}`);
  url.username = adminUser;
  url.password = adminPassword;
  url.searchParams.set("host", dir);
  url.searchParams.set("port", "5432");
  url.searchParams.set("sslmode", "disable");
  url.searchParams.set("options", "-c statement_timeout=10000 -c lock_timeout=2000");
  const localConnection = new Client({ connectionString: url.toString() }).connectionParameters;
  if (localConnection.host !== dir || localConnection.database !== database ||
    localConnection.user !== adminUser) throw new Error("Migration connection escaped the private socket");
  const execution = spawnSync(process.execPath,
    ["--experimental-strip-types", path.join(root, "lib/db/src/phase2.ts"), "migrate"], {
      cwd: root, detached: true, encoding: "utf8", timeout: 90_000, maxBuffer: 4_000_000,
      env: { ...cleanEnv, NODE_ENV: "test", PHASE2_ALLOW_DESTRUCTIVE: "1",
        PHASE2_TEST_DATABASE_URL: url.toString() },
    });
  report("migration_execution", { executable: process.execPath,
    args: ["--experimental-strip-types", path.join(root, "lib/db/src/phase2.ts"), "migrate"],
    cwd: root, databaseConfiguration: "private disposable socket only; credentials omitted",
    status: execution.status, signal: execution.signal, error: execution.error?.code });
  const safeOutput = `${execution.stdout ?? ""}\n${execution.stderr ?? ""}`
    .replaceAll(adminPassword, "[redacted]")
    .replace(/postgres(?:ql)?:\/\/[^\s"'`]+/g, "[redacted connection]");
  const ledgerExists = (await admin.query("select to_regclass('drizzle.__drizzle_migrations') is not null as present")).rows[0].present;
  const ledger = ledgerExists
    ? (await admin.query("select id,hash,created_at::text from drizzle.__drizzle_migrations order by id")).rows : [];
  const applied = ledger.map(row => ({ ...row,
    tag: migrations.find(m => m.hash === row.hash && String(m.when) === row.created_at)?.tag ?? "UNMATCHED" }));
  if (execution.status !== 0) {
    try { process.kill(-execution.pid, "SIGTERM"); } catch (error) { if (error.code !== "ESRCH") throw error; }
    const matches = migrations.filter(m => m.text.split("--> statement-breakpoint")
      .some(stmt => stmt.trim().length > 30 && safeOutput.includes(stmt.trim())));
    report("migration_failure", { classification: "Migration execution failure", status: execution.status,
      signal: execution.signal, processError: execution.error?.code, applied,
      candidateMigrations: matches.map(m => m.tag),
      originalResponse: safeOutput.slice(-22000),
      remainingPublicTables: (await admin.query(
        "select tablename from pg_tables where schemaname='public' order by tablename")).rows,
      stoppedWithoutRepairOrRetry: true });
    throw new Error("Authoritative migration execution failed; no repair or bypass attempted");
  }
  if (applied.length !== migrations.length || applied.some(row => row.tag === "UNMATCHED")) {
    throw new Error("Installed migration ledger does not match reviewed chain");
  }
  report("migration_applied", { status: execution.status, applied });
  if (afterMigrations) return await afterMigrations();

  const schemas = (await admin.query(`select nspname, pg_get_userbyid(nspowner) as owner,
    nspacl::text as acl from pg_namespace where nspname !~ '^pg_' and nspname<>'information_schema'
    order by nspname`)).rows;
  const tables = (await admin.query(`select c.relname as name, n.nspname as schema,
    c.relkind::text as kind, pg_get_userbyid(c.relowner) as owner, c.relacl::text as acl
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname in ('public','drizzle') and c.relkind in ('r','p','v','m','S')
    order by n.nspname,c.relname`)).rows;
  const columns = (await admin.query(`select c.relname as table_name,a.attname as name,
    format_type(a.atttypid,a.atttypmod) as type,a.attnotnull as not_null,
    pg_get_expr(d.adbin,d.adrelid) as default_value,a.attidentity::text as identity,
    a.attgenerated::text as generated,a.attacl::text as acl
    from pg_attribute a join pg_class c on c.oid=a.attrelid
    join pg_namespace n on n.oid=c.relnamespace
    left join pg_attrdef d on d.adrelid=c.oid and d.adnum=a.attnum
    where n.nspname='public' and c.relkind in ('r','p') and a.attnum>0 and not a.attisdropped
    order by c.relname,a.attnum`)).rows;
  const constraints = (await admin.query(`select c.conname as name,cl.relname as table_name,
    c.contype::text as type,pg_get_constraintdef(c.oid,true) as definition,
    c.confdeltype::text as delete_action,c.confupdtype::text as update_action,
    c.condeferrable,c.condeferred,c.convalidated,
    referenced.relname as referenced_table
    from pg_constraint c join pg_class cl on cl.oid=c.conrelid
    join pg_namespace n on n.oid=cl.relnamespace
    left join pg_class referenced on referenced.oid=c.confrelid
    where n.nspname='public' order by cl.relname,c.conname`)).rows;
  const indexes = (await admin.query(`select t.relname as table_name,i.relname as name,
    x.indisunique,x.indisprimary,x.indisvalid,pg_get_indexdef(i.oid) as definition
    from pg_index x join pg_class i on i.oid=x.indexrelid
    join pg_class t on t.oid=x.indrelid join pg_namespace n on n.oid=t.relnamespace
    where n.nspname='public' order by t.relname,i.relname`)).rows;
  const triggers = (await admin.query(`select c.relname as table_name,t.tgname as name,
    t.tgenabled::text as enabled,t.tgisinternal as internal,pg_get_triggerdef(t.oid,true) as definition
    from pg_trigger t join pg_class c on c.oid=t.tgrelid
    join pg_namespace n on n.oid=c.relnamespace where n.nspname='public'
    order by c.relname,t.tgname`)).rows;
  const functions = (await admin.query(`select p.proname as name,
    pg_get_function_identity_arguments(p.oid) as arguments,pg_get_userbyid(p.proowner) as owner,
    p.prosecdef as security_definer,p.proconfig as settings,p.proacl::text as acl,
    l.lanname as language,has_function_privilege($1,p.oid,'EXECUTE') as fixture_role_execute,
    p.prosrc as body from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    join pg_language l on l.oid=p.prolang where n.nspname='public' order by p.proname,p.oid`,
  [appUser])).rows;
  const roles = (await admin.query(`select rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,
    rolcanlogin,rolreplication,rolbypassrls from pg_roles order by rolname`)).rows;
  const memberships = (await admin.query(`select parent.rolname as parent,member.rolname as member,
    m.admin_option,m.inherit_option,m.set_option from pg_auth_members m
    join pg_roles parent on parent.oid=m.roleid join pg_roles member on member.oid=m.member
    order by parent.rolname,member.rolname`)).rows;
  const tablePrivileges = (await admin.query(`select r.rolname,c.relname as table_name,
    has_table_privilege(r.oid,c.oid,'SELECT') as select,
    has_table_privilege(r.oid,c.oid,'INSERT') as insert,
    has_table_privilege(r.oid,c.oid,'UPDATE') as update,
    has_table_privilege(r.oid,c.oid,'DELETE') as delete,
    has_table_privilege(r.oid,c.oid,'TRUNCATE') as truncate,
    has_schema_privilege(r.oid,c.relnamespace,'USAGE') as schema_usage
    from pg_roles r cross join pg_class c join pg_namespace n on n.oid=c.relnamespace
    where r.rolname=any($1::text[]) and n.nspname='public' and c.relkind in ('r','p')
    order by r.rolname,c.relname`, [[adminUser, appUser]])).rows;
  const columnPrivileges = (await admin.query(`select c.relname as table_name,a.attname,
    has_column_privilege($1,c.oid,a.attnum,'SELECT') as select,
    has_column_privilege($1,c.oid,a.attnum,'INSERT') as insert,
    has_column_privilege($1,c.oid,a.attnum,'UPDATE') as update
    from pg_attribute a join pg_class c on c.oid=a.attrelid
    join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind in ('r','p') and a.attnum>0 and not a.attisdropped`,
  [appUser])).rows;
  const extensions = (await admin.query(`select extname,extversion,pg_get_userbyid(extowner) as owner
    from pg_extension order by extname`)).rows;
  const databaseOwner = (await admin.query(`select datname,pg_get_userbyid(datdba) as owner,
    datacl::text as acl from pg_database where datname=current_database()`)).rows[0];
  report("schema_inventory", { databaseOwner, schemas, tables, columns, constraints, indexes,
    triggers, extensions, roles, memberships,
    functions: functions.map(({ body, ...f }) => ({ ...f, bodySha256: hash(body),
      relevantGuards: body.match(/current_setting\([^)]*\)|RAISE EXCEPTION[^;]*/gi) ?? [] })),
    tablePrivileges,
    columnPrivilegeSummary: { checked: columnPrivileges.length,
      fixtureRoleGrants: columnPrivileges.filter(c => c.select || c.insert || c.update) },
    healthTables: healthTables.map(name => ({ name, present: tables.some(t => t.name === name) })) });

  // Compile only pure schema declarations, never lib/db/src/index.ts or application startup.
  const require = createRequire(import.meta.url);
  const { build } = require("esbuild");
  const compiled = await build({
    stdin: { contents: `import * as declarations from "./src/schema/index.ts";
      import {isTable} from "drizzle-orm";
      import {getTableConfig,PgDialect} from "drizzle-orm/pg-core";
      const dialect=new PgDialect();
      export default Object.values(declarations).filter(isTable).map(table=>{
        const c=getTableConfig(table);
        return {name:c.name,columns:c.columns.map(col=>({
          name:col.name,type:col.getSQLType(),notNull:col.notNull,
          default:col.default === undefined ? null :
            (col.default?.queryChunks ? dialect.sqlToQuery(col.default).sql : col.default)
        }))};
      });`, resolveDir: path.join(root, "lib/db") },
    platform: "node", format: "esm", bundle: true, write: false, logLevel: "silent",
  });
  const compiledFile = path.join(dir, "schema-declarations.mjs");
  fs.writeFileSync(compiledFile, compiled.outputFiles[0].contents, { mode: 0o600 });
  const expected = (await import(pathToFileURL(compiledFile).href)).default;
  const differences = [];
  const unresolvedDefaults = [];
  for (const table of expected) {
    if (!tables.some(t => t.schema === "public" && t.name === table.name)) {
      differences.push({ kind: "missing_table", table: table.name }); continue;
    }
    for (const column of table.columns) {
      const installed = columns.find(c => c.table_name === table.name && c.name === column.name);
      if (!installed) differences.push({ kind: "missing_column", table: table.name, column: column.name });
      else {
        if (normalizeType(installed.type) !== normalizeType(column.type)) differences.push({
          kind: "type", table: table.name, column: column.name, declared: column.type, installed: installed.type });
        if (installed.not_null !== column.notNull) differences.push({
          kind: "nullability", table: table.name, column: column.name,
          declared: column.notNull, installed: installed.not_null });
        if ((column.default === null) !== (installed.default_value === null)) differences.push({
          kind: "default_presence", table: table.name, column: column.name,
          declared: column.default, installed: installed.default_value });
        else if (column.default !== null) {
          const equivalent = defaultsEquivalent(column.default, installed.default_value, column.type);
          const detail = { table: table.name, column: column.name,
            declared: column.default, installed: installed.default_value };
          if (equivalent === undefined) unresolvedDefaults.push(detail);
          else if (!equivalent) differences.push({ kind: "default_value", ...detail });
        }
      }
    }
    for (const installed of columns.filter(c => c.table_name === table.name)) {
      if (!table.columns.some(c => c.name === installed.name)) differences.push({
        kind: "extra_installed_column", table: table.name, column: installed.name });
    }
  }
  const declarationNames = new Set(expected.map(t => t.name));
  report("schema_comparison", { declaredTables: expected.length,
    comparedColumns: expected.reduce((sum,t) => sum+t.columns.length,0),
    confirmedDiscrepancies: differences, unresolvedDefaultRepresentations: unresolvedDefaults,
    extraInstalledTables: tables.filter(t => t.schema === "public" && t.kind === "r" && !declarationNames.has(t.name)),
    constraintsIndexesTriggers: "Installed definitions inventoried; not all are expressed by Drizzle declarations",
    noRepairPerformed: true });
  return { schemaInstalled: true };
}
