import { describe, expect, it } from "vitest";
import { assertExact } from "./assertions";
import { publicCodes, type Evidence, type Input } from "./contract";
import { ageFactor, distanceFactor, nearest, referenceCalculation } from "./numerical";
import { knownAnswers } from "./vectors";

describe("independent V9 known-answer qualification (no production comparison)", () => {
  it.each(knownAnswers)("$id — $derivation", ({ input, expected }) => {
    const before = structuredClone(input);
    assertExact(expected, referenceCalculation(input));
    assertExact(before, input, "INPUT_MUTATION");
  });
  it("rejects a deliberately corrupted expected output", () => {
    const vector = knownAnswers[2];
    const corrupt = structuredClone(vector.expected);
    corrupt.confidence = 68;
    expect(() => assertExact(corrupt, referenceCalculation(vector.input))).toThrow("ORACLE_MISMATCH");
    expect(vector.expected.confidence).toBe(67);
  });
  it.each([[0, 0], [0.49999999999999994, 0], [0.5, 1], [1.5, 2], [89.499999999, 89], [89.5, 90]])(
    "independent rounding %s → %s", (value, expected) => expect(nearest(value)).toBe(expected),
  );
  it("covers linear recency boundaries, day flooring and missing/invalid/future dates", () => {
    const at = "2026-01-01T00:00:00.000Z";
    const before = (milliseconds: number) => new Date(Date.parse(at) - milliseconds).toISOString();
    expect(ageFactor(at)).toBe(1);
    expect(ageFactor(at, "not-a-date")).toBe(1);
    expect(ageFactor(at, "2027-01-01")).toBe(1);
    expect(ageFactor(at, before(86_399_999))).toBe(1);
    expect(ageFactor(at, before(86_400_000))).toBe(1 - 1 / 730);
    expect(ageFactor(at, before(365 * 86_400_000))).toBe(0.5);
    expect(ageFactor(at, before(547 * 86_400_000))).toBe(1 - 547 / 730);
    expect(ageFactor(at, before(548 * 86_400_000))).toBe(0.25);
  });
  it("covers mileage relevance, missing mileage and the 7500 km floor", () => {
    expect(distanceFactor(50_000, 0, false)).toBe(1);
    expect(distanceFactor(50_000)).toBe(1);
    expect(distanceFactor(0, 1_000, true)).toBe(1);
    expect(distanceFactor(7_499, 0, true)).toBe(1 - 7_499 / 10_000);
    expect(distanceFactor(7_500, 0, true)).toBe(0.25);
    expect(distanceFactor(7_501, 0, true)).toBe(0.25);
  });
  const single = (provenance: Evidence["provenance"]): Input => ({
    asOf: "2026-01-01T00:00:00.000Z", currentMileage: 0,
    evidence: [{ id: "one", category: "brakes", provenance, health: 100 }],
  });
  it.each([
    ["DOCUMENT_VERIFIED", 44, 67, 100], ["WORKSHOP_VERIFIED", 38, 57, 100],
    ["MANUFACTURER_BACKED_COMPLETION", 33, 50, null], ["SYSTEM_GENERATED", 27, 40, null],
    ["OWNER_REPORTED", 18, 27, null], ["UNKNOWN", 0, 0, null],
  ] as const)("independent provenance %s", (provenance, coverage, confidence, score) => {
    expect(referenceCalculation(single(provenance)).categories[2]).toMatchObject({
      score, evidenceCoverage: coverage, confidence, evidenceCount: 1, missingEvidence: [],
    });
  });
  it("deduplicates by raw authority, preserves equal-authority first-wins and original warnings", () => {
    const base = single("DOCUMENT_VERIFIED");
    const first = { ...base.evidence[0], sourceKey: "shared", health: 20 };
    const duplicate = { ...first, id: "later", health: 100, warning: "DAMAGE_REPORTED" };
    expect(referenceCalculation({ ...base, evidence: [first, duplicate] }).categories[2]).toMatchObject({
      score: 20, evidenceCount: 1, warnings: ["DAMAGE_REPORTED"],
    });
    const weak = { ...first, provenance: "OWNER_REPORTED" as const, health: 100 };
    const old = { ...first, recordedAt: "2020-01-01" };
    expect(referenceCalculation({ ...base, evidence: [weak, old] }).categories[2]).toMatchObject({
      score: null, evidenceCount: 1, evidenceCoverage: 11, confidence: 17,
    });
  });
  it("keeps category-specific conflict local and clamps health without granting support", () => {
    const input = structuredClone(knownAnswers[2].input);
    input.conflicts = [{ category: "brakes", description: "conflict" }];
    const output = referenceCalculation(input);
    expect(output.categories[2]).toMatchObject({ score: 80, confidence: 40, warnings: ["CONFLICTING_EVIDENCE"] });
    expect(output.categories[0]).toEqual(knownAnswers[2].expected.categories[0]);
    const base = single("DOCUMENT_VERIFIED");
    expect(referenceCalculation({ ...base, evidence: [{ ...base.evidence[0], health: -10 }] }).categories[2].score).toBe(0);
    expect(referenceCalculation({ ...base, evidence: [{ ...base.evidence[0], health: 110 }] }).categories[2].score).toBe(100);
  });
  it("enforces reachable public-code caps without inventing warning codes", () => {
    const base = single("DOCUMENT_VERIFIED");
    const evidence = publicCodes.map((code, index) => ({
      ...base.evidence[0], id: `source:${index}`, positive: code, negative: code, warning: code, missing: code,
    }));
    const row = referenceCalculation({ ...base, evidence, warnings: ["PRIVATE_TEXT"] }).categories[2];
    expect(row.positiveFactors).toHaveLength(10);
    expect(row.negativeFactors).toHaveLength(10);
    expect(row.warnings).toHaveLength(12);
    expect(row.missingEvidence).toHaveLength(12);
    expect(row.evidenceCoverage).toBe(90);
    expect(row.confidence).toBe(90);
  });
  it("rejects outside-domain inputs instead of inventing semantics", () => {
    const base = single("DOCUMENT_VERIFIED");
    for (const overrides of [{ currentMileage: NaN }, { currentMileage: -1 },
      { asOf: "bad" }, { uncertaintyEvents: -1 }, { uncertaintyEvents: 0.5 }]) {
      expect(() => referenceCalculation({ ...base, ...overrides })).toThrow("OUTSIDE_ORACLE_DOMAIN");
    }
    expect(() => ageFactor(base.asOf, "March 1 2025")).toThrow("OUTSIDE_ORACLE_DOMAIN");
  });
});