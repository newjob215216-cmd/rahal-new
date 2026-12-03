import {beforeAll,beforeEach,afterEach,afterAll,it,expect,vi} from "vitest";
import {sql} from "drizzle-orm";
import {drizzle} from "drizzle-orm/node-postgres";
import {createHash,randomUUID} from "node:crypto";
import * as lab from "../h4-local.fixture";
import {createLocalAuthority} from "./authority";
import {calculateHealth,HEALTH_CATEGORIES} from "../../../lib/healthEngine";
import {lockExistingHealthOwner} from "../../../lib/healthPublicationOwner";
import {purgeHealthOutput} from "../../../lib/healthPurgeCompatibility";
vi.mock("@workspace/db",async()=>{const f=await import("../h4-local.fixture");
 return{db:f.db,pool:f.pool,runHealthTransaction:f.runHealthTransaction};});
vi.mock("../../../lib/authenticatedUser",()=>({authenticatedUserId:()=>"owner"}));
const route=await import("../../../routes/healthIntelligence");
const T=new Date("2026-10-27T10:01:00.123Z");
let authority:ReturnType<typeof createLocalAuthority>;
let keyMaterial:Buffer;
let uninstall:()=>void;
const op=()=>route.calculateAndPersist(lab.db,"bike","owner",{query:{}} as any);
beforeAll(async()=>{
 await lab.start();
 keyMaterial=(await lab.observer.query("select key from health_private.authority_key")).rows[0].key;
 authority=createLocalAuthority(keyMaterial);
 uninstall=authority.install(lab.pool);
 (lab.db as any).healthPrototypeBoundary=authority.boundary;
});
beforeEach(async context=>{
 vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(T);
 await lab.observer.query("truncate health_private.motorcycle_guard");
 await lab.reset();
 await lab.schemaState(context.task.name);
});
afterEach(async()=>{
 lab.setHook(undefined);vi.useRealTimers();await lab.writer.query("rollback");await lab.maintenance.query("rollback");
});
afterAll(async()=>{
 uninstall();await lab.stop();keyMaterial.fill(0);delete (lab.db as any).healthPrototypeBoundary;
 console.log("BOUNDARY_ISSUER_DISPOSAL",JSON.stringify({keyBufferZeroed:keyMaterial.every(b=>b===0)}));
});
function deferred(){let resolve!:()=>void;const promise=new Promise<void>(r=>resolve=r);return{promise,resolve};}
async function code(p:Promise<any>,wanted:string){try{await p;throw Error("Unexpected success");}catch(e:any){expect(e.code).toBe(wanted);}}
async function sourceProbe(statement:string,wanted="55P03"){
 const before=(await lab.observer.query("select current_mileage from motorcycles where id='bike'")).rows[0];
 await code(lab.writer.query(statement),wanted);
 console.log("BOUNDARY_REJECTION",JSON.stringify({statement,sqlstate:wanted,before,
  after:(await lab.observer.query("select current_mileage from motorcycles where id='bike'")).rows[0]}));
}
async function rawLease(){
  await authority.bootstrap(lab.writer as any);
 await lab.writer.query("begin");
 const tx=drizzle(lab.writer),lease=await authority.open(tx,"bike");
 return{tx,lease};
}
function frame(){
 return{ownerId:"owner",motorcycleId:"bike",epoch:"epoch",epochStartedAt:"2020-01-01T00:00:00.000Z",
  epochStartedAtNative:"2020-01-01T00:00:00.000Z",
   snapshotId:randomUUID(),fingerprint:"a".repeat(64),asOf:T,authorizationAt:T,
  result:calculateHealth({asOf:T,currentMileage:1000,evidence:[]})};
}
function signed(lease:any,p=frame(),purpose="PUBLISH"){
 const payload=JSON.stringify(authority.envelope(p));
 return{payload,...authority.issue(lease,payload,purpose,p)};
}
const apply=(s:ReturnType<typeof signed>)=>lab.writer.query("select health_private.publish_v9($1,$2,$3)",[s.payload,s.token,s.tag]);

it("L11/L12 real route normal publication and complete immutable winner reuse",async()=>{
 const first=await op();expect(first.categories.map((c:any)=>c.id).sort()).toEqual([...HEALTH_CATEGORIES].sort());
 expect(first.calculationVersion).toBe("9.0.0");expect(await op()).toEqual(first);
 expect(await lab.state()).toMatchObject({snapshots:1,categories:10});
});

