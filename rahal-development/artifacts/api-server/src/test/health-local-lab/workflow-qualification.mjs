// Disposable integration experiment. Imports the executor, NOT the app DB bootstrap.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import { canonical } from "./grant-codec.mjs";
import { createD1TransactionExecutor, D1TransactionInfrastructureError } from "../../../../../lib/db/src/transactionDisposition.ts";

const require = createRequire(import.meta.url);
const { Pool } = require("pg");
const { sql, eq, and, isNotNull } = require("drizzle-orm");
const { pgTable, text, integer, timestamp } = require("drizzle-orm/pg-core");
// Minimal test-only ORM projections of actual migrated tables, not toy tables.
const bikes = pgTable("motorcycles", {
  id:text("id"),ownerId:text("owner_id"),revision:integer("revision"),
  deletedAt:timestamp("deleted_at",{withTimezone:true}),
});
const owners = pgTable("sync_owner_state",{ownerId:text("owner_id")});
const histories = pgTable("motorcycle_history_events",{motorcycleId:text("motorcycle_id")});
const cleanupJobs = pgTable("private_object_cleanup_jobs",{
  id:text("id"),objectPath:text("object_path"),ownerScope:text("owner_scope"),
  objectType:text("object_type"),reason:text("reason"),
});
const OWNER = "OWNER_PERMANENT", RETENTION = "RETENTION_EXPIRED";
const marker = "rahal.allow_health_snapshot_purge";
function nativeSqlstate(error) {
  // Drizzle preserves native PostgreSQL errors as cause. Keep the exact SQLSTATE
  // assertion, rather than accepting any wrapper/domain rejection as equivalent.
  for (let cause=error,depth=0; cause && depth<6; cause=cause.cause,depth++) {
    if (/^[0-9A-Z]{5}$/.test(cause.code ?? "")) return cause.code;
  }
}
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const gate = () => {
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  return { promise, resolve };
};

