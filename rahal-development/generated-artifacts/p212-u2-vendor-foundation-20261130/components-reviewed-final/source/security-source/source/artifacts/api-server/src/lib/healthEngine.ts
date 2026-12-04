/**
 * RAHAL Health Intelligence Engine.
 *
 * This module is intentionally pure: it does not access the database, call AI,
 * read the clock, or use random values.  CALCULATION_VERSION is immutable once
 * published; changing a formula requires a new version.
 */
export const HEALTH_CALCULATION_VERSION = "9.0.0";
export const HEALTH_CATEGORIES = [
  "maintenance", "engine_drivetrain", "brakes", "tires", "chain_final_drive",
  "fluids", "electrical_battery", "suspension", "service_history", "evidence_coverage",
] as const;
export type HealthCategoryId = typeof HEALTH_CATEGORIES[number];
export type EvidenceProvenance =
  | "DOCUMENT_VERIFIED" | "WORKSHOP_VERIFIED" | "MANUFACTURER_BACKED_COMPLETION"
  | "SYSTEM_GENERATED" | "OWNER_REPORTED" | "UNKNOWN";
export type HealthStatus = "EXCELLENT" | "GOOD" | "FAIR" | "ATTENTION_REQUIRED" | "CRITICAL" | "INSUFFICIENT_EVIDENCE";

/** Frozen hierarchy. These values are part of the calculation contract. */
export const EVIDENCE_WEIGHTS: Readonly<Record<EvidenceProvenance, number>> = Object.freeze({
  DOCUMENT_VERIFIED: 1,
  WORKSHOP_VERIFIED: 0.85,
  MANUFACTURER_BACKED_COMPLETION: 0.75,
  SYSTEM_GENERATED: 0.6,
  OWNER_REPORTED: 0.4,
  UNKNOWN: 0,
});
export const CATEGORY_WEIGHTS: Readonly<Record<HealthCategoryId, number>> = Object.freeze({
  maintenance: 18, engine_drivetrain: 14, brakes: 11, tires: 10, chain_final_drive: 9,
  fluids: 9, electrical_battery: 8, suspension: 8, service_history: 8, evidence_coverage: 5,
});
/** Public explanation codes are finite, stable, and locale-neutral. */
export const HEALTH_CODE_CATALOG = Object.freeze([
  "NO_MEANINGFUL_EVIDENCE", "MAINTENANCE_SCHEDULE_UPCOMING", "MAINTENANCE_SCHEDULE_APPROACHING",
  "MAINTENANCE_SCHEDULE_DUE", "MAINTENANCE_SCHEDULE_OVERDUE", "MAINTENANCE_SCHEDULE_COMPLETED",
  "COMPONENT_SERVICE_RECORDED", "SERVICE_HISTORY_RECORDED", "EVIDENCE_COVERAGE_PRESENT",
  "CONFLICTING_EVIDENCE", "DAMAGE_REPORTED", "INCIDENT_REPORTED",
] as const);
const HEALTH_CODES = new Set<string>(HEALTH_CODE_CATALOG);
const RECENCY_HALF_LIFE_DAYS = 730;
const MILEAGE_HALF_LIFE_KM = 10_000;

export type HealthEvidence = {
  id: string;
  category: HealthCategoryId;
  provenance: EvidenceProvenance;
  health: number;
  recordedAt?: string | Date;
  recordedMileage?: number;
  mileageRelevant?: boolean;
  positive?: string;
  negative?: string;
  warning?: string;
  missing?: string;
  /** Internal only; never returned by the API. */
  sourceKey?: string;
};
export type HealthConflict = { category?: HealthCategoryId; description: string };
export type HealthEngineInput = {
  asOf: Date;
  currentMileage: number;
  evidence: readonly HealthEvidence[];
  conflicts?: readonly HealthConflict[];
  warnings?: readonly string[];
  /** Non-component adverse events (for example a generic damage report). */
  uncertaintyEvents?: number;
};
export type HealthCategoryResult = {
  id: HealthCategoryId;
  score: number | null;
  status: HealthStatus;
  confidence: number;
  evidenceCoverage: number;
  positiveFactors: string[];
  negativeFactors: string[];
  warnings: string[];
  missingEvidence: string[];
  evidenceCount: number;
};
export type HealthCalculation = {
  calculationVersion: string;
  overallScore: number | null;
  overallStatus: HealthStatus;
  confidence: number;
  evidenceCoverage: number;
  calculatedAt: string;
  categories: HealthCategoryResult[];
  warnings: string[];
  positiveFactors: string[];
  negativeFactors: string[];
  missingEvidence: string[];
};

