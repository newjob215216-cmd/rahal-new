// Qualification only. No replacement guards, timeouts, grants or product logic.
import {beforeAll,beforeEach,afterEach,afterAll,it,expect,vi} from "vitest";
import {sql} from "drizzle-orm";
import * as lab from "../h4-local.fixture";
import * as e from "./native-evidence";
import {createLocalAuthority} from "./authority";
import {lockExistingHealthOwner} from "../../../lib/healthPublicationOwner";
import {purgeHealthOutput} from "../../../lib/healthPurgeCompatibility";
vi.mock("@workspace/db",async()=>{const f=await import("../h4-local.fixture");
 return{db:f.db,pool:f.pool,runHealthTransaction:f.runHealthTransaction};});
vi.mock("../../../lib/authenticatedUser",()=>({authenticatedUserId:()=>"owner"}));
const route=await import("../../../routes/healthIntelligence");
const T=new Date("2026-10-27T10:01:00.123Z");
const op=(id="bike")=>route.calculateAndPersist(lab.db,id,"owner",{query:{}} as any);
const capture=(p:PromiseLike<any>)=>Promise.resolve(p).then(value=>({value}),error=>({error:{code:error.code??error.cause?.code,name:error.name}}));
const undo:Array<()=>void>=[];
const track=(client:any)=>undo.push(e.track(client));
let authority:ReturnType<typeof createLocalAuthority>,uninstall:()=>void,key:Buffer;
beforeAll(async()=>{
 lab.pool.on("connect",track);await lab.start();track(lab.writer);track(lab.maintenance);
 key=(await lab.observer.query("select key from health_private.authority_key")).rows[0].key;
 authority=createLocalAuthority(key);uninstall=authority.install(lab.pool);
 (lab.db as any).healthPrototypeBoundary=authority.boundary;
});
beforeEach(async context=>{
 vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(T);e.commands.length=0;
 await lab.observer.query("truncate health_private.motorcycle_guard");await lab.reset();
 await e.bike2();
 await lab.writer.query(`insert into motorcycles(id,owner_id,configuration_id,manufacturer,model,model_year,engine_size,
  current_mileage,garage_access_type,rahal_motorcycle_id)
  values('bike3','owner','cfg','M','X',2020,'500',1000,'OWNED','RAHAL-MC-00000000000000000000000000000003');
  insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status,started_at)
  values('epoch2','bike2','owner','CURRENT','2020-01-01'),('epoch3','bike3','owner','CURRENT','2020-01-01');
  insert into motorcycle_history_events(id,motorcycle_id,event_type,title,description,created_by,operation_id,operation_hash)
  values('history','bike','NOTE','Synthetic','Synthetic','owner','synthetic-history','synthetic-hash')`);
 await lab.schemaState(context.task.name);await graph("before "+context.task.name);
});
afterEach(async context=>{
 lab.setHook(undefined);
 await e.terminal(lab.writer,"ROLLBACK","multi writer final idle");
 await e.terminal(lab.maintenance,"ROLLBACK","multi maintenance final idle");
 await graph("after "+context.task.name);vi.useRealTimers();
});
afterAll(async()=>{
 uninstall();delete (lab.db as any).healthPrototypeBoundary;
 lab.pool.off("connect",track);for(const restore of undo)restore();
 await lab.stop();key.fill(0);
});
async function graph(label:string){
 const state=await e.graph(label);
 for(const table of ["motorcycle_mileage_events","motorcycle_mileage_corrections"]){
  state[table]=(await lab.observer.query(`select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]'::jsonb) as rows from ${table} t`)).rows[0].rows;
 }
 console.log("MULTI_STATE",JSON.stringify({label,state}));return state;
}
async function recovered(){
 expect(await op()).toBeTruthy();
 const state=await lab.state();expect(state.snapshots).toBeGreaterThan(0);
 console.log("MULTI_RECOVERY",JSON.stringify(state));
}
const mileage=(id:string,value:number)=>lab.writer.query("update motorcycles set current_mileage=$2 where id=$1",[id,value]);
async function acquire(client:e.NativeClient,ids:string[]){
 return(await client.query("select health_private.acquire($1::text[]) as witness",[ids])).rows[0].witness;
}

