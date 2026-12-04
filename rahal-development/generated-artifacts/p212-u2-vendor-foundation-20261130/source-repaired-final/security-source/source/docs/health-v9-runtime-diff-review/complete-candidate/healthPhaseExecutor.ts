import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@workspace/db/schema";
import type { Pool, PoolClient } from "pg";

export type Phase = "bootstrap" | "ingress" | "capture" | "current" | "history";
export type Policy = Readonly<{
  lockMs: number; statementMs: number; acquireMs: number; deliveryMs: number; phaseMs:number;
  // Supplied only by the separately qualified, server-side bootstrap.
  qualificationId: string;
}>;
export type Outcome = "NOT_STARTED" | "COMMITTED" | "ROLLED_BACK" | "UNKNOWN";
export class HealthPhaseError extends Error {
  readonly code = "HEALTH_PHASE_FAILED";
  constructor(readonly phase: Phase, readonly outcome: Outcome,
    readonly sqlState: string | undefined, readonly operation: string,
    readonly abortedObserved: boolean, cause: unknown) {
    super("Health phase failed", { cause });
  }
}
let installed: Policy | undefined;
const contexts = new WeakMap<object,{active:()=>boolean; phase:Phase; receipts:any[]}>();
export function assertOwnedHealthDb(db:object) {
  const c=contexts.get(db);
  if(!c?.active() || !["capture","current"].includes(c.phase)) throw new Error("Health source phase escaped");
}
export function assertOwnedSourceReceipts(db: object) {
  assertOwnedHealthDb(db);
  const c=contexts.get(db);
  if(!c?.active() || !["capture","current"].includes(c.phase)) throw new Error("Health source phase escaped");
  const check=(name:string,oid:number,producer:RegExp)=>{
    const receipts=c.receipts.filter(r=>producer.test(r.text));
    if(!receipts.length) throw new Error(`Missing Health producer ${name}`);
    for(const r of receipts) {
      const index=r.fields.findIndex((f:any)=>f.name===name && f.dataTypeID===oid);
      if(index<0) throw new Error(`Unknown Health producer descriptor ${name}`);
      if(oid===1184 && r.rows.some((row:any)=>typeof (r.arrayMode?row[index]:row[name])!=="string")) {
        throw new Error("Unexpected live Health timestamp decoder");
      }
    }
  };
  check("started_at",1184,/select\s+id,\s*started_at[\s\S]+from\s+motorcycle_ownerships/i);
  check("completed_at",1184,/select\s+id,\s*type,\s*title,\s*verification,\s*completed_at/i);
  check("current_mileage",1700,/from\s+motorcycles[\s\S]+owner_id/i);
  check("value_json",3802,/from\s+manufacturer_facts/i);
  check("event_type",25,/select\s+event_type\s+from\s+motorcycle_history_events/i);
  for(const producer of [/from\s+motorcycle_configurations/i,/from\s+manufacturer_fact_conflicts/i]) {
    if(!c.receipts.some(r=>producer.test(r.text))) {
      const noFacts=c.receipts.filter(r=>/from\s+manufacturer_facts/i.test(r.text))
        .every(r=>r.rows.length===0);
      if(producer.source.includes("manufacturer_fact_conflicts")&&noFacts) continue;
      throw new Error("Incomplete owned Health source collection");
    }
  }
  const aggregates=c.receipts.filter(r=>/jsonb_build_object/.test(r.text));
  for(const r of aggregates) for(const key of ["numeric_anchor","legacy_anchor"]) {
    if(!r.fields.some((f:any)=>f.name===key && f.dataTypeID===3802)) throw new Error("Unknown JSON anchor descriptor");
  }
}
export function installQualifiedHealthPolicy(policy: Policy, verifier: (p: Policy) => boolean) {
  if (installed) throw new Error("Health policy already installed");
  for (const n of [policy.lockMs, policy.statementMs, policy.acquireMs, policy.deliveryMs,policy.phaseMs]) {
    if (!Number.isSafeInteger(n) || n <= 0) throw new Error("Invalid Health budget");
  }
  if (policy.lockMs >= policy.statementMs || !policy.qualificationId || !verifier(policy)) {
    throw new Error("Unqualified Health policy");
  }
  installed = Object.freeze({ ...policy });
}
export function healthPolicy(): Policy {
  if (!installed) throw Object.assign(new Error("Health policy is not qualified"), { code: "HEALTH_POLICY_UNQUALIFIED" });
  return installed;
}
function sqlState(error: any): string | undefined {
  const seen = new Set();
  for (let e = error; e && !seen.has(e); e = e.cause) {
    seen.add(e);
    if (typeof e.code === "string" && /^[0-9A-Z]{5}$/.test(e.code)) return e.code;
  }
}
async function checkout(pool: Pool, ms: number): Promise<PoolClient> {
  let expired = false;
  let timer: ReturnType<typeof setTimeout>;
  const late = pool.connect().then(client => {
    if (expired) { client.release(true); throw new Error("Late Health client discarded"); }
    return client;
  });
  try {
    return await Promise.race([late, new Promise<never>((_, reject) => {
      timer = setTimeout(() => { expired = true; reject(new Error("Health acquisition expired")); }, ms);
    })]);
  } finally { clearTimeout(timer!); }
}

