// Explicit opt-in from the disposable preflight only. Never imports app boot.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../../..");
const require = createRequire(import.meta.url);

export async function qualifyH4Local({ admin, database, adminUser, adminPassword,
  appUser, appPassword, dir, cleanEnv, report, identity }) {
  if (!/^\/tmp\/rhp-[^/]+$/.test(dir) || database !== "phase2_test_qualification"
    || identity.data_directory !== path.join(dir, "data") || identity.listen_addresses !== "") {
    throw new Error("Not the private disposable preflight target");
  }
  // Laboratory approximation of existing broad-DML application capability, NOT
  // a proposed production role/grant model or one-shot integration.
  await admin.query(`grant usage on schema public to ${appUser}`);
  await admin.query(`grant select,insert,update,delete on all tables in schema public to ${appUser}`);
  await admin.query(`grant usage,select on all sequences in schema public to ${appUser}`);
  const inventory = {};
  for (const [key, query] of Object.entries({
    constraints: `select conname,conrelid::regclass::text as relation,contype::text,
      pg_get_constraintdef(oid,true) as definition from pg_constraint
      where connamespace='public'::regnamespace order by conrelid,conname`,
    indexes: `select tablename,indexname,indexdef from pg_indexes where schemaname='public' order by tablename,indexname`,
    triggers: `select tgrelid::regclass::text as relation,tgname,tgisinternal,
      pg_get_triggerdef(oid,true) as definition from pg_trigger
      where tgrelid in(select oid from pg_class where relnamespace='public'::regnamespace) order by tgrelid,tgname`,
    functions: `select p.oid::regprocedure::text as identity,pg_get_functiondef(p.oid) as definition
      from pg_proc p where pronamespace='public'::regnamespace and prokind='f' order by p.oid`,
    columns: `select table_name,column_name,data_type,udt_name,is_nullable,column_default
      from information_schema.columns where table_schema='public' order by table_name,ordinal_position`,
    settings: `select name,setting,unit,source from pg_settings
      where name in('transaction_isolation','default_transaction_isolation','lock_timeout',
        'statement_timeout','deadlock_timeout','TimeZone','DateStyle') order by name`,
    privileges: `select c.relname,has_table_privilege('qual_app',c.oid,'SELECT') as select,
      has_table_privilege('qual_app',c.oid,'INSERT') as insert,
      has_table_privilege('qual_app',c.oid,'UPDATE') as update,
      has_table_privilege('qual_app',c.oid,'DELETE') as delete
      from pg_class c where relnamespace='public'::regnamespace and relkind='r' order by relname`,
  })) inventory[key] = (await admin.query(query)).rows;
  report("h4_installed_schema", { identity, inventory,
    source: "actual 68-migration disposable installation; no production attestation" });
  const source = {};
  function capture(relative) {
    const file=path.join(root,relative);
    if(fs.statSync(file).isDirectory()){
      for(const name of fs.readdirSync(file).sort())capture(`${relative}/${name}`);
    } else source[relative]=crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  }
  for(const relative of ["artifacts/api-server/src","lib/db/src","lib/db/migrations",
    "pnpm-lock.yaml","artifacts/api-server/package.json"])capture(relative);
  report("h4_candidate_identity", {algorithm:"SHA256",files:source,
    qualification:"exact local bytes, not a Git revision or deployed artifact"});
  const configFile = path.join(dir, "h4-connection.json");
  fs.writeFileSync(configFile, JSON.stringify({
    host: dir, port: 5432, database, user: appUser, password: appPassword,
    adminUser, adminPassword, systemId: identity.system_id,
  }), { mode: 0o600, flag: "wx" });
  const args = [require.resolve("vitest/vitest.mjs"), "run", "--config",
    path.join(here, "h4-local.vitest.config.ts"), "--no-cache", "--reporter=verbose"];
  report("h4_runner", { executable: process.execPath, args, cwd: root,
    inheritedDatabaseConfiguration: false, qualification: "local only" });
  const child = spawn(process.execPath, args, { cwd: root, env: {
    ...cleanEnv, NODE_ENV: "test", RAHAL_H4_LOCAL_CONFIG: configFile,
  }, stdio: "inherit" });
  const exit = await new Promise((resolve, reject) => {
    child.once("error", reject); child.once("exit", (code, signal) => resolve({ code, signal }));
  });
  fs.unlinkSync(configFile);
  report("h4_runner_exit", exit);
  if (exit.code !== 0) throw new Error("H4 local runner failed; see retained case output");
  // Reuse the qualified V2 implementation without its historical output writer.
  // All new receipts go to this campaign's stdout, on this migrated cluster.
  const { qualifyLeaseGuard } = await import("./lease-guard-qualification.mjs");
  const guard = await qualifyLeaseGuard({admin,database,appUser,appPassword,dir,report});
  if(guard.verdict!=="PASS")throw new Error("H4 local one-shot regression failed");
  return { verdict: "PASS", scope: "bounded local cases, NOT full H4 protection", identity, guard };
}
