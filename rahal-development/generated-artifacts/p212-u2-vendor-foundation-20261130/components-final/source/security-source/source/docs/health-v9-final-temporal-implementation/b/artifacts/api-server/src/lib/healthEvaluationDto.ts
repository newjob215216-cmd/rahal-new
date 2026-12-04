import { HEALTH_CATEGORIES, type HealthCalculation } from "./healthEngine";

export type HealthResultKind = "STORED" | "LIVE_ONLY";
const bounded = (value: unknown, max: number) => Array.isArray(value) ? value.slice(0, max) : [];
export function healthEvaluationMetadata(value: any) {
  if (!["STORED", "LIVE_ONLY"].includes(value.resultKind) ||
      value.calculationVersion!=="9.0.0" ||
      !(typeof value.calculatedAt==="string"||value.calculatedAt instanceof Date) ||
      !Number.isFinite(new Date(value.calculatedAt).getTime())) {
    throw Error("Invalid Health evaluation metadata");
  }
  return { resultKind: value.resultKind as HealthResultKind,
    calculatedAt: value.calculatedAt, calculationVersion: value.calculationVersion };
}
export function liveHealthEvaluationDto(result: HealthCalculation, bike: string, instant: number,
  context: {variant:string;market:string;language:string}, conditions: readonly string[]) {
  if (new Date(result.calculatedAt).getTime() !== instant || result.calculationVersion !== "9.0.0" ||
      result.categories.length !== HEALTH_CATEGORIES.length ||
      new Set(result.categories.map(c=>c.id)).size !== HEALTH_CATEGORIES.length ||
      result.categories.some(c=>!HEALTH_CATEGORIES.includes(c.id))) {
    throw Error("Invalid independently calculated Health evaluation");
  }
  return {
    motorcycleId: bike, resultKind: "LIVE_ONLY" as const,
    calculatedAt: result.calculatedAt, calculationVersion: result.calculationVersion,
    overallScore: result.overallScore, overallStatus: result.overallStatus,
    confidence: result.confidence, evidenceCoverage: result.evidenceCoverage,
    warnings: bounded(result.warnings,20), positiveFactors: bounded(result.positiveFactors,10),
    negativeFactors: bounded(result.negativeFactors,10), missingEvidence: bounded(result.missingEvidence,20),
    categories: result.categories.map(c=>({
      id:c.id, score:c.score, status:c.status, confidence:c.confidence, evidenceCoverage:c.evidenceCoverage,
      positiveFactors:bounded(c.positiveFactors,10),negativeFactors:bounded(c.negativeFactors,10),
      warnings:bounded(c.warnings,20),missingEvidence:bounded(c.missingEvidence,20),evidenceCount:c.evidenceCount,
    })).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),
    variant:context.variant,market:context.market,language:context.language,
    severeUseConditions:[...conditions],
  };
}