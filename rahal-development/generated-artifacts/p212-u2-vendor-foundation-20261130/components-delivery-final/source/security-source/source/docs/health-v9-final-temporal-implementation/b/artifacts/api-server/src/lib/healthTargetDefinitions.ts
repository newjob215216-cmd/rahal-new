/**
 * Immutable internal review registry. NOT_VALIDATED / NOT_PRODUCTION.
 * These IDs are an unapproved ontology, NOT bindings to production type/profile
 * IDs. No text classification, V9 mapping, calibration or physical model.
 */
import { freezeResearch, physicalDomains } from "./candidateSemanticModels";

export const targetFamilies = Object.freeze([
  "observed_condition", "predicted_wear", "maintenance_compliance",
  "evidence_quality", "evidence_coverage", "confidence", "uncertainty",
  "safety_finding", "eligibility", "overall_condition_target",
] as const);
export type TargetFamily = typeof targetFamilies[number];
export type PhysicalDomain = typeof physicalDomains[number];
export const sourceClasses = Object.freeze(["component_record", "maintenance_record", "document_metadata",
  "mileage_observation", "history_report", "ai_ocr_extraction", "gps_telemetry",
  "authenticated_measurement", "validated_model_output"] as const);
export type SourceClass = typeof sourceClasses[number];
export const dependencyClasses = Object.freeze(["independent", "corroborating", "derived", "dependent", "duplicate", "unknown"] as const);

const catalogRows = [
  ["engine_drivetrain", "Engine & Drivetrain", ["engine_assembly", "clutch_gearbox", "intake_fuel", "engine_cooling_hardware"],
    "Mechanical power generation and internal transmission; not external final drive or fluid condition.",
    ["engine_architecture", "transmission_layout", "cooling_layout"], ["compression_assessment", "mechanical_inspection"],
    ["operating_temperature", "load", "prior_repair"], ["cooling_electrical_cause", "fluid_engine_shared_event"]],
  ["brakes", "Brakes", ["brake_friction", "brake_hydraulics", "integrated_abs"],
    "Scoped braking hardware and integrated braking control; fluid samples belong to Fluids.",
    ["brake_layout", "wheel_position", "abs_architecture"], ["friction_measurement", "hydraulic_function_inspection"],
    ["temperature", "contamination", "recent_service"], ["abs_electrical_overlap", "fluid_hydraulic_shared_event"]],
  ["tires_wheels", "Tires & Wheels", ["tire", "rim", "wheel_bearing"],
    "Identified tire, rim and wheel-bearing instances by position; not steering bearings.",
    ["wheel_position", "tire_specification", "wheel_assembly"], ["tread_inspection", "rim_bearing_inspection"],
    ["pressure", "load", "storage", "shared_impact"], ["incident_steering_braking_overlap"]],
  ["chain_final_drive", "Chain / Final Drive", ["chain_sprocket", "belt_final_drive", "shaft_final_drive"],
    "External final-drive assemblies; not internal gearbox or generic engine service.",
    ["final_drive_architecture", "assembly_generation"], ["assembly_inspection", "scoped_adjustment_observation"],
    ["lubrication", "adjustment", "paired_replacement"], ["chain_sprocket_assembly_dependence"]],
  ["fluids", "Fluids", ["engine_oil", "coolant", "hydraulic_fluid"],
    "Condition of identified fluid itself; a fluid service is not an inspection of its host system.",
    ["fluid_specification", "circuit_identity", "fill_generation"], ["sample_analysis", "scoped_fluid_observation"],
    ["sampling_method", "mixing", "temperature", "service_timing"], ["host_system_common_cause", "service_condition_overlap"]],
  ["electrical_battery", "Electrical / Battery", ["battery", "charging_system", "harness_starter"],
    "Battery, charging and general electrical hardware; excludes integrated ABS and suspension control.",
    ["electrical_architecture", "battery_chemistry", "charging_layout"], ["scoped_electrical_test", "battery_test"],
    ["temperature", "state_of_charge", "accessory_load"], ["battery_charger_common_cause"]],
  ["suspension_steering", "Suspension / Steering", ["fork_shock", "steering_bearing", "integrated_electronic_suspension"],
    "Suspension and steering assemblies including integrated controllers; excludes wheel bearings.",
    ["suspension_architecture", "steering_layout", "position"], ["play_inspection", "damping_inspection"],
    ["setup", "load", "temperature", "shared_impact"], ["electrical_controller_overlap", "wheel_incident_common_cause"]],
] as const;
export const reviewFamilyIds = catalogRows.flatMap((row) => row[2].map((id) => `review_family:${id}`));
export type DomainDefinition = {
  domainId: PhysicalDomain; domainVersion: "domain/1"; name: string;
  status: "UNAPPROVED_REVIEW_CATALOG"; semanticScope: string;
  includedComponentFamilies: readonly string[]; excludedComponentFamilies: readonly string[];
  productionFamilyBindings: readonly never[];
  requiredConfigurationFacts: readonly string[]; requiredEvidenceMeasurement: readonly string[];
  possibleObservationInputs: readonly string[]; knownConfounders: readonly string[];
  dependencyRisks: readonly string[]; abstentionConditions: readonly string[];
  independence: "requires_explicit_claim_source_and_causal_review_never_inferred";
  validationEvidenceRequired: readonly string[];
};
export const domainDefinitions: readonly DomainDefinition[] = freezeResearch(catalogRows.map((row) => {
  const included = row[2].map((id) => `review_family:${id}`);
  return {
    domainId: row[0], domainVersion: "domain/1", name: row[1], status: "UNAPPROVED_REVIEW_CATALOG",
    semanticScope: row[3], includedComponentFamilies: included,
    excludedComponentFamilies: reviewFamilyIds.filter((id) => !included.includes(id)),
    productionFamilyBindings: [],
    requiredConfigurationFacts: ["exact_saved_configuration", "configuration_revision", "instance_slot_generation",
      "immutable_profile_version", ...row[4]],
    requiredEvidenceMeasurement: ["authenticated_subject", "scoped_method_and_time", "units_and_uncertainty",
      "conflict_and_authority_review"],
    possibleObservationInputs: row[5], knownConfounders: row[6], dependencyRisks: row[7],
    abstentionConditions: ["UNAPPROVED_DOMAIN_MAPPING", "MISSING_REQUIRED_INPUT", "UNKNOWN_INPUT",
      "UNSUPPORTED_INPUT", "CONTEXT_MISMATCH", "UNRESOLVED_CONFLICT", "UNKNOWN_DEPENDENCE"],
    independence: "requires_explicit_claim_source_and_causal_review_never_inferred",
    validationEvidenceRequired: ["manufacturer_parts_and_replaceability_review", "qualified_domain_review",
      "annotated_scoped_measurements", "duplicate_and_common_cause_cases", "disjoint_held_out_field_validation"],
  };
}));

