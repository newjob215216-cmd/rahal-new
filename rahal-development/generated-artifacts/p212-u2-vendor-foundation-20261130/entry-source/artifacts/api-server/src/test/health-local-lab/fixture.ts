import fs from "node:fs";
import { createHash } from "node:crypto";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { createHealthTransactionExecutor } from "../../../../../lib/db/src/healthTransactionDisposition";
const { Pool, Client } = pg;
const file = process.env.RAHAL_LOCAL_LAB_CONFIG;
if (!file || !/^\/tmp\/rhl-[^/]+\/connection\.json$/.test(file)) throw new Error("Private launcher configuration required");
const config = JSON.parse(fs.readFileSync(file,"utf8"));
if (config.host !== "127.0.0.1" || !/^rahal_lab_[a-f0-9]+$/.test(config.database) || !/^qual_[a-f0-9]+$/.test(config.user)) throw new Error("Not an owner-local disposable database");
export const pool = new Pool({...config,max:2});
export const writer = new Client({...config,application_name:"rahal-local-writer"});
export const observer = new Client({...config,application_name:"rahal-local-observer"});
export const db = drizzle(pool);
export const trace: {pid:number;text:string;command:string}[] = [];
export let hook: undefined | ((text:string, result:any, client:any)=>Promise<void>);
export function setHook(value:typeof hook) { hook=value; }
pool.on("connect",client=>{
  const query = client.query.bind(client);
  (client as any).query = (...args:any[]) => {
    const text = typeof args[0] === "string" ? args[0] : args[0].text;
    const after = async (result:any) => {
      trace.push({pid:client.processID!,text,command:result?.command});
      if (hook) await hook(text,result,client);
      return result;
    };
    // Pool.query uses a callback even when its public caller awaits a promise.
    // Hold that callback too: merely delaying a returned promise does NOT hold
    // pool callers. Direct leased-client queries use the promise branch.
    if (typeof args.at(-1)==="function") {
      const callback=args.pop();
      return (query as any)(...args,(error:any,result:any)=>{
        if(error){callback(error);return;}
        after(result).then(value=>callback(null,value),error=>callback(error));
      });
    }
    return (query as any)(...args).then(after);
  };
});
export const runHealthTransaction = createHealthTransactionExecutor(pool,{});
// Projection of queried columns; snapshot/category declarations mirror current
// schema. NOT the complete project schema, installed attestation or a migration.
const ddl = `
create table sync_owner_state(owner_id text primary key);
create table motorcycle_configurations(id text primary key, manufacturer text, model text, model_year int, engine_size text, variant text, market text, language text);
create table motorcycles(id text primary key, owner_id text, configuration_id text references motorcycle_configurations(id),manufacturer text,model text,model_year int,engine_size text,current_mileage numeric(10,3),created_at timestamptz default now(),revision bigint,deleted_at timestamptz,garage_access_type text);
create table motorcycle_ownerships(id text primary key,motorcycle_id text references motorcycles(id),owner_id text,status text,started_at timestamptz);
create table billing_entitlements(id text primary key,user_id text,kind text,status text,quantity int);
create table billing_subscriptions(id text primary key,user_id text,status text,current_period_ends_at timestamptz);
create table motorcycle_sources(id text primary key,title text,status text,manufacturer text,model text,model_year int,engine_size text,variant text,market text,language text);
create table manufacturer_source_versions(id text primary key,status text,version_number int);
create table manufacturer_facts(id text primary key,source_id text references motorcycle_sources(id),source_version_id text references manufacturer_source_versions(id),source_chunk_id text,fact_type text,applicability jsonb,value_json jsonb,verification_state text);
create table manufacturer_fact_conflicts(id text primary key,fact_id text,conflicting_fact_id text,conflict_type text,status text);
create table maintenance_records(id text primary key,motorcycle_id text references motorcycles(id),maintenance_rule_id text,maintenance_rule_key text,maintenance_event_key text,completed_mileage numeric(10,3),completed_at timestamptz,performed_work jsonb,calculation_metadata jsonb,verification text,provenance text,evidence_tier text);
create table motorcycle_history_events(id text primary key,motorcycle_id text references motorcycles(id),event_type text,tombstone boolean default false,correction_of text,created_at timestamptz default now());
create table health_snapshots(
 id text primary key,motorcycle_id text not null references motorcycles(id),ownership_epoch text not null,ownership_started_at timestamptz not null,
 calculation_version text not null,input_fingerprint text not null,calculated_at timestamptz not null,overall_score integer,
 overall_status text not null,evidence_coverage integer not null,confidence integer not null,
 warnings jsonb not null default '[]',positive_factors jsonb not null default '[]',negative_factors jsonb not null default '[]',
 missing_evidence jsonb not null default '[]',source_references jsonb not null default '[]',created_at timestamptz not null default now(),
 constraint health_snapshots_score_check check(overall_score is null or overall_score between 0 and 100),
 constraint health_snapshots_coverage_check check(evidence_coverage between 0 and 100),
 constraint health_snapshots_confidence_check check(confidence between 0 and 100));
create unique index health_snapshots_input_unique on health_snapshots(motorcycle_id,calculation_version,input_fingerprint);
create index health_snapshots_motorcycle_calculated_idx on health_snapshots(motorcycle_id,calculated_at);
create table health_category_results(id text primary key,snapshot_id text not null references health_snapshots(id),category_id text not null,score integer,status text not null,confidence integer not null,evidence_coverage integer not null,positive_factors jsonb not null default '[]',negative_factors jsonb not null default '[]',warnings jsonb not null default '[]',missing_evidence jsonb not null default '[]',evidence_count integer not null default 0,
 constraint health_category_score_check check(score is null or score between 0 and 100),
 constraint health_category_coverage_check check(evidence_coverage between 0 and 100),
 constraint health_category_confidence_check check(confidence between 0 and 100));
create unique index health_category_snapshot_category_unique on health_category_results(snapshot_id,category_id);
create index health_category_snapshot_idx on health_category_results(snapshot_id);
create function immutable_health() returns trigger language plpgsql as $$ begin raise exception 'immutable health'; end $$;
create trigger health_snapshots_immutable before update or delete on health_snapshots for each row execute function immutable_health();
create trigger health_category_results_immutable before update or delete on health_category_results for each row execute function immutable_health();
-- Experimental format/uniqueness storage only: not an approved migration or coordinator.
create schema experimental;
create table experimental.snapshots(like health_snapshots including defaults including constraints);
alter table experimental.snapshots add primary key(id);
alter table experimental.snapshots add identity_format text not null check(identity_format in ('legacy-v9','health-v9-option-b-1'));
create unique index canonical_scope on experimental.snapshots(motorcycle_id,ownership_epoch,calculation_version,identity_format,input_fingerprint) where identity_format='health-v9-option-b-1';
create unique index legacy_scope on experimental.snapshots(motorcycle_id,calculation_version,input_fingerprint) where identity_format='legacy-v9';
create table experimental.categories(id text primary key,snapshot_id text not null references experimental.snapshots(id),category_id text not null,unique(snapshot_id,category_id));
create trigger experimental_snapshots_immutable before update or delete on experimental.snapshots for each row execute function immutable_health();
create trigger experimental_categories_immutable before update or delete on experimental.categories for each row execute function immutable_health();
`;
export async function start() {
  await writer.connect(); await observer.connect();
  const a=await pool.query("select pg_backend_pid() as pid, version() as version, current_database() as db");
  const b=await writer.query("select pg_backend_pid() as pid");
  const c=await observer.query("select pg_backend_pid() as pid");
  const ids=[a.rows[0].pid,b.rows[0].pid,c.rows[0].pid];
  if (new Set(ids).size!==3) throw new Error("Sessions not independent");
  console.log("SESSIONS",JSON.stringify({A:ids[0],B:ids[1],C:ids[2],version:a.rows[0].version}));
  await pool.query(ddl);
  console.log("LAB_SCHEMA",JSON.stringify({version:"owner-local-query-projection-1",ddlSha256:createHash("sha256").update(ddl).digest("hex"),experimental:"experimental-format-storage-1",installedProjectAttestation:false}));
}
export async function reset() {
  hook=undefined; trace.length=0;
  await pool.query(`truncate experimental.categories,experimental.snapshots,health_category_results,health_snapshots,motorcycle_history_events,maintenance_records,manufacturer_fact_conflicts,manufacturer_facts,manufacturer_source_versions,motorcycle_sources,billing_subscriptions,billing_entitlements,motorcycle_ownerships,motorcycles,motorcycle_configurations,sync_owner_state cascade`);
  await pool.query(`insert into sync_owner_state values('owner');
    insert into motorcycle_configurations values('cfg','M','X',2020,'500','UNKNOWN','UNKNOWN','en');
    insert into motorcycles(id,owner_id,configuration_id,manufacturer,model,model_year,engine_size,current_mileage,revision,garage_access_type) values('bike','owner','cfg','M','X',2020,'500',1000,1,'OWNED');
    insert into motorcycle_ownerships values('epoch','bike','owner','CURRENT','2020-01-01T00:00:00Z');
    insert into maintenance_records(id,motorcycle_id,completed_mileage,completed_at,verification) values('service','bike',900,'2026-01-01T00:00:00Z','document_verified')`);
}
export async function stop() {
  hook=undefined;
  const remaining=await observer.query("select pid,state from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid()");
  console.log("PRE_CLEANUP_SESSIONS",JSON.stringify(remaining.rows));
  await pool.end(); await writer.end(); await observer.end();
}
export async function state() {
  return (await observer.query(`select m.current_mileage::text as mileage,m.revision::text,
    m.owner_id as owner,(select id from motorcycle_ownerships where motorcycle_id='bike' and status='CURRENT') as "currentEpoch",
    (select verification from maintenance_records where id='service') as "serviceVerification",
    (select count(*)::int from health_snapshots) as snapshots,
    (select count(*)::int from health_category_results) as categories,
    (select jsonb_agg(jsonb_build_object('epoch',ownership_epoch,'fingerprint',input_fingerprint,'at',calculated_at) order by calculated_at,id) from health_snapshots) as outputs
    from motorcycles m where id='bike'`)).rows[0];
}
export async function observation(label:string) {
  const activity=await observer.query(`select pid,state,wait_event_type,wait_event from pg_stat_activity where datname=current_database() order by pid`);
  const locks=await observer.query(`select l.pid,l.locktype,l.mode,l.granted,c.relname from pg_locks l left join pg_class c on c.oid=l.relation where l.pid in(select pid from pg_stat_activity where datname=current_database()) and (c.relname is not null or l.locktype='transactionid') order by l.pid,l.locktype,l.mode`);
  console.log("NATIVE_OBSERVATION",JSON.stringify({label,activity:activity.rows,locks:locks.rows,state:await state()}));
}
export function barrier(match:(text:string)=>boolean) {
  let arrive!:()=>void, resume!:()=>void;
  const reached = new Promise<void>(r=>arrive=r);
  const released = new Promise<void>(r=>resume=r);
  let used=false;
  setHook(async text=>{if (!used && match(text)) {used=true;arrive();await released;}});
  return {reached,resume};
}