for(const ids of [["bike","bike2"],["bike2","bike"]])
it(`MULTI ordinary ordered statements ${ids.join(" then ")} commit completely`,async()=>{
 await e.begin(lab.writer,"ordered two motorcycle writer");
 for(const id of ids)await mileage(id,2000);
 await e.observe("guards acquired across statements");await e.terminal(lab.writer,"COMMIT","both roots");
 const state=await graph("ordered commit");
 expect(state.motorcycles.filter((b:any)=>ids.includes(b.id)).map((b:any)=>b.current_mileage)).toEqual([2000,2000]);
 expect(state.health_snapshots).toHaveLength(0);await recovered();
});

it("MULTI overlapping two-target writers reject on shared M and restore earlier distinct target",async()=>{
 const before=await graph("overlap baseline");
 await e.begin(lab.writer,"bike then bike2 winner");await mileage("bike",2001);await mileage("bike2",2002);
 await e.begin(lab.maintenance,"bike3 then shared bike2 contender");
 await lab.maintenance.query("update motorcycles set current_mileage=3003 where id='bike3'");
 await e.observe("disjoint first mutation and held M before overlap");
 await e.denied(lab.maintenance.query("update maintenance_records set motorcycle_id='bike2' where id='service'"),"55P03");
 await e.terminal(lab.maintenance,"ROLLBACK","restore earlier bike3");
 await e.terminal(lab.writer,"ROLLBACK","winner rollback for full graph comparison");
 expect(await graph("overlap complete rollback")).toEqual(before);await recovered();
});

for(const first of ["writer","publication"] as const)
it(`MULTI ${first} first across publication and two-root mutation`,async()=>{
 if(first==="writer"){
  await e.begin(lab.writer,"two-root writer first");await mileage("bike2",2002);await mileage("bike",2001);
  await e.observe("two M guards held before Health");
  expect(await capture(op())).toMatchObject({error:{code:"55P03"}});
  await e.terminal(lab.writer,"COMMIT","both roots retained");
  expect(await lab.state()).toMatchObject({mileage:"2001.000",snapshots:0,categories:0});
 }else{
  const before=await graph("publication-first baseline"),gate=lab.barrier(t=>t.includes("select health_private.publish_v9"));
  const work=capture(op());await gate.reached;
  try{
   await e.begin(lab.writer,"two-root writer after publication");
   await mileage("bike2",2002);
   await e.observe("Health M bike and writer M bike2");
   await e.denied(mileage("bike",2001),"55P03");
   await e.terminal(lab.writer,"ROLLBACK","restore earlier bike2");
  }finally{gate.resume();}
  expect(await work).toHaveProperty("value");
  const after=await graph("publication-first settled");
  expect(after.motorcycles).toEqual(before.motorcycles);expect(after.health_snapshots).toHaveLength(1);
 }
 await recovered();
});

it("MULTI overlapping owner publications reject O then retry on a new operation and reuse winner",async()=>{
 await lab.writer.query(`insert into billing_entitlements(id,user_id,kind,quantity,source_type,source_id)
  values('multi-capacity','owner','purchased_garage_slots',2,'PURCHASE','synthetic-capacity')`);
 const gate=lab.barrier(t=>t.includes("select health_private.publish_v9")),first=capture(op());
 await gate.reached;
 try{
  expect(await capture(op("bike2"))).toMatchObject({error:{code:"55P03"}});
  await e.observe("shared owner O publication conflict");
 }finally{gate.resume();}
 expect(await first).toHaveProperty("value");expect(await op("bike2")).toBeTruthy();
 const before=await graph("both publications committed");await op("bike");await op("bike2");
 const after=await graph("immutable winners reused");
 expect(after.health_snapshots).toEqual(before.health_snapshots);
 expect(after.health_category_results).toEqual(before.health_category_results);await recovered();
});

for(const held of ["bike","bike2"])
it(`MULTI reparent OLD NEW maintenance and history rejects when ${held} guard is held`,async()=>{
 const before=await graph("reparent baseline");
 await e.begin(lab.maintenance,"OLD or NEW guard holder");await acquire(lab.maintenance,[held]);
 await e.begin(lab.writer,"reparent contender");
 await mileage("bike3",3000);
 await e.observe("both relationship guard inputs before reparent");
 await e.denied(lab.writer.query("update maintenance_records set motorcycle_id='bike2' where id='service'"),"55P03");
 await e.terminal(lab.writer,"ROLLBACK","maintenance reparent rejected");
 await e.begin(lab.writer,"history reparent contender");
 await e.denied(lab.writer.query("update motorcycle_history_events set motorcycle_id='bike2' where id='history'"),"55P03");
 await e.terminal(lab.writer,"ROLLBACK","history reparent rejected");
 await e.terminal(lab.maintenance,"COMMIT","release both-relationship guard");
 expect(await graph("reparent complete rollback")).toEqual(before);await recovered();
});

