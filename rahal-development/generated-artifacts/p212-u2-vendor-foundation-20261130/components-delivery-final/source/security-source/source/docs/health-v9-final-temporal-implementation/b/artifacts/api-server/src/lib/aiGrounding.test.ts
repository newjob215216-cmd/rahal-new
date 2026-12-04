import { describe, expect, it } from "vitest";
import { buildGroundedPrompt, classifyGrounding, type GroundedGenerationRequest } from "./aiGrounding";

describe("maintenance assurance prompt contract", () => {
  const cases = [
    ["committed owner-confirmed OCR proposal", {
      verification: "owner_recorded", provenance: "DOCUMENT_VERIFIED", evidenceTier: "VERIFIED_OCR",
      proposal: { status: "COMMITTED", ownerConfirmed: true },
    }],
    ["ordinary completion without proposal lineage", {
      verification: "owner_recorded", provenance: "DOCUMENT_VERIFIED", evidenceTier: "VERIFIED_OCR",
      ocrEvidence: { work: "oil" }, invoiceFingerprint: "document-fingerprint",
    }],
    ["legacy document history", { verification: "document_verified", provenance: "DOCUMENT_VERIFIED" }],
    ["workshop association plus document evidence", {
      verification: "owner_recorded", provenance: "DOCUMENT_VERIFIED", evidenceTier: "VERIFIED_OCR",
      workshopId: "associated-workshop", association: "WORKSHOP_ASSOCIATED",
    }],
  ] as const;

  it.each(cases)("preserves supplied context and limits inference for %s", (_name, record) => {
    for (const locale of ["en", "ar", "tr"]) {
      const request: GroundedGenerationRequest = {
        question: "What does this maintenance record establish?",
        context: {
          manufacturer: "Honda", model: "CB", modelYear: 2020, engineSize: "500 cc",
          currentMileage: 1234, variant: "ABS", market: "US", language: locale,
        },
        evidence: [], conflicts: [], history: [], locale,
        userContext: {
          records: [{ contextRef: "context:maintenance", ...record }],
          workshops: [{ contextRef: "context:workshop", verificationStatus: "VERIFIED" }],
        },
      };
      const before = JSON.stringify(request);
      const prompt = buildGroundedPrompt(request);
      expect(prompt.dataPayload.permittedUserContext).toEqual(request.userContext);
      expect(prompt.dataPayload.motorcycleContext).toEqual(request.context);
      expect(prompt.dataPayload.locale).toBe(locale);
      expect(prompt.dataPayload.manufacturerEvidence).toEqual([]);
      expect(JSON.stringify(request)).toBe(before);
      expect(prompt.systemInstructions).toContain("VERIFIED_OCR alone is not proof that server OCR occurred");
      expect(prompt.systemInstructions).toContain("ordinary maintenance completion");
      expect(prompt.systemInstructions).toContain("Do not infer or reconstruct proposal lineage");
      expect(prompt.systemInstructions).toContain("only when actual committed OCR proposal lineage and owner confirmation are established");
      expect(prompt.systemInstructions).toContain("independent verification not established");
      expect(prompt.systemInstructions).toContain("Apply this meaning in the requested locale");
      expect(prompt.systemInstructions).toContain("not workshop or manufacturer attestation");
      expect(prompt.systemInstructions).toContain("not 'Workshop verified'");
      expect(prompt.systemInstructions).toContain("workshop's general verification status");
      expect(prompt.systemInstructions).toContain("recorded or reported work");
      expect(prompt.systemInstructions).toContain("a physical inspection");
      expect(prompt.systemInstructions).toContain("physical condition");
      expect(prompt.systemInstructions).toContain("issuer authenticity");
      expect(prompt.systemInstructions).toContain("Do not promote these maintenance context values into manufacturer evidence");
      expect(classifyGrounding([], [], true)).toEqual({
        confidence: "LOW", knowledgeStatus: "USER_REPORTED", evidenceLevel: 5,
      });
    }
  });
});