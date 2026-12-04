/**
 * Closed, seed-only research runner; NOT the production calibration gate.
 * The older same-candidate calibration comparator remains unchanged.
 */
import { generateMathFixtures, type MathFixture } from "../test/healthMathFixtures";
import { expectedMathOutput, expectedReferenceCode } from "../test/healthMathOracle";
import { mathDefinitions, mathParameters, mathTarget } from "./healthMathDefinitions";
import { evaluateMath, type MathOutput } from "./healthMathEvaluation";
import { freezeResearch } from "./candidateSemanticModels";
import { serializeResearch, verifyCandidateInput, firstResearchDivergence } from "./candidateModelFramework";
import { assessReference, parseReference, referenceDataOnly, referenceDefinitions, referenceStatus, splitSemantics } from "./healthReferenceContract";
import { analyzeReferenceLeakage } from "./healthReferenceLeakage";
import { domainDefinitions, targetDefinitions, contributionSemantics } from "./healthTargetDefinitions";

export const mathGateProtocol = freezeResearch({
  version: "metadata-math-gate/1", seed: 20260719, requiredFixtures: 100,
  tolerance: "EXACT_RATIONAL_ZERO_MISMATCH", oracle: "HAND_COMPUTED_SPEC/1",
  meaning: "SYNTHETIC_METADATA_MATHEMATICS_IMPLEMENTATION_ONLY",
  physicalModelGate: "NOT_RUN", physicalReferenceAuthority: "NOT_ESTABLISHED",
  selection: "NO_RANKING_OR_WINNER",
});
export function generateMathAssignments(seed = mathGateProtocol.seed) {
  return generateMathFixtures(seed).map((fixture) => ({
    fixture,
    assignments: mathDefinitions.map((definition) => ({
      definition, experiment: fixture.experiment,
      referencePackage: fixture.baseline.referencePackage,
      referenceDefinitions, targetDefinitions, domainDefinitions, contributionSemantics,
    })),
  }));
}
export type MathCapture = {
  ordinal: number; models: MathOutput[]; referenceAssessments: ReturnType<typeof assessReference>[];
};
type Difference = {
  fixtureOrdinal: number; candidateId: string; candidateVersion: string; parameterVersion: string;
  targetId: string; targetVersion: string; domain: string | null; field: string;
  category: "numerical" | "abstention" | "explanation" | "structure" | "reference";
};
const fail = (code: string) => ({ status: "research_error" as const, code, candidateEvaluations: 0, referenceEvaluations: 0,
  implementationGate: "FAIL" as const, physicalModelGate: "NOT_RUN" as const });

/** Only expected-schema paths are reported; never echo unknown input fields. */
function differingPaths(expected: unknown, actual: unknown, path = ""): string[] {
  if (serializeResearch(expected) === serializeResearch(actual)) return [];
  if (expected === null || typeof expected !== "object" || actual === null || typeof actual !== "object")
    return [path];
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual)) return [path];
    const result = expected.flatMap((item, index) => differingPaths(item, actual[index], path ? `${path}.${index}` : String(index)));
    if (expected.length !== actual.length) result.push(path ? `${path}.length` : "length");
    return result;
  }
  const wanted = expected as Record<string, unknown>; const got = actual as Record<string, unknown>;
  const paths = Object.keys(wanted).flatMap((key) => differingPaths(wanted[key], got[key], path ? `${path}.${key}` : key));
  if (Object.keys(got).some((key) => !(key in wanted))) paths.push(`${path}.UNEXPECTED_FIELD`);
  return paths;
}
function referenceExpected(fixture: MathFixture) {
  return fixture.baseline.referencePackage.references.map((reference) => ({
    ...referenceStatus, state: "abstained", physicalValue: null, independenceBenefit: false,
    code: expectedReferenceCode(reference.conflictState),
  }));
}

/** Compare captured results to the independent frozen oracle, NOT to a rerun.
 * Inputs can be corrupted in tests; no supplied value is returned in reports. */
