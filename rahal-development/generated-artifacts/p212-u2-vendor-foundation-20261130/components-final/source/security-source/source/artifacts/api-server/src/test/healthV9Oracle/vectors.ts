import type { Category, CategoryOutput, Evidence, Input, Output, Status } from "./contract";

// Deliberately independent literal order and expected numbers, NOT numerical-oracle calls.
const names: Category[] = [
  "maintenance", "engine_drivetrain", "brakes", "tires", "chain_final_drive",
  "fluids", "electrical_battery", "suspension", "service_history", "evidence_coverage",
];
const at = "2026-01-01T00:00:00.000Z";
const factors = () => ({ warnings: [] as string[], positiveFactors: [] as string[],
  negativeFactors: [] as string[], missingEvidence: [] as string[] });
function category(id: Category, score: number | null, status: Status, confidence: number,
  evidenceCoverage: number, evidenceCount: number): CategoryOutput {
  return { id, score, status, confidence, evidenceCoverage, evidenceCount, ...factors() };
}
function output(rows: CategoryOutput[], score: number | null, status: Status,
  confidence: number, coverage: number): Output {
  return { calculationVersion: "9.0.0", calculatedAt: at, categories: rows,
    overallScore: score, overallStatus: status, confidence, evidenceCoverage: coverage, ...factors() };
}
function documents(health: number, count = 1, provenance: Evidence["provenance"] = "DOCUMENT_VERIFIED"): Evidence[] {
  return names.flatMap(id => Array.from({ length: count }, (_, index) => ({
    id: `${id}:${index}`, sourceKey: `${id}:source:${index}`, category: id, provenance,
    health, recordedAt: at, recordedMileage: 0, mileageRelevant: true,
  })));
}
function input(evidence: Evidence[]): Input { return { asOf: at, currentMileage: 0, evidence }; }
function uniform(score: number | null, status: Status, confidence: number, coverage: number, count: number) {
  return names.map(id => category(id, score, status, confidence, coverage, count));
}
const absent = uniform(null, "INSUFFICIENT_EVIDENCE", 0, 0, 0);
for (const row of absent) row.missingEvidence = ["NO_MEANINGFUL_EVIDENCE"];
const none = output(structuredClone(absent), null, "INSUFFICIENT_EVIDENCE", 0, 0);
none.missingEvidence = ["NO_MEANINGFUL_EVIDENCE"];
const brakeRows = structuredClone(absent);
brakeRows[2] = category("brakes", 100, "GOOD", 67, 44, 1);
const brake = output(brakeRows, null, "INSUFFICIENT_EVIDENCE", 67, 5);
brake.missingEvidence = ["NO_MEANINGFUL_EVIDENCE"];
const conflict = output(uniform(80, "GOOD", 54, 90, 3), 80, "GOOD", 54, 90);
conflict.warnings = ["CONFLICTING_EVIDENCE"];
for (const row of conflict.categories) row.warnings = ["CONFLICTING_EVIDENCE"];

export interface KnownAnswer { id: string; input: Input; expected: Output; derivation: string }
export const knownAnswers: readonly KnownAnswer[] = [
  { id: "K01", input: input([]), expected: none, derivation: "R5/R8: no supported categories; all scores withheld." },
  { id: "K02", input: input(documents(100).filter(item => item.category === "brakes")), expected: brake,
    derivation: "R4: corroboration 2/3; coverage round(400/9)=44, confidence round(200/3)=67. R8: round(11*44/100)=5." },
  { id: "K03", input: input(documents(100)), expected: output(uniform(100, "GOOD", 67, 44, 1), 100, "GOOD", 67, 44),
    derivation: "R4/R8: ten identical supported categories; importance totals 100; quality 1 and corroboration 2/3." },
  { id: "K04", input: input(documents(100, 3)), expected: output(uniform(100, "EXCELLENT", 90, 90, 3), 100, "EXCELLENT", 90, 90),
    derivation: "R4/R5: corroboration 1; confidence and coverage capped at 90, EXCELLENT eligibility satisfied." },
  { id: "K05", input: input(documents(100, 1, "OWNER_REPORTED")), expected: output(uniform(null, "INSUFFICIENT_EVIDENCE", 27, 18, 1), null, "INSUFFICIENT_EVIDENCE", 0, 18),
    derivation: "R4: round(160/9)=18, round(80/3)=27. R5/R8: all categories withheld, so overall confidence is zero." },
  { id: "K06", input: input(documents(100).flatMap(item => Array.from({ length: 40 }, () => ({ ...item })))),
    expected: output(uniform(100, "GOOD", 67, 44, 1), 100, "GOOD", 67, 44),
    derivation: "R2: same source key collapses all 40 equivalent repetitions in each category." },
  { id: "K07", input: { ...input(documents(100, 3)), conflicts: [{ description: "qualification global conflict" }] }, expected: conflict,
    derivation: "R6: score 100*.8=80; confidence 90*.6=54; coverage unchanged." },
  { id: "K08", input: { ...input(documents(100, 3)), uncertaintyEvents: 1 },
    expected: output(uniform(100, "EXCELLENT", 81, 90, 3), 100, "GOOD", 73, 81),
    derivation: "R7/R8: category confidence 90*.9=81; overall round(81*.9)=73; overall coverage 90*.9=81." },
  ...([
    ["K09", 75, "GOOD"], ["K10", 55, "FAIR"],
    ["K11", 30, "ATTENTION_REQUIRED"], ["K12", 29, "CRITICAL"],
  ] as const).map(([id, score, status]) => ({
    id, input: input(documents(score)),
    expected: output(uniform(score, status, 67, 44, 1), score, status, 67, 44),
    derivation: "R5/R8: equal scores retain their value; inclusive thresholds 75/55/30, otherwise CRITICAL.",
  })),
];