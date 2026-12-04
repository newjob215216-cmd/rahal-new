// Real maintenance Router + unchanged ORM transaction on an independent client.
// Only DB wiring and synthetic authenticated owner identity are test adapters.
import {beforeAll,beforeEach,afterEach,afterAll,it,expect,vi} from "vitest";
import * as lab from "../h4-local.fixture";
import * as native from "./native-evidence";
import {createLocalAuthority} from "./authority";
const outcomes:any[]=[],frames:any[]=[],commands:any[]=[];
vi.mock("@workspace/db",async()=>{
 const f=await import("../h4-local.fixture");
 const schema=await import("../../../../../../lib/db/src/schema");
 const {drizzle}=await import("drizzle-orm/node-postgres");
 return{...schema,db:drizzle(f.writer),pool:f.pool,runHealthTransaction:async(work:any)=>{
  const r=await f.runHealthTransaction(work);outcomes.push(r);return r;
 }};
});
vi.mock("../../../lib/authenticatedUser",()=>({authenticatedUserId:()=>"owner"}));
const health=await import("../../../routes/healthIntelligence");
const maintenance=await import("../../../routes/maintenance");
const T=new Date("2026-10-27T10:01:00.123Z");
let name="",serial=0,key:Buffer,uninstall:()=>void,originalLog=console.log;
let before:any,request:any,writerHook:undefined|((text:string)=>Promise<void>);
const pids=new Set<number>(),restores:Array<()=>void>=[];
function record(event:string,facts:any={}){
 console.log("R5_WRITER",JSON.stringify({order:++serial,ns:process.hrtime.bigint().toString(),
  case:name,event,...facts}));
}
const err=(e:any)=>({name:e?.name??null,code:e?.code??e?.cause?.code??null});
const summary=(r:any)=>({kind:r.kind,outcome:r.outcome,disposition:r.disposition,
 hasValue:"value" in r,...(r.rejection?{rejection:err(r.rejection.cause??r.rejection)}:{})});
