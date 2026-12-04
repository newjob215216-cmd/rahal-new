// Isolated runner: not imported by production or normal test discovery.
import pg from "pg";
import { build } from "esbuild";
import { drizzle } from "drizzle-orm/node-postgres";
import { randomUUID, createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createRequire } from "node:module";
import assert from "node:assert/strict";

const root = path.resolve("../.."), out = path.join(root, "docs/health-runtime-closure-evidence");
await mkdir(out, { recursive: true });
const files = execFileSync("git", ["ls-files", "artifacts", "lib"], { cwd: root, encoding: "utf8" }).trim().split("\n");
async function hashes() { return Object.fromEntries(await Promise.all(files.map(async f => [f, createHash("sha256").update(await readFile(path.join(root, f))).digest("hex")]))); }
const before = await hashes();
const evidence = { scenario: "RC-INDEX-01", operations: [], barriers: [], stages: [], observations: [], errors: [] };
const base = new URL(process.env.DATABASE_URL);
assert(["localhost", "127.0.0.1", "helium"].includes(base.hostname), "Unrecognized test server");
base.pathname = "/postgres";
const admin = new pg.Client({ connectionString: base.toString(), application_name: "closure-admin" });
await admin.connect();
let created = false;
const name = `phase1_test_closure_${process.pid}_${randomUUID().replaceAll("-", "")}`;
const clients = [];
const schemas = {};
let pending, modules;
async function q(c, text, values = []) {
  const op = { session: c.role, text, values, start: new Date().toISOString() };
  evidence.operations.push(op);
  try { const r = await c.query(text, values); op.end = new Date().toISOString(); op.command = r.command; op.rows = r.rowCount; return r; }
  catch (e) { op.end = new Date().toISOString(); op.sqlstate = e.code; op.message = e.message; throw e; }
}
async function connect(role) {
  const u = new URL(base); u.pathname = `/${name}`;
  const c = new pg.Client({ connectionString: u.toString(), application_name: `closure-${role}` });
  c.role = role; await c.connect(); clients.push(c);
  c.pid = (await q(c, "select pg_backend_pid() pid")).rows[0].pid;
  return c;
}
const catalog = ["manufacturer_fact_conflicts", "manufacturer_facts", "manufacturer_source_versions", "motorcycle_configurations", "motorcycle_sources"];
const modes = {
  billing_entitlements: ["ACCESS SHARE", "ROW SHARE"],
  billing_subscriptions: ["ACCESS SHARE", "ROW SHARE"],
  health_category_results: ["ACCESS SHARE", "ROW EXCLUSIVE"],
  health_snapshots: ["ACCESS SHARE", "ROW SHARE", "ROW EXCLUSIVE"],
  maintenance_records: ["ACCESS SHARE", "ROW SHARE"],
  motorcycle_history_events: ["ACCESS SHARE", "ROW SHARE"],
  motorcycle_ownerships: ["ACCESS SHARE", "ROW SHARE"],
  motorcycles: ["ACCESS SHARE", "ROW SHARE", "ROW EXCLUSIVE"],
  rahal_users: ["ACCESS SHARE", "ROW SHARE"],
  sync_owner_state: ["ACCESS SHARE", "ROW SHARE"],
};
async function protect(c, owner, bike) {
  await q(c, "BEGIN ISOLATION LEVEL READ COMMITTED");
  for (const t of catalog) await q(c, `LOCK TABLE public.${t} IN SHARE MODE NOWAIT`);
  evidence.stages.push("catalog protection complete");
  for (const [t, ms] of Object.entries(modes)) for (const m of ms) await q(c, `LOCK TABLE public.${t} IN ${m} MODE NOWAIT`);
  evidence.stages.push("relation protection complete");
  assert.equal((await q(c, "select owner_id from public.sync_owner_state where owner_id=$1 for update nowait", [owner])).rowCount, 1);
  assert.equal((await q(c, "select id from public.rahal_users where id=$1 for update nowait", [owner])).rowCount, 1);
  for (const [t, col, value] of [
    ["motorcycles", "owner_id", owner], ["billing_entitlements", "user_id", owner], ["billing_subscriptions", "user_id", owner],
    ["motorcycle_ownerships", "motorcycle_id", bike], ["maintenance_records", "motorcycle_id", bike], ["motorcycle_history_events", "motorcycle_id", bike],
  ]) await q(c, `select id from public.${t} where ${col}=$1 order by id for update nowait`, [value]);
  evidence.stages.push("all scoped protection complete");
}
async function observe(o, pids) {
  const activity = (await q(o, `select pid,state,backend_xid,backend_xmin,wait_event_type,wait_event,query_start,query,
    pg_blocking_pids(pid) blockers from pg_stat_activity where pid=any($1::int[]) order by pid`, [pids])).rows;
  const locks = (await q(o, `select l.pid,l.locktype,l.mode,l.granted,l.relation,c.relname,l.transactionid,l.virtualxid,l.waitstart
    from pg_locks l left join pg_class c on c.oid=l.relation where l.pid=any($1::int[])
    order by l.pid,l.locktype,l.relation,l.mode`, [pids])).rows;
  const v = { at: new Date().toISOString(), activity, locks }; evidence.observations.push(v); return v;
}
try {
  const templates = (await admin.query("select datname from pg_database where datname ~ '^phase1_test_[0-9]+_[a-f0-9]+$' order by datname")).rows;
  assert(templates.length, "No pre-migrated disposable template; migrations prohibited");
  const template = templates[0].datname;
  await admin.query(`CREATE DATABASE "${name}" TEMPLATE "${template}"`);
  created = true; evidence.database = name; evidence.template = template; evidence.migrationsApplied = false;
  const u = new URL(base); u.pathname = `/${name}`;
  process.env.DATABASE_URL = u.toString(); process.env.NODE_ENV = "test";
  const setup = await connect("setup"), writer = await connect("writer"), health = await connect("health"), observer = await connect("observer");
  evidence.pids = Object.fromEntries(clients.map(c => [c.role, c.pid]));
  evidence.runtime = (await q(setup, "select version(), current_database(), current_setting('transaction_isolation') isolation, current_setting('search_path') search_path, current_setting('synchronous_commit') synchronous_commit, current_setting('synchronous_standby_names') synchronous_standby_names")).rows;
  const rels = [...catalog, ...Object.keys(modes)];
  schemas.constraints = (await q(setup, "select conrelid::regclass::text relation, conname,contype,condeferrable,condeferred,convalidated,pg_get_constraintdef(oid) definition from pg_constraint where conrelid=any($1::regclass[]) order by conrelid,conname", [rels])).rows;
  schemas.triggers = (await q(setup, "select tgrelid::regclass::text relation,tgname,tgenabled,tgisinternal,tgdeferrable,tginitdeferred,pg_get_triggerdef(oid) definition from pg_trigger where tgrelid=any($1::regclass[]) order by tgrelid,tgname", [rels])).rows;
  schemas.indexes = (await q(setup, "select schemaname,tablename,indexname,indexdef from pg_indexes where tablename=any($1::text[]) order by tablename,indexname", [rels])).rows;
  const cfg = (await q(setup, "select * from motorcycle_configurations order by id limit 1")).rows[0]; assert(cfg, "Missing existing catalog fixture");
  const owner = randomUUID(), bike = randomUUID(), epoch = randomUUID();
  await q(setup, "insert into rahal_users(id,email) values($1,$2)", [owner, `${owner}@example.invalid`]);
  await q(setup, "insert into sync_owner_state(owner_id) values($1)", [owner]);
  await q(setup, `insert into motorcycles(id,owner_id,manufacturer,model,model_year,configuration_id,rahal_motorcycle_id)
    values($1,$2,$3,$4,$5,$6,$7)`, [bike,owner,cfg.manufacturer,cfg.model,cfg.model_year,cfg.id,`RAHAL-MC-${randomUUID().replaceAll("-","").toUpperCase()}`]);
  await q(setup, "insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status,started_at) values($1,$2,$3,'CURRENT',now())", [epoch,bike,owner]);
  const routePath = path.resolve("src/routes/healthIntelligence.ts");
  await build({
    stdin: { contents: (await readFile(routePath,"utf8")) + '\nexport { loadCalculation as qualificationLoad, persisted as qualificationPersisted };\nexport { resolveAccessibleMotorcycle as qualificationAccess } from "../lib/garageAccess";\nexport * as qualificationTables from "@workspace/db";',
      resolveDir: path.dirname(routePath), sourcefile: routePath, loader: "ts" },
    bundle: true, platform: "node", format: "esm", packages: "external", outfile: path.resolve(".qualification/captured.mjs"),
    banner: { js: 'import { createRequire as qualificationRequire } from "node:module"; const require = qualificationRequire(import.meta.url);' },
    plugins: [{ name: "workspace", setup(b) {
      b.onResolve({ filter: /^@workspace\// }, args => ({ path: fileURLToPath(import.meta.resolve(args.path)) }));
      b.onResolve({ filter: /^drizzle-zod$/ }, () => ({ path: createRequire(path.join(root, "lib/db/package.json")).resolve("drizzle-zod") }));
    } }],
  });
  modules = await import("./captured.mjs");
  // Completed REINDEX is a deterministic barrier: its relation locks remain until rollback.
  await q(writer, "BEGIN");
  await q(writer, "REINDEX INDEX public.motorcycle_configurations_pkey");
  evidence.barriers.push({ id: "B1", at: new Date().toISOString(), fact: "REINDEX completed; writer transaction deliberately remains open" });
  await protect(health, owner, bike);
  evidence.barriers.push({ id: "B2", at: new Date().toISOString(), fact: "all exact candidate protections acquired while writer still holds REINDEX locks" });
  const originalQuery = health.query.bind(health);
  health.query = function(...args) {
    const first = args[0], op = { session: "health-production-query", text: typeof first === "string" ? first : first.text,
      values: typeof first === "string" ? args[1] : first.values ?? args[1], start: new Date().toISOString() };
    evidence.operations.push(op); return originalQuery(...args).then(r => { op.end = new Date().toISOString(); return r; }, e => {
      op.end = new Date().toISOString(); op.sqlstate = e.code; throw e;
    });
  };
  const tx = drizzle(health, { schema: modules.qualificationTables });
  assert(await modules.qualificationAccess(tx, modules.qualificationTables, owner, bike));
  evidence.stages.push("production access reconciliation completed");
  evidence.barriers.push({ id: "B3", at: new Date().toISOString(), fact: "reconciliation complete; launch real protected loader while writer remains paused" });
  let settled = false;
  pending = modules.qualificationLoad(tx, bike, owner, new Date(), { query: {} })
    .then(value => { settled = true; return { value }; }, e => { settled = true; return { error: { code: e.code ?? e.cause?.code, message: e.message } }; });
  const deadline = Date.now() + 10000;
  let blocked;
  while (!settled && Date.now() < deadline) {
    const sample = await observe(observer, [writer.pid, health.pid]);
    const h = sample.activity.find(a => a.pid === health.pid);
    if (h?.blockers.includes(writer.pid)) { blocked = sample; break; }
    await new Promise(resolve => setImmediate(resolve));
  }
  assert(blocked, "Expected index lock schedule not observed; cannot claim a counterexample");
  evidence.counterexample = { blockingPid: writer.pid, waitingPid: health.pid,
    lock: blocked.locks.filter(l => l.pid === health.pid && !l.granted),
    graph: `Health(${health.pid}) -> REINDEX writer(${writer.pid})`,
    classification: "native index-relation wait during protected production load; no UUID collision or forced semantic conflict" };
  evidence.barriers.push({ id: "B4", at: new Date().toISOString(), fact: "observer proves wait while writer remains paused; stop at first counterexample" });
  await q(observer, "select pg_cancel_backend($1)", [health.pid]);
  evidence.loadOutcome = await pending;
  evidence.afterCancel = await observe(observer, [writer.pid, health.pid]);
  await q(health, "ROLLBACK");
  await q(writer, "ROLLBACK");
  evidence.afterRollback = await observe(observer, [writer.pid, health.pid]);
  evidence.rollbackProof = (await q(observer, `select garage_access_type,
    (select count(*) from health_snapshots where motorcycle_id=$1) snapshots,
    (select count(*) from health_category_results k join health_snapshots s on s.id=k.snapshot_id where s.motorcycle_id=$1) categories
    from motorcycles where id=$1`, [bike])).rows;
  assert.equal(evidence.rollbackProof[0].garage_access_type, null);
  assert.equal(evidence.rollbackProof[0].snapshots, "0");
  evidence.notReached = ["calculation completion", "canonical revalidation", "persistence", "COMMIT"];
  evidence.status = "BLOCKED — RUNTIME CLOSURE NOT PROVEN";
} catch (e) {
  evidence.errors.push({ code: e.code, message: e.message });
  evidence.status = "BLOCKED — RUNTIME CLOSURE NOT PROVEN";
  process.exitCode = 1;
} finally {
  for (const c of clients) await c.end().catch(() => {});
  if (modules?.qualificationTables?.pool) await modules.qualificationTables.pool.end();
  if (created) { await admin.query(`DROP DATABASE "${name}"`); evidence.disposableDatabaseDropped = true; }
  await admin.end();
  const after = await hashes(); evidence.protectedHashesUnchanged = JSON.stringify(before) === JSON.stringify(after);
  assert(evidence.protectedHashesUnchanged);
  await writeFile(path.join(out, "source-hashes.json"), JSON.stringify({ before, after }, null, 2));
  await writeFile(path.join(out, "catalog.json"), JSON.stringify(schemas, null, 2));
  await writeFile(path.join(out, "run.json"), JSON.stringify(evidence, null, 2));
  console.log(JSON.stringify({ status: evidence.status, counterexample: evidence.counterexample, errors: evidence.errors, hashesUnchanged: evidence.protectedHashesUnchanged, databaseDropped: evidence.disposableDatabaseDropped }, null, 2));
}