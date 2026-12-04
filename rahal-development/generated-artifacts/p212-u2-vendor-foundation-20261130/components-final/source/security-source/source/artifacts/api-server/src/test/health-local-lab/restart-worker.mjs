// Fresh test-only API actor. No hold map, durable reservation, app bootstrap or
// generic signing IPC. Authentication/dispatch identities are fixtures.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { canonical } from "./grant-codec.mjs";
import { createD1TransactionExecutor, D1TransactionInfrastructureError } from "../../../../../lib/db/src/transactionDisposition.ts";
const require=createRequire(import.meta.url), {Pool}=require("pg"), {sql}=require("drizzle-orm");
const OWNER="OWNER_PERMANENT", RETENTION="RETENTION_EXPIRED";
let pool,key,initialized=false,used=false,resume;
const send=message=>new Promise((resolve,reject)=>process.send(message,e=>e?reject(e):resolve()));
const native=e=>{
  for(let c=e,i=0;c&&i<6;c=c.cause,i++) if(/^[0-9A-Z]{5}$/.test(c.code??"")) return c.code;
};
const execute=(q,text,values=[])=>q.execute(sql.join(text.split(/\$(\d+)/g)
  .map((p,i)=>i%2?sql`${values[Number(p)-1]}`:sql.raw(p)),sql.raw("")));
