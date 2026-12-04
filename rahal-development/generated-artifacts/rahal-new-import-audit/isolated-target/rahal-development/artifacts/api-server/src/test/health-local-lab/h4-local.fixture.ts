import fs from "node:fs";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { createHealthTransactionExecutor } from "../../../../../lib/db/src/healthTransactionDisposition";
const c = JSON.parse(fs.readFileSync(process.env.RAHAL_H4_LOCAL_CONFIG!, "utf8"));
const config = { host:c.host, port:c.port, database:c.database, user:c.user, password:c.password,
  ssl:false as const, connectionTimeoutMillis:2000, statement_timeout:5000,
  idle_in_transaction_session_timeout:10000, application_name:"h4-local-health" };
export const pool = new pg.Pool({...config, max:2});
export const writer = new pg.Client({...config, application_name:"h4-local-writer"});
export const observer = new pg.Client({...config, user:c.adminUser, password:c.adminPassword,
  application_name:"h4-local-observer"});
export const maintenance = new pg.Client({...config, user:c.adminUser, password:c.adminPassword,
  application_name:"h4-local-maintenance"});
export const db = drizzle(pool);
export const runHealthTransaction = createHealthTransactionExecutor(pool, {});
export const trace: {pid:number;text:string;command?:string}[] = [];
export let hook: undefined | ((text:string, result:any, client:any)=>Promise<void>);
export function setHook(h: typeof hook) { hook=h; }
export function backendPid(client: object): number {
  const pid: unknown = Reflect.get(client,"processID");
  if(typeof pid!=="number" || !Number.isSafeInteger(pid) || pid<=0)throw new Error("No native backend PID");
  return pid;
}
pool.on("error", error => { throw error; });
pool.on("connect", client => {
  const query=client.query.bind(client);
  (client as any).query=(...args:any[])=>{
    const text=typeof args[0]==="string"?args[0]:args[0].text;
    const after=async(result:any)=>{
      trace.push({pid:backendPid(client),text,command:result?.command});
      if(hook)await hook(text,result,client);
      return result;
    };
    if(typeof args.at(-1)==="function"){
      const cb=args.pop();
      return (query as any)(...args,(error:any,result:any)=>{
        if(error){cb(error);return;} after(result).then(r=>cb(null,r),e=>cb(e));
      });
    }
    return (query as any)(...args).then(after);
  };
});
export async function start() {
  await writer.connect(); await observer.connect(); await maintenance.connect();
  const identity=(await observer.query(`select (pg_control_system()).system_identifier::text as system_id,
    current_database(),current_setting('unix_socket_directories') as socket,version()`)).rows[0];
  if(identity.system_id!==c.systemId || identity.socket!==c.host)throw new Error("Wrong cluster");
  console.log("H4_TARGET",JSON.stringify({identity,runnerPid:process.pid,
    participants:[{kind:"Health",role:c.user,entry:"calculateAndPersist"},
      {kind:"writer/direct SQL/simulated legacy",role:c.user,entry:"pg.Client"},
      {kind:"observer/fixture",role:c.adminUser,entry:"pg.Client"},
      {kind:"maintenance",role:c.adminUser,entry:"pg.Client"}],
    exclusions:"No app boot, scheduler, external/production issuer; private socket only; OS-owner/DB superuser not excluded",
    intervalStart:new Date().toISOString()}));
}
export async function roster(label:string) {
  console.log("H4_LOCAL_ROSTER",JSON.stringify({label,at:new Date().toISOString(),runnerPid:process.pid,
    sessions:(await observer.query(`select pid,usename,application_name,backend_start,state,
      backend_xid::text,wait_event_type,wait_event,client_addr from pg_stat_activity
      where datname=current_database() order by pid`)).rows,
    limits:"actual sessions of this private cluster only; inactive-capable OS owner/admin and test executables retained; no production claim"}));
}
export async function reset() {
  hook=undefined;trace.length=0;
  // Whole disposable population only; never dynamically supplied table names.
  await observer.query(`truncate rahal_users,motorcycle_configurations cascade`);
  await observer.query(`insert into rahal_users(id,email) values('owner','owner@synthetic.invalid'),('other','other@synthetic.invalid');
    insert into sync_owner_state(owner_id) values('owner');
    insert into motorcycle_configurations(id,manufacturer,model,model_year,engine_size,variant,market,language,normalized_key)
      values('cfg','M','X',2020,'500','UNKNOWN','UNKNOWN','en','synthetic-cfg');
    insert into motorcycles(id,owner_id,configuration_id,manufacturer,model,model_year,engine_size,current_mileage,garage_access_type,rahal_motorcycle_id)
      values('bike','owner','cfg','M','X',2020,'500',1000,'OWNED','RAHAL-MC-00000000000000000000000000000001');
    insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status,started_at)
      values('epoch','bike','owner','CURRENT','2020-01-01');
    insert into maintenance_records(id,motorcycle_id,completed_mileage,completed_at,verification)
      values('service','bike',900,'2026-01-01','document_verified')`);
}
export async function schemaState(testName:string) {
  const settings=(await observer.query(`select clock_timestamp()::text as observed_at,current_database(),
    current_setting('transaction_isolation') as isolation,
    current_setting('lock_timeout') as lock_timeout,current_setting('statement_timeout') as statement_timeout`)).rows[0];
  const indexes=(await observer.query(`select c.relname,pg_relation_filenode(c.oid) as filenode,
    pg_get_indexdef(c.oid) as definition from pg_class c join pg_index i on i.indexrelid=c.oid
    where i.indrelid in('sync_owner_state'::regclass,'motorcycles'::regclass,
      'health_snapshots'::regclass,'health_category_results'::regclass) order by c.relname`)).rows;
  console.log("H4_CASE_SCHEMA",JSON.stringify({testName,settings,indexes,
    definitionInventory:"h4_installed_schema in this same execution; no definition-changing DDL in route cases",
    population:{users:2,motorcycles:1,currentEpochs:1,ownerStates:1,serviceRecords:1,
      origin:"exact reset SQL before every case; all synthetic"}}));
}
export async function stop() {
  hook=undefined;
  await pool.end();await writer.end();await maintenance.end();
  console.log("H4_FINAL_SESSIONS",JSON.stringify((await observer.query(
    "select pid,application_name,state from pg_stat_activity where datname=current_database()")).rows));
  await observer.end();
}
export async function state() {
  return (await observer.query(`select
    (select count(*)::int from health_snapshots) as snapshots,
    (select count(*)::int from health_category_results) as categories,
    (select current_mileage from motorcycles where id='bike') as mileage,
    (select verification from maintenance_records where id='service') as verification,
    (select count(*)::int from sync_owner_state where owner_id='owner') as owners`)).rows[0];
}
export function barrier(match:(text:string)=>boolean) {
  let arrive!:()=>void,resume!:()=>void,used=false;
  const reached=new Promise<void>(r=>arrive=r),released=new Promise<void>(r=>resume=r);
  setHook(async text=>{if(!used&&match(text)){used=true;arrive();await released;}});
  return {reached,resume};
}
export async function waitForBlock(pid:number, blocker:number, label:string) {
  for(let n=0;n<150;n++){
    const row=(await observer.query(`select pid,wait_event_type,wait_event,backend_xid::text,
      pg_blocking_pids(pid) as blockers from pg_stat_activity where pid=$1`,[pid])).rows[0];
    if(row?.wait_event_type==="Lock"&&row.blockers.includes(blocker)){
      const locks=(await observer.query(`select pid,locktype,mode,granted,relation::regclass::text,
        transactionid::text from pg_locks where pid=any($1::int[]) order by pid,locktype,mode`,[[pid,blocker]])).rows;
      console.log("H4_NATIVE_WAIT",JSON.stringify({label,waiter:row,locks}));return row;
    }
    await new Promise(r=>setTimeout(r,10));
  }
  throw new Error("Native blocking schedule not observed: "+label);
}