function track(client:any){
 const pid=lab.backendPid(client);pids.add(pid);const query=client.query.bind(client);
 const ack=(m:any)=>{if(["BEGIN","COMMIT","ROLLBACK"].includes(m.text))
  record("NATIVE_TERMINAL_ACK",{pid,command:m.text});};
 client.connection.on("commandComplete",ack);
 client.query=(...args:any[])=>{
  const text=typeof args[0]==="string"?args[0]:args[0].text;
  const kind=/^(begin|commit|rollback)$/i.test(text)?text.toUpperCase():
   /sync_owner_state/i.test(text)&&/for update/i.test(text)?"OWNER_LOCK":
   /motorcycles/i.test(text)&&/for update/i.test(text)?"ROOT_LOCK":
   /insert into "?maintenance_records"?/i.test(text)?"MAINTENANCE_INSERT":
   /update "?sync_operations"?/i.test(text)?"RECEIPT_RESPONSE":
   text.includes("select health_private.publish_v9")?"PUBLICATION":null;
  const row=kind?{pid,kind,dispatchNs:process.hrtime.bigint().toString()}:null;
  if(row){commands.push(row);record("QUERY_DISPATCH",row);}
  const after=async(e:any,r:any)=>{
   if(row){Object.assign(row,{settleNs:process.hrtime.bigint().toString(),
    ...(e?{error:err(e)}:{command:r?.command})});record("QUERY_SETTLED",row);}
   if(!e&&client===lab.writer&&writerHook)await writerHook(text);
   if(e)throw e;return r;
  };
  if(typeof args.at(-1)==="function"){
   const cb=args.pop();return query(...args,(e:any,r:any)=>{after(e,r).then(x=>cb(null,x),x=>cb(x));});
  }
  return query(...args).then((r:any)=>after(null,r),(e:any)=>after(e,null));
 };
 restores.push(()=>{client.query=query;client.connection.off("commandComplete",ack);});
}
async function observe(label:string,ids=Array.from(pids)){
 const activity=(await lab.observer.query(`select pid,usename,application_name,state,backend_xid::text,
  xact_start::text,wait_event_type,wait_event,pg_blocking_pids(pid) blockers
  from pg_stat_activity where pid=any($1::int[]) order by pid`,[ids])).rows;
 const locks=(await lab.observer.query(`select pid,locktype,mode,granted,relation::int oid,
  relation::regclass::text relation,transactionid::text,virtualxid,virtualtransaction,page,tuple
  from pg_locks where pid=any($1::int[]) order by pid,locktype,mode,relation`,[ids])).rows;
 record("OBSERVATION",{label,activity,locks});return{activity,locks};
}
async function graph(label:string){
 const g=await native.graph(label);
 for(const table of ["sync_operations","sync_changes","audit_logs"])
  g[table]=(await lab.observer.query(
   `select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]'::jsonb) rows from ${table} t`)).rows[0].rows;
 record("INDEPENDENT_STATE",{label,state:g});return g;
}
async function writerBoundary(){
 const isolation=(await lab.writer.query("select current_setting('transaction_isolation') isolation")).rows[0].isolation;
 record("WRITER_TRANSACTION_ISOLATION",{pid:lab.backendPid(lab.writer),isolation});
 await observe("writer source and receipt settled before COMMIT",[lab.backendPid(lab.writer)]);
}
// Dispatch the unchanged real Express route handler, not a handwritten command.
// No listener/app boot; the synthetic identity represents this fixture's owner.
async function call(method:"get"|"post",body?:any){
 const path="/motorcycles/:motorcycleId/maintenance"+(method==="post"?"/complete":"");
 const layer=(maintenance.default as any).stack.find((l:any)=>l.route?.path===path&&l.route.methods[method]);
 if(!layer)throw Error("Actual maintenance route not found");
 return new Promise<any>((resolve,reject)=>{
  let status=200;
  const req:any={params:{motorcycleId:"bike"},query:{},body,
   log:{error:(data:any)=>record("APPLICATION_ERROR",{error:err(data.error)})}};
  const res:any={status:(s:number)=>{status=s;return res;},json:(data:any)=>{
   record("APPLICATION_RESPONSE",{method,status,code:data?.code??null});resolve({status,body:data});return res;
  }};
  Promise.resolve(layer.route.stack[0].handle(req,res,reject)).catch(reject);
 });
}
function gate(){
 let arrive!:()=>void,release!:()=>void,used=false;
 const reached=new Promise<void>(r=>arrive=r),released=new Promise<void>(r=>release=r);
 return{reached,release,async hold(){if(!used){used=true;arrive();await released;}}};
}
const healthOperation=()=>health.calculateAndPersist(lab.db,"bike","owner",{query:{}} as any)
 .then(value=>({value}),error=>({error:err(error)}));
