/**
 * Pure semantic prerequisite evaluator, NOT Health V2 or physical verification.
 * Only trusted, already-authorized adapters may supply a requirements contract.
 * No production requirements contract exists. HTTP projections always abstain.
 * Private input identities are used only in memory; no values/IDs leave here.
 */
export const eligibilityStates = [
  "eligible", "insufficient_evidence", "missing_required_input", "unresolved_conflict",
  "unsupported_configuration", "unsupported_component", "stale_input",
  "unauthorized_input", "contradictory_input", "not_applicable",
] as const;
export type EligibilityState = typeof eligibilityStates[number];
type Knowledge = "established" | "not_established";
export type EligibilityScope = "motorcycle" | "component" | "category" | "input";
export type EligibilityRequirement = {
  key: string;
  /** Explicit semantic rule references, not source labels or numerical defaults. */
  authorityRule: string | null;
  sufficiencyRule: string | null;
  freshnessRule: string | null;
  freshnessRequirement: "required" | "not_required" | "not_established";
};
export type EligibilityContract = {
  /** This is a caller-supplied semantic contract, not a production approval. */
  definition: "explicit_semantic_contract";
  reference: string;
  requirements: readonly EligibilityRequirement[];
};
export type EligibilityInput = {
  key: string;
  presence: "present" | "missing" | "deleted" | "redacted" | "unknown";
  authorization: "authorized" | "unauthorized" | "unknown";
  /** Unknown ownership scope is never supplied as today's owner. */
  ownershipScope: "authorized" | "unauthorized" | "unknown";
  evidence: readonly { identity: string; authority: "established" | "unverified" | "unknown" }[];
  authorityRule: string | null;
  sufficiencyRule: string | null;
  freshnessRule: string | null;
  sufficiency: "sufficient" | "insufficient" | "unknown";
  freshness: "current" | "stale" | "unknown" | "not_required";
  /** Freshness is an explicit assessment at this coordinate; never a hidden clock. */
  assessedAsOf: string | null;
  coherence: "coherent" | "contradictory" | "unknown";
  coherenceBasis: string | null;
  /** Caller must establish relevance/materiality under the named semantics. */
  conflict: "none" | "unresolved" | "unknown";
  conflictBasis: string | null;
};
export type EligibilityEvaluation = {
  scope: EligibilityScope;
  contract: EligibilityContract | null;
  applicability: "applicable" | "not_applicable" | "unknown";
  configuration: "supported" | "unsupported" | "unknown";
  component: "supported" | "unsupported" | "not_required" | "unknown";
  configurationRevision: string | null;
  mileageContext: string | null;
  calculationGeneration: string | null;
  asOf: string | null;
  inputs: readonly EligibilityInput[];
};

