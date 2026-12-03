import { describe, expect, it } from "vitest";
import { generateCandidateManifestFixtures } from "./candidateManifestFixtures";
import { generateTargetContributionFixtures } from "./targetContributionFixtures";
import { evaluateTargetContributions } from "../lib/healthTargetContributions";
import { firstResearchDivergence, runCandidateComparison, serializeResearch } from "../lib/candidateModelFramework";
import { candidateDefinitions } from "../lib/candidateSemanticModels";

describe("additive target fixture preparation, not the 100-bike model gate", () => {
  it("captures and reruns ALL 100 with declarations and existing four-candidate regression", () => {
    const capture = () => generateTargetContributionFixtures(20260719).map((f) => {
      const input = { manifest: f.canonicalManifest, hash: f.manifestHash, serialization: f.manifestSerialization };
      const output = evaluateTargetContributions(input, {
        definitions: f.targetDefinitions, domains: f.domainDefinitions, semantics: f.contributionSemantics,
        contributions: f.contributionDeclarations, dependencies: f.dependencyDeclarations,
      }, f.calculationGeneration);
      expect(output.status).toBe("research_only");
      expect(output.contributions).toHaveLength(1);
      for (const reason of f.expectedAbstentionReasons) expect(output.contributions[0].reasons).toContain(reason);
      expect(output.contributions.every((c) => !c.physicalContribution && !c.independenceBenefit)).toBe(true);
      expect(output.targets).toHaveLength(10);
      expect(output.targets.every((t) => t.value === null && t.state === "abstained")).toBe(true);
      const regression = runCandidateComparison(input, candidateDefinitions, f.calculationGeneration);
      expect(regression.status).toBe("research_only");
      return serializeResearch({ fixture: f, output, regression });
    });
    const first = capture(); const second = capture();
    expect(first).toHaveLength(100);
    expect(second).toEqual(first);
    expect(firstResearchDivergence(first, second)).toBeNull();
    const altered = [...second]; altered[73] += "different";
    expect(firstResearchDivergence(first, altered)?.fixtureIndex).toBe(73);
  });
  it("does not change the original 100 fixture contract or consume a raw input", () => {
    const original = generateCandidateManifestFixtures(20260719);
    const wrapped = generateTargetContributionFixtures(20260719);
    for (let i = 0; i < original.length; i++) {
      for (const key of Object.keys(original[i]) as (keyof typeof original[number])[])
        expect(wrapped[i][key]).toEqual(original[i][key]);
    }
    expect(new Set(wrapped.map((f) => f.contributionDeclarations[0].domainId)).size).toBe(7);
    for (const seed of [-1, NaN, Infinity, 1.2, {}]) expect(() => generateTargetContributionFixtures(seed as number)).toThrow();
  });
});