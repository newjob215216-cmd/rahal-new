import { drizzle } from "drizzle-orm/node-postgres";
import { types } from "pg";
import { createRequire } from "node:module";
import type { Pool, PoolClient, QueryConfig } from "pg";
import * as schema from "@workspace/db/schema";
import { createHealthActions } from "./healthPhaseActions";

export type Phase = "bootstrap" | "capture" | "current" | "history";
export type Scope = Readonly<{ owner: string; bike: string; instant: number; request: { query: any } }>;
export type Policy = Readonly<{
  lockMs: number; statementMs: number; acquireMs: number; deliveryMs: number; phaseMs: number;
  qualificationId: string;
  decoder: "pg-types@2.2.0/postgres-date@1.0.7:text";
}>;
export type Outcome = "NOT_STARTED" | "COMMITTED" | "ROLLED_BACK" | "UNKNOWN";
export class HealthPhaseError extends Error {
  readonly code="HEALTH_PHASE_FAILED";
  constructor(readonly phase: Phase, readonly outcome: Outcome, readonly sqlState: string|undefined,
    readonly operation: string, readonly abortedObserved: boolean, cause: unknown) {
    super("Health phase failed",{cause});
  }
}
type Receipt={text:string;values:any[];fields:any[];rows:any[];arrayMode:boolean};
type Context={active:()=>boolean;scope:Scope;phase:Phase;receipts:Receipt[];
  protected:boolean;style?:string;zone?:string;decoder:Policy["decoder"]};
