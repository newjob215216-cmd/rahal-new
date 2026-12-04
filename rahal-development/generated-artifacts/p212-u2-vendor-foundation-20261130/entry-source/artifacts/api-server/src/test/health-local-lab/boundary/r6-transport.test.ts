// One bounded, ordered experiment; no product code or acknowledgement hooks changed.
import {it,expect,vi} from "vitest";
import fs from "node:fs";
import path from "node:path";
import {errorMonitor} from "node:events";
import {sql} from "drizzle-orm";
import * as lab from "../h4-local.fixture";
import {createLocalAuthority} from "./authority";
import {CommitRelay} from "../r6/relay";

const results:any[]=[];
vi.mock("@workspace/db",async()=>{
 const f=await import("../h4-local.fixture");
 return{db:f.db,pool:f.pool,runHealthTransaction:async(work:any)=>{
  const result=await f.runHealthTransaction(work);results.push(result);
  console.log("R6_ADAPTER_RESULT",JSON.stringify(result.kind==="COMMITTED"?
   {kind:result.kind,outcome:result.outcome,disposition:result.disposition}:result));
  return result;
 }};
});
vi.mock("../../../lib/authenticatedUser",()=>({authenticatedUserId:()=>"owner"}));
const route=await import("../../../routes/healthIntelligence");
const operation=()=>route.calculateAndPersist(lab.db,"bike","owner",{query:{}} as any);
const config=JSON.parse(fs.readFileSync(process.env.RAHAL_H4_LOCAL_CONFIG!,"utf8"));
const relay=new CommitRelay(path.join(config.host,".s.PGSQL.5432"),path.join(config.host,"r6-relay.sock"));
const clients:any[]=[];
const publications:Array<{pid:number;values:any[];client:any}>=[];
let phase="control",retained:any;
const queryEvents:Array<{pid:number;text:string}>=[];