for(const [label,statement] of [
 ["root update","update motorcycles set current_mileage=4444 where id='bike'"],
 ["maintenance insert","insert into maintenance_records(id,motorcycle_id,completed_mileage,completed_at) values('added','bike',1234,now())"],
 ["maintenance delete","delete from maintenance_records where id='service'"],
 ["history insert","insert into motorcycle_history_events(id,motorcycle_id,event_type,event_at,title,provenance) values('h','bike','DAMAGE',now(),'synthetic','OWNER_REPORTED')"],
 ["configuration update","update motorcycle_configurations set model='other' where id='cfg'"],
 ["membership update","update motorcycles set garage_access_type='SUBSCRIPTION_ONLY' where id='bike'"],
 ["ownership update","update motorcycle_ownerships set started_at=now() where id='epoch'"],
] as const)it(`L11 publication first: direct ${label} cannot pass DB guard`,async()=>{
 const paused=deferred(),release=deferred();
 lab.setHook(async text=>{if(text.includes("select health_private.publish_v9")){paused.resolve();await release.promise;}});
 const work=op();await paused.promise;
 const trace=lab.trace.length;
 await sourceProbe(statement);
 expect(lab.trace).toHaveLength(trace);
 release.resolve();await work;
 expect(await lab.state()).toMatchObject({snapshots:1,categories:10,mileage:"1000.000"});
});

it("L11 writer first: actual M lock forces publication abort; writer commits then new operation succeeds",async()=>{
 await lab.writer.query("begin; update motorcycles set current_mileage=2222 where id='bike'");
 await expect(op()).rejects.toThrow();
 expect((await lab.state()).snapshots).toBe(0);
 const locks=(await lab.observer.query("select pid,locktype,mode,granted,relation::regclass::text from pg_locks where pid=$1",[lab.backendPid(lab.writer)])).rows;
 console.log("BOUNDARY_WRITER_FIRST",JSON.stringify({writer:lab.backendPid(lab.writer),locks}));
 await lab.writer.query("commit");await op();
 expect(await lab.state()).toMatchObject({snapshots:1,categories:10,mileage:"2222.000"});
});

it("L11 same transaction post-witness mutation invalidates authority; nothing published",async()=>{
 const {lease}=await rawLease(),s=signed(lease);
 await lab.writer.query("update motorcycles set current_mileage=3333 where id='bike'; savepoint probe");
 await code(apply(s),"42501");await lab.writer.query("rollback");
 expect(await lab.state()).toMatchObject({snapshots:0,categories:0,mileage:"1000.000"});
});

it("L11 root initializes guard, missing guard refuses implicit repair",async()=>{
 await lab.observer.query("delete from health_private.motorcycle_guard where motorcycle_id='bike'");
 await expect(op()).rejects.toThrow();
 expect((await lab.observer.query("select count(*)::int n from health_private.motorcycle_guard")).rows[0].n).toBe(0);
 await lab.writer.query(`insert into motorcycles(id,owner_id,configuration_id,manufacturer,model,model_year,engine_size,current_mileage,garage_access_type,rahal_motorcycle_id)
 values('bike2','owner','cfg','M','X',2020,'500',1000,'OWNED','RAHAL-MC-00000000000000000000000000000002')`);
 expect((await lab.observer.query("select revision from health_private.motorcycle_guard where motorcycle_id='bike2'")).rowCount).toBe(1);
});

it("L11 reparenting covers old/new M; failed multi-motorcycle mutation leaves no partial effects",async()=>{
 await lab.writer.query(`insert into motorcycles(id,owner_id,configuration_id,manufacturer,model,model_year,engine_size,current_mileage,garage_access_type,rahal_motorcycle_id)
 values('bike2','owner','cfg','M','X',2020,'500',1000,'OWNED','RAHAL-MC-00000000000000000000000000000002')`);
 await lab.writer.query("begin; select health_private.acquire(array['bike2'])");
 const r=await lab.runHealthTransaction(async tx=>{
  await tx.execute(sql`update motorcycles set current_mileage=1111 where id='bike'`);
  await tx.execute(sql`update maintenance_records set motorcycle_id='bike2' where id='service'`);
 });
 expect(r.kind).toBe("ROLLED_BACK");await lab.writer.query("rollback");
 expect((await lab.state()).mileage).toBe("1000.000");
 expect((await lab.observer.query("select motorcycle_id from maintenance_records where id='service'")).rows[0].motorcycle_id).toBe("bike");
 await lab.writer.query("update maintenance_records set motorcycle_id='bike2' where id='service'");
 expect((await lab.observer.query("select motorcycle_id from maintenance_records where id='service'")).rows[0].motorcycle_id).toBe("bike2");
});