function noVictim(){expect(commands.filter(c=>c.error?.code==="40P01")).toHaveLength(0);}
function assertWriter(g:any,response:any){
 expect(response.status,"actual maintenance completion must succeed").toBe(201);
 const added=g.maintenance_records.filter((r:any)=>r.completion_operation_id===request.operationId);
 expect(added).toHaveLength(1);
 expect(added[0]).toMatchObject({motorcycle_id:"bike",completed_mileage:1000,performed_work:"Native writer inspection",
  evidence_tier:"SELF_REPORTED",provenance:"SELF_REPORTED",verification:"owner_recorded",
  maintenance_rule_key:request.ruleKey,maintenance_event_key:request.eventKey});
 expect(g.maintenance_records).toHaveLength(before.maintenance_records.length+1);
 expect(g.maintenance_records.find((r:any)=>r.id==="service")).toEqual(before.maintenance_records[0]);
 expect(g.sync_operations.filter((r:any)=>r.operation_id===`maintenance-complete:bike:${request.operationId}`)).toHaveLength(1);
 expect(g.audit_logs.filter((r:any)=>r.action==="maintenance.completed")).toHaveLength(1);
 expect(g.sync_changes.filter((r:any)=>r.entity_type==="maintenance-record")).toHaveLength(1);
 for(const field of ["motorcycles","motorcycle_ownerships","motorcycle_history_events","rahal_users",
  "motorcycle_configurations","manufacturer_facts","motorcycle_sources","manufacturer_source_versions",
  "manufacturer_fact_conflicts","billing_subscriptions","billing_entitlements"])
  expect(g[field],"unchanged source/history "+field).toEqual(before[field]);
 return added[0];
}
function assertPublished(g:any){
 expect(frames).toHaveLength(1);
 expect(g.health_snapshots).toHaveLength(1);expect(g.health_category_results).toHaveLength(10);
 const f=frames[0],s=g.health_snapshots[0],v=f.result;
 expect(s).toMatchObject({id:f.snapshotId,motorcycle_id:"bike",ownership_epoch:"epoch",
  calculation_version:"9.0.0",input_fingerprint:f.fingerprint,overall_score:v.overallScore,
  overall_status:v.overallStatus,confidence:v.confidence,evidence_coverage:v.evidenceCoverage,
  warnings:v.warnings.slice(0,20),positive_factors:v.positiveFactors.slice(0,10),
  negative_factors:v.negativeFactors.slice(0,10),missing_evidence:v.missingEvidence.slice(0,20)});
 expect(new Date(s.calculated_at).toISOString()).toBe(T.toISOString());
 expect(g.health_category_results.map((c:any)=>c.category_id).sort()).toEqual(v.categories.map((c:any)=>c.id).sort());
 for(const c of g.health_category_results){
  const expected=v.categories.find((x:any)=>x.id===c.category_id);
  expect(c).toMatchObject({snapshot_id:s.id,score:expected.score,status:expected.status,
   confidence:expected.confidence,evidence_coverage:expected.evidenceCoverage,evidence_count:expected.evidenceCount,
   positive_factors:expected.positiveFactors.slice(0,10),negative_factors:expected.negativeFactors.slice(0,10),
   warnings:expected.warnings.slice(0,20),missing_evidence:expected.missingEvidence.slice(0,20)});
 }
}
beforeAll(async()=>{
 originalLog=console.log;console.log=(...args:any[])=>{
  if(args[0]==="CORRECTION_BOOTSTRAP"||args[0]==="CORRECTION_LEASE")return;originalLog(...args);
 };
 lab.pool.on("connect",track);await lab.start();track(lab.writer);
 key=(await lab.observer.query("select key from health_private.authority_key")).rows[0].key;
 const authority=createLocalAuthority(key);uninstall=authority.install(lab.pool);
 (lab.db as any).healthPrototypeBoundary={...authority.boundary,publish:async(tx:any,p:any)=>{
  frames.push({snapshotId:p.snapshotId,fingerprint:p.fingerprint,result:p.result});
  await authority.boundary.publish(tx,p);
 }};
 record("SETTINGS",{writer:(await lab.writer.query(`select current_user,pg_backend_pid() pid,
  current_setting('transaction_isolation') isolation,current_setting('lock_timeout') lock_timeout,
  current_setting('statement_timeout') statement_timeout,current_setting('idle_in_transaction_session_timeout') idle_timeout`)).rows[0],
  authority:"synthetic authenticated owner; actual owner/access/evidence checks remain",
  writerPath:"POST /motorcycles/:motorcycleId/maintenance/complete"});
});
beforeEach(async context=>{
 name=context.task.name;commands.length=0;outcomes.length=0;frames.length=0;
 vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(T);
 await lab.observer.query("truncate health_private.motorcycle_guard");await lab.reset();
 // The actual maintenance engine requires a complete applicability triple.
 // This is synthetic catalog setup before baseline, not an application write.
 await lab.observer.query("update motorcycle_configurations set variant='STANDARD',market='GLOBAL' where id='cfg'");
 const applicability={manufacturer:"M",model:"X",modelYear:2020,engineSize:"500",variant:"STANDARD",market:"GLOBAL",language:"en"};
 await lab.observer.query(`insert into motorcycle_sources(id,source_type,title,manufacturer,model,model_year,engine_size,variant,market,language,provenance_type,content_checksum,checksum_algorithm,status,verification_state,url)
  values('writer-source','OWNER_MANUAL','Synthetic manual','M','X',2020,'500','STANDARD','GLOBAL','en','URL_RETRIEVED',$1,'SHA256','ACTIVE','OFFICIAL_SOURCE','https://synthetic.invalid/manual')`,["a".repeat(64)]);
 await lab.observer.query(`insert into manufacturer_source_versions(id,source_id,version_number,content_checksum,checksum_algorithm,status,verification_state)
  values('writer-version','writer-source',1,$1,'SHA256','ACTIVE','OFFICIAL_SOURCE')`,["a".repeat(64)]);
 await lab.observer.query(`insert into manufacturer_facts(id,source_id,source_version_id,fact_type,applicability,value_json,verification_state,evidence_layer,evidence_level)
  values('writer-fact','writer-source','writer-version','maintenance_rule',$1,$2,'OFFICIAL_SOURCE','GENERAL','GENERAL')`,
  [JSON.stringify(applicability),JSON.stringify({schemaVersion:1,kind:"maintenance_rule",ruleKey:"writer-inspection",
   item:{key:"brake",label:"Brake inspection"},action:"inspect",
   interval:{mileageKm:5000,months:12,semantics:"mileage_or_time",resetPolicy:"theoretical_schedule",anchorDate:"2026-01-01T00:00:00.000Z"}})]);
 const overview=await call("get");expect(overview.status).toBe(200);
 const item=overview.body.items[0];expect(item).toBeTruthy();
 request={operationId:name.startsWith("A")?"writer-first":"health-first",ruleId:item.ruleId,ruleKey:item.ruleKey,
  eventKey:item.eventKey,expectedRevision:overview.body.motorcycle.revision,applicability:overview.body.applicability,
  completionMileage:1000,completionDate:"2026-10-27T09:00:00.000Z",performedWork:"Native writer inspection"};
 before=await graph("baseline after actual maintenance overview");commands.length=0;
 expect(before.health_snapshots).toHaveLength(0);expect(before.health_category_results).toHaveLength(0);
 writerHook=async text=>{
  if(/update "?sync_operations"?/i.test(text))
   await writerBoundary();
 };
 lab.setHook(async(text,_r,client)=>{
  if(/^begin$/i.test(text)){
   const isolation=(await client.query("select current_setting('transaction_isolation') isolation")).rows[0].isolation;
   record("HEALTH_TRANSACTION_ISOLATION",{pid:lab.backendPid(client),isolation});
   // Preserve virtual XID even when a NOWAIT rejection happens before assignment
   // of a permanent XID. This read-only observation does not force assignment.
   await observe("Health BEGIN boundary; correlate with following owner attempt",[lab.backendPid(client)]);
  }
 });
});
afterEach(async()=>{
 writerHook=undefined;lab.setHook(undefined);
 await lab.writer.query("ROLLBACK");
 record("OUTCOMES",{health:outcomes.map(summary),queryFailures:commands.filter(c=>c.error)});
 await graph("final independent state");
 const r=await observe("all recorded participants idle and unlocked");
 expect(r.activity.every(a=>a.state==="idle"&&!a.backend_xid&&!a.xact_start)).toBe(true);
 expect(r.locks).toHaveLength(0);vi.useRealTimers();
});
afterAll(async()=>{
 writerHook=undefined;lab.setHook(undefined);uninstall?.();delete (lab.db as any).healthPrototypeBoundary;
 lab.pool.off("connect",track);for(const restore of restores.reverse())restore();
 await lab.stop();key?.fill(0);console.log=originalLog;
 record("CLIENT_CLEANUP",{pids:Array.from(pids),poolTotal:lab.pool.totalCount,poolIdle:lab.pool.idleCount});
});