export function compareMathCaptures(seed: number, actual: unknown) {
  try {
    if (!referenceDataOnly(actual) || !Array.isArray(actual)) return fail("INVALID_CAPTURE");
    const fixtures = generateMathFixtures(seed);
    const differences: Difference[] = [];
    const candidateResults = mathDefinitions.map((definition) => {
      let passingCases = 0; let mismatchCount = 0;
      fixtures.forEach((fixture, index) => {
        const capture = actual[index];
        const modelIndex = mathDefinitions.indexOf(definition);
        const expected = expectedMathOutput(fixture, definition.modelFamily);
        const paths = differingPaths(expected, capture?.models?.[modelIndex]);
        if (!capture || capture.ordinal !== index || !Array.isArray(capture.models) ||
          capture.models.length !== mathDefinitions.length ||
          Object.keys(capture).sort().join(",") !== "models,ordinal,referenceAssessments") paths.push("capture.structure");
        const referencePaths = differingPaths(referenceExpected(fixture), capture?.referenceAssessments);
        paths.push(...referencePaths.map((p) => `reference.${p}`));
        if (!paths.length) passingCases++;
        mismatchCount += paths.length;
        for (const field of paths) {
          const domainMatch = /^(?:domains|physicalDomains)\.(\d+)\./.exec(field);
          const physicalMatch = /^physicalTargets\.(\d+)\./.exec(field);
          const referenceMatch = /^reference\.(\d+)\./.exec(field);
          const reference = referenceMatch ? fixture.baseline.referencePackage.references[Number(referenceMatch[1])] : undefined;
          const target = physicalMatch ? targetDefinitions[Number(physicalMatch[1])] : undefined;
          const category = field.startsWith("reference.") ? "reference" as const
            : /numerator|denominator|enclosure|\.value($|\.)/.test(field) ? "numerical" as const
              : /abstained|semanticState|\.state$/.test(field) ? "abstention" as const
                : /reasons|explanation/.test(field) ? "explanation" as const : "structure" as const;
          differences.push({ fixtureOrdinal: index, candidateId: definition.candidateId,
            candidateVersion: definition.candidateVersion, parameterVersion: definition.parameterVersion,
            targetId: reference?.targetId ?? target?.targetId ?? expected.targetId,
            targetVersion: reference?.targetVersion ?? target?.targetVersion ?? expected.targetVersion,
            domain: reference?.domainId ?? (domainMatch ? domainDefinitions[Number(domainMatch[1])]?.domainId ?? null : null), field, category });
        }
      });
      return { candidateId: definition.candidateId, candidateVersion: definition.candidateVersion,
        parameterVersion: definition.parameterVersion, passingCases, mismatchCount,
        status: passingCases === 100 && actual.length === 100 ? "PASS" : "FAIL" };
    });
    const wrongLength = actual.length !== 100;
    return {
      status: "research_only" as const,
      implementationGate: !wrongLength && differences.length === 0 ? "PASS" : "FAIL",
      captureLengthMismatch: wrongLength, candidateResults, differences,
      firstDivergence: differences[0] ?? null,
      firstNumericalDivergence: differences.find((d) => d.category === "numerical") ?? null,
      errorCategories: Object.fromEntries(["numerical", "abstention", "explanation", "structure", "reference"]
        .map((category) => [category, differences.filter((d) => d.category === category).length])),
      physicalModelGate: "NOT_RUN", selection: "NO_RANKING_OR_WINNER",
    };
  } catch { return fail("INVALID_CAPTURE"); }
}

/** Verify all input, definition, parameter, reference and generation identities
 * BEFORE executing even the first model. Exact regeneration closes forged pairs.
 * No caller callback/plugin or mutable candidate registry exists. */
