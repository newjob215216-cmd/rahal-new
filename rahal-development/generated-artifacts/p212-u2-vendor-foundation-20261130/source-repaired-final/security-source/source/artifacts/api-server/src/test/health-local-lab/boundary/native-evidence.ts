// Private disposable harness evidence only. Never log bound authority parameters.
import type {PoolClient} from "pg";
import {expect} from "vitest";
import * as lab from "../h4-local.fixture";

export type NativeClient=Pick<PoolClient,"query">;
let clock=0;
export const commands:Array<{order:number;settledOrder?:number;pid:number;text:string;phase:string;command?:string;code?:string}>=[];
export function track(client:any) {
 const query=client.query.bind(client);
 client.query=(...args:any[])=>{
  const text=typeof args[0]==="string"?args[0]:args[0].text;
  const entry={order:++clock,pid:lab.backendPid(client),text,phase:"DISPATCHED"} as typeof commands[number];
  commands.push(entry);
  const settle=(error:any,result:any)=>{
   entry.phase=error?"REJECTED":"SETTLED";entry.code=error?.code;entry.settledOrder=++clock;
   entry.command=result?.command;
   console.log("POST_BOUNDARY_COMMAND",JSON.stringify(entry));
  };
  if(typeof args.at(-1)==="function"){
   const cb=args.pop();return query(...args,(error:any,result:any)=>{settle(error,result);cb(error,result);});
  }
  return query(...args).then((r:any)=>{settle(null,r);return r;},(e:any)=>{settle(e,null);throw e;});
 };
 return()=>{client.query=query;};
}
export async function begin(client:NativeClient,label:string) {
 expect((await client.query("BEGIN")).command).toBe("BEGIN");
 const identity=(await client.query("select pg_backend_pid() as pid,pg_current_xact_id()::text as xid")).rows[0];
 console.log("POST_BOUNDARY_PARTICIPANT",JSON.stringify({label,...identity}));return identity;
}
export async function terminal(client:NativeClient,command:"COMMIT"|"ROLLBACK",label:string) {
 const r=await client.query(command);expect(r.command).toBe(command);
 const pid=lab.backendPid(client);
 const state=(await lab.observer.query("select pid,state,backend_xid::text,xact_start from pg_stat_activity where pid=$1",[pid])).rows[0];
 expect(state.state).toBe("idle");expect(state.xact_start).toBeNull();
 console.log("POST_BOUNDARY_TERMINAL",JSON.stringify({label,command,acknowledged:true,state}));
}
export async function denied(operation:PromiseLike<any>,wanted:string) {
 let code:string|undefined;
 try{await operation;}catch(e:any){code=e.code??e.cause?.code;}
 expect(code).toBe(wanted);return code;
}
export async function observe(label:string,pids?:number[]) {
 const activity=(await lab.observer.query(`select pid,application_name,state,backend_xid::text,
  wait_event_type,wait_event,pg_blocking_pids(pid) blockers,query
  from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid()
  and ($1::int[] is null or pid=any($1)) order by pid`,[pids??null])).rows;
 // Do not expose signed SQL literal/parameter values from active queries.
 for(const row of activity)if(/health_private\.(?:setup|reserve|bootstrap|publish_v9|purge_v9)/.test(row.query))
  row.query=row.query.replace(/\([^)]*\)/g,"([authority omitted])");
 const ids=activity.map(r=>r.pid);
 const locks=(await lab.observer.query(`select pid,locktype,mode,granted,relation::regclass::text,
  transactionid::text,virtualxid,virtualtransaction,page,tuple
  from pg_locks where pid=any($1::int[]) order by pid,locktype,mode,relation`,[ids])).rows;
 const evidence={label,activity,locks};console.log("POST_BOUNDARY_LOCKS",JSON.stringify(evidence));return evidence;
}
export async function wait(label:string,waiter:number,blocker:number) {
 await lab.waitForBlock(waiter,blocker,label);
 return observe(label,[waiter,blocker]);
}
export async function waitingHealth(blocker:number) {
 for(let n=0;n<150;n++){
  const r=(await lab.observer.query(`select pid from pg_stat_activity where application_name='h4-local-health'
   and wait_event_type='Lock' and $1=any(pg_blocking_pids(pid))`,[blocker])).rows[0];
  if(r)return Number(r.pid);await new Promise(r=>setTimeout(r,5));
 }
 throw Error("Expected active PostgreSQL Health wait was not observed");
}
const tables=["rahal_users","sync_owner_state","motorcycles","motorcycle_ownerships","maintenance_records",
 "motorcycle_history_events","billing_subscriptions","billing_entitlements","health_snapshots","health_category_results",
 "motorcycle_configurations","manufacturer_facts","motorcycle_sources","manufacturer_source_versions","manufacturer_fact_conflicts"];
export async function graph(label:string) {
 const result:Record<string,any>={};
 for(const table of tables)result[table]=(await lab.observer.query(
  `select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]'::jsonb) as rows from public.${table} t`)).rows[0].rows;
 result.guards=(await lab.observer.query(`select jsonb_build_object(
  'global',(select jsonb_agg(to_jsonb(g)) from health_private.global_guard g),
  'motorcycles',(select jsonb_agg(to_jsonb(m) order by motorcycle_id) from health_private.motorcycle_guard m)) as rows`)).rows[0].rows;
 console.log("POST_BOUNDARY_STATE",JSON.stringify({label,state:result}));return result;
}
export async function bike2() {
 await lab.writer.query(`insert into motorcycles(id,owner_id,configuration_id,manufacturer,model,model_year,
 engine_size,current_mileage,garage_access_type,rahal_motorcycle_id)
 values('bike2','owner','cfg','M','X',2020,'500',1000,'OWNED','RAHAL-MC-00000000000000000000000000000002')`);
}