const meanings: Record<TargetFamily, string> = {
  observed_condition: "A scoped attribute assessed at an explicit time and method; not a prediction or service proxy.",
  predicted_wear: "A future validated estimate under a declared exposure model; not observed condition or remaining-life certainty.",
  maintenance_compliance: "Work relative to an exactly applicable versioned obligation; completed is not healthy, missing is not unhealthy.",
  evidence_quality: "Claim-specific provenance, method and authority limitations; never the physical state of the subject.",
  evidence_coverage: "Which declared target prerequisites have support; document cardinality is not coverage or condition.",
  confidence: "Justified trust in a particular claim under independent validation; not goodness of physical condition.",
  uncertainty: "Explicit sources of missing knowledge, ambiguity and model limits; not one minus confidence.",
  safety_finding: "A future authenticated scoped finding may constrain presentation or eligibility under separate approved policy.",
  eligibility: "Whether a named target's prerequisites are met; not physical health, access permission or evidence truth.",
  overall_condition_target: "A separately reviewable whole-subject construct; no mandatory aggregation of the other concepts.",
};
const requirements: Record<TargetFamily, readonly string[]> = {
  observed_condition: ["authenticated_measurement", "attribute_unit_method_time", "subject_generation"],
  predicted_wear: ["validated_profile_model", "installation_anchors", "authorized_exposure", "prediction_uncertainty"],
  maintenance_compliance: ["versioned_applicable_rule", "work_scope", "completion_anchors", "obligation_context"],
  evidence_quality: ["scoped_source_metadata", "authority_limitations"],
  evidence_coverage: ["declared_required_input_set", "scoped_source_metadata"],
  confidence: ["claim_specific_validation", "source_independence", "calibration_labels"],
  uncertainty: ["declared_unknowns", "method_limits", "unresolved_dependencies"],
  safety_finding: ["authenticated_subject", "scope", "method", "severity", "applicable_configuration", "conflict_handling"],
  eligibility: ["target_specific_approved_requirements", "authority_sufficiency_freshness"],
  overall_condition_target: ["approved_whole_subject_meaning", "domain_attribution", "causal_conservation", "held_out_validation"],
};
export type TargetDefinition = {
  targetId: `review_target:${TargetFamily}`; targetVersion: "target/1"; targetFamily: TargetFamily;
  semanticMeaning: string; unitDomainMeaning: string; requiredInputs: readonly string[];
  excludedInputs: readonly string[]; applicableConfigurations: string;
  applicableComponents: readonly string[]; applicableDomains: readonly PhysicalDomain[];
  allowedEvidenceTypes: readonly SourceClass[]; measurementRequirements: string;
  eligibilityRequirements: readonly string[]; uncertaintySemantics: string; abstentionSemantics: string;
  explanationContract: "bounded_codes_and_run_scoped_refs";
  knownLimitations: readonly string[]; validationRequirements: readonly string[];
  conflictHandling: "block_unresolved_no_winner";
  admissionRule: "metadata_only" | "withhold_pending_validation";
  validationStatus: "NOT_VALIDATED"; productionInputRequirements: "NOT_FINAL";
};
export const targetDefinitions: readonly TargetDefinition[] = freezeResearch(targetFamilies.map((family) => ({
  targetId: `review_target:${family}` as const, targetVersion: "target/1" as const, targetFamily: family,
  semanticMeaning: meanings[family],
  unitDomainMeaning: family === "observed_condition" ? "Future attribute-specific physical unit; no normalized Health scale defined."
    : family === "predicted_wear" ? "Future model-specific wear unit and horizon; no percentage or lifespan defined."
      : "Semantic only; no scalar, numerical unit, probability, floor or cap authorized.",
  requiredInputs: ["exact_manifest_context", "explicit_source_claim_lineage", ...requirements[family]],
  excludedInputs: ["V9_categories_and_values", "free_text_mapping", "model_name_mapping", "document_count_as_condition",
    "maintenance_as_condition", "gps_as_mechanical_truth", "ai_ocr_as_verification", "private_artifacts_and_actor_ids"],
  applicableConfigurations: "Exact explicitly declared saved context only; unknown is not wildcard; production applicability unapproved.",
  applicableComponents: reviewFamilyIds, applicableDomains: physicalDomains,
  allowedEvidenceTypes: family === "observed_condition" || family === "safety_finding" ? ["authenticated_measurement"]
    : family === "predicted_wear" ? ["validated_model_output"]
      : family === "maintenance_compliance" ? ["maintenance_record"]
        : family === "overall_condition_target" || family === "confidence" ? ["validated_model_output"]
          : ["component_record", "maintenance_record", "document_metadata", "mileage_observation", "history_report"],
  measurementRequirements: family === "observed_condition" || family === "safety_finding"
    ? "Authenticated scoped attribute, method, unit, time, verifier and uncertainty; unavailable in manifest/1."
    : "No physical measurement inferred from records; target-specific future method review required.",
  eligibilityRequirements: ["exact_context", "explicit_target_rules", "no_conflict", "no_unknown_dependence",
    "no_production_authority_from_caller_declarations"],
  uncertaintySemantics: "Preserve absence, ambiguity, conflict and unsupported separately; no numerical conversion.",
  abstentionSemantics: "Withhold target value whenever any required authority, context, method or validation is unavailable.",
  explanationContract: "bounded_codes_and_run_scoped_refs" as const,
  knownLimitations: ["NOT_VALIDATED", "NO_SUFFICIENT_FIELD_LABEL_CLAIM", "NO_PRODUCTION_DOMAIN_BINDING",
    "MANIFEST_NOT_COMPLETE_HISTORICAL_REPLAY", "REQUIREMENTS_ARE_REVIEW_PROPOSALS"],
  validationRequirements: ["mechanical_and_statistical_review", "lawful_scoped_field_labels",
    "independence_and_conflict_annotation", "disjoint_held_out_validation", "target_specific_calibration_if_quantitative"],
  conflictHandling: "block_unresolved_no_winner" as const,
  admissionRule: family === "evidence_quality" ? "metadata_only" as const : "withhold_pending_validation" as const,
  validationStatus: "NOT_VALIDATED" as const, productionInputRequirements: "NOT_FINAL" as const,
})));

