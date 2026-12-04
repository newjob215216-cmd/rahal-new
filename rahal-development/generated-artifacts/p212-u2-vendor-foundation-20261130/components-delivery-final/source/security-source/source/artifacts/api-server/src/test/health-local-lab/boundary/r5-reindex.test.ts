// Native REINDEX/route schedules only. No runtime SQL, authority or budgets change.
import {beforeAll,beforeEach,afterEach,afterAll,it,expect,vi} from "vitest";
import * as lab from "../h4-local.fixture";
import * as evidence from "./native-evidence";
import {createLocalAuthority} from "./authority";
const outcomes:any[]=[];
vi.mock("@workspace/db",async()=>{
 const f=await import("../h4-local.fixture");
 return{db:f.db,pool:f.pool,runHealthTransaction:async(work:any)=>{
  const r=await f.runHealthTransaction(work);outcomes.push(r);return r;
 }};
});
vi.mock("../../../lib/authenticatedUser",()=>({authenticatedUserId:()=>"owner"}));
const route=await import("../../../routes/healthIntelligence");
const command="REINDEX INDEX public.health_snapshots_pkey";
const T=new Date("2026-10-27T10:01:00.123Z");
const categories=["brakes","chain_final_drive","electrical_battery","engine_drivetrain",
 "evidence_coverage","fluids","maintenance","service_history","suspension","tires"];
let serial=0,currentCase="",key:Buffer,uninstall:()=>void,originalLog=console.log;
let before:any,target:any;
const pids=new Set<number>(),restores:Array<()=>void>=[];
const commands:Array<any>=[];
function record(event:string,data:any={}){
 console.log("R5_REINDEX",JSON.stringify({order:++serial,ns:process.hrtime.bigint().toString(),
  case:currentCase,event,...data}));
}
function errorInfo(e:any){return{name:e?.name??null,code:e?.code??e?.cause?.code??null};}
function summary(r:any){return{kind:r.kind,outcome:r.outcome,disposition:r.disposition,
 phase:r.phase,executorOutcome:r.executorOutcome,hasValue:"value" in r,
 ...(r.rejection?{rejection:errorInfo(r.rejection.cause??r.rejection)}:{})};}
function track(client:any){
 const pid=lab.backendPid(client);pids.add(pid);
 const query=client.query.bind(client);
 const ack=(m:any)=>{
  if(["BEGIN","COMMIT","ROLLBACK","REINDEX"].includes(m.text))
   record("NATIVE_COMMAND_ACK",{pid,command:m.text});
 };
 client.connection.on("commandComplete",ack);
 client.query=(...args:any[])=>{
  const text=typeof args[0]==="string"?args[0]:args[0].text;
  const kind=text===command?command:/^(BEGIN|COMMIT|ROLLBACK)$/i.test(text)?text.toUpperCase():
   text.includes("select health_private.publish_v9")?"PUBLICATION":null;
  const row=kind?{pid,kind,dispatchedNs:process.hrtime.bigint().toString()}:null;
  if(row){commands.push(row);record("QUERY_DISPATCH",row);}
  const settle=(e:any,r:any)=>{
   if(row){Object.assign(row,{settledNs:process.hrtime.bigint().toString(),
    ...(e?{error:errorInfo(e)}:{command:r?.command})});record("QUERY_SETTLED",row);}
  };
  if(typeof args.at(-1)==="function"){
   const cb=args.pop();return query(...args,(e:any,r:any)=>{settle(e,r);cb(e,r);});
  }
  return query(...args).then((r:any)=>{settle(null,r);return r;},
   (e:any)=>{settle(e,null);throw e;});
 };
 restores.push(()=>{client.query=query;client.connection.off("commandComplete",ack);});
}
const start=()=>route.calculateAndPersist(lab.db,"bike","owner",{query:{}} as any)
 .then(value=>({value}),error=>({error:errorInfo(error)}));
