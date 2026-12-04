/**
 * Internal research implementations, not plugins or physical-condition models.
 * D08 §§13–14,19,30–31,39–40 motivate these no-forced-scalar policy families.
 * No V9 imports, calibration constants, clocks, I/O or production eligibility.
 */
import { z } from "zod";
import type { canonicalizeHealthInputs } from "./canonicalHealthInputManifest";

export type CanonicalManifest = ReturnType<typeof canonicalizeHealthInputs>["manifest"];
export const semanticDomains = Object.freeze(["configuration", "components", "maintenance", "mileage", "evidence"] as const);
export type SemanticDomain = typeof semanticDomains[number];
export const modelFamilies = Object.freeze(["strict_complete", "domain_conditional", "bounded_partial", "abstention_heavy"] as const);
export type ModelFamily = typeof modelFamilies[number];
// D08 §3 ontology only. No component mapping or V9 category regex is imported.
export const physicalDomains = Object.freeze(["engine_drivetrain", "brakes", "tires_wheels", "chain_final_drive",
  "fluids", "electrical_battery", "suspension_steering"] as const);
const requiredInputs = Object.freeze({
  global: ["configuration.id", "scope.epoch"],
  configuration: ["configuration.revision", "configuration.support"],
  components: ["components[].configurationId", "components[].profileId", "components[].immutableProfileVersion", "components[].state", "components[].fitment"],
  maintenance: ["maintenance[].ruleId", "maintenance[].completedAt", "maintenance[].completedMileage", "maintenance[].ownershipEpoch", "maintenance[].sourceVersion"],
  mileage: ["mileage.value"],
  evidence: ["evidence[].provenance", "evidence[].createdAt"],
});

export type CandidateDefinition = {
  interfaceVersion: "candidate-definition/1";
  candidateId: `research_${ModelFamily}`;
  candidateVersion: string;
  modelFamily: ModelFamily;
  requiredSemanticInputs: typeof requiredInputs;
  excludedInputs: readonly string[];
  handling: {
    missing: "explicit_abstention"; unknown: "explicit_unknown";
    unsupported: "explicit_unsupported"; conflicts: "unresolved_never_select_winner";
    ineligibleDomains: "withhold_and_report"; unavailable: "withhold_no_reconstruction";
  };
  normalizationAssumptions: "canonical-health-input/1:normalization/1:no_repair";
  deterministicOutputContract: "candidate-research-output/1:canonical_json";
  explanationContract: "bounded_codes_and_semantic_domain_refs_only";
  abstentionBehavior: ModelFamily;
  physicalAuthorityRequirement: "established_measurement_required" | "no_physical_value_emitted";
  parameters: {
    version: "no-numerical-parameters/1";
    classification: readonly ["TEST_ONLY", "NOT_CALIBRATED", "NOT_PRODUCTION"];
  };
};

/** Freeze recursively so callers cannot change a later run through shared state. */
export function freezeResearch<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) freezeResearch(child);
    Object.freeze(value);
  }
  return value;
}

export function defineCandidate(modelFamily: ModelFamily, candidateVersion = "1.0.0"): CandidateDefinition {
  if (!modelFamilies.includes(modelFamily) || !/^\d+\.\d+\.\d+$/.test(candidateVersion)) throw new Error("INVALID_CANDIDATE_DEFINITION");
  return freezeResearch({
    interfaceVersion: "candidate-definition/1", candidateId: `research_${modelFamily}`,
    candidateVersion, modelFamily, requiredSemanticInputs: requiredInputs,
    excludedInputs: ["raw_artifacts", "actor_identifiers", "source_text", "deleted_redacted_values",
      "V9_scores_weights_thresholds", "history_as_physical_condition", "unapproved_component_domain_mapping"],
    handling: {
      missing: "explicit_abstention", unknown: "explicit_unknown", unsupported: "explicit_unsupported",
      conflicts: "unresolved_never_select_winner", ineligibleDomains: "withhold_and_report",
      unavailable: "withhold_no_reconstruction",
    },
    normalizationAssumptions: "canonical-health-input/1:normalization/1:no_repair",
    deterministicOutputContract: "candidate-research-output/1:canonical_json",
    explanationContract: "bounded_codes_and_semantic_domain_refs_only",
    abstentionBehavior: modelFamily,
    physicalAuthorityRequirement: modelFamily === "abstention_heavy" ? "established_measurement_required" : "no_physical_value_emitted",
    parameters: { version: "no-numerical-parameters/1", classification: ["TEST_ONLY", "NOT_CALIBRATED", "NOT_PRODUCTION"] },
  });
}
export const candidateDefinitions: readonly CandidateDefinition[] = freezeResearch(modelFamilies.map((family) => defineCandidate(family)));