const round = (value: number) => Math.round(value);
const codes = (values: readonly string[], limit: number) => [...new Set(values.filter((v) => HEALTH_CODES.has(v)))].slice(0, limit);
function ageDays(asOf: Date, value?: string | Date) {
  if (!value) return 0;
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime()) || date > asOf) return 0;
  return Math.max(0, Math.floor((asOf.getTime() - date.getTime()) / 86_400_000));
}
/** Evidence remains usable, but old evidence cannot masquerade as current. */
export function recencyDecay(asOf: Date, recordedAt?: string | Date) {
  return Math.max(0.25, 1 - ageDays(asOf, recordedAt) / RECENCY_HALF_LIFE_DAYS);
}
/** Mileage decay is used only when the source explicitly relates to mileage. */
export function mileageDecay(currentMileage: number, recordedMileage?: number, relevant = false) {
  if (!relevant || recordedMileage == null || !Number.isFinite(recordedMileage)) return 1;
  return Math.max(0.25, 1 - Math.max(0, currentMileage - recordedMileage) / MILEAGE_HALF_LIFE_KM);
}
function status(score: number | null, coverage: number, confidence: number): HealthStatus {
  if (score == null || coverage < 35) return "INSUFFICIENT_EVIDENCE";
  if (score >= 90 && coverage >= 80 && confidence >= 80) return "EXCELLENT";
  if (score >= 75) return "GOOD";
  if (score >= 55) return "FAIR";
  if (score >= 30) return "ATTENTION_REQUIRED";
  return "CRITICAL";
}
function categoryResult(id: HealthCategoryId, input: HealthEngineInput): HealthCategoryResult {
  const entries = input.evidence.filter((e) => e.category === id);
  const missing = entries.flatMap((e) => e.missing ? [e.missing] : []);
  if (!entries.length) return {
    id, score: null, status: "INSUFFICIENT_EVIDENCE", confidence: 0, evidenceCoverage: 0,
    positiveFactors: [], negativeFactors: [], warnings: [], missingEvidence: codes(missing.length ? missing : ["NO_MEANINGFUL_EVIDENCE"], 20), evidenceCount: 0,
  };
  // Repeated assertions from the same provenance class are corroboration, not
  // independent proof. This prevents a rider from reaching full confidence by
  // entering the same owner report repeatedly.
  const grouped = new Map<string, HealthEvidence>();
  for (const evidence of entries) {
    const key = evidence.sourceKey ?? `${evidence.provenance}:${evidence.id}`;
    const prior = grouped.get(key);
    if (!prior || EVIDENCE_WEIGHTS[evidence.provenance] > EVIDENCE_WEIGHTS[prior.provenance]) grouped.set(key, evidence);
  }
  const distinct = [...grouped.values()];
  let weightedScore = 0; let effectiveWeight = 0;
  for (const evidence of distinct) {
    const sourceWeight = EVIDENCE_WEIGHTS[evidence.provenance];
    const decay = recencyDecay(input.asOf, evidence.recordedAt) * mileageDecay(input.currentMileage, evidence.recordedMileage, evidence.mileageRelevant);
    const weight = sourceWeight * decay;
    if (weight <= 0) continue;
    weightedScore += Math.max(0, Math.min(100, evidence.health)) * weight;
    effectiveWeight += weight;
  }
  const sourceDiversity = Math.min(1, distinct.length / 3);
  const quality = distinct.length ? distinct.reduce((sum, e) => sum + EVIDENCE_WEIGHTS[e.provenance] * recencyDecay(input.asOf, e.recordedAt), 0) / distinct.length : 0;
  const corroboration = 0.5 + 0.5 * sourceDiversity;
  // A hard 90 cap is deliberate: information coverage is not an inspection.
  const coverage = round(Math.min(90, effectiveWeight / 1.5 * 100 * corroboration));
  const conflict = input.conflicts?.filter((c) => !c.category || c.category === id) ?? [];
  const adversePenalty = Math.max(0.7, 1 - Math.min(0.3, (input.uncertaintyEvents ?? 0) * 0.1));
  const confidence = round(Math.min(90, quality * corroboration * 100) * (conflict.length ? 0.6 : 1) * adversePenalty);
  const score = effectiveWeight > 0 ? round(weightedScore / effectiveWeight * (conflict.length ? 0.8 : 1)) : null;
  const warnings = [...entries.flatMap((e) => e.warning ? [e.warning] : []), ...conflict.map(() => "CONFLICTING_EVIDENCE")];
  const categoryStatus = status(score, coverage, confidence);
  return {
    id, score: categoryStatus === "INSUFFICIENT_EVIDENCE" ? null : score, status: categoryStatus, confidence, evidenceCoverage: coverage,
    positiveFactors: codes(distinct.flatMap((e) => e.positive ? [e.positive] : []), 10),
    negativeFactors: codes(distinct.flatMap((e) => e.negative ? [e.negative] : []), 10),
    warnings: codes(warnings, 20), missingEvidence: codes(missing, 20), evidenceCount: distinct.length,
  };
}

