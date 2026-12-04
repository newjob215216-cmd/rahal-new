/** Internal D02 syntax only. No physical limits, conversion or measurement authority. */
import { z } from "zod";
import { decimal } from "./canonicalHealthInputManifest";
import { referenceDataOnly } from "./healthReferenceContract";

export const absenceStates = [
  "UNKNOWN", "UNAVAILABLE", "NOT_APPLICABLE", "NOT_MEASURED",
  "UNSUPPORTED", "CONTRADICTORY", "UNAUTHORIZED",
] as const;
export const absenceSchema = z.object({ state: z.enum(absenceStates) }).strict();
export const profileReference = z.string().min(1).max(128).regex(/^[A-Za-z0-9_.:/-]+$/);
export const profileVersion = z.number().int().positive().safe();
export const unavailableProfileFact = () => ({ state: "UNAVAILABLE" as const });

/** Bounded inspection precedes Zod and reused data-only validation; never invoke accessors. */
export function assertProfileData(value: unknown): void {
  let nodes = 0;
  const visit = (v: unknown, depth: number, ancestors: Set<object>): void => {
    if (++nodes > 10000 || depth > 32) throw new Error("PROFILE_DATA_BUDGET");
    if (typeof v === "string" && v.length > 16384) throw new Error("PROFILE_STRING_BUDGET");
    if (!v || typeof v !== "object") return;
    if (ancestors.has(v)) throw new Error("PROFILE_CYCLE");
    const proto = Object.getPrototypeOf(v);
    if (proto !== (Array.isArray(v) ? Array.prototype : Object.prototype)) throw new Error("PROFILE_PROTOTYPE");
    const next = new Set(ancestors).add(v);
    for (const key of Reflect.ownKeys(v)) {
      if (Array.isArray(v) && key === "length") continue;
      const d = Object.getOwnPropertyDescriptor(v, key)!;
      if (typeof key !== "string" || !d.enumerable || !("value" in d)) throw new Error("PROFILE_HIDDEN_OR_EXECUTABLE");
      visit(d.value, depth + 1, next);
    }
  };
  visit(value, 0, new Set());
  if (!referenceDataOnly(value)) throw new Error("PROFILE_NOT_DATA");
}

/** Canonical envelope transport is NOT a profile text field. Inspect descriptors
 * before reading, keep every semantic field under the unchanged D02 budgets,
 * and bound transport bytes separately using the existing research serialization
 * budget. Callers MUST still verify canonical bytes, hash and generation.
 */
export function assertCanonicalEnvelopeData(value: unknown): void {
  if (!value || typeof value !== "object" || Object.getPrototypeOf(value) !== Object.prototype)
    throw new Error("CANONICAL_ENVELOPE_NOT_DATA");
  const keys = Reflect.ownKeys(value);
  if (keys.length !== 3 || keys.some((key) => typeof key !== "string" || !["manifest", "serialization", "hash"].includes(key)))
    throw new Error("CANONICAL_ENVELOPE_FIELDS");
  const descriptors = Object.getOwnPropertyDescriptors(value);
  for (const key of ["manifest", "serialization", "hash"]) {
    const d = descriptors[key];
    if (!d || !d.enumerable || !("value" in d)) throw new Error("CANONICAL_ENVELOPE_EXECUTABLE");
  }
  const serialization = descriptors.serialization.value;
  if (typeof serialization !== "string" || Buffer.byteLength(serialization, "utf8") > 262144)
    throw new Error("CANONICAL_SERIALIZATION_BUDGET");
  assertProfileData({ manifest: descriptors.manifest.value, hash: descriptors.hash.value });
}

// Conventional dimensions, not OEM specifications or approved component applicability.
const units = {
  mm: "length", m: "length", V: "electric_potential", Pa: "pressure",
  K: "temperature", s: "time", kg: "mass", "1": "dimensionless",
} as const;
const unitSchema = z.object({
  quantity: z.enum(["length", "electric_potential", "pressure", "temperature", "time", "mass", "dimensionless"]),
  unit: z.enum(["mm", "m", "V", "Pa", "K", "s", "kg", "1"]),
  representation: z.literal("EXACT_BASE10_STRING"),
  precision: z.number().int().min(0).max(32),
  signed: z.boolean(),
}).strict().refine((u) => units[u.unit] === u.quantity, "UNIT_QUANTITY_MISMATCH");
export type ProfileUnit = z.infer<typeof unitSchema>;
export const profileUnitSchema = z.union([unitSchema, absenceSchema]);

export function parseProfileUnit(value: unknown): ProfileUnit {
  assertProfileData(value);
  return unitSchema.parse(value);
}
/** Representation validator only; no number here is a measured physical fact. */
export function exactProfileValue(value: unknown, contract: unknown): string | z.infer<typeof absenceSchema> {
  const unit = parseProfileUnit(contract);
  assertProfileData(value);
  if (typeof value !== "string") return absenceSchema.parse(value);
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value) || value.length > 128) throw new Error("INVALID_EXACT_REPRESENTATION");
  if ((value.split(".")[1]?.length ?? 0) > unit.precision) throw new Error("EXCESSIVE_PRECISION");
  const result = decimal(value);
  if (!unit.signed && result.startsWith("-")) throw new Error("UNSIGNED_REPRESENTATION");
  return result;
}