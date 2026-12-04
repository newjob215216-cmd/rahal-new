// Real registered route, middleware, HTTP bytes and native PostgreSQL.
// Only DB wiring and the existing synthetic authenticatedUserId interface adapt.
import {it,expect,vi} from "vitest";
import express from "express";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import type {Socket} from "node:net";
import pg from "pg";
import * as lab from "../h4-local.fixture";
import * as native from "./native-evidence";
import {createLocalAuthority} from "./authority";
let serial=0,requestName="",txIndex=0,published=false;
const events:Array<{order:number;event:string;[key:string]:any}>=[];
const outcomes:any[]=[];
function record(event:string,facts:any={}){
 const row={order:++serial,ns:process.hrtime.bigint().toString(),request:requestName,event,...facts};
 events.push(row);console.log("R7_HTTP",JSON.stringify(row));return row;
}
vi.mock("@workspace/db",async()=>{
 const f=await import("../h4-local.fixture");
 return{db:f.db,pool:f.pool,runHealthTransaction:async(work:any)=>{
  const index=++txIndex;
  record("TRANSACTION_REQUEST",{index,applicationClock:new Date().toISOString()});
  const result=await f.runHealthTransaction(work);
  outcomes.push({index,result});
  record("TRANSACTION_RESULT",{index,kind:result.kind,outcome:result.outcome,
   disposition:result.disposition,hasValue:"value" in result,
   ...(result.kind==="ROLLED_BACK"?{rejectionCode:(result.rejection as any)?.code??null}:{})});
  return result;
 }};
});
vi.mock("../../../lib/authenticatedUser",()=>({authenticatedUserId:()=>"owner"}));
const route=await import("../../../routes/healthIntelligence");
const {garageAccessMiddleware}=await import("../../../middlewares/garageAccess");
const c=JSON.parse(fs.readFileSync(process.env.RAHAL_H4_LOCAL_CONFIG!,"utf8"));
const socketPath=path.join(c.host,"r7-http.sock");
const T=new Date("2026-10-27T10:01:00.123Z"),E=new Date(T.getTime()+1);
function barrier(){
 let arrive!:()=>void,resume!:()=>void;
 const reached=new Promise<void>(r=>arrive=r),released=new Promise<void>(r=>resume=r);
 return{reached,resume,async hold(){arrive();await released;}};
}

