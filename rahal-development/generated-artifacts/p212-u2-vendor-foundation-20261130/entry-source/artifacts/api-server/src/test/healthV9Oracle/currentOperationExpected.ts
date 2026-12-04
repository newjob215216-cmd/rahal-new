import { referenceCalculation } from "./numerical";
import { categories } from "./contract";
import { strictEqual } from "node:assert";

// Independently authored pristine fixture contract. No candidate imports, captures,
// persistence reads or observed output may supply this expected numerical input.
export const evaluationTime = "2026-10-06T10:06:59.999Z";
export function expectedPristine() {
  const value = referenceCalculation({ asOf: evaluationTime, currentMileage: 0, evidence: [] });
  return {
    overallScore: value.overallScore, overallStatus: value.overallStatus,
    confidence: value.confidence, evidenceCoverage: value.evidenceCoverage,
    categories: Object.fromEntries(value.categories.map(c => [c.id, {
      score: c.score, status: c.status, confidence: c.confidence,
      evidenceCoverage: c.evidenceCoverage, evidenceCount: c.evidenceCount,
    }])),
  };
}
export function numericalProjection(value: any, categoryOnly = false) {
  strictEqual(Array.isArray(value.categories), true, "CATEGORY_ARRAY");
  strictEqual(value.categories.length, categories.length, "CATEGORY_COUNT");
  strictEqual(new Set(value.categories.map((c: any) => c.id)).size, categories.length, "CATEGORY_DUPLICATE");
  for (const c of value.categories) strictEqual(categories.includes(c.id), true, "CATEGORY_ID");
  return {
    ...(categoryOnly ? {} : {
      overallScore: value.overallScore, overallStatus: value.overallStatus,
      confidence: value.confidence, evidenceCoverage: value.evidenceCoverage,
    }),
    categories: Object.fromEntries(value.categories.map((c: any) => [c.id, {
      score: c.score, status: c.status, confidence: c.confidence,
      evidenceCoverage: c.evidenceCoverage, evidenceCount: c.evidenceCount,
    }])),
  };
}