async function participant(client:any,label:string){
 expect((await client.query("BEGIN")).command).toBe("BEGIN");
 const identity=(await client.query("select pg_backend_pid() pid,pg_current_xact_id()::text xid")).rows[0];
 record("PARTICIPANT",{label,...identity});return identity;
}
async function observe(label:string,ids=Array.from(pids)){
 const activity=(await lab.observer.query(`select pid,application_name,state,backend_xid::text,
  xact_start::text,wait_event_type,wait_event,pg_blocking_pids(pid) blockers
  from pg_stat_activity where pid=any($1::int[]) order by pid`,[ids])).rows;
 const locks=(await lab.observer.query(`select pid,locktype,mode,granted,relation::int oid,
  relation::regclass::text relation,transactionid::text,virtualxid,virtualtransaction,page,tuple
  from pg_locks where pid=any($1::int[]) order by pid,locktype,mode,relation`,[ids])).rows;
 const r={label,activity,locks};record("OBSERVATION",r);return r;
}
async function waiting(waiter:number,blocker:number,label:string){
 // A safety wait cap is not a successful timeout contract or a scheduling delay.
 await lab.waitForBlock(waiter,blocker,label);
 const r=await observe(label,[waiter,blocker]);
 expect(r.activity.find(a=>a.pid===waiter)?.blockers).toContain(blocker);
 expect(r.activity.find(a=>a.pid===blocker)?.blockers).not.toContain(waiter);
 expect(r.activity.find(a=>a.pid===waiter)?.backend_xid).toBeTruthy();
 expect(r.activity.find(a=>a.pid===blocker)?.backend_xid).toBeTruthy();
 return r;
}
async function terminal(client:any,kind:"COMMIT"|"ROLLBACK",label:string){
 const pid=lab.backendPid(client);
 expect((await client.query(kind)).command).toBe(kind);
 const state=(await lab.observer.query(
  "select pid,state,backend_xid::text,xact_start from pg_stat_activity where pid=$1",[pid])).rows[0];
 expect(state).toMatchObject({state:"idle",backend_xid:null,xact_start:null});
 record("PARTICIPANT_TERMINAL",{label,pid,command:kind,acknowledged:true,state});
}
function sources(g:any){
 return Object.fromEntries(Object.entries(g).filter(([name])=>
  !["health_snapshots","health_category_results","guards"].includes(name)));
}
async function graph(label:string){
 const g=await evidence.graph(label);
 record("INDEPENDENT_STATE",{label,state:g});return g;
}
async function complete(result:any,label:string){
 record("HEALTH_RESULT",{label,...("error" in result?{error:result.error}:{value:result.value}),
  adapterOutcomes:outcomes.map(summary)});
 const g=await graph(label);
 expect(sources(g),"admitted source inputs unchanged").toEqual(sources(before));
 if("error" in result){
  expect(g.health_snapshots).toHaveLength(0);expect(g.health_category_results).toHaveLength(0);
  expect(outcomes.at(-1)).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED"});
  throw Error("Actual Health operation rejected; qualification fails ("+result.error.code+")");
 }
 expect(result.value).toBeTruthy();
 expect(outcomes.at(-1)).toMatchObject({kind:"COMMITTED",outcome:"COMMIT_CONFIRMED",
  disposition:"RELEASED_CLEAN"});
 expect(g.health_snapshots).toHaveLength(1);expect(g.health_category_results).toHaveLength(10);
 const s=g.health_snapshots[0],v=result.value;
 expect(s).toMatchObject({motorcycle_id:"bike",ownership_epoch:"epoch",calculation_version:"9.0.0",
  overall_score:v.overallScore,overall_status:v.overallStatus,evidence_coverage:v.evidenceCoverage,
  confidence:v.confidence,warnings:v.warnings,positive_factors:v.positiveFactors,
  negative_factors:v.negativeFactors,missing_evidence:v.missingEvidence});
 expect(s.input_fingerprint).toMatch(/^[0-9a-f]{64}$/);
 expect(new Date(s.calculated_at).toISOString()).toBe(T.toISOString());
 expect(new Date(v.calculatedAt).toISOString()).toBe(T.toISOString());
 expect(g.health_category_results.map((c:any)=>c.category_id).sort()).toEqual(categories);
 for(const c of g.health_category_results){
  const r=v.categories.find((x:any)=>x.id===c.category_id);
  expect(c).toMatchObject({snapshot_id:s.id,score:r.score,status:r.status,confidence:r.confidence,
   evidence_coverage:r.evidenceCoverage,positive_factors:r.positiveFactors,
   negative_factors:r.negativeFactors,warnings:r.warnings,missing_evidence:r.missingEvidence,
   evidence_count:r.evidenceCount});
 }
 return g;
}
async function index(label:string){
 const r=(await lab.observer.query(`select c.oid::int oid,n.nspname schema,c.relname name,
  c.relfilenode::text filenode,t.relname table_name,a.amname method,i.indisprimary,
  i.indisunique,i.indisvalid,i.indisready,pg_get_indexdef(c.oid) definition
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  join pg_index i on i.indexrelid=c.oid join pg_class t on t.oid=i.indrelid
  join pg_am a on a.oid=c.relam where c.oid='public.health_snapshots_pkey'::regclass`)).rows[0];
 expect(r).toMatchObject({schema:"public",name:"health_snapshots_pkey",table_name:"health_snapshots",
  method:"btree",indisprimary:true,indisunique:true,indisvalid:true,indisready:true});
 expect(r.definition).toBe("CREATE UNIQUE INDEX health_snapshots_pkey ON public.health_snapshots USING btree (id)");
 record("INSTALLED_INDEX",{label,command,index:r});return r;
}
async function noResources(label:string){
 const r=await observe(label);
 expect(r.activity.every(a=>a.state==="idle"&&!a.backend_xid&&!a.xact_start)).toBe(true);
 expect(r.locks).toHaveLength(0);
 record("RESOURCES_RELEASED",{label,pids:Array.from(pids),allIdle:true,noLocks:true});
}
beforeAll(async()=>{
 originalLog=console.log;
 console.log=(...args:any[])=>{
  if(args[0]==="CORRECTION_BOOTSTRAP"||args[0]==="CORRECTION_LEASE")return;
  originalLog(...args);
 };
 lab.pool.on("connect",track);await lab.start();track(lab.writer);track(lab.maintenance);
 key=(await lab.observer.query("select key from health_private.authority_key")).rows[0].key;
 const authority=createLocalAuthority(key);uninstall=authority.install(lab.pool);
 (lab.db as any).healthPrototypeBoundary=authority.boundary;
 const settings=(await lab.maintenance.query(`select current_setting('lock_timeout') lock_timeout,
  current_setting('statement_timeout') statement_timeout,
  current_setting('idle_in_transaction_session_timeout') idle_timeout,
  current_setting('deadlock_timeout') deadlock_timeout,
  current_setting('transaction_isolation') isolation`)).rows[0];
 record("SETTINGS",{settings,origin:"unchanged private fixture; no production bound is inferred"});
});
beforeEach(async context=>{
 currentCase=context.task.name;outcomes.length=0;commands.length=0;
 vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(T);
 const preserved=currentCase.startsWith("D ");
 if(!preserved){
  await lab.observer.query("truncate health_private.motorcycle_guard");await lab.reset();
 }else record("BASELINE_PRESERVED",{fixtureReset:false,indexRewrite:false,
  purpose:"separate operation on exactly the state left by committed maintenance"});
 target=await index("before");before=await graph("baseline");
 expect(before.health_snapshots).toHaveLength(preserved?1:0);
 expect(before.health_category_results).toHaveLength(preserved?10:0);
 await noResources("baseline participants");
 // The controls need their own independent publication PID/XID/lock receipts.
 // Case C replaces this with its explicit held-publication barrier/observation.
 lab.setHook(async(text,_r,client)=>{
  if(text.includes("select health_private.publish_v9"))
   await observe("publication statement completed before COMMIT",
    [lab.backendPid(client),lab.backendPid(lab.maintenance)]);
 });
});
afterEach(async()=>{
 lab.setHook(undefined);
 // Failure cleanup only, never presented as a successful maintenance outcome.
 await terminal(lab.maintenance,"ROLLBACK","cleanup after scheduled terminal or failure");
 await terminal(lab.writer,"ROLLBACK","unused writer cleanup");
 record("ADAPTER_OUTCOMES",{results:outcomes.map(summary)});
 await graph("final independent state");await noResources("after schedule");
 vi.useRealTimers();
});
afterAll(async()=>{
 uninstall?.();delete (lab.db as any).healthPrototypeBoundary;lab.pool.off("connect",track);
 for(const undo of restores)undo();
 await lab.stop();key?.fill(0);console.log=originalLog;
 record("CLIENT_CLEANUP",{pids:Array.from(pids),poolTotal:lab.pool.totalCount,poolIdle:lab.pool.idleCount});
});

