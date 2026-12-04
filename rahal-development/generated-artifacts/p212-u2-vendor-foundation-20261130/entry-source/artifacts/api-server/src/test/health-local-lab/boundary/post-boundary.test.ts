import {beforeAll,beforeEach,afterEach,afterAll,it,expect,vi} from "vitest";
import {sql} from "drizzle-orm";
import {createHash} from "node:crypto";
import * as lab from "../h4-local.fixture";
import * as e from "./native-evidence";
import {createLocalAuthority} from "./authority";
import {lockExistingHealthOwner} from "../../../lib/healthPublicationOwner";
vi.mock("@workspace/db",async()=>{const f=await import("../h4-local.fixture");
 return{db:f.db,pool:f.pool,runHealthTransaction:f.runHealthTransaction};});
vi.mock("../../../lib/authenticatedUser",()=>({authenticatedUserId:()=>"owner"}));
const route=await import("../../../routes/healthIntelligence");
const T=new Date("2026-10-27T10:01:00.123Z");
const op=()=>route.calculateAndPersist(lab.db,"bike","owner",{query:{}} as any);
const outcome=(p:Promise<any>)=>p.then(value=>({value}),error=>({error:{name:error.name,code:error.code??error.cause?.code}}));
let authority:ReturnType<typeof createLocalAuthority>,uninstall:()=>void,key:Buffer;
const restore:Array<()=>void>=[];
const track=(client:any)=>{restore.push(e.track(client));};
beforeAll(async()=>{
 lab.pool.on("connect",track);await lab.start();track(lab.writer);track(lab.maintenance);
 key=(await lab.observer.query("select key from health_private.authority_key")).rows[0].key;
 authority=createLocalAuthority(key);uninstall=authority.install(lab.pool);
 (lab.db as any).healthPrototypeBoundary=authority.boundary;
 expect((await lab.observer.query("select count(*)::int n from pg_trigger where tgname='health_source_guard'")).rows[0].n).toBe(11);
});
beforeEach(async context=>{
 vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(T);e.commands.length=0;
 await lab.observer.query("truncate health_private.motorcycle_guard");await lab.reset();
 await lab.schemaState(context.task.name);await e.graph("before: "+context.task.name);
});
afterEach(async context=>{
 lab.setHook(undefined);
 await e.terminal(lab.writer,"ROLLBACK","writer final idle");
 await e.terminal(lab.maintenance,"ROLLBACK","maintenance final idle");
 await e.graph("after: "+context.task.name);vi.useRealTimers();
});
afterAll(async()=>{
 uninstall();delete (lab.db as any).healthPrototypeBoundary;
 lab.pool.off("connect",track);for(const undo of restore)undo();
 await lab.stop();key.fill(0);
});

it("POST R3 missing O is not initialized; uncommitted establishment is invisible; committed establishment admits Health",async()=>{
 await lab.writer.query("delete from sync_owner_state where owner_id='owner'");
 await e.begin(lab.writer,"ordinary O establishment");
 await lab.writer.query("insert into sync_owner_state(owner_id) values('owner')");
 await expect(op()).rejects.toThrow("Existing Health owner state");
 expect(await lab.state()).toMatchObject({owners:0,snapshots:0,categories:0});
 await e.observe("uncommitted O is invisible");
 await e.terminal(lab.writer,"COMMIT","ordinary establishment wins");
 expect(await op()).toBeTruthy();expect(await lab.state()).toMatchObject({owners:1,snapshots:1,categories:10});
});