export const reasonCodes = [
  "MISSING_REQUIRED_INPUT", "UNKNOWN_INPUT", "NULL_INPUT", "UNAVAILABLE_INPUT", "UNSUPPORTED_INPUT",
  "UNRESOLVED_CONFLICT", "INELIGIBLE_DOMAIN", "ELIGIBILITY_UNDECIDED", "NOT_APPLICABLE",
  "INSUFFICIENT_EVIDENCE", "STALE_INPUT", "UNAUTHORIZED_INPUT", "CONTRADICTORY_INPUT",
  "CONTEXT_MISMATCH", "NON_CURRENT_COMPONENT", "FITMENT_NOT_CONFIRMED",
  "NO_EVIDENCE", "AUTHORITY_NOT_ESTABLISHED", "PHYSICAL_AUTHORITY_NOT_ESTABLISHED",
  "REQUIRED_GLOBAL_INPUT_WITHHELD", "COMPLETE_SET_REQUIRED", "PARTIAL_SET_ONLY",
  "NO_SUPPORTED_SEMANTIC_SUBSET", "NOT_A_PHYSICAL_CONDITION_VALUE",
] as const;
export type ReasonCode = typeof reasonCodes[number];
const reasons = (values: readonly ReasonCode[]): ReasonCode[] => [...new Set(values)].sort();
const domainSchema = z.enum(semanticDomains);
const count = z.number().int().nonnegative();
export const semanticBodySchema = z.object({
  state: z.enum(["conditional", "abstained"]),
  reasons: z.array(z.enum(reasonCodes)),
  domains: z.array(z.object({
    domain: domainSchema,
    state: z.enum(["conditional", "partial", "abstained"]),
    value: z.union([
      z.object({ kind: z.literal("withheld"), semantic: z.literal("no_condition_claim") }).strict(),
      z.object({ kind: z.literal("conditional_semantic_set"), semantic: z.literal("required_coordinates_present_not_physical_health"),
        scope: z.enum(["complete_domain", "supported_records_only"]) }).strict(),
    ]),
    reasons: z.array(z.enum(reasonCodes)),
    coverage: z.object({ inspectedRecords: count, supportedRecords: count, withheldRecords: count,
      meaning: z.literal("syntactic_semantic_prerequisites_not_evidence_quality") }).strict(),
    uncertainty: z.literal("NOT_ESTABLISHED"),
    explanationRef: domainSchema,
  }).strict()).length(semanticDomains.length),
  coverage: z.object({ conditionalDomains: z.array(domainSchema), withheldDomains: z.array(domainSchema),
    denominator: z.literal("all_five_semantic_input_domains_no_renormalization") }).strict(),
  physicalCondition: z.literal("NOT_ESTABLISHED"),
  physicalDomains: z.array(z.object({
    domain: z.enum(physicalDomains), state: z.literal("abstained"),
    value: z.null(), reason: z.literal("DOMAIN_MAPPING_AND_CONDITION_MODEL_NOT_ESTABLISHED"),
  }).strict()).length(physicalDomains.length),
  productionEligibility: z.literal("NOT_ESTABLISHED"),
  uncertainty: z.literal("NOT_ESTABLISHED"),
}).strict();
export type SemanticBody = z.infer<typeof semanticBodySchema>;
type Cell = { state: string; value?: unknown };
type Assessment = { reasons: ReasonCode[] };

