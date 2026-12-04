// Real completed REINDEX held first; real Health wait; then post-query rejection.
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
 events.push(row);console.log("R5_FIRST",JSON.stringify(row));return row;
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
  wait_event_type,wait_event,pg_blocking_pids(pid) blockers,
  position('health_private.publish_v9' in query)>0 publication_statement
  from pg_stat_activity where pid=any($1::int[]) order by pid`,[ids])).rows;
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
 const row=(await client.query(`select state->>'setupOid' setup_oid,state->>'publishOid' publish_oid,
  state->>'setupValue' setup_value,state->>'publishValue' publish_value,
  state->'setupCalled' setup_called,state->'publishCalled' publish_called
  from(select health_private.objects() state) s`)).rows[0];
 record("SEQUENCES",{label,pid:lab.backendPid(client),...row});return row;
}
async function borrowSequences(pid:number,label:string){
 const clients:any[]=[];
 try{
  for(let n=0,count=lab.pool.totalCount;n<count;n++){
   const client=await lab.pool.connect();clients.push(client);
   if(lab.backendPid(client)===pid)return await sequences(client,label);
  }
  throw Error("Established backend not available for leased sequence observation");
 }finally{for(const c of clients)c.release();}
}
const protectedGraph=(g:any)=>Object.fromEntries(Object.entries(g)
 .filter(([k])=>!["health_snapshots","health_category_results"].includes(k)));

it("maintenance-first real Health publication wait, acknowledged rollback, fresh recovery",async()=>{
 const log=console.log;
 console.log=(...a:any[])=>{if(a[0]!=="CORRECTION_BOOTSTRAP"&&a[0]!=="CORRECTION_LEASE")log(...a);};
 let key:Buffer|undefined,uninstall:undefined|(()=>void),started=false,maintenanceCommitted=false;
 let confirmCommit!:()=>void;const commitSeen=new Promise<void>(r=>confirmCommit=r);
 let work:ReturnType<typeof start>|undefined,held:any,heldSequences:any,freshHeld:any,waitProof:any;
 try{
  lab.pool.on("connect",track);await lab.start();started=true;track(lab.writer);track(lab.maintenance);
  key=(await lab.observer.query("select key from health_private.authority_key")).rows[0].key;
  const authority=createLocalAuthority(key!);uninstall=authority.install(lab.pool);
  (lab.db as any).healthPrototypeBoundary=authority.boundary;
  vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(T);
  await lab.observer.query("truncate health_private.motorcycle_guard");await lab.reset();
  const target=await index("baseline"),before=await evidence.graph("baseline before maintenance");
  expect(before.health_snapshots).toHaveLength(0);expect(before.health_category_results).toHaveLength(0);
  record("SETTINGS",{rows:(await lab.maintenance.query(`select current_setting('lock_timeout') lock_timeout,
   current_setting('statement_timeout') statement_timeout,current_setting('idle_in_transaction_session_timeout') idle_timeout,
   current_setting('transaction_isolation') isolation,current_setting('search_path') search_path`)).rows});
  operation="maintenance first";
  expect((await lab.maintenance.query("BEGIN")).command).toBe("BEGIN");
  const maintenance=(await lab.maintenance.query("select pg_backend_pid() pid,pg_current_xact_id()::text xid")).rows[0];
  record("MAINTENANCE_BEGIN",{...maintenance,command});
  expect((await lab.maintenance.query(command)).command).toBe("REINDEX");
  record("REINDEX_RESOLVED_LOCKS_RETAINED",maintenance);
  const retained=await observe("completed real REINDEX before any Health operation");
  expect(retained.activity.find(r=>r.pid===maintenance.pid)).toMatchObject({
   state:"idle in transaction",backend_xid:maintenance.xid});
  expect(retained.locks).toEqual(expect.arrayContaining([
   expect.objectContaining({pid:maintenance.pid,oid:target.oid,mode:"AccessExclusiveLock",granted:true}),
   expect.objectContaining({pid:maintenance.pid,oid:target.table_oid,mode:"ShareLock",granted:true}),
  ]));
  operation="failed Health";
  lab.setHook(async(text,result,client)=>{
   if(!text.includes("select health_private.publish_v9"))return;
   expect(result.command).toBe("SELECT");expect(client.getTransactionStatus()).toBe("T");
   held=(await client.query(`select pg_backend_pid() pid,pg_current_xact_id()::text xid,
    (select jsonb_agg(to_jsonb(s)) from health_snapshots s) snapshots,
    (select jsonb_agg(to_jsonb(c) order by category_id) from health_category_results c) categories`)).rows[0];
   expect(held.snapshots).toHaveLength(1);expect(held.categories).toHaveLength(10);
   expect(result.rows[0].publish_v9).toBe(held.snapshots[0].id);
   heldSequences=await sequences(client,"resumed failed publication before injection");
   record("PUBLICATION_RESOLVED",{...held,command:result.command,status:client.getTransactionStatus()});
   // SQL can resume as PostgreSQL releases locks before the observer's COMMIT
   // promise settles. Do not inject before the actual terminal ACK is recorded.
   await commitSeen;
   expect(maintenanceCommitted).toBe(true);expect(held.pid).toBe(waitProof.health);
   expect(held.xid).toBe(waitProof.healthXid);
   record("INJECT_FAILURE",{pid:held.pid,xid:held.xid,status:client.getTransactionStatus(),
    maintenanceAcknowledged:true,seam:"existing post-publication query hook"});
   throw Object.assign(new Error("Test-only failure after maintenance-first wait/resume"),{code:"R5_TEST_ONLY_REJECTION"});
  });
  work=start();
  const health=await evidence.waitingHealth(maintenance.pid);
  pids.add(health);
  await lab.waitForBlock(health,maintenance.pid,"Health publication -> completed REINDEX retained locks");
  const waiting=await observe("real Health publication blocked behind maintenance");
  const waiter=waiting.activity.find(r=>r.pid===health);
  expect(waiter).toMatchObject({wait_event_type:"Lock",publication_statement:true});
  expect(waiter.backend_xid).toBeTruthy();expect(waiter.blockers).toContain(maintenance.pid);
  expect(waiting.activity.find(r=>r.pid===maintenance.pid)?.blockers).not.toContain(health);
  expect(waiting.locks).toEqual(expect.arrayContaining([
   expect.objectContaining({pid:health,oid:target.oid,mode:"AccessShareLock",granted:false}),
   expect.objectContaining({pid:maintenance.pid,oid:target.oid,mode:"AccessExclusiveLock",granted:true}),
  ]));
  expect(held).toBeUndefined();
  waitProof=record("WAIT_PROVEN",{health,healthXid:waiter.backend_xid,maintenance:maintenance.pid,
   maintenanceXid:maintenance.xid,tableOid:target.table_oid,indexOid:target.oid});
  expect((await lab.maintenance.query("COMMIT")).command).toBe("COMMIT");
  maintenanceCommitted=true;
  record("MAINTENANCE_COMMIT",{pid:maintenance.pid,xid:maintenance.xid,acknowledged:true});
  confirmCommit();
  const failed=await work;
  record("FAILED_HEALTH_RESULT",{...failed,adapter:outcome(outcomes.at(-1))});
  expect(failed).toEqual({error:{name:"Error",code:"R5_TEST_ONLY_REJECTION"}});
  expect(outcomes).toHaveLength(1);
  expect(outcome(outcomes[0])).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED",
   disposition:"RELEASED_CLEAN",hasValue:false});
  const rollback=events.find(e=>e.order>waitProof.order&&e.event==="QUERY_DISPATCH"&&e.pid===health&&e.kind==="ROLLBACK");
  expect(rollback?.status).toBe("T");
  const ack=events.find(e=>e.order>rollback.order&&e.event==="WIRE_COMMAND_COMPLETE"&&e.pid===health&&e.command==="ROLLBACK");
  expect(ack).toBeTruthy();
  expect(events.some(e=>e.order>ack.order&&e.event==="WIRE_READY"&&e.pid===health&&e.status==="I")).toBe(true);
  expect(events.some(e=>e.order>ack.order&&e.event==="QUERY_SETTLED"&&e.pid===health&&
   e.kind==="ROLLBACK"&&e.command==="ROLLBACK"&&e.status==="I")).toBe(true);
  expect(events.some(e=>e.order>waitProof.order&&e.event==="QUERY_DISPATCH"&&e.pid===health&&e.kind==="COMMIT")).toBe(false);
  const terminal=await observe("maintenance committed and failed Health rollback acknowledged");
  expect(terminal.activity.every(r=>r.state==="idle"&&r.backend_xid===null&&r.xact_start===null)).toBe(true);
  expect(terminal.locks).toEqual([]);
  const afterMaintenance=await index("committed REINDEX after failed Health rollback");
  expect(afterMaintenance.oid).toBe(target.oid);expect(afterMaintenance.filenode).not.toBe(target.filenode);
  expect(await evidence.graph("failed attempt absent after real rollback")).toEqual(before);
  lab.setHook(undefined);
  expect(await borrowSequences(health,"after real ROLLBACK")).toEqual(heldSequences);
  expect(heldSequences).toMatchObject({setup_value:"2",publish_value:"2",setup_called:true,publish_called:true});
  record("ROLLBACK_PROVED",{pid:health,xid:held.xid,failedSnapshotId:held.snapshots[0].id,
   snapshots:0,categories:0,protectedGraphUnchanged:true,sequenceAdvancementRetained:true});
  operation="fresh Health";
  lab.setHook(async(text,_r,client)=>{
   if(!text.includes("select health_private.publish_v9"))return;
   freshHeld={pid:lab.backendPid(client),xid:(await client.query("select pg_current_xact_id()::text xid")).rows[0].xid,
    sequences:await sequences(client,"fresh valid publication")};
   record("FRESH_PUBLICATION_ESTABLISHED",freshHeld);
  });
  const fresh=await start();
  record("FRESH_HEALTH_RESULT",{...fresh,adapter:outcome(outcomes.at(-1))});
  expect("error" in fresh).toBe(false);
  expect(outcome(outcomes.at(-1))).toMatchObject({kind:"COMMITTED",outcome:"COMMIT_CONFIRMED",disposition:"RELEASED_CLEAN"});
  const after=await evidence.graph("fresh recovery committed");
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
  expect(await index("fresh recovery preserves committed index")).toEqual(afterMaintenance);
  if(freshHeld.pid===health)expect(freshHeld.sequences).toMatchObject({setup_value:"4",publish_value:"4"});
  expect(outcomes.map(outcome).map(r=>r.kind)).toEqual(["ROLLED_BACK","COMMITTED","COMMITTED"]);
  record("FINAL_ASSERTIONS",{failedSnapshotId:held.snapshots[0].id,freshSnapshotId:snapshot.id,
   failedCategoriesAbsent:true,snapshots:1,distinctCategories:10,protectedGraphUnchanged:true,
   maintenanceFirst:true,actualHealthWait:true,maintenanceCommitted:true,publicationResumed:true,
   acknowledgedRollback:true,freshCommitted:true,adapterOutcomes:outcomes.map(outcome)});
 }finally{
  operation="cleanup only";confirmCommit();
  if(started)await lab.maintenance.query("ROLLBACK");
  if(work)await work;
  lab.setHook(undefined);
  if(started){
   await lab.writer.query("ROLLBACK");
   uninstall?.();delete (lab.db as any).healthPrototypeBoundary;lab.pool.off("connect",track);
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
