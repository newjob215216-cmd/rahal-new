// New local-only durable-authority campaign. All old campaigns remain frozen.
import {it,expect,vi} from "vitest";
import fs from "node:fs";
import {fork} from "node:child_process";
import {randomUUID} from "node:crypto";
import pg from "pg";
import {drizzle} from "drizzle-orm/node-postgres";
import {sql} from "drizzle-orm";
import * as lab from "../h4-local.fixture";
import * as evidence from "./native-evidence";
import {createLocalAuthority} from "./authority";
import {CommitRelay} from "../r6/relay";
const outcomes:any[]=[];
vi.mock("@workspace/db",async()=>{
 const f=await import("../h4-local.fixture");
 return {db:f.db,pool:f.pool,runHealthTransaction:async(w:any)=>{
  const r=await f.runHealthTransaction(w);outcomes.push(r);return r;
 }};
});
vi.mock("../../../lib/authenticatedUser",()=>({authenticatedUserId:()=>"owner"}));
const route=await import("../../../routes/healthIntelligence");
const config=JSON.parse(fs.readFileSync(process.env.RAHAL_H4_LOCAL_CONFIG!,"utf8"));
const T=new Date("2026-10-27T10:01:00.123Z"),pids=new Set<number>();
const leases:any[]=[],cases:any[]=[],held=new Set<any>(),external=new Set<any>();
const checkouts=new Map<number,string>(),usedCheckouts=new Set<string>();
let order=0,current="initialization",template:any,authority:any;
const record=(event:string,data:any={})=>{
 const row={order:++order,ns:process.hrtime.bigint().toString(),case:current,event,...data};
 console.log("DURABLE",JSON.stringify(row));return row;
};
const safeError=(e:any)=>({name:e?.name??null,code:e?.cause?.code??e?.code??null});
const pass=(id:string,actual:any)=>{cases.push({id,status:"PASS",actual});record("CASE",cases.at(-1));};
function wire(c:any){
 const pid=lab.backendPid(c);pids.add(pid);
 c.connection.on("commandComplete",(m:any)=>{
  if(["BEGIN","COMMIT","ROLLBACK"].includes(m.text))record("COMMAND_COMPLETE",{pid,command:m.text});
 });
 c.connection.on("readyForQuery",(m:any)=>record("READY",{pid,status:m.status}));
 c.on("error",(e:any)=>record("CLIENT_ERROR",{pid,...safeError(e)}));
}
async function view(l:any,label:string){
 const r=(await lab.observer.query(`select lease,slot,checkout,predecessor,state,terminal,
  backend,backend_start,xid,session_role,target,database_name,motorcycle,owner_id,epoch,
  fingerprint,evaluation_at,guard_name,guard_oid::text,consume_xid
  from durable_lease.authority where lease=$1`,[l.id])).rows[0];
 const oid=(await lab.observer.query("select to_regclass($1)::oid::text oid",["durable_lease."+l.guard])).rows[0].oid;
 const sequence=oid?(await lab.observer.query(`select last_value::text,is_called from durable_lease.${l.guard}`)).rows[0]:null;
 const entries=(await lab.observer.query("select * from durable_lease.entries where lease=$1",[l.id])).rows;
 const v={label,authority:r,sequence,entries};
 record("STATE",v);return v;
}
async function issue(tx:any,old:any,p:any,slot:string,predecessor?:any){
 if(predecessor){
  const row=(await lab.observer.query("select state from durable_lease.authority where lease=$1",[predecessor.id])).rows[0];
  if(row?.state!=="TERMINAL")throw Object.assign(Error("Prior lease unresolved"),{code:"PRIOR_UNRESOLVED"});
 }
 const active=(await lab.observer.query(`select lease from durable_lease.authority
  where slot=$1 and state<>'TERMINAL'`,[slot])).rows;
 if(active.length)throw Object.assign(Error("Prior slot unresolved"),{code:"PRIOR_UNRESOLVED"});
 const native=(await tx.execute(sql`select started_at::text value from motorcycle_ownerships where id=${p.epoch}`)).rows[0].value;
 const payload=JSON.stringify(authority.envelope({...p,epochStartedAtNative:native}));
 const signed=authority.issue(old,payload,"PUBLISH",p);
 const observed=(await lab.observer.query("select backend_start::text from pg_stat_activity where pid=$1",[Number(old.identity.backend)])).rows[0];
 const checkout=checkouts.get(Number(old.identity.backend));
 if(!checkout||usedCheckouts.has(checkout))
  throw Object.assign(Error("Not a new exclusive checkout"),{code:"CHECKOUT_REUSED"});
 const l={id:old.lease,slot,checkout,guard:"g_"+old.lease.replaceAll("-",""),
  backend:Number(old.identity.backend),xid:old.identity.xid,snapshot:p.snapshotId};
 await lab.observer.query("BEGIN");
 try{
  await lab.observer.query("SET LOCAL ROLE durable_lease_owner");
  await lab.observer.query(`create sequence durable_lease.${l.guard} start 1 cache 1 no cycle`);
  await lab.observer.query(`grant usage on sequence durable_lease.${l.guard} to health_boundary_owner`);
  await lab.observer.query("RESET ROLE");
  const oid=(await lab.observer.query("select $1::regclass::oid::text oid",["durable_lease."+l.guard])).rows[0].oid;
  await lab.observer.query(`insert into durable_lease.authority
   (lease,slot,checkout,predecessor,state,backend,backend_start,xid,session_role,target,
    database_name,motorcycle,owner_id,epoch,fingerprint,evaluation_at,payload,token,tag,guard_name,guard_oid)
   values($1,$2,$3,$4,'READY',$5,$6,$7,'qual_app',$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
   [l.id,slot,l.checkout,predecessor?.id??null,l.backend,observed.backend_start,l.xid,
    old.identity.target,old.identity.database,p.motorcycleId,p.ownerId,p.epoch,p.fingerprint,
    p.asOf.toISOString(),payload,signed.token,signed.tag,l.guard,oid]);
  const r=await lab.observer.query("COMMIT");
  expect(r.command).toBe("COMMIT");expect((lab.observer as any).getTransactionStatus()).toBe("I");
 }catch(e){await lab.observer.query("ROLLBACK");throw Object.assign(Error("Local issuance failed"),safeError(e));}
 usedCheckouts.add(checkout);
 leases.push(l);record("ISSUE_COMMIT",{lease:l.id,pid:l.backend,xid:l.xid,slot:l.slot,checkout:l.checkout});
 await view(l,"committed issuance");return l;
}
const consumeSQL=`update durable_lease.authority set state='CONSUMED',
 consume_xid=pg_current_xact_id()::text where lease=$1 and state='READY'
 returning lease,consume_xid`;
async function consume(l:any,c:any=lab.maintenance){
 await c.query("BEGIN");
 const r=await c.query(consumeSQL,[l.id]);
 const ack=await c.query("COMMIT");expect(ack.command).toBe("COMMIT");
 expect(c.getTransactionStatus()).toBe("I");
 record("CONSUMPTION_COMMIT",{lease:l.id,pid:lab.backendPid(c),rows:r.rowCount,...r.rows[0],command:ack.command});
 return r.rowCount;
}
async function terminal(c:any,l:any,command:"COMMIT"|"ROLLBACK"){
 const ack=await c.query(command);expect(ack.command).toBe(command);expect(c.getTransactionStatus()).toBe("I");
 const state=(await lab.observer.query("select state,backend_xid::text,xact_start from pg_stat_activity where pid=$1",[l.backend])).rows[0];
 expect(state).toMatchObject({state:"idle",backend_xid:null,xact_start:null});
 const r=await lab.observer.query(`update durable_lease.authority set state='TERMINAL',terminal=$2
  where lease=$1 and state in ('READY','CONSUMED') returning lease`,
  [l.id,command==="COMMIT"?"COMMIT_CONFIRMED":"ROLLBACK_CONFIRMED"]);
 expect(r.rowCount).toBe(1);record("TERMINAL_CONFIRMED",{lease:l.id,pid:l.backend,command,state});
}
async function checkout(){
 const c=await lab.pool.connect();held.add(c);return c;
}
function release(c:any,destroy=false){held.delete(c);c.release(destroy);}
async function prepare(c:any,slot:string= randomUUID(),pre=false,predecessor?:any){
 await c.query("BEGIN");if(pre)await c.query("SAVEPOINT before_setup");
 const tx=drizzle(c),old=await authority.prepare(tx,"bike");await authority.activate(tx,old);
 const l=await issue(tx,old,{...template,snapshotId:randomUUID()},slot,predecessor);
 return l;
}
const apply=(c:any,l:any)=>c.query("select durable_lease.publish($1) result",[l.id]);
async function resetPopulation(){
 // TRUNCATE in the accepted fixture does not run row DELETE triggers. Clear
 // only its synthetic source guard before reseeding; NEVER clear lease state.
 await lab.observer.query("truncate health_private.motorcycle_guard");await lab.reset();
}
const protectedGraph=(g:any)=>Object.fromEntries(Object.entries(g)
 .filter(([k])=>!["health_snapshots","health_category_results"].includes(k)));
async function denied(c:any,name:string,text:string,params:any[]=[],code="42501",inTx=true){
 if(inTx)await c.query("SAVEPOINT denial");
 let actual="00000",message:string|null=null;
 try{await c.query(text,params);}catch(e:any){actual=e.code??"NO_CODE";message=e.message;}
 // The outcome is captured before recovery; rollback cannot hide unexpected success.
 record("ATTACK",{name,statement:text,expected:code,actual,message,pid:lab.backendPid(c)});
 if(inTx){await c.query("ROLLBACK TO SAVEPOINT denial");await c.query("RELEASE SAVEPOINT denial");}
 expect(actual,name).toBe(code);pass(name,{expected:code,actual});
}
async function gone(ids:number[],label:string){
 let sessions:any[]=[];
 for(let n=0;n<300;n++){
  await lab.observer.query("select pg_stat_clear_snapshot()");
  sessions=(await lab.observer.query("select pid,state,backend_xid::text from pg_stat_activity where pid=any($1::int[])",[ids])).rows;
  if(!sessions.length&&ids.every(pid=>!fs.existsSync(`/proc/${pid}`)))break;
  await new Promise(r=>setTimeout(r,10));
 }
 const processes=ids.map(pid=>({pid,present:fs.existsSync(`/proc/${pid}`)}));
 record("INDEPENDENT_TERMINATION",{label,sessions,processes});
 expect(sessions).toEqual([]);expect(processes.every(p=>!p.present)).toBe(true);
}

it("durable one-shot authority: real Health callback and adversarial lifecycle",async()=>{
 const log=console.log;
 console.log=(...a:any[])=>{if(!["CORRECTION_BOOTSTRAP","CORRECTION_LEASE"].includes(a[0]))log(...a);};
 let key:Buffer|undefined,uninstall:(()=>void)|undefined,started=false,relay:CommitRelay|undefined,child:any;
 try{
  lab.pool.on("connect",wire);await lab.start();started=true;wire(lab.writer);wire(lab.maintenance);wire(lab.observer);
  key=(await lab.observer.query("select key from health_private.authority_key")).rows[0].key;
  authority=createLocalAuthority(key!);uninstall=authority.install(lab.pool);
  const nativeConnect=lab.pool.connect.bind(lab.pool);
  lab.pool.connect=((callback?:any)=>{
   const pending=nativeConnect().then(c=>{
    checkouts.set(lab.backendPid(c),randomUUID());return c;
   });
   if(callback){void pending.then(c=>callback(null,c,c.release.bind(c)),e=>callback(e));return;}
   return pending;
  }) as any;
  vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(T);
  await resetPopulation();
  current="real application integration";
  const contexts=new WeakMap<object,any>();let integration:any;
  (lab.db as any).healthPrototypeBoundary={
   acquire:async(tx:any)=>{
    const old=await authority.prepare(tx,"bike");await authority.activate(tx,old);contexts.set(tx,old);
   },
   publish:async(tx:any,p:any)=>{
    template=p;
    integration=await issue(tx,contexts.get(tx),p,"integration");
    expect(await consume(integration)).toBe(1);
    await tx.execute(sql`select durable_lease.publish(${integration.id}::uuid)`);
   },
   purge:async()=>{throw Error("Purge not in this prototype");},
  };
  const result=await route.calculateAndPersist(lab.db,"bike","owner",{query:{}} as any);
  expect(result).toBeTruthy();expect(outcomes.map(r=>r.kind)).toEqual(["COMMITTED","COMMITTED"]);
  const graph=await evidence.graph("actual Health wrapper integration");
  expect(graph.health_snapshots).toHaveLength(1);expect(graph.health_category_results).toHaveLength(10);
  expect(graph.health_snapshots[0].calculation_version).toBe("9.0.0");
  const iState=await view(integration,"actual adapter committed");
  expect(iState.entries).toHaveLength(1);expect(iState.sequence.last_value).toBe("1");
  expect((await lab.observer.query("select state from pg_stat_activity where pid=$1",[integration.backend])).rows[0].state).toBe("idle");
  await lab.observer.query("update durable_lease.authority set state='TERMINAL',terminal='COMMIT_CONFIRMED' where lease=$1",[integration.id]);
  pass("actual calculateAndPersist / unchanged D1 and publisher",{snapshot:graph.health_snapshots[0].id,categories:10,outcomes:outcomes.map(r=>r.kind)});
  delete (lab.db as any).healthPrototypeBoundary;

  for(const mode of ["before_setup","after_setup","outer"]){
   current="rollback attack "+mode;
   // Reset only disposable output/source fixture, never any authority ledger.
   await resetPopulation();
   const c=await checkout(),slot=randomUUID(),l=await prepare(c,slot,mode==="before_setup");
   const before=await evidence.graph("protected baseline "+mode);
   if(mode==="after_setup")await c.query("SAVEPOINT after_setup");
   expect(await consume(l)).toBe(1);await apply(c,l);
   expect((await view(l,"before rollback")).sequence.last_value).toBe("1");
   if(mode==="outer")await terminal(c,l,"ROLLBACK");
   else{
    await c.query("ROLLBACK TO SAVEPOINT "+mode);
    await denied(c,"old callback after "+mode,"select durable_lease.publish($1)",[l.id]);
    await denied(c,"restore authority after "+mode,"update durable_lease.authority set state='READY' where lease=$1",[l.id]);
    await terminal(c,l,"ROLLBACK");
   }
   const state=await view(l,"after rollback and denied replay");
   expect(state.authority.state).toBe("TERMINAL");
   expect(BigInt(state.sequence.last_value)).toBeGreaterThanOrEqual(1n);expect(state.entries).toEqual([]);
   expect((await lab.observer.query("select count(*)::int n from health_snapshots")).rows[0].n).toBe(0);
   expect(await evidence.graph("after rollback "+mode)).toEqual(before);
   await denied(c,"old callback after confirmed "+mode,"select durable_lease.publish($1)",[l.id],"42501",false);
   await denied(c,"restore old ledger after "+mode,"update durable_lease.authority set state='READY' where lease=$1",[l.id],"42501",false);
   pass("rollback "+mode,{oldLease:l.id,committedSnapshots:0,entries:0,sequence:state.sequence});
   release(c);
   const fresh=await checkout(),next=await prepare(fresh,slot,false,l);
   expect(next.id).not.toBe(l.id);expect(next.checkout).not.toBe(l.checkout);
   expect(await consume(next)).toBe(1);await apply(fresh,next);
   await denied(fresh,"duplicate fresh callback "+mode,"select durable_lease.publish($1)",[next.id]);
   await terminal(fresh,next,"COMMIT");
   const recovered=await evidence.graph("fresh recovery "+mode);
   expect(recovered.health_snapshots).toHaveLength(1);expect(recovered.health_category_results).toHaveLength(10);
   expect(protectedGraph(recovered)).toEqual(protectedGraph(before));
   expect(recovered.health_snapshots[0].id).not.toBe(l.snapshot);
   expect((await view(next,"fresh valid distinct lease")).entries).toHaveLength(1);
   pass("fresh recovery "+mode,{oldLease:l.id,freshLease:next.id,snapshot:recovered.health_snapshots[0].id,categories:10});
   release(fresh);
  }

  current="ordinary role manipulation";await resetPopulation();
  let c=await checkout();const l=await prepare(c);expect(await consume(l)).toBe(1);await apply(c,l);
  for(const text of [
   "DISCARD TEMP","RESET ALL",
  ]){
   expect((await c.query(text)).command).toBeTruthy();
   await denied(c,text+" does not reset admission","select durable_lease.publish($1)",[l.id]);
  }
  for(const text of [
   "insert into durable_lease.authority select * from durable_lease.authority",
   "update durable_lease.authority set state='READY'",
   "delete from durable_lease.authority",
   "select token,tag from durable_lease.authority",
   "drop table durable_lease.authority",
   "alter table durable_lease.authority add column injected text",
   `drop sequence durable_lease.${l.guard}`,
   `alter sequence durable_lease.${l.guard} restart with 1`,
   `select setval('durable_lease.${l.guard}',1,false)`,
   "create sequence durable_lease.replacement",
   "set role durable_lease_owner","set role health_boundary_owner","set role lab_admin",
   "set session authorization lab_admin",
  ])await denied(c,text,text);
  await terminal(c,l,"ROLLBACK");release(c);
  c=await checkout();
  expect((await c.query("DISCARD ALL")).command).toBe("DISCARD");
  await denied(c,"DISCARD ALL old authority","select durable_lease.publish($1)",[l.id],"42501",false);
  const reusedPid=lab.backendPid(c);
  expect((await view(l,"guard survives DISCARD ALL")).sequence).not.toBeNull();
  pass("confirmed pool checkout reuse",{oldPid:l.backend,reusedPid,distinctCheckoutRequired:true});
  // DISCARD ALL removed accepted TEMP bootstrap. This backend is deliberately
  // destroyed, not repaired using old acknowledged bootstrap authority.
  release(c,true);await gone([reusedPid],"destroy backend after DISCARD ALL");

  current="missing permanent guard fails closed";
  c=await checkout();const missing=await prepare(c);expect(await consume(missing)).toBe(1);
  await lab.observer.query(`drop sequence durable_lease.${missing.guard}`);
  await denied(c,"missing permanent guard","select durable_lease.publish($1)",[missing.id]);
  await terminal(c,missing,"ROLLBACK");release(c);

  current="native duplicate consumption race";await resetPopulation();
  c=await checkout();const raced=await prepare(c);
  await lab.maintenance.query("BEGIN");
  const winner=await lab.maintenance.query(consumeSQL,[raced.id]);expect(winner.rowCount).toBe(1);
  const other=new pg.Client({...config,user:config.adminUser,password:config.adminPassword,ssl:false,application_name:"durable-race"});
  external.add(other);await other.connect();wire(other);await other.query("BEGIN");
  const identity=(await other.query("select pg_current_xact_id()::text xid")).rows[0];
  const otherPid=lab.backendPid(other),losing=other.query(consumeSQL,[raced.id]);
  await lab.waitForBlock(otherPid,lab.backendPid(lab.maintenance),"durable ledger duplicate UPDATE");
  const native=(await lab.observer.query(`select pid,state,backend_xid::text,
   pg_blocking_pids(pid) blockers,wait_event_type,wait_event from pg_stat_activity
   where pid=any($1::int[]) order by pid`,[[otherPid,lab.backendPid(lab.maintenance)]])).rows;
  const locks=(await lab.observer.query(`select pid,locktype,mode,granted,relation::regclass::text,
   transactionid::text,virtualxid from pg_locks where pid=any($1::int[]) order by pid,locktype,mode`,
   [[otherPid,lab.backendPid(lab.maintenance)]])).rows;
  record("NATIVE_RACE",{lease:raced.id,loser:otherPid,loserXid:identity.xid,native,locks});
  expect((await lab.maintenance.query("COMMIT")).command).toBe("COMMIT");
  expect((await losing).rowCount).toBe(0);
  expect((await other.query("COMMIT")).command).toBe("COMMIT");
  await other.end();external.delete(other);await gone([otherPid],"race loser disposal");
  await apply(c,raced);
  await denied(c,"raced lease duplicate callback","select durable_lease.publish($1)",[raced.id]);
  await terminal(c,raced,"COMMIT");
  expect((await view(raced,"race durable result")).entries).toHaveLength(1);
  pass("native race exactly one consumer",{winnerRows:1,loserRows:0,callbackEntries:1});release(c);

  current="two independent valid leases";await resetPopulation();
  const a=await checkout(),b=await checkout(),la=await prepare(a),lb=await prepare(b);
  const independent=new pg.Client({...config,user:config.adminUser,password:config.adminPassword,ssl:false,application_name:"durable-distinct"});
  external.add(independent);await independent.connect();wire(independent);
  const consumed=await Promise.all([consume(la,lab.maintenance),consume(lb,independent)]);
  expect(consumed).toEqual([1,1]);
  // Same input may legitimately deduplicate to one V9 snapshot. It must NOT
  // collapse two separately admitted operations into a global authority.
  await apply(a,la);await terminal(a,la,"COMMIT");
  await apply(b,lb);await terminal(b,lb,"COMMIT");
  expect((await view(la,"independent A")).entries).toHaveLength(1);
  expect((await view(lb,"independent B")).entries).toHaveLength(1);
  await denied(a,"ordinary role cannot consume ledger",consumeSQL,[la.id],"42501",false);
  await denied(a,"old successful receipt not authorization","select durable_lease.publish($1)",[la.id],"42501",false);
  await a.query("BEGIN");
  const old=await authority.prepare(drizzle(a),"bike");await authority.activate(drizzle(a),old);
  let reused:string|undefined;
  try{await issue(drizzle(a),old,{...template,snapshotId:randomUUID()},la.slot,la);}catch(e:any){reused=e.code;}
  expect(reused).toBe("CHECKOUT_REUSED");await a.query("ROLLBACK");
  pass("same checkout cannot issue distinct authorization",{actual:reused});
  pass("two independent leases not global one-shot",{leases:[la.id,lb.id],callbackEntries:[1,1]});
  await independent.end();external.delete(independent);
  release(a);release(b);

  current="real authority consumption COMMIT acknowledgement loss";await resetPopulation();
  c=await checkout();const unknown=await prepare(c,"unknown-transport");
  relay=new CommitRelay(config.host+"/.s.PGSQL.5432",config.host+"/r6-relay.sock");await relay.start();
  const uncertain=new pg.Client({...config,user:config.adminUser,password:config.adminPassword,ssl:false,
   stream:relay.stream(),application_name:"durable-uncertain-issuer"} as any);
  external.add(uncertain);await uncertain.connect();wire(uncertain);
  const uncertainPid=lab.backendPid(uncertain);relay.arm(uncertainPid);
  let uncertainError:any;
  try{await consume(unknown,uncertain);}catch(e){uncertainError=safeError(e);}
  expect(uncertainError).toBeTruthy();
  expect(relay.timeline.some(e=>e.event==="SERVER_COMMIT_COMPLETE"&&e.forwarded===false)).toBe(true);
  expect(relay.timeline.some(e=>e.event==="PHYSICAL_CUT")).toBe(true);
  // Independent truth is retained separately from the caller's UNKNOWN result.
  expect((await view(unknown,"independent committed consumption after lost ACK")).authority.state).toBe("CONSUMED");
  await lab.observer.query("update durable_lease.authority set state='UNKNOWN' where lease=$1",[unknown.id]);
  await uncertain.end().catch(()=>{});external.delete(uncertain);await gone([uncertainPid],"real transport-cut issuer");
  await denied(c,"UNKNOWN old authority rejected","select durable_lease.publish($1)",[unknown.id]);
  let replacement:string|undefined;
  try{await issue(drizzle(c),{},template,"unknown-transport",unknown);}catch(e:any){replacement=e.code;}
  expect(replacement).toBe("PRIOR_UNRESOLVED");
  await c.query("ROLLBACK");
  const u=await view(unknown,"UNKNOWN remains unresolved, never success");
  expect(u.authority.state).toBe("UNKNOWN");expect(u.sequence.is_called).toBe(false);expect(u.entries).toEqual([]);
  pass("real lost consumption ACK",{caller:"UNKNOWN",independentCommit:true,replacement,automaticRetry:false,recovery:"NOT IMPLEMENTED"});
  release(c);

  current="issuer process killed after native consumption commit";await resetPopulation();
  c=await checkout();const killed=await prepare(c,"unknown-issuer");
  const env=Object.fromEntries(["PATH","HOME","LANG","LOCALE_ARCHIVE","RAHAL_H4_LOCAL_CONFIG"].flatMap(k=>process.env[k]?[[k,process.env[k]]]:[]));
  child=fork(new URL("../durable-one-shot/issuer-worker.mjs",import.meta.url),[killed.id],
   {env,execArgv:[],stdio:["ignore","ignore","ignore","ipc"]});
  const childAck:any=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error("Issuer worker did not acknowledge within bound")),5000);
   child.once("message",(m:any)=>{clearTimeout(timer);resolve(m);});
   child.once("error",reject);child.once("exit",(code:any)=>reject(Error("Issuer exited before acknowledgment: "+code)));
  });
  expect(childAck.event).toBe("ISSUER_COMMIT_ACK");record("CHILD_NATIVE_ACK",childAck);
  const workerPid=child.pid;
  const death=new Promise(resolve=>child.once("exit",(code:any,signal:any)=>resolve({code,signal})));
  child.kill("SIGKILL");expect(await death).toMatchObject({signal:"SIGKILL"});
  await gone([childAck.pid],"killed issuer DB session");expect(fs.existsSync(`/proc/${workerPid}`)).toBe(false);
  record("INDEPENDENT_WORKER_DEATH",{workerPid,workerAbsent:true,backendPid:childAck.pid});
  await lab.observer.query("update durable_lease.authority set state='UNKNOWN' where lease=$1",[killed.id]);
  await denied(c,"issuer death old authority","select durable_lease.publish($1)",[killed.id]);
  let killedReplacement:string|undefined;
  try{await issue(drizzle(c),{},template,"unknown-issuer",killed);}catch(e:any){killedReplacement=e.code;}
  expect(killedReplacement).toBe("PRIOR_UNRESOLVED");
  await c.query("ROLLBACK");expect((await view(killed,"issuer death unresolved")).authority.state).toBe("UNKNOWN");
  pass("issuer SIGKILL",{workerPid,backend:childAck.pid,nativeCommit:true,caller:"UNKNOWN",replacement:killedReplacement});
  release(c);child=undefined;

  current="application backend terminated after consumption";await resetPopulation();
  c=await checkout();const terminated=await prepare(c,"unknown-backend");
  expect(await consume(terminated)).toBe(1);const backend=lab.backendPid(c);
  expect((await lab.observer.query("select pg_terminate_backend($1) killed",[backend])).rows[0].killed).toBe(true);
  release(c,true);await gone([backend],"terminated active application backend");
  await lab.observer.query("update durable_lease.authority set state='UNKNOWN' where lease=$1",[terminated.id]);
  const freshBackend=await checkout();
  await denied(freshBackend,"old lease on replacement backend","select durable_lease.publish($1)",[terminated.id],"42501",false);
  expect((await view(terminated,"backend death authority remains durable")).authority.state).toBe("UNKNOWN");
  pass("application backend death",{backend,replacementBackend:lab.backendPid(freshBackend),state:"UNKNOWN",reissued:false});
  release(freshBackend);
  current="final";
  const durable=(await lab.observer.query(`select lease,state,terminal,backend,xid,consume_xid
   from durable_lease.authority order by lease`)).rows;
  record("FINAL",{cases,leases:durable,productionAuthorized:false,UNKNOWNRecovery:"NOT IMPLEMENTED",
   postgresCrashRestart:"NOT TESTED",offlinePolicy:"UNCHANGED",H4:"OPEN",HealthV9:"OPEN",Build0:"BLOCKED"});
 }catch(e){
  record("CAMPAIGN_FAILURE",{error:safeError(e),completedCases:cases});
  throw e;
 }finally{
  current="cleanup";
  child?.kill("SIGKILL");
  for(const c of external){await c.end().catch(()=>{});}
  lab.setHook(undefined);
  for(const c of held){try{await c.query("ROLLBACK");}catch{}c.release(true);}
  held.clear();uninstall?.();delete (lab.db as any).healthPrototypeBoundary;
  if(started){
   await lab.maintenance.query("ROLLBACK").catch(()=>{});await lab.writer.query("ROLLBACK").catch(()=>{});
   await lab.pool.end();await lab.writer.end();await lab.maintenance.end();
   await relay?.close();
   try{await gone([...pids].filter(pid=>pid!==lab.backendPid(lab.observer)),"all owned sessions and processes");}
   finally{await lab.observer.end();}
  }
  key?.fill(0);vi.useRealTimers();console.log=log;
 }
});