it("POST R3 duplicate O rejects at native uniqueness; concurrent establishment waits then DO NOTHING",async()=>{
 await e.begin(lab.writer,"duplicate O");
 await lab.writer.query("savepoint duplicate");
 await e.denied(lab.writer.query("insert into sync_owner_state(owner_id) values('owner')"),"23505");
 await lab.writer.query("rollback to savepoint duplicate");await e.terminal(lab.writer,"COMMIT","existing O retained");
 const child=await lab.pool.connect();
 try{
  const first=await e.begin(lab.writer,"O establishment winner");
  await lab.writer.query("insert into sync_owner_state(owner_id) values('other')");
  const second=await e.begin(child,"O establishment contender");
  const pending=child.query("insert into sync_owner_state(owner_id) values('other') on conflict(owner_id) do nothing returning owner_id");
  await e.wait("post-boundary O unique arbitration",second.pid,first.pid);
  await e.terminal(lab.writer,"COMMIT","O winner");
  expect((await pending).rowCount).toBe(0);await e.terminal(child,"COMMIT","O loser no effect");
  expect((await lab.observer.query("select count(*)::int n from sync_owner_state where owner_id='other'")).rows[0].n).toBe(1);
 }finally{await child.query("rollback");child.release();}
});

it("POST R3 ordinary O row holder causes Health NOWAIT and acknowledged rollback; writer commits",async()=>{
 await e.begin(lab.writer,"ordinary O holder");
 await lab.writer.query("select owner_id from sync_owner_state where owner_id='owner' for update");
 await e.observe("ordinary O held");
 const result=await lab.runHealthTransaction(tx=>lockExistingHealthOwner(tx,"owner"));
 expect(result).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED",disposition:"RELEASED_CLEAN"});
 expect((result as any).rejection.cause.code).toBe("55P03");
 await lab.writer.query("update motorcycles set current_mileage=1001 where id='bike'");
 await e.terminal(lab.writer,"COMMIT","ordinary O writer");
 expect(await lab.state()).toMatchObject({snapshots:0,categories:0,mileage:"1001.000"});
 console.log("POST_BOUNDARY_HEALTH_OUTCOME",JSON.stringify({result}));
});

it("POST R3 Health O and G/M admission precedes ordinary O waiter; both transactions settle",async()=>{
 const gate=lab.barrier(s=>s.includes("select health_private.publish_v9"));
 const work=outcome(op());await gate.reached;
 try{
  const health=lab.trace.at(-1)!.pid,writer=await e.begin(lab.writer,"ordinary waits for Health O");
  const pending=lab.writer.query("select owner_id from sync_owner_state where owner_id='owner' for update");
  await e.wait("installed publication O versus ordinary O",writer.pid,health);
  gate.resume();await pending;
  await lab.writer.query("update motorcycles set current_mileage=1002 where id='bike'");
  await e.terminal(lab.writer,"COMMIT","ordinary after publication");
  const result=await work;
  expect(await lab.state()).toMatchObject({snapshots:1,categories:10,mileage:"1002.000"});
  expect(e.commands.some(c=>c.pid===health&&c.text==="COMMIT"&&c.phase==="SETTLED")).toBe(true);
  console.log("POST_BOUNDARY_PUBLICATION_AND_CONSUMER",JSON.stringify({result,note:"separate consumer may deny while ordinary O is held"}));
 }finally{gate.resume();await work;}
});

for(const [label,statement] of [
 ["M","update motorcycles set current_mileage=2222 where id='bike'"],
 ["G","update motorcycle_configurations set language='en' where id='cfg'"],
] as const)it(`POST R3 ${label} writer wins; Health fails NOWAIT with no partial publication`,async()=>{
 await e.begin(lab.writer,label+" writer first");await lab.writer.query(statement);await e.observe(label+" holder");
 const result=await outcome(op());expect(result).toHaveProperty("error");
 expect(result).toMatchObject({error:{code:"55P03"}});
 expect(await lab.state()).toMatchObject({snapshots:0,categories:0});
 expect(e.commands.some(c=>c.text==="ROLLBACK"&&c.phase==="SETTLED")).toBe(true);
 await e.terminal(lab.writer,"COMMIT",label+" source writer");expect(await op()).toBeTruthy();
});

it("POST R3 Health admission wins; ordinary source mutation is NOWAIT rejected and rolls back",async()=>{
 const gate=lab.barrier(s=>s.includes("select health_private.publish_v9"));
 const work=outcome(op());await gate.reached;
 try{
  await e.begin(lab.writer,"ordinary source contender");await e.observe("publication guard holder");
  await e.denied(lab.writer.query("update motorcycles set current_mileage=3333 where id='bike'"),"55P03");
  await e.terminal(lab.writer,"ROLLBACK","ordinary NOWAIT loser");
 }finally{gate.resume();}
 expect(await work).toHaveProperty("value");expect(await lab.state()).toMatchObject({mileage:"1000.000",snapshots:1,categories:10});
});

