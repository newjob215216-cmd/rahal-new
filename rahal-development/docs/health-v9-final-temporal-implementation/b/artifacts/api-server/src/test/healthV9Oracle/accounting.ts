import { insist, unique } from "./assertions";
import { manifestDigest, type Manifest } from "./generator";

export type Terminal = "PASSED" | "FAILED" | "SKIPPED" | "BLOCKED" | "INFRASTRUCTURE_FAILED";
export interface Observation {
  id: string; started: boolean; completed: boolean; assertions: number;
  mismatch: boolean; infrastructureErrors: string[]; skipReason?: string; blockReason?: string;
}
export interface Result { observation: Observation; claimed: Terminal }
export function classify(row: Observation): Terminal {
  insist(Number.isSafeInteger(row.assertions) && row.assertions >= 0, "ASSERTION_COUNT");
  if (row.infrastructureErrors.length) return "INFRASTRUCTURE_FAILED";
  if (row.mismatch) return "FAILED";
  if (row.skipReason) return "SKIPPED";
  if (row.blockReason || !row.started || !row.completed || row.assertions === 0) return "BLOCKED";
  return "PASSED";
}
export function account(plan: Manifest, results: readonly Result[]): Record<Terminal, number> {
  manifestDigest(plan);
  unique(results.map(row => row.observation.id), "DUPLICATE_RESULT");
  insist(results.length === plan.cases.length &&
    plan.cases.every(item => results.some(row => row.observation.id === item.id)), "MISSING_OR_EXTRA_CASE");
  const counts: Record<Terminal, number> = { PASSED: 0, FAILED: 0, SKIPPED: 0, BLOCKED: 0, INFRASTRUCTURE_FAILED: 0 };
  for (const row of results) {
    const actual = classify(row.observation);
    insist(row.claimed === actual, `DISGUISED_RESULT:${row.observation.id}:${actual}`);
    counts[actual]++;
  }
  return counts;
}
export function requireQualificationPass(plan: Manifest, results: readonly Result[]): void {
  throw new Error("LEGACY_QUALIFICATION_DISABLED");
}