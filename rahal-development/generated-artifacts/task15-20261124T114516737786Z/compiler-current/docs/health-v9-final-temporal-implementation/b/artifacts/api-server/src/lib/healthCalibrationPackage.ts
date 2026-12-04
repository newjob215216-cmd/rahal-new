/**
 * Closed synthetic research gate. All identities/definitions are verified BEFORE
 * any candidate or reference assessment. Schema labels do not authenticate real
 * inputs: exact regeneration from the built-in seed-only fixture is required.
 */
import { generateReferenceCalibrationFixtures } from "../test/referenceCalibrationFixtures";
import { candidateDefinitions, freezeResearch } from "./candidateSemanticModels";
import { runCandidate, serializeResearch, verifyCandidateInput, firstResearchDivergence } from "./candidateModelFramework";
import { referenceDefinitions, referenceStatus, splitSemantics, syntheticAdjudicationContract, parseReference, assessReference, referenceDataOnly } from "./healthReferenceContract";
import { analyzeReferenceLeakage } from "./healthReferenceLeakage";
import { evaluateTargetContributions } from "./healthTargetContributions";

export const calibrationProtocol = freezeResearch({
  version: "reference-comparison-protocol/1",
  metrics: "STRUCTURAL_PLACEHOLDER", missing: "ABSTAIN_NO_IMPUTATION",
  conflict: "PRESERVE_NO_WINNER", tolerances: "NONE_ESTABLISHED",
  selection: "NO_RANKING_OR_WINNER", productionGate: "NOT_RUN",
  actualDataset: "NONE", ...referenceStatus,
} as const);

/** Synthetic package builder accepts ONLY seed. No caller parameters or input. */
export function generateCalibrationPackages(seed: number) {
  return generateReferenceCalibrationFixtures(seed).map((fixture) => {
    const candidate = candidateDefinitions[fixture.index % candidateDefinitions.length];
    return {
      packageVersion: "calibration-package/1" as const,
      fixtureIndex: fixture.index, evaluationSeed: seed,
      fixtureVersion: fixture.referenceFixtureVersion,
      input: { manifest: fixture.canonicalManifest, hash: fixture.manifestHash, serialization: fixture.manifestSerialization },
      expectedGeneration: fixture.calculationGeneration,
      targetDefinition: fixture.referenceTarget, domainDefinition: fixture.referenceDomain,
      referenceDefinition: referenceDefinitions.find((r) => r.targetId === fixture.referenceTarget.targetId)!,
      referencePackage: { version: "reference-package/1", references: fixture.syntheticReferences ?? [],
        absence: fixture.syntheticReferences ? "PRESENT" : "MISSING_REFERENCE" },
      candidate, candidateVersion: candidate.candidateVersion, parameterVersion: candidate.parameters.version,
      splitRole: (["CALIBRATION", "VALIDATION", "HELD_OUT", "AUDIT_ONLY"] as const)[fixture.index % 4],
      splitSemantics, syntheticAdjudicationContract, evaluationProtocol: calibrationProtocol,
      targetRequest: {
        definitions: fixture.targetDefinitions, domains: fixture.domainDefinitions, semantics: fixture.contributionSemantics,
        contributions: fixture.contributionDeclarations, dependencies: fixture.dependencyDeclarations,
      },
    };
  });
}
export type CalibrationPackage = ReturnType<typeof generateCalibrationPackages>[number];
const failure = (code: string) => ({
  status: "research_error" as const, code, abstained: true, ...referenceStatus,
  candidateEvaluations: 0, referenceEvaluations: 0, productionGate: "NOT_RUN" as const,
});

