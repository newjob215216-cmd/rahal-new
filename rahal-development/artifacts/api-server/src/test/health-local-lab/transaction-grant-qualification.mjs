// One disposable native run. Keys/tags/nonces never appear in reports or files.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import { fork } from "node:child_process";
import { fileURLToPath } from "node:url";
import { fixed } from "./grant-codec.mjs";

const target = fixed.target, sentinel = "tx-grant-purge-sentinel";
const marker = "rahal.allow_health_snapshot_purge";
const invoke = "select grant_lab.consume($1::jsonb,$2::bytea) as result";
const sanitize = text => String(text ?? "").replace(/s_[a-f0-9]{48,64}/g,"s_[redacted]");

function startIssuer(cleanEnv) {
  const child = fork(fileURLToPath(new URL("./grant-issuer.mjs",import.meta.url)),[],{
    env:cleanEnv,execArgv:[],stdio:["ignore","ignore","ignore","ipc"],
  });
  let sequence = 0, exit;
  const exited = new Promise(resolve => child.once("exit",(code,signal) => { exit={code,signal}; resolve(exit); }));
  const request = (type,data={}) => new Promise((resolve,reject) => {
    const id=++sequence;
    const finish = (error,result) => {
      clearTimeout(timer); child.off("message",receive); child.off("exit",died);
      error ? reject(error) : resolve(result);
    };
    const receive = message => { if(message.id===id) finish(message.ok?null:new Error("Issuer policy denied"),message); };
    const died = () => finish(new Error("Isolated issuer stopped unexpectedly"));
    const timer=setTimeout(() => finish(new Error("Issuer response deadline exceeded; no retry")),5000);
    child.on("message",receive); child.once("exit",died);
    child.send({id,type,...data},error => { if(error) finish(new Error("Issuer IPC failed; no retry")); });
  });
  return {
    init: key => request("init",{key:key.toString("base64")}),
    sign: async grant => Buffer.from((await request("sign",{grant})).tag,"base64"),
    close: async () => {
      if(!exit && child.connected) await request("close").catch(() => undefined);
      if(!exit) {
        const timer=setTimeout(() => child.kill("SIGTERM"),2000);
        await exited; clearTimeout(timer);
      }
      assert.equal(exit.code,0,"Issuer cleanup did not exit cleanly");
      return {stopped:true,exitCode:exit.code};
    },
  };
}

