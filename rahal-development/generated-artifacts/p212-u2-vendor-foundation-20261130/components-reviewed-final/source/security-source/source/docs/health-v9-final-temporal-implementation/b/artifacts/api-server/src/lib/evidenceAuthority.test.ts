import { describe, expect, it } from "vitest";
import { evidenceAuthority, evidenceResourceResponse, hasForbiddenEvidenceAuthorityInput, withEvidenceAuthority } from "./evidenceAuthority";

describe("response-only evidence authority boundary", () => {
  it.each(["OWNER_REPORTED", "DOCUMENT_PROVIDED", "WORKSHOP_ASSOCIATED", "WORKSHOP_VERIFIED", "MANUFACTURER_VERIFIED", "DOCUMENT_VERIFIED"])(
    "keeps %s provenance separate from independent verification", provenance => {
      const row = Object.freeze({
        id: "record", motorcycleId: "bike", ownerId: "original-owner", ownershipEpoch: "epoch",
        provenance, source: "partner/manufacturer/workshop association", verification: "verified",
      });
      const result = withEvidenceAuthority(row, "maintenance_record");
      expect(result.evidenceAuthority).toMatchObject({
        source: { recordedValue: row.source },
        provenance: { recordedValue: provenance },
        claimedSubject: { kind: "maintenance_record", id: "record" },
        scope: { motorcycleId: "bike", ownerId: "original-owner", ownershipEpoch: "epoch", configurationCoverage: "not_established" },
        verification: { status: "unverified" },
        authority: { status: "not_established", verifier: null },
        legacyLabels: { verification: "verified" },
      });
      const { evidenceAuthority: _, measurementAdjudication, healthEligibility, ...original } = result;
      expect(healthEligibility.decision).toBe("undecided");
      expect(measurementAdjudication.measurementAuthority).toBe("not_established");
      expect(original).toEqual(row);
    },
  );

  it("distinguishes actual OCR extraction, owner confirmation and legacy OCR labels", () => {
    const proposal = { id: "p", status: "PENDING", ocrData: { issuer: "issuer" }, userId: "owner" };
    expect(evidenceAuthority(proposal, "receipt_proposal").extraction).toEqual({ status: "extracted", ownerConfirmation: "not_established" });
    const committed = evidenceAuthority({ ...proposal, status: "COMMITTED" }, "receipt_proposal");
    expect(committed.extraction).toEqual({ status: "extracted", ownerConfirmation: "confirmed" });
    expect(committed.verification.status).toBe("unverified");
    const legacy = evidenceAuthority({ evidenceTier: "VERIFIED_OCR", verification: "document_verified" }, "maintenance_record");
    expect(legacy.extraction.status).toBe("recorded_ocr");
    expect(legacy.legacyLabels).toMatchObject({ evidenceTier: "VERIFIED_OCR", verification: "document_verified" });
    expect(legacy.authority.verifier).toBeNull();
    expect(evidenceAuthority({ completionOperationId: "receipt:owner-selected" }, "maintenance_record").extraction.ownerConfirmation).toBe("not_established");
  });

  it("never reconstructs redacted attribution or claims an entire configuration", () => {
    const result = withEvidenceAuthority({ id: "redacted-document", motorcycleId: "bike" }, "document");
    expect(result.evidenceAuthority.scope).toEqual({
      motorcycleId: "bike", ownerId: null, ownershipEpoch: null, configurationCoverage: "not_established",
    });
    expect(result.evidenceAuthority.source.recordedValue).toBeNull();
    expect(result.evidenceAuthority.extraction.status).toBe("not_established");
  });

  it.each([
    { evidenceAuthority: null }, { authorityStatus: "verified" }, { verifiedBy: "partner" },
    { verification: "workshop_verified" }, { provenance: "MANUFACTURER_VERIFIED" },
    { component: { authority: "OEM" } }, { evidenceType: "WORKSHOP_VERIFIED" },
  ])("rejects explicit server-owned authority input %j", input => {
    expect(hasForbiddenEvidenceAuthorityInput(input)).toBe(true);
  });

  it("does not intercept owner claims, legacy OCR tiers, source text or arbitrary extracted JSON", () => {
    for (const input of [
      { verification: "owner_recorded", provenance: "OWNER_REPORTED" },
      { evidenceTier: "VERIFIED_OCR", ocrEvidence: { verifiedBy: "printed text, not a command" } },
      { source: "manufacturer partner", notes: { authority: "printed on receipt" } },
      { component: { fitmentProvenance: "OWNER_REPORTED", parameterOverrides: { authority: "text" } } },
    ]) expect(hasForbiddenEvidenceAuthorityInput(input)).toBe(false);
    const ride = evidenceResourceResponse({ id: "ride" }, "ride");
    expect(ride).toMatchObject({ id: "ride", odometerAuthority: { semantic: "ride_distance", authority: "not_established" } });
    expect(ride).not.toHaveProperty("evidenceAuthority");
  });
});