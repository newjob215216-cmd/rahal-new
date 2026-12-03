/** Byte contract only. No admission, calculator, database or authorization logic. */
import { types } from "node:util";

export function assertScalarString(value: string): void {
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const next = value.charCodeAt(++i);
      if (!(next >= 0xdc00 && next <= 0xdfff)) throw new Error("Unpaired surrogate");
    } else if (c >= 0xdc00 && c <= 0xdfff) throw new Error("Unpaired surrogate");
  }
}

/** Run before schema libraries can read properties or invoke coercions. */
export function assertData(value: unknown, dates = false, ancestors = new Set<object>()): void {
  if (typeof value === "string") { assertScalarString(value); return; }
  if (value === null || typeof value === "boolean") return;
  if (typeof value === "number" && Number.isFinite(value)) return;
  if (typeof value !== "object" || value === null) throw new Error("Unsupported value");
  if (types.isProxy(value)) throw new Error("Proxy is not admitted data");
  if (ancestors.has(value)) throw new Error("Cycle");
  const proto = Object.getPrototypeOf(value);
  if (dates && proto === Date.prototype) {
    if (Reflect.ownKeys(value).length || !Number.isFinite(Date.prototype.getTime.call(value))) throw new Error("Invalid Date");
    return;
  }
  const array = Array.isArray(value);
  if (proto !== (array ? Array.prototype : Object.prototype) && !(proto === null && !array)) throw new Error("Unsupported object");
  ancestors.add(value);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  for (const key of Reflect.ownKeys(descriptors)) {
    if (typeof key !== "string") throw new Error("Symbol key");
    assertScalarString(key);
    if (array && key === "length") continue;
    const d = descriptors[key];
    if (!("value" in d) || !d.enumerable) throw new Error("Accessor/nonenumerable");
    if (array && (!/^(0|[1-9]\d*)$/.test(key) || Number(key) >= (value as unknown[]).length)) throw new Error("Array property");
    assertData(d.value, dates, ancestors);
  }
  if (array && Object.keys(descriptors).length !== (value as unknown[]).length + 1) throw new Error("Sparse array");
  ancestors.delete(value);
}

export function f64(value: number): string {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error("Finite number required");
  const bytes = Buffer.alloc(8);
  bytes.writeDoubleBE(value);
  return `f64:${bytes.toString("hex")}`;
}

export function milliKm(value: string): string {
  if (typeof value !== "string" || !/^-?\d+(?:\.\d{1,3})?$/.test(value)) throw new Error("Exact scale-3 decimal text required");
  const negative = value.startsWith("-");
  const [whole, fraction = ""] = (negative ? value.slice(1) : value).split(".");
  const coefficient = BigInt(whole + fraction.padEnd(3, "0")) * (negative ? -1n : 1n);
  return `milli-km:${coefficient}`;
}

/** Manual member emission avoids JSON.stringify's integer-index key reordering.
 * JSON.stringify is used ONLY for already-checked scalar strings: its escaping
 * matches the contract (including literal Unicode and lowercase control hex).
 */
export function canonicalJson(value: unknown): Buffer {
  assertData(value);
  function encode(v: any): string {
    if (v === null) return "null";
    if (typeof v === "string") return JSON.stringify(v);
    if (typeof v === "boolean") return v ? "true" : "false";
    if (typeof v !== "object") throw new Error("Wire numbers must already be schema-encoded");
    if (Array.isArray(v)) return `[${v.map(encode).join(",")}]`;
    return `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${encode(v[k])}`).join(",")}}`;
  }
  return Buffer.from(encode(value), "utf8");
}