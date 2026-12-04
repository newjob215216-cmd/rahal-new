import {describe,it,expect} from "vitest";
import {hydrateHealthCache,mergeHealthCache,assertCurrentHealthEvaluation,
  assertStoredHealthHistory} from "../lib/healthPhase9";
const at="2026-10-06T10:07:00.000Z";
const value=(kind="LIVE_ONLY")=>({motorcycleId:"bike",resultKind:kind,
  calculatedAt:at,calculationVersion:"9.0.0"} as any);
describe("temporal Health cache contract",()=>{
  it("retains actual evaluation time and LIVE_ONLY metadata",()=>{
    const next=mergeHealthCache({},"bike",{snapshot:value(),cachedAt:at,stale:false});
    expect(next.bike.snapshot!.resultKind).toBe("LIVE_ONLY");
    expect(next.bike.snapshot!.calculatedAt).toBe(at);
  });
  it("rejects a live-only historical entry",()=>{
    expect(()=>assertStoredHealthHistory([value()],"bike")).toThrow();
    expect(()=>assertStoredHealthHistory([value("STORED")],"bike")).not.toThrow();
  });
  it("does not certify an older markerless cache",()=>{
    const legacy=value();delete legacy.resultKind;
    const next=hydrateHealthCache({bike:{snapshot:legacy,cachedAt:at,stale:false}});
    expect(next.bike.stale).toBe(true);
    expect(next.bike.snapshot).not.toHaveProperty("resultKind");
    expect(()=>assertCurrentHealthEvaluation(legacy,"bike")).toThrow();
  });
  it("rejects wrong motorcycle and invalid metadata before cache merge",()=>{
    expect(()=>mergeHealthCache({},"another",{snapshot:value(),cachedAt:at,stale:false})).toThrow();
    expect(()=>assertCurrentHealthEvaluation({...value(),calculatedAt:"invalid"},"bike")).toThrow();
    expect(()=>assertCurrentHealthEvaluation(value("UNKNOWN"),"bike")).toThrow();
  });
});