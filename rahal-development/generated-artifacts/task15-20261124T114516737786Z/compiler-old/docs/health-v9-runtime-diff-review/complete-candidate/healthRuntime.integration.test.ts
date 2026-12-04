import { beforeAll, afterAll, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { sql as statement } from "drizzle-orm";
import { catalogMotorcycle, createPhase1Database } from "../test/phase1Harness";
import { ownedHealthPhase, installQualifiedHealthPolicy } from "./healthPhaseExecutor";
import { calculateOwnedHealth, readOwnedHealthHistory } from "./healthRuntime";
import { admitLiveFrame } from "./healthLiveAdmission";
import { loadHealthSourceFrame } from "../routes/healthIntelligence";
import { resolveAccessibleMotorcycle } from "./garageAccess";
import * as schema from "@workspace/db/schema";

// Disposable native PostgreSQL only. Test budgets exercise a mechanism; they
// are NOT a production qualification receipt and may not activate production.
describe.sequential("candidate Health owned runtime (unexecuted review tests)", () => {
  let fixture: any, pool: any, server: any, base: string;
  const owner = "health-review-a", other = "health-review-b";
  const instant = Date.parse("2026-10-06T00:00:00.000Z");
  const query = async(text: string, values?: any[]) => (await pool.query(text,values)).rows;
  const call = async(method: string,path: string,body?: any,actor=owner) => {
    const response = await fetch(`${base}/api${path}`, { method,
      headers: { ...fixture.auth(actor), "content-type":"application/json" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    return { status:response.status, body:await response.json() };
  };
  const bike = async(overrides:Record<string,unknown>={}) => {
    await query(`insert into billing_entitlements(id,user_id,kind,source_type,source_id,quantity,status)
      values($1,$2,'purchased_garage_slots','SYSTEM',$2,1000,'ACTIVE') on conflict(id) do nothing`,
      [`legacy-test-capacity:${owner}`,owner]);
    const response = await call("POST","/motorcycles",catalogMotorcycle(overrides));
    expect(response.status).toBe(201); return response.body.id;
  };
  const rule = async(key:string) => {
    const source=randomUUID(),version=randomUUID(),chunk=randomUUID(),fact=randomUUID();
    const applicability={manufacturer:"Honda",model:"CB500",modelYear:2020,engineSize:"500 cc",
      variant:"UNKNOWN",market:"UNKNOWN",language:"UNKNOWN"};
    await query(`insert into motorcycle_sources(id,source_type,title,manufacturer,model,model_year,
      engine_size,variant,market,language,provenance_type,content_checksum,checksum_algorithm,status,verification_state,url)
      values($1,'OWNER_MANUAL','Native test','Honda','CB500',2020,'500 cc','UNKNOWN','UNKNOWN','UNKNOWN',
      'URL_RETRIEVED',$2,'SHA256','ACTIVE','OFFICIAL_SOURCE','https://review.invalid')`,[source,"a".repeat(64)]);
    await query(`insert into manufacturer_source_versions(id,source_id,version_number,content_checksum,
      checksum_algorithm,status,verification_state) values($1,$2,1,$3,'SHA256','ACTIVE','OFFICIAL_SOURCE')`,
      [version,source,"a".repeat(64)]);
    await query(`insert into manufacturer_extracted_chunks(id,source_version_id,chunk_index,text,heading,
      verification_state) values($1,$2,0,'Native fixture','Maintenance','OFFICIAL_SOURCE')`,[chunk,version]);
    await query(`insert into manufacturer_facts(id,source_id,source_version_id,source_chunk_id,fact_type,
      applicability,value_json,verification_state,evidence_layer,evidence_level)
      values($1,$2,$3,$4,'maintenance_rule',$5,$6,'OFFICIAL_SOURCE','GENERAL','GENERAL')`,
      [fact,source,version,chunk,JSON.stringify(applicability),JSON.stringify({schemaVersion:1,kind:"maintenance_rule",
        ruleKey:key,item:{key,label:"Oil"},action:"inspect",interval:{mileageKm:1000,semantics:"mileage"}})]);
  };
  const frame = (id: string) => ownedHealthPhase(pool,"capture",async(db,q) => {
    await q("SET LOCAL timezone='UTC'");
    return loadHealthSourceFrame(db,id,owner,new Date(instant),{query:{}} as any);
  });
  const service = async(id: string, overrides: Record<string,unknown> = {}) => {
    const key = randomUUID();
    await query(`insert into maintenance_records(id,motorcycle_id,type,title,completed_mileage,
      completed_at,verification,calculation_metadata,maintenance_rule_key,maintenance_event_key)
      values($1,$2,'service','Review service',0,'2025-12-01 00:00:00.123456+00',
        'owner_recorded',null,$3,$4)`,[key,id,overrides.ruleKey ?? null,overrides.eventKey ?? null]);
    return key;
  };
  const event = async(id:string) => {
    const key = randomUUID();
    await query(`insert into motorcycle_history_events
      (id,motorcycle_id,event_type,title,description,created_by,operation_id,operation_hash)
      values($1,$2,'DAMAGE','Review damage','Review damage',$3,$1,'review-hash')`,[key,id,owner]);
    return key;
  };
  // Native writer executes after acknowledged Y0 COMMIT, before Y* checkout.
  const racePool = (writer:()=>Promise<void>) => {
    let committed = false;
    return { async connect() {
      const client = await pool.connect();
      return new Proxy(client,{get(target,key) {
        if(key !== "query") return typeof target[key] === "function" ? target[key].bind(target) : target[key];
        return async(config:any) => {
          const result=await target.query(config);
          if(!committed && config.text === "COMMIT") { committed=true; await writer(); }
          return result;
        };
      }});
    }} as any;
  };
  beforeAll(async() => {
    fixture=await createPhase1Database();
    pool=(await import("@workspace/db")).pool;
    for(const name of ["0064_health_identity_format_additive.sql","0065_health_identity_format_cutover.sql"]) {
      await pool.query(await readFile(new URL(`../../../../lib/db/migrations/${name}`,import.meta.url),"utf8"));
    }
    installQualifiedHealthPolicy({lockMs:50,statementMs:500,acquireMs:1000,deliveryMs:2000,phaseMs:5000,
      qualificationId:"DISPOSABLE-MECHANISM-TEST-NOT-PRODUCTION"},p=>
      process.env.NODE_ENV === "test" && p.qualificationId === "DISPOSABLE-MECHANISM-TEST-NOT-PRODUCTION");
    const app=(await import("../app")).default;
    server=createServer(app).listen(0);
    await new Promise<void>(resolve=>server.once("listening",resolve));
    base=`http://127.0.0.1:${server.address().port}`;
    for(const actor of [owner,other]) expect((await call("POST","/account/bootstrap",
      {email:`${actor}@review.invalid`},actor)).status).toBe(200);
    await query("update motorcycle_configurations set engine_size='500 cc' where id='test-catalog-honda-cb500-2020'");
    vi.spyOn(Date,"now").mockReturnValue(instant);
  },120000);
  afterAll(async() => {
    vi.restoreAllMocks();
    if(server) await new Promise<void>(resolve=>server.close(()=>resolve()));
    await fixture?.destroy();
  });
  it("pristine control persists ten complete categories and reuses exactly one canonical snapshot",async()=>{
    const id=await bike();
    const first=await calculateOwnedHealth(pool,id,owner,{query:{}});
    const second=await calculateOwnedHealth(pool,id,owner,{query:{}});
    expect(first).not.toBeNull(); expect(second).toEqual(first);
    expect(first?.categories).toHaveLength(10);
    expect((await query("select count(*)::int as n from health_snapshots where motorcycle_id=$1",[id]))[0].n).toBe(1);
  });
  it("raw timestamp and direct service retain independently specified six digits",async()=>{
    const id=await bike(); await service(id);
    const captured=admitLiveFrame(await frame(id),instant);
    const text=captured.copyBytes().toString();
    expect(text).toContain('"kind":"postgres-query-text"');
    expect(text).toContain("2025-12-01 00:00:00.123456+00");
    expect(captured.numericalInput().evidence[0].recordedAt).toBe("2025-12-01 00:00:00.123456+00");
  });
  it.each(["numeric-anchor","legacy-anchor","no-anchor"] as const)(
    "admits real SQL %s without relabeling its producer",async(branch)=>{
      const key=`review-${randomUUID()}`;await rule(key);
      const id=await bike({configurationId:"test-catalog-honda-cb500-2020",
        manufacturer:"Honda",model:"CB500",modelYear:2020,engineSize:"500 cc"});
      await service(id,{ruleKey:key,eventKey:branch==="numeric-anchor"?`${key}:occurrence:1`:
        branch==="legacy-anchor"?`${key}:legacy`:`${key}:occurrence:malformed`});
      const collected=await frame(id),capture=admitLiveFrame(collected,instant),text=capture.copyBytes().toString();
      expect(text).toContain(`"branch":"${branch}"`);
      expect(text).toContain(branch==="no-anchor"?'"kind":"synthetic-iso"':'"kind":"postgres-json-text"');
      expect(text).toContain('"kind":"postgres-query-text"');
      expect(text).toContain(branch==="no-anchor"?"1970-01-01T00:00:00.000Z":"2025-12-01T00:00:00.123456+00:00");
      expect(capture.numericalInput().evidence.every((e:any)=>
        !Object.hasOwn(e.recordedAt??{},"kind"))).toBe(true);
    });
  it("admits a mixed raw/JSON/synthetic native collection without invented source receipts",async()=>{
    const keys=[randomUUID(),randomUUID(),randomUUID()].map(k=>`mixed-${k}`);
    for(const key of keys) await rule(key);
    const id=await bike({configurationId:"test-catalog-honda-cb500-2020",
      manufacturer:"Honda",model:"CB500",modelYear:2020,engineSize:"500 cc"});
    await service(id,{ruleKey:keys[0],eventKey:`${keys[0]}:occurrence:1`});
    await service(id,{ruleKey:keys[1],eventKey:`${keys[1]}:legacy`});
    await service(id,{ruleKey:keys[2],eventKey:`${keys[2]}:occurrence:malformed`});
    const text=admitLiveFrame(await frame(id),instant).copyBytes().toString();
    for(const expected of ["postgres-query-text","postgres-json-text","synthetic-iso",
      "numeric-anchor","legacy-anchor","no-anchor"]) expect(text).toContain(`"${expected}"`);
  });
  it("normal current and history implementations make no shared-pool query",async()=>{
    const id=await bike();
    const escape=vi.spyOn(pool,"query").mockImplementation(()=>{throw new Error("shared pool escape");});
    try {
      expect(await calculateOwnedHealth(pool,id,owner,{query:{}})).not.toBeNull();
      expect((await readOwnedHealthHistory(pool,id,owner))?.snapshots).toHaveLength(1);
      expect(escape).not.toHaveBeenCalled();
    } finally {escape.mockRestore();}
  });
  it.each(["","/categories","/explanation","/recalculate","/history"])(
    "Health HTTP middleware %s stays on owned clients",async(suffix)=>{
      const id=await bike();
      const escape=vi.spyOn(pool,"query").mockImplementation(()=>{throw new Error("Health middleware pool escape");});
      try{
        const response=await call(suffix==="/recalculate"?"POST":"GET",
          `/motorcycles/${id}/health${suffix}`,suffix==="/recalculate"?{}:undefined);
        expect(response.status).toBe(200);
        expect(escape).not.toHaveBeenCalled();
      }finally{escape.mockRestore();}
    });
  it("C0 ignores later caller mutation while C* detects a source mutation",async()=>{
    const id=await bike(), original=await frame(id);
    const c0=admitLiveFrame(original,instant), bytes=c0.copyBytes();
    original.bike.current_mileage="100.000"; bytes.fill(0);
    expect(c0.copyBytes()).not.toEqual(bytes);
    await query("update motorcycles set current_mileage=100 where id=$1",[id]);
    const star=admitLiveFrame(await frame(id),instant);
    expect(()=>c0.assertCurrent(star,owner,owner)).toThrow("Health input changed");
  });
  it.each(["mileage","maintenance","evidence","history","tombstone","A→B","A→B→A","access"] as const)(
    "rejects %s between acknowledged capture and final phase",async(kind)=>{
      const id=await bike();
      const record=kind === "evidence" ? await service(id) : undefined;
      const history=kind === "tombstone" ? await event(id) : undefined;
      const writer=async()=>{
        if(kind==="mileage") await query("update motorcycles set current_mileage=100 where id=$1",[id]);
        if(kind==="maintenance") await service(id);
        if(kind==="evidence") await query("update maintenance_records set verification='workshop_confirmed' where id=$1",[record]);
        if(kind==="history") await event(id);
        if(kind==="tombstone") await query("update motorcycle_history_events set tombstone=true where id=$1",[history]);
        if(kind==="A→B" || kind==="A→B→A") {
          await query("update motorcycle_ownerships set status='ENDED',ended_at=now() where motorcycle_id=$1 and status='CURRENT'",[id]);
          await query("update motorcycles set owner_id=$2 where id=$1",[id,other]);
          await query(`insert into motorcycle_ownerships(id,motorcycle_id,owner_id,started_at,status)
            values($1,$2,$3,now(),'CURRENT')`,[randomUUID(),id,other]);
          if(kind==="A→B→A") {
            await query("update motorcycle_ownerships set status='ENDED',ended_at=now() where motorcycle_id=$1 and status='CURRENT'",[id]);
            await query("update motorcycles set owner_id=$2 where id=$1",[id,owner]);
            await query(`insert into motorcycle_ownerships(id,motorcycle_id,owner_id,started_at,status)
              values($1,$2,$3,now(),'CURRENT')`,[randomUUID(),id,owner]);
          }
        }
        if(kind==="access") await query("delete from billing_entitlements where user_id=$1",[owner]);
      };
      let returned:any;
      try { returned=await calculateOwnedHealth(racePool(writer),id,owner,{query:{}}); }
      catch(error) { expect(error).toBeInstanceOf(Error); }
      expect(returned == null).toBe(true);
      expect((await query("select count(*)::int as n from health_snapshots where motorcycle_id=$1",[id]))[0].n).toBe(0);
    });
  it("same connection survives through acknowledgement; released capability and nested transaction reject",async()=>{
    let escaped:any;
    const pid=await ownedHealthPhase(pool,"capture",async(db,q)=>{
      escaped=db;
      expect(()=>db.transaction(()=>{})).toThrow("nested transaction");
      expect(()=>db.$client).toThrow("pool escape");
      const a=(await q("select pg_backend_pid() as pid")).rows[0].pid;
      const b=(await db.execute(statement`select pg_backend_pid() as pid`)).rows[0].pid;
      expect(b).toBe(a); return a;
    });
    expect(Number.isInteger(pid)).toBe(true);
    expect(()=>escaped.execute).toThrow("Closed Health capability");
  });
  it("classification writes roll back on admission failure",async()=>{
    const id=await bike();
    const before=(await query("select access_classification from motorcycles where id=$1",[id]))[0];
    await expect(ownedHealthPhase(pool,"capture",async(db)=>{
      await db.execute(statement`update motorcycles set access_classification=null where id=${id}`);
      await resolveAccessibleMotorcycle(db,schema,owner,id);
      const loaded=await loadHealthSourceFrame(db,id,owner,new Date(instant),{query:{}} as any);
      await db.execute(statement`insert into maintenance_records(id,motorcycle_id,type,title,completed_mileage,
        completed_at,verification) values(${randomUUID()},${id},'service','Unsupported original timestamp',0,
        '0001-01-01 BC'::timestamptz,'owner_recorded')`);
      const unsupported=await loadHealthSourceFrame(db,id,owner,new Date(instant),{query:{}} as any);
      admitLiveFrame(unsupported,instant);
    })).rejects.toBeInstanceOf(Error);
    expect((await query("select access_classification from motorcycles where id=$1",[id]))[0]).toEqual(before);
  });
  it("history authorization and DTO read cannot escape the owned connection",async()=>{
    const id=await bike(); await calculateOwnedHealth(pool,id,owner,{query:{}});
    expect((await readOwnedHealthHistory(pool,id,owner))?.snapshots).toHaveLength(1);
    expect(await readOwnedHealthHistory(pool,id,other)).toBeNull();
    await query("delete from billing_entitlements where user_id=$1",[owner]);
    await expect(readOwnedHealthHistory(pool,id,owner)).rejects.toBeInstanceOf(Error);
  });
  it("downgrade cannot commit between protected history authorization and DTO reads",async()=>{
    const id=await bike();await calculateOwnedHealth(pool,id,owner,{query:{}});
    let attempted=false;
    const intercepted={async connect(){
      const client=await pool.connect();
      return new Proxy(client,{get(target,key){
        if(key!=="query") return typeof target[key]==="function"?target[key].bind(target):target[key];
        return async(config:any)=>{
          const result=await target.query(config);
          if(!attempted && /select \* from health_snapshots/i.test(config.text)){
            attempted=true;const actor=await pool.connect();
            try{
              await actor.query("BEGIN");await actor.query("SET LOCAL lock_timeout='50ms'");
              await expect(actor.query("delete from billing_entitlements where user_id=$1",[owner]))
                .rejects.toMatchObject({code:"55P03"});
            }finally{await actor.query("ROLLBACK");actor.release();}
          }
          return result;
        };
      }});
    }} as any;
    expect((await readOwnedHealthHistory(intercepted,id,owner))?.snapshots).toHaveLength(1);
    expect(attempted).toBe(true);
    await query("delete from billing_entitlements where user_id=$1",[owner]);
    await expect(readOwnedHealthHistory(pool,id,owner)).rejects.toBeInstanceOf(Error);
  });
  it("incomplete canonical categories deny reuse rather than returning a partial snapshot",async()=>{
    const id=await bike(); await calculateOwnedHealth(pool,id,owner,{query:{}});
    const saved=(await query("select id from health_snapshots where motorcycle_id=$1",[id]))[0];
    // Deliberate corruption only in the independently created disposable DB.
    await query("alter table health_category_results disable trigger user");
    try {await query("delete from health_category_results where snapshot_id=$1 and category_id='brakes'",[saved.id]);}
    finally {await query("alter table health_category_results enable trigger user");}
    await expect(calculateOwnedHealth(pool,id,owner,{query:{}})).rejects.toBeInstanceOf(Error);
  });
  it.each(["ordinary writer","REINDEX","implicit index","uniqueness","FK"] as const)(
    "native %s conflict has a bounded failure and no output",async(kind)=>{
      const id=await bike(), actor=await pool.connect();
      try {
        await actor.query("BEGIN");
        if(kind==="REINDEX" || kind==="implicit index") {
          const index=(await actor.query("select indexname from pg_indexes where tablename='health_snapshots' order by indexname limit 1")).rows[0].indexname;
          if(kind==="REINDEX") await actor.query(`REINDEX INDEX "${index.replace(/"/g,'""')}"`);
          else {
            const renamed=`${index}_review_lock`;
            await actor.query(`ALTER INDEX "${index.replace(/"/g,'""')}" RENAME TO "${renamed.replace(/"/g,'""')}"`);
            const held=(await actor.query(`select count(*)::int as n from pg_locks
              where pid=pg_backend_pid() and locktype='relation' and mode='AccessExclusiveLock'
              and granted and relation=(select oid from pg_class where relname=$1)`,[renamed])).rows[0].n;
            expect(held).toBe(1); // Do not label a fixture an index conflict without its actual native lock.
          }
        } else if(kind==="uniqueness") {
          await actor.query("insert into api_rate_limit_windows(key,window_started_at,hits) values('review-conflict','2026-01-01',1)");
        } else if(kind==="FK") {
          await actor.query("select id from rahal_users where id=$1 for update",[owner]);
        } else await actor.query("update motorcycles set current_mileage=1 where id=$1",[id]);
        const start=performance.now();
        let error:any;
        try {
          if(kind==="uniqueness") await ownedHealthPhase(pool,"ingress",async(_db,q)=>{
            await q(`insert into api_rate_limit_windows(key,window_started_at,hits)
              values('review-conflict','2026-01-01',1)
              on conflict(key,window_started_at) do update set hits=2`);
          });
          else await calculateOwnedHealth(pool,id,owner,{query:{}});
        } catch(e) { error=e; }
        expect(error).toBeDefined();
        expect(["55P03","40P01","40001","57014"]).toContain(error.sqlState);
        expect((await actor.query("select 1 as still_alive")).rows[0].still_alive).toBe(1);
        expect(performance.now()-start).toBeLessThan(2000);
        expect((await query("select count(*)::int as n from health_snapshots where motorcycle_id=$1",[id]))[0].n).toBe(0);
      } finally { await actor.query("ROLLBACK"); actor.release(); }
    });
});