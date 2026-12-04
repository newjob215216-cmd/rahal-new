import {describe,it,expect} from "vitest";
import {calculateHealth} from "./healthEngine";
import {liveHealthEvaluationDto,healthEvaluationMetadata} from "./healthEvaluationDto";
import {canonicalHealthIdentity} from "./canonicalHealthIdentity";
import {fixture,proof} from "./canonicalHealthIdentity.fixture";

const t0=Date.parse("2026-10-06T10:06:59.999Z"),t1=t0+1;
const context={variant:"UNKNOWN",market:"UNKNOWN",language:"en"};
function result(instant:number) {
  return calculateHealth({asOf:new Date(instant),currentMileage:0,evidence:[{
    id:"service",sourceKey:"document",category:"service_history",
    provenance:"DOCUMENT_VERIFIED",health:80,recordedAt:"2026-04-11T10:07:00.000Z",
  }]});
}
describe("exact-time live evaluation and approved timestamp identity",()=>{
  it("independently evaluates the intra-bucket 51/50 confidence boundary",()=>{
    const before=result(t0),after=result(t1);
    expect(before.categories.find(c=>c.id==="service_history")!.confidence).toBe(51);
    expect(after.categories.find(c=>c.id==="service_history")!.confidence).toBe(50);
    expect(Math.floor(t0/900000)).toBe(Math.floor(t1/900000));
    const frozen=structuredClone(before);
    const live=liveHealthEvaluationDto(after,"bike",t1,context,[]);
    expect(live.resultKind).toBe("LIVE_ONLY");
    expect(Date.parse(live.calculatedAt)).toBe(t1);
    expect(live.categories.find(c=>c.id==="service_history")!.confidence).toBe(50);
    expect(before).toEqual(frozen);
    expect(live).not.toHaveProperty("inputFingerprint");
    expect(live).not.toHaveProperty("snapshotId");
  });
  it("does not relabel a different-instant result",()=>{
    expect(()=>liveHealthEvaluationDto(result(t0),"bike",t1,context,[])).toThrow();
  });
  it("does not suppress exact evaluation time when scores happen to match",()=>{
    const a=liveHealthEvaluationDto(result(t1),"bike",t1,context,[]);
    const b=liveHealthEvaluationDto(result(t1+1),"bike",t1+1,context,[]);
    expect(a.overallScore).toBe(b.overallScore);
    expect(a.calculatedAt).not.toBe(b.calculatedAt);
  });
  it("requires complete distinct category data",()=>{
    const value=result(t1);
    value.categories[1]=value.categories[0];
    expect(()=>liveHealthEvaluationDto(value,"bike",t1,context,[])).toThrow();
  });
  it("metadata survives current projection without exposing a persistence key",()=>{
    const live=liveHealthEvaluationDto(result(t1),"bike",t1,context,[]);
    expect(healthEvaluationMetadata(live)).toEqual({
      resultKind:"LIVE_ONLY",calculatedAt:new Date(t1).toISOString(),calculationVersion:"9.0.0",
    });
    expect(()=>healthEvaluationMetadata({...live,resultKind:"UNKNOWN"})).toThrow();
  });
  it("decoded equal milliseconds are scalar-equivalent",()=>{
    const a=fixture(),b=fixture();
    a.safeEvidence[0].recordedAt=new Date("2020-01-01T00:00:00.123Z");
    b.safeEvidence[0].recordedAt=new Date("2020-01-01T00:00:00.123Z");
    expect(canonicalHealthIdentity(a,proof(a)).digest).toBe(canonicalHealthIdentity(b,proof(b)).digest);
    b.safeEvidence[0].recordedAt=new Date("2020-01-01T00:00:00.124Z");
    expect(canonicalHealthIdentity(a,proof(a)).digest).not.toBe(canonicalHealthIdentity(b,proof(b)).digest);
  });
  it("JSON-origin lexemes remain distinct at equal parsed instants",()=>{
    const a=fixture(),b=fixture();
    a.safeEvidence[0].recordedAt="2020-01-01T00:00:00.123456Z";
    b.safeEvidence[0].recordedAt="2020-01-01T00:00:00.123999Z";
    expect(Date.parse(a.safeEvidence[0].recordedAt)).toBe(Date.parse(b.safeEvidence[0].recordedAt));
    expect(canonicalHealthIdentity(a,proof(a)).digest).not.toBe(canonicalHealthIdentity(b,proof(b)).digest);
  });
  it("raw-direct source cells cannot claim canonical authority",()=>{
    const value=fixture();
    const p=proof(value);
    (value.ownership as any).startedAt={kind:"postgres-query-text",path:"motorcycle_ownerships.started_at",
      value:"2020-01-01 00:00:00.123456+00"};
    expect(()=>canonicalHealthIdentity(value,p)).toThrow();
    expect(()=>canonicalHealthIdentity(fixture(),{...p,
      sourceBoundary:"health-v9-raw-query-text-1"} as any)).toThrow();
  });
});