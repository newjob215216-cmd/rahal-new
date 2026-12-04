import { describe,expect,it } from "vitest";
import { fixture,proof } from "./canonicalHealthIdentity.fixture";
import { canonicalHealthIdentity } from "./canonicalHealthIdentity";
import { admitLiveFrame,registerLiveFrame,calculateDetachedHealth } from "./healthLiveAdmission";
import { isHealthRequest } from "./healthRuntime";

describe("production admission and approved legacy representation boundary",()=>{
  it("unprotected data and caller-supplied flags cannot create an admitted capture",()=>{
    const forged={input:{asOf:new Date(0)},proof:{admission:"proven",authorization:"established"}};
    expect(()=>registerLiveFrame({},forged)).toThrow("Missing private collector");
    expect(()=>admitLiveFrame(forged,0)).toThrow("Health source not admitted");
    expect(()=>calculateDetachedHealth(forged)).toThrow("Health source not admitted");
  });
  it("genuine decoded Date follows approved scalar identity, but a fixture is not live capture proof",()=>{
    const m=fixture();
    const date=new Date("2020-01-01T00:00:00.123Z");
    m.safeEvidence[0].recordedAt=date;
    const encoded=canonicalHealthIdentity(m,proof(m));
    expect(encoded.wire.safeEvidence[0].recordedAt).toBe("2020-01-01T00:00:00.123Z");
    expect(date.toISOString()).toBe("2020-01-01T00:00:00.123Z");
    // This independently supplied fixture cannot be admitted as live SQL.
    expect(()=>admitLiveFrame(m,0)).toThrow("Health source not admitted");
  });
  it.each([
    ["GET","/motorcycles/x/health",true],["HEAD","/MOTORCYCLES/x/HEALTH/HISTORY/",true],
    ["POST","/motorcycles/x/health/recalculate",true],
    ["GET","/motorcycles/x/health/recalculate",false],
    ["HEAD","/motorcycles/x/health/recalculate",false],
    ["POST","/motorcycles/x/health",false],["DELETE","/motorcycles/x/health",false],
    ["OPTIONS","/motorcycles/x/health",false],["GET","/motorcycles/x/health/other",false],
  ])("recognizes %s %s exactly", (method,path,expected)=>{
    expect(isHealthRequest({method:String(method),path:String(path)})).toBe(expected);
  });
});