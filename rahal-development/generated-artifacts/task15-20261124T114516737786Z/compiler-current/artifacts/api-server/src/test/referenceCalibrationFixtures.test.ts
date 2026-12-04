import { describe, expect, it } from "vitest";
import { generateReferenceCalibrationFixtures } from "./referenceCalibrationFixtures";
import { generateTargetContributionFixtures } from "./targetContributionFixtures";
import { compareCalibrationCaptures, compareCalibrationPackages, generateCalibrationPackages } from "../lib/healthCalibrationPackage";
import { firstResearchDivergence, runCandidateComparison, serializeResearch } from "../lib/candidateModelFramework";
import { candidateDefinitions } from "../lib/candidateSemanticModels";
import { evaluateTargetContributions } from "../lib/healthTargetContributions";

describe("100-fixture complete reference preparation, NOT production model gate", () => {
  it("preserves all existing fixture fields and never accepts arbitrary input", () => {
    const old = generateTargetContributionFixtures(20260719);
    const added = generateReferenceCalibrationFixtures(20260719);
    old.forEach((f, i) => {
      for (const key of Object.keys(f) as (keyof typeof f)[]) expect(added[i][key]).toEqual(f[key]);
    });
    expect(() => generateReferenceCalibrationFixtures({ privateManifest: {} } as any)).toThrow();
  });
  it("regenerates, captures and reruns every one of 100 plus all four existing candidate policies", () => {
    const capture = () => {
      const fixtures = generateReferenceCalibrationFixtures(20260719);
      const packages = generateCalibrationPackages(20260719);
      const comparison = compareCalibrationPackages(packages, structuredClone(packages));
      expect(comparison.status).toBe("research_only");
      if (comparison.status !== "research_only") throw new Error("EXPECTED_STRUCTURAL_COMPARISON");
      expect(comparison.metrics.missing).toBe(10);
      expect(comparison.metrics.negativeResults).toBe(20);
      expect(comparison.leakage.independenceBenefit).toBe(false);
      expect(comparison.firstDivergence).toEqual({ fixtureOrdinal: 0, code: "SEMANTIC_REFERENCE_DIFFERENCE" });
      return fixtures.map((fixture, index) => {
        const p = packages[index];
        const candidates = runCandidateComparison(p.input, candidateDefinitions, p.expectedGeneration);
        const targets = evaluateTargetContributions(p.input, p.targetRequest, p.expectedGeneration);
        expect(candidates.status).toBe("research_only");
        expect(targets.status).toBe("research_only");
        expect(targets.targets.every((t) => t.value === null && t.state === "abstained")).toBe(true);
        expect(comparison.comparisons[index].domains).toHaveLength(7);
        expect(comparison.comparisons[index].domains.every((d) => d.candidateAbstained && !d.abstentionDifference)).toBe(true);
        return serializeResearch({ fixture, package: p, candidates, targets,
          comparison: comparison.comparisons[index], metrics: comparison.metrics, leakage: comparison.leakage });
      });
    };
    const first = capture(), second = capture();
    expect(first).toHaveLength(100);
    expect(second).toEqual(first);
    expect(compareCalibrationCaptures(first, second)).toBeNull();
    expect(firstResearchDivergence(first, second)).toBeNull();
    second[73] += "deliberate";
    expect(compareCalibrationCaptures(first, second)?.fixtureIndex).toBe(73);
    expect(compareCalibrationCaptures(first, first.slice(0, 99))?.fixtureIndex).toBe(99);
  }, 120000);
});