it("MULTI native multi-row tuple wait precedes trigger then NOWAIT breaks potential reverse M dependency",async()=>{
 const before=await graph("tuple and M baseline");
 const holder=await e.begin(lab.maintenance,"bike2 tuple holder without guard");
 await lab.maintenance.query("select id from motorcycles where id='bike2' for update");
 const writer=await e.begin(lab.writer,"multi-row writer holds bike M first");
 await mileage("bike",1111);
 const pending=capture(lab.writer.query("update motorcycles set current_mileage=2222 where id in('bike','bike2')"));
 await e.wait("multi-row blocked on tuple before bike2 trigger",writer.pid,holder.pid);
 await e.denied(lab.maintenance.query("update maintenance_records set completed_mileage=901 where id='service'"),"55P03");
 await e.terminal(lab.maintenance,"ROLLBACK","NOWAIT prevents reverse M waiter");
 expect(await pending).toHaveProperty("value");
 await e.terminal(lab.writer,"ROLLBACK","all rows restore");
 expect(await graph("tuple wait complete rollback")).toEqual(before);await recovered();
});

it("MULTI missing second guard rejects after first mutation without repair or partial effects",async()=>{
 await lab.observer.query("delete from health_private.motorcycle_guard where motorcycle_id='bike2'");
 const before=await graph("missing guard baseline");
 await e.begin(lab.writer,"missing second M");await mileage("bike",2000);
 await e.denied(mileage("bike2",2000),"55000");await e.terminal(lab.writer,"ROLLBACK","no implicit repair");
 expect(await graph("missing M rejected")).toEqual(before);await recovered();
});

it("MULTI repeated guard acquisition savepoint rollback restores counters and source state",async()=>{
 const before=await graph("reentrant baseline");await e.begin(lab.writer,"reentrant writer");
 const witness=await acquire(lab.writer,["bike","bike2","bike"]);
 expect(await acquire(lab.writer,["bike2","bike"])).toEqual(witness);
 await lab.writer.query("savepoint changes");
 await mileage("bike",2222);await mileage("bike2",2222);
 const changed=await acquire(lab.writer,["bike","bike2"]);expect(changed).not.toEqual(witness);
 await lab.writer.query("rollback to savepoint changes");
 expect(await acquire(lab.writer,["bike","bike2"])).toEqual(witness);
 await e.observe("savepoint rolled back guarded data and counters");
 await e.terminal(lab.writer,"COMMIT","reentrant transaction complete");
 expect(await graph("savepoint state restored")).toEqual(before);await recovered();
});

it("MULTI post-witness source mutation rejects publication and earlier root change rolls back",async()=>{
 const before=await graph("witness baseline");
 const result=await lab.runHealthTransaction(async tx=>{
  await lockExistingHealthOwner(tx,"owner");const lease=await authority.open(tx,"bike");
  await tx.execute(sql`update motorcycles set current_mileage=2222 where id='bike'`);
  // Frame reaches check_frame before shape validation; signed stale witness must reject.
  const frame={motorcycleId:"bike",ownerId:"owner",epoch:"epoch",asOf:T};
  const payload=JSON.stringify(frame),signed=authority.issue(lease,payload,"PUBLISH",frame);
  try{await tx.execute(sql`select health_private.publish_v9(${payload},${signed.token},${signed.tag})`);}
  catch(error:any){throw Object.assign(new Error("stale witness rejected"),{code:error.cause?.code??error.code});}
 });
 expect(result.kind).toBe("ROLLED_BACK");expect((result as any).rejection.code).toBe("42501");
 expect(await graph("stale witness complete rollback")).toEqual(before);await recovered();
});