it("R6 physical Unix transport cut after real COMMIT completion, before driver ACK; control, independent outcome, stale denial and recovery",async()=>{
 let uninstall:undefined|(()=>void),key:Buffer|undefined,started=false;
 const track=(client:any)=>{
  clients.push(client);
  // Passive only: does not handle/suppress the real driver's fatal error event.
  client.on(errorMonitor,(error:any)=>relay.record("DRIVER_ERROR_EVENT",
   {pid:lab.backendPid(client),code:error.code??null,name:error.name,message:error.message}));
  client.on("end",()=>relay.record("DRIVER_END",{pid:lab.backendPid(client)}));
  client.connection.on("commandComplete",(m:any)=>{
   if(m.text==="COMMIT")relay.record("DRIVER_COMMAND_COMPLETE",{pid:lab.backendPid(client),tag:m.text});
  });
  const query=client.query.bind(client);
  client.query=(...args:any[])=>{
   const text=typeof args[0]==="string"?args[0]:args[0].text;
   queryEvents.push({pid:lab.backendPid(client),text});
   if(text==="COMMIT")relay.record("DRIVER_COMMIT_DISPATCH",{pid:lab.backendPid(client),phase});
   if(text.includes("select health_private.publish_v9")){
    const values=args[0]?.values??args[1];
    if(!Array.isArray(values)||values.length!==3)throw Error("Publication binding changed");
    publications.push({pid:lab.backendPid(client),values,client}); // NEVER logged.
   }
   return query(...args);
  };
 };
 async function persisted(label:string){
  const snapshots=(await lab.observer.query("select * from health_snapshots order by id")).rows;
  const categories=(await lab.observer.query("select * from health_category_results order by snapshot_id,category_id")).rows;
  expect(snapshots).toHaveLength(1);expect(categories).toHaveLength(10);
  expect(new Set(categories.map(c=>c.category_id)).size).toBe(10);
  expect(categories.every(c=>c.snapshot_id===snapshots[0].id)).toBe(true);
  const state={snapshots,categories};
  relay.record("INDEPENDENT_PERSISTED_STATE",{label,state});return state;
 }
 async function disposed(pid:number){
  for(let n=0;n<300;n++){
   const sessions=(await lab.observer.query("select pid,state,backend_xid::text from pg_stat_activity where pid=$1",[pid])).rows;
   const osPresent=fs.existsSync(`/proc/${pid}`);
   if(!sessions.length&&!osPresent){
    relay.record("INDEPENDENT_DISPOSITION",{pid,sessionAbsent:true,osProcessAbsent:true});return;
   }
   if(n===0)relay.record("DISPOSITION_PENDING",{pid,sessions,osPresent});
   await new Promise(r=>setTimeout(r,10)); // Observation bound, NOT the fault cut point.
  }
  throw Error("BLOCKED: prior backend disposition not proven; no recovery allowed");
 }
 try{
  await relay.start();
  (lab.pool as any).options.stream=()=>relay.stream();
  (lab.pool as any).options.max=1;
  lab.pool.on("connect",track);
  await lab.start();started=true;
  key=(await lab.observer.query("select key from health_private.authority_key")).rows[0].key;
  const authority=createLocalAuthority(key!);uninstall=authority.install(lab.pool);
  const originalAcquire=authority.boundary.acquire.bind(authority.boundary);
  (lab.db as any).healthPrototypeBoundary={...authority.boundary,acquire:async(tx:any,id:string)=>{
   retained=tx;await originalAcquire(tx,id);
  }};
  vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(new Date("2026-10-27T10:01:00.123Z"));
  await lab.reset();
  const control=await operation();expect(control).toBeTruthy();
  const controlPub=publications.at(-1)!;
  const controlState=await persisted("acknowledged control");
  expect(results.some(r=>r.kind==="COMMITTED"&&r.outcome==="COMMIT_CONFIRMED"&&r.disposition==="RELEASED_CLEAN")).toBe(true);
  expect(relay.timeline.some(r=>r.event==="DRIVER_COMMAND_COMPLETE"&&r.pid===controlPub.pid)).toBe(true);
  const healthy=await lab.pool.connect();
  expect(lab.backendPid(healthy)).toBe(controlPub.pid);
  expect((healthy as any).getTransactionStatus()).toBe("I");
  expect((await lab.observer.query("select state,xact_start from pg_stat_activity where pid=$1",[controlPub.pid])).rows[0])
   .toMatchObject({state:"idle",xact_start:null});
  expect((await healthy.query("select 1 as healthy")).rows[0].healthy).toBe(1);
  relay.record("CONTROL_HEALTHY_REUSE",{pid:controlPub.pid,snapshot:controlState.snapshots[0].id});
  healthy.release();

  phase="fault";await lab.observer.query("truncate health_private.motorcycle_guard");await lab.reset();
  let armed=false;
  lab.setHook(async(text,_result,client)=>{
   if(!armed&&text.includes("select health_private.publish_v9")){
    armed=true;
    const pid=lab.backendPid(client);
    const native=(await lab.observer.query("select pid,backend_xid::text,state,backend_start::text from pg_stat_activity where pid=$1",[pid])).rows[0];
    expect(native.backend_xid).toBeTruthy();
    expect((await lab.state()).snapshots).toBe(0);
    relay.record("PUBLICATION_UNCOMMITTED",{...native,osStat:fs.readFileSync(`/proc/${pid}/stat`,"utf8")});
    relay.arm(pid);
   }
  });
  const before=relay.timeline.length;
  let returned:any,error:any;
  try{returned=await operation();}catch(e:any){error={name:e.name,message:e.message};}
  expect(armed).toBe(true);expect(returned).toBeUndefined();
  expect(error?.name).toBe("HealthReadUnavailableError");
  const faultPub=publications.at(-1)!,pid=faultPub.pid;
  const faultEvents=relay.timeline.slice(before).filter(r=>r.pid===pid);
  const dispatch=faultEvents.find(r=>r.event==="DRIVER_COMMIT_DISPATCH");
  const forwarded=faultEvents.find(r=>r.event==="COMMIT_FRAME_FORWARDED");
  const completed=faultEvents.find(r=>r.event==="SERVER_COMMIT_COMPLETE");
  const cut=faultEvents.find(r=>r.event==="PHYSICAL_CUT");
  expect(dispatch).toBeDefined();expect(forwarded).toBeDefined();expect(completed).toBeDefined();expect(cut).toBeDefined();
  expect(dispatch!.order).toBeLessThan(forwarded!.order);
  expect(forwarded!.order).toBeLessThan(completed!.order);
  expect(completed!.order).toBeLessThan(cut!.order);
  expect(completed!.forwarded).toBe(false);
  expect(faultEvents.some(r=>r.event==="DRIVER_COMMAND_COMPLETE"||r.event==="COMMIT_READY_FOR_QUERY_FORWARDED")).toBe(false);
  expect(faultEvents.some(r=>r.event==="DRIVER_ERROR_EVENT")).toBe(true);
  const unresolved=results.at(-1);
  expect(unresolved).toMatchObject({kind:"INFRASTRUCTURE_FAILURE",outcome:"UNKNOWN",executorOutcome:"COMMIT_UNKNOWN"});
  expect(unresolved).not.toHaveProperty("value");
  relay.record("ISSUER_WITHHELD",{pid,error,result:unresolved,returnedValue:false});
  const committed=await persisted("physically interrupted issuer");
  expect(committed.snapshots[0].id).toBe(JSON.parse(faultPub.values[0]).snapshotId);
  const beforeLate=queryEvents.length;
  await expect(retained.execute(sql`select 1`)).rejects.toMatchObject({reason:"CLOSED"});
  await expect(authority.open(retained,"bike")).rejects.toThrow("Authority already created");
  expect(queryEvents).toHaveLength(beforeLate);
  await expect(faultPub.client.query("select 1")).rejects.toThrow();
  relay.record("STALE_FACADE_AND_BROKEN_CLIENT_DENIED",{pid,noLateFacadeDispatch:true});
  await disposed(pid);
  expect(lab.pool.totalCount).toBe(0);
  expect([...relay.sessions].find(s=>s.pid===pid)).toMatchObject({frontClosed:true,upstreamClosed:true,cut:true});

  // Only now admit a genuinely new exclusive lease. Replay is a deliberate
  // negative probe, not a retry or derivation of new authority from UNKNOWN.
  phase="fresh-negative-control";lab.setHook(undefined);
  const fresh=await lab.pool.connect();const freshPid=lab.backendPid(fresh);expect(freshPid).not.toBe(pid);
  try{
   await fresh.query("BEGIN");
   let code:string|undefined;
   try{await fresh.query("select health_private.publish_v9($1,$2,$3)",faultPub.values);}
   catch(e:any){code=e.code;}
   expect(code).toBe("42501");
   expect((await fresh.query("ROLLBACK")).command).toBe("ROLLBACK");
   expect((fresh as any).getTransactionStatus()).toBe("I");
   relay.record("OLD_AUTHORITY_REPLAY_DENIED",{oldPid:pid,freshPid,code,rollbackAcknowledged:true});
  }finally{fresh.release();}
  phase="recovery";
  const recovery=await operation();expect(recovery).toBeTruthy();
  expect(await persisted("authorized fresh route; immutable winner reuse")).toEqual(committed);
  expect(results.at(-1)).toMatchObject({kind:"COMMITTED",outcome:"COMMIT_CONFIRMED",disposition:"RELEASED_CLEAN"});
  relay.record("FRESH_ROUTE_RECOVERY",{oldPid:pid,freshPid,
   predecessorOutcome:unresolved.outcome,predecessorStillNoValue:!("value" in unresolved)});
  console.log("R6_LOCAL_EXTENSION_PASS",JSON.stringify({control:true,physicalInterruption:true,
   independentState:true,staleDenial:true,recovery:true,fullR6Closed:false,fullH4Closed:false}));
 }finally{
  lab.setHook(undefined);uninstall?.();delete (lab.db as any).healthPrototypeBoundary;
  vi.useRealTimers();
  if(started)await lab.stop();else await lab.pool.end();
  await relay.close();
  // All pooled backend sessions/processes must disappear before declaring cleanup.
  for(let n=0;n<300&&clients.some(c=>fs.existsSync(`/proc/${lab.backendPid(c)}`));n++)
   await new Promise(r=>setTimeout(r,10));
  for(const c of clients)expect(fs.existsSync(`/proc/${lab.backendPid(c)}`)).toBe(false);
  key?.fill(0);lab.pool.off("connect",track);
  console.log("R6_TEST_CLEANUP",JSON.stringify({backendPids:clients.map(c=>lab.backendPid(c)),
   allOsAbsent:true,relaySocketAbsent:!fs.existsSync(relay.socket)}));
 }
});
