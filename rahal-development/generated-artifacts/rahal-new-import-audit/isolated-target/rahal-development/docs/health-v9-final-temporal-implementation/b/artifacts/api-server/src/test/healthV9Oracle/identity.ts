import { createHash } from "node:crypto";
import { assertExact, insist } from "./assertions";
import { admittedMaintenance } from "./identityProjection";
export interface IdentitySource {
  motorcycleId?: string;
  revision: number; mileage: string; epoch: string; startedAt: string; asOf: string;
  maintenance: Record<string, unknown>;
  evidence: Record<string, unknown>[]; history: string[];
}
const domain = "RAHAL\0HEALTH-SNAPSHOT-IDENTITY\0health-v9-option-b-1\0";
function instant(value: string): string {
  insist(Number.isFinite(Date.parse(value)), "IDENTITY_TIME");
  return new Date(value).toISOString();
}
function bucket(value: string): string {
  return new Date(Math.floor(Date.parse(instant(value)) / 900000) * 900000).toISOString();
}
function coefficient(value: string): string {
  insist(/^-?\d+(?:\.\d{1,3})?$/.test(value), "EXACT_MILEAGE_REQUIRED");
  const negative = value.startsWith("-");
  const [whole, decimal = ""] = value.replace(/^-/, "").split(".");
  const integer = BigInt(whole + decimal.padEnd(3, "0")) * (negative ? -1n : 1n);
  return `milli-km:${integer}`;
}
function string(value: string): string {
  // Reject lone surrogates; valid surrogate pairs remain exact Unicode scalars.
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const next = value.charCodeAt(++i);
      insist(next >= 0xdc00 && next <= 0xdfff, "UNPAIRED_SURROGATE");
    } else insist(c < 0xdc00 || c > 0xdfff, "UNPAIRED_SURROGATE");
  }
  return JSON.stringify(value);
}
export function canonicalBytes(value: unknown, seen = new Set<object>()): string {
  if (typeof value === "string") return string(value);
  if (typeof value === "boolean" || value === null) return JSON.stringify(value);
  if (typeof value === "number") {
    insist(Number.isFinite(value) && (!Number.isInteger(value) || Number.isSafeInteger(value)), "IDENTITY_NUMBER");
    const bits = Buffer.alloc(8); bits.writeDoubleBE(value);
    return string(`f64:${bits.toString("hex")}`);
  }
  insist(value !== null && typeof value === "object", "IDENTITY_TYPE");
  insist(!seen.has(value), "IDENTITY_CYCLE");
  insist(Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype, "IDENTITY_PROTOTYPE");
  insist(Object.getOwnPropertySymbols(value).length === 0, "IDENTITY_SYMBOL");
  const descriptors = Object.getOwnPropertyDescriptors(value);
  for (const [key, d] of Object.entries(descriptors)) {
    if (Array.isArray(value) && key === "length") continue;
    insist("value" in d && d.enumerable, "IDENTITY_ACCESSOR");
  }
  seen.add(value);
  let result: string;
  if (Array.isArray(value)) {
    insist(Object.keys(value).length === value.length &&
      Object.keys(value).every((key, i) => key === String(i)), "IDENTITY_ARRAY");
    result = `[${value.map(v => canonicalBytes(v, seen)).join(",")}]`;
  } else {
    result = `{${Object.keys(value).sort().map(key =>
      `${string(key)}:${canonicalBytes(descriptors[key].value, seen)}`).join(",")}}`;
  }
  seen.delete(value);
  return result;
}
function digest(bytes: string) { return createHash("sha256").update(bytes, "utf8").digest("hex"); }
/** Frozen V9 source envelope; no Option B behavior is substituted here. */
export function legacyIdentity(source: IdentitySource) {
  const { asOf: _volatile, ...maintenance } = source.maintenance;
  const material = {
    motorcycle: { revision: source.revision, currentMileage: source.mileage },
    ownership: { epoch: source.epoch, startedAt: instant(source.startedAt) },
    maintenance,
    safeEvidence: source.evidence.map(e => {
      const result: Record<string, unknown> = {};
      for (const key of ["id", "sourceKey", "category", "provenance", "health", "recordedAt", "recordedMileage"]) {
        if (Object.hasOwn(e, key)) result[key] = e[key];
      }
      return result;
    }),
    safeHistory: source.history, calculationVersion: "9.0.0", utcTimeBucket: bucket(source.asOf),
  };
  const bytes = JSON.stringify(material);
  return { material, bytes, digest: digest(bytes) };
}
/**
 * Encodes the admitted fixture envelope. Raw unclassified JSONB is not admitted:
 * completion metadata must carry explicit approved anchor states and lineage.
 */
export function optionBIdentity(source: IdentitySource, timestampSources: readonly ("decoded" | "json" | "absent")[]) {
  insist(typeof source.motorcycleId === "string" && source.motorcycleId.length > 0, "IDENTITY_SUBJECT_REQUIRED");
  insist(timestampSources.length === source.evidence.length, "TIMESTAMP_SOURCE_PROOF");
  const maintenance = admittedMaintenance(source.maintenance);
  const material = {
    identityFormat: "health-v9-option-b-1", calculationVersion: "9.0.0",
    motorcycleId: source.motorcycleId,
    motorcycle: { currentMileage: coefficient(source.mileage) },
    ownership: { epoch: source.epoch, startedAt: instant(source.startedAt) },
    utcTimeBucket: bucket(source.asOf), maintenance,
    safeEvidence: source.evidence.map((e, i) => {
      insist(Object.keys(e).every(key => ["id", "sourceKey", "category", "provenance", "health", "recordedAt", "recordedMileage"].includes(key)), "UNQUALIFIED_EVIDENCE_FIELD");
      if (timestampSources[i] === "absent") insist(!Object.hasOwn(e, "recordedAt"), "TIMESTAMP_PRESENCE");
      else insist(typeof e.recordedAt === "string" && Number.isFinite(Date.parse(e.recordedAt)), "TIMESTAMP_ADMISSION");
      return timestampSources[i] === "decoded" ? { ...e, recordedAt: instant(e.recordedAt as string) } : { ...e };
    }),
    safeHistory: [...source.history],
  };
  const bytes = domain + canonicalBytes(material);
  return { material, bytes, digest: digest(bytes) };
}
export function assertIdentity(expected: { bytes: string; digest: string }, observed: { bytes: string; digest: string }) {
  assertExact(expected.bytes, observed.bytes, "IDENTITY_MATERIAL");
  assertExact(digest(observed.bytes), observed.digest, "STALE_DIGEST");
  assertExact(expected.digest, observed.digest, "IDENTITY_DIGEST");
}