it("A actual maintenance writer first: Health NOWAIT rollback, writer commits source and receipt",async()=>{
 const barrier=gate();let writerWork:Promise<any>|undefined;
 writerHook=async text=>{if(/update "?sync_operations"?/i.test(text)){
  await writerBoundary();await barrier.hold();
 }};
 try{
  writerWork=call("post",request);await barrier.reached;
  const held=await observe("actual writer completed source/receipt writes, not committed");
  expect(held.activity.find(a=>a.pid===lab.backendPid(lab.writer))?.backend_xid).toBeTruthy();
  expect(held.locks).toEqual(expect.arrayContaining([
   expect.objectContaining({pid:lab.backendPid(lab.writer),relation:"maintenance_records",mode:"RowExclusiveLock",granted:true}),
   expect.objectContaining({pid:lab.backendPid(lab.writer),relation:"motorcycles",mode:"RowShareLock",granted:true}),
  ]));
  const result=await healthOperation();record("HEALTH_RESULT",{result,outcomes:outcomes.map(summary)});
  expect(result).toMatchObject({error:{code:"55P03"}});
  expect(outcomes.at(-1)).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED",disposition:"RELEASED_CLEAN"});
  const failed=await graph("Health rolled back while actual writer remains uncommitted");
  expect(failed).toEqual(before);
  record("RELEASE_WRITER",{healthRollbackAcknowledged:true});barrier.release();
  const response=await writerWork;const after=await graph("writer committed after Health rejection");
  assertWriter(after,response);expect(after.health_snapshots).toHaveLength(0);
  expect(after.health_category_results).toHaveLength(0);noVictim();
 }finally{barrier.release();if(writerWork)await writerWork;}
});