it("R7 registered HTTP delivery: valid control, exact expiry after publication ACK, withheld value and fresh authorized request",async()=>{
 let started=false,serverStarted=false,key:Buffer|undefined,uninstall:undefined|(()=>void);
 let activeBarrier:ReturnType<typeof barrier>|undefined,barrierUsed=false;
 const clients:any[]=[],sockets=new Set<Socket>(),responses=new Map<string,http.ServerResponse>();
 const originalLog=console.log;
 console.log=(...args:any[])=>{
  if(args[0]!=="CORRECTION_BOOTSTRAP"&&args[0]!=="CORRECTION_LEASE")originalLog(...args);
 };
 const app=express();
 app.use((req,res,next)=>{
  const name=String(req.headers["x-r7-case"]);
  responses.set(name,res);
  record("HTTP_HANDLER_ENTRY",{name,method:req.method,path:req.originalUrl});
  res.on("finish",()=>record("HTTP_SERVER_FINISH",{name,status:res.statusCode,headersSent:res.headersSent}));
  (req as any).log={error:()=>record("APPLICATION_ERROR",{name})};
  next();
 });
 app.use("/api",garageAccessMiddleware);
 app.use("/api",route.default);
 const server=http.createServer(app);
 server.on("connection",s=>{sockets.add(s);s.on("close",()=>sockets.delete(s));});
 const track=(client:any)=>{
  clients.push(client);
  client.connection.on("commandComplete",(m:any)=>{
   if(["BEGIN","COMMIT","ROLLBACK"].includes(m.text))
    record("NATIVE_COMMAND_ACK",{pid:lab.backendPid(client),command:m.text,index:txIndex});
  });
 };
 function request(name:string){
  requestName=name;txIndex=0;published=false;
  return new Promise<{status:number;body:any}>((resolve,reject)=>{
   const req=http.request({socketPath,agent:false,method:"GET",path:"/api/motorcycles/bike/health",
    headers:{"x-r7-case":name}},res=>{
    record("HTTP_CLIENT_HEADERS",{name,status:res.statusCode});
    let text="";res.setEncoding("utf8");res.on("data",chunk=>{text+=chunk;});
    res.on("error",reject);
    res.on("end",()=>{
     try{
      const body=JSON.parse(text),status=res.statusCode!;
      record("HTTP_CLIENT_END",{name,status,bodyKeys:Object.keys(body),
       ...(status===200?{calculationVersion:body.calculationVersion,calculatedAt:body.calculatedAt,
        categories:body.categories?.length}:{body})});
      resolve({status,body});
     }catch(error){reject(error);}
    });
   });
   req.on("error",reject);req.end();
  }).then(response=>({response}),error=>({error:{name:error.name}}));
 }
 async function persisted(label:string){
  const g=await native.graph(label);
  expect(g.health_snapshots).toHaveLength(1);expect(g.health_category_results).toHaveLength(10);
  const snapshot=g.health_snapshots[0];
  expect(snapshot).toMatchObject({motorcycle_id:"bike",ownership_epoch:"epoch",calculation_version:"9.0.0"});
  expect(new Date(snapshot.calculated_at).toISOString()).toBe(T.toISOString());
  expect(new Set(g.health_category_results.map((r:any)=>r.category_id)).size).toBe(10);
  expect(g.health_category_results.every((r:any)=>r.snapshot_id===snapshot.id)).toBe(true);
  return g;
 }
 try{
  // Prove the existing native setup guard is active in this test file.
  const forbidden=new pg.Client({host:"127.0.0.1",database:c.database,user:c.user,port:5432});
  expect(()=>forbidden.connect()).toThrow("Native target escape");
  record("TARGET_GUARD_PROVED",{tcpConnectPrevented:true});
  expect((route.default as any).stack.some((l:any)=>
   l.route?.path==="/motorcycles/:motorcycleId/health"&&l.route.methods.get)).toBe(true);
  lab.pool.on("connect",track);await lab.start();started=true;
  (lab.pool as any).options.max=1;
  key=(await lab.observer.query("select key from health_private.authority_key")).rows[0].key;
  const authority=createLocalAuthority(key!);uninstall=authority.install(lab.pool);
  (lab.db as any).healthPrototypeBoundary={...authority.boundary,publish:async(tx:any,p:any)=>{
   record("PUBLICATION_FRAME",{evaluationAt:p.asOf.toISOString(),producerAuthorizationAt:p.authorizationAt.toISOString(),
    epoch:p.epoch,version:p.result.calculationVersion??"9.0.0"});
   await authority.boundary.publish(tx,p);published=true;
  }};
  await new Promise<void>((resolve,reject)=>{
   server.once("error",reject);server.listen(socketPath,()=>{server.off("error",reject);resolve();});
  });
  serverStarted=true;fs.chmodSync(socketPath,0o700);
  expect(server.address()).toBe(socketPath);
  record("HTTP_LISTENING",{transport:"private Unix HTTP",socket:socketPath});
  vi.useFakeTimers({toFake:["Date"]});
  for(const mode of ["control","expiry"]){
   requestName=mode;vi.setSystemTime(T);outcomes.length=0;
   await lab.observer.query("truncate health_private.motorcycle_guard");await lab.reset();
   // Approved synthetic granting-state fixture, not a provider/billing writer.
   await lab.observer.query(`insert into motorcycles(id,owner_id,configuration_id,manufacturer,model,model_year,
    engine_size,current_mileage,garage_access_type,created_at,rahal_motorcycle_id)
    values('permanent','owner','cfg','M','X',2020,'500',0,'OWNED','2000-01-01',
     'RAHAL-MC-00000000000000000000000000000004');
    update motorcycles set garage_access_type='SUBSCRIPTION_ONLY' where id='bike'`);
   await lab.observer.query(`insert into billing_subscriptions(id,user_id,status,current_period_ends_at,
    provider,provider_subscription_id,product_id,provider_event_time)
    values('sub','owner','ACTIVE',$1,'MOCK','synthetic-r7','rahal_plus_monthly',now())`,[E]);
   const baseline=await native.graph(mode+" fixture baseline");
   activeBarrier=barrier();barrierUsed=false;
   lab.setHook(async(text,_result,client)=>{
    if(text.includes("from billing_entitlements"))
     record("AUTHORIZATION_WINDOW",{index:txIndex,pid:lab.backendPid(client),
      applicationClock:new Date().toISOString(),phase:["outside","preflight","producer","consumer"][txIndex]});
    if(text.includes("select health_private.publish_v9")){
     const participant=(await lab.observer.query(`select pid,backend_xid::text,state,
      pg_blocking_pids(pid) blockers from pg_stat_activity where pid=$1`,[lab.backendPid(client)])).rows[0];
     expect(participant.backend_xid).toBeTruthy();
     expect((await lab.state()).snapshots).toBe(0);
     record("PUBLICATION_UNCOMMITTED",{participant,observerSnapshots:0});
    }
    if(text==="COMMIT"&&published&&txIndex===2&&!barrierUsed){
     barrierUsed=true;record("POST_PUBLICATION_ACK_BARRIER",{pid:lab.backendPid(client),index:txIndex});
     await activeBarrier!.hold();
    }
   });
   const start=events.length,pending=request(mode);
   await activeBarrier.reached;
   const committed=await persisted(mode+" committed before consumer and response");
   // Preserve the current native-text DTO origin; do not invent an ISO wire
   // serializer merely because the harness's controlled clock uses ISO.
   const nativeCalculatedAt=(await lab.observer.query(
    "select calculated_at::text value from health_snapshots")).rows[0].value;
   expect(responses.get(mode)!.headersSent).toBe(false);
   expect(events.slice(start).some(e=>e.event==="HTTP_CLIENT_HEADERS")).toBe(false);
   expect(outcomes).toHaveLength(1); // Preflight settled; publication ACK observed but not yet released.
   const clocks=(await lab.observer.query("select clock_timestamp()::text native_clock,pg_backend_pid() observer_pid")).rows[0];
   record("PRE_DELIVERY_OBSERVATION",{clocks,applicationClock:new Date().toISOString(),
    expiry:E.toISOString(),snapshotId:committed.health_snapshots[0].id,noResponseHeaders:true});
   if(mode==="expiry"){
    vi.setSystemTime(E);record("EXACT_EXPIRY_BOUNDARY",{A:E.toISOString(),expiry:E.toISOString(),noDml:true});
   }
   activeBarrier.resume();
   const result=await pending;expect(result).toHaveProperty("response");
   const response=(result as any).response;
   expect(outcomes).toHaveLength(3);
   expect(outcomes[1].result).toMatchObject({kind:"COMMITTED",outcome:"COMMIT_CONFIRMED",disposition:"RELEASED_CLEAN"});
   if(mode==="control"){
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({motorcycleId:"bike",calculationVersion:"9.0.0",calculatedAt:nativeCalculatedAt});
    expect(new Date(response.body.calculatedAt).toISOString()).toBe(T.toISOString());
    expect(response.body.categories).toHaveLength(10);
    expect(outcomes[2].result.kind).toBe("COMMITTED");
   }else{
    expect(response.status).toBe(423);
    expect(response.body).toEqual({error:"This motorcycle is locked by current garage entitlements",code:"GARAGE_MOTORCYCLE_LOCKED"});
    expect(outcomes[2].result).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED",disposition:"RELEASED_CLEAN"});
    expect(outcomes[2].result).not.toHaveProperty("value");
    const consumer=events.slice(start).find(e=>e.event==="AUTHORIZATION_WINDOW"&&e.index===3)!;
    expect(consumer.applicationClock).toBe(E.toISOString());
    expect(events.slice(start).some(e=>e.event==="NATIVE_COMMAND_ACK"&&e.command==="ROLLBACK"&&e.index===3)).toBe(true);
   }
   const after=await persisted(mode+" after HTTP response");
   expect(after).toEqual(committed);
   for(const table of Object.keys(baseline).filter(t=>!["health_snapshots","health_category_results","guards"].includes(t)))
    expect(after[table],"unchanged source "+table).toEqual(baseline[table]);
   record("PUBLICATION_AND_DELIVERY_DISTINCT",{mode,httpStatus:response.status,
    publication:"COMMIT_CONFIRMED",consumer:outcomes[2].result.outcome,snapshotRetained:true});
   if(mode==="expiry"){
    lab.setHook(undefined);
    // Explicit fresh fixture grant, after denied HTTP response is complete.
    // This is not a retry, time reversal, production entitlement change or
    // qualification of a provider's renewal authority.
    await lab.writer.query("BEGIN");
    await lab.writer.query("select owner_id from sync_owner_state where owner_id='owner' for update");
    await lab.writer.query("update billing_subscriptions set current_period_ends_at=$1 where id='sub'",
     [new Date(T.getTime()+86400000)]);
    expect((await lab.writer.query("COMMIT")).command).toBe("COMMIT");
    record("FRESH_SYNTHETIC_GRANT",{applicationClock:new Date().toISOString(),nativeCommitAcknowledged:true});
    const fresh=await request("fresh-after-denial");expect(fresh).toHaveProperty("response");
    expect((fresh as any).response.status).toBe(200);
    expect((fresh as any).response.body.calculatedAt).toBe(nativeCalculatedAt);
    expect((fresh as any).response.body.categories).toHaveLength(10);
    const final=await persisted("fresh authorized HTTP request; immutable existing winner");
    expect(final.health_snapshots).toEqual(committed.health_snapshots);
    expect(final.health_category_results).toEqual(committed.health_category_results);
    expect(final.motorcycles).toEqual(committed.motorcycles);
    expect(final.motorcycle_ownerships).toEqual(committed.motorcycle_ownerships);
    expect(final.motorcycle_history_events).toEqual(committed.motorcycle_history_events);
    record("FRESH_HTTP_SUCCESS",{newRequest:true,oldResponseStillDenied:true,existingSnapshotUnchanged:true,
     applicationClock:new Date().toISOString()});
   }
   lab.setHook(undefined);
  }
 }catch(error:any){
  record("TEST_FAILURE",{name:error.name,code:error.code??null});throw error;
 }finally{
  activeBarrier?.resume();lab.setHook(undefined);
  for(const s of sockets)s.destroy();
  if(serverStarted)await new Promise<void>(resolve=>server.close(()=>resolve()));
  if(fs.existsSync(socketPath))fs.unlinkSync(socketPath);
  uninstall?.();delete (lab.db as any).healthPrototypeBoundary;vi.useRealTimers();
  lab.pool.off("connect",track);
  if(started)await lab.stop();else await lab.pool.end();
  for(let n=0;n<300&&clients.some(client=>fs.existsSync(`/proc/${lab.backendPid(client)}`));n++)
   await new Promise(r=>setTimeout(r,10));
  expect(clients.every(client=>!fs.existsSync(`/proc/${lab.backendPid(client)}`))).toBe(true);
  key?.fill(0);console.log=originalLog;
  record("TEST_CLEANUP",{allPooledBackendsAbsent:true,httpSocketAbsent:!fs.existsSync(socketPath),
   remainingHttpSockets:sockets.size});
 }
});
