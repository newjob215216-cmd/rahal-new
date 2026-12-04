// One targeted continuation. No retained campaign or offline control is rerun.
import {it,expect,vi} from "vitest";
import fs from "node:fs";
import {fork} from "node:child_process";
import {randomUUID,randomBytes} from "node:crypto";
import pg from "pg";
import {drizzle} from "drizzle-orm/node-postgres";
import {sql} from "drizzle-orm";
import * as lab from "../h4-local.fixture";
import * as evidence from "./native-evidence";
import {createLocalAuthority} from "./authority";
import {CommitRelay} from "../r6/relay";
import {admissionIssuer,consumeSQL} from "../durable-admission/admission";
const outcomes:any[]=[];
let authenticated="owner";
vi.mock("@workspace/db",async()=>{
 const f=await import("../h4-local.fixture");
 return{db:f.db,pool:f.pool,runHealthTransaction:async(w:any)=>{
  const r=await f.runHealthTransaction(w);outcomes.push(r);return r;
 }};
});
vi.mock("../../../lib/authenticatedUser",()=>({authenticatedUserId:()=>authenticated}));
const route=await import("../../../routes/healthIntelligence");
const config=JSON.parse(fs.readFileSync(process.env.RAHAL_H4_LOCAL_CONFIG!,"utf8"));
const T=new Date("2026-10-27T10:01:00.123Z");
const categories=["brakes","chain_final_drive","electrical_battery","engine_drivetrain",
 "evidence_coverage","fluids","maintenance","service_history","suspension","tires"];
let order=0,current="setup",authority:any;
const records:any[]=[],cases:any[]=[],issued:any[]=[],pids=new Set<number>(),held=new Set<any>(),external=new Set<any>();
const checkouts=new Map<number,string>(),usedCheckouts=new Set<string>(),templates=new Map<string,any>();
// Private harness closures retain an ALREADY delivered capability for genuine
// historical/duplicate attacks. Neither bytes nor digest are lease properties.
const replays=new WeakMap<object,(client?:any)=>Promise<any>>();
const record=(event:string,data:any={})=>{
 const r={order:++order,ns:process.hrtime.bigint().toString(),case:current,event,...data};
 records.push(r);console.log("ADMISSION",JSON.stringify(r));return r;
};
const issuer=admissionIssuer(record);
const errorInfo=(e:any)=>({name:e?.name??null,code:e?.cause?.code??e?.code??null});
const pass=(id:string,actual:any)=>{const c={id,status:"PASS",actual};cases.push(c);record("CASE",c);};
const protectedGraph=(g:any)=>Object.fromEntries(Object.entries(g)
 .filter(([k])=>!["health_snapshots","health_category_results"].includes(k)));