const contexts=new WeakMap<object,Context>();
let installed:Policy|undefined;
export function installQualifiedHealthPolicy(p:Policy, verifier:(p:Policy)=>boolean) {
  if(installed) throw Error("Health policy already installed");
  for(const n of [p.lockMs,p.statementMs,p.acquireMs,p.deliveryMs,p.phaseMs])
    if(!Number.isSafeInteger(n)||n<=0) throw Error("Invalid Health budget");
  if(p.lockMs>=p.statementMs||!p.qualificationId||
    p.decoder!=="pg-types@2.2.0/postgres-date@1.0.7:text"||!verifier(p)) throw Error("Unqualified Health policy");
  installed=Object.freeze({...p});
}
export function healthPolicy() {
  if(!installed) throw Object.assign(Error("Health policy is not qualified"),{code:"HEALTH_POLICY_UNQUALIFIED"});
  return installed;
}
function sqlState(error:any):string|undefined {
  const seen=new Set();
  for(let e=error;e&&!seen.has(e);e=e.cause) {
    seen.add(e); if(typeof e.code==="string"&&/^[0-9A-Z]{5}$/.test(e.code)) return e.code;
  }
  return undefined;
}
// Only the private actions factory receives this DB. The public phase capability
// has domain methods, no execute/query/client/transaction or SQL-bearing argument.
export function establishProtectedCollection(db:object, scope:Scope, style:string, zone:string) {
  const c=contexts.get(db);
  if(!c?.active()||c.scope!==scope||!["capture","current"].includes(c.phase)||
    style!=="ISO, MDY"||zone!=="UTC") throw Error("Invalid protected collection");
  c.protected=true;c.style=style;c.zone=zone;
}
export function assertProtectedCollectionDb(db:object,owner:string,bike:string,instant:number) {
  const c=contexts.get(db);
  if(!c?.active()||!c.protected||c.style!=="ISO, MDY"||c.zone!=="UTC"||c.scope.owner!==owner||
    c.scope.bike!==bike||c.scope.instant!==instant) throw Error("Health protected collection escaped");
}
const normalize=(s:string)=>s.replace(/\s+/g," ").trim().toLowerCase();
export function protectedFrameReceipt(db:object,frame:any) {
  const c=contexts.get(db);
  if(!c) throw Error("Missing private collector");
  assertProtectedCollectionDb(db,c.scope.owner,c.scope.bike,c.scope.instant);
  const source=(prefix:string,table:string,fields:Record<string,number>,values:any[]=[])=>{
    const matches=c.receipts.filter(r=>normalize(r.text).startsWith(prefix)&&normalize(r.text).includes(table));
    if(matches.length!==1) throw Error("Missing/ambiguous real producer: "+prefix);
    const r=matches[0];
    if(r.arrayMode||values.some(v=>!r.values.includes(v))) throw Error("Unbound source producer");
    for(const [key,oid] of Object.entries(fields)) {
      if(!r.fields.some(f=>f.name===key&&f.dataTypeID===oid)) throw Error("Unknown producer descriptor: "+key);
       if(oid===1184&&r.rows.some(row=>!(row[key] instanceof Date)||
         !Number.isFinite(Date.prototype.getTime.call(row[key])))) throw Error("Timestamp decoder mismatch");
    }
    return r.rows;
  };
  const bikes=source("select id, configuration_id, manufacturer","from motorcycles",
    {current_mileage:1700},[c.scope.bike,c.scope.owner]);
  const ownerships=source("select id, started_at","from motorcycle_ownerships",
    {started_at:1184},[c.scope.bike,c.scope.owner]);
  source("select manufacturer, model, model_year","from motorcycle_configurations",{},[frame.bike.configuration_id]);
  const facts=source("select f.id as fact_id,","from manufacturer_facts",{value_json:3802},
    [frame.context.manufacturer,frame.context.model,frame.context.modelYear,frame.context.engineSize,
      frame.context.variant,frame.context.market,frame.context.language]);
  for(const fact of facts)if(fact.version_source_id!==fact.source_id||
    (fact.source_chunk_id!==null&&fact.chunk_source_version_id!==fact.source_version_id))
    throw Error("Source/version/chunk lineage mismatch");
  source("select fc.id as conflict_id,","from manufacturer_fact_conflicts",{});
  const history=source("select id, maintenance_rule_id,","from maintenance_records",
    {completed_at:1184},[c.scope.bike]);
  const services=source("select id, completed_mileage, completed_at, verification","from maintenance_records",
    {completed_at:1184},[c.scope.bike]);
  const events=source("select event_type","from motorcycle_history_events",{event_type:25},[c.scope.bike]);
  if(bikes.length!==1||ownerships.length!==1||
    JSON.stringify(bikes[0])!==JSON.stringify(frame.bike)||
    JSON.stringify(ownerships[0])!==JSON.stringify(frame.ownership)||
    events.map(r=>r.event_type).join("\0")!==frame.safeHistory.join("\0")||
    facts.map(r=>r.fact_id).join("\0")!==frame.facts.map((r:any)=>r.id).join("\0"))
    throw Error("Frame does not match scoped producer rows");
  const aggregates=c.receipts.filter(r=>normalize(r.text).startsWith("with rules(rule_key) as"));
  const hasRules=frame.facts.some((f:any)=>typeof f.valueJson?.ruleKey==="string"&&f.valueJson.ruleKey.length);
  if(aggregates.length!==(hasRules?1:0)) throw Error("Incomplete aggregate producer");
  for(const r of aggregates) {
    if(!r.values.includes(c.scope.bike)||!r.fields.some(f=>f.name==="numeric_anchor"&&f.dataTypeID===3802)||
      !r.fields.some(f=>f.name==="legacy_anchor"&&f.dataTypeID===3802)) throw Error("Unknown JSON anchor producer");
  }
  const completionValues=new Map([...history,...services].map(r=>[r.id,r.completed_at]));
  for(const completion of frame.rawHistory) {
     const original=completionValues.get(completion.id);
     if(!(completion.completedAt instanceof Date)||!(original instanceof Date)||
       original.getTime()!==completion.completedAt.getTime()) throw Error("Unbound completion value");
  }
  for(const completion of frame.calculationHistory) {
    const descriptor=frame.completionOrigins.get(completion.id);
    const row=aggregates.flatMap(r=>r.rows).find(r=>r.rule_key===completion.ruleKey);
    if(!row||!descriptor) throw Error("Unbound aggregate completion");
    const anchor=row.numeric_anchor??row.legacy_anchor;
    const branch=row.numeric_anchor?"numeric-anchor":row.legacy_anchor?"legacy-anchor":"no-anchor";
    if(descriptor.branch!==branch||descriptor.kind!==(anchor?"postgres-json-text":"synthetic-iso")||
      completion.completedAt!==(anchor?anchor.completed_at:"1970-01-01T00:00:00.000Z"))
      throw Error("Aggregate source-kind/value mismatch");
  }
  // Explicit original pointers must resolve to the collected source lineage.
  // No missing/unknown pointer is silently promoted to verified evidence.
  for(const completion of [...frame.rawHistory,...frame.calculationHistory]) {
    const m=completion.calculationMetadata;
    if(m?.sourceId!==undefined||m?.sourceVersionId!==undefined||m?.sourceChunkId!=null) {
      if(!facts.some(f=>(m.sourceId===undefined||m.sourceId===f.source_id)&&
        (m.sourceVersionId===undefined||m.sourceVersionId===f.source_version_id)&&
        (m.sourceChunkId==null||m.sourceChunkId===f.source_chunk_id)))
        throw Object.assign(Error("Original lineage is not admitted"),{code:"HEALTH_ADMISSION_FAILED"});
    }
    if(m?.historyAnchor!=null&&!frame.rawHistory.some((r:any)=>r.id===m.historyAnchor)&&
      !frame.calculationHistory.some((r:any)=>r.id===m.historyAnchor))
      throw Object.assign(Error("Original history anchor is not admitted"),{code:"HEALTH_ADMISSION_FAILED"});
  }
  return Object.freeze({scope:c.scope,phase:c.phase,decoder:c.decoder,style:c.style,zone:c.zone});
}
const domainCodes=new Set(["GARAGE_MOTORCYCLE_LOCKED","INVALID_APPLICABILITY_CONTEXT",
  "INVALID_SEVERE_USE_CONTEXT","UNSUPPORTED_SEVERE_USE_CONTEXT","CONFIGURATION_UNRESOLVED","CONFIGURATION_UNAVAILABLE"]);