it("POST R3/R5 OLD NEW guards roll back prior statement and multi-row partial mutations",async()=>{
 await e.bike2();const before=await e.graph("two roots baseline");
 await e.begin(lab.maintenance,"second motorcycle writer");
 await lab.maintenance.query("update motorcycles set nickname='held' where id='bike2'");
 await e.begin(lab.writer,"multi-statement contender");
 await lab.writer.query("update motorcycles set current_mileage=1111 where id='bike'");
 await e.denied(lab.writer.query("update maintenance_records set motorcycle_id='bike2' where id='service'"),"55P03");
 await e.observe("OLD NEW conflict");await e.terminal(lab.writer,"ROLLBACK","multi-statement no partial effect");
 expect((await lab.state()).mileage).toBe("1000.000");
 const writer=await e.begin(lab.writer,"multi-row contender");
 const pending=lab.writer.query("update motorcycles set current_mileage=4444 where id in('bike','bike2')");
 // PostgreSQL acquires UPDATE tuple locks before the row's trigger executes.
 // Ordinary-versus-ordinary waiting is not a promise of trigger-level NOWAIT.
 await e.wait("ordinary multi-row tuple wait before trigger",writer.pid,lab.backendPid(lab.maintenance));
 await e.terminal(lab.maintenance,"ROLLBACK","release second motorcycle");
 expect((await pending).rowCount).toBe(2);
 expect((await lab.observer.query("select current_mileage from motorcycles where id='bike'")).rows[0].current_mileage).toBe("1000.000");
 await e.terminal(lab.writer,"ROLLBACK","multi-row rollback restores all roots");
 expect(await e.graph("all participants rolled back")).toEqual(before);
});

it("POST R3 root creation initializes M transactionally; missing M fails closed without repair",async()=>{
 await e.begin(lab.writer,"root creation");await e.bike2();
 expect((await lab.writer.query("select health_private.acquire(array['bike2']) as witness")).rows[0].witness.m).toHaveProperty("bike2");
 expect((await lab.observer.query("select * from motorcycles where id='bike2'")).rowCount).toBe(0);
 await e.terminal(lab.writer,"ROLLBACK","root and M rollback");
 expect((await lab.observer.query("select * from health_private.motorcycle_guard where motorcycle_id='bike2'")).rowCount).toBe(0);
 await e.bike2();
 await lab.observer.query("delete from health_private.motorcycle_guard where motorcycle_id='bike'");
 const result=await outcome(op());expect(result).toMatchObject({error:{code:"55000"}});
 expect((await lab.observer.query("select * from health_private.motorcycle_guard where motorcycle_id='bike'")).rowCount).toBe(0);
 expect(await lab.state()).toMatchObject({snapshots:0,categories:0});
});

it("POST R5 implicit U FK waits behind parent deletion then rejects; both terminal outcomes observed",async()=>{
 const child=await lab.pool.connect();
 try{
  const parent=await e.begin(lab.writer,"U parent deletion");
  await lab.writer.query("delete from rahal_users where id='other'");
  const ref=await e.begin(child,"O FK insertion");
  const pending=child.query("insert into sync_owner_state(owner_id) values('other')").then(()=>({code:"00000"}),(error:any)=>({code:error.code}));
  await e.wait("installed boundary implicit U FK",ref.pid,parent.pid);
  await e.terminal(lab.writer,"COMMIT","U deletion");
  expect(await pending).toEqual({code:"23503"});await e.terminal(child,"ROLLBACK","FK rejection");
  expect((await lab.observer.query("select * from sync_owner_state where owner_id='other'")).rowCount).toBe(0);
 }finally{await child.query("rollback");child.release();}
});