const phase=async (name,data,wait=false)=>{
  const waiting=wait?new Promise(resolve=>{resume=resolve;}):undefined;
  await send({type:"phase",name,...data});
  if(waiting) await waiting;
};
async function candidate(cap,control) {
  let stage="BEGIN",parentLock="NOT_ATTEMPTED",grants=0,grant="NOT_ISSUED",identity;
  let faultUsed=false,consumed,callbackReturned=false,observedNativeTerminal,nonceFingerprint;
  const executor=createD1TransactionExecutor({connect:async()=>{
    const c=await pool.connect(),original=c.query.bind(c);
    c.query=async(...args)=>{
      const answer=await original(...args);
      const text=typeof args[0]==="string"?args[0]:args[0].text;
      if(["COMMIT","ROLLBACK"].includes(text)) observedNativeTerminal=text;
      if(!faultUsed&&text===control.ackLoss) {
        faultUsed=true;
        throw Object.assign(new Error("Terminal result suppressed at executor boundary"),{code:"ACK_SUPPRESSED"});
      }
      return answer;
    };
    return c;
  }},{});
  let outcome;
  try {
    const value=await executor(async q=>{
      await execute(q,"set local lock_timeout='150ms'");
      identity=(await execute(q,`select current_user as caller_role,session_user,
        pg_backend_pid() as pid,pg_current_xact_id()::text as tx,
        (select backend_start::text from pg_stat_activity where pid=pg_backend_pid()) as backend_start`)).rows[0];
      assert.equal(identity.caller_role,"qual_app"); assert.equal(identity.session_user,"qual_app");
      if(cap.operation===OWNER) {
        stage="OWNER_STATE";
        const o=await execute(q,"select owner_id from sync_owner_state where owner_id=$1 for update nowait",[cap.owner]);
        assert.equal(o.rows.length,1);
      }
      stage="PARENT_CHALLENGE";
      let p;
      try {
        p=(await execute(q,"select grant_lab.challenge($1,$2,$3,$4) as p",
          [cap.operation,cap.id,cap.owner,cap.revision])).rows[0].p;
      } catch(e) {
        parentLock=native(e)==="55P03"?"REJECTED_CONFLICT":"LIFECYCLE_REJECTED";
        throw e;
      }
      parentLock="ACQUIRED";
      assert.equal(p.target,cap.id); assert.equal(p.operation,cap.operation);
      assert.equal(p.authority,cap.operation===OWNER?"LOCAL_OWNER_ADMISSION":"LOCAL_RETENTION_ADMISSION");
      assert.equal(p.transaction,identity.tx); assert.equal(p.backend,String(identity.pid));
      nonceFingerprint=crypto.createHash("sha256").update(p.nonce).digest("hex");
      // cap comes only from one of the two private admissions below.
      const tag=crypto.createHmac("sha256",key).update(canonical(p)).digest();
      grants++; grant="ISSUED"; stage="PROTECTED_CHILDREN";
      await phase("GRANTED",{target:cap.id,operation:cap.operation,identity,grants,parentLock},
        Boolean(control.pauseAfterGrant));
      await execute(q,"select set_config('rahal.foundation_purge','on',true),set_config('rahal.component_cleanup','on',true)");
      await execute(q,`insert into private_object_cleanup_jobs(id,object_path,owner_scope,object_type,reason)
        values($1,$2,$3,'MOTORCYCLE_ATTACHMENT',$4)`,[cap.id,`/objects/private/${cap.id}`,cap.owner,
        cap.operation===OWNER?"GARAGE_PERMANENT_PURGE":"GARAGE_RETENTION_PURGE"]);
      try {
        consumed=(await execute(q,"select grant_lab.consume($1::jsonb,$2::bytea,$3) as result",
          [JSON.stringify(p),tag,cap.operation])).rows[0].result;
      } finally {tag.fill(0);}
      assert.equal(consumed.effective_role,"grant_lab_owner");
      assert.equal(consumed.snapshots,2); assert.equal(consumed.categories,2);
      grant="ACCEPTED"; stage="TEARDOWN";
      await execute(q,"delete from maintenance_records where motorcycle_id=$1",[cap.id]);
      await execute(q,"delete from motorcycle_history_events where motorcycle_id=$1",[cap.id]);
      await execute(q,"delete from motorcycle_ownerships where motorcycle_id=$1",[cap.id]);
      const deleted=await execute(q,`delete from motorcycles where id=$1 and owner_id=$2
        and deleted_at is not null and ($3::integer is null or revision=$3::integer) returning id`,
        [cap.id,cap.owner,cap.revision]);
      assert.equal(deleted.rows.length,1);
      if(control.rollback) throw new Error("Intentional rejection");
      callbackReturned=true;
      return consumed;
    });
    outcome={kind:"COMMITTED",terminal:"COMMIT_CONFIRMED",disposition:"RELEASED_CLEAN",value};
  } catch(e) {
    if(e.code==="ERR_ASSERTION") throw e;
    if(e instanceof D1TransactionInfrastructureError) outcome={
      kind:"UNKNOWN",terminal:e.outcome,disposition:e.disposition,executorPhase:e.phase,
    };
    else outcome={kind:"ROLLED_BACK",terminal:"ROLLBACK_CONFIRMED",disposition:"RELEASED_CLEAN",
      sqlstate:native(e)??null,domainRejection:native(e)?undefined:e.constructor.name};
  }
  if(control.ackLoss) assert.equal(faultUsed,true);
  return {target:cap.id,operation:cap.operation,...outcome,identity,stage,parentLock,grants,grant,
    callbackReturned,nonceFingerprint,observedNativeTerminal:observedNativeTerminal??null,
    nativeTerminalObservation:"Test shim sees native driver ACK; executor may not",
    protectedRole:consumed?.effective_role??"grant_lab_owner",
    protectedRoleEvidence:consumed?"OBSERVED_RETURN_VALUE":"INFERRED_FROM_VERIFIED_SECURITY_DEFINER_CATALOG"};
}
async function run(message) {
  assert(initialized&&!used); used=true;
  const controls=message.controls??{};
  const processIdentity={pid:process.pid,execution:crypto.randomUUID(),priorAdmissionMemory:false,holdMap:false};
  try {
    let results=[],scanIdentity;
    if(message.action==="owner") {
      // Private, fixed authenticated-session fixture; no request owner ID used.
      if(message.confirmation!=="DELETE"||!Number.isInteger(message.expectedRevision)||message.expectedRevision<1) {
        results=[{target:message.target,operation:OWNER,kind:"ADMISSION_DENIED",terminal:"NOT_STARTED",
          parentLock:"NOT_ATTEMPTED",grants:0,grant:"WITHHELD",callerRole:"NO_DATABASE_TRANSACTION"}];
      } else results=[await candidate(Object.freeze({operation:OWNER,id:message.target,
        owner:"rs-owner",revision:message.expectedRevision}),controls)];
    } else {
      assert(["timer","get"].includes(message.action));
      scanIdentity=(await pool.query("select current_user as role,pg_backend_pid() as pid")).rows[0];
      assert.equal(scanIdentity.role,"qual_app");
      const candidates=(await pool.query(`select id,owner_id,current_user as caller_role from motorcycles
        where deleted_at is not null and purge_at is not null and purge_at<=now()
        order by purge_at,id limit 100`)).rows;
      await phase("SCANNED",{candidates:candidates.map(c=>c.id),scanIdentity},Boolean(controls.pauseAfterScan));
      for(const c of candidates) {
        assert.equal(c.caller_role,"qual_app");
        const result=await candidate(Object.freeze({operation:RETENTION,id:c.id,owner:c.owner_id,revision:null}),controls);
        results.push(result);
        if(result.kind!=="COMMITTED") break; // Yield; no automatic retry or next-candidate continuation on failure.
      }
    }
    await pool.end(); key.fill(0);
    await send({type:"result",processIdentity,action:message.action,results,scanIdentity,globalSelection:message.action!=="owner",
      triggeringGetIdentityUsed:false,keyZeroed:true,automaticRetries:0,
      priorCallerSuccessClaimed:false,authentication:"TEST_ONLY"});
  } catch(error) {
    await pool.end().catch(()=>{}); key?.fill(0);
    await send({type:"error",code:error.code??error.constructor.name,native:native(error),
      operator:error.operator,assertion:error.code==="ERR_ASSERTION"?error.message:undefined});
  }
}
process.on("message",message=>{
  if(message.type==="init") {
    assert(!initialized);
    assert.equal(message.config.database,"phase2_test_qualification");
    assert.equal(message.config.user,"qual_app");
    assert(/^\/tmp\/rhp-[A-Za-z0-9]+$/.test(message.config.host));
    key=Buffer.from(message.key,"base64"); assert.equal(key.length,32);
    pool=new Pool({...message.config,port:5432,ssl:false,max:1,
      application_name:"restart-purge-worker",connectionTimeoutMillis:2000,statement_timeout:2500});
    pool.on("error",()=>{}); // No new admission; connection owner still determines outcome.
    initialized=true; void send({type:"ready",pid:process.pid});
  } else if(message.type==="run") void run(message);
  else if(message.type==="resume") {const resolve=resume;resume=undefined;resolve?.();}
  else if(message.type==="close") {
    key?.fill(0);
    void (pool?.end().catch(()=>{})??Promise.resolve()).finally(()=>process.disconnect());
  }
});
