/**
 * Independently transcribed specification values, not production imports.
 * Rule identifiers and derivations are documented in SPECIFICATION.md.
 */
export const categories = [
  "maintenance", "engine_drivetrain", "brakes", "tires", "chain_final_drive",
  "fluids", "electrical_battery", "suspension", "service_history", "evidence_coverage",
] as const;
export type Category = typeof categories[number];
export const categoryImportance: Readonly<Record<Category, number>> = Object.freeze({
  maintenance: 18, engine_drivetrain: 14, brakes: 11, tires: 10,
  chain_final_drive: 9, fluids: 9, electrical_battery: 8,
  suspension: 8, service_history: 8, evidence_coverage: 5,
});
export const authority = Object.freeze({
  DOCUMENT_VERIFIED: 1, WORKSHOP_VERIFIED: 0.85,
  MANUFACTURER_BACKED_COMPLETION: 0.75, SYSTEM_GENERATED: 0.6,
  OWNER_REPORTED: 0.4, UNKNOWN: 0,
});
export type Provenance = keyof typeof authority;
export const publicCodes = [
  "NO_MEANINGFUL_EVIDENCE", "MAINTENANCE_SCHEDULE_UPCOMING",
  "MAINTENANCE_SCHEDULE_APPROACHING", "MAINTENANCE_SCHEDULE_DUE",
  "MAINTENANCE_SCHEDULE_OVERDUE", "MAINTENANCE_SCHEDULE_COMPLETED",
  "COMPONENT_SERVICE_RECORDED", "SERVICE_HISTORY_RECORDED", "EVIDENCE_COVERAGE_PRESENT",
  "CONFLICTING_EVIDENCE", "DAMAGE_REPORTED", "INCIDENT_REPORTED",
] as const;
export type Status = "EXCELLENT" | "GOOD" | "FAIR" | "ATTENTION_REQUIRED" |
  "CRITICAL" | "INSUFFICIENT_EVIDENCE";
export interface Evidence {
  id: string; category: Category; provenance: Provenance; health: number;
  sourceKey?: string; recordedAt?: string; recordedMileage?: number;
  mileageRelevant?: boolean; positive?: string; negative?: string; warning?: string; missing?: string;
}
export interface Input {
  asOf: string; currentMileage: number; evidence: readonly Evidence[];
  conflicts?: readonly { category?: Category; description: string }[];
  warnings?: readonly string[]; uncertaintyEvents?: number;
}
export interface Factors {
  warnings: string[]; positiveFactors: string[]; negativeFactors: string[]; missingEvidence: string[];
}
export interface CategoryOutput extends Factors {
  id: Category; score: number | null; status: Status;
  confidence: number; evidenceCoverage: number; evidenceCount: number;
}
export interface Output extends Factors {
  calculationVersion: "9.0.0"; calculatedAt: string; categories: CategoryOutput[];
  overallScore: number | null; overallStatus: Status; confidence: number; evidenceCoverage: number;
}