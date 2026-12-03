import { beforeAll,describe,expect,it } from "vitest";
import { sql } from "drizzle-orm";
import { ownedHealthPhase,installQualifiedHealthPolicy } from "./healthPhaseExecutor";
describe("owned driver protocol fixtures, not native qualification",()=>{
  beforeAll(()=>installQualifiedHealthPolicy({lockMs:50,statementMs:500,acquireMs:1000,
    deliveryMs:2000,phaseMs:5000,qualificationId:"DRIVER-PROTOCOL-TEST"},p=>p.qualificationId==="DRIVER-PROTOCOL-TEST"));
  function driver(failure?:string, state?:string) {
    const operations:string[]=[], releases:boolean[]=[];
    const client={ async query(config:any) {
      const text=config.text; operations.push(text);
      if(text===failure) throw Object.assign(new Error("fixture failure"),state?{code:state}:{});
      return {command:text.startsWith("BEGIN")?"BEGIN":text==="COMMIT"?"COMMIT":text==="ROLLBACK"?"ROLLBACK":"SELECT",rows:[]};
    },release(destroy=false){releases.push(destroy);}};
    return {pool:{connect:async()=>client} as any,operations,releases};
  }
  it.each(["55P03","40P01","40001","57014"])("preserves native %s cause, with acknowledged rollback",async(state)=>{
    const d=driver("select fixture_error",state);
    await expect(ownedHealthPhase(d.pool,"current",async(_db,q)=>q("select fixture_error")))
      .rejects.toMatchObject({sqlState:state,outcome:"ROLLED_BACK",operation:"BODY"});
    expect(d.operations.at(-1)).toBe("ROLLBACK"); expect(d.releases).toEqual([false]);
  });
  it.each(["BEGIN","COMMIT","ROLLBACK"])("does not invent an acknowledged %s after transport loss",async(op)=>{
    const d=driver(op==="BEGIN"?"BEGIN":op);
    await expect(ownedHealthPhase(d.pool,"current",async()=>{
      if(op==="ROLLBACK") throw new Error("admission failed"); return {};
    })).rejects.toMatchObject({outcome:"UNKNOWN"});
    expect(d.releases).toEqual([true]);
  });
  it("rejects SQL control through raw and ORM facades",async()=>{
    const d=driver();
    await expect(ownedHealthPhase(d.pool,"current",async(db,q)=>{
      await expect(q("BEGIN")).rejects.toThrow("control escape");
      await db.execute(sql`BEGIN`);
    })).rejects.toBeInstanceOf(Error);
    expect(d.operations.filter(x=>x==="BEGIN")).toHaveLength(1);
  });
  it("rejects callback-return with unawaited DB work and disposes the client once",async()=>{
    let finish:()=>void=()=>{};
    const releases:boolean[]=[];
    const client={query:async(c:any)=>{
      if(c.text==="select slow") await new Promise<void>(r=>{finish=r;});
      return {command:c.text==="BEGIN"?"BEGIN":"SELECT",rows:[]};
    },release(d:boolean){releases.push(d);finish();}};
    const pending=ownedHealthPhase({connect:async()=>client} as any,"current",async(_db,q)=>{
      void q("select slow"); return "not safe";
    });
    await expect(pending).rejects.toMatchObject({outcome:"UNKNOWN"});
    expect(releases).toEqual([true]);
  });
});