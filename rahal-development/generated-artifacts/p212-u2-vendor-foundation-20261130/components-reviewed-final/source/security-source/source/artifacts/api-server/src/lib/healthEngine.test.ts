import { describe, expect, it } from "vitest";
import { calculateHealth, mileageDecay, recencyDecay } from "./healthEngine";

const asOf = new Date("2025-01-01T00:00:00.000Z");

describe("Phase 9 pure health engine", () => {
  it("uses exact provenance, corroboration, coverage, and confidence values", () => {
    const result = calculateHealth({
      asOf,
      currentMileage: 1_000,
      evidence: [{
        id: "owner-1", sourceKey: "owner-reports", category: "brakes",
        provenance: "OWNER_REPORTED", health: 80,
      }],
    });
    const brakes = result.categories.find((category) => category.id === "brakes");
    expect(brakes).toMatchObject({
      score: null, evidenceCoverage: 18, confidence: 27,
      status: "INSUFFICIENT_EVIDENCE", evidenceCount: 1,
    });
    expect(result.overallStatus).toBe("INSUFFICIENT_EVIDENCE");
    expect(result.overallScore).toBeNull();
  });

  it("deduplicates repeated owner assertions and caps information confidence", () => {
    const evidence = Array.from({ length: 20 }, (_, index) => ({
      id: `owner-${index}`, sourceKey: "same-owner-report", category: "brakes" as const,
      provenance: "OWNER_REPORTED" as const, health: 100,
    }));
    const result = calculateHealth({ asOf, currentMileage: 0, evidence });
    const brakes = result.categories.find((category) => category.id === "brakes");
    expect(brakes?.evidenceCoverage).toBe(18);
    expect(brakes?.confidence).toBe(27);
    expect(brakes?.status).toBe("INSUFFICIENT_EVIDENCE");
  });

  it("applies deterministic UTC recency and mileage floors", () => {
    expect(recencyDecay(asOf, "2023-01-01T00:00:00.000Z")).toBe(0.25);
    expect(mileageDecay(20_000, 10_000, true)).toBe(0.25);
    expect(mileageDecay(20_000, 10_000, false)).toBe(1);
  });

  it("penalizes conflicts without inventing a component warning", () => {
    const result = calculateHealth({
      asOf,
      currentMileage: 0,
      evidence: [{
        id: "workshop", sourceKey: "workshop", category: "fluids",
        provenance: "WORKSHOP_VERIFIED", health: 90,
      }],
      conflicts: [{ category: "fluids", description: "APPLICABLE_EVIDENCE_CONFLICT" }],
      warnings: ["DAMAGE_REPORTED"],
      uncertaintyEvents: 1,
    });
    const fluids = result.categories.find((category) => category.id === "fluids");
    expect(fluids?.score).toBe(72);
    expect(fluids?.confidence).toBe(31);
    expect(fluids?.warnings).toContain("CONFLICTING_EVIDENCE");
    expect(result.warnings).toContain("DAMAGE_REPORTED");
  });
});