it("POST R5 guarded motorcycle deletion rejects referencing insertion at G before FK; no partial child",async()=>{
 await e.bike2();await e.begin(lab.writer,"guarded parent deletion");
 await lab.writer.query("delete from motorcycles where id='bike2'");
 await e.begin(lab.maintenance,"referencing service insertion");
 await e.denied(lab.maintenance.query("insert into maintenance_records(id,motorcycle_id,completed_mileage,completed_at) values('ref','bike2',1,now())"),"55P03");
 await e.observe("G NOWAIT preempts FK wait");
 await e.terminal(lab.maintenance,"ROLLBACK","no referencing insert");
 await e.terminal(lab.writer,"COMMIT","guarded root deletion");
 expect((await lab.observer.query("select * from maintenance_records where id='ref'")).rowCount).toBe(0);
 expect((await lab.observer.query("select * from health_private.motorcycle_guard where motorcycle_id='bike2'")).rowCount).toBe(0);
});

it("POST R5 restricted publication unique index blocks privileged maintenance contender then DO NOTHING",async()=>{
 const stringify=JSON.stringify;let fingerprint="";
 const spy=vi.spyOn(JSON,"stringify").mockImplementation((value:any,replacer?:any,space?:any)=>{
  const encoded=stringify(value,replacer,space);
  if(value?.ownership&&value?.safeEvidence&&value?.utcTimeBucket)fingerprint=createHash("sha256").update(encoded).digest("hex");
  return encoded;
 });
 const gate=lab.barrier(s=>s.includes("select health_private.publish_v9"));
 const work=outcome(op());await gate.reached;
 try{
  const health=lab.trace.at(-1)!.pid;
  const contender=await e.begin(lab.maintenance,"privileged output unique contender");
  expect(fingerprint).toMatch(/^[0-9a-f]{64}$/);
  const pending=lab.maintenance.query(`insert into health_snapshots(id,motorcycle_id,ownership_epoch,ownership_started_at,
   calculation_version,input_fingerprint,calculated_at,overall_status,evidence_coverage,confidence)
   values('maintenance-loser','bike','epoch','2020-01-01','9.0.0',$1,$2,'INSUFFICIENT_EVIDENCE',0,0)
   on conflict(motorcycle_id,calculation_version,input_fingerprint) do nothing returning id`,[fingerprint,T]);
  await e.wait("restricted publication versus privileged unique contender",contender.pid,health);
  gate.resume();expect(await work).toHaveProperty("value");
  expect((await pending).rowCount).toBe(0);
  await e.terminal(lab.maintenance,"COMMIT","privileged unique loser no effect");
  expect(await lab.state()).toMatchObject({snapshots:1,categories:10});
  const indexes=(await lab.observer.query("select indexname,indexdef from pg_indexes where tablename='health_snapshots'")).rows;
  console.log("POST_BOUNDARY_UNIQUE",stringify({indexes,fingerprint,
   scope:"privileged maintenance contender, not an ordinary role output writer"}));
 }finally{gate.resume();await work;spy.mockRestore();}
});

it("POST R5 REINDEX waits inside restricted publication; maintenance commits then complete output",async()=>{
 const holder=await e.begin(lab.maintenance,"REINDEX");
 await lab.maintenance.query("reindex table health_snapshots");
 const work=outcome(op());
 try{
  const pid=await e.waitingHealth(holder.pid);await e.wait("REINDEX versus guarded publication",pid,holder.pid);
  await e.terminal(lab.maintenance,"COMMIT","REINDEX releases indexes");
  expect(await work).toHaveProperty("value");expect(await lab.state()).toMatchObject({snapshots:1,categories:10});
 }finally{await lab.maintenance.query("rollback");await work;}
});

