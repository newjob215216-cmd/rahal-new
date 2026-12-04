import { beforeEach,describe,expect,it,vi } from "vitest";

describe("closed owned protocol fixtures; NOT native qualification",()=>{
  let executor:any;
  const scope={owner:"protocol-owner",bike:"protocol-bike",instant:0,request:{query:{}}};
  beforeEach(async()=>{
    vi.resetModules();
    executor=await import("./healthPhaseExecutor");
    executor.installQualifiedHealthPolicy({lockMs:5,statementMs:20,acquireMs:30,
      deliveryMs:40,phaseMs:200,qualificationId:"PROTOCOL-ONLY",
      decoder:"drizzle-orm@0.45.2/pg@8.22.0:raw-query-text"},(p:any)=>p.qualificationId==="PROTOCOL-ONLY");
  });
  function driver(failure?:string,state?:string,hang?:string,committedBeforeLoss=false) {
    const operations:string[]=[],releases:boolean[]=[];
    let committed=false,aborted=false;
    const client={query:async(config:any)=>{
      const text=config.text;operations.push(text);
      const op=text.startsWith("select set_config")?"SETTINGS":text;
      if(op===hang) return new Promise<any>(()=>{}); // Disposal does NOT resolve it.
      if(op===failure) {
        if(op==="COMMIT"&&committedBeforeLoss)committed=true;
        aborted=Boolean(state);
        throw Object.assign(Error("Independent protocol fault"),state?{code:state}:{});
      }
      if(aborted&&op!=="ROLLBACK")throw Object.assign(Error("aborted"),{code:"25P02"});
      if(op==="ROLLBACK")aborted=false;
      if(op==="COMMIT")committed=true;
      return {command:op==="BEGIN"?"BEGIN":op==="COMMIT"?"COMMIT":op==="ROLLBACK"?"ROLLBACK":"SELECT",rows:[],fields:[]};
    },release:(destroy:boolean)=>{releases.push(destroy);}};
    return {pool:{connect:async()=>client} as any,operations,releases,committed:()=>committed};
  }
  it.each(["55P03","40P01","40001","57014"])("retains %s and acknowledged rollback",async(state)=>{
    const d=driver("SETTINGS",state);
    await expect(executor.ownedHealthPhase(d.pool,"current",scope,async()=>null))
      .rejects.toMatchObject({sqlState:state,outcome:"ROLLED_BACK",operation:"SETTINGS"});
    expect(d.operations.at(-1)).toBe("ROLLBACK");expect(d.releases).toEqual([false]);
    expect(d.committed()).toBe(false);
  });
  it("public capability has no SQL/ORM/transaction surface",async()=>{
    const d=driver();
    await executor.ownedHealthPhase(d.pool,"current",scope,async(cap:any)=>{
      expect(Object.keys(cap).sort()).toEqual(["bootstrap","capture","checkDelivery","current","history","pending"]);
      for(const name of ["query","execute","transaction","$client","db"])expect(cap[name]).toBeUndefined();
      const attacks=["/*x*/ COMMIT","SELECT 1; COMMIT","SET lock_timeout=0","SELECT set_config('statement_timeout','0',true)"];
      await expect(cap.current(attacks[0])).rejects.toMatchObject({code:"HEALTH_ADMISSION_FAILED"});
      for(const attack of attacks.slice(1))
        await expect(cap.current(attack)).rejects.toThrow("Health action not available");
      // No attacker-controlled string can reach the driver. Once-only action
      // guard failures after the first attempt are expected, not SQL parsing.
      expect(d.operations.some(s=>s.includes("/*x*/")||s.includes("SELECT 1;"))).toBe(false);
    });
    expect(d.operations.at(-1)).toBe("COMMIT");
  });
  it.each(["BEGIN","SETTINGS","COMMIT","ROLLBACK"])("bounds a never-settling %s",async(op)=>{
    const d=driver(undefined,undefined,op);
    const start=performance.now();
    await expect(executor.ownedHealthPhase(d.pool,"current",scope,async()=>{
      if(op==="ROLLBACK")throw Error("Deliberate body fault");return null;
    })).rejects.toMatchObject({outcome:"UNKNOWN"});
    expect(performance.now()-start).toBeLessThan(1000);
    expect(d.releases).toEqual([true]);expect(d.operations).toHaveLength(op==="BEGIN"?1:op==="SETTINGS"?2:3);
  });
  it.each([false,true])("reports UNKNOWN when COMMIT acknowledgement is lost, committed=%s",async(committed)=>{
    const d=driver("COMMIT",undefined,undefined,committed);
    await expect(executor.ownedHealthPhase(d.pool,"current",scope,async()=>null))
      .rejects.toMatchObject({outcome:"UNKNOWN",operation:"COMMIT"});
    expect(d.committed()).toBe(committed);expect(d.releases).toEqual([true]);
    expect(d.operations).not.toContain("ROLLBACK");
  });
  it("acquisition returns bounded NOT_STARTED and discards a late client",async()=>{
    let deliver:any;const releases:boolean[]=[];
    const pool={connect:()=>new Promise(resolve=>{deliver=resolve;})} as any;
    await expect(executor.ownedHealthPhase(pool,"current",scope,async()=>null))
      .rejects.toMatchObject({outcome:"NOT_STARTED",operation:"ACQUIRE"});
    deliver({release:(destroy:boolean)=>releases.push(destroy)});
    await new Promise(resolve=>setTimeout(resolve,0));
    expect(releases).toEqual([true]);
  });
  it("discards acquisition resolved after the phase deadline before timer dispatch",async()=>{
    const releases:boolean[]=[];
    const clock=vi.spyOn(performance,"now").mockReturnValue(0);
    try {
      const pool={connect:async()=>{
        clock.mockReturnValue(1000);
        return {release:(destroy:boolean)=>releases.push(destroy)};
      }} as any;
      await expect(executor.ownedHealthPhase(pool,"current",scope,async()=>null))
        .rejects.toMatchObject({outcome:"NOT_STARTED",operation:"ACQUIRE"});
      expect(releases).toEqual([true]);
    }finally{clock.mockRestore();}
  });
  it.each(["CONFIGURATION_UNRESOLVED","CONFIGURATION_UNAVAILABLE","INVALID_APPLICABILITY_CONTEXT",
    "INVALID_SEVERE_USE_CONTEXT","UNSUPPORTED_SEVERE_USE_CONTEXT","GARAGE_MOTORCYCLE_LOCKED"])(
    "preserves exact domain %s only after rollback acknowledgement",async(code)=>{
      const d=driver(),error=Object.assign(Error("Independent domain failure"),{code});
      await expect(executor.ownedHealthPhase(d.pool,"current",scope,async()=>{throw error;})).rejects.toBe(error);
      expect((error as any).healthPhaseFailure.outcome).toBe("ROLLED_BACK");
      expect(d.operations.at(-1)).toBe("ROLLBACK");
    });
});