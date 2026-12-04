// Disposable contract model only. No production caller imports this file.
import pg from "pg";
import assert from "node:assert/strict";
import { randomUUID, randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
const root = path.resolve("../.."), directory = path.join(root, "docs/maintenance-fence-evidence");
await mkdir(directory, { recursive: true });
const files = execFileSync("git", ["ls-files", "artifacts", "lib", "scripts", ".replit"], { cwd: root, encoding: "utf8" }).trim().split("\n");
async function hashes() { return Object.fromEntries(await Promise.all(files.map(async f => [f, createHash("sha256").update(await readFile(path.join(root,f))).digest("hex")]))); }
const before = await hashes(), evidence = { scenarios: [], sql: [], observations: [] };
const controlCredential = randomBytes(32), serviceCredential = randomBytes(32);
const auth = (got, expected) => Buffer.isBuffer(got) && got.length === expected.length && timingSafeEqual(got, expected);
const fail = (code, reason) => ({ ok: false, code, reason, result: null, automaticRetry: false, fallbackReuse: false });
class Fence {
  #state = "OPEN"; #generation = 0; #leases = new Map(); #validated = false; #failed = false;
  get state() { return this.#state; }
  get pids() { return [...this.#leases.values()]; }
  admit(credential, pid) {
    if (!auth(credential, serviceCredential)) return fail("ADMISSION_UNAVAILABLE", "UNAUTHORIZED_SERVICE");
    if (this.#state !== "OPEN") return fail("LOCK_UNAVAILABLE", "MAINTENANCE_FENCE_ACTIVE");
    const token = randomUUID(); this.#leases.set(token, pid);
    return { ok: true, token, generation: this.#generation };
  }
  close(credential) {
    if (!auth(credential, controlCredential)) return fail("ADMISSION_UNAVAILABLE", "UNAUTHORIZED_CONTROL_PLANE");
    assert.equal(this.#state, "OPEN"); this.#state = "DRAINING"; this.#generation++;
    this.#validated = false; this.#failed = false; return { ok: true };
  }
  release(token, transactionEnded) {
    if (!transactionEnded) return fail("ADMISSION_UNAVAILABLE", "TRANSACTION_OUTCOME_UNCONFIRMED");
    assert(this.#leases.delete(token)); return { ok: true };
  }
  enter(credential, observedDrained) {
    if (!auth(credential, controlCredential)) return fail("ADMISSION_UNAVAILABLE", "UNAUTHORIZED_CONTROL_PLANE");
    if (this.#state !== "DRAINING" || this.#leases.size || !observedDrained) return fail("ADMISSION_UNAVAILABLE", "DRAIN_NOT_PROVEN");
    this.#state = "MAINTENANCE"; return { ok: true };
  }
  complete(credential, success) {
    assert(auth(credential, controlCredential)); assert.equal(this.#state, "MAINTENANCE");
    this.#failed = !success; this.#validated = false;
  }
  validate(credential, valid) {
    assert(auth(credential, controlCredential)); assert.equal(this.#state, "MAINTENANCE");
    this.#validated = valid && !this.#failed;
  }
  open(credential) {
    if (!auth(credential, controlCredential)) return fail("ADMISSION_UNAVAILABLE", "UNAUTHORIZED_CONTROL_PLANE");
    if (this.#state !== "MAINTENANCE" || !this.#validated || this.#failed) return fail("ADMISSION_UNAVAILABLE", "MAINTENANCE_NOT_VALIDATED");
    this.#state = "OPEN"; this.#generation++; return { ok: true };
  }
}
const fence = new Fence(), clients = [];
const u = new URL(process.env.DATABASE_URL);
assert(["localhost","127.0.0.1","helium"].includes(u.hostname)); u.pathname = "/postgres";
const admin = new pg.Client({connectionString:u.toString()}); await admin.connect();
const name = `phase1_test_fence_${process.pid}_${randomUUID().replaceAll("-","")}`;
let created = false;
async function client(label) {
  const target = new URL(u); target.pathname = `/${name}`;
  const c = new pg.Client({connectionString:target.toString(),application_name:`fence-${label}`});
  c.label=label; await c.connect(); clients.push(c);
  c.pid=(await query(c,"select pg_backend_pid() pid")).rows[0].pid; return c;
}
async function query(c,sql,values=[]) {
  const e={session:c.label,pid:c.pid,sql,values,start:new Date().toISOString()}; evidence.sql.push(e);
  try {const r=await c.query(sql,values);e.end=new Date().toISOString();e.command=r.command;return r;}
  catch(error){e.end=new Date().toISOString();e.sqlstate=error.code;throw error;}
}
function record(id, result) { evidence.scenarios.push({id,at:new Date().toISOString(),state:fence.state,...result}); }
try {
  const template=(await admin.query("select datname from pg_database where datname ~ '^phase1_test_[0-9]+_[a-f0-9]+$' order by datname limit 1")).rows[0]?.datname;
  assert(template); await admin.query(`CREATE DATABASE "${name}" TEMPLATE "${template}"`);created=true;
  evidence.database=name; evidence.template=template;
  const h=await client("health"), late=await client("late"), m=await client("maintenance"), o=await client("observer");
  evidence.pids=Object.fromEntries(clients.map(c=>[c.label,c.pid]));
  evidence.capabilities=(await query(o,`select r.rolsuper,r.rolcreatedb,r.rolcreaterole,
    pg_has_role(current_user,c.relowner,'USAGE') as can_act_as_configuration_owner,
    current_setting('autovacuum') as autovacuum
    from pg_roles r cross join pg_class c where r.rolname=current_user and c.oid='public.motorcycle_configurations'::regclass`)).rows;
  const sample=async()=>{const rows=(await query(o,`select pid,state,backend_xid,pg_blocking_pids(pid) blockers
    from pg_stat_activity where pid=any($1::int[]) order by pid`,[[h.pid,late.pid,m.pid]])).rows;
    evidence.observations.push({at:new Date().toISOString(),state:fence.state,leases:fence.pids,rows});return rows;};
  record("MF-01",{result:fence.close(Buffer.alloc(32)),expected:"unauthorized; unchanged OPEN"});
  assert.equal(fence.state,"OPEN");
  const admitted=fence.admit(serviceCredential,h.pid);assert(admitted.ok);
  await query(h,"BEGIN");await query(h,"select txid_current()");
  record("MF-02",{admitted:true,healthPid:h.pid});
  assert(fence.close(controlCredential).ok);
  const sqlCount=evidence.sql.length;
  const denied=fence.admit(serviceCredential,late.pid);assert.equal(denied.code,"LOCK_UNAVAILABLE");
  assert.equal(evidence.sql.length,sqlCount);
  record("MF-03",{result:denied,noDatabaseRequest:true});
  const active=await sample();assert(active.some(r=>r.pid===h.pid&&r.state==="idle in transaction"));
  assert.equal(fence.enter(controlCredential,false).reason,"DRAIN_NOT_PROVEN");
  assert.equal(fence.release(admitted.token,false).reason,"TRANSACTION_OUTCOME_UNCONFIRMED");
  record("MF-04",{earlyMaintenanceRefused:true,uncertainReleaseRefused:true});
  await query(h,"COMMIT");
  const drained=await sample();assert.equal(drained.find(r=>r.pid===h.pid).state,"idle");
  fence.release(admitted.token,true);
  // Deterministic race injection after the drain observation and before transition.
  const afterDrain=fence.admit(serviceCredential,late.pid);assert.equal(afterDrain.code,"LOCK_UNAVAILABLE");
  assert(fence.enter(controlCredential,true).ok);
  record("MF-05",{afterDrainAdmission:afterDrain,enteredMaintenance:true,leases:fence.pids});
  assert.equal(fence.admit(serviceCredential,late.pid).code,"LOCK_UNAVAILABLE");
  await query(m,"BEGIN");await query(m,"REINDEX INDEX public.motorcycle_configurations_pkey");await query(m,"COMMIT");
  fence.complete(controlCredential,true);
  assert.equal(fence.open(controlCredential).reason,"MAINTENANCE_NOT_VALIDATED");
  const valid=(await query(o,`select bool_and(indisvalid and indisready) valid from pg_index
    where indrelid='public.motorcycle_configurations'::regclass`)).rows[0].valid;
  const finished=await sample();assert.equal(finished.find(r=>r.pid===m.pid).state,"idle");
  fence.validate(controlCredential,valid);
  assert(fence.open(controlCredential).ok);
  const resumed=fence.admit(serviceCredential,late.pid);assert(resumed.ok);
  await query(late,"BEGIN");await query(late,"select 1");await query(late,"ROLLBACK");fence.release(resumed.token,true);
  record("MF-06",{nativeMaintenanceCommitted:true,indexValidityChecked:valid,explicitReopening:true,newAdmission:true});
  await query(m,"BEGIN");await query(m,"REINDEX INDEX public.motorcycle_configurations_pkey");await query(m,"ROLLBACK");
  record("MF-09",{bypass:true,kind:"native REINDEX ran while OPEN without any fence transition or maintenance capability"});
  fence.close(controlCredential);assert(fence.enter(controlCredential,true).ok);
  await query(m,"BEGIN");
  let state;try{await query(m,"select 1/0");}catch(e){state=e.code;}
  assert.equal(state,"22012");fence.complete(controlCredential,false);
  await query(m,"ROLLBACK");fence.validate(controlCredential,true);
  assert.equal(fence.open(controlCredential).reason,"MAINTENANCE_NOT_VALIDATED");
  assert.equal(fence.state,"MAINTENANCE");
  record("MF-07",{sqlstate:state,failedMaintenanceRemainsClosed:true});
  // Negative controls: direct connections have no enforcement tie to the model.
  await query(late,"BEGIN");await query(late,"select count(*) from health_snapshots");await query(late,"ROLLBACK");
  record("MF-08",{bypass:true,kind:"direct database entry during MAINTENANCE succeeded without a lease"});
  // A second isolated model exposes the reservation-to-BEGIN gap. This is
  // not a real control-plane restart or a proposed way to clear failed state.
  const beginRace = new Fence();
  const reserved = beginRace.admit(serviceCredential, late.pid); assert(reserved.ok);
  assert(beginRace.close(controlCredential).ok);
  await query(late,"BEGIN"); await query(late,"select txid_current()");
  const lateTransaction = (await query(o,"select pid,state,backend_xid from pg_stat_activity where pid=$1",[late.pid])).rows;
  assert.equal(lateTransaction[0].state,"idle in transaction");
  record("MF-10",{state:beginRace.state,model:"separate reservation-to-BEGIN model",reservedBeforeClose:true,
    databaseTransactionBeganAfterClose:true,observation:lateTransaction});
  await query(late,"ROLLBACK"); beginRace.release(reserved.token,true);
  evidence.finalObservation=await sample();
  evidence.status="BLOCKED / NOT QUALIFIED";
  evidence.limit="Single-authority in-memory contract model only; not deployed fencing, not production Health routing or multi-process/crash qualification.";
} catch(e) {evidence.error={code:e.code,message:e.message};process.exitCode=1;}
finally {
  for(const c of clients)await c.end().catch(()=>{});
  if(created){await admin.query(`DROP DATABASE "${name}"`);evidence.databaseDropped=true;}
  await admin.end();const after=await hashes();assert.deepEqual(after,before);
  evidence.protectedFilesUnchanged=Object.keys(before).length;
  await writeFile(path.join(directory,"run.json"),JSON.stringify(evidence,null,2));
  await writeFile(path.join(directory,"hashes.json"),JSON.stringify({before,after},null,2));
  console.log(JSON.stringify({status:evidence.status,scenarios:evidence.scenarios,pids:evidence.pids,error:evidence.error,databaseDropped:evidence.databaseDropped,protectedFilesUnchanged:evidence.protectedFilesUnchanged},null,2));
}