// The driver facade supports the promise query signature used by Drizzle.
// Callback queries and nested transactions are forbidden in Health phases.
export async function ownedHealthPhase<T>(
  pool: Pool, phase: Phase, body: (db: any, query: (sql: string, args?: any[]) => Promise<any>) => Promise<T>,
): Promise<T> {
  const p = healthPolicy();
  let client:PoolClient;
  try {client=await checkout(pool,p.acquireMs);}
  catch(error){throw new HealthPhaseError(phase,"NOT_STARTED",sqlState(error),"ACQUIRE",false,error);}
  const receipts:any[]=[];
  let active = true, inFlight = false, poisoned = false, begun = false, commitSent = false;
  let operation = "BEGIN", abortedObserved = false, outcome: Outcome = "NOT_STARTED";
  let releaseDestroy = false, released = false;
  const release = (destroy: boolean) => { if (!released) { released = true; client.release(destroy); } };
  let phaseTimer:ReturnType<typeof setTimeout>;
  const deadline=new Promise<never>((_,reject)=>{
    phaseTimer=setTimeout(()=>{
      poisoned=true;releaseDestroy=true;release(true);
      reject(new Error("Health phase deadline expired"));
    },p.phaseMs);
  });
  // Attach a rejection handler immediately, including while BEGIN/settings run.
  void deadline.catch(()=>{});
  const run = async (statement: any, args?: any[]) => {
    if (!active || poisoned) throw new Error("Closed Health capability");
    if (inFlight) { poisoned = true; throw new Error("Concurrent/unawaited Health query"); }
    inFlight = true;
    const config = typeof statement === "string" ? { text: statement } : { ...statement };
    if (typeof args === "function") throw new Error("Health callback query prohibited");
    if (args) config.values = args;
    const timeout = setTimeout(() => { poisoned = true; releaseDestroy = true; release(true); },
      p.deliveryMs);
    try {
      const result=await client.query(config);
      receipts.push({text:config.text,arrayMode:config.rowMode==="array",
        fields:result.fields ?? [],rows:structuredClone(result.rows)});
      return result;
    }
    catch (error) { if (sqlState(error) === "25P02") abortedObserved = true; throw error; }
    finally { clearTimeout(timeout); inFlight = false; }
  };
  const facade = { query: async (statement: any, args?: any[]) => {
    const text = typeof statement === "string" ? statement : statement?.text;
    if (typeof text !== "string" ||
        /^\s*(begin|commit|rollback|savepoint|release|set\s+session)\b/i.test(text)) {
      throw new Error("Health transaction control escape");
    }
    return run(statement,args);
  } };
  const orm = drizzle(facade as any, { schema });
  const db = new Proxy(orm, { get(target, key) {
    if (!active || poisoned) throw new Error("Closed Health capability");
    if (key === "transaction" || key === "$client") throw new Error("Health nested transaction/pool escape");
    return Reflect.get(target, key);
  } });
  contexts.set(db,{active:()=>active&&!poisoned,phase,receipts});
  const query = async (text: string, args?: any[]) => {
    if (/^\s*(begin|commit|rollback|savepoint|release|set\s+session)\b/i.test(text)) {
      throw new Error("Health transaction control escape");
    }
    return run(text, args);
  };
  try {
    await run(phase === "capture" ? "BEGIN ISOLATION LEVEL REPEATABLE READ" : "BEGIN");
    begun = true;
    operation = "SETTINGS";
    await run("select set_config('lock_timeout',$1,true),set_config('statement_timeout',$2,true),"+
      "set_config('idle_in_transaction_session_timeout',$3,true)",
      [String(p.lockMs), String(p.statementMs),String(p.phaseMs)]);
    operation = "BODY";
    const value = await Promise.race([body(db, query),deadline]);
    if (inFlight || poisoned) throw new Error("Unfinished Health query");
    operation = "COMMIT"; commitSent = true;
    const ack = await run("COMMIT");
    if (ack.command === "ROLLBACK") {
      outcome = "ROLLED_BACK"; throw new Error("Health commit was refused");
    }
    if (ack.command !== "COMMIT") throw new Error("Unknown Health commit acknowledgement");
    outcome = "COMMITTED";
    return value;
  } catch (error) {
    if (outcome !== "ROLLED_BACK") {
      if (commitSent || poisoned || inFlight) { outcome = "UNKNOWN"; releaseDestroy = true; }
      else if (begun) {
        try {
          // Diagnostic is deliberately expected to fail if transaction is aborted.
          try { await run("select 1"); } catch { /* sqlState retained by run */ }
          const rollback = await run("ROLLBACK");
          outcome = rollback.command === "ROLLBACK" ? "ROLLED_BACK" : "UNKNOWN";
        } catch { outcome = "UNKNOWN"; releaseDestroy = true; }
      } else { outcome = "UNKNOWN"; releaseDestroy = true; }
    }
    const failure=new HealthPhaseError(phase, outcome, sqlState(error), operation, abortedObserved, error);
    if(outcome==="ROLLED_BACK" && error instanceof Error &&
        ["GARAGE_MOTORCYCLE_LOCKED","INVALID_APPLICABILITY_CONTEXT","INVALID_SEVERE_USE_CONTEXT"]
          .includes((error as any).code)) {
      Object.defineProperty(error,"healthPhaseFailure",{value:failure,enumerable:false});
      throw error; // Preserve existing 423/400 classes and DTOs, only after rollback acknowledgement.
    }
    throw failure;
  } finally {
    active = false;
    clearTimeout(phaseTimer!);
    release(releaseDestroy || poisoned);
  }
}