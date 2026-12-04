// Approved post-query hook injects only AFTER real publication + native REINDEX wait.
import {it,expect,vi} from "vitest";
import fs from "node:fs";
import * as lab from "../h4-local.fixture";
import * as evidence from "./native-evidence";
import {createLocalAuthority} from "./authority";
const outcomes:any[]=[];
vi.mock("@workspace/db",async()=>{
 const f=await import("../h4-local.fixture");
 return{db:f.db,pool:f.pool,runHealthTransaction:async(work:any)=>{
  const result=await f.runHealthTransaction(work);outcomes.push(result);return result;
 }};
});
vi.mock("../../../lib/authenticatedUser",()=>({authenticatedUserId:()=>"owner"}));
const route=await import("../../../routes/healthIntelligence");
const command="REINDEX INDEX public.health_snapshots_pkey";
const T=new Date("2026-10-27T10:01:00.123Z");
const categoryIds=["brakes","chain_final_drive","electrical_battery","engine_drivetrain",
 "evidence_coverage","fluids","maintenance","service_history","suspension","tires"];
let order=0,operation="setup";
const events:any[]=[],pids=new Set<number>(),restores:Array<()=>void>=[];
function record(event:string,data:any={}){
 const row={order:++order,ns:process.hrtime.bigint().toString(),operation,event,...data};
 events.push(row);console.log("R5_ROLLBACK",JSON.stringify(row));return row;
}
const errorInfo=(e:any)=>({name:e?.name??null,code:e?.code??e?.cause?.code??null});
const outcome=(r:any)=>({kind:r.kind,outcome:r.outcome,disposition:r.disposition,hasValue:"value" in r,
 rejection:r.rejection?errorInfo(r.rejection):null});
function track(client:any){
 const pid=lab.backendPid(client);pids.add(pid);const query=client.query.bind(client);
 const ack=(m:any)=>{
  if(["BEGIN","COMMIT","ROLLBACK","REINDEX"].includes(m.text))record("WIRE_COMMAND_COMPLETE",{pid,command:m.text});
 };
 const ready=(m:any)=>record("WIRE_READY",{pid,status:m.status});
 client.connection.on("commandComplete",ack);client.connection.on("readyForQuery",ready);
 client.query=(...args:any[])=>{
  const text=typeof args[0]==="string"?args[0]:args[0].text;
  const kind=text===command?"REINDEX":/^(BEGIN|COMMIT|ROLLBACK)$/i.test(text)?text.toUpperCase():
   text.includes("select health_private.publish_v9")?"PUBLICATION":null;
  const began=kind?record("QUERY_DISPATCH",{pid,kind,status:client.getTransactionStatus()}):undefined;
  const settled=(error:any,result:any)=>{
   if(began)record("QUERY_SETTLED",{dispatchOrder:began.order,pid,kind,status:client.getTransactionStatus(),
    ...(error?{error:errorInfo(error)}:{command:result?.command})});
  };
  if(typeof args.at(-1)==="function"){
   const cb=args.pop();return query(...args,(e:any,r:any)=>{settled(e,r);cb(e,r);});
  }
  return query(...args).then((r:any)=>{settled(null,r);return r;},(e:any)=>{settled(e,null);throw e;});
 };
 restores.push(()=>{client.query=query;client.connection.off("commandComplete",ack);client.connection.off("readyForQuery",ready);});
}
const start=()=>route.calculateAndPersist(lab.db,"bike","owner",{query:{}} as any)
 .then(value=>({value}),error=>({error:errorInfo(error)}));
