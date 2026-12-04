import { vi, expect } from "../../artifacts/api-server/node_modules/vitest";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { catalogMotorcycle, createPhase1Database } from "../health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness";

export const T0=Date.parse("2026-10-06T10:06:59.999Z"), T1=T0+1;
export const categories=["maintenance","engine_drivetrain","brakes","tires","chain_final_drive",
  "fluids","electrical_battery","suspension","service_history","evidence_coverage"];
export const deferred=()=>{let resolve!:()=>void;const promise=new Promise<void>(r=>resolve=r);return {promise,resolve};};
export const delay=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
export const instantOf=(value:string|Date)=>value instanceof Date?value.getTime():Date.parse(value);

export async function extendedFixture() {
  vi.resetModules();
  const fixture=await createPhase1Database({enforceBillingCapacity:true});
  const {pool}=await import("@workspace/db");
  const query=async(text:string,values?:any[])=>(await pool.query(text,values)).rows;
  const client=await pool.connect();
  let setupError:unknown;
  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL lock_timeout='1s'");
    await client.query("SET LOCAL statement_timeout='10s'");
    for(const name of ["0064_health_identity_format_additive.sql","0065_health_identity_format_cutover.sql"])
      await client.query(await readFile(new URL(`../health-v9-final-temporal-implementation/b/lib/db/migrations/${name}`,import.meta.url),"utf8"));
    await client.query("COMMIT");
  } catch(error) {await client.query("ROLLBACK");setupError=error;}
  finally {client.release();}
  if(setupError){await fixture.destroy();throw setupError;}
  const executor=await import("../health-v9-final-temporal-implementation/b/artifacts/api-server/src/lib/healthPhaseExecutor");
  const runtime=await import("../health-v9-final-temporal-implementation/b/artifacts/api-server/src/lib/healthRuntime");
  const admission=await import("../health-v9-final-temporal-implementation/b/artifacts/api-server/src/lib/healthLiveAdmission");
  executor.installQualifiedHealthPolicy({lockMs:50,statementMs:500,acquireMs:1000,
    deliveryMs:2000,phaseMs:5000,qualificationId:"DISPOSABLE-ONLY",
    decoder:"pg-types@2.2.0/postgres-date@1.0.7:text"},
    p=>process.env.NODE_ENV==="test"&&p.qualificationId==="DISPOSABLE-ONLY");
  const server=createServer((await import("../health-v9-final-temporal-implementation/b/artifacts/api-server/src/app")).default).listen(0);
  await new Promise<void>(r=>server.once("listening",r));
  const base=`http://127.0.0.1:${(server.address() as any).port}/api`;
  const owner=`extended-native-${randomUUID()}`;
  const call=async(method:string,path:string,body?:any)=>{
    const response=await fetch(base+path,{method,headers:{...fixture.auth(owner),"content-type":"application/json"},
      body:body===undefined?undefined:JSON.stringify(body)});
    return {status:response.status,body:await response.json()};
  };
  expect((await call("POST","/account/bootstrap",{email:`${owner}@review.invalid`})).status).toBe(200);
  const clock=vi.spyOn(Date,"now").mockReturnValue(T0);
  const cleanups:Array<()=>Promise<void>>=[];
  return {
    fixture,pool,query,executor,runtime,admission,clock,owner,call,cleanups,
    bike:async()=>{
      const value=await call("POST","/motorcycles",catalogMotorcycle({id:randomUUID()}));
      expect(value.status).toBe(201);return value.body.id as string;
    },
    service:async(id:string)=>{
      await query(`insert into maintenance_records(id,motorcycle_id,performed_work,completed_mileage,completed_at,verification)
        values($1,$2,'Native threshold witness',0,'2026-04-11T10:07:00.000Z','document_verified')`,[randomUUID(),id]);
    },
    counts:async(id:string)=>({
      roots:(await query("select count(*)::int n from health_snapshots where motorcycle_id=$1",[id]))[0].n,
      categories:(await query(`select count(*)::int n from health_category_results c join health_snapshots s on s.id=c.snapshot_id
        where s.motorcycle_id=$1`,[id]))[0].n,
    }),
    saved:async(id:string)=>({
      roots:await query("select * from health_snapshots where motorcycle_id=$1 order by id",[id]),
      categories:await query(`select c.* from health_category_results c join health_snapshots s on s.id=c.snapshot_id
        where s.motorcycle_id=$1 order by c.id`,[id]),
    }),
    prepare:async(id:string,t:number)=>{
      const scope=runtime.healthScope(owner,id,{},t);
      const capture=await runtime.captureOwnedHealth(pool,scope);
      expect(capture).not.toBeNull();
      return {scope,capture,computed:admission.calculateDetachedHealth(capture)};
    },
    current:async(target:any,p:any)=>executor.ownedHealthPhase(target,"current",p.scope,cap=>cap.current(p.computed)),
    backendGone:async(pid:number)=>{
      for(let i=0;i<50;i++) {
        if(!(await query("select pid from pg_stat_activity where pid=$1",[pid])).length)return;
        await delay(20);
      }
      throw Error(`Native backend ${pid} was not disposed within observer bound`);
    },
    close:async()=>{
      try {for(const cleanup of cleanups.reverse())await cleanup();}
      finally {
        vi.restoreAllMocks();
        await new Promise<void>(r=>server.close(()=>r()));
        await fixture.destroy();
      }
    },
  };
}