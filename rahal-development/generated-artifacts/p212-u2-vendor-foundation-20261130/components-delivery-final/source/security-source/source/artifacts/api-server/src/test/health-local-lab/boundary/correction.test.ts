import {beforeAll,beforeEach,afterEach,afterAll,it,expect,vi} from "vitest";
import pg from "pg";
import {drizzle} from "drizzle-orm/node-postgres";
import * as lab from "../h4-local.fixture";
import {createLocalAuthority} from "./authority";
import {calculateHealth,HEALTH_CODE_CATALOG} from "../../../lib/healthEngine";
const T=new Date("2026-10-27T10:01:00.123Z");
let authority:ReturnType<typeof createLocalAuthority>,key:Buffer,uninstall:()=>void;
beforeAll(async()=>{
 await lab.start();key=(await lab.observer.query("select key from health_private.authority_key")).rows[0].key;
 authority=createLocalAuthority(key);uninstall=authority.install(lab.pool);
});
beforeEach(async()=>{
 vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(T);
 await lab.observer.query("truncate health_private.motorcycle_guard");await lab.reset();
});
afterEach(async()=>{lab.setHook(undefined);await lab.writer.query("rollback");vi.useRealTimers();});
afterAll(async()=>{uninstall();await lab.stop();key.fill(0);});
async function denied(operation:PromiseLike<any>,code:string){
 try{await operation;throw Error("Unexpected success");}catch(e:any){expect(e.code??e.cause?.code).toBe(code);}
}
function frame():any{return{ownerId:"owner",motorcycleId:"bike",epoch:"epoch",
 epochStartedAt:"2020-01-01T00:00:00.000Z",epochStartedAtNative:"2020-01-01T00:00:00.000Z",
 snapshotId:crypto.randomUUID(),fingerprint:"a".repeat(64),asOf:T,authorizationAt:T,
 result:calculateHealth({asOf:T,currentMileage:1000,evidence:[]})};}
async function state(){return(await lab.writer.query("select health_private.objects() as state")).rows[0].state;}
async function begin(activate=true){
 await authority.bootstrap(lab.writer as any);await lab.writer.query("begin");
 const tx=drizzle(lab.writer);
 const lease=activate?await authority.open(tx,"bike"):await authority.prepare(tx,"bike");
 return{tx,lease};
}
function signed(lease:any,p=frame()){
 const payload=JSON.stringify(p);
 return{payload,...authority.issue(lease,payload,"PUBLISH",{...p,expectedFingerprint:"a".repeat(64),asOf:T})};
}
const apply=(s:ReturnType<typeof signed>)=>lab.writer.query("select health_private.publish_v9($1,$2,$3)",[s.payload,s.token,s.tag]);
async function graph(){
 return(await lab.observer.query(`select jsonb_build_object(
 'snapshots',(select coalesce(jsonb_agg(to_jsonb(h) order by id),'[]') from health_snapshots h),
 'categories',(select coalesce(jsonb_agg(to_jsonb(c) order by id),'[]') from health_category_results c))::text as value`)).rows[0].value;
}
it("critical: rollback before SETUP cannot reset captured SETUP/PUBLISH tickets in the same XID",async()=>{
 await authority.bootstrap(lab.writer as any);
 const boot=await state();await lab.writer.query("begin; savepoint before_setup");
 const tx=drizzle(lab.writer),lease=await authority.prepare(tx,"bike"),s=signed(lease);
 await authority.activate(tx,lease);await apply(s);
 expect((await lab.writer.query("select count(*)::int n from health_category_results")).rows[0].n).toBe(10);
 const consumed=await state();
 await lab.writer.query("rollback to savepoint before_setup");
 const rolled=await state();
 expect(rolled.setupOid).toBe(boot.setupOid);expect(rolled.publishOid).toBe(boot.publishOid);
 expect(rolled.setupValue).toBe(consumed.setupValue);expect(rolled.publishValue).toBe(consumed.publishValue);
 await lab.writer.query("savepoint stale_setup");
 await denied(lab.writer.query("select health_private.setup($1,$2)",[lease.setup.token,lease.setup.tag]),"42501");
 await lab.writer.query("rollback to savepoint stale_setup; savepoint stale_publish");
 await denied(apply(s),"42501");await lab.writer.query("rollback to savepoint stale_publish");
 // Even a freshly signed PUBLISH cannot treat the stale setup receipt as valid.
 const forgedContinuation=signed(lease);await lab.writer.query("savepoint invalid_lease");
 await denied(apply(forgedContinuation),"42501");await lab.writer.query("rollback to savepoint invalid_lease");
 const after=await state();
 expect((await lab.writer.query("select health_private.identity() as identity")).rows[0].identity.xid).toBe(lease.identity.xid);
 expect(await lab.state()).toMatchObject({snapshots:0,categories:0});
 console.log("CORRECTION_PRE_SETUP_ATTACK",JSON.stringify({identity:lease.identity,lease:lease.lease,
  tickets:lease.tickets,boot,consumed,rolled,after,setupReplay:"42501",publishReplay:"42501",output:await lab.state()}));
 await lab.writer.query("rollback");
 const next=await begin();await apply(signed(next.lease));await lab.writer.query("commit");
 expect(await lab.state()).toMatchObject({snapshots:1,categories:10});
});

