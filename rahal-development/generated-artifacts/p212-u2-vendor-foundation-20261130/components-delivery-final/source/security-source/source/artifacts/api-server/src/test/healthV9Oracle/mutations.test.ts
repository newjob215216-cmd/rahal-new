import { describe, expect, it } from "vitest";
import { knownAnswers } from "./vectors";
import { referenceCalculation } from "./numerical";
import { runIsolatedQualification, requireIsolationPass } from "./isolation";
import { mutations, type Mutation } from "./sutCompiler";
import type { Input, Category, Evidence } from "./contract";
const row = (category: Category, health: number, id: string): Evidence =>
  ({ id, category, health, provenance: "DOCUMENT_VERIFIED" });
const input = (evidence: Evidence[]): Input => ({ asOf: "2026-01-01T00:00:00.000Z", currentMileage: 10000, evidence });
const triple = (category: Category, health: number) => [0, 1, 2].map(n => row(category, health, `${category}:${n}`));
const extra = [
  input([...triple("maintenance", 100), ...triple("engine_drivetrain", 50), ...triple("brakes", 0)]),
  input([...triple("maintenance", 100), ...triple("engine_drivetrain", 50), row("brakes", 75, "b")]),
  input([...triple("maintenance", 100), ...triple("brakes", 100)]),
  input(triple("maintenance", 100).map(e => ({ ...e, recordedMileage: 2500, mileageRelevant: true }))),
  input([row("brakes", 74.5, "b")]),
  input([{ ...row("brakes", 0, "a"), provenance: "OWNER_REPORTED", sourceKey: "same" },
    { ...row("brakes", 100, "b"), sourceKey: "same" }]),
  input([...triple("maintenance", 100), ...triple("engine_drivetrain", 100),
    ...(["brakes", "tires", "chain_final_drive", "fluids", "electrical_battery", "suspension", "service_history", "evidence_coverage"] as Category[])
      .map(category => ({ ...row(category, 100, category), provenance: "OWNER_REPORTED" as const }))]),
  input([...triple("maintenance", 100), row("engine_drivetrain", 50, "engine"), ...triple("brakes", 0)]),
];
const corpus = [
  ...knownAnswers.map(v => ({ id: v.id, input: v.input, expected: v.expected })),
  ...extra.map((value, i) => ({ id: `mutation-witness:${i}`, input: value, expected: referenceCalculation(value) })),
];
describe("in-memory production-calculator mutation qualification, isolated dispatch", () => {
  it("qualifies the unmodified actual calculator against every independent vector", async () => {
    for (const c of corpus) {
      const result = await runIsolatedQualification({ caseId: c.id, arguments: [0, 0],
        healthInput: c.input, expected: c.expected, fault: "none" }, 5000);
      expect(result.status, c.id).toBe("PASSED");
      requireIsolationPass(result, result.run);
    }
  }, 30000);
  it.each(Object.keys(mutations) as Mutation[])("kills injected %s at actual calculation dispatch", async mutation => {
    let witness: string | undefined;
    const candidates = mutation === "confidence" ? [corpus[corpus.length - 1], ...corpus] : corpus;
    for (const c of candidates) {
      const result = await runIsolatedQualification({ caseId: c.id, arguments: [0, 0],
        healthInput: c.input, expected: c.expected, fault: "none", mutation }, 5000);
      // Compiler/worker failure is not credited as a killed numerical mutation.
      expect(result.events).toContain("DISPATCHED");
      expect(result.events).toContain("ASSERTION_EXECUTED");
      expect(["PASSED", "FAILED"]).toContain(result.status);
      if (result.status === "FAILED") { witness = c.id; break; }
    }
    expect(witness, `SURVIVING_MUTATION:${mutation}`).toBeDefined();
    console.log("DETECTED_CALCULATOR_MUTATION", mutation, witness);
  }, 30000);
});