it("A clean actual Health publication with no maintenance",async()=>{
 await complete(await start(),"clean publication");
});

it("B completed native REINDEX retained before Health; actual index wait then both commit",async()=>{
 const maintenance=await participant(lab.maintenance,"maintenance first");
 expect((await lab.maintenance.query(command)).command).toBe("REINDEX");
 const held=await observe("real REINDEX completed; transaction and exact index lock retained",[maintenance.pid]);
 expect(held.locks).toEqual(expect.arrayContaining([
  expect.objectContaining({pid:maintenance.pid,oid:target.oid,mode:"AccessExclusiveLock",granted:true}),
  expect.objectContaining({pid:maintenance.pid,relation:"health_snapshots",mode:"ShareLock",granted:true}),
 ]));
 const work=start();
 try{
  const health=await evidence.waitingHealth(maintenance.pid);
  const r=await waiting(health,maintenance.pid,"Health -> REINDEX exact output index");
  expect(r.locks).toEqual(expect.arrayContaining([
   expect.objectContaining({pid:health,oid:target.oid,mode:"AccessShareLock",granted:false}),
  ]));
  // Do not ask the observer's planner to reopen the locked application index.
  // Full independent graph comparisons bracket this maintenance transaction.
  await terminal(lab.maintenance,"COMMIT","REINDEX release after observer-confirmed Health wait");
  await complete(await work,"after REINDEX release");
  const rebuilt=await index("committed maintenance");
  expect(rebuilt.oid).toBe(target.oid);expect(rebuilt.filenode).not.toBe(target.filenode);
 }finally{
  // Always unblock the real transaction before awaiting a failed schedule.
  await lab.maintenance.query("ROLLBACK");await work;
 }
});

