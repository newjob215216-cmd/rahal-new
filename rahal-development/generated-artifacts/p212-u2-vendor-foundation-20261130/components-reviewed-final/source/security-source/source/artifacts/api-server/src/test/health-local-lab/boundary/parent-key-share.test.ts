// Disposable-local regression for the preserved root-tuple / owner-O cycle.
import {beforeAll,beforeEach,afterEach,afterAll,it,expect,vi} from "vitest";
import {sql} from "drizzle-orm";
import {drizzle} from "drizzle-orm/node-postgres";
import {randomUUID} from "node:crypto";
import * as lab from "../h4-local.fixture";
import * as e from "./native-evidence";
import {createLocalAuthority} from "./authority";
import {calculateHealth} from "../../../lib/healthEngine";
import {lockExistingHealthOwner} from "../../../lib/healthPublicationOwner";
vi.mock("@workspace/db",async()=>{const f=await import("../h4-local.fixture");
 return{db:f.db,pool:f.pool,runHealthTransaction:f.runHealthTransaction};});
vi.mock("../../../lib/authenticatedUser",()=>({authenticatedUserId:()=>"owner"}));
const route=await import("../../../routes/healthIntelligence");
const T=new Date("2026-10-27T10:01:00.123Z");
const op=()=>route.calculateAndPersist(lab.db,"bike","owner",{query:{}} as any);
const outcome=(p:PromiseLike<any>)=>Promise.resolve(p).then(value=>({value}),error=>({error:{name:error.name,code:error.code??error.cause?.code}}));
let authority:ReturnType<typeof createLocalAuthority>,uninstall:()=>void,key:Buffer;
// Captured authority stays in memory only. Logs contain sequence receipts, never
// signed payload/token/tag values or bound SQL parameters.
let last:undefined|{pid:number;values:any[]};
const restores:Array<()=>void>=[];
function track(client:any){
 restores.push(e.track(client));
 const query=client.query.bind(client);
 client.query=(...args:any[])=>{
  const text=typeof args[0]==="string"?args[0]:args[0].text;
  if(text.includes("select health_private.publish_v9")){
   const values=args[0]?.values??args[1];
   if(!Array.isArray(values)||values.length!==3)throw Error("Unexpected publication binding");
   last={pid:lab.backendPid(client),values};
  }
  return query(...args);
 };
 restores.push(()=>{client.query=query;});
}
beforeAll(async()=>{
 lab.pool.on("connect",track);await lab.start();
 restores.push(e.track(lab.writer));restores.push(e.track(lab.maintenance));
 key=(await lab.observer.query("select key from health_private.authority_key")).rows[0].key;
 authority=createLocalAuthority(key);uninstall=authority.install(lab.pool);
 (lab.db as any).healthPrototypeBoundary=authority.boundary;
 const foreignKeys=(await lab.observer.query(`select conname,confrelid::regclass::text as parent,
  pg_get_constraintdef(oid) as definition from pg_constraint
  where conrelid='health_snapshots'::regclass and contype='f'`)).rows;
 expect(foreignKeys.some(k=>k.parent==="motorcycles")).toBe(true);
 const definition=(await lab.observer.query("select pg_get_functiondef('health_private.publish_v9(text,text,bytea)'::regprocedure) as definition")).rows[0].definition;
 expect(definition).toContain("PERFORM health_private.lock_snapshot_parent(p->>'motorcycleId')");
 const helper=(await lab.observer.query("select pg_get_functiondef('health_private.lock_snapshot_parent(text)'::regprocedure) as definition")).rows[0].definition;
 expect(helper).toContain("FOR KEY SHARE NOWAIT");
 console.log("PARENT_INSTALLED",JSON.stringify({foreignKeys,definition,helper}));
});
beforeEach(async context=>{
 vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(T);e.commands.length=0;last=undefined;
 await lab.observer.query("truncate health_private.motorcycle_guard");await lab.reset();
 await lab.schemaState(context.task.name);await e.graph("before "+context.task.name);
});
afterEach(async context=>{
 lab.setHook(undefined);await e.terminal(lab.writer,"ROLLBACK","parent writer final idle");
 await e.terminal(lab.maintenance,"ROLLBACK","parent maintenance final idle");
 await e.graph("after "+context.task.name);last=undefined;vi.useRealTimers();
});
afterAll(async()=>{
 uninstall();delete (lab.db as any).healthPrototypeBoundary;lab.pool.off("connect",track);
 for(const restore of restores.reverse())restore();
 await lab.stop();key.fill(0);
});
async function idle(pid:number){
 const state=(await lab.observer.query("select pid,state,backend_xid::text,xact_start from pg_stat_activity where pid=$1",[pid])).rows[0];
 expect(state.state).toBe("idle");expect(state.xact_start).toBeNull();return state;
}
async function noOutput(){
 expect(await lab.state()).toMatchObject({mileage:"1000.000",snapshots:0,categories:0});
}
async function recovered(){
 const result=await op();expect(result).toBeTruthy();
 expect(await lab.state()).toMatchObject({mileage:"1000.000",snapshots:1,categories:10});
 console.log("PARENT_FRESH_OPERATION",JSON.stringify({succeeded:true,state:await lab.state()}));
}