export const contributionSemantics = freezeResearch({
  contributionVersion: "contribution/1",
  status: "NOT_VALIDATED",
  primary: "one_explicit_primary_per_source_or_claim_or_row_support_group",
  supporting: "corroborates_without_independence_or_second_primary",
  contextual: "explanatory_only",
  duplicate: "exact_or_same_primary_support_never_adds_primary",
  overlappingDomains: "one_declared_primary_other_domains_context_only",
  causalDependence: "explicit_acyclic_graph_missing_unknown_or_conflict_abstains",
  derived: "inherits_dependency_never_independent",
  excluded: "no_contribution_from_record_existence",
  productionAuthority: "none",
} as const);
export const safetyConstraintContract = freezeResearch({
  version: "safety-constraint/1", status: "NOT_VALIDATED",
  required: requirements.safety_finding,
  authentication: "Qualified authority must authenticate exact subject and verifier; labels are insufficient.",
  scope: "Instance, slot, generation, assessed attribute and effective time.",
  method: "Approved scoped inspection procedure and limitations.",
  severity: "Explicit supported qualitative severity under a reviewed vocabulary; no inferred threshold.",
  applicableConfiguration: "Exact saved configuration and version; unknown or mismatch abstains.",
  conflictHandling: "Unresolved findings remain blocked; no automatic winner.",
  futureEffect: "May constrain presentation or eligibility only after separate validation and policy approval.",
  productionRuleAuthorized: false, numericalConstraint: null, finding: null,
} as const);