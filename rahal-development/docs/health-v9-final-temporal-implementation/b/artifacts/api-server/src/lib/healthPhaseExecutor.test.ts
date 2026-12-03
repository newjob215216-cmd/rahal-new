import { beforeEach,describe,expect,it,vi } from "vitest";
import { EventEmitter } from "node:events";

describe("closed owned protocol fixtures; NOT native qualification",()=>{
  let executor:any;
  const scope={owner:"protocol-owner",bike:"protocol-bike",instant:0,request:{query:{}}};
  beforeEach(async()=>{
    vi.resetModules();
    executor=await import("./healthPhaseExecutor");
    executor.installQualifiedHealthPolicy({lockMs:5,statementMs:20,acquireMs:30,
      deliveryMs:40,phaseMs:200,qualificationId:"PROTOCOL-ONLY",
      decoder:"pg-types@2.2.0/postgres-date@1.0.7:text"},(p:any)=>p.qualificationId==="PROTOCOL-ONLY");
  });
  function driver(failure?:string,state?:string,hang?:string,committedBeforeLoss=false) {
    const operations:string[]=[],releases:boolean[]=[];
    let committed=false,aborted=false,checkouts=0;
    const idleOwner=()=>{}; // Simulated pool owner, never native evidence.
    const client=Object.assign(new EventEmitter(),{query:async(config:any)=>{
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
    },release:(destroy:boolean)=>{
      releases.push(destroy);
      if(!destroy)client.on("error",idleOwner);
    }});
    return {pool:{connect:async()=>{
      checkouts++;client.removeListener("error",idleOwner);return client;
    }} as any,client,operations,releases,committed:()=>committed,checkouts:()=>checkouts};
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
    deliver(Object.assign(new EventEmitter(),{release:(destroy:boolean)=>releases.push(destroy)}));
    await new Promise(resolve=>setTimeout(resolve,0));
    expect(releases).toEqual([true]);
  });
  it("discards acquisition resolved after the phase deadline before timer dispatch",async()=>{
    const releases:boolean[]=[];
    const clock=vi.spyOn(performance,"now").mockReturnValue(0);
    try {
      const pool={connect:async()=>{
        clock.mockReturnValue(1000);
        return Object.assign(new EventEmitter(),{release:(destroy:boolean)=>releases.push(destroy)});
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
  const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
  const own=(d:ReturnType<typeof driver>,body:()=>Promise<any>=async()=>null)=>
    executor.ownedHealthPhase(d.pool,"current",scope,body);
  it("P1: a delivered lease faults before BEGIN; no dispatch and one discard",async()=>{
    const d=driver(),fault=Error("pre-BEGIN lease fault"),on=d.client.on;
    d.client.on=function(name:any,listener:any) {
      on.call(this,name,listener);
      if(name==="end")this.emit("error",fault);
      return this;
    };
    await expect(own(d)).rejects.toMatchObject({outcome:"NOT_STARTED",cause:fault});
    await tick();expect(d.operations).toEqual([]);expect(d.releases).toEqual([true]);
    expect(d.checkouts()).toBe(1);d.client.emit("end");
    expect(d.client.listenerCount("error")).toBe(0);
  });
  it.each(["BEGIN","SETTINGS","BODY"])("P2: event bounds never-settling %s without driver rejection",async(op)=>{
    const d=driver(undefined,undefined,op==="BODY"?undefined:op),fault=Error("active lease fault");
    const query=d.client.query;
    d.client.query=async(config:any)=>{
      const result=query(config);
      if((op==="SETTINGS"&&config.text.startsWith("select set_config"))||config.text===op)
        queueMicrotask(()=>d.client.emit("error",fault));
      return result;
    };
    const started=performance.now();
    await expect(own(d,async()=>{
      queueMicrotask(()=>d.client.emit("error",fault));
      return new Promise(()=>{});
    })).rejects.toMatchObject({outcome:"UNKNOWN",cause:fault});
    expect(performance.now()-started).toBeLessThan(150);
    expect(d.releases).toEqual([true]);expect(d.operations).not.toContain("ROLLBACK");
    expect(d.operations).not.toContain("COMMIT");d.client.emit("end");
  });
  it.each([true,false])("P3/P4: query/event race eventFirst=%s retains first fault and one release",async(eventFirst)=>{
    const d=driver(),fault=Error("first transport fault"),query=d.client.query;
    d.client.query=async(config:any)=>{
      if(!config.text.startsWith("select set_config"))return query(config);
      const result=Promise.reject(fault);
      // The owned wait must observe this promise even after synchronous event settlement.
      if(eventFirst)d.client.emit("error",fault);
      else queueMicrotask(()=>d.client.emit("error",fault));
      queueMicrotask(()=>d.client.emit("error",Error("duplicate fault")));
      return result;
    };
    await expect(own(d)).rejects.toMatchObject({outcome:"UNKNOWN",cause:fault,abortedObserved:false});
    expect(d.releases).toEqual([true]);expect(d.checkouts()).toBe(1);
    d.client.emit("error",Error("late duplicate"));d.client.emit("end");
  });
  it("P4: release-triggered reentrant errors cannot recurse or release twice",async()=>{
    const d=driver(),fault=Error("original fault"),query=d.client.query;
    d.client.release=destroy=>{
      d.releases.push(destroy);d.client.emit("error",Error("reentrant error"));
    };
    d.client.query=async(config:any)=>{
      if(config.text==="BEGIN"){d.operations.push("BEGIN");d.client.emit("error",fault);return new Promise(()=>{});}
      return query(config);
    };
    await expect(own(d)).rejects.toMatchObject({outcome:"UNKNOWN",cause:fault});
    expect(d.releases).toEqual([true]);d.client.emit("end");
  });
  it("P5/P16: lost COMMIT event and late success cannot upgrade UNKNOWN",async()=>{
    const d=driver(),fault=Error("COMMIT transport fault"),query=d.client.query;
    let finish!:(value:any)=>void;
    d.client.query=async(config:any)=>{
      if(config.text!=="COMMIT")return query(config);
      d.operations.push("COMMIT");
      const pending=new Promise<any>(resolve=>finish=resolve);
      queueMicrotask(()=>d.client.emit("error",fault));return pending;
    };
    const failure=await own(d).catch((e:any)=>e);
    expect(failure).toMatchObject({outcome:"UNKNOWN",operation:"COMMIT",cause:fault});
    finish({command:"COMMIT",rows:[],fields:[]});await tick();
    expect(failure.outcome).toBe("UNKNOWN");expect(d.releases).toEqual([true]);
    expect(d.operations).not.toContain("ROLLBACK");d.client.emit("end");
  });
  it.each(["COMMIT","ROLLBACK"])("P6/P7: accepted %s remains certain after a delivery fault",async(command)=>{
    const d=driver(),fault=Error("after accepted ACK"),bodyFault=Error("original body cause"),query=d.client.query;
    d.client.query=async(config:any)=>{
      const result=await query(config);
      if(config.text===command)Object.defineProperty(result,"rows",{get:()=>{
        d.client.emit("error",fault);return [];
      }});
      return result;
    };
    await expect(own(d,async()=>{if(command==="ROLLBACK")throw bodyFault;return "withheld";}))
      .rejects.toMatchObject({outcome:command==="COMMIT"?"COMMITTED":"ROLLED_BACK",
        operation:command==="COMMIT"?"COMMIT":"BODY",cause:command==="COMMIT"?fault:bodyFault});
    expect(d.releases).toEqual([true]);d.client.emit("end");
  });
  it("P8: lost ROLLBACK ACK preserves initiating BODY cause",async()=>{
    const d=driver(),bodyFault=Error("body first"),query=d.client.query;
    d.client.query=async(config:any)=>{
      if(config.text!=="ROLLBACK")return query(config);
      d.operations.push("ROLLBACK");d.client.emit("error",Error("terminal fault"));
      return new Promise(()=>{});
    };
    await expect(own(d,async()=>{throw bodyFault;}))
      .rejects.toMatchObject({outcome:"UNKNOWN",operation:"BODY",cause:bodyFault});
    expect(d.operations.filter(s=>s==="ROLLBACK")).toHaveLength(1);
    expect(d.releases).toEqual([true]);d.client.emit("end");
  });
  it("P9/P10: late acquired lease has safe discard ownership through end",async()=>{
    const d=driver(),on=d.client.on;let deliver!:(value:any)=>void,guardAtRelease=0;
    d.client.release=destroy=>{
      guardAtRelease=d.client.listenerCount("error");
      d.releases.push(destroy);d.client.emit("error",Error("discard callback"));
    };
    const late={connect:()=>new Promise(resolve=>deliver=resolve)};
    await expect(executor.ownedHealthPhase(late,"current",scope,async()=>null))
      .rejects.toMatchObject({outcome:"NOT_STARTED"});
    deliver(d.client);await tick();
    expect(guardAtRelease).toBe(1);expect(d.releases).toEqual([true]);
    expect(d.operations).toEqual([]);expect(d.client.on).toBe(on);
    d.client.emit("end");expect(d.client.listenerCount("error")).toBe(0);
  });
  it.each(["COMMIT","ROLLBACK"])("P11: release throws; %s truth retained without second release",async(command)=>{
    const d=driver(),releaseFault=Error("release refused");
    d.client.release=destroy=>{d.releases.push(destroy);throw releaseFault;};
    await expect(own(d,async()=>{if(command==="ROLLBACK")throw Error("body");return null;}))
      .rejects.toMatchObject({outcome:command==="COMMIT"?"COMMITTED":"ROLLED_BACK",
        operation:"DISPOSE",cause:releaseFault});
    expect(d.releases).toHaveLength(1);
    expect(()=>d.client.emit("error",Error("post-release fault"))).not.toThrow();
    d.client.emit("end");expect(d.client.listenerCount("error")).toBe(0);
  });
  it("P12/P16: same client reused; old callbacks cannot poison subsequent leases",async()=>{
    const d=driver();let stale!:(error:Error)=>void;
    expect(await own(d,async()=>{
      stale=d.client.listeners("error")[0] as any;return 1;
    })).toBe(1);
    expect(d.client.listenerCount("error")).toBe(1); // Simulated pool owner only.
    expect(await own(d,async()=>{
      stale(Error("stale first-lease event"));return 2;
    })).toBe(2);
    expect(d.releases).toEqual([false,false]);expect(d.checkouts()).toBe(2);
    expect(d.client.listenerCount("error")).toBe(1);
  });
  it.each(["25P02","57P01"])("P13: actual %s event evidence, not fabricated aborted state",async(state)=>{
    const d=driver(),fault=Object.assign(Error("native-shaped fault"),{code:state}),query=d.client.query;
    d.client.query=async(config:any)=>{
      if(!config.text.startsWith("select set_config"))return query(config);
      d.operations.push(config.text);d.client.emit("error",fault);throw fault;
    };
    await expect(own(d)).rejects.toMatchObject({outcome:"UNKNOWN",sqlState:state,
      abortedObserved:state==="25P02",cause:fault});
    expect(d.releases).toEqual([true]);d.client.emit("end");
  });
  it("P14: acknowledged COMMIT expiry retains locked domain error and COMMITTED metadata",async()=>{
    const d=driver(),query=d.client.query,locked=Object.assign(Error("expired"),{code:"GARAGE_MOTORCYCLE_LOCKED"});
    let acked=false;
    d.client.query=async(config:any)=>{const result=await query(config);if(config.text==="COMMIT")acked=true;return result;};
    // Protocol delivery-boundary seam, not a claim of native authorization coverage.
    const actions=await import("./healthPhaseActions"),factory=actions.createHealthActions;
    const spy=vi.spyOn(actions,"createHealthActions").mockImplementation((...args:any[])=>{
      const cap=(factory as any)(...args);
      return Object.freeze({...cap,checkDelivery:()=>{cap.checkDelivery();if(acked)throw locked;}});
    });
    const actual=await own(d).catch((e:any)=>e);spy.mockRestore();
    expect(actual).toBe(locked);expect(actual.healthPhaseFailure.outcome).toBe("COMMITTED");
    expect(d.releases).toEqual([false]);
  });
  it("P15: unawaited concurrent capability work remains closed with one disposal",async()=>{
    const d=driver(),query=d.client.query,failures:Promise<any>[]=[];
    let reject!:(error:Error)=>void;
    d.client.query=async(config:any)=>{
      if(config.text.startsWith("insert")){
        d.operations.push(config.text);return new Promise<any>((_,r)=>reject=r);
      }
      return query(config);
    };
    const {DEVELOPMENT_MOCK_USER_ID}=await import("./developmentMockAuth");
    await expect(executor.ownedHealthPhase(d.pool,"bootstrap",{...scope,owner:DEVELOPMENT_MOCK_USER_ID},async(cap:any)=>{
      failures.push(cap.bootstrap().catch((e:any)=>e),cap.bootstrap().catch((e:any)=>e));
      return null;
    })).rejects.toMatchObject({outcome:"UNKNOWN"});
    reject(Error("late disposed query"));
    await Promise.all(failures);
    expect(d.releases).toEqual([true]);expect(d.operations).not.toContain("COMMIT");
    d.client.emit("end");
  });
  it("P16: late query rejection is observed after owned event settlement",async()=>{
    const d=driver(),fault=Error("lease ended"),query=d.client.query;let reject!:(e:Error)=>void;
    d.client.query=async(config:any)=>{
      if(config.text!=="BEGIN")return query(config);
      d.operations.push("BEGIN");const pending=new Promise<any>((_,r)=>reject=r);
      queueMicrotask(()=>d.client.emit("error",fault));return pending;
    };
    await expect(own(d)).rejects.toMatchObject({outcome:"UNKNOWN",cause:fault});
    reject(Error("late driver rejection"));await tick();
    expect(d.releases).toEqual([true]);d.client.emit("end");
    expect(d.client.listenerCount("error")).toBe(0);expect(d.client.listenerCount("end")).toBe(0);
  });
});