// Detached disposal guards retain only the client and listener identities, never
// a completed phase's scope/receipts/body. Pool idle-error policy is separate.
function ownHealthClient(client:PoolClient,fault:(error:unknown)=>void) {
  let owner:typeof fault|undefined=fault,claimed=false,ended=false;
  const detach=()=>{
    owner=undefined;
    client.removeListener("error",healthClientError);
    client.removeListener("end",healthClientEnd);
  };
  function healthClientError(error:unknown) {owner?.(error);}
  function healthClientEnd() {
    ended=true;
    owner?.(Error("Health leased client ended"));
    detach();
  }
  client.on("error",healthClientError);
  client.on("end",healthClientEnd);
  return {client,release:(destroy:boolean)=>{
    if(claimed)return;
    claimed=true;owner=undefined; // Close phase ownership BEFORE reentrant handoff.
    client.release(destroy);
    // A throwing release retains the minimal guard until end; never retry it.
    // Destroyed clients retain that guard through asynchronous driver callbacks.
    if(!destroy||ended)detach();
  }};
}
export async function ownedHealthPhase<T>(
  pool:Pool,phase:Phase,scope:Scope,
  body:(cap:ReturnType<typeof createHealthActions>)=>Promise<T>,
):Promise<T> {
  const p=healthPolicy();
  // Attest the actual pg text parser before using it at the existing decoded
  // boundary. Do not independently Date.parse raw values or recover precision.
  const localRequire=createRequire(import.meta.url);
  const pgRequire=createRequire(localRequire.resolve("pg/package.json"));
  const timestampRequire=createRequire(pgRequire.resolve("pg-types/package.json"));
  if(pgRequire("pg-types/package.json").version!=="2.2.0"||
    timestampRequire("postgres-date/package.json").version!=="1.0.7")
    throw Error("Unknown Health timestamp decoder version");
  const timestampDecoder=timestampRequire("postgres-date");
  if(pgRequire("pg-types").getTypeParser(1184,"text")!==timestampDecoder)
    throw Error("Unknown Health timestamp decoder");
  // Scope is detached before any await; no caller mutation can retarget actions.
  const fixed=Object.freeze(structuredClone(scope));
  let client:PoolClient|undefined,lease:ReturnType<typeof ownHealthClient>|undefined;
  let active=true,poisoned=false,inFlight=0;
  let beginSent=false,begun=false,commitSent=false,outcome:Outcome="NOT_STARTED",operation="ACQUIRE",aborted=false;
  let failedOperation:string|undefined,disposalFailure:unknown;
  let faulted=false,transportFault:unknown,acceptedTerminal:Outcome|undefined;
  const terminal=()=>acceptedTerminal;
  const faultWaiters=new Set<(error:unknown)=>void>();
  const receipts:Receipt[]=[];
  const end=performance.now()+p.phaseMs;
  const dispose=(destroy:boolean)=>{
    active=false;
    try {lease?.release(destroy);}
    catch(error){disposalFailure=error;poisoned=true;}
  };
  const fault=(error:unknown)=>{
    if(faulted||!active)return;
    faulted=true;transportFault=error;active=false;poisoned=true;
    if(sqlState(error)==="25P02")aborted=true;
    // Reject owned waits before disposal can emit another error/end.
    for(const waiter of faultWaiters)waiter(error);
    dispose(true);
  };
  // A timeout actively closes the capability and disposes its connection; it
  // settles the owned wait even if a provider never settles its original promise.
  // Server cancellation/disposal guarantees still require native qualification.
  const bounded=<R>(work:()=>Promise<R>,ms:number,late?:(r:R)=>void,
    accept?:(r:R)=>void):Promise<R>=>new Promise((resolve,reject)=>{
    let settled=false;
    let timer:ReturnType<typeof setTimeout>|undefined;
    const finish=()=>{
      settled=true;clearTimeout(timer);faultWaiters.delete(onFault);
    };
    const onFault=(error:unknown)=>{if(!settled){finish();reject(error);}};
    const discard=(value:R)=>{
      try {late?.(value);}
      catch {console.error("Health late-client disposal failed; provider qualification required");}
    };
    if(faulted){reject(transportFault);return;}
    const remaining=Math.min(ms,end-performance.now());
    if(remaining<=0) {poisoned=true;dispose(true);reject(Error("Health deadline expired"));return;}
    faultWaiters.add(onFault);
    timer=setTimeout(()=>{
      if(settled)return;
      finish();poisoned=true;dispose(true);reject(Error("Health delivery deadline expired"));
    },remaining);
    Promise.resolve().then(()=>{
      if(settled||poisoned||performance.now()>=end)throw Error("Health operation closed before dispatch");
      return work();
    }).then(value=>{
      if(settled){discard(value);return;}
      if(poisoned||performance.now()>=end) {
        finish();poisoned=true;dispose(true);
        // Acquisition may resolve past the deadline before the timer callback
        // runs. It has not assigned `client` yet, so dispose that value too.
        discard(value);
        reject(Error("Late Health acknowledgement"));return;
      }
      try {accept?.(value);}
      catch(error){onFault(error);return;}
      if(settled)return; // A reentrant fault cannot accept a terminal result.
      finish();
      resolve(value);
    },error=>onFault(error));
  });
  const run=async(statement:any,args?:any[])=>{
    if(!active||poisoned) throw Error("Closed Health capability");
    if(inFlight) {poisoned=true;dispose(true);throw Error("Concurrent/unawaited Health work");}
    const config=typeof statement==="string"?{text:statement}:{...statement};
    if(args)config.values=args;
    // Drizzle must not bypass the proven existing pg decoder. Direct query
    // timestamps become finite Dates, while JSONB timestamp strings stay raw.
    const originalTypes=config.types;
    config.types={getTypeParser:(oid:number,format?:any)=>
      oid===1184||oid===1114?timestampDecoder:
      oid===1700?(value:string)=>value:
        originalTypes?.getTypeParser?.(oid,format)??types.getTypeParser(oid,format)};
    inFlight++;
    try {
      const r=await bounded(()=>{
        if(config.text==="BEGIN")beginSent=true;
        if(config.text==="COMMIT")commitSent=true;
        return client!.query(config as QueryConfig);
      },p.deliveryMs,undefined,result=>{
        if(Array.isArray(result))throw Error("Multi-result Health query");
        const command=result.command;
        if(poisoned)return;
        // Accepted native ACK facts precede promise resolution/await continuation.
        if(config.text==="BEGIN"&&command==="BEGIN")begun=true;
        if(config.text==="COMMIT"&&command==="COMMIT")acceptedTerminal="COMMITTED";
        if((config.text==="COMMIT"||config.text==="ROLLBACK")&&command==="ROLLBACK")
          acceptedTerminal="ROLLED_BACK";
      });
      if(poisoned)throw faulted?transportFault:Error("Closed Health capability");
      receipts.push({text:config.text,values:structuredClone(config.values??[]),
        fields:r.fields??[],rows:structuredClone(r.rows??[]),arrayMode:config.rowMode==="array"});
      return r;
    } catch(e) {if(sqlState(e)==="25P02")aborted=true;throw e;}
    finally{inFlight--;}
  };
  let cap:ReturnType<typeof createHealthActions>|undefined;
  try {
    lease=await bounded<ReturnType<typeof ownHealthClient>>(()=>pool.connect().then(c=>ownHealthClient(c,fault)),
      p.acquireMs,late=>late.release(true));
    client=lease.client;
    operation="BEGIN";
    // READ COMMITTED plus the complete protection set: metadata reads do not
    // establish a stale repeatable-read snapshot before parent locking.
    const begin=await run("BEGIN");
    if(begin.command!=="BEGIN")throw Error("Unknown BEGIN acknowledgement");
    begun=true;operation="SETTINGS";
    await run("select set_config('lock_timeout',$1,true),set_config('statement_timeout',$2,true),"+
      "set_config('idle_in_transaction_session_timeout',$3,true),"+
      "set_config('TimeZone','UTC',true),set_config('DateStyle','ISO, MDY',true)",
      [String(p.lockMs),String(p.statementMs),String(p.phaseMs)]);
    const db=drizzle({query:run} as any,{schema});
    contexts.set(db,{active:()=>active&&!poisoned,scope:fixed,phase,receipts,protected:false,decoder:p.decoder});
    cap=createHealthActions(db,run,fixed,phase,()=>active&&!poisoned);
    operation="BODY";
    const value=await bounded(()=>body(cap!),p.phaseMs);
    if(inFlight||cap.pending()||poisoned) {poisoned=true;throw Error("Unfinished Health work");}
    operation="PRECOMMIT";cap.checkDelivery();
    operation="COMMIT";
    const ack=await run("COMMIT");
    if(ack.command==="ROLLBACK"){outcome="ROLLED_BACK";throw Error("Health commit refused");}
    if(ack.command!=="COMMIT")throw Error("Unknown COMMIT acknowledgement");
    outcome="COMMITTED";
    // Prevent expiration during COMMIT delivery from releasing a historical DTO.
    if(poisoned)throw faulted?transportFault:Error("Closed Health capability");
    cap.checkDelivery();
    if(poisoned)throw faulted?transportFault:Error("Closed Health capability");
    return value;
  } catch(error) {
    failedOperation=operation;
    const known=terminal();
    if(known==="COMMITTED"||known==="ROLLED_BACK")outcome=known;
    else if(outcome!=="ROLLED_BACK"&&outcome!=="COMMITTED") {
      if(!beginSent)outcome="NOT_STARTED";
      else if(commitSent||poisoned||inFlight)outcome="UNKNOWN";
      else if(begun) {
        operation="ROLLBACK";
        try {await run("ROLLBACK");}catch {/* Preserve the initiating cause. */}
        outcome=terminal()??"UNKNOWN";
      } else outcome="UNKNOWN";
    }
    const failure=new HealthPhaseError(phase,outcome,sqlState(error),failedOperation,aborted,error);
    if((outcome==="ROLLED_BACK"||(outcome==="COMMITTED"&&(error as any)?.code==="GARAGE_MOTORCYCLE_LOCKED"))&&
      error instanceof Error&&domainCodes.has((error as any).code)) {
      Object.defineProperty(error,"healthPhaseFailure",{value:failure,enumerable:false});throw error;
    }
    throw failure;
  } finally {
    dispose(poisoned||outcome==="UNKNOWN");
    if(disposalFailure)throw new HealthPhaseError(phase,outcome,sqlState(disposalFailure),
      "DISPOSE",aborted,disposalFailure);
  }
}