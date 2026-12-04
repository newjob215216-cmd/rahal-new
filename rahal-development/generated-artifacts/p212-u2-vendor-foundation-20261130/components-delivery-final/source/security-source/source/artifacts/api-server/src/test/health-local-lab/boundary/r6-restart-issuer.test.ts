// Runs in two separate Node processes (Vitest threads share their runner PID).
// Only the negative replay binding crosses the private in-memory control channel.
import {it,expect,vi,afterAll} from "vitest";
import fs from "node:fs";
import path from "node:path";
import {errorMonitor} from "node:events";
import {sql} from "drizzle-orm";
import * as lab from "../h4-local.fixture";
import {createLocalAuthority} from "./authority";
import {CommitRelay} from "../r6/relay";
import {connectChannel,type Message} from "../r6-restart/channel";

const outcomes:any[]=[];
vi.mock("@workspace/db",async()=>{
 const f=await import("../h4-local.fixture");
 return{db:f.db,pool:f.pool,runHealthTransaction:async(work:any)=>{
  const r=await f.runHealthTransaction(work);outcomes.push(r);return r;
 }};
});
vi.mock("../../../lib/authenticatedUser",()=>({authenticatedUserId:()=>"owner"}));
const route=await import("../../../routes/healthIntelligence");
const operation=()=>route.calculateAndPersist(lab.db,"bike","owner",{query:{}} as any);
const c=JSON.parse(fs.readFileSync(process.env.RAHAL_H4_LOCAL_CONFIG!,"utf8"));
const mode=process.env.R6_RESTART_MODE!;
let parkedSend:undefined|((type:string,data?:any)=>unknown);
afterAll(async()=>{
 if(mode==="original"&&parkedSend){
  parkedSend("ORIGINAL_PROCESS_PARKED",{testBodyComplete:true,awaitingRealProcessTermination:true});
  // Deliberate lifecycle boundary, not a passing runner completion. The owned
  // Node process is killed by the controller while this hook remains pending.
  await new Promise<void>(()=>{});
 }
});
const summary=(r:any)=>({kind:r.kind,outcome:r.outcome,disposition:r.disposition,
 phase:r.phase,executorOutcome:r.executorOutcome,hasValue:"value" in r});
const errorInfo=(e:any)=>({name:e?.name,code:e?.code??e?.cause?.code??null});

