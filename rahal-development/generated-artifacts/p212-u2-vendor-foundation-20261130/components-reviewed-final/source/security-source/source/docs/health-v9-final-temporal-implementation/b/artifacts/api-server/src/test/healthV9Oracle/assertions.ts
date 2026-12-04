import { deepStrictEqual } from "node:assert/strict";

/** Exact structural comparison; no score tolerance, timestamp repair or field omission. */
export function assertExact(expected: unknown, observed: unknown, label = "ORACLE_MISMATCH"): void {
  deepStrictEqual(observed, expected, label);
}
export function insist(condition: unknown, label: string): asserts condition {
  if (!condition) throw new Error(label);
}
export function unique(values: readonly string[], label: string): void {
  insist(values.every(value => value.length > 0) && new Set(values).size === values.length, label);
}