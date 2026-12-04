/** Synthetic structural overlays only, never installed into the production catalog. */
import type { ComponentProfile, ProfileApplicability } from "../lib/componentProfileContract";
import { measurementTypes } from "../lib/healthReferenceContract";

export const exactScope = (configurationId = "TEST_CONFIGURATION_A"): ProfileApplicability => ({
  kind: "exact", configurationId, revision: "TEST_REVISION_1",
  dimensions: { manufacturer: "TEST", model: "TEST_MODEL", modelYear: "2024",
    engineSize: "TEST_ENGINE", market: "TEST_MARKET", variant: "TEST_VARIANT", language: "en" },
});
export const testUnit = () => ({
  quantity: "length" as const, unit: "mm" as const, representation: "EXACT_BASE10_STRING" as const,
  precision: 4, signed: true,
});
export function testProfile(versionNumber = 1, measurementType: typeof measurementTypes[number] = "owner_observation"): ComponentProfile {
  const applicability = exactScope();
  return {
    contractVersion: "component-profile-semantics/1",
    identity: { profileId: `TEST_PROFILE_V${versionNumber}`, componentTypeId: "TEST_TYPE",
      profileKey: "test.profile", versionNumber },
    familyId: "review_family:brake_friction", domainId: "brakes", domainVersion: "domain/1",
    subdomain: { state: "UNAVAILABLE" },
    property: {
      propertyId: "TEST_PROPERTY", kind: "observable", measurable: false,
      unit: testUnit(),
      method: {
        state: "UNAVAILABLE", methodId: { state: "UNAVAILABLE" }, version: { state: "UNAVAILABLE" },
        propertyId: "TEST_PROPERTY", expectedUnit: testUnit(), measurementType, sourceClass: measurementType,
        inputForm: "NO_PHYSICAL_INPUT_ADMITTED", applicability,
        evidenceRequirement: "SCOPED_AUTHENTICATED_EVIDENCE_REQUIRED_NOT_ESTABLISHED",
        authority: "NOT_ESTABLISHED", limitations: "NO_APPROVED_PHYSICAL_PROCEDURE",
        uncertainty: { state: "UNKNOWN" }, timestampSemantics: "OBSERVED_AND_EFFECTIVE_TIMES_REQUIRED_NOT_ESTABLISHED",
      },
      measurementType, sourceClass: measurementType,
      observation: measurementType === "ai_ocr_extraction" ? "EXTRACTION_ONLY"
        : measurementType === "telemetry_device" ? "DEVICE_OBSERVATION_ONLY"
          : measurementType === "documented_service" ? "DOCUMENTATION_ONLY" : "CLAIM_ONLY",
      value: { state: "NOT_MEASURED" },
    },
    applicability, configurationDependency: "EXPLICIT_SCOPE_NO_SOURCE_VERSION_SUBSTITUTION",
    lifecycleRelevance: "DEFINITION_NOT_INSTANCE_OR_INSTALLATION",
    capabilities: { IS: "DESCRIBED", OBSERVED: "DESCRIBED", MEASURED: "UNAVAILABLE",
      DOCUMENTED: "UNAVAILABLE", VERIFIED: "NOT_ESTABLISHED", AUTHENTICATED: "NOT_ESTABLISHED", USABLE_HEALTH: false },
    authority: "NOT_ESTABLISHED", status: "UNAPPROVED_REVIEW_ONLY",
  };
}
export function withScope(p: ComponentProfile, scope: ProfileApplicability) {
  p.applicability = scope;
  p.property.method.applicability = structuredClone(scope);
  return p;
}
export function reordered(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reordered);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).reverse().map(([k, v]) => [k, reordered(v)]));
  return value;
}