function wire(c:any){
 const pid=lab.backendPid(c);pids.add(pid);
 c.connection.on("commandComplete",(m:any)=>{
  if(["BEGIN","COMMIT","ROLLBACK"].includes(m.text))record("COMMAND_COMPLETE",{pid,command:m.text});
 });
 c.connection.on("readyForQuery",(m:any)=>record("READY",{pid,status:m.status}));
 c.on("error",(e:any)=>record("CLIENT_ERROR",{pid,...errorInfo(e)}));
}
async function safePublish(tx:any,l:any,raw:Buffer,client?:any){
 try{
  if(client)return await client.query("select durable_lease.publish($1::uuid,$2::bytea) result",[l.id,raw]);
  return await tx.execute(sql`select durable_lease.publish(${l.id}::uuid,${raw}::bytea) result`);
 }catch(e){
  // Drizzle errors otherwise serialize bytea parameters in runner diagnostics.
  throw Object.assign(Error("Protected capability publication rejected"),errorInfo(e));
 }
}
async function view(l:any,label:string){
 const row=(await lab.observer.query(`select lease,slot,checkout,predecessor,state,terminal,
  backend,backend_start,xid,session_role,target,database_name,motorcycle,owner_id,epoch,
  fingerprint,evaluation_at,guard_name,guard_oid::text,consume_xid,
  octet_length(admission_digest) digest_bytes from durable_lease.authority where lease=$1`,[l.id])).rows[0];
 const oid=(await lab.observer.query("select to_regclass($1)::oid::text oid",["durable_lease."+l.guard])).rows[0].oid;
 const sequence=oid?(await lab.observer.query(`select last_value::text,is_called from durable_lease.${l.guard}`)).rows[0]:null;
 const entries=(await lab.observer.query("select * from durable_lease.entries where lease=$1",[l.id])).rows;
 const r={label,authority:row,sequence,entries};record("STATE",r);return r;
}
async function issue(tx:any,old:any,p:any,slot:string,predecessor?:any,foreignDigest?:Buffer){
 if(predecessor){
  const r=(await lab.observer.query("select state from durable_lease.authority where lease=$1",[predecessor.id])).rows[0];
  if(r?.state!=="TERMINAL")throw Object.assign(Error("Prior unresolved"),{code:"PRIOR_UNRESOLVED"});
 }
 if((await lab.observer.query("select lease from durable_lease.authority where slot=$1 and state<>'TERMINAL'",[slot])).rowCount)
  throw Object.assign(Error("Slot unresolved"),{code:"PRIOR_UNRESOLVED"});
 const checkout=checkouts.get(Number(old.identity.backend));
 if(!checkout||usedCheckouts.has(checkout))throw Object.assign(Error("No new checkout"),{code:"CHECKOUT_REUSED"});
 const native=(await tx.execute(sql`select started_at::text value from motorcycle_ownerships where id=${p.epoch}`)).rows[0].value;
 const payload=JSON.stringify(authority.envelope({...p,epochStartedAtNative:native}));
 const signed=authority.issue(old,payload,"PUBLISH",p);
 const started=(await lab.observer.query("select backend_start::text value from pg_stat_activity where pid=$1",[Number(old.identity.backend)])).rows[0].value;
 const l={id:old.lease,slot,checkout,guard:"g_"+old.lease.replaceAll("-",""),backend:Number(old.identity.backend),
  xid:old.identity.xid,motorcycle:p.motorcycleId,owner:p.ownerId,epoch:p.epoch,fingerprint:p.fingerprint,snapshot:p.snapshotId};
 const digest=foreignDigest??issuer.register(l,async raw=>{
  const replay=(client?:any)=>safePublish(tx,l,raw,client);
  replays.set(l,replay);return replay();
 });
 expect(digest.length).toBe(32);
 await lab.observer.query("BEGIN");
 try{
  await lab.observer.query("SET LOCAL ROLE durable_lease_owner");
  await lab.observer.query(`create sequence durable_lease.${l.guard} start 1 cache 1 no cycle`);
  await lab.observer.query(`grant usage on sequence durable_lease.${l.guard} to health_boundary_owner`);
  await lab.observer.query("RESET ROLE");
  const oid=(await lab.observer.query("select $1::regclass::oid::text oid",["durable_lease."+l.guard])).rows[0].oid;
  await lab.observer.query(`insert into durable_lease.authority
   (lease,slot,checkout,predecessor,state,backend,backend_start,xid,session_role,target,database_name,
    motorcycle,owner_id,epoch,fingerprint,evaluation_at,payload,token,tag,admission_digest,guard_name,guard_oid)
   values($1,$2,$3,$4,'READY',$5,$6,$7,'qual_app',$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)`,
   [l.id,slot,checkout,predecessor?.id??null,l.backend,started,l.xid,old.identity.target,old.identity.database,
    p.motorcycleId,p.ownerId,p.epoch,p.fingerprint,p.asOf.toISOString(),payload,signed.token,signed.tag,digest,l.guard,oid]);
  expect((await lab.observer.query("COMMIT")).command).toBe("COMMIT");
  expect((lab.observer as any).getTransactionStatus()).toBe("I");
 }catch(e){await lab.observer.query("ROLLBACK");throw Object.assign(Error("Private issuance failed"),errorInfo(e));}
 usedCheckouts.add(checkout);issued.push(l);
 record("ISSUE_COMMIT",{...l,capabilityOnLease:false,digestBytes:32});
 const bindings=(await lab.observer.query(`select pid,usename,datname,state,backend_xid::text,
  xact_start,pg_blocking_pids(pid) blockers from pg_stat_activity where pid=$1`,[l.backend])).rows[0];
 const locks=(await lab.observer.query(`select pid,locktype,mode,granted,relation::regclass::text,
  transactionid::text,virtualxid from pg_locks where pid=$1 order by locktype,mode,relation`,[l.backend])).rows;
 expect(bindings?.state).toBe("idle in transaction");expect(bindings?.backend_xid).toBe(l.xid);
 record("NATIVE_BOUNDARIES",{lease:l.id,native:bindings,locks});
 return l;
}
async function checkout(){const c=await lab.pool.connect();held.add(c);return c;}
function release(c:any,destroy=false){held.delete(c);c.release(destroy);}
async function prepareContext(c:any,pre=false){
 await c.query("BEGIN");if(pre)await c.query("SAVEPOINT before_setup");
 const tx=drizzle(c),old=await authority.prepare(tx,"bike");await authority.activate(tx,old);
 return{tx,old,p:{...templates.get("bike"),snapshotId:randomUUID()}};
}
async function prepare(c:any,slot:string=randomUUID(),pre=false){
 const x=await prepareContext(c,pre);return await issue(x.tx,x.old,x.p,slot);
}
async function resetPopulation(pair=false){
 await lab.observer.query("truncate health_private.motorcycle_guard");await lab.reset();
 if(pair)await lab.observer.query(`insert into sync_owner_state(owner_id) values('other');
  insert into motorcycle_configurations(id,manufacturer,model,model_year,engine_size,variant,market,language,normalized_key)
   values('cfg2','M','Y',2021,'650','UNKNOWN','UNKNOWN','en','synthetic-cfg2');
  insert into motorcycles(id,owner_id,configuration_id,manufacturer,model,model_year,engine_size,current_mileage,garage_access_type,rahal_motorcycle_id)
   values('bike2','other','cfg2','M','Y',2021,'650',1500,'OWNED','RAHAL-MC-00000000000000000000000000000002');
  insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status,started_at)
   values('epoch2','bike2','other','CURRENT','2021-01-01');
  insert into maintenance_records(id,motorcycle_id,completed_mileage,completed_at,verification)
   values('service2','bike2',1400,'2026-01-01','document_verified')`);
}
async function appTerminal(c:any,l:any,command:"COMMIT"|"ROLLBACK",settle=true){
 expect((await c.query(command)).command).toBe(command);expect(c.getTransactionStatus()).toBe("I");
 const native=(await lab.observer.query("select state,backend_xid::text,xact_start from pg_stat_activity where pid=$1",[l.backend])).rows[0];
 expect(native).toMatchObject({state:"idle",backend_xid:null,xact_start:null});
 if(settle){
  expect((await lab.observer.query(`update durable_lease.authority set state='TERMINAL',terminal=$2
   where lease=$1 and state='CONSUMED' returning lease`,[l.id,command==="COMMIT"?"COMMIT_CONFIRMED":"ROLLBACK_CONFIRMED"])).rowCount).toBe(1);
 }
 record("APP_TERMINAL",{lease:l.id,pid:l.backend,command,status:c.getTransactionStatus(),settled:settle,native});
}
async function deny(c:any,name:string,operation:()=>Promise<any>,inTx=true){
 if(inTx)await c.query("SAVEPOINT attack");
 let actual="00000";
 try{await operation();}catch(e:any){actual=e.cause?.code??e.code??"NO_SQLSTATE";}
 record("ATTACK",{name,pid:lab.backendPid(c),actual,statusAfterStatement:c.getTransactionStatus()});
 if(inTx){await c.query("ROLLBACK TO SAVEPOINT attack");await c.query("RELEASE SAVEPOINT attack");}
 expect(actual,name).toBe("42501");return actual;
}
const noCapability=(c:any,l:any)=>c.query("select durable_lease.publish($1::uuid,NULL::bytea)",[l.id]);
async function duplicate(l:any){
 await lab.maintenance.query("BEGIN");const r=await lab.maintenance.query(consumeSQL,[l.id]);
 expect((await lab.maintenance.query("COMMIT")).command).toBe("COMMIT");expect(r.rowCount).toBe(0);
 record("DUPLICATE_CONSUMPTION_REJECTED",{lease:l.id,rows:r.rowCount,pid:lab.backendPid(lab.maintenance)});
}
async function classifyUnknown(l:any){
 const r=await lab.observer.query("update durable_lease.authority set state='UNKNOWN' where lease=$1 and state='CONSUMED' returning lease",[l.id]);
 expect(r.rowCount).toBe(1);
 record("UNKNOWN_CLASSIFIED",{lease:l.id,command:r.command,status:(lab.observer as any).getTransactionStatus()});
}
async function replacementDenied(c:any,l:any){
 const before=issued.length;let code:string|undefined;
 try{await issue(drizzle(c),{},templates.get("bike"),l.slot,l);}catch(e:any){code=e.code;}
 expect(code).toBe("PRIOR_UNRESOLVED");expect(issued.length).toBe(before);
 // Attempt the structural replacement, not merely a cooperative JS refusal.
 // Trusted SQL may read columns here; no values/digests/tags are emitted.
 const count=(await lab.observer.query("select count(*)::int n from durable_lease.authority")).rows[0].n;
 let constraint:string|undefined,state:string|undefined;
 try{
  await lab.observer.query(`insert into durable_lease.authority
   select $2::uuid,slot,$3::uuid,null,state,terminal,backend,backend_start,xid,session_role,
    target,database_name,motorcycle,owner_id,epoch,fingerprint,evaluation_at,payload,token,tag,
    admission_digest,$4::name,guard_oid,consume_xid from durable_lease.authority where lease=$1`,
   [l.id,randomUUID(),randomUUID(),"g_"+randomUUID().replaceAll("-","")]);
 }catch(e:any){constraint=e.constraint;state=e.code;}
 expect(state).toBe("23505");expect(constraint).toBe("one_unresolved_slot");
 expect((await lab.observer.query("select count(*)::int n from durable_lease.authority")).rows[0].n).toBe(count);
 record("REPLACEMENT_REJECTED",{lease:l.id,code,issuedBefore:before,issuedAfter:issued.length,sqlstate:state,constraint,rowsUnchanged:true});
}
async function gone(ids:number[],label:string,verifier:any=lab.observer){
 let rows:any[]=[],queried=false;
 const deadline=performance.now()+5000;
 for(let n=0;n<300;n++){
  if(performance.now()>=deadline)break;
  await boundedQuery(verifier,"select pg_stat_clear_snapshot()",[],Math.max(1,deadline-performance.now()));
  rows=(await boundedQuery(verifier,"select pid,state,backend_xid::text from pg_stat_activity where pid=any($1::int[])",[ids],Math.max(1,deadline-performance.now()))).rows;
  queried=true;
  if(!rows.length&&ids.every(pid=>!fs.existsSync(`/proc/${pid}`)))break;
  await new Promise(r=>setTimeout(r,10));
 }
 const processes=ids.map(pid=>({pid,present:fs.existsSync(`/proc/${pid}`)}));
 record("INDEPENDENT_TERMINATION",{label,rows,processes,queried});expect(queried).toBe(true);expect(rows).toEqual([]);expect(processes.every(p=>!p.present)).toBe(true);
}
function childMessage(child:any){
 return new Promise<any>((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error("Child protocol timeout")),5000);
  child.once("message",(m:any)=>{clearTimeout(timer);resolve(m);});
  child.once("error",reject);
  child.once("exit",(code:any)=>{clearTimeout(timer);reject(Error("Child ended before message "+code));});
 });
}
async function terminationDeadline(operation:Promise<void>,ms:number,label:string){
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{
  await Promise.race([operation,new Promise<never>((_,reject)=>{
   timer=setTimeout(()=>reject(Error(label)),ms);
  })]);
 }finally{if(timer!==undefined)clearTimeout(timer);}
}
// These registries own late settlements; no late callback releases a client.
// Only allowlisted summaries, never native errors/clients, reach the runner.
const safeFailures=new WeakSet<Error>();
function redactedFailure(label:string,cause?:unknown):Error{
 if(cause instanceof Error&&safeFailures.has(cause))return cause;
 const info=errorInfo(cause);
 const sourceLocation=cause instanceof Error?cause.stack?.match(
  /artifacts\/api-server\/src\/test\/health-local-lab\/boundary\/durable-admission\.test\.ts:\d+:\d+/)?.[0]:undefined;
 const error=Object.assign(Error(label),{
  sourceName:typeof info.name==="string"&&/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(info.name)?info.name:null,
  code:typeof info.code==="string"&&/^[A-Z0-9_]{1,40}$/.test(info.code)?info.code:null,
  sourceLocation:sourceLocation??null,
 });
 safeFailures.add(error);return error;
}
function combinedFailure(label:string,errors:Error[]){
 const error=new AggregateError(errors,label);safeFailures.add(error);return error;
}
type OwnedOperation={
 label:string;state:"PENDING"|"FULFILLED"|"REJECTED";completion:Promise<void>;
 value?:any;error?:Error;timedOut:boolean;deadlineActive:boolean;
};
const operations=new Set<OwnedOperation>();
function supervise(label:string,action:()=>unknown):OwnedOperation{
 const op:OwnedOperation={label,state:"PENDING",completion:Promise.resolve(),timedOut:false,deadlineActive:false};
 operations.add(op);
 op.completion=Promise.resolve().then(action).then(
  value=>{op.value=value;op.state="FULFILLED";},
  error=>{op.error=redactedFailure(label,error);op.state="REJECTED";},
 );
 return op;
}
async function requireOperation(op:OwnedOperation,ms=5000){
 op.deadlineActive=true;
 try{
  await terminationDeadline(op.completion,ms,op.label+" deadline expired");
  if(op.error)throw op.error;
 }catch(error){
  if(op.state==="PENDING")op.timedOut=true;
  throw redactedFailure(op.label+" unresolved or failed",error);
 }finally{op.deadlineActive=false;}
}
type OwnedClose={
 client:any;label:string;pid:number|null;pooled:boolean;closeRequested:boolean;nativeEnd:boolean;
 closureObserved:boolean;closureEvidence:string|null;
 releaseAttempted:boolean;released:boolean;poolRemoved:boolean;listenersCleaned:boolean;
 timersCleaned:boolean;unresolved:boolean;end:Promise<void>;errors:Error[];
 requestClose:()=>void;removeListeners:()=>void;
};
const closures=new Map<any,OwnedClose>(),unusable=new Set<any>();
function closeState(s:OwnedClose){
 return{label:s.label,pid:s.pid,closeRequested:s.closeRequested,nativeEnd:s.nativeEnd,
  authoritativeClosureObserved:s.closureObserved,closureEvidence:s.closureEvidence,
  releaseAttempted:s.releaseAttempted,destroyReleaseCompleted:s.released,
  poolRemovalCompleted:s.pooled?s.poolRemoved:null,listenersCleaned:s.listenersCleaned,
  timersCleaned:s.timersCleaned,unresolved:s.unresolved};
}
function ownClose(client:any,label:string,pooled=false,
 errorHandler?:(receiver:unknown,error:any,s:OwnedClose)=>void,endHandler?:()=>void):OwnedClose{
 const existing=closures.get(client);if(existing)return existing;
 let ended!:()=>void;
 const s:OwnedClose={client,label,pid:typeof client.processID==="number"?client.processID:null,pooled,
  closeRequested:false,nativeEnd:false,releaseAttempted:false,released:false,poolRemoved:false,
  closureObserved:false,closureEvidence:null,
  listenersCleaned:false,timersCleaned:true,unresolved:false,end:new Promise(resolve=>{ended=resolve;}),
  errors:[],requestClose:()=>{},removeListeners:()=>{}};
 const fail=(reason:string,error?:unknown)=>{
  s.errors.push(redactedFailure(label+": "+reason,error));
  record("OWNED_CLOSE_FAILURE",{label,pid:s.pid,reason});
 };
 s.requestClose=()=>{
  if(s.closeRequested)return;
  s.closeRequested=true;unusable.add(client);
  record("CLOSE_REQUESTED",{label,pid:s.pid});
  if(s.closureObserved)return;
  // pg Client.end synchronously sets _ending. For an active query or a fatal
  // client it destroys the socket; the driver then rejects queued queries and
  // emits its genuine client end. A callback alone is NOT closure evidence.
  try{client.end((error?:unknown)=>{if(error)fail("end callback failed",error);});}
  catch(error){fail("end request failed",error);}
  try{client.connection.stream.destroy();}
  catch(error){fail("socket destroy request failed",error);}
 };
 function onError(this:unknown,error:any){
  try{
   if(errorHandler)errorHandler(this,error,s);
   else fail("unexpected client error",error);
  }catch(error){fail("event handling failed",error);}
  // Close synchronously in the fatal-event turn, never wait for another
  // connection's ReadyForQuery, and never release from this callback.
  s.requestClose();
 }
 const acceptClosure=(evidence:string)=>{
  if(s.closureObserved)return;
  s.closureObserved=true;s.closureEvidence=evidence;
  try{endHandler?.();}catch(error){fail("end handling failed",error);}
  ended();record("AUTHORITATIVE_CLOSURE",{label,pid:s.pid,evidence});
 };
 const onEnd=()=>{s.nativeEnd=true;acceptClosure("native client end");};
 const onSocketClose=()=>{
  // An unconnected direct client has no driver end listener. Only a genuine
  // socket close plus never-connected flags can establish its disposal.
  if(!pooled&&client.processID===null&&client._connected===false&&client._connecting===false)
   acceptClosure("never-connected direct socket close");
 };
 const onRemove=(removed:any)=>{
  if(removed===client){s.poolRemoved=true;record("POOL_REMOVAL_OBSERVED",{label,pid:s.pid});}
 };
 s.removeListeners=()=>{
  client.off("error",onError);client.off("end",onEnd);
  client.connection.stream.off("close",onSocketClose);
  if(pooled)lab.pool.off("remove",onRemove);
  s.listenersCleaned=true;
 };
 closures.set(client,s);
 if(s.pid!==null)pids.add(s.pid);
 client.on("error",onError);client.once("end",onEnd);
 client.connection.stream.on("close",onSocketClose);
 if(pooled)lab.pool.on("remove",onRemove);
 // Recover evidence if cleanup acquired a client after its end event. Do not
 // emit an event or equate destroy-requested with closed.
 if(client._ended===true&&client.connection.stream.closed===true)
  acceptClosure("driver ended flag and closed native socket");
 return s;
}
async function disposeOwned(s:OwnedClose){
 s.requestClose();s.timersCleaned=false;
 const failures:Error[]=[];
 try{
  await terminationDeadline(s.end,3000,s.label+" native end unresolved");
  if(s.pooled){
   if(!s.releaseAttempted){
    s.releaseAttempted=true;
    release(s.client,true);s.released=true;
   }
   // Installed pg-pool _remove removes membership before calling Client.end;
   // after genuine client end, that callback and the remove event are sync.
   if(!s.poolRemoved)throw redactedFailure(s.label+" pool removal unconfirmed");
  }
 }catch(error){failures.push(redactedFailure(s.label+" teardown unresolved",error));}
 finally{
  s.timersCleaned=true;
  s.unresolved=!s.closureObserved||(s.pooled&&(!s.released||!s.poolRemoved));
  if(!s.unresolved)s.removeListeners();
  record("OWNED_TEARDOWN",closeState(s));
 }
 failures.push(...s.errors);
 if(failures.length)throw combinedFailure(s.label+" disposal failed",failures);
}
async function boundedQuery(client:any,text:string,values:any[],ms=5000){
 if(unusable.has(client))throw redactedFailure("Refused query on unavailable verifier");
 const op=supervise("Independent termination verifier query",()=>client.query(text,values));
 try{await requireOperation(op,ms);return op.value;}
 catch(error){
  // The operation remains registered. Close the connection before anyone can
  // reuse it; do not treat a rejected deadline as PostgreSQL cancellation.
  unusable.add(client);
  const failures=[redactedFailure("Independent verifier unavailable",error)];
  try{await disposeOwned(ownClose(client,"failed independent verifier"));}
  catch(cleanup){failures.push(redactedFailure("Independent verifier disposal",cleanup));}
  try{await terminationDeadline(op.completion,1000,"Verifier settlement deadline expired");}
  catch(settlement){failures.push(redactedFailure("Verifier query settlement unresolved",settlement));}
  if(op.state==="PENDING")failures.push(redactedFailure("Verifier query settlement still unresolved"));
  throw combinedFailure("Independent termination verification failed",failures);
 }
}
async function terminatePublicationBackend(client:any,pid:number){
 const phase="active publication backend termination";
 expect(current).toBe(phase);expect(held.has(client)).toBe(true);
 expect(lab.backendPid(client)).toBe(pid);expect(client.getTransactionStatus()).toBe("T");
 let issued=false,errors=0,matchedFatal=false,observed!:()=>void;
 const failures:Error[]=[];
 const fatal=new Promise<void>(resolve=>{observed=resolve;});
 const fail=(reason:string)=>{
  failures.push(redactedFailure(reason));record("TERMINATION_FAILURE",{pid,phase,reason});
 };
 const target=ownClose(client,"publication target",true,(receiver,error)=>{
  errors++;
  const matched=receiver===client&&client.processID===pid&&current===phase&&issued&&
   errors===1&&error?.code==="57P01"&&error?.severity==="FATAL";
  record("TERMINATION_CLIENT_EVENT",{pid,phase,errors,matched,
   code:typeof error?.code==="string"&&/^[A-Z0-9_]{1,40}$/.test(error.code)?error.code:null});
  matchedFatal=matchedFatal||matched;
  if(!matched)fail("Unexpected or duplicate termination client error");
  observed();
 },()=>{
  if(errors===0)fail("Client ended without the required native fatal event");
  observed();
 });
 // Explicit transfer: outer cleanup revisits this exact owned resource.
 held.delete(client);
 const observation=supervise("Native target 57P01 observation",async()=>{
  await fatal;
  if(!matchedFatal||failures.length)throw combinedFailure("Native fatal requirement failed",
   failures.length?[...failures]:[redactedFailure("Expected native fatal missing")]);
 });
 issued=true;
 const command=supervise("Real pg_terminate_backend command",async()=>{
  expect((await lab.observer.query("select pg_terminate_backend($1) killed",[pid])).rows[0].killed).toBe(true);
 });
 try{
  const outcomes=await Promise.allSettled([requireOperation(command),requireOperation(observation)]);
  for(const outcome of outcomes)if(outcome.status==="rejected")
   failures.push(redactedFailure("Termination operation failed",outcome.reason));
 }finally{
  target.requestClose();
  // A command deadline does not cancel its query. Drain the observer and keep
  // its outstanding operation owned; all later proofs use maintenance instead.
  if(command.timedOut||command.state!=="FULFILLED"){
   unusable.add(lab.observer);
   try{await disposeOwned(ownClose(lab.observer,"termination observer"));}
   catch(error){failures.push(redactedFailure("Termination observer disposal",error));}
   try{await terminationDeadline(command.completion,1000,"Observer settlement deadline expired");}
   catch(error){failures.push(redactedFailure("Termination observer settlement unresolved",error));}
   if(command.state==="PENDING")fail("Termination observer query settlement unresolved");
  }
  try{await disposeOwned(target);}
  catch(error){failures.push(redactedFailure("Publication target disposal",error));}
 }
 if(failures.length){
  const verifier=unusable.has(lab.observer)?lab.maintenance:lab.observer;
  try{
   await gone(unusable.has(lab.observer)?[pid,lab.backendPid(lab.observer)]:[pid],
    "termination failure independent absence proof",verifier);
  }catch(error){failures.push(redactedFailure("Termination absence proof failed",error));}
  throw combinedFailure("Publication backend termination failed",failures);
 }
 expect(matchedFatal).toBe(true);expect(errors).toBe(1);
 expect(target.nativeEnd).toBe(true);expect(target.released).toBe(true);expect(target.poolRemoved).toBe(true);
 expect(target.listenersCleaned).toBe(true);expect(target.timersCleaned).toBe(true);
 record("TERMINATION_FATAL_OBSERVED",{pid,phase,errors,code:"57P01"});
}