/** Two full normalized sets only. No sorting/dedup/repair of caller input. */
export function compareCalibrationPackages(left: unknown, right: unknown) {
  try {
    if (!referenceDataOnly(left) || !referenceDataOnly(right) || !Array.isArray(left) || !Array.isArray(right) ||
      left.length !== 100 || right.length !== 100) return failure("INVALID_PACKAGE_SET");
    // Use only a validated numeric seed to reconstruct trusted origin, never raw input.
    const seed: unknown = left[0]?.evaluationSeed;
    if (typeof seed !== "number" || !Number.isSafeInteger(seed) || seed < 0) return failure("INVALID_SEED");
    const expected = generateCalibrationPackages(seed);
    for (const set of [left, right]) {
      for (let i = 0; i < expected.length; i++) {
        const raw = set[i];
        if (!raw || typeof raw !== "object") return failure("INVALID_PACKAGE");
        // Exact trusted equality closes extra fields, private fields, unknown
        // definitions, model-output references and every version/identity pin.
        if (serializeResearch(raw) !== serializeResearch(expected[i])) return failure("PACKAGE_IDENTITY_MISMATCH");
        if (verifyCandidateInput(raw.input, expected[i].expectedGeneration)) return failure("INVALID_CANONICAL_INPUT");
        if (raw.referencePackage.references.some((r: unknown) => !parseReference(r))) return failure("INVALID_REFERENCE");
      }
    }
    const references = expected.flatMap((p) => p.referencePackage.references);
    const leakage = analyzeReferenceLeakage(references, splitSemantics);
    if (leakage.status === "blocked") return failure("SPLIT_OR_DEPENDENCY_VIOLATION");
    // No candidate/reference evaluation occurred above this line.
    const comparisons = expected.map((p) => {
      const candidate = runCandidate(p.input, p.candidate, p.expectedGeneration);
      const target = evaluateTargetContributions(p.input, p.targetRequest, p.expectedGeneration);
      if (candidate.status === "research_error" || target.status === "research_error") throw new Error("BOUNDED");
      const assessments = p.referencePackage.references.map(assessReference);
      const semanticStates = p.referencePackage.references.map((r) => r.value.expectedSemanticTargetState);
      const domains = candidate.body.physicalDomains.map((d) => ({
        domain: d.domain,
        candidateState: d.state,
        referenceState: d.domain !== p.domainDefinition.domainId ? "NOT_IN_SCOPE"
          : !semanticStates.length ? "MISSING_REFERENCE"
            : semanticStates.includes("contradictory") ? "CONTRADICTORY_REFERENCE" : "abstained",
        difference: d.domain === p.domainDefinition.domainId && (!semanticStates.length || semanticStates.includes("contradictory")),
        candidateAbstained: d.state === "abstained",
        referenceAbstained: d.domain !== p.domainDefinition.domainId || !assessments.length ? null
          : assessments.every((a) => a.state === "abstained"),
        // Contradictory expected semantic assertions are NOT physical answers.
        // Both sides actually abstain; preserve that distinction in the report.
        abstentionDifference: d.domain === p.domainDefinition.domainId && assessments.length > 0 &&
          (d.state === "abstained") !== assessments.every((a) => a.state === "abstained"),
      }));
      return {
        ordinal: p.fixtureIndex, ...referenceStatus, domains,
        candidate, target, referenceAssessments: assessments,
        missingCount: semanticStates.length ? 0 : 1,
        conflictCount: p.referencePackage.references.filter((r) => ["conflicting", "unresolved"].includes(r.conflictState)).length,
        negativeResultCount: domains.some((d) => d.difference) ? 1 : 0,
        comparisonCount: semanticStates.length, abstentionCount: domains.length,
      };
    });
    return {
      status: "research_only" as const, ...referenceStatus, protocol: calibrationProtocol,
      identityVerification: "EXACT_REGENERATED_CANONICAL_AND_VERSIONED_SET" as const,
      leakage, comparisons, firstDivergence: comparisons.findIndex((r) => r.negativeResultCount) < 0 ? null
        : { fixtureOrdinal: comparisons.findIndex((r) => r.negativeResultCount), code: "SEMANTIC_REFERENCE_DIFFERENCE" },
      metrics: { kind: "STRUCTURAL_PLACEHOLDER", comparisons: comparisons.reduce((n, p) => n + p.comparisonCount, 0),
        missing: comparisons.reduce((n, p) => n + p.missingCount, 0),
        conflicts: comparisons.reduce((n, p) => n + p.conflictCount, 0),
        negativeResults: comparisons.reduce((n, p) => n + p.negativeResultCount, 0),
        abstentions: comparisons.reduce((n, p) => n + p.abstentionCount, 0) },
      productionGate: "NOT_RUN" as const, selection: "NO_RANKING_OR_WINNER" as const,
    };
  } catch { return failure("INVALID_PACKAGE_OR_EVALUATION"); }
}

/** Full captures remain in memory; reports expose only divergence coordinates. */
export function compareCalibrationCaptures(before: readonly string[], after: readonly string[]) {
  return firstResearchDivergence(before, after);
}