for(const statement of [
 "alter sequence pg_temp.health_setup_once restart with 1",
 "select setval('pg_temp.health_publish_once',1,false)",
 "drop sequence pg_temp.health_setup_once",
 "alter sequence pg_temp.health_publish_once owner to qual_app",
 "grant usage on sequence pg_temp.health_setup_once to qual_app",
 "drop table pg_temp.health_boot",
 "update pg_temp.health_context set lease='replacement'",
 "create temp sequence health_setup_once",
])it(`ordinary role cannot reset, replace or shadow bootstrap: ${statement}`,async()=>{
 await authority.bootstrap(lab.writer as any);const before=await state();
 await lab.writer.query("begin; savepoint probe");await denied(lab.writer.query(statement),"42501");
 await lab.writer.query("rollback to savepoint probe; rollback");
 expect(await state()).toEqual(before);
});

const malformed:Array<[string,(p:any)=>void]>=[
 ["non-string warning",p=>p.result.warnings=[{}]],
 ["non-string factor",p=>p.result.categories[0].positiveFactors=[5]],
 ["unknown factor code",p=>p.result.negativeFactors=["NOT_A_V9_CODE"]],
 ["warning array bound",p=>p.result.warnings=Array(21).fill("NO_MEANINGFUL_EVIDENCE")],
 ["incorrect decoded ownership start",p=>p.epochStartedAt="2021-01-01T00:00:00.000Z"],
 ["invalid status/score",p=>p.result.categories[0].status="GOOD"],
 ["invalid overall status/score",p=>p.result.overallStatus="EXCELLENT"],
 ["confidence outside canonical DB range",p=>p.result.confidence=101],
 ["negative evidence count",p=>p.result.categories[0].evidenceCount=-1],
 ["malformed evaluation time",p=>p.asOf="not-a-time"],
 ["missing evaluation time",p=>delete p.asOf],
 ["wrong signed evaluation instant",p=>{p.asOf="2026-10-27T10:02:00.123Z";p.result.calculatedAt=p.asOf;}],
 ["calculation time mismatch",p=>p.result.calculatedAt="2026-10-27T10:02:00.123Z"],
 ["fingerprint representation",p=>p.fingerprint="not-a-sha256"],
 ["different canonical fingerprint value",p=>p.fingerprint="b".repeat(64)],
];
for(const [label,mutate] of malformed)for(const reuse of [false,true]){
 it(`malformed payload rejected on ${reuse?"winner reuse":"insertion"}: ${label}`,async()=>{
  if(reuse){const first=await begin();await apply(signed(first.lease));await lab.writer.query("commit");}
  const before=await graph(),{lease}=await begin(),p=frame();mutate(p);
  const s=signed(lease,p);await lab.writer.query("savepoint malformed");
  await denied(apply(s),"22023");await lab.writer.query("rollback to savepoint malformed; savepoint stale");
  await denied(apply(s),"42501");await lab.writer.query("rollback");
  expect(await graph()).toBe(before);
 });
}
for(const [label,mutate] of [
 ["non-string warnings",(h:any,c:any[])=>{h.warnings=[{}];}],
 ["malformed factor",(h:any,c:any[])=>{c[0].positive_factors=[{"code":"NO_MEANINGFUL_EVIDENCE"}];}],
 ["wrong ownership start",(h:any,c:any[])=>{h.ownership_started_at="2021-01-01T00:00:00.000Z";}],
 ["status/score inconsistency",(h:any,c:any[])=>{c[0].status="GOOD";}],
 ["invalid evaluation time",(h:any,c:any[])=>{h.calculated_at="infinity";}],
] as Array<[string,(h:any,c:any[])=>void]>)it(`malformed schema-valid historical winner rejected unchanged: ${label}`,async()=>{
 const first=await begin();await apply(signed(first.lease));await lab.writer.query("commit");
 const original=JSON.parse(await graph()),h=original.snapshots[0],categories=original.categories;mutate(h,categories);
 await lab.observer.query("begin; select set_config('rahal.allow_health_snapshot_purge','on',true); delete from health_category_results; delete from health_snapshots");
 await lab.observer.query("insert into health_snapshots select * from jsonb_populate_record(null::health_snapshots,$1::jsonb)",[JSON.stringify(h)]);
 for(const c of categories)await lab.observer.query("insert into health_category_results select * from jsonb_populate_record(null::health_category_results,$1::jsonb)",[JSON.stringify(c)]);
 await lab.observer.query("commit");
 const before=await graph(),next=await begin(),s=signed(next.lease);await lab.writer.query("savepoint invalid_history");
 await denied(apply(s),"22023");await lab.writer.query("rollback to savepoint invalid_history; savepoint replay");
 await denied(apply(s),"42501");await lab.writer.query("rollback");expect(await graph()).toBe(before);
});
it("complete valid winner reuse keeps the original T and accepts category permutations",async()=>{
 const first=await begin(),p=frame();p.result.categories.reverse();
 await apply(signed(first.lease,p));await lab.writer.query("commit");const before=await graph();
 const next=await begin();await apply(signed(next.lease));await lab.writer.query("commit");
 expect(await graph()).toBe(before);
 expect(HEALTH_CODE_CATALOG).toHaveLength(12);
});