it("R6 restart issuer stage uses unchanged bootstrap, adapter and actual publication route",async()=>{
 let receiveReplay!:(m:Message)=>void;
 const replayMessage=new Promise<Message>(resolve=>{receiveReplay=resolve;});
 const peer=await connectChannel(path.join(c.host,"restart-control.sock"),m=>{
  if(m.type==="NEGATIVE_REPLAY_ONLY")receiveReplay(m);
  else throw Error("Unexpected control command");
 });
 const send=peer.send;
 // Existing diagnostic issuer logs include lease/ticket metadata; suppress only
 // those known informational lines, not errors, runner output or driver events.
 const log=console.log;
 console.log=(...args:any[])=>{
  if(args[0]==="CORRECTION_BOOTSTRAP"||args[0]==="CORRECTION_LEASE")return;
  log(...args);
 };
 let key:Buffer|undefined,uninstall:undefined|(()=>void),started=false;
 let relay:CommitRelay|undefined,retained:any,last:any,dispatches=0;
 const clients:any[]=[];
 send("ISSUER_HELLO",{mode,ppid:process.ppid,stat:fs.readFileSync(`/proc/${process.pid}/stat`,"utf8"),
  poolAtStartup:{total:lab.pool.totalCount,idle:lab.pool.idleCount},priorResultImported:false});
 const track=(client:any)=>{
  clients.push(client);
  client.on(errorMonitor,(e:any)=>send("NATIVE_DRIVER_ERROR",{backend:lab.backendPid(client),
   name:e.name,code:e.code??null,message:e.message}));
  client.on("end",()=>send("NATIVE_DRIVER_END",{backend:lab.backendPid(client)}));
  client.connection.on("commandComplete",(m:any)=>{
   if(m.text==="COMMIT")send("DRIVER_ACCEPTED_COMMIT",{backend:lab.backendPid(client)});
  });
  const query=client.query.bind(client);
  client.query=(...args:any[])=>{
   dispatches++;
   const text=typeof args[0]==="string"?args[0]:args[0].text;
   if(text==="COMMIT")send("DRIVER_DISPATCH_COMMIT",{backend:lab.backendPid(client)});
   if(text.includes("select health_private.publish_v9")){
    const values=args[0]?.values??args[1];
    if(!Array.isArray(values)||values.length!==3)throw Error("Unexpected publication parameters");
    last={backend:lab.backendPid(client),client,values};
   }
   return query(...args);
  };
 };
 try{
  if(mode==="original"){
   relay=new CommitRelay(path.join(c.host,".s.PGSQL.5432"),path.join(c.host,"r6-relay.sock"));
   const record=relay.record.bind(relay);
   relay.record=(event,facts={})=>{const r=record(event,facts);send("PHYSICAL_WIRE",r);return r;};
   await relay.start();(lab.pool as any).options.stream=()=>relay!.stream();
  }
  (lab.pool as any).options.max=1;lab.pool.on("connect",track);
  await lab.start();started=true;
  key=(await lab.observer.query("select key from health_private.authority_key")).rows[0].key;
  const authority=createLocalAuthority(key!);uninstall=authority.install(lab.pool);
  const acquire=authority.boundary.acquire.bind(authority.boundary);
  const boundary={...authority.boundary,acquire:async(tx:any,id:string)=>{
   retained=tx;await acquire(tx,id);
  }};
  (lab.db as any).healthPrototypeBoundary=boundary;
  vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(new Date("2026-10-27T10:01:00.123Z"));
  if(mode==="original"){
   let armed=false;
   lab.setHook(async(text,_r,client)=>{
    if(!armed&&text.includes("select health_private.publish_v9")){
     armed=true;
     const backend=lab.backendPid(client);
     const state=(await lab.observer.query(`select pid,backend_xid::text,state,backend_start::text
      from pg_stat_activity where pid=$1`,[backend])).rows[0];
     expect(state.backend_xid).toBeTruthy();
     send("PUBLICATION_PENDING_COMMIT",{backend,state});relay!.arm(backend);
    }
   });
   let value:any,failure:any;
   try{value=await operation();}catch(e){failure=errorInfo(e);}
   expect(armed).toBe(true);expect(value).toBeUndefined();
   expect(failure?.name).toBe("HealthReadUnavailableError");
   const result=outcomes.at(-1);
   expect(result).toMatchObject({kind:"INFRASTRUCTURE_FAILURE",outcome:"UNKNOWN",executorOutcome:"COMMIT_UNKNOWN"});
   expect(result).not.toHaveProperty("value");
   const n=dispatches;
   await expect(retained.execute(sql`select 1`)).rejects.toMatchObject({reason:"CLOSED"});
   await expect(authority.open(retained,"bike")).rejects.toThrow("Authority already created");
   expect(dispatches).toBe(n);
   await expect(last.client.query("select 1")).rejects.toThrow();
   expect(lab.pool.totalCount).toBe(0);
   send("ORIGINAL_UNKNOWN_READY",{backend:last.backend,result:summary(result),failure,
    valueReturned:false,pool:{total:lab.pool.totalCount,idle:lab.pool.idleCount},
    staleFacadeRejected:true,sameCallbackReissueRejected:true,interruptedClientRejected:true,
    participantBackends:[last.backend,lab.backendPid(lab.writer),lab.backendPid(lab.observer),lab.backendPid(lab.maintenance)]},
    {payload:last.values[0],token:last.values[1],tagBase64:last.values[2].toString("base64")});
   parkedSend=send;
   // Original issuer remains a real live process until the controller terminates
   // it. No recovery, clean shutdown or new lease is attempted here.
  }else if(mode==="fresh"){
   send("FRESH_BOOTSTRAP_READY",{noPoolLeaseYet:lab.pool.totalCount===0});
   const m=await replayMessage;
   if(!m.privateReplay)throw Error("Missing negative-only binding");
   const old=m.privateReplay;
   let rejected:any,negativeReturned=false;
   boundary.publish=async(tx:any)=>{
    await tx.execute(sql`select health_private.publish_v9(${old.payload},${old.token},${Buffer.from(old.tagBase64,"base64")})`);
   };
   try{await operation();negativeReturned=true;}catch(e){rejected=errorInfo(e);}
   expect(negativeReturned).toBe(false);expect(rejected?.code).toBe("42501");
   expect(outcomes.at(-1)).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED",disposition:"RELEASED_CLEAN"});
   send("OLD_AUTHORITY_ROUTE_REJECTED",{backend:last.backend,error:rejected,result:summary(outcomes.at(-1)),
    valueReturned:false,entry:"calculateAndPersist -> existing injected publication boundary -> publish_v9"});
   boundary.publish=authority.boundary.publish;
   send("FRESH_RECOVERY_REQUEST",{negativeReplayComplete:true});
   const value=await operation();expect(value).toBeTruthy();
   expect(outcomes.at(-1)).toMatchObject({kind:"COMMITTED",outcome:"COMMIT_CONFIRMED",disposition:"RELEASED_CLEAN"});
   send("FRESH_RECOVERY_COMPLETE",{backend:last.backend,result:summary(outcomes.at(-1)),value,
    participantBackends:clients.map(x=>lab.backendPid(x)),priorUnknownUpgraded:false});
  }else throw Error("Unknown issuer mode");
 }finally{
  lab.setHook(undefined);vi.useRealTimers();console.log=log;
  if(mode==="fresh"){
   uninstall?.();delete (lab.db as any).healthPrototypeBoundary;
   if(started)await lab.stop();else await lab.pool.end();
   key?.fill(0);peer.socket.end();
  }
  // Original process resources deliberately remain live for the real
  // process-termination step. Its SIGKILL is observed by the parent controller.
 }
});
