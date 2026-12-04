/** Seed-only synthetic experiments. Original reference packages are retained,
 * not relabeled as numerical ground truth for the supplemental experiments. */
import { generateCalibrationPackages } from "../lib/healthCalibrationPackage";
import { generateCandidateManifestFixtures } from "./candidateManifestFixtures";
import { syntheticManifestInput } from "./canonicalManifestFixture";
import { canonicalizeHealthInputs, valueCell } from "../lib/canonicalHealthInputManifest";
import { contributionSemantics, domainDefinitions, targetDefinitions } from "../lib/healthTargetDefinitions";
import { freezeResearch } from "../lib/candidateSemanticModels";
import type { ContributionDeclaration, DependencyDeclaration } from "../lib/healthTargetContributions";
import type { MathInput } from "../lib/healthMathEvaluation";

export const mathScenarios = freezeResearch([
  { kind: "asymmetric", days: [1, 3] },
  { kind: "larger_intervals", days: [2, 6] },
  { kind: "supported_zero", days: [0, 4] },
  { kind: "missing", days: [1, null] },
  { kind: "unknown", days: [1, null] },
  { kind: "unsupported", days: [1, null] },
  { kind: "conflict", days: [1, 3] },
  { kind: "unknown_dependence", days: [1, 3] },
  { kind: "exact_duplicate", days: [1, 3] },
  { kind: "changed_contributor", days: [3, 7] },
] as const);
export type MathScenario = typeof mathScenarios[number]["kind"];

export function generateMathFixtures(seed: number) {
  if (!Number.isSafeInteger(seed) || seed < 0) throw new Error("INVALID_SYNTHETIC_SEED");
  const baselines = generateCalibrationPackages(seed);
  const eligible = generateCandidateManifestFixtures(seed)[90].canonicalManifest;
  return baselines.map((baseline, ordinal) => {
    const scenario = mathScenarios[Math.floor(ordinal / 10)];
    const domain = domainDefinitions[ordinal % domainDefinitions.length];
    const raw = syntheticManifestInput(seed);
    const prefix = `SEMANTIC_TEST_ONLY:${seed}:math:${ordinal}`;
    raw.motorcycle.id = `${prefix}:motorcycle`;
    raw.generation = { purpose: "semantic_test", implementation: "recorded-interval-experiment", version: "1" };
    raw.configuration.revision = valueCell("SEMANTIC_TEST_ONLY:revision");
    raw.configuration.support = valueCell("supported");
    raw.eligibility = structuredClone(eligible.eligibility);
    raw.components = scenario.days.map((days, index) => ({
      ...structuredClone(raw.components[0]), id: `${prefix}:component:${index}`,
      slot: valueCell(`SEMANTIC_TEST_ONLY:slot:${index}`),
      eligibility: structuredClone(eligible.components[0].eligibility),
      state: valueCell("CURRENT"), fitment: valueCell("CONFIRMED"),
      // Fixed calendar coordinate, no clock/randomness or inferred actual age.
      installedAt: days === null ? { state: scenario.kind as "missing" | "unknown" | "unsupported" }
        : valueCell(`2023-12-${String(32 - days).padStart(2, "0")}T00:00:00Z`),
    }));
    // Zero means the same recorded coordinate, not missing.
    if (scenario.days[0] === 0) raw.components[0].installedAt = valueCell("2024-01-01T00:00:00Z");
    if (scenario.kind === "conflict") raw.components[1].measurement.states.conflicted = true;
    if (scenario.kind === "exact_duplicate") raw.components.push(structuredClone(raw.components[0]));
    const input = canonicalizeHealthInputs(raw); const m = input.manifest;
    const contributions: ContributionDeclaration[] = m.components.map((row, index) => {
      const id = `${prefix}:contribution:${index}`;
      return {
        contributionId: id, contributionVersion: "contribution/1",
        targetId: "review_target:evidence_quality", targetVersion: "target/1",
        domainId: domain.domainId, domainVersion: domain.domainVersion, reviewFamilyId: domain.includedComponentFamilies[0],
        manifestIdentity: { hash: input.hash, manifestVersion: m.manifestVersion }, generation: m.generation,
        context: { motorcycleId: m.motorcycle.id, configuration: m.configuration, scope: m.scope, effectiveAt: m.effectiveAt },
        source: { collection: "components", recordId: row.id, sourceClass: "component_record" },
        evidenceMeasurementState: { measurement: row.measurement, evidenceAuthority: "not_established" },
        eligibilityDecision: row.eligibility, lineage: { sourceIdentity: id, claimIdentity: id },
        role: "primary", primaryAttribution: id, assertion: "recorded_metadata",
        declarationBasis: "TRUSTED_INTERNAL_REVIEW_ONLY_NOT_AUTHORITY",
      };
    });
    const dependencies: DependencyDeclaration[] = contributions.map((c, index) => ({
      contributionId: c.contributionId,
      classification: scenario.kind === "unknown_dependence" && index === 1 ? "unknown" : "independent",
      dependsOn: [],
    }));
    const experiment: MathInput = {
      input, generation: m.generation,
      request: { definitions: targetDefinitions, domains: domainDefinitions, semantics: contributionSemantics,
        contributions, dependencies },
      bindings: contributions.map((c, index) => ({ domain: domain.domainId,
        coordinate: index === 0 ? "left" : "right", contributionId: c.contributionId })),
    };
    return { fixtureVersion: "metadata-math-fixture/1", seed, ordinal, scenario: scenario.kind,
      domain: domain.domainId, baseline, experiment };
  });
}
export type MathFixture = ReturnType<typeof generateMathFixtures>[number];