it("MULTI root maintenance history correction suppression sequence commits atomically",async()=>{
 await e.begin(lab.writer,"root maintenance history writer");
 await mileage("bike",2000);
 await lab.writer.query("update maintenance_records set completed_mileage=1900 where id='service'");
 await lab.writer.query("update motorcycle_history_events set tombstone=true,correction_reason='Synthetic suppression' where id='history'");
 await lab.writer.query(`insert into motorcycle_history_events(id,motorcycle_id,event_type,title,description,created_by,correction_of,operation_id,operation_hash,correction_reason)
  values('correction','bike','NOTE','Synthetic correction','Synthetic','owner','history','synthetic-correction','synthetic-hash','Synthetic correction')`);
 await e.observe("root maintenance history guard reentrancy");
 await e.terminal(lab.writer,"COMMIT","all source tables");
 const after=await graph("multi-table commit");
 expect(after.motorcycles.find((b:any)=>b.id==="bike").current_mileage).toBe(2000);
 expect(after.maintenance_records[0].completed_mileage).toBe(1900);
 expect(after.motorcycle_history_events).toHaveLength(2);await recovered();
});

const globals=[
 ["configuration","update motorcycle_configurations set language='en' where id='cfg'"],
 ["ownership epoch","update motorcycle_ownerships set started_at=started_at where id='epoch'"],
 ["manufacturer source","update motorcycle_sources set title='changed' where id='cs'"],
 ["manufacturer version","update manufacturer_source_versions set content_checksum=repeat('b',64) where id='cv'"],
 ["manufacturer fact","update manufacturer_facts set value_json='{}' where id='cf1'"],
 ["manufacturer conflict","update manufacturer_fact_conflicts set status='ACKNOWLEDGED' where id='cc'"],
 ["billing subscription","insert into billing_subscriptions(id,user_id,status,current_period_ends_at,provider,provider_subscription_id,product_id,provider_event_time) values('sub','owner','ACTIVE','2026-10-28','MOCK','synthetic-sub','rahal_plus_monthly',now())"],
 ["billing entitlement","insert into billing_entitlements(id,user_id,kind,quantity,source_type,source_id) values('ent','owner','purchased_garage_slots',1,'PURCHASE','synthetic-purchase')"],
] as const;
for(const [label,statement] of globals)
it(`MULTI root then ${label} upgrade rejects competing G share and rolls back prior source`,async()=>{
 await lab.writer.query(`insert into motorcycle_sources(id,source_type,title,manufacturer,model,model_year,engine_size,variant,market,language)
  values('cs','OWNER_MANUAL','Synthetic','M','NotApplicable',2020,'500','UNKNOWN','UNKNOWN','en');
  insert into manufacturer_source_versions(id,source_id,version_number,content_checksum) values('cv','cs',1,repeat('a',64));
  insert into manufacturer_facts(id,source_id,source_version_id,fact_type,applicability,value_json,evidence_layer,evidence_level)
  values('cf1','cs','cv','maintenance_interval','{"manufacturer":"M","model":"NotApplicable","modelYear":2020,"engineSize":"500","variant":"UNKNOWN","market":"UNKNOWN","language":"en"}','{}','GENERAL','GENERAL'),
        ('cf2','cs','cv','maintenance_interval','{"manufacturer":"M","model":"NotApplicable","modelYear":2020,"engineSize":"500","variant":"UNKNOWN","market":"UNKNOWN","language":"en"}','{}','GENERAL','GENERAL');
  insert into manufacturer_fact_conflicts(id,fact_id,conflicting_fact_id) values('cc','cf1','cf2')`);
 const before=await graph("global upgrade baseline");
 await e.begin(lab.maintenance,"other root G share");await acquire(lab.maintenance,["bike2"]);
 await e.begin(lab.writer,"root then global writer");await mileage("bike",2222);
 await e.observe("G share holders before global upgrade");
 await e.denied(lab.writer.query(statement),"55P03");
 await e.terminal(lab.writer,"ROLLBACK","upgrade rejected with earlier root change");
 await e.terminal(lab.maintenance,"COMMIT","other root guard released");
 expect(await graph("global upgrade no partial effects")).toEqual(before);await recovered();
});

for(const reason of ["EXPLICIT","EXPIRED"] as const)
it(`MULTI ${reason} purge after earlier source mutation rolls back as a unit on later error`,async()=>{
 await op();await lab.writer.query("update motorcycles set deleted_at='2026-10-01',purge_at='2026-10-02' where id='bike'");
 const before=await graph("purge rollback baseline");
 const result=await lab.runHealthTransaction(async tx=>{
  await lockExistingHealthOwner(tx,"owner");
  await tx.execute(sql`update maintenance_records set completed_mileage=800 where id='service'`);
  await purgeHealthOutput(tx,{db:lab.db},"bike","owner",reason,T);
  expect((await tx.execute(sql`select count(*)::int n from health_snapshots`)).rows[0].n).toBe(0);
  throw Error("later callback failure after authorized purge");
 });
 expect(result).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED"});
 expect(await graph("purge and earlier mutation restored")).toEqual(before);
 await lab.writer.query("update motorcycles set deleted_at=null,purge_at=null where id='bike'");await recovered();
});

