import { readFileSync } from "node:fs";
import ts from "typescript";

// SUT observer tooling only. Never import this module into an expected-value module.
// Source is read, compiled and mutated in memory only; no production file is written.
export const mutations = {
  weights: ["engine_drivetrain: 14", "engine_drivetrain: 8"],
  confidence: ["c.confidence * CATEGORY_WEIGHTS[c.id]", 'c.confidence * (c.id === "maintenance" ? 14 : c.id === "engine_drivetrain" ? 18 : CATEGORY_WEIGHTS[c.id])'],
  coverage: ["sum + CATEGORY_WEIGHTS[c.id] * c.evidenceCoverage", "sum + c.evidenceCoverage"],
  gate: ["supported.length < 3", "supported.length < 2"],
  cap: ["Math.min(90, effectiveWeight", "Math.min(100, effectiveWeight"],
  rounding: ["Math.round(value)", "Math.floor(value)"],
  provenance: ["OWNER_REPORTED: 0.4", "OWNER_REPORTED: 1"],
  decay: ["recencyDecay(input.asOf, evidence.recordedAt) * mileageDecay(input.currentMileage, evidence.recordedMileage, evidence.mileageRelevant)",
    "recencyDecay(input.asOf, evidence.recordedAt)"],
  conflict: ["conflict.length ? 0.8 : 1", "conflict.length ? 1 : 1"],
  deduplication: ["evidence.sourceKey ??", "undefined ??"],
} as const;
export type Mutation = keyof typeof mutations;
export function compiledHealth(mutation?: Mutation): string {
  let source = readFileSync(new URL("../../lib/healthEngine.ts", import.meta.url), "utf8");
  if (mutation) {
    const [before, after] = mutations[mutation];
    if (source.split(before).length !== 2) throw Error(`MUTATION_TARGET_CHANGED:${mutation}`);
    source = source.replace(before, after);
    if (mutation === "weights") {
      if (source.split("electrical_battery: 8").length !== 2) throw Error("MUTATION_TARGET_CHANGED:weights");
      source = source.replace("electrical_battery: 8", "electrical_battery: 14");
    }
  }
  // Expected values never enter this compilation path.
  return ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
}