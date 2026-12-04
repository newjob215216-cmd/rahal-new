import { describe, expect, it } from "vitest";
import { measurementAdjudication, withMeasurementAdjudication, hasForbiddenMeasurementAdjudicationInput } from "./measurementAdjudication";
import { assertOdometerAuthorityInput } from "./odometerAuthority";
import { AppendMileageEventResponse, AppendMileageCorrectionResponse, GetMotorcycleResponse, GetMotorcycleComponentResponse, GetMotorcycleHistoryEventResponse } from "@workspace/api-zod";

describe("measurement/adjudication semantics (not a promotion ladder)", () => {
  it("distinguishes reports, claimed observations and documentation without measuring", () => {
    expect(measurementAdjudication({ source: "MANUAL_ENTRY" }, "mileage_event").states)
      .toMatchObject({ reported: true, observed: false, documented: false, measured: false });
    expect(measurementAdjudication({ source: "DOCUMENTED" }, "mileage_event").states)
      .toMatchObject({ reported: true, observed: true, documented: true, measured: false });
    expect(measurementAdjudication({}, "document").states)
      .toMatchObject({ reported: false, observed: false, documented: true, measured: false });
    expect(measurementAdjudication({ receiptUrl: "/objects/receipt" }, "maintenance_record").states.documented).toBe(true);
    expect(measurementAdjudication({ distanceKm: 12, source: "GPS" }, "ride").states)
      .toMatchObject({ observed: true, measured: false });
  });
  it("retains explicit disagreement and PENDING without selecting either proposal value", () => {
    const row = { previousMileage: "1000.0", correctedMileage: "700.0", status: "PENDING" };
    const response = withMeasurementAdjudication(row, "mileage_correction");
    expect(response).toMatchObject(row);
    expect(response.measurementAdjudication).toMatchObject({
      states: { conflicted: true, correction_proposed: true, adjudication_pending: true, adjudication_not_established: true },
      resolution: "not_established", conflictBasis: "proposal_value_disagreement", verifier: null, adjudicatedAt: null,
    });
    for (const incomplete of [{}, { previousMileage: null, correctedMileage: 1 }, { previousMileage: 1, correctedMileage: "1.0" }]) {
      expect(measurementAdjudication(incomplete, "mileage_correction").states.conflicted).toBe(false);
    }
    expect(measurementAdjudication({}, "mileage_correction").states.adjudication_pending).toBe(false);
  });
  it("does not infer physical authority from numeric values, strong labels or commercial status", () => {
    for (const source of ["GPS", "OCR", "AI", "WORKSHOP_VERIFIED", "MANUFACTURER_VERIFIED", "partner", "adjudicationStatus=APPROVED"]) {
      expect(measurementAdjudication({ source, mileage: 1000, verification: "verified", commercialStatus: "partner" }, "mileage_event"))
        .toMatchObject({ measurementAuthority: "not_established", states: { measured: false, conflicted: false } });
    }
  });
  it("preserves original opaque values/uncertainty without copying attribution or inventing absent metadata", () => {
    const row = { source: "private opaque source", mileage: "120.0", uncertainty: { note: "unknown" }, ownerId: "private-owner", evidenceId: "private-proof" };
    const response = withMeasurementAdjudication(row, "component");
    expect(response.source).toBe(row.source);
    expect(response.uncertainty).toBe(row.uncertainty);
    expect(response.mileage).toBe(row.mileage);
    expect(JSON.stringify(response.measurementAdjudication)).not.toMatch(/private|ownershipEpoch|evidenceId|ownerId|recordedAt/);
    expect(response).not.toHaveProperty("ownershipEpoch");
    expect(measurementAdjudication({ ...row, ownerId: null, evidenceId: null }, "component")).toEqual(response.measurementAdjudication);
  });
  it.each(["measurementAdjudication", "adjudicationStatus", "adjudication_status", "authoritativeMeasurementStatus",
    "resolvedConflictState", "verifierIdentity", "approverId", "measurementAuthority", "measurement_authority"])("rejects %s, including false/null before parsing", (field) => {
    for (const value of [false, null, "APPROVED"]) {
      const input = { data: { [field]: value } };
      expect(hasForbiddenMeasurementAdjudicationInput(input)).toBe(true);
      expect(() => assertOdometerAuthorityInput(input)).toThrow(/measurement authority/);
    }
    expect(hasForbiddenMeasurementAdjudicationInput({ notes: { [field]: true }, source: field, parameters: { [field]: true } })).toBe(false);
  });
  it("retains parsed VALUES in generated response validators, including the separate detail DTO", () => {
    const projection = measurementAdjudication({ previousMileage: "1000", correctedMileage: "700", status: "PENDING" }, "mileage_correction");
    for (const response of [AppendMileageEventResponse, AppendMileageCorrectionResponse, GetMotorcycleResponse,
      GetMotorcycleComponentResponse, GetMotorcycleHistoryEventResponse]) {
      expect(response.shape.measurementAdjudication.parse(projection)).toEqual(projection);
    }
  });
});