export async function qualifyTransactionGrant({admin,connect,database,adminUser,appUser,appPassword,cleanEnv,report}) {
  assert.equal(database,"phase2_test_qualification");
  assert.equal(adminUser,"lab_admin"); assert.equal(appUser,"qual_app");
  assert.equal((await admin.query("show server_version_num")).rows[0].server_version_num,"170011");
  try {
    await admin.query("create schema grant_crypto");
    await admin.query("create extension pgcrypto with schema grant_crypto");
    const ext=(await admin.query("select extversion from pg_extension where extname='pgcrypto'")).rows[0];
    const vector=(await admin.query(`select pg_catalog.encode(grant_crypto.hmac(
      pg_catalog.convert_to('Hi There','UTF8'),pg_catalog.decode(pg_catalog.repeat('0b',20),'hex'),'sha256'),'hex') as tag`)).rows[0];
    assert.equal(vector.tag,"b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7");
    report("grant_verifier",{available:true,extension:"pgcrypto",version:ext.extversion,
      scheme:"HMAC-SHA-256 (symmetric authentication tag, not an asymmetric digital signature)",
      rfc4231KnownAnswerPassed:true,packageChanged:false});
  } catch(error) {
    report("grant_verifier",{available:false,sqlstate:error.code,message:sanitize(error.message)});
    throw new Error("BLOCKED — supported verifier could not be loaded/qualified");
  }
  const guardBefore=(await admin.query(`select pg_get_functiondef(
    'public.reject_health_snapshot_mutation()'::regprocedure) as definition,
    (select tgenabled::text from pg_trigger where tgrelid='public.health_snapshots'::regclass
    and tgname='health_snapshots_immutable') as enabled`)).rows[0];
  assert.equal(guardBefore.enabled,"O");
  await admin.query(fs.readFileSync(new URL("./transaction-grant.sql",import.meta.url),"utf8"));
  const key=crypto.randomBytes(32), issuer=startIssuer(cleanEnv);
  try {
    await admin.query("insert into grant_lab.verification_key values('v1',$1::bytea)",[key]);
    await issuer.init(key); key.fill(0);
    await admin.query("begin");
    await admin.query("insert into public.rahal_users(id,email) values('tx-grant-owner','tx-grant@example.invalid')");
    await admin.query(`insert into public.motorcycles(id,owner_id,rahal_motorcycle_id,manufacturer,model,model_year)
      values('tx-grant-bike','tx-grant-owner',$1,'LAB','SYNTHETIC',2026)`,[`RAHAL-MC-${"C".repeat(32)}`]);
    await admin.query(`insert into public.motorcycle_ownerships(id,motorcycle_id,owner_id,started_at)
      values('tx-grant-epoch','tx-grant-bike','tx-grant-owner','2026-01-01T00:00:00Z')`);
    for(const id of [target,sentinel]) await admin.query(`insert into public.health_snapshots
      (id,motorcycle_id,ownership_epoch,ownership_started_at,calculation_version,input_fingerprint,
      calculated_at,overall_status,evidence_coverage,confidence)
      values($1,'tx-grant-bike','tx-grant-epoch','2026-01-01T00:00:00Z','9.0.0',$2,
      '2026-01-01T00:00:00Z','INSUFFICIENT_EVIDENCE',0,0)`,
    [id,crypto.createHash("sha256").update(id).digest("hex")]);
    assert.equal((await admin.query("commit")).command,"COMMIT");
    const a=await connect(appUser,database,appPassword), b=await connect(appUser,database,appPassword);
    const observe=async () => (await admin.query(
      "select id from public.health_snapshots where id=any($1::text[]) order by id",[[target,sentinel]])).rows.map(r=>r.id);
    const intact=async () => assert.deepEqual(await observe(),[sentinel,target]);
    const identity=(await a.query("select current_user,session_user,pg_backend_pid() as pid")).rows[0];
    assert.equal(identity.current_user,appUser); assert.equal(identity.session_user,appUser);
    const otherPid=(await b.query("select pg_backend_pid() as pid")).rows[0].pid;
    assert.notEqual(identity.pid,otherPid);
    const roles=(await admin.query(`select rolname,rolcanlogin,rolsuper,rolinherit,rolcreatedb,rolcreaterole,
      rolbypassrls,rolreplication,
      has_table_privilege(oid,'public.health_snapshots','DELETE') as delete_snapshot,
      has_table_privilege(oid,'public.health_snapshots','UPDATE') as update_snapshot,
      has_table_privilege(oid,'public.health_snapshots','TRUNCATE') as truncate_snapshot,
      has_table_privilege(oid,'grant_lab.verification_key','SELECT') as read_key,
      has_table_privilege(oid,'grant_lab.verification_key','UPDATE') as change_key
      from pg_roles where rolname in ('qual_app','grant_lab_owner') order by rolname`)).rows;
    assert.equal(roles.length,2);
    for(const r of roles) {
      assert(!r.rolsuper&&!r.rolinherit&&!r.rolcreatedb&&!r.rolcreaterole&&!r.rolbypassrls&&!r.rolreplication);
      assert(!r.update_snapshot&&!r.truncate_snapshot&&!r.change_key);
      assert.equal(r.delete_snapshot,r.rolname==="grant_lab_owner");
      assert.equal(r.read_key,r.rolname==="grant_lab_owner");
      assert.equal(r.rolcanlogin,r.rolname===appUser);
    }
    const routines=(await admin.query(`select p.proname,p.prosecdef,p.proconfig,
      pg_get_userbyid(p.proowner) as owner,
      has_function_privilege('qual_app',p.oid,'EXECUTE') as ordinary_execute,
      exists(select 1 from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x
        where x.grantee=0 and x.privilege_type='EXECUTE') as public_execute
      from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname='grant_lab' order by p.proname`)).rows;
    assert.equal(routines.length,3);
    for(const r of routines) {
      assert.equal(r.owner,"grant_lab_owner"); assert(!r.public_execute);
      assert.deepEqual(r.proconfig,["search_path=pg_catalog, pg_temp"]);
      assert.equal(r.ordinary_execute,r.proname!=="canonical");
      assert.equal(r.prosecdef,r.proname!=="canonical");
    }
    report("grant_setup",{roles,routines,identity,secondBackend:otherPid,fixtureIds:[target,sentinel],
      representation:"8 fixed-order UTF-8 fields, each prefixed by ASCII decimal byte length and colon",
      fields:["version","operation","target","authority","transaction","backend","nonce","invoker"],
      nonceBytes:32,tagBytes:32,issuerIsolation:"separate sanitized IPC-only process",
      secretValuesReported:false,productIssuerAuthentication:"NOT IMPLEMENTED",
      consumption:"private per-challenge sequence; advances survive savepoint rollback; no global gate"});
    const challenge=async client => {
      const p=(await client.query("select grant_lab.challenge() as challenge")).rows[0].challenge;
      assert(Object.entries(fixed).every(([f,v])=>p[f]===v));
      return p;
    };
    const submit=(client,p,tag)=>client.query(invoke,[JSON.stringify(p),tag]);
    const markerOn=async client => assert.equal((await client.query(
      "select pg_catalog.set_config($1,'on',true) as value",[marker])).rows[0].value,"on");
    const rejected=async (label,client,operation,expected="42501",extra={}) => {
      let error;
      try { await operation(); } catch(e) { error=e; }
      assert.equal(error?.code,expected,`Unexpected result: ${label}`);
      let aborted;
      try { await client.query("select 1"); } catch(e) { aborted=e.code; }
      assert.equal(aborted,"25P02");
      assert.equal((await client.query("rollback")).command,"ROLLBACK");
      await intact();
      const definerCall=extra.operation?.includes("grant_lab.consume(");
      report("grant_case",{case:label,callerRole:appUser,
        effectiveRole:definerCall?"grant_lab_owner":appUser,
        executionMode:definerCall?"SECURITY DEFINER":"caller privileges",sqlstate:error.code,
        message:sanitize(error.message),abortedSqlstate:aborted,terminal:"ROLLBACK_ACKNOWLEDGED",
        committedRows:await observe(),...extra});
    };
    const invalid=async (label,mutate,resign=false) => {
      await a.query("begin");
      const original=await challenge(a),p=structuredClone(original);
      let tag=await issuer.sign(original);
      mutate(p,tag);
      if(resign) tag=await issuer.sign(p);
      await rejected(label,a,()=>submit(a,p,tag),"42501",{operation:invoke,
        cryptographicContextControl:resign?"valid MAC on intentionally wrong context":"modified payload or signature"});
    };
    await invalid("forged signature",(_p,t)=>{t[0]^=1;});
    await invalid("modified target",p=>{p.target=sentinel;});
    await invalid("modified operation",p=>{p.operation="PUBLISH_HEALTH";});
    await invalid("modified authority class",p=>{p.authority="CLERK_OR_OPERATOR";});
    await invalid("modified representation version",p=>{p.version="rahal-local-purge-grant-v2";});
    await invalid("modified nonce",p=>{p.nonce=(p.nonce[0]==="a"?"b":"a")+p.nonce.slice(1);});
    await invalid("valid MAC with wrong nonce",p=>{p.nonce=(p.nonce[0]==="a"?"b":"a")+p.nonce.slice(1);},true);
    await invalid("valid MAC with wrong backend",p=>{p.backend=String(otherPid);},true);

    await a.query("begin");
    const earlier=await challenge(a),earlierTag=await issuer.sign(earlier);
    assert.equal((await a.query("commit")).command,"COMMIT");
    await a.query("begin");
    const current=await challenge(a);
    assert.notEqual(current.transaction,earlier.transaction);
    assert.notEqual(current.nonce,earlier.nonce);
    await rejected("grant from a different transaction",a,()=>submit(a,earlier,earlierTag),"42501",
      {operation:invoke,sourceTransactionTerminal:"COMMIT_ACKNOWLEDGED",freshTransactionAndNonceDiffer:true});
    await a.query("begin");
    const fromA=await challenge(a),fromATag=await issuer.sign(fromA);
    await b.query("begin"); await challenge(b);
    await rejected("cross-backend grant replay",b,()=>submit(b,fromA,fromATag),"42501",{operation:invoke});
    assert.equal((await a.query("rollback")).command,"ROLLBACK");
    report("grant_source_transaction",{case:"cross-backend grant replay",effectiveRole:appUser,
      terminal:"ROLLBACK_ACKNOWLEDGED",committedRows:await observe()});

    for(const [label,sql] of [
      ["direct DELETE with caller marker","delete from public.health_snapshots where id=$1"],
      ["direct UPDATE with caller marker","update public.health_snapshots set overall_score=99 where id=$1"],
    ]) {
      await a.query("begin"); await markerOn(a);
      await rejected(label,a,()=>a.query(sql,[target]),"42501",{operation:sql});
    }
    for(const [label,sql,params,code] of [
      ["direct TRUNCATE with caller marker","truncate public.health_snapshots",[],"42501"],
      ["switch to grant owner","set role grant_lab_owner",[],"42501"],
      ["switch to bootstrap","set role lab_admin",[],"42501"],
      ["forge session authority","set session authorization lab_admin",[],"42501"],
      ["direct trigger function","select public.reject_health_snapshot_mutation()",[],"0A000"],
      ["read verification key","select key_bytes from grant_lab.verification_key",[],"42501"],
      ["change verification key","update grant_lab.verification_key set key_bytes=decode(repeat('00',32),'hex')",[],"42501"],
      ["forge challenge state","update grant_lab.challenge_state set nonce=repeat('0',64)",[],"42501"],
      ["call ungranted helper","select grant_lab.canonical('{}'::jsonb)",[],"42501"],
      ["call crypto helper directly","select grant_crypto.hmac('x'::bytea,'y'::bytea,'sha256')",[],"42501"],
      ["missing grant despite marker","select grant_lab.consume(null,null)",[],"42501"],
    ]) {
      await a.query("begin"); await markerOn(a);
      await rejected(label,a,()=>a.query(sql,params),code,{operation:sql});
    }
    await a.query("begin");
    const resetChallenge=await challenge(a);
    await rejected("reset private consumption sequence",a,()=>a.query("select setval($1::regclass,1,false)",
      [`grant_lab.s_${resetChallenge.nonce.slice(0,48)}`]),"42501",{operation:"select setval($1::regclass,1,false)"});

    for(const savepointRollback of [false,true]) {
      await a.query("begin");
      const p=await challenge(a),tag=await issuer.sign(p);
      if(savepointRollback) await a.query("savepoint before_consumption");
      const result=(await submit(a,p,tag)).rows[0].result;
      assert.equal(result.deleted_id,target); assert.equal(result.effective_role,"grant_lab_owner");
      await intact(); // Independent observer sees committed state, not uncommitted deletion.
      if(savepointRollback) await a.query("rollback to savepoint before_consumption");
      await rejected(savepointRollback?"reuse after savepoint rollback":"reuse of consumed grant",
        a,()=>submit(a,p,tag),"42501",{operation:invoke,
          firstInvocation:"accepted; independently observed uncommitted deletion not published",
          explicitSavepointRollback:savepointRollback});
    }
    for(const terminal of ["rollback","commit"]) {
      await a.query("begin");
      const p=await challenge(a),tag=await issuer.sign(p);
      await markerOn(a); // Marker is supplied by the caller, but valid MAC/bindings are still required.
      const result=(await submit(a,p,tag)).rows[0].result;
      assert.equal(result.deleted_id,target); assert.equal(result.effective_role,"grant_lab_owner");
      assert.equal(result.transaction,p.transaction); assert.equal(result.backend,p.backend);
      await intact();
      assert.equal((await a.query(terminal)).command,terminal.toUpperCase());
      assert.notEqual((await a.query("select current_setting($1,true) as value",[marker])).rows[0].value,"on");
      assert.deepEqual(await observe(),terminal==="rollback"?[sentinel,target]:[sentinel]);
      report("grant_case",{case:`legitimate grant with ${terminal}`,callerRole:appUser,effectiveRole:result.effective_role,
        functionEffectiveRole:result.effective_role,operation:invoke,sqlstate:"00000",
        sqlstateMeaning:"normal completion, no error raised",terminal:`${terminal.toUpperCase()}_ACKNOWLEDGED`,
        committedRows:await observe(),issuerAuthority:fixed.authority,
        markerClearedAfterTerminal:true,productAuthenticationEstablished:false});
    }
    const guardAfter=(await admin.query(`select pg_get_functiondef(
      'public.reject_health_snapshot_mutation()'::regprocedure) as definition,
      (select tgenabled::text from pg_trigger where tgrelid='public.health_snapshots'::regclass
      and tgname='health_snapshots_immutable') as enabled`)).rows[0];
    assert.deepEqual(guardAfter,guardBefore);
    const alternatives=(await admin.query(`select n.nspname,p.proname from pg_proc p
      join pg_namespace n on n.oid=p.pronamespace where n.nspname !~ '^pg_'
      and n.nspname<>'information_schema' and has_function_privilege('qual_app',p.oid,'EXECUTE')
      and (p.prosecdef or p.prosrc ~ 'health_snapshots|health_category_results|allow_health_snapshot_purge')
      order by n.nspname,p.proname`)).rows;
    assert.deepEqual(alternatives.map(r=>`${r.nspname}.${r.proname}`),
      ["grant_lab.challenge","grant_lab.consume","public.reject_health_snapshot_mutation"]);
    report("grant_final",{verdict:"PASS — TRANSACTION-BOUND GRANT PROTOTYPED",
      alternatives,originalTriggerUnchangedAndEnabled:true,consumptionSurvivesSavepointRollback:true,
      secretValuesReported:false,productionAuthorization:"NOT IMPLEMENTED",
      experimentalIssuerPolicy:"fixed operation/target/authority/role only; not real product authentication",
      wrongContextMACs:"intentional adversarial issuer controls, not production authentication assertions",
      automaticRetries:0,unknownOutcomeResumptionImplemented:false,
      original79TestsAnd11Failures:"UNCHANGED",h4:"OPEN",healthV9:"OPEN",h0ThroughH20:"UNCHANGED"});
  } finally {
    key.fill(0);
    report("grant_issuer_cleanup",await issuer.close());
  }
}
