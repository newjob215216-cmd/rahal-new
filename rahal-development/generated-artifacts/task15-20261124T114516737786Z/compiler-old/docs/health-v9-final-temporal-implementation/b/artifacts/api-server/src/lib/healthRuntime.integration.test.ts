import { beforeEach,afterEach,describe,expect,it,vi } from "vitest";
import { randomUUID,createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { catalogMotorcycle,createPhase1Database } from "../test/phase1Harness";

// Every test has a separately created native DB, module instance and principal.
// Nothing here was run during preparation; these are not qualification receipts.
describe.sequential("corrected native Health contract",()=>{
  let fixture:any,pool:any,server:any,base:string,executor:any,runtime:any,admission:any;
  let owner:string,other:string;
  const instant=Date.parse("2026-10-06T00:00:00.000Z");
  const query=async(text:string,values?:any[])=>(await pool.query(text,values)).rows;
  const call=async(method:string,path:string,body?:any,actor=owner)=>{
    const r=await fetch(`${base}/api${path}`,{method,headers:{...fixture.auth(actor),"content-type":"application/json"},
      body:body===undefined?undefined:JSON.stringify(body)});
    return {status:r.status,body:method==="HEAD"?undefined:await r.json(),headers:r.headers};
  };
  const bike=async(overrides:any={})=>{
    const r=await call("POST","/motorcycles",catalogMotorcycle({id:randomUUID(),...overrides}));
    expect(r.status).toBe(201);return r.body.id;
  };
  const plus=async()=>query(`insert into billing_subscriptions
    (id,user_id,provider,provider_subscription_id,product_id,status,current_period_ends_at,provider_event_time)
    values($1,$2,'TEST',$1,'PLUS','ACTIVE','2099-01-01',now())`,[randomUUID(),owner]);
  const subscriptionBike=async()=>{
    await plus();await bike();const id=await bike();
    expect((await query("select garage_access_type from motorcycles where id=$1",[id]))[0].garage_access_type)
      .toBe("SUBSCRIPTION_ONLY");return id;
  };
  const service=async(id:string,key?:string,eventKey?:string)=>{
    const record=randomUUID();
    await query(`insert into maintenance_records(id,motorcycle_id,performed_work,completed_mileage,
      completed_at,verification,maintenance_rule_key,maintenance_event_key)
      values($1,$2,'Native service',0,'2025-12-01 00:00:00.123456+00',
      'owner_recorded',$3,$4)`,[record,id,key??null,eventKey??null]);
    return record;
  };
  const rule=async(key:string)=>{
    const source=randomUUID(),version=randomUUID(),chunk=randomUUID(),fact=randomUUID();
    const checksum=createHash("sha256").update(source).digest("hex");
    await query(`insert into motorcycle_sources(id,source_type,title,manufacturer,model,model_year,engine_size,
      variant,market,language,provenance_type,content_checksum,checksum_algorithm,status,verification_state,url)
      values($1,'OWNER_MANUAL','Test-only seeded fact','Honda','CB500',2020,'500 cc','UNKNOWN','UNKNOWN','UNKNOWN',
        'URL_RETRIEVED',$2,'SHA256','ACTIVE','OFFICIAL_SOURCE','https://review.invalid')`,[source,checksum]);
    await query(`insert into manufacturer_source_versions(id,source_id,version_number,content_checksum,
      checksum_algorithm,status,verification_state) values($1,$2,1,$3,'SHA256','ACTIVE','OFFICIAL_SOURCE')`,
      [version,source,checksum]);
    await query(`insert into manufacturer_extracted_chunks(id,source_version_id,chunk_index,text,heading,verification_state)
      values($1,$2,0,'Seeded test text','Maintenance','OFFICIAL_SOURCE')`,[chunk,version]);
    const applicability={manufacturer:"Honda",model:"CB500",modelYear:2020,engineSize:"500 cc",
      variant:"UNKNOWN",market:"UNKNOWN",language:"UNKNOWN"};
    await query(`insert into manufacturer_facts(id,source_id,source_version_id,source_chunk_id,fact_type,
      applicability,value_json,verification_state,evidence_layer,evidence_level)
      values($1,$2,$3,$4,'maintenance_rule',$5,$6,'OFFICIAL_SOURCE','GENERAL','GENERAL')`,
      [fact,source,version,chunk,JSON.stringify(applicability),JSON.stringify({schemaVersion:1,kind:"maintenance_rule",
        ruleKey:key,item:{key,label:"Oil"},action:"inspect",interval:{mileageKm:1000,semantics:"mileage"}})]);
  };
  const capture=(id:string)=>runtime.captureOwnedHealth(pool,runtime.healthScope(owner,id,{},instant));
  // Numerical Health input contains evidence, not the maintenance loader model.
  // Read admitted canonical completion fields; decode only the contract's f64
  // scalars independently in this oracle, never change runtime identity.
  const completionFor=(capture:any,key:string)=>{
    const completion=JSON.parse(capture.copyBytes().toString()).maintenance.history
      .find((h:any)=>h.ruleKey===key&&h.occurrenceSummary);
    if(!completion)return undefined;
    return {...completion,occurrenceSummary:Object.fromEntries(Object.entries(completion.occurrenceSummary)
      .map(([k,value])=>[k,typeof value==="string"&&/^f64:[0-9a-f]{16}$/.test(value)
        ?Buffer.from(value.slice(4),"hex").readDoubleBE(0):value]))};
  };
  const counts=async(id:string)=>({
    roots:(await query("select count(*)::int as n from health_snapshots where motorcycle_id=$1",[id]))[0].n,
    categories:(await query(`select count(*)::int as n from health_category_results c
      join health_snapshots s on s.id=c.snapshot_id where s.motorcycle_id=$1`,[id]))[0].n,
  });
  const afterCapture=(writer:()=>Promise<void>)=>{
    let reached=false;
    const wrapped={connect:async()=>{
      const c=await pool.connect();
      return new Proxy(c,{get(target,key){
        if(key!=="query")return typeof target[key]==="function"?target[key].bind(target):target[key];
        return async(config:any)=>{
          const result=await target.query(config);
          if(!reached&&config.text==="COMMIT"){reached=true;await writer();}
          return result;
        };
      }});
    }};
    return {pool:wrapped,reached:()=>reached};
  };
  beforeEach(async()=>{
    vi.resetModules();
    fixture=await createPhase1Database({enforceBillingCapacity:true});
    pool=(await import("@workspace/db")).pool;
    // Explicit disposable-only transaction. No activation through the journal.
    const migrationClient=await pool.connect();
    await migrationClient.query("BEGIN");
    try {
      await migrationClient.query("SET LOCAL lock_timeout='1s'");
      await migrationClient.query("SET LOCAL statement_timeout='10s'");
      for(const name of ["0064_health_identity_format_additive.sql","0065_health_identity_format_cutover.sql"])
        await migrationClient.query(await readFile(new URL(`../../../../lib/db/migrations/${name}`,import.meta.url),"utf8"));
      await migrationClient.query("COMMIT");
    }catch(e){await migrationClient.query("ROLLBACK");throw e;}
    finally{migrationClient.release();}
    executor=await import("./healthPhaseExecutor");
    runtime=await import("./healthRuntime");
    admission=await import("./healthLiveAdmission");
    executor.installQualifiedHealthPolicy({lockMs:50,statementMs:500,acquireMs:1000,deliveryMs:2000,
      phaseMs:5000,qualificationId:"DISPOSABLE-ONLY",decoder:"pg-types@2.2.0/postgres-date@1.0.7:text"},
      (p:any)=>process.env.NODE_ENV==="test"&&p.qualificationId==="DISPOSABLE-ONLY");
    server=createServer((await import("../app")).default).listen(0);
    await new Promise<void>(resolve=>server.once("listening",resolve));
    base=`http://127.0.0.1:${server.address().port}`;
    owner=`native-a-${randomUUID()}`;other=`native-b-${randomUUID()}`;
    for(const actor of [owner,other])expect((await call("POST","/account/bootstrap",
      {email:`${actor}@review.invalid`},actor)).status).toBe(200);
    await query("update motorcycle_configurations set engine_size='500 cc' where id='test-catalog-honda-cb500-2020'");
    vi.spyOn(Date,"now").mockReturnValue(instant);
  },120000);
  afterEach(async()=>{
    vi.restoreAllMocks();
    if(server)await new Promise<void>(resolve=>server.close(()=>resolve()));
    await fixture?.destroy();
    fixture=pool=server=undefined;
  });
  it("pristine result uses independent category/status/score oracle and exact-instant reuse",async()=>{
    const id=await bike();
    const value=await runtime.calculateOwnedHealth(pool,id,owner,{});
    expect(value.overallScore).toBeNull();expect(value.overallStatus).toBe("INSUFFICIENT_EVIDENCE");
    expect(value.categories.map((c:any)=>c.id).sort()).toEqual(["maintenance","engine_drivetrain","brakes","tires",
      "chain_final_drive","fluids","electrical_battery","suspension","service_history","evidence_coverage"].sort());
    expect(value.categories.every((c:any)=>c.score===null&&c.status==="INSUFFICIENT_EVIDENCE")).toBe(true);
    expect(await runtime.calculateOwnedHealth(pool,id,owner,{})).toEqual(value);
    expect(await counts(id)).toEqual({roots:1,categories:10});
  });
  it.each(["numeric-anchor","legacy-anchor","no-anchor"])("real %s retains exact producer text",async(branch)=>{
    const key=`rule-${randomUUID()}`;await rule(key);
    const id=await bike({configurationId:"test-catalog-honda-cb500-2020",manufacturer:"Honda",
      model:"CB500",modelYear:2020,engineSize:"500 cc"});
    await service(id,key,branch==="numeric-anchor"?`${key}:occurrence:1`:
      branch==="legacy-anchor"?`${key}:legacy`:`${key}:occurrence:malformed`);
    const c=await capture(id),wire=c.copyBytes().toString();
    const completion=completionFor(c,key);
    expect(completion).toBeDefined();
    expect(completion.occurrenceSummary).toMatchObject(branch==="numeric-anchor"
      ? {numericCount:1,numericDistinct:1,numericMin:1,numericMax:1,legacyCount:0,malformedCount:0}
      : branch==="legacy-anchor"?{numericCount:0,legacyCount:1,malformedCount:0}
      : {numericCount:0,legacyCount:0,malformedCount:1});
    expect(completion.completedAt).toBe(branch==="no-anchor"
      ?"1970-01-01T00:00:00.000Z":"2025-12-01T00:00:00.123456+00:00");
    expect(wire).not.toContain('"kind":"postgres-query-text"');
    expect(c.ownershipStartedAt).toBeInstanceOf(Date);
    expect(wire).toContain(branch==="no-anchor"?"1970-01-01T00:00:00.000Z":"2025-12-01T00:00:00.123456+00:00");
    expect(c.numericalInput().evidence.some((e:any)=>e.id.startsWith("service:")&&
      e.recordedAt instanceof Date&&e.recordedAt.toISOString()==="2025-12-01T00:00:00.123Z")).toBe(true);
  });
  it("mixed producers preserve independent branch and source-kind pairs",async()=>{
    const keys=[`rule-${randomUUID()}`,`rule-${randomUUID()}`,`rule-${randomUUID()}`];for(const key of keys)await rule(key);
    const id=await bike({configurationId:"test-catalog-honda-cb500-2020",manufacturer:"Honda",
      model:"CB500",modelYear:2020,engineSize:"500 cc"});
    await service(id,keys[0],`${keys[0]}:occurrence:1`);
    await service(id,keys[1],`${keys[1]}:legacy`);
    await service(id,keys[2],`${keys[2]}:occurrence:malformed`);
    const c=await capture(id),wire=c.copyBytes().toString();
    for(const [index,key] of keys.entries()) {
      const completion=completionFor(c,key);
      expect(completion).toBeDefined();
      expect(completion.occurrenceSummary).toMatchObject(index===0
        ?{numericCount:1,numericDistinct:1,numericMin:1,numericMax:1,legacyCount:0,malformedCount:0}
        :index===1?{numericCount:0,legacyCount:1,malformedCount:0}
        :{numericCount:0,legacyCount:0,malformedCount:1});
      expect(completion.completedAt).toBe(index===2
        ?"1970-01-01T00:00:00.000Z":"2025-12-01T00:00:00.123456+00:00");
    }
    expect(wire).toContain("2025-12-01T00:00:00.123456+00:00");
    expect(wire).toContain("1970-01-01T00:00:00.000Z");
    expect(wire).not.toContain('"kind":"postgres-query-text"');
    const evidence=c.numericalInput().evidence;
    expect(evidence.some((e:any)=>e.recordedAt instanceof Date)).toBe(true);
    expect(evidence.some((e:any)=>e.recordedAt==="2025-12-01T00:00:00.123456+00:00")).toBe(true);
    expect(evidence.every((e:any)=>e.recordedAt instanceof Date||typeof e.recordedAt==="string"||e.recordedAt===undefined)).toBe(true);
  });
  it("forged registration, capture and computed handles never become certificates",async()=>{
    expect(()=>admission.registerLiveFrame({},{})).toThrow("Missing private collector");
    expect(()=>admission.admitLiveFrame({},instant)).toThrow("Health source not admitted");
    expect(()=>admission.calculateDetachedHealth({numericalInput:()=>({})})).toThrow("Health source not admitted");
  });
  it("saved context changes with no facts are rejected before lookup",async()=>{
    const id=await bike(),barrier=afterCapture(async()=>{
      await query("update motorcycles set configuration_id='test-catalog-honda-cb-2024' where id=$1",[id]);
    });
    await expect(runtime.calculateOwnedHealth(barrier.pool,id,owner,{}))
      .rejects.toMatchObject({outcome:"ROLLED_BACK",cause:{code:"HEALTH_INPUT_CHANGED"}});
    expect(barrier.reached()).toBe(true);expect(await counts(id)).toEqual({roots:0,categories:0});
  });
  it.each(["mileage","maintenance","evidence","history","tombstone","A→B","A→B→A"])(
    "intended %s barrier executes and produces exact freshness rejection",async(kind)=>{
      const id=await bike(),record=await service(id);
      const event=randomUUID();
      await query(`insert into motorcycle_history_events(id,motorcycle_id,event_type,title,description,
        created_by,operation_id,operation_hash) values($1,$2,'DAMAGE','Seed','Seed',$3,$1,'fixture')`,[event,id,owner]);
      const barrier=afterCapture(async()=>{
        if(kind==="mileage")await query("update motorcycles set current_mileage=100 where id=$1",[id]);
        if(kind==="maintenance")await service(id);
        if(kind==="evidence")await query("update maintenance_records set verification='workshop_verified' where id=$1",[record]);
        if(kind==="history")await query(`insert into motorcycle_history_events(id,motorcycle_id,event_type,title,
          description,created_by,operation_id,operation_hash) values($1,$2,'INCIDENT','Seed','Seed',$3,$1,'fixture')`,
          [randomUUID(),id,owner]);
        if(kind==="tombstone")await query(`update motorcycle_history_events set tombstone=true,
          correction_reason='Native test correction' where id=$1`,[event]);
        if(kind==="A→B"||kind==="A→B→A") {
          await query("update motorcycle_ownerships set status='HISTORICAL',ended_at=now() where motorcycle_id=$1 and status='CURRENT'",[id]);
          await query("update motorcycles set owner_id=$2 where id=$1",[id,other]);
          await query(`insert into motorcycle_ownerships(id,motorcycle_id,owner_id,started_at,status)
            values($1,$2,$3,now(),'CURRENT')`,[randomUUID(),id,other]);
          if(kind==="A→B→A") {
            await query("update motorcycle_ownerships set status='HISTORICAL',ended_at=now() where motorcycle_id=$1 and status='CURRENT'",[id]);
            await query("update motorcycles set owner_id=$2 where id=$1",[id,owner]);
            await query(`insert into motorcycle_ownerships(id,motorcycle_id,owner_id,started_at,status)
              values($1,$2,$3,now(),'CURRENT')`,[randomUUID(),id,owner]);
          }
        }
      });
      if(kind==="A→B")expect(await runtime.calculateOwnedHealth(barrier.pool,id,owner,{})).toBeNull();
      else await expect(runtime.calculateOwnedHealth(barrier.pool,id,owner,{}))
        .rejects.toMatchObject({outcome:"ROLLED_BACK",cause:{code:"HEALTH_INPUT_CHANGED"}});
      expect(barrier.reached()).toBe(true);expect(await counts(id)).toEqual({roots:0,categories:0});
    });
  it("real classification assignment rolls back on unsupported native timestamp admission",async()=>{
    const id=await bike();
    await query("update motorcycles set garage_access_type=null where id=$1",[id]);
    await service(id);
    await query("update maintenance_records set completed_at='infinity'::timestamptz where motorcycle_id=$1",[id]);
    let classified=false;
    const wrapped={connect:async()=>{
      const c=await pool.connect();
      return new Proxy(c,{get(target,key){
        if(key!=="query")return typeof target[key]==="function"?target[key].bind(target):target[key];
        return async(config:any)=>{
          const result=await target.query(config);
          if(/update[\s\S]*motorcycles[\s\S]*garage_access_type/i.test(config.text)) {
            expect(result.rowCount).toBe(1);classified=true;
          }
          return result;
        };
      }});
    }};
    await expect(runtime.calculateOwnedHealth(wrapped,id,owner,{}))
      .rejects.toMatchObject({outcome:"ROLLED_BACK",cause:{message:"Timestamp decoder mismatch"}});
    expect(classified).toBe(true);
    expect((await query("select garage_access_type from motorcycles where id=$1",[id]))[0].garage_access_type).toBeNull();
    expect(await counts(id)).toEqual({roots:0,categories:0});
  });
  it("third category violates a real native check; first two and snapshot roll back",async()=>{
    const id=await bike();let attempted=0;
    const wrapped={connect:async()=>{
      const c=await pool.connect();
      return new Proxy(c,{get(target,key){
        if(key!=="query")return typeof target[key]==="function"?target[key].bind(target):target[key];
        return async(config:any)=>{
          if(/insert into health_category_results/i.test(config.text)&&++attempted===3) {
            const values=[...config.values];values[3]=101;
            return target.query({...config,values});
          }
          return target.query(config);
        };
      }});
    }};
    await expect(runtime.calculateOwnedHealth(wrapped,id,owner,{}))
      .rejects.toMatchObject({sqlState:"23514",outcome:"ROLLED_BACK"});
    expect(attempted).toBe(3);expect(await counts(id)).toEqual({roots:0,categories:0});
  });
  it("subscription-only history denies explicit downgrade without relying on population order",async()=>{
    const id=await subscriptionBike();await runtime.calculateOwnedHealth(pool,id,owner,{});
    expect((await runtime.readOwnedHealthHistory(pool,id,owner)).snapshots).toHaveLength(1);
    expect(await runtime.readOwnedHealthHistory(pool,id,other)).toBeNull();
    await query("update billing_subscriptions set status='REVOKED' where user_id=$1",[owner]);
    await expect(runtime.readOwnedHealthHistory(pool,id,owner)).rejects.toMatchObject({code:"GARAGE_MOTORCYCLE_LOCKED"});
  });
  it("different exact instant in the same bucket never silently returns the old numerical result",async()=>{
    const id=await bike();
    const stored=await runtime.calculateOwnedHealth(pool,id,owner,{});
    const before=await query("select * from health_snapshots where motorcycle_id=$1",[id]);
    expect(stored.resultKind).toBe("STORED");
    vi.spyOn(Date,"now").mockReturnValue(instant+1);
    const live=await runtime.calculateOwnedHealth(pool,id,owner,{});
    expect(live.resultKind).toBe("LIVE_ONLY");
    expect(new Date(live.calculatedAt).getTime()).toBe(instant+1);
    expect(await query("select * from health_snapshots where motorcycle_id=$1",[id])).toEqual(before);
    const history=await runtime.readOwnedHealthHistory(pool,id,owner);
    expect(history.snapshots).toHaveLength(1);
    expect(history.snapshots[0].resultKind).toBe("STORED");
    expect(new Date(history.snapshots[0].calculatedAt).getTime()).toBe(instant);
    expect(await counts(id)).toEqual({roots:1,categories:10});
  });
  it.each([["GET",""],["HEAD",""],["GET","/categories"],["GET","/explanation"],
    ["POST","/recalculate"],["GET","/history"],["GET","/HISTORY"]])(
    "%s %s follows Health routing without a new quota",async(method,suffix)=>{
      const id=await bike(),r=await call(method,`/motorcycles/${id}/health${suffix}`,method==="POST"?{}:undefined);
      expect(r.status).toBe(200);expect(r.headers.has("RateLimit-Limit")).toBe(false);
      expect((await query("select count(*)::int as n from api_rate_limit_windows where key like 'v1:motorcycles:%'"))[0].n).toBe(0);
    });
  it.each(["ordinary writer","REINDEX","implicit index","uniqueness","FK"])(
    "native %s produces bounded controlled failure, not a product PASS",async(kind)=>{
      const id=await bike(),actor=await pool.connect();
      try {
        await actor.query("BEGIN");
        if(kind==="ordinary writer")await actor.query("update motorcycles set current_mileage=1 where id=$1",[id]);
        if(kind==="FK")await actor.query("select id from rahal_users where id=$1 for update",[owner]);
        if(kind==="uniqueness")await actor.query(`insert into rahal_users(id,email)
          values('dev_local_tester','dev-local-tester@rahal.invalid')`);
        if(kind==="REINDEX"||kind==="implicit index") {
          const name="health_snapshots_canonical_input_unique";
          if(kind==="REINDEX")await actor.query(`REINDEX INDEX "${name}"`);
          else {
            // Same tablespace: acquire the native index maintenance lock
            // without renaming the protection whose contention we qualify.
            await actor.query(`ALTER INDEX "${name}" SET TABLESPACE pg_default`);
            expect((await actor.query(`select count(*)::int as n from pg_locks where pid=pg_backend_pid()
              and mode='AccessExclusiveLock' and granted
              and relation='public.health_snapshots_canonical_input_unique'::regclass`)).rows[0].n).toBe(1);
          }
        }
        const start=performance.now();
        const operation=kind==="uniqueness"
          ? executor.ownedHealthPhase(pool,"bootstrap",runtime.healthScope("dev_local_tester","bootstrap",{}), (cap:any)=>cap.bootstrap())
          : runtime.calculateOwnedHealth(pool,id,owner,{});
        await expect(operation).rejects.toMatchObject({sqlState:"55P03",outcome:"ROLLED_BACK"});
        expect(performance.now()-start).toBeLessThan(2000);
        expect((await actor.query("select 1 as alive")).rows[0].alive).toBe(1);
      } finally {await actor.query("ROLLBACK");actor.release();}
      // A planner can wait on the actor's index even for COUNT(*). Observe
      // final state only after releasing the intentional maintenance conflict.
      expect(await counts(id)).toEqual({roots:0,categories:0});
    });
  it("same owned client runs all phase SQL; caller cannot request another checkout",async()=>{
    const id=await bike();let connections=0;
    const wrapped={connect:async()=>{
      connections++;
      const c=await pool.connect(),pid=(await c.query("select pg_backend_pid() as pid")).rows[0].pid;
      return new Proxy(c,{get(target,key){
        if(key!=="query")return typeof target[key]==="function"?target[key].bind(target):target[key];
        return async(config:any)=>{
          expect((await target.query("select pg_backend_pid() as pid")).rows[0].pid).toBe(pid);
          return target.query(config);
        };
      }});
    }};
    const escape=vi.spyOn(pool,"query").mockImplementation(()=>{throw Error("Forbidden pool.query");});
    const leases=vi.spyOn(pool,"connect");
    try {
      expect(await runtime.calculateOwnedHealth(wrapped,id,owner,{})).not.toBeNull();
      expect(connections).toBe(2);expect(leases).toHaveBeenCalledTimes(2);
      expect((await runtime.readOwnedHealthHistory(wrapped,id,owner)).snapshots).toHaveLength(1);
      expect(connections).toBe(3);expect(leases).toHaveBeenCalledTimes(3);expect(escape).not.toHaveBeenCalled();
    }finally{escape.mockRestore();leases.mockRestore();}
  });
  it.each(["READ","COMMIT_ACK"])("expiry at %s withholds history DTO",async(point)=>{
    const id=await subscriptionBike();await runtime.calculateOwnedHealth(pool,id,owner,{});
    await query("update billing_subscriptions set current_period_ends_at='2090-01-01' where user_id=$1",[owner]);
    let readReached=false;
    const wrapped={connect:async()=>{
      const c=await pool.connect();
      return new Proxy(c,{get(target,key){
        if(key!=="query")return typeof target[key]==="function"?target[key].bind(target):target[key];
        return async(config:any)=>{
          const r=await target.query(config);
          if((point==="READ"&&/select \* from health_snapshots/i.test(config.text))||
            (point==="COMMIT_ACK"&&config.text==="COMMIT")) {
            readReached=true;vi.spyOn(Date,"now").mockReturnValue(Date.parse("2091-01-01"));
          }
          return r;
        };
      }});
    }};
    if(point==="READ")await expect(runtime.readOwnedHealthHistory(wrapped,id,owner))
      .rejects.toMatchObject({code:"GARAGE_MOTORCYCLE_LOCKED"});
    else await expect(runtime.readOwnedHealthHistory(wrapped,id,owner))
      .rejects.toMatchObject({code:"GARAGE_MOTORCYCLE_LOCKED",healthPhaseFailure:{outcome:"COMMITTED"}});
    expect(readReached).toBe(true);
  });
  it("generic revision alone remains outside Option B and its separate context guard",async()=>{
    const id=await bike();await runtime.calculateOwnedHealth(pool,id,owner,{});
    await query("update motorcycles set revision=revision+1 where id=$1",[id]);
    expect(await runtime.calculateOwnedHealth(pool,id,owner,{})).not.toBeNull();
    expect(await counts(id)).toEqual({roots:1,categories:10});
  });
  it("foreign owner's locked children cannot cause Health authorization contention",async()=>{
    const id=await bike();await service(id);const actor=await pool.connect();
    try {
      await actor.query("BEGIN");
      await actor.query("select id from maintenance_records where motorcycle_id=$1 for update",[id]);
      expect(await runtime.readOwnedHealthHistory(pool,id,other)).toBeNull();
      expect((await actor.query("select 1 as alive")).rows[0].alive).toBe(1);
    }finally{await actor.query("ROLLBACK");actor.release();}
  });
  it("missing category denies canonical reuse with an exact failure class",async()=>{
    const id=await bike();await runtime.calculateOwnedHealth(pool,id,owner,{});
    const row=(await query("select id from health_snapshots where motorcycle_id=$1",[id]))[0];
    await query("alter table health_category_results disable trigger user");
    try {await query("delete from health_category_results where snapshot_id=$1 and category_id='brakes'",[row.id]);}
    finally{await query("alter table health_category_results enable trigger user");}
    await expect(runtime.calculateOwnedHealth(pool,id,owner,{}))
      .rejects.toMatchObject({outcome:"ROLLED_BACK",cause:{code:"HEALTH_CATEGORIES_INCOMPLETE"}});
    expect(await counts(id)).toEqual({roots:1,categories:9});
  });
  it.each(["snapshot UPDATE","snapshot DELETE","category UPDATE","category DELETE"])(
    "real %s rejects mutation with the intended immutable function",async(kind)=>{
      const id=await bike();await runtime.calculateOwnedHealth(pool,id,owner,{});
      const snapshot=(await query("select * from health_snapshots where motorcycle_id=$1",[id]))[0];
      const categories=await query("select * from health_category_results where snapshot_id=$1 order by category_id",[snapshot.id]);
      const sql=kind==="snapshot UPDATE"?"update health_snapshots set overall_score=1 where id=$1":
        kind==="snapshot DELETE"?"delete from health_snapshots where id=$1":
        kind==="category UPDATE"?"update health_category_results set score=1 where snapshot_id=$1":
        "delete from health_category_results where snapshot_id=$1";
      await expect(pool.query(sql,[snapshot.id]))
        .rejects.toMatchObject({code:"P0001",message:"health snapshots are immutable"});
      expect((await query("select * from health_snapshots where motorcycle_id=$1",[id]))[0]).toEqual(snapshot);
      expect(await query("select * from health_category_results where snapshot_id=$1 order by category_id",[snapshot.id]))
        .toEqual(categories);
    });
  it.each(["descriptor","raw-string"])("actual producer %s fault is rejected by production admission",async(kind)=>{
    const id=await bike();await service(id);let reached=false;
    const wrapped={connect:async()=>{
      const c=await pool.connect();
      return new Proxy(c,{get(target,key){
        if(key!=="query")return typeof target[key]==="function"?target[key].bind(target):target[key];
        return async(config:any)=>{
          const r=await target.query(config);
          if(/select id, maintenance_rule_id,/i.test(config.text)) {
            reached=true;
            if(kind==="descriptor")return {...r,fields:r.fields.map((f:any)=>
              f.name==="completed_at"?{...f,name:"wrong_completed_at"}:f)};
            return {...r,rows:r.rows.map((row:any)=>({...row,completed_at:row.completed_at.toISOString()}))};
          }
          return r;
        };
      }});
    }};
    await expect(runtime.calculateOwnedHealth(wrapped,id,owner,{}))
      .rejects.toMatchObject({outcome:"ROLLED_BACK",cause:{message:kind==="descriptor"
        ?"Unknown producer descriptor: completed_at":"Timestamp decoder mismatch"}});
    expect(reached).toBe(true);expect(await counts(id)).toEqual({roots:0,categories:0});
  });
});