for(const statement of [
 "insert into health_snapshots(id) values('fabricated')",
 "insert into health_category_results(id) values('fabricated')",
 "update health_category_results set score=0",
 "delete from health_category_results",
 "truncate health_category_results",
 "select set_config('rahal.allow_health_snapshot_purge','on',false); delete from health_snapshots",
 "update health_private.motorcycle_guard set revision=0",
 "select health_private.guard(array['bike'],true,true)",
 "select * from health_private.authority_key",
 "set role health_boundary_owner",
 "set session authorization lab_admin",
 "set session_replication_role='replica'",
 "alter table motorcycles disable trigger health_source_guard",
])it(`L12 ordinary denial: ${statement}`,async()=>{
 await code(lab.writer.query(statement),"42501");
 expect((await lab.state()).snapshots).toBe(0);
});

for(const attack of ["signature","payload","target","backend","xid","database","epoch","purpose","missing category","duplicate category"]){
 it(`L12 reject ${attack} without partial output`,async()=>{
  const {lease}=await rawLease(),p=frame();let chosen=lease,purpose="PUBLISH";
  if(["target","backend","xid","database"].includes(attack))chosen={...lease,identity:{...lease.identity,[attack]:"wrong"}};
  if(attack==="epoch")p.epoch="wrong";
  if(attack==="purpose")purpose="PURGE";
  if(attack==="missing category")p.result.categories.pop();
  if(attack==="duplicate category")p.result.categories[0]=p.result.categories[1];
  const s=signed(chosen,p,purpose);
  if(attack==="signature")s.tag=Buffer.alloc(32);
  if(attack==="payload")s.payload=s.payload+" ";
  await code(apply(s),attack.includes("category")?"22023":"42501");
  await lab.writer.query("rollback");expect(await lab.state()).toMatchObject({snapshots:0,categories:0});
 });
}

it("L12 one-shot remains spent across savepoint rollback, cannot reset in same XID",async()=>{
 const {lease}=await rawLease(),s=signed(lease);
 await lab.writer.query("savepoint before_apply");await apply(s);
 await lab.writer.query("rollback to savepoint before_apply");
 expect((await lab.state()).snapshots).toBe(0);
 await code(apply(s),"42501");
 await lab.writer.query("rollback");
 expect(await lab.state()).toMatchObject({snapshots:0,categories:0});
});

it("L12 delayed replay in another transaction or backend cannot reuse authority",async()=>{
 const {lease}=await rawLease(),s=signed(lease);await apply(s);await lab.writer.query("commit");
 await code(apply(s),"42501");
 await code(lab.pool.query("select health_private.publish_v9($1,$2,$3)",[s.payload,s.token,s.tag]),"42501");
 expect(await lab.state()).toMatchObject({snapshots:1,categories:10});
});

it("L12 concurrent different-backend replay denied while original lease is active",async()=>{
 const {lease}=await rawLease(),s=signed(lease);
 await code(lab.pool.query("select health_private.publish_v9($1,$2,$3)",[s.payload,s.token,s.tag]),"42501");
 await apply(s);await lab.writer.query("commit");
 expect(await lab.state()).toMatchObject({snapshots:1,categories:10});
});

for(const failCategory of ["brakes","maintenance"])it(`L12 injected category failure at ${failCategory} rolls back snapshot and preceding categories`,async()=>{
 await lab.observer.query(`create function public.boundary_fault() returns trigger language plpgsql as $$
 begin if NEW.category_id='${failCategory}' then raise exception 'injected fault'; end if; return NEW; end $$;
 create trigger boundary_fault before insert on health_category_results for each row execute function public.boundary_fault()`);
 try{await expect(op()).rejects.toThrow();expect(await lab.state()).toMatchObject({snapshots:0,categories:0});}
 finally{await lab.observer.query("drop trigger boundary_fault on health_category_results; drop function public.boundary_fault()");}
});

