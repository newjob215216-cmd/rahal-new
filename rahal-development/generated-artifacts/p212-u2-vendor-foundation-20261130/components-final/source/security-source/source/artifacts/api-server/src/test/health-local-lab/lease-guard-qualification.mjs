import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";

// Deliberately does NOT import application code or inherit database configuration.
export async function qualifyLeaseGuard({admin,database,appUser,appPassword,dir,report}) {
  const { Pool }=createRequire(import.meta.url)("pg");
  const key=crypto.randomBytes(32);
  const pool=new Pool({host:dir,port:5432,database,user:appUser,password:appPassword,
    ssl:false,max:2,connectionTimeoutMillis:2000,statement_timeout:2000,query_timeout:3000});
  const errors=[],held=new Set(),leases=new Map(),issues=[],cases=[],checkouts=new WeakMap(),poolPids=new Set();
  let currentCase="initialization",lastEvidence=null,setupIssued=0;
  const check=(name,observed,expected,evidence={})=>{
    try {assert.deepEqual(observed,expected,name);}
    catch(error) {
      report("lease_assertion_failure",{case:currentCase,assertion:name,expected,observed,evidence});
      error.case=currentCase;throw error;
    }
  };
  pool.on("error",e=>errors.push(e.code));
  const emit=(name,facts)=>{currentCase=name;cases.push(name);report("lease_case",{name,...facts});};
  const checkout=async()=>{
    const c=await pool.connect();held.add(c);poolPids.add(c.processID);
    checkouts.set(c,crypto.randomUUID());return c;
  };
  const release=(c,destroy=false)=>{held.delete(c);c.release(destroy);};
  const identity=async c=>(await c.query(`select pg_backend_pid() as pid,
    pg_current_xact_id()::text as tx, pg_my_temp_schema() as temp`)).rows[0];
  const terminal=async(c,command)=>{
    const r=await c.query(command);
    assert.equal(r.command,command);assert.equal(c.getTransactionStatus(),"I");
    const s=(await admin.query("select state,xact_start from pg_stat_activity where pid=$1",[c.processID])).rows[0];
    assert.equal(s.state,"idle");assert.equal(s.xact_start,null);
    const l=leases.get(c.processID);if(l)l.disposition="CLEAN";
    return {command:r.command,readyForQuery:c.getTransactionStatus(),observer:s};
  };
  const token=(l,purpose,id,oid="0",target=0)=>[
    "lease-v1",purpose,l.id,l.family,String(id.pid),id.tx,l.nonce,String(oid),String(target)].join("|");
  const signed=t=>[t,crypto.createHmac("sha256",key).update(t).digest()];
  const invoke=(c,fn,t)=>c.query(`select lease_guard.${fn}($1,$2) as result`,signed(t));
  const witness=async c=>{
    const catalog=(await admin.query(`select c.oid,c.relname,c.relkind,
      pg_get_userbyid(c.relowner) as owner,c.relacl::text as acl,n.nspname,
      has_sequence_privilege('qual_app',c.oid,'USAGE') as can_use,
      has_sequence_privilege('qual_app',c.oid,'UPDATE') as can_update
      from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.oid=$1 and c.relname='lease_guard_once'`,[(await identity(c)).temp])).rows;
    const effects=(await admin.query("select lease,target from lease_guard.effects order by lease")).rows;
    const state=(await c.query("select lease_guard.observe() as result")).rows[0].result;
    lastEvidence={catalog,state,effects};
    return lastEvidence;
  };
  const attempt=async(c,name,sql,values=[],expected="42501",expectedReason,detail={})=>{
    currentCase=name;
    await c.query("savepoint bypass");
    let code="00000",reason=null,unexpectedSuccessState=null;
    try {
      await c.query(sql,values);
      if(detail.captureOnSuccess)unexpectedSuccessState=await detail.captureOnSuccess();
    } catch(e){code=e.code??"NO_SQLSTATE";reason=e.message;}
    await c.query("rollback to savepoint bypass");
    await c.query("release savepoint bypass");
    const seen=await witness(c);
    const matched=code===expected&&(!expectedReason||
      (detail.exactReason?reason===expectedReason:reason?.includes(expectedReason)));
    emit(name,{sqlstate:code,expectedSqlstate:expected,reason,expectedReason:expectedReason??null,
      exactReason:detail.exactReason??false,statement:sql,unexpectedSuccessState,matched,...seen});
    if(!matched)issues.push(`${name}: expected ${expected}/${expectedReason??"code"}, observed ${code}/${reason}`);
    return code;
  };
  const temporaryAuthorization=async c=>{
    const authorization=(await c.query(`select current_user::text as role,session_user::text as session_role,
      current_database() as database,pg_my_temp_schema() as namespace_oid,
      n.nspname::text as namespace,pg_get_userbyid(n.nspowner) as namespace_owner,
      n.nspacl::text as namespace_acl,
      has_schema_privilege(current_user,n.oid,'CREATE') as namespace_create,
      has_schema_privilege(current_user,n.oid,'USAGE') as namespace_usage,
      has_database_privilege(current_user,current_database(),'TEMP') as database_temp
      from pg_namespace n where n.oid=pg_my_temp_schema()`)).rows;
    check("active temporary namespace must exist",authorization.length,1,{authorization});
    const auth=authorization[0];
    const objects=(await c.query(`select c.oid,c.relname::text as name,c.relkind::text as kind,
      pg_get_userbyid(c.relowner) as owner,c.relacl::text as acl,c.relfilenode
      from pg_class c where c.relnamespace=$1
      and c.relname in ('lease_guard_once','lease_guard_context') order by c.relname`,
    [auth.namespace_oid])).rows;
    return {authorization:auth,objects};
  };
  const temporaryCreationProbe=async(c,name,sql,expectedObjects)=>{
    currentCase=name;
    const before=await temporaryAuthorization(c);
    report("lease_temp_probe_preconditions",{case:name,statement:sql,before,expectedObjects});
    const a=before.authorization;
    check("TEMP probe executes as ordinary role in intended database",
      {role:a.role,session_role:a.session_role,database:a.database},
      {role:appUser,session_role:appUser,database},before);
    check("namespace is this backend's initialized temp namespace",
      Number(a.namespace_oid)>0&&/^pg_temp_[0-9]+$/.test(a.namespace),true,before);
    check("ordinary role does not own temporary namespace",
      a.namespace_owner!==null&&a.namespace_owner!==appUser,true,before);
    check("ordinary role lacks CREATE on active temp namespace",a.namespace_create,false,before);
    check("ordinary role lacks database TEMP",a.database_temp,false,before);
    check("probe has exact intended target preconditions",
      before.objects.map(o=>({name:o.name,kind:o.kind,owner:o.owner})),expectedObjects,before);
    check("probe statement is the exact reviewed CREATE TEMP statement",
      ["create temp sequence lease_guard_once","create temp table lease_guard_context(lease text)"].includes(sql),true);
    // PostgreSQL checks access to an already initialized temp namespace before
    // reaching duplicate-name detection in these statements. Derive its exact
    // error from the witnessed namespace, never a baked-in pg_temp_N suffix.
    const expectedReason=`permission denied for schema ${a.namespace}`;
    const code=await attempt(c,name,sql,[],"42501",expectedReason,
      {exactReason:true,captureOnSuccess:()=>temporaryAuthorization(c)});
    const after=await temporaryAuthorization(c);
    // A success is already a failed oracle and is captured before savepoint
    // rollback; rollback cannot conceal an unexpected successful creation.
    check("denied CREATE leaves namespace and target identities unchanged",after,before,{before,after});
    report("lease_temp_probe_evidence",{case:name,statement:sql,expectedSqlstate:"42501",
      expectedReason,actualSqlstate:code,before,after,objectsUnchanged:true,
      observationBoundary:"after failed-statement recovery; unexpected success captured before rollback"});
  };
  const setup=async(c,family="DEMO_A")=>{
    const old=leases.get(c.processID);
    if(old && (old.disposition!=="CLEAN"||old.checkout===checkouts.get(c))) {
      const error=new Error("Issuer refuses unresolved/current lease or unchanged checkout");
      error.code="LEASE_NOT_DISPOSED_OR_NOT_NEW";throw error;
    }
    assert.equal(c.getTransactionStatus(),"I");
    const l={id:crypto.randomUUID(),nonce:crypto.randomBytes(32).toString("hex"),family,
      disposition:"SETUP",checkout:checkouts.get(c)};
    leases.set(c.processID,l);
    await c.query("begin");
    const id=await identity(c);l.setupToken=token(l,"SETUP",id);
    setupIssued++;
    const r=await invoke(c,"setup",l.setupToken);l.oid=r.rows[0].result;
    l.setupAck=await terminal(c,"COMMIT");
    l.disposition="READY";
    return l;
  };
  const denySetup=async(c,phase)=>{
    const before=setupIssued;
    let code=null;
    try {await setup(c);}catch(error){code=error.code??error.name;}
    check(`${phase}: exact issuer admission denial`,code,"LEASE_NOT_DISPOSED_OR_NOT_NEW",
      {setupIssuedBefore:before,setupIssuedAfter:setupIssued});
    check(`${phase}: no replacement authority issued`,setupIssued,before);
    emit(`${phase} issuer replacement denied`,{code,setupIssuedBefore:before,setupIssuedAfter:setupIssued,
      disposition:leases.get(c.processID)?.disposition,checkout:checkouts.get(c)});
  };
  const recheckout=async c=>{release(c);return checkout();};
  const osState=pid=>{
    try {
      const raw=fs.readFileSync(`/proc/${pid}/stat`,"utf8");
      const fields=raw.slice(raw.lastIndexOf(")")+2).split(" ");
      return {exists:true,state:fields[0],startTicks:fields[19]};
    }catch(error){if(error.code==="ENOENT"||error.code==="ESRCH")return {exists:false};throw error;}
  };
  const begin=async(c,l,target=1)=>{
    assert.equal(l.disposition,"READY");
    await c.query("begin");l.disposition="ACTIVE";
    const id=await identity(c);l.applyToken=token(l,"APPLY",id,l.oid,target);return id;
  };
  try {
    assert.equal((await admin.query("show server_version_num")).rows[0].server_version_num,"170011");
    await admin.query(fs.readFileSync(new URL("./lease-guard.sql",import.meta.url),"utf8"));
    await admin.query("insert into lease_guard.key values($1)",[key]);
    // Read-only oracle: a separate statement, not the mutation's return value.
    // PostgreSQL disallows cross-backend access to temporary relation contents.
    await admin.query(`create function lease_guard.observe() returns jsonb
      language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
      declare o oid; v bigint; used boolean;
      begin
        o:=to_regclass('pg_temp.lease_guard_once');
        if o is null then return jsonb_build_object('exists',false); end if;
        if (select relowner<>current_user::regrole from pg_class where oid=o) then
          return jsonb_build_object('exists',true,'foreignOwner',true); end if;
        select last_value,is_called into v,used from pg_temp.lease_guard_once;
        return jsonb_build_object('exists',true,'oid',o,'last_value',v,'is_called',used,
          'local_effects',(select count(*) from lease_guard.effects where lease=
            (select lease from pg_temp.lease_guard_context)));
      end $$;
      alter function lease_guard.observe() owner to lease_guard_owner;
      revoke all on function lease_guard.observe() from public;
      grant execute on function lease_guard.observe() to qual_app`);
    report("lease_setup",{postgres:"17.11",freshKey:true,trustRoot:"Experimental API fixture issuer",
      realAuthentication:false,representation:"lease-v1|purpose|lease|family|backend|xid|nonce|oid|target",
      issuerPolicy:"No new setup until acknowledged terminal command plus independent idle observation",
      witnessBoundary:"Admin catalogs/effects/activity; separate same-backend read-only oracle for sequence contents",
      routines:(await admin.query(`select proname,pg_get_userbyid(proowner) as owner,
        prosecdef,proconfig,proacl::text from pg_proc where pronamespace='lease_guard'::regnamespace
        order by proname`)).rows,
      role:(await admin.query("select rolname,rolsuper,rolcanlogin from pg_roles where rolname='lease_guard_owner'")).rows});
    const c=await checkout();let l=await setup(c);
    emit("1 setup committed before protected BEGIN",{pid:c.processID,setupAck:l.setupAck,...await witness(c)});
    let id=await begin(c,l);
    await c.query("savepoint before_challenge");
    // Challenge is an observation; no rollback-dependent authority object is created.
    const challenge=await identity(c);assert.equal(challenge.tx,id.tx);
    await c.query("savepoint after_challenge");
    for(const [name,t] of [
      ["wrong nonce",token({...l,nonce:"a".repeat(64)},"APPLY",id,l.oid,1)],
      ["wrong guard OID",token(l,"APPLY",id,Number(l.oid)+1,1)],
      ["SETUP authority as APPLY",l.setupToken],
    ])await attempt(c,`authority ${name}`,"select lease_guard.apply($1,$2)",signed(t),"42501");
    await invoke(c,"apply",l.applyToken);
    const first=await witness(c);
    check("first APPLY creates precisely one local effect",first.state.local_effects,1,first);
    check("first APPLY consumes guard",first.state.is_called,true,first);
    emit("1 first authorized operation before commit",{...first});
    await c.query("savepoint after_apply");
    await attempt(c,"2 repeated APPLY","select lease_guard.apply($1,$2)",signed(l.applyToken),"42501");
    await c.query("rollback to savepoint after_apply");
    emit("4 rollback after consumption",{...await witness(c)});
    await c.query("rollback to savepoint after_challenge");
    const undone=await witness(c);
    check("rollback undoes business effect",undone.state.local_effects,0,undone);
    check("rollback does not unspend guard",undone.state.is_called,true,undone);
    emit("3 rollback before consumption",{...undone});
    await attempt(c,"3 replay after rollback","select lease_guard.apply($1,$2)",signed(l.applyToken),"42501");
    await c.query("rollback to savepoint before_challenge");
    emit("5 rollback before challenge",{...await witness(c)});
    await attempt(c,"5 replay after pre-challenge rollback","select lease_guard.apply($1,$2)",signed(l.applyToken),"42501");
    const scope=token({...l,family:"DEMO_B"},"APPLY",id,l.oid,2);
    await attempt(c,"2 signed second family","select lease_guard.apply($1,$2)",signed(scope),"42501");
    await attempt(c,"10 replay SETUP in protected XID","select lease_guard.setup($1,$2)",signed(l.setupToken),"42501");
    await attempt(c,"10 APPLY authority as SETUP","select lease_guard.setup($1,$2)",signed(l.applyToken),"42501");
    await terminal(c,"ROLLBACK");

    // Same physical backend, separately authorized logical checkout after clean rollback.
    const prior=l,pid=c.processID;release(c);
    let reused=await checkout();assert.equal(reused.processID,pid);
    l=await setup(reused);assert.notEqual(l.id,prior.id);assert.notEqual(l.oid,prior.oid);
    id=await begin(reused,l,-1);
    await attempt(reused,"6 failure after protected write","select lease_guard.apply($1,$2)",signed(l.applyToken),"P0001");
    const failed=await witness(reused);assert(failed.state.is_called);assert(!failed.effects.some(e=>e.lease===l.id));
    await attempt(reused,"6 second challenge / fresh signed attempt after failure",
      "select lease_guard.apply($1,$2)",signed(token(l,"APPLY",id,l.oid,5)),"42501");
    await denySetup(reused,"6 ACTIVE after failed operation");
    await terminal(reused,"ROLLBACK");
    await denySetup(reused,"6 CLEAN but no new exclusive checkout");
    reused=await recheckout(reused);
    l=await setup(reused);await begin(reused,l,7);
    await attempt(reused,"7 old lease grant on reused backend","select lease_guard.apply($1,$2)",signed(prior.applyToken),"42501");
    await invoke(reused,"apply",l.applyToken);
    const commit=await terminal(reused,"COMMIT");
    const committed=await witness(reused);assert(committed.effects.some(e=>e.lease===l.id&&e.target===7));
    emit("7 new logical lease reused physical backend",{pid,newLeaseDistinct:l.id!==prior.id,commit,...committed});

    // Ordinary object/privilege attacks, isolated by savepoint; never retry APPLY.
    const attacks=[
      ["drop guard","drop sequence pg_temp.lease_guard_once"],
      ["alter guard","alter sequence pg_temp.lease_guard_once restart with 1"],
      ["rename guard","alter sequence pg_temp.lease_guard_once rename to stolen"],
      ["reset guard","select setval('pg_temp.lease_guard_once',1,false)"],
      ["direct consume","select nextval('pg_temp.lease_guard_once')"],
      ["read guard directly","select * from pg_temp.lease_guard_once"],
      ["drop context","drop table pg_temp.lease_guard_context"],
      ["edit context","update pg_temp.lease_guard_context set family='DEMO_B'"],
      ["replace context","truncate pg_temp.lease_guard_context"],
      ["create shadow sequence","create temp sequence lease_guard_once"],
      ["create shadow context","create temp table lease_guard_context(lease text)"],
      ["change owner role","set role lease_guard_owner"],
      ["call private verifier","select lease_guard.verify('bad',null,'SETUP')"],
      ["unsigned setup","select lease_guard.setup('bad',null)"],
      ["unavailable cleanup","select lease_guard.cleanup('bad',null)"],
      ["protected direct DML","insert into lease_guard.effects values('evil',9)"],
    ];
    await reused.query("begin");
    for(const [name,sql] of attacks) {
      if(name.startsWith("create shadow"))await temporaryCreationProbe(reused,`9/10/11 ${name}`,sql,[
        {name:"lease_guard_context",kind:"r",owner:"lease_guard_owner"},
        {name:"lease_guard_once",kind:"S",owner:"lease_guard_owner"},
      ]);
      else await attempt(reused,`9/10/11 ${name}`,sql,[],
        name==="unavailable cleanup"?"42883":"42501");
    }
    const effectiveTemp=(await reused.query(`select
      has_database_privilege(current_user,current_database(),'TEMP') as temp,
      (select count(*)::int from pg_class where relnamespace=pg_my_temp_schema()
        and relname in ('lease_guard_once','lease_guard_context')) as existing_names`)).rows[0];
    check("creation denial occurs before collision, TEMP absent and both names exist",
      effectiveTemp,{temp:false,existing_names:2});
    emit("11 TEMP privilege precondition distinguishes denial from collision",{effectiveTemp});
    await reused.query("set local search_path=public,pg_temp");
    await attempt(reused,"9 hostile search path does not reset consumed guard",
      "select lease_guard.apply($1,$2)",signed(l.applyToken),"42501");
    // DISCARD commands are deliberately checked outside a transaction too.
    await terminal(reused,"ROLLBACK");
    let discardCode="00000";
    try{await reused.query("DISCARD TEMP");}catch(e){discardCode=e.code;}
    const discarded=await witness(reused);
    emit("9 DISCARD TEMP session-level destruction",{sqlstate:discardCode,...discarded});
    check("DISCARD TEMP must reach actual guard destruction",discarded.state.exists,false,discarded);
    check("DISCARD TEMP command succeeds",discardCode,"00000",discarded);
    await reused.query("begin");
    await attempt(reused,"9 old APPLY after DISCARD TEMP","select lease_guard.apply($1,$2)",signed(l.applyToken),"42501");
    await attempt(reused,"10 old SETUP after DISCARD TEMP","select lease_guard.setup($1,$2)",signed(l.setupToken),"42501");
    await temporaryCreationProbe(reused,"11 replacement sequence after DISCARD TEMP",
      "create temp sequence lease_guard_once",[]);
    await temporaryCreationProbe(reused,"11 replacement context after DISCARD TEMP",
      "create temp table lease_guard_context(lease text)",[]);
    await terminal(reused,"ROLLBACK");

    // Distinct PID, authority transplant rejected; fresh signing required.
    const other=await checkout();assert.notEqual(other.processID,reused.processID);
    const otherLease=await setup(other);await begin(other,otherLease,12);
    await attempt(other,"12 cross-backend authority","select lease_guard.apply($1,$2)",signed(l.applyToken),"42501");
    await invoke(other,"apply",otherLease.applyToken);
    await terminal(other,"COMMIT");
    emit("12 distinct PID independently initialized",{pid:other.processID,otherPid:reused.processID,...await witness(other)});
    release(other);

    // Remove an UNUSED guard as well: denial must not merely be a spent-guard check.
    reused=await recheckout(reused);
    const unused=await setup(reused);await begin(reused,unused,6);
    currentCase="bounded unused ACTIVE guard destruction";
    const unusedBefore=await witness(reused);
    check("loss probe starts with unused guard",unusedBefore.state.is_called,false,unusedBefore);
    await reused.query("DISCARD TEMP");
    await attempt(reused,"bounded unused guard loss rejects first intended APPLY",
      "select lease_guard.apply($1,$2)",signed(unused.applyToken),"42501","Missing guard");
    await denySetup(reused,"bounded ACTIVE unused guard lost");
    const unusedAfter=await witness(reused);
    check("lost unused guard produces no committed protected effect",
      unusedAfter.effects.some(e=>e.lease===unused.id),false,unusedAfter);
    await terminal(reused,"ROLLBACK");

    // Deliberate adversarial loss probes are not application continuation/retries.
    // They must reject for Missing guard while the original APPLY XID still matches.
    reused=await recheckout(reused);
    l=await setup(reused);await begin(reused,l,8);await invoke(reused,"apply",l.applyToken);
    currentCase="bounded ACTIVE guard destruction";
    await reused.query("DISCARD TEMP");
    const activeMissing=await witness(reused);
    check("ACTIVE guard really removed",activeMissing.state.exists,false,activeMissing);
    await attempt(reused,"bounded ACTIVE missing-state APPLY",
      "select lease_guard.apply($1,$2)",signed(l.applyToken),"42501","Missing guard");
    await attempt(reused,"bounded ACTIVE stale SETUP cannot reinitialize",
      "select lease_guard.setup($1,$2)",signed(l.setupToken),"42501","Authority rejected");
    await denySetup(reused,"bounded ACTIVE missing guard");

    // Model issuer uncertainty during terminal delivery. The fixture driver is
    // an observer, not the issuer. Its native COMMIT result is deliberately never
    // sent to the issuer state machine; UNKNOWN is never reclassified as success.
    l.disposition="UNKNOWN";
    await denySetup(reused,"bounded UNKNOWN with still-active transaction");
    await attempt(reused,"bounded UNKNOWN missing-state APPLY in original XID",
      "select lease_guard.apply($1,$2)",signed(l.applyToken),"42501","Missing guard");
    await attempt(reused,"bounded UNKNOWN stale SETUP in original XID",
      "select lease_guard.setup($1,$2)",signed(l.setupToken),"42501","Authority rejected");
    currentCase="UNKNOWN native COMMIT observed only by fixture driver";
    const nativeCommit=await reused.query("COMMIT");
    check("driver truth is COMMIT, not issuer success",nativeCommit.command,"COMMIT");
    check("issuer outcome remains UNKNOWN",l.disposition,"UNKNOWN");
    const committedUnknown=(await admin.query("select lease,target from lease_guard.effects where lease=$1",[l.id])).rows;
    check("suppressed acknowledgment does not imply noncommit",committedUnknown,[{lease:l.id,target:8}]);
    await denySetup(reused,"bounded UNKNOWN after actual commit");
    // Before disposal, conclusively demonstrate that the backend still exists.
    const beforeDisposal=(await admin.query(`select pid,backend_start::text,state,xact_start
      from pg_stat_activity where pid=$1`,[reused.processID])).rows;
    const osBefore=osState(reused.processID);
    check("backend exists immediately before disposal",beforeDisposal.length,1,{beforeDisposal,osBefore});
    check("OS process exists immediately before disposal",osBefore.exists,true,{beforeDisposal,osBefore});
    const unknownPid=reused.processID;release(reused,true);
    await denySetup(reused,"bounded UNKNOWN released client is not termination proof");
    const samples=[],start=performance.now();
    let activity,os;
    // Observe teardown until BOTH witnesses settle; pg_stat_activity absence can
    // precede OS-process disappearance. This polling issues no protected operation.
    do {
      activity=(await admin.query("select pid,state from pg_stat_activity where pid=$1",[unknownPid])).rows;
      os=osState(unknownPid);
      samples.push({elapsedMs:Math.round(performance.now()-start),activity,os});
      if(!activity.length&&!os.exists)break;
      await new Promise(r=>setTimeout(r,10));
    }while(performance.now()-start<3000);
    const disposal={beforeDisposal,osBefore,samples,activity,os};
    currentCase="8 UNKNOWN disposal dual-witness termination";
    report("lease_disposal_observation",disposal);
    check("PostgreSQL session is absent within disposal budget",activity,[],disposal);
    check("OS process is absent within disposal budget",os.exists,false,disposal);
    emit("8 UNKNOWN disposition destroys lease without continuation",{fault:"Actual COMMIT result withheld from fixture issuer",
      issuerDisposition:l.disposition,pid:unknownPid,...disposal,
      independentCommittedEffect:committedUnknown,noRetry:true});
    // A terminated backend is not reused; establish a separate exclusive checkout.
    const fresh=await checkout();
    check("new checkout cannot be terminated backend",fresh.processID===unknownPid,false,disposal);
    const newLease=await setup(fresh,"DEMO_B");
    check("new lifecycle has distinct lease identity",newLease.id===l.id,false);
    await begin(fresh,newLease,9);
    await attempt(fresh,"bounded new lease rejects UNKNOWN predecessor authority",
      "select lease_guard.apply($1,$2)",signed(l.applyToken),"42501","Authority rejected");
    await invoke(fresh,"apply",newLease.applyToken);
    const freshTerminal=await terminal(fresh,"COMMIT");
    const freshWitness=await witness(fresh);
    check("separate new lifecycle commits its own intended target",
      freshWitness.effects.some(e=>e.lease===newLease.id&&e.target===9),true,freshWitness);
    emit("bounded genuinely new exclusive lease after confirmed predecessor termination",{
      predecessorPid:unknownPid,pid:fresh.processID,predecessorDisposition:l.disposition,
      checkout:checkouts.get(fresh),freshTerminal,...freshWitness});
    release(fresh);
    assert.equal(errors.length,0);
    const verdict=issues.length?"PARTIAL":"PASS";
    report("lease_verdict",{verdict,issues,cases:cases.length,healthQualified:false,
      productionBoundaryQualified:false,mixedVersionActivationQualified:false});
    return {verdict,issues};
  } catch(error) {
    report("lease_failure",{case:error.case??currentCase,assertion:error.message,
      expected:error.expected??null,observed:error.actual??null,lastEvidence,
      sqlstate:error.code??null,stack:error.stack});
    throw error;
  } finally {
    for(const c of held) c.release(true);
    await pool.end();key.fill(0);
    let remaining=[];
    const start=performance.now();
    do {
      const sessions=(await admin.query("select pid,state from pg_stat_activity where pid=any($1::int[])",[[...poolPids]])).rows;
      remaining=[...poolPids].map(pid=>({pid,os:osState(pid),
        session:sessions.find(s=>s.pid===pid)??null})).filter(s=>s.os.exists||s.session);
      if(!remaining.length)break;
      await new Promise(r=>setTimeout(r,10));
    }while(performance.now()-start<3000);
    report("lease_fixture_cleanup",{poolEnded:true,keyBufferZeroed:true,poolPids:[...poolPids],remaining});
    check("all fixture pool backends terminated before cluster shutdown",remaining,[],{remaining});
  }
}
