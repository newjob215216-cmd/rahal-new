import { describe, expect, it } from "vitest";
import { componentTruthResponse, configurationTruth, hasUnauthorizedTruthInput, isConfigurationSyncEntity, isGarageConfigurationWritePath, withConfigurationTruth } from "./configurationTruth";

describe("configuration truth projection", () => {
  it("separates selection from authority and keeps legacy identity readable", () => {
    expect(configurationTruth({ configurationId: "catalog-id", identityType: "CATALOG" })).toMatchObject({
      basis: "catalog_selected", configurationId: "catalog-id", catalogAuthority: "not_established",
      verification: { status: "unverified", authority: null }, installation: "not_applicable",
    });
    expect(configurationTruth({ configurationId: null, identityType: "LEGACY_FREEFORM" })).toMatchObject({
      basis: "owner_claimed", configurationId: null,
      provenance: { kind: "legacy_owner_record", recordedValue: null },
    });
  });

  it.each(["UNKNOWN", "OWNER_REPORTED", "SYSTEM_TRACKED", "DOCUMENT_PROVIDED", "WORKSHOP_VERIFIED", "MANUFACTURER_VERIFIED"])(
    "preserves recorded provenance %s without treating a label as authority", (provenance) => {
      const truth = configurationTruth({
        configuration_id: "catalog-id", component_profile_id: "profile", state: "CURRENT",
        provenance, fitment_status: "CONFIRMED", is_oem: true, evidence_ids: ["private"],
        source: "AI/workshop/commercial assertion", owner_id: "private-owner",
      }, true);
      expect(truth).toMatchObject({
        basis: "owner_claimed", provenance: { recordedValue: provenance },
        verification: { status: "unverified", authority: null }, installation: "installed",
      });
      expect(JSON.stringify(truth)).not.toMatch(/private|AI\/workshop/);
    },
  );

  it.each([["STAGED", "staged"], ["CURRENT", "installed"], ["REMOVED", "removed"]])(
    "projects %s lifecycle as %s without upgrading verification", (state, installation) => {
      expect(configurationTruth({ state }, true)).toMatchObject({
        installation, verification: { status: "unverified" },
        provenance: { recordedValue: null },
      });
    },
  );

  it("is additive and does not mutate persisted input, snapshots or old receipts", () => {
    const row = Object.freeze({ id: "bike", configurationId: "catalog", currentMileage: "123.4", revision: 3 });
    const { configurationTruth: truth, odometerAuthority, measurementAdjudication, healthEligibility, ...original } = withConfigurationTruth(row);
    expect(healthEligibility.decision).toBe("undecided");
    expect(measurementAdjudication.measurementAuthority).toBe("not_established");
    expect(original).toEqual(row);
    expect(odometerAuthority.authority).toBe("application_current_value");
    expect(truth.verification.status).toBe("unverified");
    const receipt = { removedComponent: { state: "REMOVED" }, component: { state: "CURRENT" }, idempotent: true };
    expect(componentTruthResponse(receipt)).toMatchObject({
      idempotent: true, removedComponent: { configurationTruth: { installation: "removed" } },
      component: { configurationTruth: { installation: "installed" } },
    });
    expect(receipt.component).toEqual({ state: "CURRENT" });
  });
});

describe("owner truth command boundary", () => {
  it("scopes garage and sync guards away from established maintenance/mileage commands", () => {
    for (const path of ["/motorcycles", "/motorcycles/bike", "/motorcycles/bike/parts", "/motorcycles/bike/parts/part"]) {
      expect(isGarageConfigurationWritePath(path)).toBe(true);
    }
    for (const path of [
      "/motorcycles/bike/maintenance-records", "/motorcycles/bike/maintenance-records/record",
      "/motorcycles/bike/maintenance/complete", "/motorcycles/bike/mileage-events",
      "/motorcycles/bike/mileage-corrections", "/motorcycles/bike/health/recalculate",
    ]) expect(isGarageConfigurationWritePath(path)).toBe(false);
    for (const entityType of [undefined, "motorcycle", "part"]) expect(isConfigurationSyncEntity(entityType)).toBe(true);
    for (const entityType of ["maintenance-record", "maintenance-schedule", "ride", "fuel-log", "document"]) {
      expect(isConfigurationSyncEntity(entityType)).toBe(false);
    }
  });
  it.each([
    { configurationTruth: { verification: { status: "verified" } } },
    { verificationAuthority: "manufacturer" }, { verified: true },
    { verification: "workshop_verified" }, { verification: { status: "verified" } },
    { initialService: { provenance: "DOCUMENT_VERIFIED" } },
    { component: { fitmentProvenance: "MANUFACTURER_VERIFIED" } },
    { data: { authority: "AI" } }, { data: { configurationState: "verified" } },
    { data: { verification: "VERIFIED" } },
  ])("rejects server-owned truth input %j", (payload) => {
    expect(hasUnauthorizedTruthInput(payload)).toBe(true);
  });
  it.each([
    { verification: "owner_recorded" }, { provenance: "DOCUMENT_PROVIDED" },
    { component: { source: "Owner says workshop verified", fitmentStatus: "CONFIRMED", fitmentProvenance: "UNKNOWN", oemClassification: "OEM" } },
    { initialService: { performedWork: "Oil change" } },
    { data: { nickname: "Verified", notes: "AI suggested this", currentMileage: 123 } },
  ])("preserves existing owner input without treating it as authority %j", (payload) => {
    expect(hasUnauthorizedTruthInput(payload)).toBe(false);
  });
});