it("L12 incomplete historical winner denied, never repaired",async()=>{
 const p=frame();await lab.observer.query(`insert into health_snapshots(id,motorcycle_id,ownership_epoch,ownership_started_at,calculation_version,input_fingerprint,calculated_at,overall_status,evidence_coverage,confidence)
 values('incomplete','bike','epoch','2020-01-01','9.0.0',$1,$2,'INSUFFICIENT_EVIDENCE',0,0)`,[p.fingerprint,T]);
 const {lease}=await rawLease();await code(apply(signed(lease,p)),"22023");
 await lab.writer.query("rollback");
 expect(await lab.state()).toMatchObject({snapshots:1,categories:0});
});

for(const reason of ["EXPLICIT","EXPIRED"] as const)it(`L12 authenticated ${reason} Health-only purge, no B1/B2 changes`,async()=>{
 await op();await lab.writer.query("update motorcycles set deleted_at='2026-10-01',purge_at='2026-10-02' where id='bike'");
 const result=await lab.runHealthTransaction(async tx=>{
  await lockExistingHealthOwner(tx,"owner");
  await purgeHealthOutput(tx,{db:lab.db},"bike","owner",reason,T);
 });
 expect(result.kind).toBe("COMMITTED");
 expect(await lab.state()).toMatchObject({snapshots:0,categories:0});
 expect((await lab.observer.query("select count(*)::int n from maintenance_records")).rows[0].n).toBe(1);
});

it("L12 effective role, inheritance, ownership, trigger and function privilege evidence",async()=>{
 const roles=(await lab.observer.query(`select rolname,rolsuper,rolinherit,rolcreaterole,rolcanlogin,rolbypassrls
 from pg_roles where rolname in('qual_app','health_boundary_owner','lab_admin')`)).rows;
 const memberships=(await lab.observer.query(`select r.rolname role,m.rolname member from pg_auth_members a
 join pg_roles r on r.oid=a.roleid join pg_roles m on m.oid=a.member`)).rows;
 const functions=(await lab.observer.query(`select p.proname,p.prosecdef,p.proconfig,p.proacl,
 r.rolname as owner,has_function_privilege('qual_app',p.oid,'EXECUTE') callable
 from pg_proc p join pg_roles r on r.oid=p.proowner where p.pronamespace='health_private'::regnamespace order by p.proname`)).rows;
 const tables=(await lab.observer.query(`select c.relname,r.rolname as owner,c.relacl,
 has_table_privilege('qual_app',c.oid,'INSERT') ins,has_table_privilege('qual_app',c.oid,'DELETE') del,
 has_table_privilege('qual_app',c.oid,'TRUNCATE') trunc from pg_class c join pg_roles r on r.oid=c.relowner
 where c.oid in('health_snapshots'::regclass,'health_category_results'::regclass)`)).rows;
 const defaults=(await lab.observer.query("select defaclrole::regrole::text,defaclnamespace::regnamespace::text,defaclobjtype,defaclacl from pg_default_acl")).rows;
 expect(roles.find(r=>r.rolname==="health_boundary_owner")).toMatchObject({rolsuper:false,rolcanlogin:false,rolbypassrls:false});
 expect(memberships.some(r=>r.member==="qual_app"&&r.role==="health_boundary_owner")).toBe(false);
 expect(tables.every(t=>!t.ins&&!t.del&&!t.trunc&&t.owner!=="qual_app")).toBe(true);
  expect(functions.filter(f=>f.callable).map(f=>f.proname).sort()).toEqual(["acquire","bootstrap","identity","objects","publish_v9","purge_v9","reserve","setup"]);
 expect(functions.filter(f=>f.proname==="lock_snapshot_parent")).toHaveLength(1);
 expect(functions.every(f=>f.prosecdef&&f.owner===(f.proname==="lock_snapshot_parent"?
  "health_parent_lock_owner":"health_boundary_owner"))).toBe(true);
 expect(functions.find(f=>f.proname==="lock_snapshot_parent").callable).toBe(false);
 console.log("BOUNDARY_PRIVILEGES",JSON.stringify({roles,memberships,functions,tables,defaults}));
});

