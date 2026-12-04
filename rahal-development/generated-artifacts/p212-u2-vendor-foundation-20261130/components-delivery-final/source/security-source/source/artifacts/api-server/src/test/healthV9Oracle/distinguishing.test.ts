import { describe, expect, it } from "vitest";
import { assertExact } from "./assertions";
import { type Input, type Category, type Provenance } from "./contract";
import { referenceCalculation } from "./numerical";

const at = "2026-01-01T00:00:00.000Z";
function input(rows: [Category, number, Provenance, number?][]): Input {
  return { asOf: at, currentMileage: 10_000, evidence: rows.map(([category, health, provenance, recordedMileage], i) => ({
    id: `independent:${i}`, category, health, provenance, recordedMileage, mileageRelevant: true,
  })) };
}
const triple = (category: Category, health: number): [Category, number, Provenance][] =>
  Array.from({ length: 3 }, () => [category, health, "DOCUMENT_VERIFIED"]);
const asymmetric = input([...triple("maintenance", 100), ...triple("engine_drivetrain", 50), ...triple("brakes", 0)]);
function summary(value: ReturnType<typeof referenceCalculation>) {
  return { score: value.overallScore, coverage: value.evidenceCoverage, confidence: value.confidence, status: value.overallStatus };
}
describe("distinguishing independently derived numerical vectors", () => {
  it("D01 — asymmetric category weighting: (1800+700)/43, coverage .9*43", () => {
    assertExact({ score: 58, coverage: 39, confidence: 90, status: "FAIR" }, summary(referenceCalculation(asymmetric)));
  });
  it("D02 — integrated mileage, not merely the distance helper", () => {
    const value = input(triple("maintenance", 100));
    value.evidence = value.evidence.map(e => ({ ...e, recordedMileage: 2_500 }));
    expect(referenceCalculation(value).categories[0]).toMatchObject({ score: 100, evidenceCoverage: 50, confidence: 90, status: "GOOD" });
  });
  it("D03 — mixed provenance: 100/1.4, coverage 1.4/1.5*100*5/6, quality .7", () => {
    const value = input([["brakes", 100, "DOCUMENT_VERIFIED"], ["brakes", 0, "OWNER_REPORTED"]]);
    expect(referenceCalculation(value).categories[2]).toMatchObject({ score: 71, evidenceCoverage: 78, confidence: 58, status: "FAIR" });
  });
  it("D04 — equal effective weights do not imply equal recency quality", () => {
    const value = input([["brakes", 20, "DOCUMENT_VERIFIED"], ["brakes", 90, "WORKSHOP_VERIFIED"]]);
    const mileage = structuredClone(value), age = structuredClone(value);
    mileage.evidence = mileage.evidence.map((e, i) => i ? e : { ...e, recordedMileage: 5_000 });
    age.evidence = age.evidence.map((e, i) => i ? e : { ...e, recordedAt: "2025-01-01T00:00:00.000Z" });
    // Effective masses .5 and .85; numerator 86.5, denominator 1.35.
    expect(referenceCalculation(mileage).categories[2]).toMatchObject({ score: 64, evidenceCoverage: 75, confidence: 77 });
    expect(referenceCalculation(age).categories[2]).toMatchObject({ score: 64, evidenceCoverage: 75, confidence: 56 });
  });
  it.each([[74.499, 74, "FAIR"], [74.5, 75, "GOOD"], [74.501, 75, "GOOD"]] as const)(
    "D05 — integrated rounding at %s", (health, score, status) => {
      expect(referenceCalculation(input([["brakes", health, "DOCUMENT_VERIFIED"]])).categories[2]).toMatchObject({ score, status });
    },
  );
  it("D06 — conflicts and two uncertainty events applied before category rounding", () => {
    const value = input([["brakes", 100, "DOCUMENT_VERIFIED"], ["brakes", 0, "OWNER_REPORTED"]]);
    value.conflicts = [{ category: "brakes", description: "one" }, { category: "brakes", description: "two" }];
    value.uncertaintyEvents = 2;
    // 100/1.4*.8=57.142..., .7*5/6*100*.6*.8=28.
    expect(referenceCalculation(value).categories[2]).toMatchObject({
      score: 57, confidence: 28, evidenceCoverage: 78, warnings: ["CONFLICTING_EVIDENCE"],
    });
  });
  it("D07 — saturation above three events; empty categories remain empty", () => {
    const a = { ...asymmetric, uncertaintyEvents: 3 }, b = { ...asymmetric, uncertaintyEvents: 90 };
    assertExact(referenceCalculation(a), referenceCalculation(b));
    expect(referenceCalculation(a).categories[3]).toMatchObject({ score: null, confidence: 0, evidenceCoverage: 0 });
  });
  it("D08 — UNKNOWN contributes count/quality denominator, not score mass", () => {
    const value = input([["brakes", 100, "DOCUMENT_VERIFIED"], ["brakes", 0, "UNKNOWN"], ["brakes", 0, "UNKNOWN"]]);
    expect(referenceCalculation(value).categories[2]).toMatchObject({ score: 100, evidenceCoverage: 67, confidence: 33, evidenceCount: 3 });
  });
  it("D09 — dedup winners supply factors; all original entries supply warnings", () => {
    const value = input([["brakes", 0, "OWNER_REPORTED"], ["brakes", 100, "DOCUMENT_VERIFIED"]]);
    value.evidence = value.evidence.map((e, i) => ({ ...e, sourceKey: "shared",
      positive: i ? "COMPONENT_SERVICE_RECORDED" : "INCIDENT_REPORTED",
      warning: i ? "DAMAGE_REPORTED" : "INCIDENT_REPORTED" }));
    expect(referenceCalculation(value).categories[2]).toMatchObject({
      score: 100, evidenceCount: 1, positiveFactors: ["COMPONENT_SERVICE_RECORDED"],
      warnings: ["INCIDENT_REPORTED", "DAMAGE_REPORTED"],
    });
  });
  it("D10 — unsupported coverage contributes overall coverage, not supported score/confidence", () => {
    const value = input([...triple("maintenance", 100), ...triple("engine_drivetrain", 50), ...triple("brakes", 0),
      ["tires", 100, "OWNER_REPORTED"]]);
    // 38.7+1.8=40.5 ->41; supported numerator/denominator unchanged.
    assertExact({ score: 58, coverage: 41, confidence: 90, status: "FAIR" }, summary(referenceCalculation(value)));
  });
  it("kills wrong calculation paths at dispatch, not by editing a captured result", () => {
    const expected = { score: 58, coverage: 39, confidence: 90, status: "FAIR" };
    const check = (calculate: typeof referenceCalculation) => assertExact(expected, summary(calculate(asymmetric)));
    check(referenceCalculation);
    // A misrouted engine channel changes effective category importance 14 -> 8.
    const wrongChannel: typeof referenceCalculation = value => referenceCalculation({
      ...value, evidence: value.evidence.map(e => e.category === "engine_drivetrain" ? { ...e, category: "electrical_battery" } : e),
    });
    expect(() => check(wrongChannel)).toThrow("ORACLE_MISMATCH");
    const distanceInput = input(triple("maintenance", 100));
    distanceInput.evidence = distanceInput.evidence.map(e => ({ ...e, recordedMileage: 2_500 }));
    const checkDistance = (calculate: typeof referenceCalculation) =>
      assertExact(50, calculate(distanceInput).categories[0].evidenceCoverage);
    checkDistance(referenceCalculation);
    expect(() => checkDistance(value => referenceCalculation({
      ...value, evidence: value.evidence.map(e => ({ ...e, mileageRelevant: false })),
    }))).toThrow("ORACLE_MISMATCH");
  });
});