it("C Health publication established first; native REINDEX waits until Health commit",async()=>{
 const gate=lab.barrier(text=>text.includes("select health_private.publish_v9"));
 const work=start();let maintenanceWork:Promise<any>|undefined;
 try{
  await gate.reached;
  const health=lab.trace.at(-1)!.pid;
  const visible=await graph("publication statement completed but uncommitted");
  expect(visible.health_snapshots).toHaveLength(0);expect(visible.health_category_results).toHaveLength(0);
  expect(sources(visible)).toEqual(sources(before));
  const established=await observe("Health owns completed uncommitted output before maintenance",[health]);
  expect(established.locks).toEqual(expect.arrayContaining([
   expect.objectContaining({pid:health,relation:"health_snapshots",mode:"RowExclusiveLock",granted:true}),
   // Do not infer retained index lock strength from the INSERT's table lock.
   expect.objectContaining({pid:health,oid:target.oid,mode:"AccessShareLock",granted:true}),
  ]));
  const maintenance=await participant(lab.maintenance,"maintenance after publication");
  // Immediate result capture prevents an unhandled rejection without suppressing it.
  maintenanceWork=lab.maintenance.query(command).then(value=>({value}),error=>({error:errorInfo(error)}));
  const r=await waiting(maintenance.pid,health,"REINDEX -> established Health publication");
  expect(r.locks).toEqual(expect.arrayContaining([
   expect.objectContaining({pid:maintenance.pid,relation:"health_snapshots",mode:"ShareLock",granted:false}),
  ]));
  record("RELEASE_PUBLICATION",{health,maintenance:maintenance.pid});
  gate.resume();
  const rebuilt=await maintenanceWork;
  record("MAINTENANCE_RESULT",{pid:maintenance.pid,
   ...("error" in rebuilt?{error:rebuilt.error}:{command:rebuilt.value.command})});
  if("error" in rebuilt){
   await terminal(lab.maintenance,"ROLLBACK","failed maintenance cleanup, not success");
   await work;throw Error("REINDEX rejected: "+rebuilt.error.code);
  }
  expect(rebuilt.value.command).toBe("REINDEX");
  await terminal(lab.maintenance,"COMMIT","maintenance after Health releases output");
  await complete(await work,"Health first; maintenance finishes");
  const after=await index("committed maintenance");
  expect(after.oid).toBe(target.oid);expect(after.filenode).not.toBe(target.filenode);
 }finally{
  gate.resume();
  if(maintenanceWork)await maintenanceWork;
  await lab.maintenance.query("ROLLBACK");await work;
 }
});

it("D independent clean actual Health publication after maintenance schedules",async()=>{
 const after=await complete(await start(),"separate post-maintenance clean control");
 expect(after,"complete winner and sources remain immutable without fixture/index repair").toEqual(before);
 expect(await index("post-maintenance control")).toEqual(target);
});