it("MULTI executor later SQL failure rolls back root and maintenance mutations before new checkout",async()=>{
 const before=await graph("executor multi-step baseline");
 const result=await lab.runHealthTransaction(async tx=>{
  await tx.execute(sql`update motorcycles set current_mileage=2000 where id='bike'`);
  await tx.execute(sql`update maintenance_records set completed_mileage=1900 where id='service'`);
  await tx.execute(sql`select 1/0`);
 });
 expect(result).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED",disposition:"RELEASED_CLEAN"});
 expect((result as any).rejection.cause.code).toBe("22012");
 expect(await graph("executor later SQL failure restored")).toEqual(before);await recovered();
});

for(const mode of ["second-mutation","callback-error"] as const)
it(`MULTI executor pending guarded mutation ${mode} drains native wait before rollback`,async()=>{
 const before=await graph("pending mutation baseline"),holder=await e.begin(lab.writer,"bike2 tuple barrier");
 await lab.writer.query("select id from motorcycles where id='bike2' for update");
 let pid=0,retained:any,method:any,ready!:()=>void,go!:()=>void,finished=false;
 const admission=new Promise<void>(r=>ready=r),proceed=new Promise<void>(r=>go=r);
 const work=lab.runHealthTransaction(async tx=>{
  retained=tx;method=tx.execute;
  pid=Number((await tx.execute(sql`select pg_backend_pid() as pid,pg_current_xact_id()::text as xid`)).rows[0].pid);
  await tx.execute(sql`update motorcycles set current_mileage=2000 where id='bike'`);
  const pending=tx.execute(sql`update motorcycles set current_mileage=2002 where id='bike2'`).then(r=>{finished=true;return r;});
  void pending.catch(()=>{});await proceed;
  if(mode==="second-mutation")await expect(tx.execute(sql`update maintenance_records set completed_mileage=9876 where id='service'`)).rejects.toThrow("CONCURRENT");
  ready();throw Error("callback exits while native mutation waits");
 });
 try{
  for(let n=0;!pid&&n<150;n++)await new Promise(r=>setTimeout(r,5));
  await e.wait("native mutation before bike2 trigger while bike M is held",pid,holder.pid);expect(finished).toBe(false);
  go();await admission;
  // A native observer round trip lets the thrown callback finish before the
  // CLOSING assertions; the previous query remains blocked by the SQL barrier.
  await e.observe("callback exited while native SQL remains blocked",[pid,holder.pid]);
  await expect(method(sql`select 9876 as forbidden_late_method`)).rejects.toThrow("CLOSED");
  await expect(retained.execute(sql`select 9876 as forbidden_late_object`)).rejects.toThrow("CLOSED");
  expect(e.commands.some(c=>c.pid===pid&&(c.text.includes("9876")||c.text==="ROLLBACK"))).toBe(false);
  await e.observe("native mutation active with executor closing",[pid,holder.pid]);
  await e.terminal(lab.writer,"COMMIT","release native mutation barrier");
  const result=await work;expect(result).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED"});
  const first=e.commands.find(c=>c.pid===pid&&c.text.includes("current_mileage=2002"))!;
  const rollback=e.commands.find(c=>c.pid===pid&&c.text==="ROLLBACK")!;
  expect(finished).toBe(true);expect(first.settledOrder).toBeLessThan(rollback.order);
  const count=e.commands.length;await expect(method(sql`select 9876 as closed_method`)).rejects.toThrow("CLOSED");
  expect(e.commands.length).toBe(count);expect(await graph("pending source updates rolled back")).toEqual(before);await recovered();
 }finally{go();await lab.writer.query("rollback");await work;}
});