for(const boundary of ["bootstrap function","bootstrap COMMIT"]){
 it(`UNKNOWN ${boundary} acknowledgment withholds authority until independently confirmed disposal`,async()=>{
  const client=new pg.Client((lab.writer as any).connectionParameters);await client.connect();
  const pid=lab.backendPid(client),query=client.query.bind(client);
  (client as any).query=async(...args:any[])=>{
   const result=await (query as any)(...args);
   if(boundary==="bootstrap COMMIT"?args[0]==="COMMIT":String(args[0]).includes("health_private.bootstrap("))
    throw Error("injected unknown acknowledgment");
   return result;
  };
  await denied(authority.bootstrap(client as any),"BOOTSTRAP_UNKNOWN");
  await expect(authority.bootstrap(client as any)).rejects.toThrow("Uncertain");
  const observed=(await lab.observer.query("select pid,state,backend_xid::text from pg_stat_activity where pid=$1",[pid])).rows;
  await client.end();
  let absent=false;
  for(let n=0;n<100;n++){
   let exists=true;try{process.kill(pid,0);}catch{exists=false;}
   if(!exists&&!(await lab.observer.query("select pid from pg_stat_activity where pid=$1",[pid])).rowCount){absent=true;break;}
   await new Promise(r=>setTimeout(r,10));
  }
  expect(absent).toBe(true);
  console.log("CORRECTION_UNKNOWN_BOOTSTRAP",JSON.stringify({boundary,pid,outcome:"UNKNOWN",observed,sessionAndProcessAbsent:absent}));
 });
}
it("UNKNOWN reservation acknowledgment burns tickets and forbids replacement authority on that lease",async()=>{
 await authority.bootstrap(lab.writer as any);const before=await state();await lab.writer.query("begin");
 const query=lab.writer.query.bind(lab.writer),tx=drizzle(lab.writer);
 (lab.writer as any).query=async(...args:any[])=>{
  const result=await(query as any)(...args);
  const text=typeof args[0]==="string"?args[0]:args[0].text;
  if(text.includes("health_private.reserve("))throw Error("injected ticket ACK loss");
  return result;
 };
 try{await expect(authority.prepare(tx,"bike")).rejects.toThrow("Local authority");}
 finally{lab.writer.query=query as any;}
 await expect(authority.prepare(tx,"bike")).rejects.toThrow("already created");
 await lab.writer.query("rollback");const after=await state();
 expect(BigInt(after.setupValue)).toBeGreaterThanOrEqual(BigInt(before.setupValue));
 expect(after.setupOid).toBe(before.setupOid);expect((await lab.state()).snapshots).toBe(0);
 console.log("CORRECTION_UNKNOWN_TICKET",JSON.stringify({outcome:"UNKNOWN",before,after}));
});