function cellReasons(cell: Cell): ReasonCode[] {
  switch (cell.state) {
    case "present": return [];
    case "missing": return ["MISSING_REQUIRED_INPUT"];
    case "unknown": return ["UNKNOWN_INPUT"];
    case "null": return ["NULL_INPUT"];
    case "unsupported": return ["UNSUPPORTED_INPUT"];
    default: return ["UNAVAILABLE_INPUT"];
  }
}
function eligibilityReasons(e: CanonicalManifest["eligibility"]): ReasonCode[] {
  const result: ReasonCode[] = [];
  if (e.decision === "ineligible") result.push("INELIGIBLE_DOMAIN");
  if (e.decision === "undecided" || e.states.eligible !== true || e.states.not_applicable === null ||
    Object.values(e.requirementPolicy).includes("not_established") || e.undecidedReasons.length) result.push("ELIGIBILITY_UNDECIDED");
  if (e.decision === "not_applicable" || e.states.not_applicable) result.push("NOT_APPLICABLE");
  const mapping = {
    missing_required_input: "MISSING_REQUIRED_INPUT", unresolved_conflict: "UNRESOLVED_CONFLICT",
    unsupported_configuration: "UNSUPPORTED_INPUT", unsupported_component: "UNSUPPORTED_INPUT",
    insufficient_evidence: "INSUFFICIENT_EVIDENCE", stale_input: "STALE_INPUT",
    unauthorized_input: "UNAUTHORIZED_INPUT", contradictory_input: "CONTRADICTORY_INPUT",
  } as const;
  for (const key of Object.keys(mapping) as (keyof typeof mapping)[]) {
    if (e.states[key] === true || e.blockingStates.includes(key)) result.push(mapping[key]);
    if (e.states[key] === null) result.push("ELIGIBILITY_UNDECIDED");
  }
  return reasons(result);
}
function presentEquals(a: Cell, b: Cell) {
  return a.state === "present" && b.state === "present" && a.value === b.value;
}

/**
 * Requirements are consumed from the validated declaration, not just metadata.
 * The [] contract means at least one record and every named coordinate per
 * contributing record. Bounded-partial may retain other records, never a record
 * missing one of its required coordinates. Semantic eligibility is not authority.
 */
function assessDomains(manifest: CanonicalManifest, definition: CandidateDefinition) {
  const read = (path: string, row?: unknown): Cell => {
    const parts = path.includes("[].") ? path.split("[].")[1].split(".") : path.split(".");
    let value: unknown = row ?? manifest;
    for (const part of parts) value = (value as Record<string, unknown>)[part];
    return value as Cell;
  };
  const globalReasons = reasons(definition.requiredSemanticInputs.global.flatMap((path) => cellReasons(read(path))));
  const domains = semanticDomains.map((domain) => {
    const rows = domain === "components" ? manifest.components
      : domain === "maintenance" ? manifest.maintenance
        : domain === "evidence" ? manifest.evidence : [manifest];
    const assessments: Assessment[] = rows.map((row) => {
      const problems = definition.requiredSemanticInputs[domain].flatMap((path) => cellReasons(read(path, path.includes("[]") ? row : undefined)));
      problems.push(...eligibilityReasons(manifest.eligibility));
      if ("eligibility" in row && row !== manifest) problems.push(...eligibilityReasons(row.eligibility));
      if ("measurement" in row && row.measurement.states.conflicted) problems.push("UNRESOLVED_CONFLICT");
      if (manifest.configuration.support.state === "present" && manifest.configuration.support.value === "unsupported") problems.push("UNSUPPORTED_INPUT");
      if (domain === "components") {
        const component = row as CanonicalManifest["components"][number];
        if (!presentEquals(component.configurationId, manifest.configuration.id)) problems.push("CONTEXT_MISMATCH");
        if (component.state.state === "present" && component.state.value !== "CURRENT") problems.push("NON_CURRENT_COMPONENT");
        if (component.fitment.state === "present" && component.fitment.value !== "CONFIRMED") problems.push("FITMENT_NOT_CONFIRMED");
      }
      if (domain === "maintenance") {
        const maintenance = row as CanonicalManifest["maintenance"][number];
        if (!presentEquals(maintenance.ownershipEpoch, manifest.scope.epoch)) problems.push("CONTEXT_MISMATCH");
      }
      // Current application mileage is not an adjudicated physical reading.
      // Observation conflicts are retained even when current mileage is present.
      if (domain === "mileage") {
        for (const observation of manifest.observations) {
          if (observation.measurement.states.conflicted || observation.eligibility.states.unresolved_conflict) problems.push("UNRESOLVED_CONFLICT");
          problems.push(...eligibilityReasons(observation.eligibility));
        }
      }
      return { reasons: reasons(problems) };
    });
    // Variants of one identity are not independent support. Never retain a
    // "good" version of the same claim while withholding its adverse version.
    for (let index = 0; index < rows.length; index++) {
      const row = rows[index];
      if (!("id" in row)) continue;
      const related = rows.flatMap((other, otherIndex) => "id" in other && other.id === row.id ? assessments[otherIndex].reasons : []);
      assessments[index].reasons = reasons(related);
    }
    return { domain, assessments, reasons: reasons(assessments.flatMap((row) => row.reasons).concat(
      rows.length ? [] : domain === "evidence" ? ["NO_EVIDENCE", "MISSING_REQUIRED_INPUT"] : ["MISSING_REQUIRED_INPUT"],
    )) };
  });
  return { globalReasons, domains };
}