export function evaluateHealthEligibility(input: EligibilityEvaluation) {
  const states = Object.fromEntries(eligibilityStates.map((state) => [state, null])) as Record<EligibilityState, boolean | null>;
  states.eligible = false;
  const unknowns = new Set<string>();
  const unknownStates = new Set<EligibilityState>();
  const blockers = new Set<EligibilityState>();
  const contract = input.contract;
  // Empty or ambiguous definitions cannot create vacuous eligibility.
  const defined = contract?.definition === "explicit_semantic_contract" && !!contract.reference.trim() && !!contract.requirements.length &&
    contract.requirements.every((r) => r.key.trim()) &&
    new Set(contract.requirements.map((r) => r.key)).size === contract.requirements.length;
  const policy: { requiredInputs: Knowledge; authority: Knowledge; sufficiency: Knowledge; freshness: Knowledge } = {
    requiredInputs: defined ? "established" : "not_established",
    authority: defined && contract!.requirements.every((r) => r.authorityRule?.trim()) ? "established" : "not_established",
    sufficiency: defined && contract!.requirements.every((r) => r.sufficiencyRule?.trim()) ? "established" : "not_established",
    freshness: defined && contract!.requirements.every((r) => r.freshnessRule?.trim() && r.freshnessRequirement !== "not_established") ? "established" : "not_established",
  };
  for (const [key, value] of Object.entries(policy)) if (value === "not_established") unknowns.add(`${key}_not_established`);
  const block = (state: EligibilityState) => { states[state] = true; blockers.add(state); };
  const unknown = (reason: string, ...affected: EligibilityState[]) => {
    unknowns.add(reason);
    for (const state of affected) unknownStates.add(state);
  };
  states.not_applicable = input.applicability === "unknown" ? null : input.applicability === "not_applicable";
  if (input.applicability === "unknown") unknowns.add("applicability_not_established");
  if (input.applicability !== "not_applicable") {
    for (const [support, state] of [[input.configuration, "unsupported_configuration"], [input.component, "unsupported_component"]] as const) {
      if (support === "unknown") unknowns.add(`${state}_not_established`);
      else if (support === "unsupported") block(state);
      else states[state] = false;
    }
    // Pinned context must be supplied, not inferred from a current reader/row.
    for (const key of ["configurationRevision", "mileageContext", "calculationGeneration"] as const) {
      if (input[key] == null || input[key] === "") unknowns.add(`${key}_not_established`);
    }
    if (defined) {
      for (const state of ["insufficient_evidence", "missing_required_input", "unresolved_conflict", "stale_input", "unauthorized_input", "contradictory_input"] as const) states[state] = false;
      for (const requirement of contract!.requirements) {
        const entries = input.inputs.filter((fact) => fact.key === requirement.key);
        if (!entries.length) {
          block("missing_required_input");
          unknown("unavailable_input_not_examined", "insufficient_evidence", "stale_input", "contradictory_input", "unresolved_conflict");
          continue;
        }
        // No counts, votes, source preference or newest-wins. Repetitions cannot
        // improve any predicate; all supplied representations must be usable.
        for (const fact of entries) {
          if (fact.authorization === "unauthorized" || fact.ownershipScope === "unauthorized") {
            block("unauthorized_input");
            unknown("protected_input_not_examined", "missing_required_input", "insufficient_evidence", "stale_input", "contradictory_input", "unresolved_conflict");
            continue; // Do not inspect private content.
          }
          if (fact.authorization === "unknown" || fact.ownershipScope === "unknown") {
            unknown("authorization_not_established", "unauthorized_input", "missing_required_input", "insufficient_evidence", "stale_input", "contradictory_input", "unresolved_conflict"); continue;
          }
          if (fact.presence === "unknown") {
            unknown("presence_not_established", "missing_required_input", "insufficient_evidence", "stale_input", "contradictory_input", "unresolved_conflict"); continue;
          }
          if (fact.presence !== "present") {
            block("missing_required_input");
            unknown("unavailable_input_not_examined", "insufficient_evidence", "stale_input", "contradictory_input", "unresolved_conflict"); continue;
          }
          if (fact.coherence === "contradictory" && fact.coherenceBasis?.trim()) block("contradictory_input");
          else if (fact.coherence !== "coherent") unknown("coherence_not_established", "contradictory_input");
          if (fact.conflict === "unresolved" && fact.conflictBasis?.trim()) block("unresolved_conflict");
          else if (fact.conflict !== "none") unknown("conflict_semantics_not_established", "unresolved_conflict");
          for (const key of ["authorityRule", "sufficiencyRule", "freshnessRule"] as const) {
            if (!requirement[key]?.trim() || fact[key] !== requirement[key]) {
              unknown(`${key}_not_established`, key === "freshnessRule" ? "stale_input" : "insufficient_evidence");
            }
          }
          // Keep canonical evidence identities private and deduplicate without
          // losing adverse variants. Duplicates are never independent support.
          const evidence = new Map<string, Set<string>>();
          for (const item of fact.evidence) {
            const assessments = evidence.get(item.identity) ?? new Set<string>();
            assessments.add(item.authority);
            evidence.set(item.identity, assessments);
          }
          if (!evidence.size || fact.sufficiency === "insufficient") block("insufficient_evidence");
          if (fact.sufficiency === "unknown") unknown("sufficiency_not_established", "insufficient_evidence");
          for (const [identity, assessments] of evidence) {
            if (!identity || assessments.has("unknown")) unknown("evidence_authority_not_established", "insufficient_evidence");
            if (assessments.has("unverified")) block("insufficient_evidence");
          }
          if (requirement.freshnessRequirement === "not_established") unknown("freshness_not_established", "stale_input");
          else if (requirement.freshnessRequirement === "required" &&
            requirement.freshnessRule?.trim() && fact.freshnessRule === requirement.freshnessRule) {
            if (fact.freshness === "unknown" || fact.freshness === "not_required") unknown("freshness_not_established", "stale_input");
            else {
              if (!input.asOf || fact.assessedAsOf !== input.asOf) unknown("freshness_asOf_not_established", "stale_input");
              else if (fact.freshness === "stale") block("stale_input");
            }
          }
        }
      }
    }
  }
  for (const state of unknownStates) if (states[state] !== true) states[state] = null;
  const decision = states.not_applicable === true ? "not_applicable" as const
    : blockers.size ? "ineligible" as const : unknowns.size ? "undecided" as const : "eligible" as const;
  states.eligible = decision === "eligible";
  return {
    scope: input.scope, decision, states, requirementPolicy: policy,
    blockingStates: eligibilityStates.filter((state) => blockers.has(state)),
    undecidedReasons: [...unknowns].sort(),
    productionFormula: "not_established" as const,
  };
}