export function calculateHealth(input: HealthEngineInput): HealthCalculation {
  const categories = HEALTH_CATEGORIES.map((id) => categoryResult(id, input));
  const supported = categories.filter((c) => c.score != null);
  const denominator = supported.reduce((sum, c) => sum + CATEGORY_WEIGHTS[c.id] * (c.evidenceCoverage / 100), 0);
  const numerator = supported.reduce((sum, c) => sum + (c.score ?? 0) * CATEGORY_WEIGHTS[c.id] * (c.evidenceCoverage / 100), 0);
  const baseCoverage = categories.reduce((sum, c) => sum + CATEGORY_WEIGHTS[c.id] * c.evidenceCoverage, 0) / Object.values(CATEGORY_WEIGHTS).reduce((a, b) => a + b, 0);
  const eventCoveragePenalty = Math.max(0.7, 1 - Math.min(0.3, (input.uncertaintyEvents ?? 0) * 0.1));
  const evidenceCoverage = round(baseCoverage * eventCoveragePenalty);
  const overallScore = denominator > 0 ? round(numerator / denominator) : null;
  // At least three meaningful categories and 35% weighted coverage are
  // required. Missing evidence therefore never becomes healthy by default.
  const adversePenalty = Math.max(0.7, 1 - Math.min(0.3, (input.uncertaintyEvents ?? 0) * 0.1));
  const confidence = supported.length ? round(supported.reduce((sum, c) => sum + c.confidence * CATEGORY_WEIGHTS[c.id], 0) / supported.reduce((sum, c) => sum + CATEGORY_WEIGHTS[c.id], 0) * adversePenalty) : 0;
  const overallStatus = supported.length < 3 || evidenceCoverage < 35 ? "INSUFFICIENT_EVIDENCE" : status(overallScore, evidenceCoverage, confidence);
  const warnings = codes([...(input.warnings ?? []), ...categories.flatMap((c) => c.warnings)], 20);
  return {
    calculationVersion: HEALTH_CALCULATION_VERSION, overallScore: overallStatus === "INSUFFICIENT_EVIDENCE" ? null : overallScore,
    overallStatus, confidence, evidenceCoverage, calculatedAt: input.asOf.toISOString(), categories,
    warnings, positiveFactors: codes(categories.flatMap((c) => c.positiveFactors), 10),
    negativeFactors: codes(categories.flatMap((c) => c.negativeFactors), 10),
    missingEvidence: codes(categories.flatMap((c) => c.missingEvidence), 20),
  };
}