for(const [label,statement] of [
 ["source relationship","update motorcycle_sources set model='Changed' where id='cs'"],
 ["version population","update manufacturer_source_versions set status='SUPERSEDED' where id='cv'"],
 ["fact population","delete from manufacturer_facts where id='cf1'"],
 ["fact insert","insert into manufacturer_facts(id,source_id,source_version_id,fact_type,applicability,value_json,evidence_layer,evidence_level) select 'cf3','cs','cv','maintenance_interval',applicability,'{}','GENERAL','GENERAL' from manufacturer_facts where id='cf1'"],
 ["conflict relationship","update manufacturer_fact_conflicts set status='ACKNOWLEDGED' where id='cc'"],
 ["billing grant","insert into billing_subscriptions(id,user_id,status,current_period_ends_at,provider,provider_subscription_id,product_id,provider_event_time) values('sub','owner','ACTIVE','2026-10-28','MOCK','synthetic-sub','rahal_plus_monthly',now())"],
 ["entitlement population","insert into billing_entitlements(id,user_id,kind,quantity,source_type,source_id) values('ent','owner','purchased_garage_slots',1,'PURCHASE','synthetic-purchase')"],
] as const)it(`L11 global catalog/authority enforcement: ${label}`,async()=>{
 await lab.observer.query(`insert into motorcycle_sources(id,source_type,title,manufacturer,model,model_year,engine_size,variant,market,language)
  values('cs','OWNER_MANUAL','Synthetic','M','NotApplicable',2020,'500','UNKNOWN','UNKNOWN','en');
 insert into manufacturer_source_versions(id,source_id,version_number,content_checksum) values('cv','cs',1,repeat('a',64));
 insert into manufacturer_facts(id,source_id,source_version_id,fact_type,applicability,value_json,evidence_layer,evidence_level)
  values('cf1','cs','cv','maintenance_interval','{"manufacturer":"M","model":"NotApplicable","modelYear":2020,"engineSize":"500","variant":"UNKNOWN","market":"UNKNOWN","language":"en"}','{}','GENERAL','GENERAL'),
        ('cf2','cs','cv','maintenance_interval','{"manufacturer":"M","model":"NotApplicable","modelYear":2020,"engineSize":"500","variant":"UNKNOWN","market":"UNKNOWN","language":"en"}','{}','GENERAL','GENERAL');
 insert into manufacturer_fact_conflicts(id,fact_id,conflicting_fact_id) values('cc','cf1','cf2')`);
 const paused=deferred(),release=deferred();
 lab.setHook(async text=>{if(text.includes("select health_private.publish_v9")){paused.resolve();await release.promise;}});
 const work=op();await paused.promise;
 try{await sourceProbe(statement);release.resolve();await work;}
 finally{release.resolve();await work.catch(()=>{});}
 expect(await lab.state()).toMatchObject({snapshots:1,categories:10});
});

it("L12 setup cannot reinitialize same XID and ordinary TEMP shadowing is denied",async()=>{
 const {lease}=await rawLease();
 for(const statement of ["create temp sequence health_once","create temp table health_context(x text)"]){
  await lab.writer.query("savepoint denied");await code(lab.writer.query(statement),"42501");
  await lab.writer.query("rollback to savepoint denied");
 }
 const token=authority.issue(lease,"","SETUP",frame());
 await lab.writer.query("savepoint denied");
 await code(lab.writer.query("select health_private.setup($1,$2)",[token.token,token.tag]),"42501");
 await lab.writer.query("rollback to savepoint denied");
 await code(apply(signed(lease)),"42501");await lab.writer.query("rollback");
 expect((await lab.state()).snapshots).toBe(0);
});

it("L12 full rollback invalidates old authority; a separate newly admitted lease works",async()=>{
 const first=await rawLease(),s=signed(first.lease);await apply(s);await lab.writer.query("rollback");
 await code(apply(s),"42501");
 const next=await rawLease();await apply(signed(next.lease));await lab.writer.query("commit");
 expect(await lab.state()).toMatchObject({snapshots:1,categories:10});
});

it("L12 malformed complete historical winner rejected without mutation",async()=>{
 const first=await rawLease(),p=frame();await apply(signed(first.lease,p));await lab.writer.query("commit");
 await lab.observer.query(`select set_config('rahal.allow_health_snapshot_purge','on',false);
 delete from health_category_results where category_id='brakes';
 insert into health_category_results(id,snapshot_id,category_id,status,confidence,evidence_coverage)
 select 'malformed',id,'brakes','MALFORMED',0,0 from health_snapshots`);
 const next=await rawLease();await code(apply(signed(next.lease,p)),"22023");await lab.writer.query("rollback");
 expect((await lab.observer.query("select status from health_category_results where category_id='brakes'")).rows[0].status).toBe("MALFORMED");
});

