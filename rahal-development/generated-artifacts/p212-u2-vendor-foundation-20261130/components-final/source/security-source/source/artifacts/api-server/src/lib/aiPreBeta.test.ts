import { describe, expect, it } from "vitest";
import { buildGroundedPrompt, classifyGrounding, evidenceLevel } from "./aiGrounding";
import { VPIC_EVIDENCE_LEVEL, VPIC_VERIFICATION_STATUS } from "./vpicCatalogImporter";
import { calculateMaintenance } from "./maintenanceEngine";

const evidence = (overrides: Record<string, unknown> = {}) => ({
  evidenceRef: "fact:test",
  kind: "fact" as const,
  sourceId: "manual-source",
  sourceVersionId: "v1",
  sourceTitle: "Test source",
  applicability: {
    manufacturer: "Honda", model: "CBR", modelYear: 2024, engineSize: "599 cc",
    variant: "ABS", market: "US", language: "en",
  },
  verificationState: "OFFICIAL_SOURCE",
  evidenceLayer: "MANUFACTURER_VERIFIED",
  rank: 1,
  ...overrides,
});

describe("AI pre-beta grounding repairs", () => {
  it("serializes exact variant, market, engine, mileage and profile context", () => {
    const prompt = buildGroundedPrompt({
      question: "When is service due?",
      context: {
        manufacturer: "Honda", model: "CBR", modelYear: 2024, engineSize: "599 cc",
        variant: "ABS", market: "US", language: "en", currentMileage: 12500,
        motorcycleId: "private-bike",
      },
      evidence: [evidence()],
      conflicts: [],
      history: [],
      userContext: {
        profile: { contextRef: "context:profile", configuration: "ABS / US" },
        records: [{ contextRef: "context:record", completedMileage: 10000, verification: "AUTHORIZED_WORKSHOP" }],
      },
      locale: "en",
    });
    expect(prompt.dataPayload.motorcycleContext).toMatchObject({
      variant: "ABS", market: "US", engineSize: "599 cc", currentMileage: 12500,
    });
    expect((prompt.dataPayload.permittedUserContext as any).records[0]).toMatchObject({ verification: "AUTHORIZED_WORKSHOP" });
    expect((prompt.dataPayload.manufacturerEvidence as any)[0].evidenceLevel).toBe("MANUFACTURER_PRIMARY");
    expect(prompt.systemInstructions).toContain("manufacturer claims");
  });

  it.each([
    [1, evidence()],
    [2, evidence({ evidenceLayer: "DOCUMENT_VERIFIED" })],
    [3, evidence({ verificationState: "VERIFIED", evidenceLayer: "DOCUMENT_VERIFIED" })],
    [4, []],
    [5, []],
  ])("returns hierarchy level %s without allowing community evidence to outrank manufacturer facts", (expected, items) => {
    const actual = expected === 4
      ? classifyGrounding(items as any, [], false, true).evidenceLevel
      : expected === 5
        ? classifyGrounding(items as any, [{ conflictId: "c", factId: "a", conflictingFactId: "b", conflictType: "VALUE_DISAGREEMENT", status: "OPEN" }], false, false).evidenceLevel
        : evidenceLevel([items] as any);
    expect(actual).toBe(expected);
  });

  it("keeps manufacturer evidence ahead of community/owner evidence", () => {
    const result = classifyGrounding([
      evidence({ evidenceLayer: "COMMUNITY_INSIGHT", verificationState: "VERIFIED" }),
      evidence({ evidenceRef: "fact:manufacturer", evidenceLayer: "MANUFACTURER_VERIFIED" }),
    ] as any, []);
    expect(result.evidenceLevel).toBe(1);
    expect(result.confidence).toBe("HIGH");
  });

  it("does not label official documentary evidence as manufacturer verified", () => {
    const result = classifyGrounding([
      evidence({ evidenceLayer: "DOCUMENTARY", evidenceLevel: "DOCUMENTARY" }),
    ] as any, []);
    expect(result.evidenceLevel).toBe(2);
    expect(result.knowledgeStatus).toBe("MANUFACTURER_SUPPORTED");
    expect(result.confidence).toBe("MEDIUM");
  });

  it("marks NHTSA/vPIC as imported structured level 3, never level 1", () => {
    expect(VPIC_EVIDENCE_LEVEL).toBe(3);
    expect(VPIC_VERIFICATION_STATUS).toBe("IMPORTED");
    expect(evidenceLevel([evidence({
      sourceId: "catalog-source-vpic", evidenceLayer: "IMPORTED", verificationState: "IMPORTED",
    })] as any)).not.toBe(1);
    expect(evidenceLevel([evidence({
      sourceId: "catalog-source-vpic", evidenceLayer: "IMPORTED", verificationState: "IMPORTED",
    })] as any)).toBe(3);
  });

  it("keeps deterministic maintenance authoritative when AI context is absent", () => {
    const context = {
      manufacturer: "Honda", model: "CBR", modelYear: 2024, engineSize: "599 cc",
      variant: "ABS", market: "US", language: "en",
    };
    const result = calculateMaintenance({
      context, currentMileage: 10001, asOf: new Date("2025-01-01T00:00:00Z"),
      facts: [{
        id: "maintenance-fact", sourceId: "manufacturer-manual", sourceVersionId: "v1",
        factType: "maintenance_rule", applicability: context, verificationState: "OFFICIAL_SOURCE",
        source: { title: "Owner manual", manufacturer: "Honda", model: "CBR", modelYear: 2024 },
        valueJson: {
          schemaVersion: 1, kind: "maintenance_rule", ruleKey: "oil.change",
          item: { key: "oil", label: "Engine oil" }, action: "replace",
          interval: { mileageKm: 10000 },
        },
      }],
    });
    expect(result.items[0]?.status).toBe("OVERDUE");
    expect(result.items[0]?.dueMileage).toBe(10000);
    expect(result.knowledgeStatus).toBe("MANUFACTURER_VERIFIED");
  });
});