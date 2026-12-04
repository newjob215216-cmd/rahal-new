import type { AdmittedHealthIdentity, IdentityCaptureProof } from "./canonicalHealthIdentity";

/** Synthetic, already-admitted fixture. Not an admission implementation. */
export function fixture(): AdmittedHealthIdentity {
  const completion = {
    id: "completion-1", ruleId: "rule-1", ruleKey: "oil", eventKey: "oil:occurrence:1",
    completedMileage: 1000, completedAt: "2020-01-01T00:00:00.123456+00:00", verification: "VERIFIED",
    calculationMetadata: {
      interval: { dueMileage: { state: "absent" as const }, dueDate: { state: "absent" as const } },
      lineage: {},
    },
    occurrenceSummary: { legacyCount: 0, numericCount: 1, numericDistinct: 1, numericMin: 1, numericMax: 1, malformedCount: 0, duplicateCount: 0 },
  };
  const item = {
    ruleId: "rule-1", ruleKey: "oil", eventKey: "oil:occurrence:2", item: { key: "oil", label: "زيت / café 😀" },
    action: "replace" as const, status: "UPCOMING" as const, dueMileage: 2000, dueDate: "2020-02-01T00:00:00.123Z",
    remainingKm: 999.875, remainingDays: 30, nextBy: "EITHER" as const, breakIn: false, oneTime: false,
    severeUseApplied: false, supportedSevereUseConditions: ["dust", "heat"],
    provenance: { factId: "fact-1", sourceId: "source-1", sourceVersionId: "version-1", sourceChunkId: null,
      verificationState: "VERIFIED", applicability: { manufacturer: "M", model: "X", modelYear: 2020,
        engineSize: "500", variant: "UNKNOWN", market: "UNKNOWN", language: "en" } },
    lastCompletion: completion,
  };
  return {
    identityFormat: "health-v9-option-b-1", calculationVersion: "9.0.0", motorcycleId: "bike-1",
    ownership: { epoch: "epoch-1", startedAt: new Date("2020-01-01T00:00:00.123Z") },
    utcTimeBucket: "2020-01-01T00:00:00.000Z", motorcycle: { currentMileage: "1000.125" },
    maintenance: { status: "UPCOMING", knowledgeStatus: "MANUFACTURER_VERIFIED", currentMileage: 1000.125,
      items: [item], nextMaintenance: item, breakIn: { active: false }, warningThresholds: [500, 250],
      history: [completion], conflicts: [], discrepancies: [] },
    safeEvidence: [
      { id: "service:1", sourceKey: "service:VERIFIED", category: "service_history", provenance: "DOCUMENT_VERIFIED",
        health: 80, recordedMileage: 1000, recordedAt: new Date("2020-01-01T00:00:00.123Z") },
      { id: "completion:oil", sourceKey: "completion:oil", category: "engine_drivetrain", provenance: "DOCUMENT_VERIFIED",
        health: 85, recordedMileage: 1000, recordedAt: completion.completedAt },
    ],
    safeHistory: ["DAMAGE", "INCIDENT", "DAMAGE"],
  };
}
export function proof(material: AdmittedHealthIdentity): IdentityCaptureProof {
  return { admission: "proven", lineage: "proven", authorization: "established", execution: "complete",
    sourceBoundary: "health-v9-path-specific-1", decoder: "pg-types@2.2.0/postgres-date@1.0.7:text",
    evidenceTimestampSources: material.safeEvidence.map(e => e.recordedAt instanceof Date ? "decoded-date" : typeof e.recordedAt === "string" ? "json-string" : "absent") };
}