it("B actual Health publication first: writer waits on O, then commits without a reverse edge",async()=>{
 const beginHook=lab.hook,barrier=gate();
 lab.setHook(async(text,r,client)=>{
  await beginHook?.(text,r,client);
  if(text.includes("select health_private.publish_v9"))await barrier.hold();
 });
 const work=healthOperation();let writerWork:Promise<any>|undefined;
 try{
  await barrier.reached;const publisher=lab.trace.at(-1)!.pid;
  const established=await observe("actual Health publication completed and protected before writer");
  expect(established.activity.find(a=>a.pid===publisher)?.backend_xid).toBeTruthy();
  expect(established.locks).toEqual(expect.arrayContaining([
   expect.objectContaining({pid:publisher,relation:"health_snapshots",mode:"RowExclusiveLock",granted:true}),
  ]));
  writerWork=call("post",request);
  await lab.waitForBlock(lab.backendPid(lab.writer),publisher,"actual maintenance writer O -> Health");
  const wait=await observe("writer O wait before root/source writes");
  expect(wait.activity.find(a=>a.pid===publisher)?.blockers).toEqual([]);
  // Before the first successful row modification PostgreSQL may expose only a
  // virtual XID. Preserve that fact; the source/receipt hook records the later XID.
  expect(wait.locks).toEqual(expect.arrayContaining([
   expect.objectContaining({pid:lab.backendPid(lab.writer),locktype:"virtualxid",mode:"ExclusiveLock",granted:true}),
  ]));
  expect(commands.filter(c=>c.pid===lab.backendPid(lab.writer)&&c.kind==="ROOT_LOCK")).toHaveLength(0);
  expect(commands.filter(c=>c.pid===lab.backendPid(lab.writer)&&c.kind==="MAINTENANCE_INSERT")).toHaveLength(0);
  expect((await graph("writer blocked; neither uncommitted output nor source is visible"))).toEqual(before);
  record("RELEASE_HEALTH",{publisher});barrier.release();
  const response=await writerWork;const result=await work;
  record("HEALTH_RESULT",{result,outcomes:outcomes.map(summary)});
  expect(outcomes[0]).toMatchObject({kind:"COMMITTED",outcome:"COMMIT_CONFIRMED",disposition:"RELEASED_CLEAN"});
  if("error" in result){
   expect(result.error.code).toBe("55P03");
   expect(outcomes[1]).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED",disposition:"RELEASED_CLEAN"});
  }else expect(result.value).toBeTruthy();
  const after=await graph("publication and actual writer terminal state");
  assertWriter(after,response);assertPublished(after);noVictim();
 }finally{barrier.release();if(writerWork)await writerWork;await work;}
});