it("PARENT Case A exact reverse-order prefix rejects NOWAIT before ordinary requests O",async()=>{
 // Diagnose the reserved privilege boundary without changing it. A row-lock
 // request requires UPDATE privilege even though it does not update the row.
 const grants=(await lab.observer.query(`select
  has_table_privilege('health_boundary_owner','public.motorcycles','SELECT') as can_select,
  has_table_privilege('health_boundary_owner','public.motorcycles','UPDATE') as can_update_table,
  has_any_column_privilege('health_boundary_owner','public.motorcycles','UPDATE') as can_update_any_column,
  p.prosecdef,p.proowner::regrole::text as function_owner,c.relacl
  from pg_proc p cross join pg_class c
  where p.oid='health_private.publish_v9(text,text,bytea)'::regprocedure
  and c.oid='public.motorcycles'::regclass`)).rows[0];
 await e.begin(lab.maintenance,"unchanged definer privilege diagnosis");
 await lab.maintenance.query("set local role health_boundary_owner");
 let permission:any;
 try{await lab.maintenance.query("select id from public.motorcycles where id='bike' for key share nowait");}
 catch(error:any){permission={code:error.code,message:error.message};}
 await e.terminal(lab.maintenance,"ROLLBACK","privilege diagnosis without any grant change");
 console.log("PARENT_PRIVILEGE_BLOCKER",JSON.stringify({grants,request:"FOR KEY SHARE NOWAIT",permission,
  noConflictingRootHolderYet:true,grantsUnchanged:true}));
 expect(permission).toMatchObject({code:"42501",message:"permission denied for table motorcycles"});
 const before=await e.graph("ordinary-first baseline");
 const ordinary=await e.begin(lab.writer,"same ordinary root tuple before O");
 await lab.writer.query("select id from motorcycles where id='bike' for update");
 await e.observe("verified ordinary root FOR UPDATE barrier",[ordinary.pid]);
 const result=await outcome(op());expect(result).toMatchObject({error:{code:"55P03"}});
 expect(last).toBeDefined();const attempt=last!,claims=JSON.parse(attempt.values[1]);
 const healthIdle=await idle(attempt.pid);
 const rollback=e.commands.find(c=>c.pid===attempt.pid&&c.text==="ROLLBACK"&&c.phase==="SETTLED");
 expect(rollback).toBeDefined();
 const failed=e.commands.find(c=>c.pid===attempt.pid&&c.text.includes("select health_private.publish_v9")&&c.phase==="REJECTED");
 expect(failed?.code).toBe("55P03");
 // Another backend's temporary-sequence last-value function returns NULL.
 // Obtain an exclusive checkout of the originating physical session and read
 // its public metadata receipt; do not reissue SETUP/PUBLISH authority.
 const checkouts:any[]=[];let consumed:string|undefined;
 try{
  for(let n=0;n<2;n++){
   const client=await lab.pool.connect();checkouts.push(client);
   if(lab.backendPid(client)===attempt.pid){
    const objects=(await client.query("select health_private.objects() as state")).rows[0].state;
    consumed=objects.publishValue;
    await e.begin(client,"actual failed route authority replay on exclusive checkout");
    await e.denied(client.query("select health_private.publish_v9($1,$2,$3)",attempt.values),"42501");
    await e.terminal(client,"ROLLBACK","old route authority cannot be reused");
    break;
   }
  }
 }finally{for(const client of checkouts)client.release();}
 expect(consumed).toBe(claims.publishTicket);
 await noOutput();
 const settled=await e.graph("Health rejected while ordinary still holds root");
 expect(settled).toEqual(before);
 // Unlike the historical forced-wait probe, O is requested only after the
 // Health rollback ACK. The NOWAIT failure removes its old FK wait edge.
 const lockO=await lab.writer.query("select owner_id from sync_owner_state where owner_id='owner' for update");
 expect(lockO.rowCount).toBe(1);
 const ownerCommand=e.commands.find(c=>c.pid===ordinary.pid&&c.text.includes("select owner_id")&&c.phase==="SETTLED")!;
 expect(rollback!.settledOrder).toBeLessThan(ownerCommand.order);
 await e.terminal(lab.writer,"COMMIT","ordinary finishes after Health rollback");
 expect(e.commands.some(c=>c.code==="40P01")).toBe(false);
 console.log("PARENT_ORDINARY_FIRST",JSON.stringify({ordinary,health:{pid:attempt.pid,xid:claims.xid},
  result,healthIdle,publishTicket:claims.publishTicket,consumed,rollback,
  rejectedBeforeOrdinaryReleased:true,noDeadlock:true,actualOldAuthorityReplay:"42501"}));
 await recovered();
});

