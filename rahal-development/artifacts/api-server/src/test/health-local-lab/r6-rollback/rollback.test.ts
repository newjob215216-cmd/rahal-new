import {it,expect,vi} from "vitest";
import fs from "node:fs";
import path from "node:path";
import {errorMonitor} from "node:events";
import {sql} from "drizzle-orm";
import * as lab from "../h4-local.fixture";
import * as native from "../boundary/native-evidence";
import {createLocalAuthority} from "../boundary/authority";
import {RollbackRelay} from "./relay";
const outcomes:any[]=[];
vi.mock("@workspace/db",async()=>{
 const f=await import("../h4-local.fixture");
 return{db:f.db,pool:f.pool,runHealthTransaction:async(work:any)=>{
  const r=await f.runHealthTransaction(work);outcomes.push(r);return r;
 }};
});
vi.mock("../../../lib/authenticatedUser",()=>({authenticatedUserId:()=>"owner"}));
const health=await import("../../../routes/healthIntelligence");
const config=JSON.parse(fs.readFileSync(process.env.RAHAL_H4_LOCAL_CONFIG!,"utf8"));
const relay=new RollbackRelay(path.join(config.host,".s.PGSQL.5432"),path.join(config.host,"r6-rollback.sock"));
const clients:any[]=[],queries:Array<{pid:number;kind:string}>=[];
// Bound authority is retained only in process memory for a deliberate negative probe.
const bindings:Array<{pid:number;values:any[];client:any}>=[];
const operation=()=>health.calculateAndPersist(lab.db,"bike","owner",{query:{}} as any);
const summary=(r:any)=>({kind:r.kind,outcome:r.outcome,disposition:r.disposition,
 phase:r.phase,executorOutcome:r.executorOutcome,hasValue:"value" in r});