/** Trusted built-in implementations ONLY. No executable callbacks in definitions. */
export function evaluateCandidateSemantics(manifest: CanonicalManifest, definition: CandidateDefinition): SemanticBody {
  const assessed = assessDomains(manifest, definition);
  const complete = assessed.globalReasons.length === 0 && assessed.domains.every((domain) =>
    domain.assessments.length > 0 && domain.reasons.length === 0);
  const domains: SemanticBody["domains"] = assessed.domains.map((domain) => {
    const supported = domain.assessments.filter((row) => row.reasons.length === 0).length;
    const total = domain.assessments.length;
    const partialAllowed = definition.modelFamily === "bounded_partial";
    const withheld = assessed.globalReasons.length > 0 || definition.modelFamily === "abstention_heavy" ||
      (definition.modelFamily === "strict_complete" && !complete) ||
      supported === 0 || (!partialAllowed && supported !== total);
    const state = withheld ? "abstained" : supported === total ? "conditional" : "partial";
    const why = [...domain.reasons, ...assessed.globalReasons, "NOT_A_PHYSICAL_CONDITION_VALUE"] as ReasonCode[];
    if (assessed.globalReasons.length) why.push("REQUIRED_GLOBAL_INPUT_WITHHELD");
    if (definition.modelFamily === "strict_complete" && !complete) why.push("COMPLETE_SET_REQUIRED");
    if (definition.modelFamily === "abstention_heavy") why.push("PHYSICAL_AUTHORITY_NOT_ESTABLISHED");
    if (state === "partial") why.push("PARTIAL_SET_ONLY");
    if (domain.domain === "evidence") why.push("AUTHORITY_NOT_ESTABLISHED");
    return {
      domain: domain.domain, state,
      value: withheld ? { kind: "withheld", semantic: "no_condition_claim" }
        : { kind: "conditional_semantic_set", semantic: "required_coordinates_present_not_physical_health",
          scope: state === "partial" ? "supported_records_only" : "complete_domain" },
      reasons: reasons(why),
      coverage: { inspectedRecords: total, supportedRecords: supported, withheldRecords: total - supported,
        meaning: "syntactic_semantic_prerequisites_not_evidence_quality" },
      uncertainty: "NOT_ESTABLISHED", explanationRef: domain.domain,
    };
  });
  const conditionalDomains = domains.filter((domain) => domain.state !== "abstained").map((domain) => domain.domain);
  return {
    state: conditionalDomains.length ? "conditional" : "abstained",
    reasons: reasons([...domains.flatMap((domain) => domain.reasons), ...(conditionalDomains.length ? [] : ["NO_SUPPORTED_SEMANTIC_SUBSET" as const])]),
    domains, coverage: { conditionalDomains, withheldDomains: domains.filter((domain) => domain.state === "abstained").map((domain) => domain.domain),
      denominator: "all_five_semantic_input_domains_no_renormalization" },
    physicalCondition: "NOT_ESTABLISHED",
    physicalDomains: physicalDomains.map((domain) => ({
      domain, state: "abstained", value: null, reason: "DOMAIN_MAPPING_AND_CONDITION_MODEL_NOT_ESTABLISHED",
    })),
    productionEligibility: "NOT_ESTABLISHED", uncertainty: "NOT_ESTABLISHED",
  };
}