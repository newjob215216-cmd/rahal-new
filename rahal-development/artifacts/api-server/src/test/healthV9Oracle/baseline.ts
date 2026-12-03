import { insist } from "./assertions";

export interface Capture<T> { readonly generation: number; read(): T }
const authentic = new WeakSet<object>();
// JSON fixture domain only. Never execute getters/toJSON or silently repair values.
function plain(value: unknown, seen = new Set<object>()): void {
  if (value === null || typeof value === "string" || typeof value === "boolean") return;
  if (typeof value === "number") {
    insist(Number.isFinite(value) && !Object.is(value, -0), "CAPTURE_NUMBER"); return;
  }
  insist(typeof value === "object" && value !== null, "CAPTURE_TYPE");
  insist(!seen.has(value), "CAPTURE_CYCLE");
  insist(Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype, "CAPTURE_PROTOTYPE");
  seen.add(value);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  insist(Object.getOwnPropertySymbols(value).length === 0, "CAPTURE_SYMBOL");
  for (const [key, descriptor] of Object.entries(descriptors)) {
    if (Array.isArray(value) && key === "length") continue;
    insist("value" in descriptor && descriptor.enumerable, "CAPTURE_ACCESSOR");
    plain(descriptor.value, seen);
  }
  if (Array.isArray(value)) insist(Object.keys(value).length === value.length &&
    Object.keys(value).every((key, i) => key === String(i)), "CAPTURE_ARRAY");
  seen.delete(value);
}
export function capture<T>(value: T, generation: number): Capture<T> {
  insist(Number.isSafeInteger(generation) && generation >= 0, "CAPTURE_GENERATION");
  plain(value);
  const bytes = JSON.stringify(value);
  const result: Capture<T> = Object.freeze({ generation, read: () => JSON.parse(bytes) as T });
  authentic.add(result);
  return result;
}
export function requireCapture<T>(value: Capture<T>, generation: number): T {
  insist(authentic.has(value) && value.generation === generation, "STALE_OR_FORGED_CAPTURE");
  return value.read();
}