it("POST R5 explicit laboratory relation timeout acknowledges rollback while maintenance remains active",async()=>{
 const holder=await e.begin(lab.maintenance,"relation maintenance");
 await lab.maintenance.query("lock table health_snapshots in access exclusive mode");
 let pid=0;
 const work=lab.runHealthTransaction(async tx=>{
  await lockExistingHealthOwner(tx,"owner");await authority.boundary.acquire(tx,"bike");
  await tx.execute(sql`set local lock_timeout='400ms'`);
  pid=Number((await tx.execute(sql`select pg_backend_pid() as pid`)).rows[0].pid);
  await tx.execute(sql`select * from health_snapshots`);
 });
 for(let n=0;!pid&&n<100;n++)await new Promise(r=>setTimeout(r,5));
 await e.wait("400ms lab-only relation bound",pid,holder.pid);
 const result=await work;expect(result).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED"});
 expect((result as any).rejection.cause.code).toBe("55P03");
 await e.terminal(lab.maintenance,"COMMIT","maintenance unaffected");
 expect(await lab.state()).toMatchObject({snapshots:0,categories:0});
 console.log("POST_BOUNDARY_LAB_TIMEOUT",JSON.stringify({result,budget:"400ms laboratory only, not a production safety proof"}));
});

for(const category of ["brakes","maintenance"])it(`POST R5 failure at category ${category} rolls back snapshot and preceding categories`,async()=>{
 await lab.observer.query(`create function public.post_fault() returns trigger language plpgsql as $$
 begin if NEW.category_id='${category}' then raise exception 'post-boundary category fault'; end if; return NEW; end $$;
 create trigger post_fault before insert on health_category_results for each row execute function public.post_fault()`);
 try{
  const result=await outcome(op());expect(result).toHaveProperty("error");
  expect(e.commands.some(c=>c.text==="ROLLBACK"&&c.phase==="SETTLED")).toBe(true);
  expect(await lab.state()).toMatchObject({snapshots:0,categories:0,mileage:"1000.000"});
  console.log("POST_BOUNDARY_ATOMICITY",JSON.stringify({category,result}));
 }finally{await lab.observer.query("drop trigger post_fault on health_category_results;drop function public.post_fault()");}
});

for(const change of ["owner","epoch","subscription","source"] as const)
it(`POST consumer ${change} change after publication commit before independent authorization`,async()=>{
 if(change==="subscription"){
  await e.bike2();
  await lab.writer.query("update motorcycles set created_at='2000-01-01' where id='bike2';update motorcycles set garage_access_type='SUBSCRIPTION_ONLY' where id='bike'");
  await lab.writer.query(`insert into billing_subscriptions(id,user_id,status,current_period_ends_at,
   provider,provider_subscription_id,product_id,provider_event_time)
   values('sub','owner','ACTIVE','2026-10-28','MOCK','synthetic-sub','rahal_plus_monthly',now())`);
 }
 let published=false,changed=false,stored:any;
 lab.setHook(async text=>{
  if(text.includes("select health_private.publish_v9"))published=true;
  if(text==="COMMIT"&&published&&!changed){
   changed=true;stored=await e.graph("acknowledged server publication before "+change);
   await e.begin(lab.writer,"post-publication "+change);
   if(change==="owner")await lab.writer.query("update motorcycles set owner_id='other' where id='bike'");
   if(change==="epoch")await lab.writer.query(`update motorcycle_ownerships set status='HISTORICAL',ended_at='2026-10-27' where id='epoch';
    insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status,started_at) values('new-epoch','bike','owner','CURRENT','2026-10-27')`);
   if(change==="subscription")await lab.writer.query("update billing_subscriptions set status='REVOKED' where id='sub'");
   if(change==="source")await lab.writer.query("update motorcycles set current_mileage=9999 where id='bike'");
   await e.terminal(lab.writer,"COMMIT","change before consumer authorization");
  }
 });
 const result=await outcome(op());expect(changed).toBe(true);
 if(change==="owner"||change==="epoch")expect(result).toEqual({value:null});
 if(change==="subscription")expect(result).toMatchObject({error:{name:"GarageLockedError"}});
 if(change==="source")expect(result).toHaveProperty("value");
 const after=await e.graph("consumer outcome "+change);
 expect(after.health_snapshots).toEqual(stored.health_snapshots);
 expect(after.health_category_results).toEqual(stored.health_category_results);
 console.log("POST_BOUNDARY_CONSUMER",JSON.stringify({change,result,
  interpretation:change==="source"?"source freshness is protected at publication, not promised through delivery":"consumer reauthorization withholds; committed history remains"}));
});