export async function qualifyPurgeWorkflows({ admin, connect, database, adminUser, appUser, appPassword, dir, report }) {
  assert.equal(database, "phase2_test_qualification");
  assert.equal(adminUser, "lab_admin"); assert.equal(appUser, "qual_app");
  assert.equal((await admin.query("show server_version_num")).rows[0].server_version_num, "170011");
  const guards = async () => (await admin.query(`select c.relname,t.tgname,t.tgenabled::text,
    pg_get_triggerdef(t.oid) as definition,pg_get_functiondef(t.tgfoid) as function_definition
    from pg_trigger t join pg_class c on c.oid=t.tgrelid where not t.tgisinternal
    order by c.relname,t.tgname`)).rows;
  const constraints = async () => (await admin.query(`select conrelid::regclass::text as relation,
    conname,pg_get_constraintdef(oid) as definition from pg_constraint
    where connamespace='public'::regnamespace order by relation,conname`)).rows;
  const beforeGuards = await guards(), beforeConstraints = await constraints();
  await admin.query("create schema grant_crypto; create extension pgcrypto with schema grant_crypto");
  // Reuse representation/challenge-consumption utilities, NOT the old standalone suite.
  await admin.query(fs.readFileSync(new URL("./transaction-grant.sql", import.meta.url), "utf8"));
  await admin.query(fs.readFileSync(new URL("./workflow-grant.sql", import.meta.url), "utf8"));
  const key = crypto.randomBytes(32);
  await admin.query("insert into grant_lab.verification_key values('v1',$1)", [key]);
  const trustedSessions = new WeakMap(), admissions = new WeakSet();
  const ownerSession = Object.freeze({}), strangerSession = Object.freeze({});
  trustedSessions.set(ownerSession, "wf-owner"); trustedSessions.set(strangerSession, "wf-stranger");
  // Ephemeral fail-closed holds ONLY. Not a production hold table/reservation.
  // Losing this map on restart is not evidence of reconciliation.
  const unresolved = new Map(), issuance = new Map();
  const cases = [];
  let sequence = 0;
  const db = (q, text, params = []) => {
    // Parameterize through Drizzle's actual executor facade, never interpolate inputs.
    const parts = text.split(/\$(\d+)/g);
    return q.execute(sql.join(parts.map((p, i) => i % 2 ? sql`${params[Number(p)-1]}` : sql.raw(p)), sql.raw("")));
  };
  const state = async id => {
    const row = (await admin.query(`select
      (select count(*)::int from motorcycles where id=$1) as parents,
      (select count(*)::int from health_snapshots where motorcycle_id=$1) as snapshots,
      (select count(*)::int from health_category_results where snapshot_id in
        (select id from health_snapshots where motorcycle_id=$1)) as categories,
      (select count(*)::int from motorcycle_ownerships where motorcycle_id=$1) as ownerships,
      (select count(*)::int from motorcycle_history_events where motorcycle_id=$1) as history,
      (select count(*)::int from private_object_cleanup_jobs where id=$1) as cleanup,
      (select revision from motorcycles where id=$1) as revision,
      (select deleted_at is not null from motorcycles where id=$1) as tombstoned,
      (select count(*)::int from rahal_users where id in ('wf-owner','wf-stranger')) as accounts`, [id])).rows[0];
    return row;
  };
  const intact = async id => assert.deepEqual(await state(id), {
    parents:1,snapshots:2,categories:2,ownerships:2,history:1,cleanup:0,
    revision:1,tombstoned:true,accounts:2,
  });
  const gone = async id => assert.deepEqual(await state(id), {
    parents:0,snapshots:0,categories:0,ownerships:0,history:0,cleanup:1,
    revision:null,tombstoned:null,accounts:2,
  });
  const seed = async (retention = false, overrides = {}) => {
    const id = `wf-${++sequence}`;
    await admin.query("begin");
    try {
      await admin.query(`insert into motorcycles
        (id,owner_id,rahal_motorcycle_id,manufacturer,model,model_year,deleted_at,purge_at,revision)
        values($1,'wf-owner',$2,'LAB','SYNTHETIC',2026,$3,$4,1)`, [
        id, `RAHAL-MC-${crypto.createHash("sha256").update(id).digest("hex").slice(0,32).toUpperCase()}`,
        overrides.live ? null : "2020-01-01T00:00:00Z",
        retention ? (overrides.earliest ? "2000-01-01T00:00:00Z" : "2020-02-01T00:00:00Z") : "2099-01-01T00:00:00Z",
      ]);
      for (let i=0;i<2;i++) {
        await admin.query(`insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status,started_at,ended_at)
          values($1,$2,'wf-owner',$3,$4,$5)`, [`${id}-e${i}`,id,i ? "CURRENT" : "HISTORICAL",
          i ? "2019-01-01T00:00:00Z" : "2018-01-01T00:00:00Z",i ? null : "2018-12-31T00:00:00Z"]);
        await admin.query(`insert into health_snapshots(id,motorcycle_id,ownership_epoch,ownership_started_at,
          calculation_version,input_fingerprint,calculated_at,overall_status,evidence_coverage,confidence)
          values($1,$2,$3,$4,'9.0.0',$5,$4,'INSUFFICIENT_EVIDENCE',0,0)`, [
          `${id}-s${i}`,id,`${id}-e${i}`,i ? "2019-01-01T00:00:00Z" : "2018-01-01T00:00:00Z",
          crypto.createHash("sha256").update(`${id}-${i}`).digest("hex"),
        ]);
        await admin.query(`insert into health_category_results
          (id,snapshot_id,category_id,status,confidence,evidence_coverage)
          values($1,$2,'engine','INSUFFICIENT_EVIDENCE',0,0)`, [`${id}-c${i}`,`${id}-s${i}`]);
      }
      await admin.query(`insert into motorcycle_history_events
        (id,motorcycle_id,event_type,title,description,created_by,operation_id,operation_hash)
        values($1,$1,'NOTE','Synthetic','Local test','wf-owner',$1,$2)`, [
        id,crypto.createHash("sha256").update(id).digest("hex"),
      ]);
      assert.equal((await admin.query("commit")).command, "COMMIT");
    } catch (e) { await admin.query("rollback"); throw e; }
    return id;
  };
  const admitOwner = (session, body, id) => {
    const owner = trustedSessions.get(session);
    if (!owner || body.confirmation !== "DELETE" || !Number.isInteger(body.expectedRevision) || body.expectedRevision < 1)
      throw new Error("Application owner admission denied");
    const cap = Object.freeze({ operation:OWNER, owner, id, revision:body.expectedRevision });
    admissions.add(cap);
    return cap;
  };
  const admitRetention = candidate => {
    // Only dispatcher/qualification closure can call this. No GET identity used.
    const cap = Object.freeze({ operation:RETENTION, owner:candidate.owner_id, id:candidate.id, revision:null });
    admissions.add(cap);
    return cap;
  };
  const issueOwner = (cap, p) => {
    assert(admissions.has(cap) && cap.operation === OWNER);
    assert.equal(p.operation, OWNER); assert.equal(p.authority, "LOCAL_OWNER_ADMISSION");
    return signAdmitted(cap,p);
  };
  const issueRetention = (cap,p) => {
    assert(admissions.has(cap) && cap.operation === RETENTION);
    assert.equal(p.operation, RETENTION); assert.equal(p.authority, "LOCAL_RETENTION_ADMISSION");
    return signAdmitted(cap,p);
  };
  const signAdmitted = (cap,p) => {
    assert(admissions.has(cap)); assert.equal(p.target,cap.id);
    issuance.set(cap.id,(issuance.get(cap.id) ?? 0)+1);
    return crypto.createHmac("sha256",key).update(canonical(p)).digest();
  };
  const consume = (q,p,tag,op) => db(q,"select grant_lab.consume($1::jsonb,$2::bytea,$3) as result",
    [JSON.stringify(p),tag,op]);
  const perform = async (cap, controls = {}) => {
    report("workflow_started",{target:cap.id,operation:cap.operation,callerRole:appUser});
    if (unresolved.has(cap.id)) {
      admissions.delete(cap);
      return {kind:"HELD",operation:cap.operation,terminal:"UNRESOLVED_PREDECESSOR",grants:0,locks:[],grant:"WITHHELD"};
    }
    const locks = [], startIssuance = issuance.get(cap.id) ?? 0;
    let context, returned, faultUsed=false, queryActive=false, leasePid, leaseStart;
    let grantResult="NOT_ISSUED", acceptedCounts, errorCode, statementCompleted=false;
    const pool = new Pool({host:dir,port:5432,database,user:appUser,password:appPassword,
      ssl:false,max:1,connectionTimeoutMillis:2000,statement_timeout:2500,
      application_name:"local-purge-workflow",idleTimeoutMillis:1000});
    const poolErrors=[];
    pool.on("error",e=>poolErrors.push(e.code ?? "pool_error"));
    const leasing = {
      connect: async () => {
        const client = await pool.connect(), query = client.query.bind(client);
        leasePid = client.processID;
        leaseStart = (await admin.query("select backend_start::text from pg_stat_activity where pid=$1",[leasePid])).rows[0].backend_start;
        client.query = async (...args) => {
          assert.equal(queryActive,false,"Overlapping leased queries");
          queryActive=true;
          try {
            const text = typeof args[0] === "string" ? args[0] : args[0].text;
            const result = await query(...args);
            if (!faultUsed && text === controls.ackLoss) {
              faultUsed=true;
              // Native command executed. Suppress its driver-received ACK before
              // the unchanged executor sees it. This is NOT a real network fault.
              throw Object.assign(new Error("Injected terminal acknowledgement loss"),{code:"ACK_SUPPRESSED"});
            }
            return result;
          } finally { queryActive=false; }
        };
        return client;
      },
    };
    const executor = createD1TransactionExecutor(leasing,{});
    try {
      returned = await executor(async q => {
        await db(q,"set local lock_timeout='150ms'"); // Local qualification budget only.
        const identity=(await db(q,"select current_user,session_user,pg_backend_pid() as pid,pg_current_xact_id()::text as tx")).rows[0];
        assert.equal(identity.current_user,appUser); assert.equal(identity.session_user,appUser);
        context={pid:identity.pid,tx:identity.tx,backendStart:leaseStart};
        if (cap.operation === OWNER) {
          const locked=await q.select().from(owners).where(eq(owners.ownerId,cap.owner)).for("update",{noWait:true});
          assert.equal(locked.length,1); locks.push("OWNER_STATE_ACQUIRED");
        }
        const p=(await db(q,"select grant_lab.challenge($1,$2,$3,$4) as p",
          [cap.operation,cap.id,cap.owner,cap.revision])).rows[0].p;
        locks.push("MOTORCYCLE_ACQUIRED");
        assert.equal(p.transaction,context.tx); assert.equal(p.backend,String(context.pid));
        let tag = cap.operation === OWNER ? issueOwner(cap,p) : issueRetention(cap,p);
        grantResult="ISSUED";
        await db(q,"select set_config('rahal.foundation_purge','on',true),set_config('rahal.component_cleanup','on',true)");
        const projection=await q.select().from(bikes).where(and(eq(bikes.id,cap.id),eq(bikes.ownerId,cap.owner)));
        assert.equal(projection.length,1); assert.equal(projection[0].revision,1);
        await controls.afterChallenge?.({q,p,tag});
        await q.insert(cleanupJobs).values({
          id:cap.id,objectPath:`/objects/private/${cap.id}`,ownerScope:cap.owner,
          objectType:"MOTORCYCLE_ATTACHMENT",
          reason:cap.operation===OWNER ? "GARAGE_PERMANENT_PURGE" : "GARAGE_RETENTION_PURGE",
        });
        const submitted=controls.substitute ?? {p,tag};
        if (controls.change) controls.change(submitted.p);
        try {
          const consumed=await consume(q,submitted.p,submitted.tag,controls.requiredOperation ?? cap.operation);
          acceptedCounts=consumed.rows[0].result;
          assert.equal(acceptedCounts.effective_role,"grant_lab_owner");
          assert.equal(acceptedCounts.target,cap.id);
          assert.equal(acceptedCounts.categories,2); assert.equal(acceptedCounts.snapshots,2);
          grantResult="ACCEPTED"; locks.push("HEALTH_CATEGORY_THEN_SNAPSHOT_DELETES");
        } catch(e) { grantResult="REJECTED"; throw e; }
        if (controls.reuse) await consume(q,submitted.p,submitted.tag,cap.operation);
        await intact(cap.id); // Independent session must still see ALL old committed data.
        if (controls.failAfterHealth) throw new Error("Injected failure before parent teardown");
        if (!controls.healthOnly) {
          await q.delete(histories).where(eq(histories.motorcycleId,cap.id));
          await db(q,"delete from motorcycle_ownerships where motorcycle_id=$1",[cap.id]);
          const deleted=await q.delete(bikes).where(and(eq(bikes.id,cap.id),eq(bikes.ownerId,cap.owner),
            eq(bikes.revision,1),isNotNull(bikes.deletedAt))).returning({id:bikes.id});
          assert.equal(deleted.length,1); locks.push("PARENT_DELETED");
        }
        if (controls.rollback) throw new Error("Intentional domain rejection");
        statementCompleted=true;
        return {acceptedCounts};
      });
      returned={kind:"COMMITTED",terminal:"COMMIT_CONFIRMED",disposition:"RELEASED_CLEAN",...returned};
    } catch(e) {
      if (e.code==="ERR_ASSERTION") throw e; // Never disguise a failed assertion as an expected domain rollback.
      errorCode=nativeSqlstate(e) ?? e.code ?? e.constructor.name;
      if (e instanceof D1TransactionInfrastructureError) {
        returned={kind:"UNKNOWN",terminal:e.outcome,phase:e.phase,disposition:e.disposition};
        assert(context,"Unknown before identity is not a resumable fixture");
        unresolved.set(cap.id,{...context,operation:cap.operation});
      } else returned={kind:"ROLLED_BACK",terminal:"ROLLBACK_CONFIRMED",disposition:"RELEASED_CLEAN"};
    } finally {
      admissions.delete(cap); // Original execution cannot issue another grant.
      await pool.end();
      assert.deepEqual(poolErrors,[]);
    }
    if (controls.ackLoss) assert(faultUsed,"Requested ACK fault was not exercised");
    assert.equal(admissions.has(cap),false);
    return {...returned,operation:cap.operation,grants:(issuance.get(cap.id)??0)-startIssuance,locks,grant:grantResult,
      callerRole:appUser,protectedFunctionRole:"grant_lab_owner",
      effectiveRole:acceptedCounts?.effective_role ?? (grantResult==="REJECTED"?"grant_lab_owner":appUser),
      errorCode,statementCompleted,originalAdmissionInvalidated:true,
      acknowledgementFault:controls.ackLoss ? "NATIVE_COMMAND_EXECUTED_DRIVER_ACK_SUPPRESSED" : "NONE",
      backend:leasePid,transaction:context?.tx};
  };
  const owner = async (id,controls={},session=ownerSession,body={confirmation:"DELETE",expectedRevision:1}) =>
    perform(admitOwner(session,body,id),controls);
  const retention = async (id,controls={},persistedOwner="wf-owner") =>
    perform(admitRetention({id,owner_id:persistedOwner}),controls);
  const record = async (name,id,result,expected) => {
    assert.equal(result.kind,expected,name);
    const committedState=await state(id);
    cases.push(name);
    report("workflow_case",{case:name,target:id,operation:result.operation ?? "see case",
      callerRole:appUser,...result,committedState,observation:"OBSERVED",
      assumptions:"Test-session capability; no real Clerk/retention-process authentication"});
  };
  const dispatch = async source => {
    assert(["TIMER","RECENTLY_DELETED_GET"].includes(source));
    // Deliberately global: no triggering GET user in policy or grant.
    const candidates=(await admin.query(`select id,owner_id from motorcycles
      where deleted_at is not null and purge_at is not null and purge_at<=now()
      order by purge_at,id limit 100`)).rows;
    const results=[];
    for (const candidate of candidates) {
      const result=await perform(admitRetention(candidate));
      results.push({id:candidate.id,...result});
      if (["HELD","UNKNOWN"].includes(result.kind)) break;
    }
    report("workflow_dispatch",{source,globalSelection:true,requestingGetUserIgnored:true,
      candidates:candidates.map(c=>c.id),results,observation:"OBSERVED"});
    return results;
  };
  const reconcile = async id => {
    const previous=unresolved.get(id); assert(previous);
    const deadline=Date.now()+2500;
    let active;
    do {
      active=(await admin.query(`select pid from pg_stat_activity
        where pid=$1 and backend_start=$2::timestamptz`,[previous.pid,previous.backendStart])).rows.length;
      if (active) await pause(20);
    } while(active && Date.now()<deadline);
    if (active) return {terminated:false,admission:"HELD"};
    // A terminated exact backend proves its old transaction cannot continue.
    // Read current lifecycle independently; every subsequent operation rechecks
    // it yet again in a fresh locked transaction before issuance.
    const lifecycle=(await admin.query(`select id,owner_id,revision,deleted_at,purge_at,
      purge_at<=now() as expired from motorcycles where id=$1`,[id])).rows[0] ?? null;
    unresolved.delete(id);
    const result={target:id,terminated:true,proof:"Exact pid/backend_start no longer in pg_stat_activity",
      lifecycle,committedState:await state(id),automaticResume:false,observation:"OBSERVED"};
    report("workflow_reconciliation",result);
    return result;
  };
  try {
    await admin.query(`insert into rahal_users(id,email) values
      ('wf-owner','wf-owner@example.invalid'),('wf-stranger','wf-stranger@example.invalid');
      insert into sync_owner_state(owner_id,clear_epoch) values('wf-owner',0),('wf-stranger',0)`);
    const sentinel=await seed(false,{live:true}), sentinelBefore=await state(sentinel);
    const privilege=(await admin.query(`select
      has_table_privilege('qual_app','health_snapshots','DELETE') as app_health_delete,
      has_table_privilege('qual_app','health_category_results','DELETE') as app_category_delete,
      has_table_privilege('grant_lab_owner','motorcycles','DELETE') as grant_parent_delete,
      has_table_privilege('grant_lab_owner','motorcycle_ownerships','DELETE') as grant_ownership_delete,
      has_table_privilege('grant_lab_owner','motorcycle_history_events','DELETE') as grant_history_delete,
      has_table_privilege('grant_lab_owner','rahal_users','DELETE') as grant_account_delete,
      has_table_privilege('qual_app','grant_lab.verification_key','SELECT') as app_key_read
      `)).rows[0];
    assert(Object.values(privilege).every(x=>x===false));
    report("workflow_setup",{postgres:"17.11",executor:"Unchanged createD1TransactionExecutor",
      trustRoot:"Test-only admission closure modelling selected API server",privilege,
      authentication:"Fixture WeakMap capabilities, NOT real Clerk/deployed retention authentication",
      signing:"Fresh local in-memory HMAC key, never emitted",hold:"Ephemeral map, not restart-safe",
      teardownScope:"Actual migrated ownership/history/cleanup-job/parent tables; other route children unpopulated",
      localLockTimeoutMs:150,allApplicationWritersProtected:false});
    for (const [label,run,past] of [["valid owner grant",owner,false],["valid retention grant",retention,true]]) {
      const id=await seed(past), result=await run(id);
      await gone(id); await record(label,id,result,"COMMITTED");
    }
    for (const [label,run] of [["owner rejects live motorcycle",owner],["retention rejects live motorcycle",retention]]) {
      const id=await seed(false,{live:true}), baseline=await state(id);
      const result=await run(id); assert.equal(result.grants,0);
      assert.equal(result.errorCode,"42501");
      assert.deepEqual(await state(id),baseline);
      await record(label,id,result,"ROLLED_BACK");
    }
    for (const [label,session,body] of [
      ["forged owner-id object",{ownerId:"wf-owner"},{confirmation:"DELETE",expectedRevision:1}],
      ["missing exact confirmation",ownerSession,{confirmation:"delete",expectedRevision:1}],
      ["invalid revision",ownerSession,{confirmation:"DELETE",expectedRevision:0}],
    ]) {
      const id=await seed();
      await assert.rejects(()=>owner(id,{},session,body),/admission denied/);
      await intact(id);
      await record(label,id,{kind:"ADMISSION_DENIED",terminal:"NOT_STARTED",grants:0,grant:"WITHHELD",locks:[]},"ADMISSION_DENIED");
    }
    for (const [label,run,past,controls,session,body,persistedOwner] of [
      ["owner mismatch",owner,false,{},strangerSession],
      ["stale owner revision",owner,false,{},ownerSession,{confirmation:"DELETE",expectedRevision:2}],
      ["retention before expiry",retention,false,{}],
      ["retention persisted owner mismatch",retention,true,{},null,null,"wf-stranger"],
      ["owner grant substituted into retention",owner,false,{requiredOperation:RETENTION}],
      ["retention grant substituted into owner",retention,true,{requiredOperation:OWNER}],
      ...["target","operation","authority","transaction","backend","nonce"].map(field=>[
        `changed grant ${field}`,owner,false,{change:p=>{p[field]=field==="target" ? sentinel : "tampered";}},
      ]),
      ["consumed grant reuse",owner,false,{reuse:true}],
      ["failure after Health before parent",owner,false,{failAfterHealth:true}],
      ["confirmed rollback",owner,false,{rollback:true}],
      ["protected lifecycle changes after challenge",owner,false,{
        afterChallenge:async ({q})=>{
          const changed=await db(q,"update motorcycles set revision=revision+1 where id=$1 returning revision",[currentTarget]);
          assert.equal(changed.rows[0].revision,2);
        },
      }],
    ]) {
      const id=await seed(past);
      currentTarget=id;
      const result=run===owner ? await run(id,controls,session ?? ownerSession,body) :
        await run(id,controls,persistedOwner);
      await intact(id);
      assert.equal(result.terminal,"ROLLBACK_CONFIRMED");
      assert.equal(result.errorCode,controls.rollback || controls.failAfterHealth ? "Error" : "42501");
      await record(label,id,result,"ROLLED_BACK");
    }
    // Category DELETE privilege fault, before row mutation/trigger invocation.
    // The definer is still owner, but lacks DELETE privilege temporarily.
    // No trigger/constraint is replaced or disabled.
    {
      const id=await seed();
      await admin.query("revoke delete on health_category_results from grant_lab_owner");
      let result;
      try { result=await owner(id); }
      finally { await admin.query("grant delete on health_category_results to grant_lab_owner"); }
      assert.equal(result.errorCode,"42501"); await intact(id);
      await record("failure during category DELETE (permission fault)",id,result,"ROLLED_BACK");
    }
    // A standalone authorized Health deletion must NOT remove parent/history/ownership.
    {
      const id=await seed(), result=await owner(id,{healthOnly:true});
      const observed=await state(id);
      assert.deepEqual(observed,{parents:1,snapshots:0,categories:0,ownerships:2,history:1,cleanup:1,
        revision:1,tombstoned:true,accounts:2});
      await record("Health-only grant does not perform broader teardown",id,result,"COMMITTED");
    }
    // Normal schema guards remain enabled: direct DELETE/UPDATE/TRUNCATE and
    // setting the legacy marker do not provide the missing table privileges.
    for (const query of [
      "delete from health_snapshots where motorcycle_id=$1",
      "delete from health_category_results where snapshot_id in(select id from health_snapshots where motorcycle_id=$1)",
      "update health_snapshots set overall_score=99 where motorcycle_id=$1",
      "truncate health_snapshots",
      "select grant_lab.consume(null,null,'OWNER_PERMANENT')",
    ]) {
      const id=await seed(), client=await connect(appUser,database,appPassword);
      await client.query("begin"); await client.query(`select set_config('${marker}','on',true)`);
      await assert.rejects(()=>client.query(query,query.includes("$1")?[id]:[]),e=>e.code==="42501");
      assert.equal((await client.query("rollback")).command,"ROLLBACK"); await client.end();
      await intact(id);
      await record(`direct DML/marker denied: ${query.split(" ").slice(0,3).join(" ")}`,id,
        {kind:"ROLLED_BACK",operation:"UNAUTHORIZED_DIRECT_SQL",effectiveRole:appUser,
          terminal:"ROLLBACK_CONFIRMED",grants:0,grant:"REJECTED",locks:[]},"ROLLED_BACK");
    }
    {
      const id=await seed(), client=await connect(appUser,database,appPassword);
      await client.query("begin");
      const p=(await client.query("select grant_lab.challenge('OWNER_PERMANENT',$1,'wf-owner',1) as p",[id])).rows[0].p;
      await client.query(`select set_config('${marker}','on',true)`);
      await assert.rejects(()=>client.query("select grant_lab.consume($1::jsonb,$2::bytea,'OWNER_PERMANENT')",
        [JSON.stringify(p),Buffer.alloc(32)]),e=>e.code==="42501");
      assert.equal((await client.query("rollback")).command,"ROLLBACK"); await client.end();
      await intact(id);
      await record("owner-id plus genuine challenge plus marker is not authority",id,
        {kind:"ROLLED_BACK",operation:OWNER,effectiveRole:"grant_lab_owner",
          terminal:"ROLLBACK_CONFIRMED",grants:0,grant:"REJECTED",locks:["MOTORCYCLE_ACQUIRED"]},"ROLLED_BACK");
    }
    {
      const id=await seed(true), competing=await connect(appUser,database,appPassword);
      await competing.query("begin");
      await competing.query("select owner_id from sync_owner_state where owner_id='wf-owner' for update");
      try {
        const result=await owner(id);
        assert.equal(result.errorCode,"55P03"); assert.equal(result.grants,0); await intact(id);
        await record("existing owner-state conflict makes owner purge yield",id,result,"ROLLED_BACK");
        const independent=await retention(id);
        await gone(id);
        await record("retention does not acquire owner-state coordination",id,independent,"COMMITTED");
      } finally { await competing.query("rollback"); await competing.end(); }
    }
    for (const ownerFirst of [true,false]) {
      const id=await seed(true), acquired=gate(), release=gate();
      const winner=(ownerFirst?owner:retention)(id,{afterChallenge:async()=>{
        acquired.resolve(); await release.promise;
      }});
      await acquired.promise;
      let loser;
      try {
        loser=await (ownerFirst?retention:owner)(id);
        assert.equal(loser.kind,"ROLLED_BACK"); assert.equal(loser.errorCode,"55P03");
        assert.equal(loser.grants,0); await intact(id);
      } finally { release.resolve(); }
      const success=await winner; await gone(id);
      await record(ownerFirst?"owner holds; retention yields":"retention holds; owner yields",id,loser,"ROLLED_BACK");
      await record(ownerFirst?"owner concurrent winner":"retention concurrent winner",id,success,"COMMITTED");
    }
    // Competing restore wins first, then owner purge yields without granting.
    {
      const id=await seed(), competing=await connect(appUser,database,appPassword);
      await competing.query("begin");
      await competing.query("update motorcycles set deleted_at=null,purge_at=null,revision=revision+1 where id=$1",[id]);
      const result=await owner(id);
      assert.equal(result.errorCode,"55P03"); assert.equal(result.grants,0);
      assert.equal((await competing.query("commit")).command,"COMMIT"); await competing.end();
      const observed=await state(id);
      assert.equal(observed.tombstoned,false); assert.equal(observed.revision,2);
      assert.equal(observed.snapshots,2); assert.equal(observed.cleanup,0);
      await record("competing restore wins; purge yields",id,result,"ROLLED_BACK");
    }
    // Purge has its parent lock; a competing lifecycle writer must fail, not
    // mutate its protected inputs. This does not certify all ordinary writers.
    {
      const id=await seed();
      const result=await owner(id,{afterChallenge:async()=>{
        await admin.query("set lock_timeout='100ms'");
        try {
          await assert.rejects(()=>admin.query("update motorcycles set revision=revision+1 where id=$1",[id]),e=>e.code==="55P03");
        } finally { await admin.query("reset lock_timeout"); }
      }});
      await gone(id); await record("competing lifecycle mutation cannot change locked target",id,result,"COMMITTED");
    }
    let previousGrant;
    {
      const id=await seed();
      const result=await owner(id,{afterChallenge:async({p,tag})=>{previousGrant={p:structuredClone(p),tag:Buffer.from(tag)};},rollback:true});
      await intact(id); await record("capture grant then terminate original transaction",id,result,"ROLLED_BACK");
      const replay=await owner(id,{substitute:previousGrant});
      assert.equal(replay.grant,"REJECTED"); await intact(id);
      await record("terminated transaction grant cannot resume",id,replay,"ROLLED_BACK");
      previousGrant.tag.fill(0); previousGrant=null;
    }
    for (const terminal of ["COMMIT","ROLLBACK"]) {
      const id=await seed(true,{earliest:true}), oldIssuance=issuance.get(id)??0;
      const result=await retention(id,{ackLoss:terminal,rollback:terminal==="ROLLBACK"});
      assert.equal(result.kind,"UNKNOWN"); assert.equal(result.disposition,"REMOVAL_REQUESTED");
      assert.equal(result.grants,1); assert.equal(result.terminal,terminal==="COMMIT"?"COMMIT_UNKNOWN":"TERMINATION_UNPROVEN");
      if (terminal==="COMMIT") await gone(id); else await intact(id);
      await record(`${terminal} ACK suppressed; no success or automatic continuation`,id,result,"UNKNOWN");
      for (const source of ["TIMER","RECENTLY_DELETED_GET"]) {
        const before=issuance.get(id)??0, rows=await dispatch(source);
        assert.equal(issuance.get(id)??0,before,"Unreconciled target received a replacement grant");
        if (terminal==="ROLLBACK") assert.equal(rows.find(r=>r.id===id)?.kind,"HELD");
        else assert(!rows.some(r=>r.id===id)); // Absent target is not selected; hold not cleared by that.
        assert(unresolved.has(id));
      }
      const proof=await reconcile(id); assert(proof.terminated);
      if (terminal==="ROLLBACK") {
        assert(proof.lifecycle?.expired); assert.equal(proof.lifecycle.owner_id,"wf-owner");
        const later=await dispatch("TIMER");
        assert.equal(later.find(r=>r.id===id)?.kind,"COMMITTED"); await gone(id);
        assert.equal(issuance.get(id),oldIssuance+2,"Exactly one original and one separately admitted operation");
      } else {
        assert.equal(proof.lifecycle,null);
        const later=await dispatch("RECENTLY_DELETED_GET"); assert(!later.some(r=>r.id===id));
        assert.equal(issuance.get(id),oldIssuance+1);
      }
      assert.equal(unresolved.has(id),false);
    }
    assert.deepEqual(await state(sentinel),sentinelBefore);
    assert.deepEqual(await guards(),beforeGuards);
    assert.deepEqual(await constraints(),beforeConstraints);
    assert.equal(unresolved.size,0);
    report("workflow_final",{verdict:"PASS — LOCAL PURGE WORKFLOW PROTOTYPE QUALIFIED",
      cases:cases.length,allAssertionsPassed:true,originalTriggersAndConstraintsUnchanged:true,
      unrelatedLiveMotorcycleAndAccountsUnchanged:true,automaticRetries:0,
      unknownReconciliation:"Independent exact backend termination and current lifecycle observation; later fresh transaction revalidation",
      limitations:["No real Clerk or deployed dispatcher admission","Ephemeral holds cannot survive API restart",
        "Privileged observer and trusted in-process admissions are fixture assumptions",
        "ACK suppression after native completion is not a network-loss qualification",
        "Representative real teardown tables, not entire production callback equivalence",
        "No deployed privilege/alternate-issuer exclusion or mixed-deployment proof",
        "No universal ordinary-writer safety or H4 qualification"],
      h4:"OPEN",healthV9:"OPEN",h0ThroughH20:"UNCHANGED"});
  } catch(error) {
    report("workflow_failure",{name:error.constructor.name,code:error.code,
      constraint:error.constraint,table:error.table,operator:error.operator,
      message:String(error.message).replace(/[a-f0-9]{64}/g,"[redacted digest]")});
    throw error;
  } finally {
    key.fill(0);
    report("workflow_key_cleanup",{inMemoryKeyZeroed:true,keysWrittenToFiles:false,issuerChildProcessesCreated:0});
  }
}

// Per-case target for the deliberately same-transaction lifecycle corruption
// control. Cases execute serially; concurrent cases do not use this hook.
let currentTarget;