it("PARENT Case B parent key-share before INSERT blocks ordinary root until Health commits",async()=>{
 const maintenance=await e.begin(lab.maintenance,"test-only pre-INSERT relation barrier");
 // SHARE allows the winner lookup's AccessShareLock, but blocks INSERT's
 // RowExclusiveLock. Thus a competing root waiter proves parent admission
 // happened before insertion (not merely as the INSERT's implicit FK check).
 await lab.maintenance.query("lock table health_snapshots in share mode");
 const work=outcome(op());let pending:Promise<any>|undefined;
 try{
  const health=await e.waitingHealth(maintenance.pid);
  const preInsert=await e.wait("Health after explicit parent admission before INSERT",health,maintenance.pid);
  expect(preInsert.locks.some(l=>l.pid===health&&!l.granted&&l.relation==="health_snapshots"&&l.mode==="RowExclusiveLock")).toBe(true);
  const ordinary=await e.begin(lab.writer,"ordinary conflicting root lock after parent admission");
  pending=lab.writer.query("select id from motorcycles where id='bike' for update");
  const parentWait=await e.wait("ordinary root FOR UPDATE waits for Health key-share",ordinary.pid,health);
  expect(parentWait.activity.find(a=>a.pid===ordinary.pid)?.blockers).toContain(health);
  await noOutput();
  await e.terminal(lab.maintenance,"COMMIT","release only the test relation barrier");
  expect((await pending).rowCount).toBe(1);
  // The independent consumer can already be using this same physical backend
  // in a new transaction. Finish that operation before asserting global idle.
  expect(await work).toHaveProperty("value");
  const healthIdle=await idle(health);
  expect(e.commands.some(c=>c.pid===health&&c.text==="COMMIT"&&c.phase==="SETTLED")).toBe(true);
  expect((await lab.writer.query("select owner_id from sync_owner_state where owner_id='owner' for update")).rowCount).toBe(1);
  await e.terminal(lab.writer,"COMMIT","ordinary finishes after Health terminal state");
  expect(e.commands.some(c=>c.code==="40P01")).toBe(false);
  expect(await lab.state()).toMatchObject({snapshots:1,categories:10});
  console.log("PARENT_PUBLICATION_FIRST",JSON.stringify({maintenance,health,ordinary,preInsert,parentWait,healthIdle,
   note:"server transaction is idle before ordinary requests O; client acknowledgment arrival order is not asserted"}));
 }finally{
  await lab.maintenance.query("rollback");if(pending)await pending;await lab.writer.query("rollback");await work;
 }
});