for(const mode of ["concurrent","return-pending","throw-pending"] as const)
it(`POST executor genuinely blocked PostgreSQL query drains before rollback: ${mode}`,async()=>{
 const holder=await e.begin(lab.writer,"native row blocker");
 await lab.writer.query("select id from motorcycles where id='bike' for update");
 let retained:any,execute:any,pid=0,callbackEnded=false,firstSettled=false,allow!:()=>void,attempted!:()=>void;
 const proceed=new Promise<void>(r=>allow=r),admissionAttempt=new Promise<void>(r=>attempted=r);
 const work=lab.runHealthTransaction(async tx=>{
  retained=tx;execute=tx.execute;
  pid=Number((await tx.execute(sql`select pg_backend_pid() as pid,pg_current_xact_id()::text as xid`)).rows[0].pid);
  const first=tx.execute(sql`select id from motorcycles where id='bike' for update`).then(r=>{firstSettled=true;return r;});
  await proceed;
  if(mode==="concurrent"){
   await expect(tx.execute(sql`select 9876 as forbidden_second_call`)).rejects.toThrow("CONCURRENT");
   attempted();await first;
  }else{
   // Pending promise is observed; the executor must drain it after callback exit.
   void first.catch(()=>{});attempted();callbackEnded=true;
   if(mode==="throw-pending")throw Error("explicit callback fault while native SQL active");
  }
 });
 try{
  for(let n=0;!pid&&n<100;n++)await new Promise(r=>setTimeout(r,5));
  await e.wait("actual native executor in-flight row lock",pid,holder.pid);
  expect(firstSettled).toBe(false);allow();await admissionAttempt;
  if(mode!=="concurrent"){
   expect(callbackEnded).toBe(true);await new Promise(r=>setTimeout(r,5));
   await expect(retained.execute(sql`select 9876 as forbidden_closing_object`)).rejects.toThrow("CLOSED");
   await expect(execute(sql`select 9876 as forbidden_closing_method`)).rejects.toThrow("CLOSED");
  }
  expect(e.commands.filter(c=>c.pid===pid).some(c=>c.text.includes("9876")||c.text==="ROLLBACK")).toBe(false);
  await e.observe("native statement still active while new admission denied",[pid,holder.pid]);
  await e.terminal(lab.writer,"COMMIT","native blocker release");
  const result=await work;
  expect(firstSettled).toBe(true);expect(result).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED",disposition:"RELEASED_CLEAN"});
  const count=e.commands.length;
  await expect(retained.execute(sql`select 9876 as forbidden_closed_object`)).rejects.toThrow("CLOSED");
  await expect(execute(sql`select 9876 as forbidden_closed_method`)).rejects.toThrow("CLOSED");
  expect(e.commands).toHaveLength(count);
  const first=e.commands.find(c=>c.pid===pid&&c.text.includes("for update")&&c.text.includes("motorcycles"))!;
  const rollback=e.commands.find(c=>c.pid===pid&&c.text==="ROLLBACK")!;
  expect(first.phase).toBe("SETTLED");expect(rollback.phase).toBe("SETTLED");expect(first.settledOrder).toBeLessThan(rollback.order);
  const next=await lab.runHealthTransaction(async tx=>{
   await tx.execute(sql`select 1 as safe_next_checkout`);
   return (await tx.execute(sql`select pg_backend_pid() as pid`)).rows[0].pid;
  });
  expect(next.kind).toBe("COMMITTED");
  await e.observe("settled executor and safe subsequent checkout");
  expect(await lab.state()).toMatchObject({snapshots:0,categories:0,mileage:"1000.000"});
  console.log("POST_BOUNDARY_NATIVE_EXECUTOR",JSON.stringify({mode,pid,result,next,first,rollback,
   terminationClaim:"none; clean idle reuse, not backend termination"}));
 }finally{allow();await lab.writer.query("rollback");await work;}
});
