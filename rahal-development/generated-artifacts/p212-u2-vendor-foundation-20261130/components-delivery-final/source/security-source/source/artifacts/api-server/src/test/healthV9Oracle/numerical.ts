import {
  authority, categories, categoryImportance, publicCodes,
  type Category, type CategoryOutput, type Evidence, type Input, type Output, type Status,
} from "./contract";

// Independent nonnegative nearest-integer rule. Avoid x + .5, which can itself round.
export function nearest(value: number): number {
  if (!Number.isFinite(value) || value < 0) throw new Error("OUTSIDE_ORACLE_DOMAIN: rounding");
  const integral = Math.floor(value);
  return integral + (value - integral >= 0.5 ? 1 : 0);
}
function boundedNumber(value: number, label: string, allowNegative = false) {
  if (!Number.isFinite(value) || (!allowNegative && value < 0) || Math.abs(value) > Number.MAX_SAFE_INTEGER) {
    throw new Error(`OUTSIDE_ORACLE_DOMAIN: ${label}`);
  }
}
function timestamp(value: string): number {
  const parsed = Date.parse(value);
  if (Number.isFinite(parsed) && !/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d))?$/.test(value)) {
    throw new Error("OUTSIDE_ORACLE_DOMAIN: non-ISO timestamp");
  }
  return parsed;
}
function validate(input: Input) {
  if (!Number.isFinite(timestamp(input.asOf))) throw new Error("OUTSIDE_ORACLE_DOMAIN: asOf");
  boundedNumber(input.currentMileage, "currentMileage");
  if (input.uncertaintyEvents !== undefined &&
      (!Number.isSafeInteger(input.uncertaintyEvents) || input.uncertaintyEvents < 0)) {
    throw new Error("OUTSIDE_ORACLE_DOMAIN: uncertaintyEvents");
  }
  if (input.evidence.length > 10_000) throw new Error("OUTSIDE_ORACLE_DOMAIN: qualification evidence limit");
  for (const item of input.evidence) {
    if (!categories.includes(item.category) || !Object.hasOwn(authority, item.provenance) || !item.id) {
      throw new Error("OUTSIDE_ORACLE_DOMAIN: category/provenance/id");
    }
    boundedNumber(item.health, "health", true);
    if (item.recordedMileage !== undefined) boundedNumber(item.recordedMileage, "recordedMileage");
    if (item.recordedAt !== undefined) timestamp(item.recordedAt);
  }
  for (const conflict of input.conflicts ?? []) {
    if (conflict.category !== undefined && !categories.includes(conflict.category)) {
      throw new Error("OUTSIDE_ORACLE_DOMAIN: conflict category");
    }
  }
}
export function ageFactor(asOf: string, recordedAt?: string): number {
  const elapsed = timestamp(asOf) - (recordedAt ? timestamp(recordedAt) : timestamp(asOf));
  const days = Number.isFinite(elapsed) && elapsed > 0 ? Math.floor(elapsed / 86_400_000) : 0;
  return Math.max(0.25, 1 - days / 730);
}
export function distanceFactor(current: number, recorded?: number, relevant = false): number {
  return !relevant || recorded === undefined ? 1 : Math.max(0.25, 1 - Math.max(0, current - recorded) / 10_000);
}
function codeList(values: readonly (string | undefined)[], limit: number): string[] {
  const result: string[] = [];
  for (const value of values) {
    if (value !== undefined && (publicCodes as readonly string[]).includes(value) &&
        !result.includes(value) && result.length < limit) result.push(value);
  }
  return result;
}
function grade(score: number | null, coverage: number, confidence: number): Status {
  if (score === null || coverage < 35) return "INSUFFICIENT_EVIDENCE";
  if (score >= 90 && coverage >= 80 && confidence >= 80) return "EXCELLENT";
  if (score >= 75) return "GOOD";
  if (score >= 55) return "FAIR";
  if (score >= 30) return "ATTENTION_REQUIRED";
  return "CRITICAL";
}
function adverse(events: number): number { return Math.max(0.7, 1 - Math.min(0.3, events * 0.1)); }
function groupEntries(entries: readonly Evidence[]): Evidence[] {
  // First-seen source order survives replacement; equal authority keeps the first item.
  const keys: string[] = [];
  const winners: Evidence[] = [];
  for (const entry of entries) {
    const key = entry.sourceKey ?? `${entry.provenance}:${entry.id}`;
    const index = keys.indexOf(key);
    if (index < 0) { keys.push(key); winners.push(entry); }
    else if (authority[entry.provenance] > authority[winners[index].provenance]) winners[index] = entry;
  }
  return winners;
}
function evaluateCategory(input: Input, id: Category): CategoryOutput {
  const original = input.evidence.filter(entry => entry.category === id);
  if (!original.length) return {
    id, score: null, status: "INSUFFICIENT_EVIDENCE", confidence: 0, evidenceCoverage: 0,
    evidenceCount: 0, positiveFactors: [], negativeFactors: [], warnings: [],
    missingEvidence: ["NO_MEANINGFUL_EVIDENCE"],
  };
  const selected = groupEntries(original);
  const support = selected.map(entry => {
    const agedAuthority = authority[entry.provenance] * ageFactor(input.asOf, entry.recordedAt);
    return { entry, agedAuthority, effective: authority[entry.provenance] *
      (ageFactor(input.asOf, entry.recordedAt) *
        distanceFactor(input.currentMileage, entry.recordedMileage, entry.mileageRelevant)) };
  });
  const total = support.reduce((sum, row) => sum + row.effective, 0);
  const corroboration = 0.5 + 0.5 * Math.min(1, selected.length / 3);
  const quality = support.reduce((sum, row) => sum + row.agedAuthority, 0) / selected.length;
  const conflict = (input.conflicts ?? []).some(item => item.category === undefined || item.category === id);
  const evidenceCoverage = nearest(Math.min(90, total / 1.5 * 100 * corroboration));
  const confidence = nearest(Math.min(90, quality * corroboration * 100) *
    (conflict ? 0.6 : 1) * adverse(input.uncertaintyEvents ?? 0));
  const weighted = support.reduce((sum, row) => sum +
    Math.min(100, Math.max(0, row.entry.health)) * row.effective, 0);
  const candidate = total === 0 ? null : nearest(weighted / total * (conflict ? 0.8 : 1));
  const status = grade(candidate, evidenceCoverage, confidence);
  return {
    id, score: status === "INSUFFICIENT_EVIDENCE" ? null : candidate, status,
    confidence, evidenceCoverage, evidenceCount: selected.length,
    positiveFactors: codeList(selected.map(item => item.positive), 10),
    negativeFactors: codeList(selected.map(item => item.negative), 10),
    warnings: codeList([...original.map(item => item.warning), ...(conflict ? ["CONFLICTING_EVIDENCE"] : [])], 20),
    missingEvidence: codeList(original.map(item => item.missing), 20),
  };
}
export function referenceCalculation(input: Input): Output {
  validate(input);
  const rows = categories.map(id => evaluateCategory(input, id));
  const supported = rows.filter(row => row.score !== null);
  const supportMass = supported.reduce((sum, row) => sum + categoryImportance[row.id] * (row.evidenceCoverage / 100), 0);
  const totalScore = supported.reduce((sum, row) => sum +
    row.score! * categoryImportance[row.id] * (row.evidenceCoverage / 100), 0);
  const penalty = adverse(input.uncertaintyEvents ?? 0);
  const evidenceCoverage = nearest(rows.reduce((sum, row) => sum +
    categoryImportance[row.id] * row.evidenceCoverage, 0) / 100 * penalty);
  const supportedImportance = supported.reduce((sum, row) => sum + categoryImportance[row.id], 0);
  const confidence = supportedImportance === 0 ? 0 : nearest(supported.reduce((sum, row) =>
    sum + row.confidence * categoryImportance[row.id], 0) / supportedImportance * penalty);
  const candidate = supportMass === 0 ? null : nearest(totalScore / supportMass);
  const overallStatus = supported.length < 3 || evidenceCoverage < 35
    ? "INSUFFICIENT_EVIDENCE" : grade(candidate, evidenceCoverage, confidence);
  return {
    calculationVersion: "9.0.0", calculatedAt: new Date(input.asOf).toISOString(), categories: rows,
    overallScore: overallStatus === "INSUFFICIENT_EVIDENCE" ? null : candidate,
    overallStatus, confidence, evidenceCoverage,
    warnings: codeList([...(input.warnings ?? []), ...rows.flatMap(row => row.warnings)], 20),
    positiveFactors: codeList(rows.flatMap(row => row.positiveFactors), 10),
    negativeFactors: codeList(rows.flatMap(row => row.negativeFactors), 10),
    missingEvidence: codeList(rows.flatMap(row => row.missingEvidence), 20),
  };
}