/** Pure internal metadata contracts. Parsing is NOT provenance authentication. */
import { z } from "zod";
import { freezeResearch, physicalDomains } from "./candidateSemanticModels";
import { targetDefinitions, targetFamilies, type TargetFamily } from "./healthTargetDefinitions";

export const referenceStatus = freezeResearch({
  validation: "NOT_VALIDATED", production: "NOT_PRODUCTION",
  authority: "REFERENCE_AUTHORITY_NOT_ESTABLISHED",
} as const);
export const measurementTypes = Object.freeze([
  "direct_mechanical", "laboratory_instrument", "qualified_inspection", "documented_service",
  "repair_failure", "owner_observation", "ai_ocr_extraction", "telemetry_device",
] as const);
export const referenceKinds = Object.freeze([
  "reference_measurement", "adjudicated_observation", "repair_failure_outcome", "maintenance_event", "contextual_exposure",
] as const);
export const splitRoles = Object.freeze(["CALIBRATION", "VALIDATION", "HELD_OUT", "AUDIT_ONLY"] as const);
const requirements: Record<TargetFamily, readonly string[]> = {
  observed_condition: ["qualified_scoped_inspection_or_instrument", "authenticated_method_unit_time_uncertainty"],
  predicted_wear: ["longitudinal_outcome", "exposure_and_time", "independent_reference_outcome"],
  maintenance_compliance: ["authoritative_versioned_obligation", "actual_scoped_service_completion"],
  evidence_quality: ["source_and_provenance_adjudication"],
  evidence_coverage: ["approved_target_prerequisite_set"],
  confidence: ["justified_claim_specific_calibration_and_verification"],
  uncertainty: ["measurement_and_model_uncertainty_characterization"],
  safety_finding: ["qualified_scoped_safety_observation", "supported_severity_and_adjudication"],
  eligibility: ["approved_prerequisite_judgment"],
  overall_condition_target: ["independently_defined_whole_subject_semantics", "independent_validation"],
};
export const referenceDefinitions = freezeResearch(targetDefinitions.map((target) => ({
  referenceDefinitionId: `review_reference:${target.targetFamily}`,
  referenceVersion: "reference/1" as const,
  targetId: target.targetId, targetVersion: target.targetVersion,
  theoreticalPossibility: "CONDITIONAL_ON_FUTURE_REVIEW" as const,
  requirements: requirements[target.targetFamily], ...referenceStatus,
  physicalValue: null, releaseRule: "APPEND_VERSION_NEVER_REINTERPRET" as const,
})));
export const splitSemantics = freezeResearch({
  version: "reference-split/1",
  motorcycle: "DISJOINT_ALL_ROLES", owner: "DISJOINT_ALL_ROLES",
  configurationGeneration: "DISJOINT_ALL_ROLES", market: "DECLARED_SHARED_STRATUM_NOT_INDEPENDENCE",
  event: "TRANSITIVE_GROUP_DISJOINT_ALL_ROLES", dependency: "TRANSITIVE_GROUP_DISJOINT_ALL_ROLES",
} as const);
export const syntheticAdjudicationContract = freezeResearch({
  version: "SYNTHETIC_SEMANTIC_CONTRACT/1",
  scope: "BUILT_IN_TEST_METADATA_ONLY",
  decision: "EXPLICIT_FIXTURE_SEMANTIC_STATE_NOT_AUTOMATIC_WINNER",
  assessor: "NOT_AVAILABLE", realWorldProcess: "NOT_ESTABLISHED",
  physicalAuthority: false, ...referenceStatus,
} as const);
/** Numeric synthetic tokens only: never provider IDs, names or arbitrary text. */
export const syntheticToken = z.string().regex(/^TEST_REFERENCE_ONLY:\d+:\d+:(bike|owner|configuration|component|generation|market|event|reference|cohort)$/);
const time = z.object({ representation: z.literal("SYNTHETIC_ORDINAL"), ordinal: z.number().int().nonnegative().safe() }).strict();
const scope = z.object({
  kind: z.enum(["subject", "configuration", "component"]),
  motorcycle: syntheticToken, ownerGroup: syntheticToken, configuration: syntheticToken,
  configurationGeneration: syntheticToken, market: syntheticToken,
  component: syntheticToken.nullable(),
}).strict();
// Keep the schema private: callers cannot mutate a Zod definition used by later runs.
const referenceRecordSchema = z.object({
  referenceId: syntheticToken, referenceVersion: z.literal("reference/1"),
  targetId: z.enum(targetFamilies.map((f) => `review_target:${f}`) as [string, ...string[]]),
  targetVersion: z.literal("target/1"),
  domainId: z.enum(physicalDomains).nullable(), domainVersion: z.literal("domain/1").nullable(),
  scope, observedAt: time, effectiveAt: time,
  measurementType: z.enum(measurementTypes), kind: z.enum(referenceKinds),
  method: z.literal("SYNTHETIC_METADATA_NO_PHYSICAL_METHOD"),
  unit: z.enum(["NOT_APPLICABLE_SEMANTIC", "REQUIRED_NOT_ESTABLISHED"]),
  value: z.object({ representation: z.literal("SEMANTIC_STATE_ONLY"), physicalValue: z.null(),
    expectedSemanticTargetState: z.enum(["abstained", "contradictory"]) }).strict(),
  uncertainty: z.object({ state: z.literal("UNKNOWN"), characterization: z.literal("NOT_ESTABLISHED") }).strict(),
  sourceClass: z.enum(measurementTypes),
  provenance: z.object({ origin: z.literal("BUILT_IN_SYNTHETIC_FIXTURE"), purpose: z.literal("TEST_REFERENCE_ONLY"),
    extraction: z.enum(["NONE", "AI", "OCR"]) }).strict(),
  authority: z.literal("REFERENCE_AUTHORITY_NOT_ESTABLISHED"),
  validation: z.literal("NOT_VALIDATED"), production: z.literal("NOT_PRODUCTION"),
  assessorRole: z.literal("NOT_AVAILABLE"), evidenceReferenceClass: z.literal("SYNTHETIC_METADATA_ONLY"),
  conflictState: z.enum(["consistent", "conflicting", "unresolved", "adjudicated", "rejected", "unavailable"]),
  adjudication: z.enum(["NONE", "UNRESOLVED", "SYNTHETIC_SEMANTIC_CONTRACT/1", "REJECTED", "UNAVAILABLE"]),
  applicability: z.enum(["SYNTHETIC_SCOPE_ONLY", "UNKNOWN", "NOT_APPLICABLE"]),
  populationScope: z.literal("NO_APPROVED_ACTUAL_DATASET"),
  inclusionCriteria: z.tuple([z.literal("BUILT_IN_SYNTHETIC_METADATA")]),
  exclusionCriteria: z.tuple([z.literal("ALL_REAL_WORLD_RECORDS"), z.literal("ALL_MODEL_OUTPUTS")]),
  validationRole: z.object({ role: z.enum(splitRoles), cohort: syntheticToken,
    population: z.literal("ALL_SYNTHETIC_METADATA") }).strict(),
  eventIdentity: syntheticToken,
  dependency: z.object({ classification: z.enum(["independent", "dependent", "duplicate", "unknown"]),
    references: z.array(syntheticToken) }).strict(),
}).strict().superRefine((r, ctx) => {
  const bad = () => ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_REFERENCE_SEMANTICS" });
  const suffix = (v: string, s: string) => v.endsWith(`:${s}`);
  if (!suffix(r.referenceId, "reference") || !suffix(r.eventIdentity, "event") ||
    !suffix(r.scope.motorcycle, "bike") || !suffix(r.scope.ownerGroup, "owner") ||
    !suffix(r.scope.configuration, "configuration") || !suffix(r.scope.configurationGeneration, "generation") ||
    !suffix(r.scope.market, "market") || !suffix(r.validationRole.cohort, "cohort") ||
    r.dependency.references.some((v) => !suffix(v, "reference"))) bad();
  if ((r.scope.kind === "component") !== (r.scope.component !== null) ||
    (r.scope.component !== null && !suffix(r.scope.component, "component"))) bad();
  if ((r.domainId === null) !== (r.domainVersion === null) || r.sourceClass !== r.measurementType) bad();
  const allowed = {
    direct_mechanical: ["reference_measurement"], laboratory_instrument: ["reference_measurement"],
    qualified_inspection: ["reference_measurement", "adjudicated_observation"],
    documented_service: ["maintenance_event"], repair_failure: ["repair_failure_outcome"],
    owner_observation: ["contextual_exposure"], ai_ocr_extraction: ["contextual_exposure"], telemetry_device: ["contextual_exposure"],
  };
  if (!allowed[r.measurementType].includes(r.kind)) bad();
  if (r.kind === "maintenance_event" && r.targetId !== "review_target:maintenance_compliance") bad();
  if (r.kind === "repair_failure_outcome" && r.targetId !== "review_target:predicted_wear") bad();
  const physicalMethod = ["direct_mechanical", "laboratory_instrument"].includes(r.measurementType);
  if ((r.unit === "REQUIRED_NOT_ESTABLISHED") !== physicalMethod) bad();
  if ((r.provenance.extraction !== "NONE") !== (r.measurementType === "ai_ocr_extraction")) bad();
  const adjudications = { consistent: "NONE", conflicting: "UNRESOLVED", unresolved: "UNRESOLVED",
    adjudicated: "SYNTHETIC_SEMANTIC_CONTRACT/1", rejected: "REJECTED", unavailable: "UNAVAILABLE" };
  if (r.adjudication !== adjudications[r.conflictState] ||
    (r.kind === "adjudicated_observation" && r.conflictState !== "adjudicated")) bad();
  if (r.value.expectedSemanticTargetState === "contradictory" &&
    !["conflicting", "unresolved"].includes(r.conflictState)) bad();
});
export type ReferenceRecord = z.infer<typeof referenceRecordSchema>;