export function runMathAssignments(raw: unknown) {
  try {
    if (!referenceDataOnly(raw) || !Array.isArray(raw) || raw.length !== 100) return fail("INVALID_ASSIGNMENT_SET");
    const seed: unknown = raw[0]?.fixture?.seed;
    if (typeof seed !== "number" || !Number.isSafeInteger(seed) || seed < 0) return fail("INVALID_SEED");
    const expected = generateMathAssignments(seed);
    for (let i = 0; i < expected.length; i++) {
      if (serializeResearch(raw[i]) !== serializeResearch(expected[i])) return fail("ASSIGNMENT_IDENTITY_MISMATCH");
      const fixture = expected[i].fixture;
      if (verifyCandidateInput(fixture.experiment.input, fixture.experiment.generation) ||
        verifyCandidateInput(fixture.baseline.input, fixture.baseline.expectedGeneration)) return fail("INVALID_CANONICAL_INPUT");
      if (fixture.baseline.referencePackage.references.some((r) => !parseReference(r))) return fail("INVALID_REFERENCE");
    }
    const references = expected.flatMap((p) => p.fixture.baseline.referencePackage.references);
    const leakage = analyzeReferenceLeakage(references, splitSemantics);
    if (leakage.status === "blocked") return fail("REFERENCE_DEPENDENCY_VIOLATION");
    const captures: MathCapture[] = expected.map(({ fixture, assignments }) => {
      const models = assignments.map(({ experiment, definition }) => evaluateMath(experiment, definition));
      if (models.some((model) => model.status === "research_error")) throw new Error("BOUNDED_EVALUATION_ERROR");
      return { ordinal: fixture.ordinal, models: models as MathOutput[],
        referenceAssessments: fixture.baseline.referencePackage.references.map(assessReference) };
    });
    const comparison = compareMathCaptures(seed, captures);
    const candidateComparison = mathDefinitions.flatMap((left, i) => mathDefinitions.slice(i + 1).map((right) => {
      const j = mathDefinitions.indexOf(right);
      return { left: left.candidateId, right: right.candidateId,
        intentionalNumericalDifferences: captures.filter((c) => c.models[i].domains.some((d, k) =>
          serializeResearch(d.value) !== serializeResearch(c.models[j].domains[k].value))).length,
        enclosureDifferences: captures.filter((c) => c.models[i].domains.some((d, k) =>
          serializeResearch(d.enclosure) !== serializeResearch(c.models[j].domains[k].enclosure))).length,
        abstentionDifferences: captures.filter((c) => c.models[i].domains.some((d, k) =>
          d.abstained !== c.models[j].domains[k].abstained)).length };
    }));
    return freezeResearch({
      status: "research_only" as const, protocol: mathGateProtocol, comparison, captures,
      candidateDefinitions: mathDefinitions, parameters: mathParameters, target: mathTarget,
      targetDefinitions, domainDefinitions, contributionSemantics, referenceDefinitions,
      identityVerification: "EXACT_REGENERATED_IDENTICAL_PREEXECUTION", candidateEvaluations: 400, referenceEvaluations: references.length,
      leakage, candidateComparison,
      referenceLimitations: { absentFixtures: expected.filter((p) => !p.fixture.baseline.referencePackage.references.length).length,
        contradictoryAssertions: references.filter((r) => r.value.expectedSemanticTargetState === "contradictory").length,
        physicalAssessmentsAbstained: references.length, numericalReferencesAvailable: 0,
        interpretation: "Contradictory assertions are preserved, never physical answers or repaired labels" },
      referenceComparisons: expected.flatMap(({ fixture }) => fixture.baseline.referencePackage.references.map((r) => ({
        fixtureOrdinal: fixture.ordinal, targetId: r.targetId, targetVersion: r.targetVersion,
        domain: r.domainId, domainVersion: r.domainVersion,
        referenceExpectedSemanticState: r.value.expectedSemanticTargetState, actualSemanticState: "abstained",
        assertionDifference: r.value.expectedSemanticTargetState !== "abstained",
        actualAbstentionDifference: false, physicalValue: null,
        explanation: expectedReferenceCode(r.conflictState), meaning: "SEMANTIC_REFERENCE_ONLY_NOT_PHYSICAL_VALIDATION",
      }))),
      abstentions: mathDefinitions.map((d, index) => ({ candidateId: d.candidateId,
        metadataDomains: captures.reduce((n, c) => n + c.models[index].domains.filter((x) => x.abstained).length, 0),
        physicalTargets: captures.reduce((n, c) => n + c.models[index].physicalTargets.length, 0) })),
      physicalModelGate: "NOT_RUN", selection: "NO_RANKING_OR_WINNER",
    });
  } catch { return fail("INVALID_ASSIGNMENT_OR_EVALUATION"); }
}
export function runMathGate(seed = mathGateProtocol.seed) {
  try { return runMathAssignments(generateMathAssignments(seed)); }
  catch { return fail("INVALID_SYNTHETIC_SEED"); }
}
/** Same candidate rerun determinism is separate from expected-contract checks. */
export function compareMathReruns(before: readonly MathCapture[], after: readonly MathCapture[]) {
  return firstResearchDivergence(before.map(serializeResearch), after.map(serializeResearch));
}