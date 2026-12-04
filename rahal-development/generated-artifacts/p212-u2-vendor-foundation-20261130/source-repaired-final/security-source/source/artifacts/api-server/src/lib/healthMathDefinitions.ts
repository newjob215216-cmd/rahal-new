import { freezeResearch } from "./candidateSemanticModels";

export const mathStatus = freezeResearch(["TEST_ONLY", "NOT_CALIBRATED", "NOT_PRODUCTION"] as const);
export const mathParameters = freezeResearch({
  parameterVersion: "metadata-math-parameters/1",
  entries: [
    { name: "recorded_interval_scale", version: "1", units: "microseconds", default: "86400000000",
      role: "s in x=t/(t+s); arbitrary synthetic normalization, not freshness or wear", status: mathStatus },
    { name: "declared_coordinate_count", version: "1", units: "fixed semantic coordinates", default: "2",
      role: "exactly left and right; denominator of arithmetic functional, never record count", status: mathStatus },
    { name: "coordinate_lower_bound", version: "1", units: "dimensionless", default: "0",
      role: "algebraic nonnegative interval endpoint, never a safety floor or missing-value substitution", status: mathStatus },
    { name: "coordinate_upper_bound", version: "1", units: "dimensionless", default: "1",
      role: "closed outer bound of t/(t+s), never a safety cap or healthy state", status: mathStatus },
  ],
});
/**
 * A NEW diagnostic, not a new interpretation of any review_target at target/1.
 * Recorded-coordinate functionals are neither evidence quality/coverage nor
 * maintenance, eligibility, confidence, physical condition or truth.
 */
export const mathTarget = freezeResearch({
  targetId: "synthetic_metadata:recorded_interval_functional",
  targetVersion: "metadata-functional/1",
  meaning: "Functional of two declared synthetic recorded installation-to-evaluation intervals; not actual age or health.",
  requiredCoordinates: ["left", "right"] as const,
  requiredInputs: ["effectiveAt", "components[].installedAt", "admitted evidence_quality primary_metadata lineage"],
  normalization: "t is exact nonnegative recorded microseconds; x=t/(t+s)",
  bounds: "0 <= x < 1; partial arithmetic enclosure uses closed [0,1]",
  domainMeaning: "Review domain labels scope metadata declarations only; no approved physical component mapping",
  physicalAuthority: false, independenceBenefit: false, status: mathStatus,
  releaseRule: "APPEND_VERSION_NEVER_REINTERPRET",
});
const families = [
  ["conservative_evidence_aggregate", "min(x_left,x_right)", "minimum rational numerator/denominator; no averaging", "both"],
  ["domain_conditional_aggregate", "2*x_left*x_right/(x_left+x_right); zero if either supported x is zero",
    "numerator 2ab; denominator a+b; harmonic functional, not likelihood", "both"],
  ["bounded_partial_aggregate", "(x_left+x_right)/2; absent coordinate gives enclosure [sum_known/2,(sum_known+missing)/2]",
    "sum of declared coordinates divided by fixed 2; partial interval is not imputation or an estimate", "one_for_enclosure_two_for_value"],
  ["abstention_first_aggregate", "x_left*x_right", "product of rational numerators over product of denominators; NOT independent probabilities", "both"],
] as const;
export type MathFamily = typeof families[number][0];
export const mathDefinitions = freezeResearch(families.map(([modelFamily, equation, fraction, sufficiency]) => ({
  candidateId: `research_math:${modelFamily}`, candidateVersion: "1.0.0", modelFamily,
  mathematicalDefinition: { equation, fraction, normalization: mathTarget.normalization,
    bounds: mathTarget.bounds, domainComposition: "per declared domain only; no overall Health aggregate" },
  parameters: mathParameters, parameterVersion: mathParameters.parameterVersion,
  target: mathTarget, inputRequirements: mathTarget.requiredInputs, sufficiency,
  normalizationAssumptions: "canonical-health-input/1:normalization/1:no_repair",
  missingInputBehavior: "no substitution; abstain point; bounded_partial may enclose one missing timestamp",
  unknownBehavior: "unknown coordinate remains unknown; optional algebraic enclosure is not known value",
  unsupportedBehavior: "abstain; no healthy interpretation",
  conflictBehavior: "block whole affected domain, preserve reasons; no winner",
  duplicateBehavior: "existing contribution graph conservation; exactly one distinct primary per declared coordinate",
  eligibilityInteraction: "existing target evaluator plus exact required timestamp cells; all blockers consumed",
  dependencyRequirements: "primary_metadata only; independent declaration is admission syntax, never statistical benefit",
  outputSemantics: mathTarget.meaning, uncertainty: "physical uncertainty UNKNOWN; algebraic partial enclosure only",
  abstentionBehavior: "all physical targets always abstain; domain point requires both distinct admissible coordinates",
  explanationContract: "bounded reason codes, coordinate names and run-scoped contribution references only",
  status: mathStatus,
})));
export type MathDefinition = typeof mathDefinitions[number];