/** Reject accessors, callbacks, hidden fields, cyclic or lossy JSON before parsing. */
export function referenceDataOnly(value: unknown, ancestors = new Set<object>()): boolean {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (!value || typeof value !== "object" || ancestors.has(value)) return false;
  if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype) return false;
  if (Array.isArray(value) && Object.keys(value).length !== value.length) return false;
  const next = new Set(ancestors).add(value);
  return Reflect.ownKeys(value).every((key) => {
    if (Array.isArray(value) && key === "length") return true;
    const d = Object.getOwnPropertyDescriptor(value, key)!;
    if (Array.isArray(value) && (typeof key !== "string" || !/^(0|[1-9]\d*)$/.test(key) || Number(key) >= value.length)) return false;
    return typeof key === "string" && d.enumerable && "value" in d && referenceDataOnly(d.value, next);
  });
}
export function parseReference(value: unknown) {
  try {
    if (!referenceDataOnly(value)) return null;
    const parsed = referenceRecordSchema.safeParse(value);
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}
/** Output deliberately omits identifiers and never upgrades synthetic adjudication. */
export function assessReference(value: unknown) {
  const r = parseReference(value);
  return {
    ...referenceStatus, state: "abstained" as const, physicalValue: null, independenceBenefit: false,
    code: !r ? "INVALID_REFERENCE" : r.conflictState === "adjudicated" ? "SYNTHETIC_ADJUDICATION_NOT_AUTHORITY"
      : ["conflicting", "unresolved"].includes(r.conflictState) ? "UNRESOLVED_CONFLICT"
        : r.conflictState === "rejected" ? "REFERENCE_REJECTED"
          : r.conflictState === "unavailable" ? "REFERENCE_UNAVAILABLE" : "REFERENCE_AUTHORITY_NOT_ESTABLISHED",
  };
}