async function observe(label:string){
 const ids=Array.from(pids);
 const activity=(await lab.observer.query(`select pid,state,backend_xid::text,xact_start::text,
  wait_event_type,wait_event,pg_blocking_pids(pid) blockers from pg_stat_activity
  where pid=any($1::int[]) order by pid`,[ids])).rows;
 const locks=(await lab.observer.query(`select pid,locktype,mode,granted,relation::int oid,
  relation::regclass::text relation,transactionid::text,virtualxid,virtualtransaction
  from pg_locks where pid=any($1::int[]) order by pid,locktype,mode,relation`,[ids])).rows;
 record("OBSERVATION",{label,activity,locks});return{activity,locks};
}
async function index(label:string){
 const r=(await lab.observer.query(`select c.oid::int oid,c.relfilenode::text filenode,
  i.indrelid::int table_oid,i.indisprimary,i.indisunique,i.indisvalid,i.indisready,
  pg_get_indexdef(c.oid) definition from pg_class c join pg_index i on i.indexrelid=c.oid
  where c.oid='public.health_snapshots_pkey'::regclass`)).rows[0];
 expect(r).toMatchObject({indisprimary:true,indisunique:true,indisvalid:true,indisready:true,
  definition:"CREATE UNIQUE INDEX health_snapshots_pkey ON public.health_snapshots USING btree (id)"});
 record("INDEX",{label,index:r});return r;
}
async function sequences(client:any,label:string){
 // Existing SECURITY DEFINER reader, projecting only non-authority fields.
 const row=(await client.query(`select state->>'setupOid' setup_oid,state->>'publishOid' publish_oid,
  state->>'setupValue' setup_value,state->>'publishValue' publish_value,
  state->'setupCalled' setup_called,state->'publishCalled' publish_called
  from(select health_private.objects() state) s`)).rows[0];
 record("SEQUENCES",{label,pid:lab.backendPid(client),...row});return row;
}
async function borrowSequences(pid:number,label:string){
 const clients:any[]=[];
 try{
  const count=lab.pool.totalCount;
  for(let n=0;n<count;n++){
   const client=await lab.pool.connect();clients.push(client);
   if(lab.backendPid(client)===pid)return await sequences(client,label);
  }
  throw Error("Established backend was not available for sequence observation");
 }finally{for(const c of clients)c.release();}
}
const protectedGraph=(g:any)=>Object.fromEntries(Object.entries(g)
 .filter(([k])=>!["health_snapshots","health_category_results"].includes(k)));

