import { describe, expect, it } from "vitest";
import { calculateMaintenance } from "./maintenanceEngine";

describe("maintenance read model evidence", () => {
  it("keeps verified rider records visible when manufacturer schedule evidence is unavailable", () => {
    const result = calculateMaintenance({
      context: { manufacturer: "Honda", model: "CB", modelYear: 2020, engineSize: "500 cc", variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN" },
      currentMileage: 1000,
      asOf: new Date("2024-01-02T00:00:00.000Z"),
      facts: [],
      history: [{
        id: "record-1",
        ruleKey: "oil-change",
        eventKey: "oil-change:occurrence:1",
        completedMileage: 900,
        completedAt: "2024-01-01T00:00:00.000Z",
        performedWork: "Oil change",
        evidenceTier: "VERIFIED_OCR",
      }],
    });

    expect(result.knowledgeStatus).toBe("INSUFFICIENT_EVIDENCE");
    expect(result.history).toHaveLength(1);
    expect(result.history?.[0].evidenceTier).toBe("VERIFIED_OCR");
  });
});