/** Seed-only additive wrapper; accepts no private manifest, loader or callback. */
import { generateTargetContributionFixtures } from "./targetContributionFixtures";
import { measurementTypes, referenceStatus, type ReferenceRecord } from "../lib/healthReferenceContract";
import { targetDefinitions, domainDefinitions } from "../lib/healthTargetDefinitions";

export function generateReferenceCalibrationFixtures(stableSeed: number) {
  return generateTargetContributionFixtures(stableSeed).map((fixture) => {
    const index = fixture.index;
    const token = (kind: string, ordinal = index) => `TEST_REFERENCE_ONLY:${stableSeed}:${ordinal}:${kind}`;
    const type = measurementTypes[index % measurementTypes.length];
    const target = type === "documented_service" ? targetDefinitions.find((t) => t.targetFamily === "maintenance_compliance")!
      : type === "repair_failure" ? targetDefinitions.find((t) => t.targetFamily === "predicted_wear")!
        : targetDefinitions[index % targetDefinitions.length];
    const domain = domainDefinitions[index % domainDefinitions.length];
    const states = ["consistent", "conflicting", "unresolved", "adjudicated", "rejected", "unavailable"] as const;
    const conflictState = type === "qualified_inspection" && index % 3 === 1 ? "adjudicated" : states[index % states.length];
    const adjudications = { consistent: "NONE", conflicting: "UNRESOLVED", unresolved: "UNRESOLVED",
      adjudicated: "SYNTHETIC_SEMANTIC_CONTRACT/1", rejected: "REJECTED", unavailable: "UNAVAILABLE" } as const;
    const kind = type === "documented_service" ? "maintenance_event" : type === "repair_failure" ? "repair_failure_outcome"
      : ["owner_observation", "ai_ocr_extraction", "telemetry_device"].includes(type) ? "contextual_exposure"
        : type === "qualified_inspection" && conflictState === "adjudicated" ? "adjudicated_observation" : "reference_measurement";
    const reference: ReferenceRecord = {
      referenceId: token("reference"), referenceVersion: "reference/1",
      targetId: target.targetId, targetVersion: target.targetVersion, domainId: domain.domainId, domainVersion: domain.domainVersion,
      scope: { kind: "component", motorcycle: token("bike"), ownerGroup: token("owner"),
        configuration: token("configuration"), configurationGeneration: token("generation"),
        market: token("market", index % 2), component: token("component") },
      observedAt: { representation: "SYNTHETIC_ORDINAL", ordinal: index },
      effectiveAt: { representation: "SYNTHETIC_ORDINAL", ordinal: index },
      measurementType: type, sourceClass: type, kind, method: "SYNTHETIC_METADATA_NO_PHYSICAL_METHOD",
      unit: ["direct_mechanical", "laboratory_instrument"].includes(type) ? "REQUIRED_NOT_ESTABLISHED" : "NOT_APPLICABLE_SEMANTIC",
      value: { representation: "SEMANTIC_STATE_ONLY", physicalValue: null, expectedSemanticTargetState: "abstained" },
      uncertainty: { state: "UNKNOWN", characterization: "NOT_ESTABLISHED" },
      provenance: { origin: "BUILT_IN_SYNTHETIC_FIXTURE", purpose: "TEST_REFERENCE_ONLY",
        extraction: type === "ai_ocr_extraction" ? index % 3 === 0 ? "AI" : "OCR" : "NONE" },
      ...referenceStatus, assessorRole: "NOT_AVAILABLE", evidenceReferenceClass: "SYNTHETIC_METADATA_ONLY",
      conflictState, adjudication: adjudications[conflictState], applicability: "SYNTHETIC_SCOPE_ONLY",
      populationScope: "NO_APPROVED_ACTUAL_DATASET", inclusionCriteria: ["BUILT_IN_SYNTHETIC_METADATA"],
      exclusionCriteria: ["ALL_REAL_WORLD_RECORDS", "ALL_MODEL_OUTPUTS"],
      validationRole: { role: (["CALIBRATION", "VALIDATION", "HELD_OUT", "AUDIT_ONLY"] as const)[index % 4],
        cohort: token("cohort", index % 4), population: "ALL_SYNTHETIC_METADATA" },
      eventIdentity: token("event"), dependency: { classification: "independent", references: [] },
    };
    // Contradiction is a deliberately different SEMANTIC assertion, not condition.
    const contradictory: ReferenceRecord = {
      ...reference, referenceId: token("reference", index + 100),
      kind: kind === "adjudicated_observation" ? "reference_measurement" : kind,
      conflictState: "conflicting", adjudication: "UNRESOLVED",
      value: { ...reference.value, expectedSemanticTargetState: "contradictory" },
      dependency: { classification: "duplicate", references: [reference.referenceId] },
    };
    return {
      ...fixture, referenceFixtureVersion: "reference-fixture/1" as const,
      referenceTarget: target, referenceDomain: domain,
      // Optional absence is explicit. No fabricated fallback reference.
      syntheticReferences: index % 10 === 0 ? undefined
        : index % 10 === 7 ? [reference, contradictory] : [reference],
    };
  });
}

/** No arbitrary-input exporter exists; serialization is regenerated from seed. */
export function exportReferenceCalibrationFixtures(stableSeed: number): string {
  return JSON.stringify(generateReferenceCalibrationFixtures(stableSeed));
}