import { beforeAll, afterAll, beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { Worker } from "node:worker_threads";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { getTableConfig } from "drizzle-orm/pg-core";
import { canonicalHealthIdentity } from "../../lib/canonicalHealthIdentity";
import { fixture, proof } from "../../lib/canonicalHealthIdentity.fixture";
import { HEALTH_CATEGORIES, calculateHealth } from "../../lib/healthEngine";
import * as engine from "../../lib/healthEngine";
import * as lab from "./fixture";
// Only dependency binding and principal extraction are replaced. All source
// loaders, SQL, access decisions, calculation and transaction logic remain real.
vi.mock("@workspace/db",async()=> {
  const f=await import("./fixture");
  return {db:f.db,pool:f.pool,runHealthTransaction:f.runHealthTransaction};
});
vi.mock("../../lib/authenticatedUser",()=>({authenticatedUserId:()=> "owner"}));
const route = await import("../../routes/healthIntelligence");
const { committedHealthValue } = await import("../../lib/healthProtectedRead");
const request = () => ({query:{},params:{motorcycleId:"bike"}} as any);
const operation = () => route.calculateAndPersist(lab.db,"bike","owner",request());
const time = new Date("2026-10-24T12:01:00.000Z");
beforeAll(async()=>lab.start());
beforeEach(async()=>{vi.useFakeTimers({toFake:["Date"]}); vi.setSystemTime(time);await lab.reset();});
afterEach(()=>{lab.setHook(undefined);vi.useRealTimers();vi.restoreAllMocks();});
afterAll(async()=>lab.stop());
function assertHealthyResult(value:any) {
  expect(value).toBeTruthy();
  expect(value.calculationVersion).toBe("9.0.0");
  expect(value.categories).toHaveLength(HEALTH_CATEGORIES.length);
}
async function race(label:string, match:(s:string)=>boolean, write:string, mustWithhold=true) {
  const gate=lab.barrier(match);
  const work=operation().then(value=>({value}),error=>({error:error.name}));
  try {
    await gate.reached;
    const pausedQueries=lab.trace.length;
    await lab.observation(label+":paused");
    expect((await lab.writer.query(write)).rowCount).toBe(1);
    await lab.observation(label+":writer-committed");
    expect(lab.trace.length,"actual Health query continuation must remain paused").toBe(pausedQueries);
  } finally {gate.resume();}
  const outcome=await work;
  const final=await lab.state();
  console.log("RACE_RESULT",JSON.stringify({label,schedule:"A barrier reached; C observe; B commit; C observe; release A; C final",outcome,final}));
  if (mustWithhold) {
    expect(final.snapshots,`${label}: stale operation must not publish`).toBe(0);
    expect("error" in outcome || !outcome.value,`${label}: stale/unauthorized result must be withheld`).toBe(true);
  }
  return {outcome,final};
}
describe("A: actual canonical serializer plus live-path integration",()=>{
  it("mutates every present primitive fixture leaf; accepted mutations change identity, invalid ones reject",()=>{
    // The serializer explicitly inspects native Date.prototype. Frozen route
    // time is irrelevant to this pure fixture and is not an admission decoder.
    vi.useRealTimers();
    const original=fixture(), base=canonicalHealthIdentity(original,proof(original));
    const paths:(string|number)[][]=[];
    function walk(v:any,p:(string|number)[]=[]) {
      if (v instanceof Date || v===null || typeof v!=="object") {paths.push(p);return;}
      for (const k of Object.keys(v)) walk(v[k],[...p,Array.isArray(v)?Number(k):k]);
    }
    walk(original);
    let changed=0,rejected=0;
    const alternatives:Record<string,string>={UPCOMING:"OVERDUE",MANUFACTURER_VERIFIED:"INSUFFICIENT_EVIDENCE",MILEAGE:"TIME",EITHER:"MILEAGE",replace:"inspect",DOCUMENT_VERIFIED:"OWNER_REPORTED",VERIFIED:"MANUALLY_VERIFIED",absent:"null"};
    for (const p of paths) {
      const m:any=structuredClone(original);
      let parent=m; for(const k of p.slice(0,-1)) parent=parent[k];
      const key=p[p.length-1], old=parent[key];
      parent[key]=old instanceof Date?new Date(old.getTime()+1):typeof old==="number"?old+1:typeof old==="boolean"?!old:old===null?"mutant":alternatives[old]??(Number.isFinite(Date.parse(old))&&String(old).includes("T")?new Date(Date.parse(old)+1).toISOString():old+"-mutant");
      try {const result=canonicalHealthIdentity(m,proof(m)); expect(result.digest,p.join(".")).not.toBe(base.digest);changed++;}
      catch(e) {if (e instanceof Error && e.name==="AssertionError") throw e;rejected++;}
    }
    console.log("MUTATION_VECTORS",JSON.stringify({presentLeaves:paths.length,acceptedChanged:changed,invalidRejected:rejected,scope:"present fixture leaves only; admission proof is supplied fixture, not native authority"}));
    expect(changed).toBeGreaterThan(30);
  });
  it("preserves exact calculator evaluation instant and frozen version",()=>{
    const result=calculateHealth({asOf:time,currentMileage:1000,evidence:[]});
    expect(result.calculatedAt).toBe(time.toISOString());
    expect(result.calculationVersion).toBe("9.0.0");
  });
  it("actual route produces a complete baseline snapshot on real PostgreSQL",async()=>{
    assertHealthyResult(await operation());
    expect((await lab.state()).snapshots).toBe(1);
    expect((await lab.state()).categories).toBe(HEALTH_CATEGORIES.length);
    await lab.observation("baseline committed output");
  });
  it("snapshot fixture columns and unique scope agree with actual current Drizzle declarations",async()=>{
    const schema=await import("../../../../../lib/db/src/schema/rahal");
    const declared=getTableConfig(schema.healthSnapshotsTable);
    const actual=await lab.observer.query("select column_name from information_schema.columns where table_schema='public' and table_name='health_snapshots'");
    expect(actual.rows.map(r=>r.column_name).sort()).toEqual(declared.columns.map(c=>c.name).sort());
    const unique=declared.indexes.find(i=>i.config.name==="health_snapshots_input_unique");
    expect(unique?.config.columns.map((c:any)=>c.name)).toEqual(["motorcycle_id","calculation_version","input_fingerprint"]);
    const installed=await lab.observer.query("select indexdef from pg_indexes where schemaname='public' and indexname='health_snapshots_input_unique'");
    expect(installed.rows[0].indexdef).toContain("(motorcycle_id, calculation_version, input_fingerprint)");
  });
  it("CONTRACT: generic revision alone must not create another Health identity",async()=>{
    await operation();
    await lab.writer.query("update motorcycles set revision=revision+1 where id='bike'");
    await operation();
    const final=await lab.state();console.log("REVISION_ONLY",JSON.stringify(final));
    expect(final.snapshots).toBe(1);
  });
  it("CONTRACT: active persistence must explicitly distinguish the canonical identity format",async()=>{
    await operation();
    const columns=await lab.observer.query("select column_name from information_schema.columns where table_schema='public' and table_name='health_snapshots'");
    expect(columns.rows.map(r=>r.column_name)).toContain("identity_format");
  });
});
describe("B: actual route and independently committed input changes",()=>{
  for(const seed of [17,41]) {
    it(`CONTRACT B1 seed ${seed}: mileage changes after initial bike capture`,async()=> {
      await race(`B1 seed=${seed}`,s=>/select id, configuration_id/.test(s),`update motorcycles set current_mileage=${1000+seed} where id='bike'`);
    });
  }
  it("CONTRACT B3: maintenance changes after capture and before final validation",async()=>{
    await race("B3 service after complete capture",s=>/select event_type/.test(s),`update maintenance_records set verification='owner_recorded' where id='service'`);
  });
  it("CONTRACT B2: independent native write during instrumented calculator call before its result returns",async()=>{
    const flag=new Int32Array(new SharedArrayBuffer(4));
    const worker=new Worker(`
      const {parentPort,workerData}=require('node:worker_threads');
      const {Client}=require(workerData.pg);
      const flag=new Int32Array(workerData.flag);
      (async()=>{
        const client=new Client(workerData.config); await client.connect();
        parentPort.postMessage({ready:true,pid:client.processID});
        parentPort.once('message',async()=>{
          try {
            await client.query("update motorcycles set current_mileage=3333 where id='bike'");
            parentPort.postMessage({committed:true,pid:client.processID});
            Atomics.store(flag,0,1);Atomics.notify(flag,0);
          } catch {Atomics.store(flag,0,2);Atomics.notify(flag,0);}
          finally {await client.end();parentPort.close();}
        });
      })().catch(()=>{Atomics.store(flag,0,2);Atomics.notify(flag,0);process.exitCode=2;});
    `,{eval:true,workerData:{flag:flag.buffer,pg:createRequire(import.meta.url).resolve("pg"),config:JSON.parse(readFileSync(process.env.RAHAL_LOCAL_LAB_CONFIG!,"utf8"))}});
    const ready:any=await new Promise((resolve,reject)=>{worker.once("message",resolve);worker.once("error",reject);});
    const exited=new Promise<number>(resolve=>worker.once("exit",resolve));
    const original=engine.calculateHealth;
    let observed=false;
    vi.spyOn(engine,"calculateHealth").mockImplementation(input=>{
      const realResult=original(input);
      worker.postMessage("commit now");
      Atomics.wait(flag,0,0,5000);
      observed=Atomics.load(flag,0)===1;
      return realResult;
    });
    let value:any;
    try {value=await operation();}
    finally {if(!observed)await worker.terminate();else await exited;}
    console.log("CALCULATOR_BOUNDARY_WRITE",JSON.stringify({writerPid:ready.pid,committedBeforeReturn:observed,limitation:"Real calculator body ran unchanged; write occurs before instrumented invocation returns, not proven mid-arithmetic",delivered:!!value,final:await lab.state()}));
    expect(observed).toBe(true);
    expect((await lab.state()).snapshots,"stale result must not publish").toBe(0);
  });
  it("CONTRACT B4: relevant writer after access/epoch validation must be blocked or detected",async()=>{
    await race("B4 after final checks",s=>/select \* from health_snapshots where motorcycle_id/.test(s),`update motorcycles set current_mileage=2000 where id='bike'`);
  });
  it("B5: changed ownership epoch is withheld independently",async()=>{
    await race("B5 epoch change",s=>/select event_type/.test(s),`update motorcycle_ownerships set id='epoch-next' where id='epoch'`);
  });
  it("B5: revoked ownership access is withheld independently",async()=>{
    await race("B5 access change",s=>/select event_type/.test(s),`update motorcycles set owner_id='other' where id='bike'`);
  });
  it("B6: same-key simultaneous operations share output but independently confirm consumer access",async()=>{
    const gate=lab.barrier(s=>/select event_type/.test(s));
    const a=operation();
    await gate.reached;
    const b=operation();
    gate.resume();
    const values=await Promise.all([a,b]);
    values.forEach(assertHealthyResult);
    const final=await lab.state();
    console.log("SHARED_OPERATIONS",JSON.stringify({final,commits:lab.trace.filter(t=>t.text==="COMMIT").length}));
    expect(final.snapshots).toBe(1);
    expect(lab.trace.filter(t=>t.text==="COMMIT")).toHaveLength(3);
  });
  it("B6: independent source-module contender is rejected while A holds existing owner lock",async()=>{
    const independent=await import("../../routes/healthIntelligence?owner-local-independent");
    const gate=lab.barrier(s=>/insert into health_snapshots/.test(s));
    const first=operation();
    await gate.reached;
    let second:any;
    try {
      second=await independent.calculateAndPersist(lab.db,"bike","owner",request()).then(
        (value:any)=>({value}), (error:any)=>({error:error.name}));
      await lab.observation("independent Health contender after NOWAIT");
    } finally {gate.resume();}
    assertHealthyResult(await first);
    const pids=[...new Set(lab.trace.map(t=>t.pid))];
    console.log("NATIVE_HEALTH_CONTENDER",JSON.stringify({poolBackendPids:pids,second,final:await lab.state()}));
    expect(pids.length).toBeGreaterThanOrEqual(2);
    expect(second).toHaveProperty("error");
    expect((await lab.state()).snapshots).toBe(1);
  });
  it("CONTRACT: different exact T in same bucket must not be delivered as the earlier stored result",async()=>{
    await operation();
    vi.setSystemTime(new Date(time.getTime()+1000));
    const next=await operation();
    console.log("EXACT_T_REUSE",JSON.stringify({expected:new Date(time.getTime()+1000).toISOString(),actual:next.calculatedAt,final:await lab.state()}));
    expect(new Date(next.calculatedAt).getTime()).toBe(time.getTime()+1000);
  });
});
describe("C: current schema and experimental explicit-format storage (not production)",()=>{
  async function insert(id:string,format:string,epoch="epoch") {
    await lab.writer.query(`insert into experimental.snapshots(id,motorcycle_id,ownership_epoch,ownership_started_at,calculation_version,input_fingerprint,calculated_at,overall_status,evidence_coverage,confidence,identity_format) values($1,'bike',$3,'2020-01-01','9.0.0','same-digest','2026-10-24','GOOD',0,0,$2)`,[id,format,epoch]);
  }
  it("experimental: legacy/canonical collisions are distinguishable and lookup format-scoped",async()=>{
    await insert("legacy","legacy-v9");await insert("canonical","health-v9-option-b-1");
    const canonical=await lab.observer.query("select id from experimental.snapshots where identity_format='health-v9-option-b-1' and input_fingerprint='same-digest' and ownership_epoch='epoch' and calculation_version='9.0.0' and motorcycle_id='bike'");
    expect(canonical.rows).toEqual([{id:"canonical"}]);
    expect((await lab.observer.query("select identity_format from experimental.snapshots where id='legacy'")).rows[0].identity_format).toBe("legacy-v9");
  });
  it("experimental: PostgreSQL enforces canonical uniqueness, allowing a distinct epoch",async()=>{
    await insert("first","health-v9-option-b-1");
    await expect(insert("duplicate","health-v9-option-b-1")).rejects.toMatchObject({code:"23505"});
    await insert("next","health-v9-option-b-1","epoch-next");
    expect((await lab.observer.query("select count(*)::int as n from experimental.snapshots")).rows[0].n).toBe(2);
  });
  it("experimental: concurrent native insert uses actual unique-index arbitration",async()=>{
    const other=await lab.pool.connect();
    try {
      await lab.writer.query("begin");
      await insert("first","health-v9-option-b-1");
      const race=other.query(`insert into experimental.snapshots(id,motorcycle_id,ownership_epoch,ownership_started_at,calculation_version,input_fingerprint,calculated_at,overall_status,evidence_coverage,confidence,identity_format) values('second','bike','epoch','2020-01-01','9.0.0','same-digest','2026-10-24','GOOD',0,0,'health-v9-option-b-1') on conflict(motorcycle_id,ownership_epoch,calculation_version,identity_format,input_fingerprint) where identity_format='health-v9-option-b-1' do nothing returning id`);
      const pid=other.processID;
      let waiting=false;
      for(let i=0;i<100;i++) {
        const r=await lab.observer.query("select wait_event_type from pg_stat_activity where pid=$1",[pid]);
        if(r.rows[0]?.wait_event_type==="Lock"){waiting=true;break;}
        await new Promise(r=>setTimeout(r,10));
      }
      await lab.observation("experimental unique contender waiting");
      await lab.writer.query("commit");
      expect((await race).rowCount).toBe(0);
      expect(waiting).toBe(true);
    } finally {await lab.writer.query("rollback");other.release();}
  });
  it("experimental: unsupported identity formats reject without repairing values",async()=>{
    await expect(insert("bad","invented-format")).rejects.toMatchObject({code:"23514"});
  });
  it("experimental: legacy fingerprint, result and identity format cannot be rewritten",async()=>{
    await insert("historical","legacy-v9");
    await expect(lab.writer.query("update experimental.snapshots set identity_format='health-v9-option-b-1',input_fingerprint='new' where id='historical'")).rejects.toMatchObject({code:"P0001"});
    expect((await lab.observer.query("select identity_format,input_fingerprint from experimental.snapshots where id='historical'")).rows).toEqual([{identity_format:"legacy-v9",input_fingerprint:"same-digest"}]);
  });
  it("CONTRACT current: an existing winner with missing categories must not be published",async()=>{
    await operation();
    // Deliberately simulate a preexisting corrupt result; TRUNCATE is fixture-only.
    await lab.writer.query("truncate health_category_results");
    const value=await operation();
    console.log("INCOMPLETE_CURRENT_WINNER",JSON.stringify({deliveredCategories:value?.categories?.length,final:await lab.state()}));
    expect(value?.categories).toHaveLength(HEALTH_CATEGORIES.length);
  });
  it("CONTRACT experimental: identity uniqueness alone does not enforce complete categories",async()=>{
    await insert("no-categories","health-v9-option-b-1");
    const categories=await lab.observer.query("select * from experimental.categories where snapshot_id='no-categories'");
    expect(categories.rows).toHaveLength(HEALTH_CATEGORIES.length);
  });
  it("current: historical snapshots reject update and Passport does not create history",async()=>{
    await operation();
    await expect(lab.writer.query("update health_snapshots set input_fingerprint='rewritten'")).rejects.toMatchObject({code:"P0001"});
    const before=await lab.state();
    const passport=await route.loadCurrentPersistedHealthForPassport(lab.db,"bike","owner");
    assertHealthyResult(passport);
    expect(await lab.state()).toEqual(before);
  });
  it("current: changing ownership epoch hides old Passport output without rewriting history",async()=>{
    await operation();
    const before=await lab.state();
    await lab.writer.query("update motorcycle_ownerships set id='next-epoch' where id='epoch'");
    expect(await route.loadCurrentPersistedHealthForPassport(lab.db,"bike","owner")).toBeNull();
    const after=await lab.state();
    expect(after.currentEpoch).toBe("next-epoch");
    expect(after.outputs).toEqual(before.outputs);
    expect(after.snapshots).toBe(before.snapshots);
    expect(after.categories).toBe(before.categories);
  });
});
describe("D: actual transaction helpers, native effects and labelled ACK injection",()=>{
  it("acknowledged commit returns a committed value after native COMMIT",async()=>{
    const result=await lab.runHealthTransaction(async tx=>{
      await tx.execute(sql`update motorcycles set revision=2 where id='bike'`);
      return "committed";
    });
    expect(committedHealthValue(result)).toBe("committed");
    expect(result).toMatchObject({kind:"COMMITTED",outcome:"COMMIT_CONFIRMED",disposition:"RELEASED_CLEAN"});
    expect((await lab.state()).revision).toBe("2");
  });
  it("business rejection rolls back native writes and cannot deliver success",async()=>{
    const rejection=new Error("deliberate rejection");
    const result=await lab.runHealthTransaction(async tx=>{
      await tx.execute(sql`update motorcycles set revision=99 where id='bike'`);
      throw rejection;
    });
    expect(result.kind).toBe("ROLLED_BACK");
    expect(()=>committedHealthValue(result)).toThrow(rejection);
    expect((await lab.state()).revision).toBe("1");
  });
  it("missing existing owner state rejects without initialization or snapshot persistence",async()=>{
    await lab.writer.query("delete from sync_owner_state");
    await expect(operation()).rejects.toThrow();
    expect((await lab.observer.query("select count(*)::int as n from sync_owner_state")).rows[0].n).toBe(0);
    expect(await lab.state()).toMatchObject({snapshots:0,categories:0});
  });
  it("actual route category failure rolls back snapshot and all categories",async()=>{
    await lab.writer.query(`create function fail_lab_category() returns trigger language plpgsql as $$ begin raise exception 'test-only category failure'; end $$;create trigger fail_lab_category before insert on health_category_results for each row execute function fail_lab_category()`);
    try {
      await expect(operation()).rejects.toThrow();
      expect(await lab.state()).toMatchObject({snapshots:0,categories:0});
    } finally {
      await lab.writer.query("drop trigger fail_lab_category on health_category_results;drop function fail_lab_category()");
    }
  });
  it("real read-only transaction creates no history (not a domain LIVE_ONLY DTO)",async()=>{
    const result=await lab.runHealthTransaction(async tx=>{
      await tx.execute(sql`select id from motorcycles where id='bike'`);
      return calculateHealth({asOf:time,currentMileage:1000,evidence:[]});
    });
    expect(committedHealthValue(result).calculatedAt).toBe(time.toISOString());
    expect(await lab.state()).toMatchObject({snapshots:0,categories:0});
  });
  it("application-boundary ACK suppression after real COMMIT returns UNKNOWN; observer sees committed data",async()=>{
    let injected=false;
    lab.setHook(async text=>{
      if(text==="COMMIT"&&!injected){injected=true;throw new Error("test-only ACK suppression after native COMMIT");}
    });
    const result=await lab.runHealthTransaction(async tx=>{
      await tx.execute(sql`update motorcycles set revision=7 where id='bike'`);
      return "must not escape";
    });
    lab.setHook(undefined);
    console.log("ACK_LOSS",JSON.stringify({fault:"application-boundary suppression after real PostgreSQL COMMIT; NOT TCP failure",result,observer:await lab.state()}));
    expect(injected).toBe(true);
    expect(result).toMatchObject({kind:"INFRASTRUCTURE_FAILURE",outcome:"UNKNOWN"});
    expect(()=>committedHealthValue(result)).toThrow();
    expect((await lab.state()).revision).toBe("7");
  });
  it("actual Health route ACK loss withholds output although snapshot committed",async()=>{
    let injected=false;
    lab.setHook(async text=>{
      if(text==="COMMIT"&&!injected){injected=true;throw new Error("test-only publication ACK suppression");}
    });
    await expect(operation()).rejects.toThrow();
    lab.setHook(undefined);
    console.log("HEALTH_ACK_LOSS",JSON.stringify(await lab.state()));
    expect(await lab.state()).toMatchObject({snapshots:1,categories:HEALTH_CATEGORIES.length});
  });
  it("actual history route requires its own acknowledged read transaction",async()=>{
    await operation();
    const layer=(route.default as any).stack.find((x:any)=>x.route?.path==="/motorcycles/:motorcycleId/health/history");
    async function history() {
      let code=200,body:any;
      const res:any={status(n:number){code=n;return this;},json(value:any){body=value;return this;}};
      await layer.route.stack[0].handle(request(),res);
      return {code,body};
    }
    const first=await history();expect(first.code).toBe(200);expect(first.body.snapshots).toHaveLength(1);
    lab.setHook(async text=>{if(text==="COMMIT")throw new Error("test-only history ACK suppression");});
    const second=await history();
    lab.setHook(undefined);
    console.log("HISTORY_ACK",JSON.stringify({acknowledgedStatus:first.code,unknownStatus:second.code,unknownBody:second.body}));
    expect(second.code).toBe(503);
    expect(second.body.snapshots).toBeUndefined();
  });
  it("CONTRACT: current route exposes an approved STORED result disposition",async()=>{
    const value=await operation();
    expect(value.resultKind).toBe("STORED");
  });
});