it("L12 legacy zero-epoch Health purge preserves owner/deleted-target authority",async()=>{
 await op();await lab.writer.query("update motorcycles set deleted_at='2026-10-01',purge_at='2026-10-02' where id='bike'; delete from motorcycle_ownerships where id='epoch'");
 const r=await lab.runHealthTransaction(tx=>purgeHealthOutput(tx,{db:lab.db},"bike","owner","EXPLICIT",T));
 expect(r.kind).toBe("COMMITTED");expect((await lab.state()).snapshots).toBe(0);
});

it("native microsecond epoch authority is checked without changing the frozen V9 decoder/fingerprint",async()=>{
 await lab.writer.query("update motorcycle_ownerships set started_at='2020-01-01 00:00:00.123456+00' where id='epoch'");
 const raw=(await lab.writer.query("select started_at::text as value from motorcycle_ownerships where id='epoch'")).rows[0].value;
 const stringify=JSON.stringify,inputs:Array<{startedAt:unknown;fingerprint:string}>=[];
 const spy=vi.spyOn(JSON,"stringify").mockImplementation((value:any,replacer?:any,space?:any)=>{
  const encoded=stringify(value,replacer,space);
  if(value?.ownership&&value?.safeEvidence&&value?.utcTimeBucket){
   inputs.push({startedAt:value.ownership.startedAt,fingerprint:createHash("sha256").update(encoded).digest("hex")});
  }
  return encoded;
 });
 const graph=async()=>(await lab.observer.query(`select jsonb_build_object(
  'snapshots',(select jsonb_agg(to_jsonb(h) order by id) from health_snapshots h),
  'categories',(select jsonb_agg(to_jsonb(c) order by category_id) from health_category_results c))::text as value`)).rows[0].value;
 try{
  await op();
  expect((await lab.observer.query("select to_char(started_at at time zone 'UTC','YYYY-MM-DD HH24:MI:SS.US') as value from motorcycle_ownerships where id='epoch'")).rows[0].value)
   .toBe("2020-01-01 00:00:00.123456");
  expect((await lab.observer.query("select to_char(ownership_started_at at time zone 'UTC','YYYY-MM-DD HH24:MI:SS.US') as value from health_snapshots")).rows[0].value)
   .toBe("2020-01-01 00:00:00.123456");
  expect(await lab.state()).toMatchObject({snapshots:1,categories:10});
  expect((await lab.observer.query("select category_id from health_category_results order by category_id")).rows.map(r=>r.category_id))
   .toEqual([...HEALTH_CATEGORIES].sort());
  const before=await graph(),fingerprint=JSON.parse(before).snapshots[0].input_fingerprint;
  expect(inputs.length).toBeGreaterThanOrEqual(2);
  expect(inputs.every(input=>typeof input.startedAt==="string"&&input.startedAt===raw&&input.fingerprint===fingerprint)).toBe(true);
  await op();
  expect(await graph()).toBe(before);
  expect(inputs.length).toBeGreaterThanOrEqual(4);
  expect(inputs.every(input=>input.startedAt===raw&&input.fingerprint===fingerprint)).toBe(true);
  console.log("MICROSECOND_EPOCH_PRESERVED",stringify({source:raw,stored:"2020-01-01 00:00:00.123456",
   fingerprint,incomingPublication:"accepted",storedWinnerValidation:"accepted",reuseUnchanged:true,fingerprintInputs:inputs.length}));
 }finally{spy.mockRestore();}
});

it("L12 purge denies active target and not-yet-expired retention without deleting output",async()=>{
 await op();
 let r=await lab.runHealthTransaction(tx=>purgeHealthOutput(tx,{db:lab.db},"bike","owner","EXPLICIT",T));
 expect(r.kind).toBe("ROLLED_BACK");
 await lab.writer.query("update motorcycles set deleted_at='2026-10-01',purge_at='2026-12-01' where id='bike'");
 r=await lab.runHealthTransaction(tx=>purgeHealthOutput(tx,{db:lab.db},"bike","owner","EXPIRED",T));
 expect(r.kind).toBe("ROLLED_BACK");expect(await lab.state()).toMatchObject({snapshots:1,categories:10});
});