it("R6 physical ROLLBACK ACK loss: atomic rollback, UNKNOWN receipt, disposal and distinct fresh admission",async()=>{
 let started=false,key:Buffer|undefined,uninstall:undefined|(()=>void),retained:any;
 let phase="control",replayRejections=0;
 const originalLog=console.log;
 console.log=(...args:any[])=>{
  if(args[0]!=="CORRECTION_BOOTSTRAP"&&args[0]!=="CORRECTION_LEASE")originalLog(...args);
 };
 const track=(client:any)=>{
  clients.push(client);
  client.on(errorMonitor,(e:any)=>relay.record("DRIVER_ERROR",{pid:lab.backendPid(client),name:e.name,code:e.code??null}));
  client.connection.on("commandComplete",(m:any)=>{
   if(m.text==="ROLLBACK")relay.record("DRIVER_ROLLBACK_ACK",{pid:lab.backendPid(client)});
  });
  const query=client.query.bind(client);
  client.query=(...args:any[])=>{
   const text=typeof args[0]==="string"?args[0]:args[0].text;
   const pid=lab.backendPid(client);
   queries.push({pid,kind:text==="ROLLBACK"?"ROLLBACK":text==="COMMIT"?"COMMIT":"OTHER"});
   if(text==="ROLLBACK")relay.record("DRIVER_ROLLBACK_DISPATCH",{pid,phase});
   if(text.includes("select health_private.publish_v9")){
    const values=args[0]?.values??args[1];
    if(!Array.isArray(values)||values.length!==3)throw Error("Publication binding changed");
    bindings.push({pid,values,client});
   }
   return query(...args);
  };
 };
 async function disposed(pid:number){
  for(let n=0;n<300;n++){
   const rows=(await lab.observer.query("select pid from pg_stat_activity where pid=$1",[pid])).rows;
   if(!rows.length&&!fs.existsSync(`/proc/${pid}`)){
    relay.record("INDEPENDENT_DISPOSITION",{pid,sessionAbsent:true,osProcessAbsent:true});return;
   }
   await new Promise(r=>setTimeout(r,10));
  }
  throw Error("Prior backend disposition unproven; fresh admission blocked");
 }
 try{
  await relay.start();
  (lab.pool as any).options.stream=()=>relay.stream();(lab.pool as any).options.max=1;
  lab.pool.on("connect",track);
  await lab.start();started=true;
  key=(await lab.observer.query("select key from health_private.authority_key")).rows[0].key;
  const authority=createLocalAuthority(key!);uninstall=authority.install(lab.pool);
  const boundary={...authority.boundary,publish:async(tx:any,p:any)=>{
   retained=tx;
   await authority.boundary.publish(tx,p);
   const own=(await tx.execute(sql`select
    (select count(*)::int from health_snapshots) snapshots,
    (select count(*)::int from health_category_results) categories`)).rows[0];
   expect(own).toEqual({snapshots:1,categories:10});
   expect((await lab.observer.query("select count(*)::int n from health_snapshots")).rows[0].n).toBe(0);
   const pid=bindings.at(-1)!.pid;
   relay.record("COMPLETE_GRAPH_UNCOMMITTED",{pid,phase,own,observerSnapshots:0});
   if(phase==="fault")relay.arm(pid);
   // Deliberate same-lease second publication: native one-shot validation, not
   // an invented SQL failure, application writer or production replay endpoint.
   try{await authority.boundary.publish(tx,p);}
   catch(e:any){
    expect(e.code).toBe("42501");replayRejections++;
    relay.record("NATIVE_ONE_SHOT_REJECTION",{pid,phase,code:e.code});throw e;
   }
   throw Error("One-shot replay unexpectedly accepted");
  }};
  (lab.db as any).healthPrototypeBoundary=boundary;
  vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(new Date("2026-10-27T10:01:00.123Z"));
  await lab.observer.query("truncate health_private.motorcycle_guard");await lab.reset();
  const before=await native.graph("pre-control");
  expect(before.health_snapshots).toHaveLength(0);
  const rejected=async()=>{
   let value:any,errorName:string|undefined,errorCode:string|undefined;
   try{value=await operation();}catch(e:any){errorName=e.name;errorCode=e.code;}
   expect(value).toBeUndefined();
   // committedHealthValue rethrows the actual rejection after confirmed
   // rollback; only the lost-ACK infrastructure outcome maps to unavailable.
   if(phase==="control")expect(errorCode).toBe("42501");
   else expect(errorName).toBe("HealthReadUnavailableError");
  };
  await rejected();
  const controlPid=bindings[0].pid;
  expect(replayRejections).toBe(1);
  expect(outcomes.at(-1)).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED",disposition:"RELEASED_CLEAN"});
  expect(outcomes.at(-1)).not.toHaveProperty("value");
  expect(await native.graph("acknowledged rollback control")).toEqual(before);
  expect(relay.timeline.some(r=>r.event==="DRIVER_ROLLBACK_ACK"&&r.pid===controlPid)).toBe(true);
  const healthy=await lab.pool.connect();
  expect(lab.backendPid(healthy)).toBe(controlPid);
  expect((healthy as any).getTransactionStatus()).toBe("I");
  expect((await healthy.query("select 1 n")).rows[0].n).toBe(1);healthy.release();
  relay.record("CONTROL_HEALTHY_REUSE",{pid:controlPid,result:summary(outcomes.at(-1))});

  phase="fault";const start=relay.timeline.length;
  await rejected();
  expect(replayRejections).toBe(2);
  const fault=bindings.at(-1)!,pid=fault.pid;
  const events=relay.timeline.slice(start).filter(r=>r.pid===pid);
  const ordered=["NATIVE_ONE_SHOT_REJECTION","DRIVER_ROLLBACK_DISPATCH","ROLLBACK_FRAME_FORWARDED","SERVER_ROLLBACK_COMPLETE","PHYSICAL_CUT"];
  let order=-1;
  for(const name of ordered){
   const event=events.find(r=>r.event===name);expect(event,name).toBeDefined();
   expect(event!.order).toBeGreaterThan(order);order=event!.order;
  }
  expect(events.find(r=>r.event==="SERVER_ROLLBACK_COMPLETE")!.forwarded).toBe(false);
  expect(events.some(r=>r.event==="DRIVER_ROLLBACK_ACK"||r.event==="ROLLBACK_READY_FOR_QUERY_FORWARDED")).toBe(false);
  expect(events.some(r=>r.event==="DRIVER_ERROR")).toBe(true);
  const unknown=outcomes.at(-1);
  // D1 release(false) advances to FINALIZING before failure() snapshots the
  // result. The ordered wire events above prove the interrupted terminal phase.
  expect(unknown).toMatchObject({kind:"INFRASTRUCTURE_FAILURE",outcome:"UNKNOWN",
   phase:"FINALIZING",executorOutcome:"TERMINATION_UNPROVEN",disposition:"REMOVAL_REQUESTED"});
  expect(unknown).not.toHaveProperty("value");
  relay.record("ISSUER_UNKNOWN",{pid,result:summary(unknown)});
  expect(await native.graph("after physical rollback ACK loss")).toEqual(before);
  const count=queries.length;
  await expect(retained.execute(sql`select 1`)).rejects.toMatchObject({reason:"CLOSED"});
  await expect(authority.open(retained,"bike")).rejects.toThrow("Authority already created");
  expect(queries).toHaveLength(count);
  await expect(fault.client.query("select 1")).rejects.toThrow();
  await disposed(pid);
  expect(lab.pool.totalCount).toBe(0);expect(lab.pool.idleCount).toBe(0);
  expect([...relay.sessions].find(s=>s.pid===pid&&s.cut)).toMatchObject({frontClosed:true,upstreamClosed:true});

  phase="negative-replay";
  const fresh=await lab.pool.connect(),freshPid=lab.backendPid(fresh);expect(freshPid).not.toBe(pid);
  try{
   await fresh.query("BEGIN");
   let code:string|undefined;
   try{await fresh.query("select health_private.publish_v9($1,$2,$3)",fault.values);}
   catch(e:any){code=e.code;}
   expect(code).toBe("42501");expect((await fresh.query("ROLLBACK")).command).toBe("ROLLBACK");
   expect((fresh as any).getTransactionStatus()).toBe("I");
   relay.record("OLD_AUTHORITY_REJECTED",{pid:freshPid,oldPid:pid,code,rollbackAcknowledged:true});
  }finally{fresh.release();}
  expect(await native.graph("after old-authority negative replay")).toEqual(before);
  phase="fresh";(lab.db as any).healthPrototypeBoundary=authority.boundary;
  expect(await operation()).toBeTruthy();
  const final=await native.graph("independent fresh complete graph");
  expect(final.health_snapshots).toHaveLength(1);expect(final.health_category_results).toHaveLength(10);
  const snapshot=final.health_snapshots[0];
  expect(snapshot).toMatchObject({motorcycle_id:"bike",ownership_epoch:"epoch",calculation_version:"9.0.0"});
  expect(new Date(snapshot.calculated_at).toISOString()).toBe("2026-10-27T10:01:00.123Z");
  expect(final.health_category_results.every((c:any)=>c.snapshot_id===snapshot.id)).toBe(true);
  expect(new Set(final.health_category_results.map((c:any)=>c.category_id)).size).toBe(10);
  for(const table of Object.keys(before).filter(t=>!["health_snapshots","health_category_results","guards"].includes(t)))
   expect(final[table],"unchanged authoritative table "+table).toEqual(before[table]);
  expect(outcomes.at(-1)).toMatchObject({kind:"COMMITTED",outcome:"COMMIT_CONFIRMED",disposition:"RELEASED_CLEAN"});
  expect(unknown.outcome).toBe("UNKNOWN");expect(unknown).not.toHaveProperty("value");
  relay.record("FRESH_OPERATION",{oldPid:pid,freshPid,snapshotId:snapshot.id,oldReceiptStillUnknown:true,
   terminal:summary(outcomes.at(-1)),fullR6Closed:false,fullH4Closed:false});
 }catch(error:any){
  relay.record("TEST_FAILURE",{phase,name:error.name,code:error.code??null});throw error;
 }finally{
  lab.setHook(undefined);uninstall?.();delete (lab.db as any).healthPrototypeBoundary;
  vi.useRealTimers();lab.pool.off("connect",track);
  if(started)await lab.stop();else await lab.pool.end();
  await relay.close();
  // lab.stop closes the observer. Post-stop evidence must use the OS, not
  // issue another query on that closed connection. The outer native controller
  // independently verifies all tracked sessions and backend shutdown.
  for(let n=0;n<300&&clients.some(c=>fs.existsSync(`/proc/${lab.backendPid(c)}`));n++)
   await new Promise(r=>setTimeout(r,10));
  for(const client of clients)expect(fs.existsSync(`/proc/${lab.backendPid(client)}`)).toBe(false);
  key?.fill(0);console.log=originalLog;
  relay.record("TEST_CLEANUP",{allPooledBackendsAbsent:true,relaySocketAbsent:!fs.existsSync(relay.socket)});
 }
});
