import { describe, expect, it } from "vitest";
import { hasForbiddenOdometerAuthorityInput, odometerAuthority, withOdometerAuthority } from "./odometerAuthority";
import { shouldApplyRideMileage } from "./privateHistory";

describe("odometer authority response boundary", () => {
  it("distinguishes application authority from physical verification without inventing lineage", () => {
    const row = Object.freeze({ id: "bike", currentMileage: "12.3", ownerId: "private", evidenceId: "secret" });
    const result = withOdometerAuthority(row, "motorcycle");
    expect(result.odometerAuthority).toMatchObject({
      semantic: "authoritative_current_mileage", authority: "application_current_value", verification: "unverified",
      provenance: { lineage: "not_established" }, scope: { motorcycleId: "bike", attribution: "not_projected" },
    });
    const { odometerAuthority: projection, measurementAdjudication, healthEligibility, ...original } = result;
    expect(healthEligibility.decision).toBe("undecided");
    expect(measurementAdjudication.measurementAuthority).toBe("not_established");
    expect(original).toEqual(row);
    expect(JSON.stringify(projection)).not.toMatch(/private|secret|ownerId|evidenceId|epoch/);
    expect(row).not.toHaveProperty("odometerAuthority");
  });
  it.each([
    ["mileage_event", "MANUAL_ENTRY", "reported_mileage"],
    ["mileage_event", "DOCUMENTED", "observed_mileage"],
    ["mileage_correction", "DOCUMENTED", "correction_proposal"],
    ["component", "WORKSHOP_CONFIRMED", "reported_mileage"],
    ["ride", "SYSTEM_TRACKED", "ride_distance"],
  ] as const)("keeps %s / %s distinct and unverified", (subject, source, semantic) => {
    expect(odometerAuthority({ motorcycle_id: "bike", source, provenance: "MANUFACTURER_VERIFIED", status: "APPROVED" }, subject))
      .toMatchObject({ semantic, authority: "not_established", verification: "unverified", scope: { motorcycleId: "bike" } });
  });
  it("does not promote rides or change established finalization rules", () => {
    expect(shouldApplyRideMileage(true, 12, null, { syncStatus: "synced" })).toBe(true);
    expect(shouldApplyRideMileage(true, 12, null, { syncStatus: "active" })).toBe(false);
    expect(shouldApplyRideMileage(false, 12, { syncStatus: "active" }, { syncStatus: "synced" })).toBe(true);
    expect(shouldApplyRideMileage(false, 12, { syncStatus: "synced" }, { syncStatus: "synced" })).toBe(false);
    expect(odometerAuthority({ distanceKm: 12 }, "ride").authority).toBe("not_established");
  });
  it("does not recover private attribution or source text after transfer/deletion", () => {
    const projection = odometerAuthority({ motorcycle_id: "bike", source: "private text", owner_id: "old", evidence_ids: ["secret"] }, "component");
    expect(projection.provenance.recordedSource).toBeNull();
    expect(JSON.stringify(projection)).not.toMatch(/private text|old|secret/);
    expect(odometerAuthority({}, "mileage_event").scope.motorcycleId).toBeNull();
    expect(odometerAuthority({ id: "legacy-partial-receipt" }, "motorcycle").authority).toBe("not_established");
  });
  it.each([
    { odometerAuthority: null }, { authoritative_current_mileage: 10 }, { mileageAuthority: "AI" },
    { data: { mileageProvenance: "OEM" } }, { initialService: { verifiedMileage: 10 } },
    { component: { odometer_verification: "verified" } }, { ride: { authority: "GPS" } },
    { verification: "verified" }, { correctionStatus: "APPROVED" },
  ])("rejects explicit server metadata %j", (input) => {
    expect(hasForbiddenOdometerAuthorityInput(input)).toBe(true);
  });
  it.each([
    { currentMileage: 10 }, { mileage: 10, source: "DOCUMENTED", provenance: "DOCUMENT_PROVIDED" },
    { verification: "owner_recorded" }, { notes: { odometerAuthority: "quote" } },
    { component: { parameterOverrides: { authority: "free text" }, source: "Owner report" } },
    { ride: { distanceKm: 12, route: [] } },
  ])("retains permitted reports and opaque text %j", (input) => {
    expect(hasForbiddenOdometerAuthorityInput(input)).toBe(false);
  });
});