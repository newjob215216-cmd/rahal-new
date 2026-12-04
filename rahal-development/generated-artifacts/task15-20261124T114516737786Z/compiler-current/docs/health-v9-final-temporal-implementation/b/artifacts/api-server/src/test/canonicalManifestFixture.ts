/**
 * Test infrastructure only. No CLI, database/HTTP/filesystem access, raw-input
 * import or model output. Numeric seeds can generate ONLY synthetic identities.
 */
import { canonicalizeHealthInputs, manifestInputSchema, manifestMeasurementSchema, missing, unavailable, valueCell, type ManifestInput } from "../lib/canonicalHealthInputManifest";
import { healthEligibilityForResponse } from "../lib/healthEligibility";
import { measurementAdjudication } from "../lib/measurementAdjudication";

export function syntheticManifestInput(stableSeed: number): ManifestInput {
  if (!Number.isSafeInteger(stableSeed) || stableSeed < 0) throw new Error("Synthetic fixture requires a nonnegative safe integer seed");
  const prefix = `SEMANTIC_TEST_ONLY:${stableSeed}`;
  const eligibility = (scope: "motorcycle" | "component") => manifestInputSchema.shape.eligibility.parse(healthEligibilityForResponse(scope));
  return {
    generation: { purpose: "semantic_test", implementation: "SEMANTIC_TEST_ONLY", version: "1" },
    effectiveAt: valueCell("2024-01-01T00:00:00Z"),
    motorcycle: { id: `${prefix}:motorcycle`, revision: valueCell(1) },
    configuration: {
      id: valueCell(`${prefix}:configuration`), revision: unavailable("not_recorded"), basis: "present_catalog_not_historical_pin",
      manufacturer: valueCell("SYNTHETIC"), model: valueCell("SEMANTIC_TEST_ONLY"), modelYear: valueCell(2024),
      engineSize: { state: "unknown" }, market: { state: "unknown" }, variant: { state: "unknown" }, language: { state: "unknown" },
      support: missing(),
    },
    scope: { kind: "authorized_current_read", epoch: valueCell(`${prefix}:epoch`), startedAt: valueCell("2024-01-01T00:00:00Z") },
    mileage: { value: valueCell(0), semantic: "application_current_value", physicalAuthority: "not_established", lineage: "not_established" },
    components: [{
      id: `${prefix}:component`, configurationId: valueCell(`${prefix}:configuration`),
      typeId: valueCell(`${prefix}:type`), slot: valueCell("test-slot"), profileId: valueCell(`${prefix}:profile`),
      immutableProfileVersion: valueCell(1), revision: valueCell(1), state: valueCell("STAGED"),
      fitment: valueCell("UNCONFIRMED"), provenance: valueCell("OWNER_REPORTED"), isOem: { state: "unknown" },
      installedAt: missing(), removedAt: missing(), installedMileage: missing(), removedMileage: missing(),
      overrides: unavailable("privacy_excluded"), measurement: manifestMeasurementSchema.parse(measurementAdjudication({}, "component")),
      eligibility: eligibility("component"),
    }],
    maintenance: [], evidence: [], evidenceLinks: [], observations: [], history: [], eligibility: eligibility("motorcycle"),
  };
}

export function exportCanonicalManifestFixture(stableSeed: number): string {
  const input = syntheticManifestInput(stableSeed);
  const result = canonicalizeHealthInputs(input);
  return JSON.stringify({
    fixtureVersion: 1, stableSeed, motorcycleIdentity: input.motorcycle.id,
    configurationIdentity: input.configuration.id, canonicalManifest: result.manifest,
    manifestHash: result.hash, expectedSemanticEligibility: result.manifest.eligibility,
    calculationGeneration: result.manifest.generation,
  }, null, 2);
}