/** Existing response ONLY, after access checks/redaction. No cross-row queries. */
export function healthEligibilityForResponse(scope: EligibilityScope, proposalDisagreement = false) {
  const result = evaluateHealthEligibility({
    scope, contract: null, applicability: "unknown", configuration: "unknown", component: "unknown",
    configurationRevision: null, mileageContext: null, calculationGeneration: null, asOf: null, inputs: [],
  });
  // Existing documented proposal semantics establish a disagreement, not its
  // relevance to an unapproved formula. It is NOT a production blocking input.
  if (proposalDisagreement) result.states.unresolved_conflict = true;
  return result;
}

const serverFields = new Set([
  // The internal manifest is not a request DTO. Keep the established denial
  // precedence/preflight paths, including malformed commands and old receipts.
  "manifest", "canonicalManifest", "canonical_manifest", "healthInputManifest", "health_input_manifest",
  "canonicalHealthInputManifest", "canonical_health_input_manifest", "inputManifest", "input_manifest",
  "canonicalHash", "canonical_hash", "manifestHash", "manifest_hash", "canonicalManifestHash", "canonical_manifest_hash",
  "authorityState", "authority_state", "calculationGeneration", "calculation_generation",
  "healthEligibility", "health_eligibility", "eligibility", "eligibilityState", "eligibility_state",
  "eligibilityStatus", "eligibility_status", "eligibilityOverride", "eligibility_override",
  "healthAuthority", "health_authority", "healthAuthorityOverride", "health_authority_override",
  "sufficientEvidence", "sufficient_evidence", "sufficientEvidenceApproval", "sufficient_evidence_approval",
  "eligibilityApproval", "eligibility_approval", "adjudicationOutcome", "adjudication_outcome",
  "conflictResolution", "conflict_resolution", "isEligible", "is_eligible",
  "healthEligibilityState", "health_eligibility_state", "healthEligibilityOverride", "health_eligibility_override",
  "eligibilityDecision", "eligibility_decision", "eligibilityRequirements", "eligibility_requirements",
  "sufficientEvidenceApproved", "sufficient_evidence_approved", "healthAuthorityStatus", "health_authority_status",
]);
export function hasForbiddenHealthEligibilityInput(input: unknown): boolean {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  return Object.entries(input).some(([key, value]) => serverFields.has(key) ||
    (["data", "component", "initialService", "ride"].includes(key) && hasForbiddenHealthEligibilityInput(value)));
}