it("real Health rollback while native REINDEX waits, then independent fresh publication",async()=>{
 const log=console.log;
 console.log=(...a:any[])=>{if(a[0]!=="CORRECTION_BOOTSTRAP"&&a[0]!=="CORRECTION_LEASE")log(...a);};
 let key:Buffer|undefined,uninstall:undefined|(()=>void),started=false;
 let resume!:()=>void,arrive!:()=>void;
 const reached=new Promise<void>(r=>arrive=r),released=new Promise<void>(r=>resume=r);
 let work:ReturnType<typeof start>|undefined,maintenanceWork:Promise<any>|undefined;
 let held:any,heldSequences:any,freshHeld:any;
 try{
  lab.pool.on("connect",track);await lab.start();started=true;track(lab.writer);track(lab.maintenance);
  key=(await lab.observer.query("select key from health_private.authority_key")).rows[0].key;
  const authority=createLocalAuthority(key!);uninstall=authority.install(lab.pool);
  (lab.db as any).healthPrototypeBoundary=authority.boundary;
  vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(T);
  await lab.observer.query("truncate health_private.motorcycle_guard");await lab.reset();
  const target=await index("baseline");
  const before=await evidence.graph("baseline");
  expect(before.health_snapshots).toHaveLength(0);expect(before.health_category_results).toHaveLength(0);
  record("SETTINGS",{rows:(await lab.maintenance.query(`select current_setting('lock_timeout') lock_timeout,
   current_setting('statement_timeout') statement_timeout,current_setting('idle_in_transaction_session_timeout') idle_timeout,
   current_setting('transaction_isolation') isolation,current_setting('search_path') search_path`)).rows});
  operation="failed Health";
  lab.setHook(async(text,_result,client)=>{
   if(!text.includes("select health_private.publish_v9"))return;
   expect(client.getTransactionStatus()).toBe("T");
   held=(await client.query(`select pg_backend_pid() pid,pg_current_xact_id()::text xid,
    (select jsonb_agg(to_jsonb(s)) from health_snapshots s) snapshots,
    (select jsonb_agg(to_jsonb(c) order by category_id) from health_category_results c) categories`)).rows[0];
   expect(held.snapshots).toHaveLength(1);expect(held.categories).toHaveLength(10);
   heldSequences=await sequences(client,"completed uncommitted failed publication");
   record("HEALTH_PUBLICATION_HELD",{...held,status:client.getTransactionStatus()});
   arrive();await released;
   record("INJECT_FAILURE",{pid:held.pid,xid:held.xid,status:client.getTransactionStatus(),
    seam:"existing post-publication query hook; no SQL/ACK substitution"});
   throw Object.assign(new Error("Test-only failure after proven REINDEX wait"),{code:"R5_TEST_ONLY_REJECTION"});
  });
  work=start();await reached;
  const invisible=await evidence.graph("uncommitted Health output before maintenance starts");
  expect(invisible).toEqual(before);
  const established=await observe("real established Health before maintenance");
  expect(established.activity.find(r=>r.pid===held.pid)?.backend_xid).toBe(held.xid);
  expect(established.locks).toEqual(expect.arrayContaining([
   expect.objectContaining({pid:held.pid,oid:target.table_oid,mode:"RowExclusiveLock",granted:true}),
   expect.objectContaining({pid:held.pid,oid:target.oid,mode:"AccessShareLock",granted:true}),
  ]));
  expect((await lab.maintenance.query("BEGIN")).command).toBe("BEGIN");
  const maintenance=(await lab.maintenance.query("select pg_backend_pid() pid,pg_current_xact_id()::text xid")).rows[0];
  record("MAINTENANCE_BEGIN",{...maintenance,command});
  maintenanceWork=lab.maintenance.query(command).then(value=>({value}),error=>({error:errorInfo(error)}));
  await lab.waitForBlock(maintenance.pid,held.pid,"actual REINDEX -> established failing Health");
  const waiting=await observe("native REINDEX blocked before failure injection");
  const waiter=waiting.activity.find(r=>r.pid===maintenance.pid);
  expect(waiter).toMatchObject({backend_xid:maintenance.xid,wait_event_type:"Lock"});
  expect(waiter.blockers).toContain(held.pid);
  expect(waiting.activity.find(r=>r.pid===held.pid)?.blockers).not.toContain(maintenance.pid);
  expect(waiting.locks).toEqual(expect.arrayContaining([
   expect.objectContaining({pid:maintenance.pid,oid:target.table_oid,mode:"ShareLock",granted:false}),
  ]));
  const proven=record("WAIT_PROVEN",{health:held.pid,healthXid:held.xid,maintenance:maintenance.pid,
   maintenanceXid:maintenance.xid,tableOid:target.table_oid,indexOid:target.oid});
  resume();
  const failed=await work;
  record("FAILED_HEALTH_RESULT",{...failed,adapter:outcome(outcomes.at(-1))});
  expect("error" in failed).toBe(true);
  expect(failed).toEqual({error:{name:"Error",code:"R5_TEST_ONLY_REJECTION"}});
  expect(outcomes).toHaveLength(1);
  expect(outcome(outcomes.at(-1))).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED",
   disposition:"RELEASED_CLEAN",hasValue:false});
  const rollback=events.find(e=>e.order>proven.order&&e.event==="QUERY_DISPATCH"&&e.pid===held.pid&&e.kind==="ROLLBACK");
  expect(rollback?.status).toBe("T");
  expect(events.some(e=>e.order>rollback.order&&e.event==="WIRE_COMMAND_COMPLETE"&&e.pid===held.pid&&e.command==="ROLLBACK")).toBe(true);
  expect(events.some(e=>e.order>rollback.order&&e.event==="QUERY_SETTLED"&&e.pid===held.pid&&
   e.kind==="ROLLBACK"&&e.command==="ROLLBACK"&&e.status==="I")).toBe(true);
  expect(events.some(e=>e.order>proven.order&&e.event==="QUERY_DISPATCH"&&e.pid===held.pid&&e.kind==="COMMIT")).toBe(false);
  const rebuilt=await maintenanceWork;
  record("MAINTENANCE_REINDEX_RESULT","error" in rebuilt?{error:rebuilt.error}:{command:rebuilt.value.command});
  expect("error" in rebuilt).toBe(false);expect(rebuilt.value.command).toBe("REINDEX");
  expect((await lab.maintenance.query("COMMIT")).command).toBe("COMMIT");
  record("MAINTENANCE_COMMIT",{pid:maintenance.pid,xid:maintenance.xid,acknowledged:true});
  const settled=await observe("both original transactions terminal");
  expect(settled.activity.every(r=>r.state==="idle"&&r.backend_xid===null&&r.xact_start===null)).toBe(true);
  expect(settled.locks).toEqual([]);
  const afterMaintenance=await index("maintenance committed after Health rollback");
  expect(afterMaintenance.oid).toBe(target.oid);expect(afterMaintenance.filenode).not.toBe(target.filenode);
  const failedGraph=await evidence.graph("failed operation absent after acknowledged rollback and maintenance COMMIT");
  expect(failedGraph).toEqual(before);
  lab.setHook(undefined);
  const rolledBackSequences=await borrowSequences(held.pid,"after acknowledged ROLLBACK");
  expect(rolledBackSequences).toEqual(heldSequences);
  expect(heldSequences).toMatchObject({setup_value:"2",publish_value:"2",setup_called:true,publish_called:true});
  record("ROLLBACK_PROVED",{pid:held.pid,xid:held.xid,failedSnapshotId:held.snapshots[0].id,
   snapshots:0,categories:0,protectedGraphUnchanged:true,sequenceAdvancementRetained:true});
  operation="fresh Health";
  lab.setHook(async(text,_r,client)=>{
   if(!text.includes("select health_private.publish_v9"))return;
   freshHeld={pid:lab.backendPid(client),
    xid:(await client.query("select pg_current_xact_id()::text xid")).rows[0].xid,
    sequences:await sequences(client,"fresh valid publication")};
   record("FRESH_PUBLICATION_ESTABLISHED",freshHeld);
  });
  const fresh=await start();
  record("FRESH_HEALTH_RESULT",{...fresh,adapter:outcome(outcomes.at(-1))});
  expect("error" in fresh).toBe(false);
  expect(outcome(outcomes.at(-1))).toMatchObject({kind:"COMMITTED",outcome:"COMMIT_CONFIRMED",disposition:"RELEASED_CLEAN"});
  const after=await evidence.graph("fresh Health committed, failed identity remains absent");
  expect(protectedGraph(after)).toEqual(protectedGraph(before));
  expect(after.health_snapshots).toHaveLength(1);expect(after.health_category_results).toHaveLength(10);
  const snapshot=after.health_snapshots[0];
  expect(snapshot.id).not.toBe(held.snapshots[0].id);
  expect(snapshot.input_fingerprint).toBe(held.snapshots[0].input_fingerprint);
  expect(snapshot).toMatchObject({motorcycle_id:"bike",ownership_epoch:"epoch",calculation_version:"9.0.0"});
  expect(new Date(snapshot.calculated_at).toISOString()).toBe(T.toISOString());
  expect(after.health_category_results.map((c:any)=>c.category_id).sort()).toEqual(categoryIds);
  expect(after.health_category_results.every((c:any)=>c.snapshot_id===snapshot.id)).toBe(true);
  expect(after.health_category_results.some((c:any)=>held.categories.some((old:any)=>old.id===c.id))).toBe(false);
  expect(await index("fresh valid operation does not rebuild index")).toEqual(afterMaintenance);
  if(freshHeld.pid===held.pid)expect(freshHeld.sequences).toMatchObject({setup_value:"4",publish_value:"4"});
  // Source: calculateAndPersist performs its own fresh-A consumer transaction
  // after the producer commits (healthIntelligence.ts:243-258). Do not confuse
  // this mandatory third adapter invocation with a retry or another schedule.
  expect(outcomes.map(outcome).map(r=>r.kind)).toEqual(["ROLLED_BACK","COMMITTED","COMMITTED"]);
  record("FINAL_ASSERTIONS",{failedSnapshotId:held.snapshots[0].id,freshSnapshotId:snapshot.id,
   failedCategoriesAbsent:true,snapshots:1,distinctCategories:10,protectedGraphUnchanged:true,
   actualWait:true,acknowledgedRollback:true,maintenanceCommitted:true,freshCommitted:true,
   adapterOutcomes:outcomes.map(outcome)});
 }finally{
  resume();lab.setHook(undefined);
  if(work)await work;if(maintenanceWork)await maintenanceWork;
  operation="cleanup only";
  if(started){
   await lab.maintenance.query("ROLLBACK");await lab.writer.query("ROLLBACK");
   uninstall?.();delete (lab.db as any).healthPrototypeBoundary;
   lab.pool.off("connect",track);
   await lab.pool.end();await lab.writer.end();await lab.maintenance.end();
   try{
    let remaining:any[]=[];
    for(let n=0;n<300;n++){
     await lab.observer.query("select pg_stat_clear_snapshot()");
     remaining=(await lab.observer.query("select pid from pg_stat_activity where pid=any($1::int[])",[Array.from(pids)])).rows;
     if(!remaining.length&&Array.from(pids).every(pid=>!fs.existsSync(`/proc/${pid}`)))break;
     await new Promise(r=>setTimeout(r,10));
    }
    record("INDEPENDENT_DISPOSAL",{pids:Array.from(pids),remaining,
     processPresence:Array.from(pids).map(pid=>({pid,present:fs.existsSync(`/proc/${pid}`)})),
     observer:lab.backendPid(lab.observer)});
    expect(remaining).toEqual([]);expect(Array.from(pids).every(pid=>!fs.existsSync(`/proc/${pid}`))).toBe(true);
   }finally{await lab.observer.end();}
  }
  for(const restore of restores)restore();
  key?.fill(0);vi.useRealTimers();console.log=log;
 }
});