it("PARENT Case C complete immutable winner reuse does not require new parent FK admission",async()=>{
 await recovered();const before=await e.graph("complete winner before root conflict");
 const ordinary=await e.begin(lab.writer,"root held throughout winner reuse");
 await lab.writer.query("select id from motorcycles where id='bike' for update");
 await e.observe("root lock present during winner reuse",[ordinary.pid]);
 const result=await op();expect(result).toBeTruthy();
 const after=await e.graph("winner reused while root lock still held");
 expect(after).toEqual(before);
 const state=(await lab.observer.query("select state,backend_xid::text from pg_stat_activity where pid=$1",[ordinary.pid])).rows[0];
 expect(state.state).toBe("idle in transaction");
 await e.terminal(lab.writer,"COMMIT","root holder after reuse");
 console.log("PARENT_WINNER_REUSE",JSON.stringify({ordinary,state,snapshotUnchanged:true,categoriesUnchanged:true,
  skippedNewParentAdmission:"successful reuse under an independently held conflicting FOR UPDATE proves no unconditional parent NOWAIT request"}));
});

it("PARENT Case D NOWAIT consumes PUBLISH across savepoint and rollback; exact old authority rejects replay",async()=>{
 const before=await e.graph("replay baseline");
 const holder=await e.begin(lab.maintenance,"root conflict for signed publication");
 await lab.maintenance.query("select id from motorcycles where id='bike' for update");
 await authority.bootstrap(lab.writer as any);
 const publisher=await e.begin(lab.writer,"direct trusted publication replay probe");
 const tx=drizzle(lab.writer);await lockExistingHealthOwner(tx as any,"owner");
 const lease=await authority.open(tx,"bike");
 const frame={ownerId:"owner",motorcycleId:"bike",epoch:"epoch",epochStartedAt:"2020-01-01T00:00:00.000Z",
  epochStartedAtNative:"2020-01-01T00:00:00.000Z",snapshotId:randomUUID(),fingerprint:"a".repeat(64),
  asOf:T,authorizationAt:T,result:calculateHealth({asOf:T,currentMileage:1000,evidence:[]})};
 const payload=JSON.stringify(authority.envelope(frame)),signed=authority.issue(lease,payload,"PUBLISH",frame);
 const apply=()=>lab.writer.query("select health_private.publish_v9($1,$2,$3)",[payload,signed.token,signed.tag]);
 const objects=async()=>(await lab.writer.query("select health_private.objects() as state")).rows[0].state;
 const initial=await objects();await lab.writer.query("savepoint publish_attempt");
 await e.denied(apply(),"55P03");await lab.writer.query("rollback to savepoint publish_attempt");
 const afterFailure=await objects();
 expect(afterFailure.publishValue).toBe(lease.tickets.publishTicket);
 expect(BigInt(afterFailure.publishNext)).toBe(BigInt(lease.tickets.publishTicket)+1n);
 await e.denied(apply(),"42501");await lab.writer.query("rollback to savepoint publish_attempt");
 const afterReplay=await objects();
 expect(BigInt(afterReplay.publishValue)).toBe(BigInt(lease.tickets.publishTicket)+1n);
 const count=e.commands.length;
 await expect(authority.open(tx,"bike")).rejects.toThrow("Authority already created");
 expect(e.commands.length).toBe(count);
 await e.terminal(lab.writer,"ROLLBACK","failed publication lease disposed with rollback ACK");
 const afterRollback=await objects();expect(afterRollback.publishValue).toBe(afterReplay.publishValue);
 await noOutput();
 await e.terminal(lab.maintenance,"COMMIT","ordinary conflicting root released");
 expect(await e.graph("signed rejection and replay leave no changes")).toEqual(before);
 console.log("PARENT_ONESHOT",JSON.stringify({holder,publisher,publishTicket:lease.tickets.publishTicket,
  initial,afterFailure,afterReplay,afterRollback,firstSqlstate:"55P03",replaySqlstate:"42501",
  outcome:"ROLLBACK_CONFIRMED",unknown:false,sameLeaseReplacement:"rejected before dispatch"}));
 await recovered();
});