it("MULTI executor UNKNOWN commit acknowledgment preserves committed effects and requires observed disposal",async()=>{
 let pid=0,method:any;lab.setHook(async text=>{if(text==="COMMIT"&&pid>0)throw Error("laboratory COMMIT ACK suppression after server success");});
 const result=await lab.runHealthTransaction(async tx=>{
  method=tx.execute;pid=Number((await tx.execute(sql`select pg_backend_pid() as pid`)).rows[0].pid);
  await tx.execute(sql`update motorcycles set current_mileage=2000 where id='bike'`);
  await tx.execute(sql`update maintenance_records set completed_mileage=1900 where id='service'`);
 });
 lab.setHook(undefined);expect(result).toMatchObject({kind:"INFRASTRUCTURE_FAILURE",outcome:"UNKNOWN"});
 const count=e.commands.length;await expect(method(sql`select 9876 as forbidden_unknown`)).rejects.toThrow("CLOSED");expect(e.commands.length).toBe(count);
 let sessions:any[]=[];
 for(let n=0;n<150;n++){sessions=(await lab.observer.query("select pid,state from pg_stat_activity where pid=$1",[pid])).rows;if(!sessions.length)break;await new Promise(r=>setTimeout(r,5));}
 expect(sessions).toHaveLength(0);
 expect(await lab.state()).toMatchObject({mileage:"2000.000"});
 console.log("MULTI_UNKNOWN",JSON.stringify({pid,result,independentSessions:sessions,scope:"suppressed acknowledgment, not real network loss; session absence observed independently"}));
 await graph("UNKNOWN independently committed source state");await recovered();
});

it("MULTI PROBE root tuple then owner O reverses publication implicit FK order",async()=>{
 const before=await graph("reverse dependency baseline");
 const ordinary=await e.begin(lab.writer,"ordinary root tuple before owner O");
 await lab.writer.query("select id from motorcycles where id='bike' for update");
 let completed=false;
 const work=capture(op()).then(result=>{completed=true;return result;});
 let pending:Promise<any>|undefined,cycle=false,evidence:any;
 try{
  let health:number|undefined;
  // Recognize either actual early rejection or the original native FK waiter.
  // Keep the historical cycle assertion and adversarial waiter branch intact.
  for(let n=0;n<150&&!completed;n++){
   const row=(await lab.observer.query(`select pid from pg_stat_activity where application_name='h4-local-health'
    and wait_event_type='Lock' and $1=any(pg_blocking_pids(pid))`,[ordinary.pid])).rows[0];
   if(row){health=Number(row.pid);break;}
   await new Promise(r=>setTimeout(r,5));
  }
  expect(completed||health!==undefined,"Health must either settle or establish a native observed wait").toBe(true);
  if(health!==undefined){
   await e.wait("publication implicit FK waits on pre-guard root tuple",health,ordinary.pid);
   pending=capture(lab.writer.query("select owner_id from sync_owner_state where owner_id='owner' for update"));
   for(let n=0;n<100;n++){
    evidence=await e.observe("reverse O and implicit FK dependency",[health,ordinary.pid]);
    const h=evidence.activity.find((a:any)=>a.pid===health),w=evidence.activity.find((a:any)=>a.pid===ordinary.pid);
    if(h?.blockers.includes(ordinary.pid)&&w?.blockers.includes(health)){cycle=true;break;}
    if(h?.state==="idle"||w?.state==="idle in transaction (aborted)")break;
    await new Promise(r=>setTimeout(r,5));
   }
  }else{
   expect(await work).toMatchObject({error:{code:"55P03"}});
   expect(e.commands.some(c=>c.text==="ROLLBACK"&&c.phase==="SETTLED")).toBe(true);
   evidence=await e.observe("parent NOWAIT rejected before reverse owner request",[ordinary.pid]);
   pending=capture(lab.writer.query("select owner_id from sync_owner_state where owner_id='owner' for update"));
  }
  const writerOutcome=await pending;
  await e.terminal(lab.writer,writerOutcome.error?"ROLLBACK":"COMMIT","ordinary reverse-order terminal");
  const healthOutcome=await work;
  const after=await graph("reverse-order participants settled");
  console.log("MULTI_REVERSE_ORDER_FINDING",JSON.stringify({cycle,evidence,writerOutcome,healthOutcome,
   sourceRestored:JSON.stringify(after.motorcycles)===JSON.stringify(before.motorcycles),
   scope:"ordinary role permitted root tuple lock before O; deployed writer eligibility not established"}));
  await recovered();
  expect(cycle,"ordinary O waiter and Health implicit-FK waiter form an introduced reverse-order cycle").toBe(false);
 }finally{
  await lab.writer.query("rollback");if(pending)await pending;await work;
 }
});
