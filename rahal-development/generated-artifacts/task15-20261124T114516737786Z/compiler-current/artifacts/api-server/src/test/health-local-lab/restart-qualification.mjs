import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import { canonical } from "./grant-codec.mjs";
import { fixture,startActor } from "./restart-fixture.mjs";

export async function qualifyRestart(config) {
  const {admin,connect,database,appUser,appPassword,report}=config;
  assert.equal((await admin.query("show server_version_num")).rows[0].server_version_num,"170011");
  const prior=()=>Object.fromEntries(fs.readdirSync(new URL(".",import.meta.url))
    .filter(n=>n.startsWith("workflow-")).sort().map(n=>[n,crypto.createHash("sha256")
      .update(fs.readFileSync(new URL(n,import.meta.url))).digest("hex")]));
  const previous=prior();
  assert.equal(previous["workflow-qualified.log"],"2a93b5d5dac81c64affd4994b171f8801eb631cf80f7ba1d79746a5c1573c10b");
  const metadata=async()=>(await admin.query(`select 'trigger' as kind,c.relname as relation,t.tgname as name,
    t.tgenabled::text as enabled,pg_get_triggerdef(t.oid) as definition,pg_get_functiondef(t.tgfoid) as function
    from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
    where not t.tgisinternal and n.nspname='public'
    union all select 'constraint',conrelid::regclass::text,conname,'',pg_get_constraintdef(oid),''
    from pg_constraint where connamespace='public'::regnamespace order by kind,relation,name`)).rows;
  const before=await metadata(),key=crypto.randomBytes(32),actors=new Set(),caseNames=[];
  const f=fixture(admin),sessions=[];
  const raw=async()=>{const c=await connect(appUser,database,appPassword);sessions.push(c);return c;};
  const launch=async message=>{
    const actor=startActor({...config,key},actors);await actor.ready;
    return {actor,pending:actor.run(message)};
  };
  const finish=async started=>{
    let output;
    try {output=await started.pending;} finally {await started.actor.stop();}
    assert.equal(output.processIdentity.pid,started.actor.pid);
    assert.equal(output.processIdentity.holdMap,false);assert.equal(output.automaticRetries,0);
    assert.equal(output.priorCallerSuccessClaimed,false);
    return output;
  };
  const owner=(id,controls={},expectedRevision=1)=>({
    action:"owner",target:id,confirmation:"DELETE",expectedRevision,controls,
  });
  const invoke=async msg=>finish(await launch(msg));
  const record=async(name,id,output,extra={})=>{
    const backends=[];
    for(const r of output.results) if(r.identity) {
      const observed=await f.backend(r.identity.pid);
      assert.equal(observed,null,"Finished actor backend still present");
      backends.push({pid:r.identity.pid,afterActorStopped:observed});
    }
    if(output.scanIdentity) {
      assert.equal(await f.backend(output.scanIdentity.pid),null);
      backends.push({pid:output.scanIdentity.pid,globalScanAfterActorStopped:null});
    }
    caseNames.push(name);
    report("restart_case",{case:name,target:id,callerRole:"qual_app",
      ...output,backends,committedState:await f.state(id),...extra,
      classification:{outcome:"OBSERVED",acceptedDefinerRole:"OBSERVED_RETURN_VALUE",
        rejectedDefinerRole:"INFERRED_FROM_CATALOG",universalWriterSafety:"UNRESOLVED"}});
  };
  const result=out=>{assert.equal(out.results.length,1);return out.results[0];};
  const protectedOld=async id=>{
    const c=await raw();await c.query("begin");
    const p=(await c.query("select grant_lab.challenge('RETENTION_EXPIRED',$1,'rs-owner',null) as p",[id])).rows[0].p;
    const tag=crypto.createHmac("sha256",key).update(canonical(p)).digest();
    try {
      const applied=(await c.query("select grant_lab.consume($1::jsonb,$2::bytea,'RETENTION_EXPIRED') as result",
        [JSON.stringify(p),tag])).rows[0].result;
      assert.equal(applied.snapshots,2);assert.equal(applied.categories,2);
    } finally {tag.fill(0);}
    return {client:c,pid:c.processID,tx:p.transaction};
  };
  try {
    await admin.query("create schema grant_crypto;create extension pgcrypto with schema grant_crypto");
    await admin.query(fs.readFileSync(new URL("./transaction-grant.sql",import.meta.url),"utf8"));
    await admin.query(fs.readFileSync(new URL("./workflow-grant.sql",import.meta.url),"utf8"));
    // Extend ONLY the disposable ordinary writer's capabilities for actual-table
    // teardown and FK/child-writer controls. Public trigger definitions unchanged.
    await admin.query(`grant delete,insert on maintenance_records to qual_app;
      grant update(description) on motorcycle_history_events to qual_app`);
    await admin.query("insert into grant_lab.verification_key values('v1',$1)",[key]);
    await admin.query(`insert into rahal_users(id,email) values
      ('rs-owner','rs-owner@example.invalid'),('rs-stranger','rs-stranger@example.invalid');
      insert into sync_owner_state(owner_id,clear_epoch) values('rs-owner',0),('rs-stranger',0)`);
    const routines=(await admin.query(`select p.proname,p.prosecdef,p.proconfig,
      pg_get_userbyid(p.proowner) as owner from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname='grant_lab' and p.proname in('challenge','consume') order by p.proname`)).rows;
    assert.equal(routines.length,2);
    for(const p of routines) {
      assert.equal(p.owner,"grant_lab_owner");assert.equal(p.prosecdef,true);
      assert.deepEqual(p.proconfig,["search_path=pg_catalog, pg_temp"]);
    }
    report("restart_setup",{postgres:"17.11",routines,previousEvidence:previous,
      holdMap:false,durableHoldTable:false,newAuthorityPersistence:false,
      reusedState:"Only existing baseline grant challenge/key/consumption utilities",
      trustRoot:"Selected API server modelled by private process-local test admissions",
      authentication:"TEST_ONLY; neither real Clerk nor deployed dispatcher",
      acknowledgementFault:"Native driver terminal result suppressed before unchanged executor observes it",
      localLockTimeoutMs:150,oldApplicationMemoryLossModel:"Fresh OS processes; independent predecessor backend deliberately retained"});
    const sentinel=await f.seed(false,true),sentinelBefore=await f.state(sentinel);

    // A + D: old transaction is observably alive, with uncommitted Health
    // effects. Every new invocation is a different process without old memory.
    {
      const id=await f.seed(true),old=await protectedOld(id);
      try {
        for(const action of ["owner","timer","get"]) {
          const out=await invoke(action==="owner"?owner(id):{action,triggeringIdentity:"rs-stranger"});
          const r=result(out);
          assert.equal(r.kind,"ROLLED_BACK");assert.equal(r.sqlstate,"55P03");
          assert.equal(r.parentLock,"REJECTED_CONFLICT");assert.equal(r.grants,0);
          const oldState=await f.backend(old.pid);
          assert.equal(oldState.state,"idle in transaction");assert.equal(oldState.backend_xid,old.tx);
          await f.intact(id);
          await record(`A/D active predecessor rejects fresh ${action}`,id,out,{
            predecessor:oldState,lockObservation:await f.locks([old.pid]),applicationStateReused:false});
        }
      } finally {assert.equal((await old.client.query("rollback")).command,"ROLLBACK");await old.client.end();}
      await f.intact(id);
      // Explicit fixture isolation, NOT an operation retry or reconciliation.
      await admin.query("update motorcycles set purge_at='2099-01-01' where id=$1",[id]);
    }

    // B + D: execute a full purge, suppress the terminal ACK, then start
    // completely new callers. No hold or explicit previous-backend probe gates them.
    for(const originalAction of ["owner","timer"]) {
      const id=await f.seed(true),out=await invoke(originalAction==="owner"
        ?owner(id,{ackLoss:"COMMIT"}):{action:"timer",controls:{ackLoss:"COMMIT"}});
      assert.equal(result(out).kind,"UNKNOWN");assert.equal(result(out).terminal,"COMMIT_UNKNOWN");
      await f.gone(id);await record(`B unknown commit from ${originalAction}`,id,out);
      for(const action of ["owner","timer","get"]) {
        const later=await invoke(action==="owner"?owner(id):{action,triggeringIdentity:"rs-stranger"});
        if(action==="owner") {assert.equal(result(later).sqlstate,"42501");assert.equal(result(later).grants,0);}
        else assert.equal(later.results.length,0);
        await f.gone(id);await record(`B/D fresh ${action} after ${originalAction} unknown commit`,id,later);
      }
    }

    // C + D: new requests after an uncertain rollback can independently acquire
    // and validate. They never resume the old actor or use its grant.
    for(const action of ["owner","timer","get"]) {
      const id=await f.seed(true),out=await invoke(owner(id,{ackLoss:"ROLLBACK",rollback:true}));
      const previousResult=result(out);
      assert.equal(previousResult.kind,"UNKNOWN");assert.equal(previousResult.terminal,"TERMINATION_UNPROVEN");
      await f.intact(id);await record(`C unknown rollback before independent ${action}`,id,out);
      const later=await invoke(action==="owner"?owner(id):{action,triggeringIdentity:"rs-stranger"});
      const next=result(later);
      assert.equal(next.kind,"COMMITTED");assert.equal(next.parentLock,"ACQUIRED");assert.equal(next.grants,1);
      assert.notEqual(next.identity.tx,previousResult.identity.tx);
      assert.notEqual(next.identity.pid,previousResult.identity.pid);
      assert.notEqual(next.nonceFingerprint,previousResult.nonceFingerprint);
      assert.notEqual(later.processIdentity.pid,out.processIdentity.pid);
      await f.gone(id);await record(`C/D separate ${action} after unknown rollback`,id,later);
    }
    for(const mutation of ["revision","owner","expiry"]) {
      const id=await f.seed(true),old=await invoke(owner(id,{ackLoss:"ROLLBACK",rollback:true}));
      assert.equal(result(old).kind,"UNKNOWN");await f.intact(id);
      await record(`C unknown rollback before ${mutation} changes`,id,old);
      let later;
      if(mutation==="expiry") {
        const started=await launch({action:"get",controls:{pauseAfterScan:true}});
        try {
          assert((await started.actor.phase("SCANNED")).candidates.includes(id));
          await admin.query("update motorcycles set purge_at='2099-01-01' where id=$1",[id]);
        } finally {started.actor.resume();}
        later=await finish(started);
      } else {
        await admin.query(mutation==="revision"
          ?"update motorcycles set revision=2,purge_at='2099-01-01' where id=$1"
          :"update motorcycles set owner_id='rs-stranger',purge_at='2099-01-01' where id=$1",[id]);
        later=await invoke(owner(id));
      }
      const r=result(later);
      assert.equal(r.kind,"ROLLED_BACK");assert.equal(r.sqlstate,"42501");assert.equal(r.grants,0);
      const observed=await f.state(id);
      assert.equal(observed.parents,1);assert.equal(observed.snapshots,2);assert.equal(observed.categories,2);
      assert.equal(observed.cleanup,0);assert.equal(observed.history,1);assert.equal(observed.maintenance,1);
      await record(`C fresh ${mutation} revalidation rejects after unknown rollback`,id,later);
    }

    // E: restore committed between a global scan and protected admission.
    {
      const id=await f.seed(true),started=await launch({action:"get",controls:{pauseAfterScan:true}});
      try {
        const scanned=await started.actor.phase("SCANNED");assert(scanned.candidates.includes(id));
        const restore=await raw();
        await restore.query("begin");
        await restore.query("select owner_id from sync_owner_state where owner_id='rs-owner' for update");
        await restore.query("update motorcycles set deleted_at=null,purge_at=null,revision=revision+1 where id=$1",[id]);
        assert.equal((await restore.query("commit")).command,"COMMIT");await restore.end();
      } finally {started.actor.resume();}
      const out=await finish(started),r=result(out);
      assert.equal(r.kind,"ROLLED_BACK");assert.equal(r.sqlstate,"42501");assert.equal(r.grants,0);
      const observed=await f.state(id);
      assert.equal(observed.tombstoned,false);assert.equal(observed.revision,2);
      assert.equal(observed.snapshots,2);assert.equal(observed.cleanup,0);
      await record("E restore wins after scan; fresh lifecycle revalidation rejects",id,out);
    }
    // E: purge owns the parent; an ordinary restore prefix waits and yields.
    {
      const id=await f.seed(true),started=await launch({action:"timer",controls:{pauseAfterGrant:true}});
      let writer;
      try {
        const granted=await started.actor.phase("GRANTED");
        writer=await raw();await writer.query("begin");await writer.query("set local lock_timeout='150ms'");
        await writer.query("select owner_id from sync_owner_state where owner_id='rs-owner' for update");
        await assert.rejects(()=>writer.query("update motorcycles set deleted_at=null,purge_at=null,revision=revision+1 where id=$1",[id]),e=>e.code==="55P03");
        const protectedBackend=await f.backend(granted.identity.pid);
        assert.equal(protectedBackend.state,"idle in transaction");
        report("restart_writer",{case:"E ordinary restore blocked by purge",callerRole:"qual_app",
          effectiveRole:"qual_app",sqlstate:"55P03",terminal:(await writer.query("rollback")).command,
          parentProtection:protectedBackend,locks:await f.locks([granted.identity.pid,writer.processID]),
          committedState:await f.state(id),classification:"OBSERVED_LOCAL_BUDGET; NOT_PRODUCTION_TIMEOUT_POLICY"});
      } finally {await writer?.end();started.actor.resume();}
      const out=await finish(started);assert.equal(result(out).kind,"COMMITTED");await f.gone(id);
      await record("E purge wins; failed restore leaves no stale effects",id,out);
    }
    // Current maintenance command's O -> parent-lock prefix cooperates; no child
    // write follows a failed parent lock. This is not a full command-route test.
    {
      const id=await f.seed(true),old=await protectedOld(id),writer=await raw();
      try {
        await writer.query("begin");
        await writer.query("select owner_id from sync_owner_state where owner_id='rs-owner' for update");
        await assert.rejects(()=>writer.query("select id from motorcycles where id=$1 for update nowait",[id]),e=>e.code==="55P03");
        assert.equal((await writer.query("rollback")).command,"ROLLBACK");await f.intact(id);
        report("restart_writer",{case:"Maintenance parent-lock prefix yields",callerRole:"qual_app",effectiveRole:"qual_app",
          sqlstate:"55P03",parentLock:"REJECTED_CONFLICT",grantIssued:false,terminal:"ROLLBACK_CONFIRMED",
          predecessor:await f.backend(old.pid),committedState:await f.state(id),
          classification:"OBSERVED_SQL_PREFIX_NOT_FULL_MAINTENANCE_AUTHORIZATION"});
      } finally {await writer.end();await old.client.query("rollback");await old.client.end();}
      await admin.query("update motorcycles set purge_at='2099-01-01' where id=$1",[id]);
    }

    // FK control on a LIVE parent: no claim that an honest history endpoint
    // admits an expired tombstone. Unchanged child FK columns need not acquire
    // the parent's row protection; a new INSERT does need RI key-share.
    {
      const id=await f.seed(false,true),probe=await raw(),writer=await raw();
      try {
        await probe.query("begin");await probe.query("select id from motorcycles where id=$1 for update nowait",[id]);
        await writer.query("begin");await writer.query("set local lock_timeout='150ms'");
        await writer.query("select owner_id from sync_owner_state where owner_id='rs-owner' for update");
        const seen=(await writer.query("select id from motorcycles where id=$1 and owner_id='rs-owner' and deleted_at is null",[id])).rows;
        assert.equal(seen.length,1);
        const changed=await writer.query("update motorcycle_history_events set description='ordinary child change' where id=$1 returning id",[id]);
        assert.equal(changed.rows.length,1);assert.equal((await writer.query("commit")).command,"COMMIT");
        assert.equal((await f.state(id)).description,"ordinary child change");
        const stillActive=await f.backend(probe.processID);assert.equal(stillActive.state,"idle in transaction");
        await writer.query("begin");await writer.query("set local lock_timeout='150ms'");
        await assert.rejects(()=>writer.query(`insert into maintenance_records(id,motorcycle_id,completed_mileage,completed_at)
          values($1,$2,1,now())`,[`${id}-insert`,id]),e=>e.code==="55P03");
        assert.equal((await writer.query("rollback")).command,"ROLLBACK");
        report("restart_writer",{case:"Existing-child UPDATE bypasses parent; FK INSERT does not",
          callerRole:"qual_app",effectiveRole:"qual_app",parentProbe:stillActive,
          existingChildUpdate:"COMMITTED_WITHOUT_PARENT_LOCK",insertSqlstate:"55P03",
          committedState:await f.state(id),classification:"OBSERVED_FK_MECHANICS; NOT_A_PURGE_ELIGIBLE_HISTORY_ROUTE"});
      } finally {await probe.query("rollback");await probe.end();await writer.end();}
    }

    // Critical mixed-version counterexample LAST. Faithfully model the legacy
    // owner purge's O -> child deletes -> eventual parent DELETE. Restoring its
    // required direct-DELETE capabilities is explicit, local and temporary.
    // If deployment denies these capabilities, the legacy path instead fails;
    // neither admission fencing nor old-transaction drain is established here.
    {
      const id=await f.seed(true),legacy=await raw();
      await admin.query("grant delete on health_snapshots,health_category_results to qual_app");
      const started=await (async()=>{
        await legacy.query("begin");
        await legacy.query("select owner_id from sync_owner_state where owner_id='rs-owner' for update");
        const lifecycle=(await legacy.query("select id,revision,deleted_at from motorcycles where id=$1 and owner_id='rs-owner'",[id])).rows[0];
        assert(lifecycle.deleted_at);assert.equal(lifecycle.revision,1);
        await legacy.query("select set_config('rahal.allow_health_snapshot_purge','on',true)");
        await legacy.query("delete from health_category_results where snapshot_id in(select id from health_snapshots where motorcycle_id=$1)",[id]);
        await legacy.query("delete from health_snapshots where motorcycle_id=$1",[id]);
        return launch({action:"timer",controls:{pauseAfterGrant:true}});
      })();
      let grantPhase,legacyState,afterAdmissionHistoryDelete;
      try {
        grantPhase=await started.actor.phase("GRANTED");
        assert.equal(grantPhase.parentLock,"ACQUIRED");assert.equal(grantPhase.grants,1);
        legacyState=await f.backend(legacy.processID);
        assert.equal(legacyState.state,"idle in transaction");
        // Existing child DELETE has no outgoing FK requirement to lock parent.
        afterAdmissionHistoryDelete=await legacy.query("delete from motorcycle_history_events where motorcycle_id=$1 returning id",[id]);
        assert.equal(afterAdmissionHistoryDelete.rows.length,1);
        await f.intact(id);
        report("restart_bypass",{case:"Legacy writer still changes children after fresh parent admission",
          callerRole:"qual_app",legacyEffectiveRole:"qual_app",newProtectedRole:"grant_lab_owner",
          parentLock:"ACQUIRED_BY_NEW_PROCESS",grantIssued:1,legacyBackend:legacyState,
          newBackend:await f.backend(grantPhase.identity.pid),
          locks:await f.locks([legacy.processID,grantPhase.identity.pid]),
          legacyHealthDeletes:2,legacyHistoryDeleteAfterNewGrant:1,
          committedState:await f.state(id),classification:"OBSERVED_COUNTEREXAMPLE",
          requiredProperty:"No new grant while admitted predecessor can still affect target",
          propertySatisfied:false});
      } finally {started.actor.resume();}
      const out=await finish(started),r=result(out);
      assert.equal(r.kind,"ROLLED_BACK");assert.equal(r.sqlstate,"55P03");
      assert.equal(r.parentLock,"ACQUIRED");assert.equal(r.grants,1);
      await f.intact(id);
      await record("Mixed versions: Health yields but parent admission did not exclude old writer",id,out,{
        securityPropertySatisfied:false,legacyBackendStillActive:await f.backend(legacy.processID)});
      assert.equal((await legacy.query("rollback")).command,"ROLLBACK");await legacy.end();
      await admin.query("revoke delete on health_snapshots,health_category_results from qual_app");
      await f.intact(id);
    }
    // No repair/retry after the counterexample. Preserve blocked verdict.
    assert.deepEqual(await f.state(sentinel),sentinelBefore);
    assert.deepEqual(await metadata(),before);assert.deepEqual(prior(),previous);
    const workerBackends=(await admin.query("select pid from pg_stat_activity where application_name='restart-purge-worker'")).rows;
    assert.deepEqual(workerBackends,[]);
    report("restart_final",{verdict:"BLOCKED — NO COMPLIANT RESTART-SAFE PROTOCOL ESTABLISHED",
      scenarioCaseRecords:caseNames.length,freshWorkerProcesses:actors.size,
      cooperatingProtocolSchedules:"A–E satisfied local assertions without a hold map",
      universalWriterOrdering:false,mixedVersionBypassObserved:true,
      priorEvidenceUnchanged:true,originalTriggersAndConstraintsUnchanged:true,
      noDurableHoldOrReservation:true,automaticRetries:0,
      minimumDecision:"Separately authorize enforced parent-first coverage and old-version admission fence/drain, or separately design another coordination boundary. Neither implemented.",
      h4:"OPEN",healthV9:"OPEN",h0ThroughH20:"UNCHANGED"});
    return {verdict:"BLOCKED"};
  } catch(error) {
    report("restart_failure",{name:error.constructor.name,code:error.code,nativeCode:error.cause?.code,
      constraint:error.constraint,operator:error.operator,
      message:error.code==="ERR_ASSERTION"?(error.assertion??error.message):"Qualification stopped; inspect current stage"});
    throw error;
  } finally {
    const stopped=[];
    for(const actor of actors) stopped.push(await actor.stop());
    for(const c of sessions) {if(c.getTransactionStatus()==="T"||c.getTransactionStatus()==="E") await c.query("rollback").catch(()=>{});await c.end().catch(()=>{});}
    key.fill(0);
    report("restart_cleanup",{workerProcesses:stopped,allWorkersStopped:true,inMemoryKeyZeroed:true,
      keysWrittenToFiles:false,priorEvidenceUnchanged:JSON.stringify(prior())===JSON.stringify(previous)});
  }
}
