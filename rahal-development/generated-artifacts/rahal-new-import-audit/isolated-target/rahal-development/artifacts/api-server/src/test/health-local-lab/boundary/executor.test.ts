import {beforeAll,beforeEach,afterEach,afterAll,it,expect} from "vitest";
import {sql} from "drizzle-orm";
import {eq} from "drizzle-orm";
import {motorcyclesTable,syncOperationsTable} from "../../../../../../lib/db/src/schema/rahal";
import {HealthQueryAdmissionError} from "../../../../../../lib/db/src/healthTransactionDisposition";
import {createD1TransactionExecutor} from "../../../../../../lib/db/src/transactionDisposition";
import * as lab from "../h4-local.fixture";
beforeAll(lab.start);
beforeEach(lab.reset);
afterEach(()=>lab.setHook(undefined));
afterAll(lab.stop);
function deferred(){let resolve!:()=>void;const promise=new Promise<void>(r=>resolve=r);return{promise,resolve};}
async function until(f:()=>boolean){for(let i=0;i<300&&!f();i++)await new Promise(r=>setTimeout(r,5));expect(f()).toBe(true);}
for(const kind of ["COMMIT","ROLLBACK"]){
 it(`L19 retained object and extracted method reject after ${kind}, no driver call or mutation`,async()=>{
  let held:any,execute:any;
  const r=await lab.runHealthTransaction(async tx=>{held=tx;execute=tx.execute;
   await tx.execute(sql`select 1`);if(kind==="ROLLBACK")throw Error("callback");});
  expect(r.kind).toBe(kind==="COMMIT"?"COMMITTED":"ROLLED_BACK");
  const count=lab.trace.length;
  await expect(held.execute(sql`update motorcycles set current_mileage=9876`)).rejects.toBeInstanceOf(HealthQueryAdmissionError);
  await expect(execute(sql`update motorcycles set current_mileage=9876`)).rejects.toBeInstanceOf(HealthQueryAdmissionError);
  expect(lab.trace).toHaveLength(count);expect((await lab.state()).mileage).toBe("1000.000");
 });
}
it("L20 concurrent admission poisons even if caught; first settles before ROLLBACK",async()=>{
 const entered=deferred(),release=deferred();let retained:any;
 lab.setHook(async text=>{if(text.includes("select 123")){entered.resolve();await release.promise;}});
 const work=lab.runHealthTransaction(async tx=>{
  retained=tx;const first=tx.execute(sql`select 123`);
  await entered.promise;
  await expect(tx.execute(sql`update motorcycles set current_mileage=9876`)).rejects.toBeInstanceOf(HealthQueryAdmissionError);
  release.resolve();await first;
 });
 const result=await work;
 expect(result.kind).toBe("ROLLED_BACK");
 expect(lab.trace.some(t=>t.text.includes("9876"))).toBe(false);
 expect(lab.trace.findIndex(t=>t.text.includes("select 123"))).toBeLessThan(lab.trace.findIndex(t=>t.text==="ROLLBACK"));
 await expect(retained.execute(sql`select 1`)).rejects.toThrow("CLOSED");
 console.log("BOUNDARY_EXECUTOR",JSON.stringify({case:"concurrency",commands:lab.trace,terminal:result.kind}));
});
for(const throws of [false,true])it(`pending unawaited query drains in CLOSING then rollback, callbackThrows=${throws}`,async()=>{
 const entered=deferred(),release=deferred();let retained:any;let callbackEnded=false;
 lab.setHook(async text=>{if(text.includes("select 456")){entered.resolve();await release.promise;}});
 const work=lab.runHealthTransaction(async tx=>{
  retained=tx;void tx.execute(sql`select 456`);await entered.promise;callbackEnded=true;
  if(throws)throw Error("callback error");
 });
 await until(()=>callbackEnded);await new Promise(r=>setTimeout(r,5));
 expect(lab.trace.some(t=>t.text==="COMMIT"||t.text==="ROLLBACK")).toBe(false);
 const before=lab.trace.length;
 await expect(retained.execute(sql`update motorcycles set current_mileage=9876`)).rejects.toThrow("CLOSED");
 expect(lab.trace).toHaveLength(before);
 release.resolve();expect((await work).kind).toBe("ROLLED_BACK");
 expect((await lab.state()).mileage).toBe("1000.000");
});
it("caught real SQL failure still forces acknowledged rollback",async()=>{
 const result=await lab.runHealthTransaction(async tx=>{
  await tx.execute(sql`select 1/0`).catch(()=>{});
 });
 expect(result.kind).toBe("ROLLED_BACK");expect(result.outcome).toBe("ROLLBACK_CONFIRMED");
});
it("UNKNOWN after real COMMIT still revokes method and allows separate safe checkout",async()=>{
 let retained:any;
 lab.setHook(async text=>{if(text==="COMMIT")throw Error("suppressed ACK");});
 const result=await lab.runHealthTransaction(async tx=>{retained=tx;await tx.execute(sql`select 1`);});
 expect(result).toMatchObject({kind:"INFRASTRUCTURE_FAILURE",outcome:"UNKNOWN"});
 const count=lab.trace.length;await expect(retained.execute(sql`select 999`)).rejects.toThrow("CLOSED");
 expect(lab.trace).toHaveLength(count);lab.setHook(undefined);
 expect((await lab.runHealthTransaction(async tx=>{await tx.execute(sql`select 2`);})).kind).toBe("COMMITTED");
});
it("shared D1 API remains unchanged: serialized ORM reads/writes and private probe rollback",async()=>{
 const run=createD1TransactionExecutor(lab.pool,{});
 const rejection=Symbol("receipt probe");
 await expect(run(async tx=>{await tx.execute(sql`update motorcycles set current_mileage=1234 where id='bike'`);throw rejection;})).rejects.toBe(rejection);
 expect((await lab.state()).mileage).toBe("1000.000");
 await run(async tx=>{await tx.execute(sql`update motorcycles set current_mileage=1234 where id='bike'`);await tx.execute(sql`select 1`);});
 expect((await lab.state()).mileage).toBe("1234.000");
});
for(const consumer of ["garage-root","garage-legacy-ride","sync-mutate","sync-clear","ride-command"]){
 it(`D1 ${consumer} API contract: ORM builders, receipt replay and probe rollback remain supported`,async()=>{
  const run=createD1TransactionExecutor(lab.pool,{});
  const sentinel=Symbol("probe");
  await expect(run(async tx=>{
   await tx.insert(syncOperationsTable).values({ownerId:"owner",operationId:consumer,requestHash:"synthetic",response:{ok:true}});
   throw sentinel;
  })).rejects.toBe(sentinel);
  const runCommand=()=>run(async tx=>{
   const prior=await tx.select().from(syncOperationsTable).where(eq(syncOperationsTable.operationId,consumer));
   if(prior.length)return prior[0].response;
   const bikes=await tx.select().from(motorcyclesTable).where(eq(motorcyclesTable.id,"bike"));
   expect(bikes).toHaveLength(1);
   await tx.update(motorcyclesTable).set({nickname:consumer}).where(eq(motorcyclesTable.id,"bike"));
   await tx.insert(syncOperationsTable).values({ownerId:"owner",operationId:consumer,requestHash:"synthetic",response:{ok:true}});
   return{ok:true};
  });
  expect(await runCommand()).toEqual({ok:true});expect(await runCommand()).toEqual({ok:true});
  expect((await lab.observer.query("select count(*)::int n from sync_operations where operation_id=$1",[consumer])).rows[0].n).toBe(1);
 });
}