it("acknowledgment-safe durable admission and targeted lifecycle continuation",async()=>{
 const log=console.log;
 console.log=(...a:any[])=>{if(!["CORRECTION_BOOTSTRAP","CORRECTION_LEASE"].includes(a[0]))log(...a);};
 let started=false,key:Buffer|undefined,uninstall:(()=>void)|undefined,relay:CommitRelay|undefined,child:any;
 let primary:Error|undefined;
 const cleanupFailures:Error[]=[];
 const cleanupFailure=(label:string,error:unknown)=>{
  const safe=redactedFailure(label,error);cleanupFailures.push(safe);
  record("CLEANUP_FAILURE",{label,...errorInfo(safe)});
 };
 const cleanupOperation=async(label:string,action:()=>unknown,ms=3000)=>{
  try{await requireOperation(supervise(label,action),ms);}
  catch(error){cleanupFailure(label,error);}
 };
 const cleanupClose=async(s:OwnedClose)=>{
  try{await disposeOwned(s);}catch(error){cleanupFailure(s.label,error);}
 };
 const rollback=async(client:any,label:string)=>{
  if(unusable.has(client))return;
  const op=supervise(label,()=>client.query("ROLLBACK"));
  try{await requireOperation(op);}
  catch(error){
   cleanupFailure(label,error);
   await cleanupClose(ownClose(client,label+" connection",held.has(client)));
  }
 };
 try{
  lab.pool.on("connect",wire);started=true;await lab.start();wire(lab.writer);wire(lab.maintenance);wire(lab.observer);
  ownClose(lab.writer,"writer");ownClose(lab.maintenance,"maintenance");ownClose(lab.observer,"observer");
  key=(await lab.observer.query("select key from health_private.authority_key")).rows[0].key;
  authority=createLocalAuthority(key!);uninstall=authority.install(lab.pool);
  const connect=lab.pool.connect.bind(lab.pool);
  lab.pool.connect=((callback?:any)=>{
   const p=connect().then(c=>{checkouts.set(lab.backendPid(c),randomUUID());return c;});
   if(callback){void p.then(c=>callback(null,c,c.release.bind(c)),e=>callback(e));return;}
   return p;
  }) as any;
  vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(T);
  current="two distinct motorcycles actual Health paths";await resetPopulation(true);
  const identities=(await lab.observer.query(`select m.id motorcycle,m.owner_id,m.configuration_id,
    m.rahal_motorcycle_id,c.supported,c.variant,c.market,c.language,
    o.id ownership_epoch,o.status from motorcycles m
    join motorcycle_configurations c on c.id=m.configuration_id
    join motorcycle_ownerships o on o.motorcycle_id=m.id and o.owner_id=m.owner_id
    where m.id in ('bike','bike2') order by m.id`)).rows;
  expect(identities).toHaveLength(2);expect(identities.map((r:any)=>r.owner_id)).toEqual(["owner","other"]);
  expect(identities.every((r:any)=>r.status==="CURRENT"&&r.supported)).toBe(true);
  record("SYNTHETIC_IDENTITIES",{identities,scope:"fresh private cluster only"});
  const baseline=await evidence.graph("two motorcycles baseline"),contexts=new WeakMap<object,any>();
  const legitimate:any[]=[];
  (lab.db as any).healthPrototypeBoundary={
   acquire:async(tx:any,motorcycle:string)=>{
    const old=await authority.prepare(tx,motorcycle);await authority.activate(tx,old);contexts.set(tx,old);
   },
   publish:async(tx:any,p:any)=>{
    templates.set(p.motorcycleId,p);const l=await issue(tx,contexts.get(tx),p,"positive-"+p.motorcycleId);
    legitimate.push(l);
    expect(issuer.inspect(l).deliveries).toBe(0);
    await issuer.consume(l,lab.maintenance);await issuer.enter(l);
   },
   purge:async()=>{throw Error("Purge out of scope");},
  };
  for(const [motorcycle,owner] of [["bike","owner"],["bike2","other"]]){
   authenticated=owner;
   const offset=outcomes.length;
   expect(await route.calculateAndPersist(lab.db,motorcycle,owner,{query:{}} as any)).toBeTruthy();
   expect(outcomes.slice(offset).map(r=>r.kind)).toEqual(["COMMITTED","COMMITTED"]);
   const l=legitimate.at(-1);
   expect((await lab.observer.query("select state,backend_xid::text from pg_stat_activity where pid=$1",[l.backend])).rows[0]).toMatchObject({state:"idle",backend_xid:null});
   expect((await lab.observer.query("update durable_lease.authority set state='TERMINAL',terminal='COMMIT_CONFIRMED' where lease=$1 and state='CONSUMED'",[l.id])).rowCount).toBe(1);
   record("D1_CONFIRMED",{lease:l.id,motorcycle,outcomes:outcomes.slice(offset).map(r=>({kind:r.kind,outcome:r.outcome,disposition:r.disposition}))});
  }
  authenticated="owner";
  delete (lab.db as any).healthPrototypeBoundary;
  expect(legitimate[0].id).not.toBe(legitimate[1].id);expect(legitimate[0].checkout).not.toBe(legitimate[1].checkout);
  const published=await evidence.graph("two motorcycles committed");
  expect(protectedGraph(published)).toEqual(protectedGraph(baseline));
  expect(published.health_snapshots).toHaveLength(2);expect(published.health_category_results).toHaveLength(20);
  for(const l of legitimate){
   const rows=published.health_snapshots.filter((r:any)=>r.motorcycle_id===l.motorcycle);
   expect(rows).toHaveLength(1);const s=rows[0];
   expect(s).toMatchObject({id:l.snapshot,ownership_epoch:l.epoch,input_fingerprint:l.fingerprint,calculation_version:"9.0.0"});
   expect(published.health_category_results.filter((r:any)=>r.snapshot_id===s.id).map((r:any)=>r.category_id).sort()).toEqual(categories);
   const v=await view(l,"complete independent motorcycle publication");
   expect(v.entries).toHaveLength(1);expect(v.sequence).toEqual({last_value:"1",is_called:true});
   expect(issuer.inspect(l)).toMatchObject({phase:"DELIVERED",deliveries:1,commandComplete:true,readyIdle:true});
   await duplicate(l);
   const c=await checkout();
   await deny(c,"historical valid capability after success",()=>replays.get(l)!(c),false);
   const receipt=Buffer.from(JSON.stringify(v.entries[0]));
   await deny(c,"receipt cannot replace capability",()=>c.query("select durable_lease.publish($1,$2)",[l.id,receipt]),false);
   await deny(c,"ordinary role cannot read admission digest",()=>c.query("select admission_digest from durable_lease.authority"),false);
   release(c);
  }
  pass("two independent actual V9 publications",{leases:legitimate,snapshots:2,categories:20,protectedGraphUnchanged:true,adapterTransactions:4});

  current="native consumption COMMIT ACK lost, attack BEFORE UNKNOWN";await resetPopulation();
  let c=await checkout();const lost=await prepare(c,"lost-ack"),before=await evidence.graph("lost ACK baseline");
  relay=new CommitRelay(config.host+"/.s.PGSQL.5432",config.host+"/r6-relay.sock");await relay.start();
  const uncertain=new pg.Client({...config,user:config.adminUser,password:config.adminPassword,ssl:false,
   stream:relay.stream(),application_name:"admission-lost-ack"} as any);
  external.add(uncertain);await uncertain.connect();wire(uncertain);
  const uncertainPid=lab.backendPid(uncertain);relay.arm(uncertainPid);
  let code:string|undefined;try{await issuer.consume(lost,uncertain);}catch(e:any){code=e.code;}
  expect(code).toBe("CONSUMPTION_UNKNOWN");
  expect(relay.timeline.some(e=>e.event==="SERVER_COMMIT_COMPLETE"&&e.forwarded===false)).toBe(true);
  expect(relay.timeline.some(e=>e.event==="PHYSICAL_CUT")).toBe(true);
  const consumed=await view(lost,"server committed, still CONSUMED, before attack/classification");
  expect(consumed.authority.state).toBe("CONSUMED");expect(consumed.sequence.is_called).toBe(false);
  expect(issuer.inspect(lost)).toEqual({phase:"UNKNOWN",commandComplete:false,readyIdle:false,deliveries:0});
  await deny(c,"UUID without withheld capability BEFORE UNKNOWN",()=>noCapability(c,lost));
  await deny(c,"wrong capability BEFORE UNKNOWN",()=>c.query("select durable_lease.publish($1,$2)",[lost.id,randomBytes(32)]));
  const still=await view(lost,"attack rejected while ledger still CONSUMED");
  expect(still).toEqual({...consumed,label:still.label});
  expect(await evidence.graph("lost ACK pre-UNKNOWN attacks unchanged")).toEqual(before);
  record("PRE_UNKNOWN_REJECTION_PROVED",{lease:lost.id,state:still.authority.state,deliveries:issuer.inspect(lost).deliveries,sqlstate:"42501"});
  await classifyUnknown(lost);await duplicate(lost);await replacementDenied(c,lost);
  await deny(c,"old UNKNOWN UUID",()=>noCapability(c,lost));
  await appTerminal(c,lost,"ROLLBACK",false);
  expect(await evidence.graph("lost ACK final protected graph")).toEqual(before);
  await uncertain.end().catch(()=>{});external.delete(uncertain);await gone([uncertainPid],"transport-cut issuer");
  const oldPid=lab.backendPid(c);release(c,true);await gone([oldPid],"unresolved application checkout disposed");
  pass("real COMMIT ACK loss",{lease:lost.id,issuerPid:uncertainPid,caller:"UNKNOWN",preUnknownSQLSTATE:"42501",deliveries:0,automaticRetry:false,replacement:false});

  current="issuer SIGKILL after native ACK, before handoff";await resetPopulation();
  c=await checkout();const prepared=await prepareContext(c),childBefore=await evidence.graph("issuer kill baseline");
  const env=Object.fromEntries(["PATH","HOME","LANG","LOCALE_ARCHIVE","RAHAL_H4_LOCAL_CONFIG"].flatMap(k=>process.env[k]?[[k,process.env[k]]]:[]));
  child=fork(new URL("../durable-admission/issuer-worker.mjs",import.meta.url),[prepared.old.lease],
   {env,execArgv:[],stdio:["ignore","ignore","ignore","ipc"]});
  const ready=await childMessage(child);expect(ready.event).toBe("ISSUER_READY");pids.add(ready.pid);
  const killed=await issue(prepared.tx,prepared.old,prepared.p,"issuer-killed",undefined,Buffer.from(ready.digest,"base64"));
  record("CHILD_READY",{worker:ready.worker,pid:ready.pid,rawCapabilityCrossedIPC:false});
  const ackPromise=childMessage(child);child.send("CONSUME");const childAck=await ackPromise;
  expect(childAck.event).toBe("ISSUER_COMMIT_ACK_BEFORE_HANDOFF");
  expect(childAck).toMatchObject({command:"COMMIT",status:"I",commandComplete:true,readyIdle:true,deliveries:0});
  record("CHILD_NATIVE_COMMIT_ACK",childAck);
  const workerPid=child.pid,death=new Promise(resolve=>child.once("exit",(exit:any,signal:any)=>resolve({exit,signal})));
  child.kill("SIGKILL");expect(await death).toMatchObject({signal:"SIGKILL"});
  await gone([ready.pid],"issuer SIGKILL database session");expect(fs.existsSync(`/proc/${workerPid}`)).toBe(false);
  record("INDEPENDENT_ISSUER_PROCESS_DEATH",{workerPid,present:false,backend:ready.pid});
  expect((await view(killed,"issuer dead, consumption survives")).authority.state).toBe("CONSUMED");
  await deny(c,"issuer dead UUID before classification",()=>noCapability(c,killed));
  await classifyUnknown(killed);await duplicate(killed);await replacementDenied(c,killed);
  await deny(c,"issuer dead UNKNOWN callback",()=>noCapability(c,killed));
  await appTerminal(c,killed,"ROLLBACK",false);
  expect(await evidence.graph("issuer kill protected graph")).toEqual(childBefore);
  const childAppPid=lab.backendPid(c);release(c,true);await gone([childAppPid],"issuer-death app checkout disposal");child=undefined;
  pass("real issuer SIGKILL",{lease:killed.id,workerPid,backend:ready.pid,deliveries:0,replacement:false,state:"UNKNOWN"});

  current="active publication backend termination";await resetPopulation();
  c=await checkout();const dead=await prepare(c,"backend-killed"),deadBefore=await evidence.graph("backend kill baseline");
  await issuer.consume(dead,lab.maintenance);await issuer.enter(dead);
  const uncommitted=(await c.query("select id from health_snapshots")).rows;
  expect(uncommitted).toHaveLength(1);record("UNCOMMITTED_PUBLICATION",{lease:dead.id,pid:dead.backend,xid:dead.xid,snapshot:uncommitted[0].id});
  await terminatePublicationBackend(c,dead.backend);
  await gone([dead.backend],"terminated active publication backend");
  expect(await evidence.graph("backend death rolls back all output")).toEqual(deadBefore);
  const replacement=await checkout();expect(lab.backendPid(replacement)).not.toBe(dead.backend);
  await deny(replacement,"old actual capability on replacement backend BEFORE UNKNOWN",()=>replays.get(dead)!(replacement),false);
  await classifyUnknown(dead);await duplicate(dead);await replacementDenied(replacement,dead);
  await deny(replacement,"old actual capability on replacement backend UNKNOWN",()=>replays.get(dead)!(replacement),false);
  const deadState=await view(dead,"backend dead, durable spent sequence");
  expect(deadState.sequence).toEqual({last_value:"1",is_called:true});expect(deadState.entries).toEqual([]);
  expect(await evidence.graph("backend kill final graph")).toEqual(deadBefore);
  pass("active backend termination",{lease:dead.id,pid:dead.backend,replacementPid:lab.backendPid(replacement),
   oldSnapshot:uncommitted[0].id,oldCapabilityRejected:true,reissued:false,state:"UNKNOWN"});
  release(replacement);

  for(const mode of ["before_setup","after_setup","outer"]){
   current="capability replay after "+mode;await resetPopulation();
   c=await checkout();const l=await prepare(c,randomUUID(),mode==="before_setup");
   const rollbackBefore=await evidence.graph("capability rollback baseline "+mode);
   if(mode==="after_setup")await c.query("SAVEPOINT after_setup");
   await issuer.consume(l,lab.maintenance);await issuer.enter(l);
   if(mode==="outer")await appTerminal(c,l,"ROLLBACK");
   else{
    await c.query("ROLLBACK TO SAVEPOINT "+mode);
    await deny(c,"same actual capability after "+mode,()=>replays.get(l)!(c));
    await appTerminal(c,l,"ROLLBACK");
   }
   expect(await evidence.graph("capability rollback complete "+mode)).toEqual(rollbackBefore);
   await deny(c,"old capability after terminal "+mode,()=>replays.get(l)!(c),false);
   const v=await view(l,"spent after "+mode);
   expect(BigInt(v.sequence.last_value)).toBeGreaterThanOrEqual(1n);
   expect(v.entries).toEqual([]);await duplicate(l);
   if(mode==="outer"){
    expect((await c.query("DISCARD ALL")).command).toBe("DISCARD");
    await deny(c,"DISCARD ALL cannot restore valid old capability",()=>replays.get(l)!(c),false);
    const pid=lab.backendPid(c);release(c,true);await gone([pid],"DISCARD ALL checkout destroyed");
   }else release(c);
   pass("acknowledged capability survives rollback "+mode,{lease:l.id,sequence:v.sequence,zeroOutput:true});
  }
  current="missing permanent guard with correctly acknowledged capability";await resetPopulation();
  c=await checkout();const missing=await prepare(c),missingBefore=await evidence.graph("missing guard baseline");
  await lab.observer.query(`drop sequence durable_lease.${missing.guard}`);
  await issuer.consume(missing,lab.maintenance);
  await deny(c,"missing guard with correct capability",()=>issuer.enter(missing) as Promise<any>);
  await appTerminal(c,missing,"ROLLBACK");
  expect(await evidence.graph("missing guard unchanged")).toEqual(missingBefore);release(c);
  pass("guard loss fails closed",{lease:missing.id,sqlstate:"42501"});
  current="final";
  record("FINAL",{cases,nativeTestFiles:1,nativeTests:1,capabilityBytesLogged:false,automaticUNKNOWNRecovery:"NOT IMPLEMENTED",
   postgresCrashRestart:"NOT TESTED",productionAuthorized:false,H4:"OPEN",HealthV9:"OPEN",Build0:"BLOCKED"});
 }catch(e){
  primary=redactedFailure("Primary campaign failure during "+current,e);
  record("CAMPAIGN_FAILURE",{error:errorInfo(primary),completedCases:cases});
 }finally{
  try{
   current="cleanup";
   if(child&&child.exitCode===null&&child.signalCode===null){
    await cleanupOperation("Issuer process shutdown",()=>{
     const stopped=new Promise<void>(resolve=>child.once("exit",()=>resolve()));
     child.kill("SIGKILL");return stopped;
    });
   }
   if(child?.pid&&fs.existsSync(`/proc/${child.pid}`))
    cleanupFailure("Issuer process still present",redactedFailure("Issuer OS absence unconfirmed"));
   for(const c of external)await cleanupClose(ownClose(c,"external issuer"));
   lab.setHook(undefined);
   for(const c of [...held]){
    await rollback(c,"Checked-out client rollback");
    const s=ownClose(c,"checked-out pool client",true);
    held.delete(c);await cleanupClose(s);
   }
   // Retry only explicitly owned quarantines. No late event performs release.
   for(const s of closures.values())if(s.closeRequested&&!s.listenersCleaned)await cleanupClose(s);
   await cleanupOperation("Issuer disposal",()=>issuer.dispose());
   await cleanupOperation("Authority uninstall",()=>uninstall?.());
   delete (lab.db as any).healthPrototypeBoundary;
   if(started){
    await rollback(lab.writer,"Writer rollback");
    await rollback(lab.maintenance,"Maintenance rollback");
    await cleanupOperation("Pool shutdown",()=>lab.pool.end());
    await cleanupClose(ownClose(lab.writer,"writer"));
    if(relay)await cleanupOperation("Relay shutdown",()=>relay!.close());
    const verifier=!unusable.has(lab.observer)?lab.observer:
     !unusable.has(lab.maintenance)?lab.maintenance:undefined;
    if(verifier){
     // The verifier stays open until PostgreSQL AND /proc checks complete.
     const other=verifier===lab.observer?lab.maintenance:lab.observer;
     await cleanupClose(ownClose(other,"non-verifying administrator"));
     try{await gone([...pids].filter(pid=>pid!==lab.backendPid(verifier)),
      "all owned sessions and processes",verifier);}
     catch(error){cleanupFailure("Independent final absence checks",error);}
     await cleanupClose(ownClose(verifier,"final independent verifier"));
    }else cleanupFailure("No independent verifier available",
     redactedFailure("Cannot establish PostgreSQL absence; OS-only proof is insufficient"));
   }
   const pending=[...operations].filter(op=>op.state==="PENDING");
   const quarantined=[...closures.values()].filter(s=>s.unresolved||!s.listenersCleaned);
   record("TEARDOWN_OUTCOME",{operations:[...operations].map(op=>({
    label:op.label,state:op.state,timedOut:op.timedOut,deadlineActive:op.deadlineActive,
   })),resources:[...closures.values()].map(closeState),
   complete:pending.length===0&&quarantined.length===0&&cleanupFailures.length===0});
   if(pending.length||quarantined.length)
    cleanupFailure("Owned teardown remains unresolved",redactedFailure("Unsettled operation or quarantined connection"));
  }catch(error){cleanupFailure("Unexpected cleanup supervisor failure",error);}
  finally{
   // Never allow one finalizer to bypass the next, even on a cleanup failure.
   try{
    try{key?.fill(0);}catch(error){cleanupFailure("Key zeroization",error);}
   }finally{
    try{vi.useRealTimers();}
    catch(error){cleanupFailure("Timer restoration",error);}
    finally{console.log=log;}
   }
  }
 }
 if(primary||cleanupFailures.length)
  throw combinedFailure("Durable admission campaign failed",
   [...(primary?[primary]:[]),...cleanupFailures]);
});
