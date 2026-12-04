import { createHash } from "node:crypto";
import { z } from "zod";
import { eligibilityStates } from "./healthEligibility";

/**
 * Internal semantic read model, not a calculator, HTTP DTO or retention copy.
 * Callers MUST authorize before selecting/projecting rows. Strict schemas reject
 * extra fields rather than hashing arbitrary objects (hashing is not redaction).
 */
export const MANIFEST_VERSION = "canonical-health-input/1" as const;
const reference = z.string().min(1).max(256);
const absent = z.discriminatedUnion("state", [
  z.object({ state: z.literal("missing") }).strict(),
  z.object({ state: z.literal("unknown") }).strict(),
  z.object({ state: z.literal("null") }).strict(),
  z.object({ state: z.literal("unsupported") }).strict(),
  z.object({ state: z.literal("unavailable"), reason: z.enum([
    "deleted", "redacted", "not_recorded", "privacy_excluded", "not_selected",
  ]) }).strict(),
]);
const cell = <T extends z.ZodType>(value: T) => z.union([
  z.object({ state: z.literal("present"), value }).strict(), absent,
]);
export type Absence = z.infer<typeof absent>;
export const missing = (): Absence => ({ state: "missing" });
export const unavailable = (reason: Extract<Absence, { state: "unavailable" }>["reason"]): Absence =>
  ({ state: "unavailable", reason });
const ref = cell(reference);
const label = (values: readonly [string, ...string[]]) => cell(z.enum(values));
const decimalPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
/** Exact decimal normalization, without converting PG numerics through Number. */
export function decimal(value: string | number): string {
  if (typeof value === "number" && !Number.isFinite(value)) throw new Error("Nonfinite manifest number");
  const text = String(value).trim();
  if (!decimalPattern.test(text) || text.length > 128) throw new Error("Invalid manifest decimal");
  const [mantissa, exponent = "0"] = text.toLowerCase().split("e");
  const exp = Number(exponent);
  if (!Number.isInteger(exp) || Math.abs(exp) > 128) throw new Error("Unsupported manifest decimal exponent");
  const negative = mantissa.startsWith("-");
  const unsigned = mantissa.replace(/^[+-]/, "");
  const [whole, fraction = ""] = unsigned.split(".");
  const digits = whole + fraction;
  const point = whole.length + exp;
  const expanded = point <= 0 ? `0.${"0".repeat(-point)}${digits}`
    : point >= digits.length ? digits + "0".repeat(point - digits.length)
      : `${digits.slice(0, point)}.${digits.slice(point)}`;
  const [integer, tail = ""] = expanded.split(".");
  const normalized = (integer.replace(/^0+(?=\d)/, "") || "0") + (tail.replace(/0+$/, "") ? `.${tail.replace(/0+$/, "")}` : "");
  return normalized === "0" ? "0" : `${negative ? "-" : ""}${normalized}`;
}
const numberCell = cell(z.union([z.string(), z.number()]).transform(decimal));
export function instant(value: string | Date): string {
  const text = value instanceof Date ? value.toISOString() : value;
  // Drizzle raw timestamptz rows use PostgreSQL's space/+00 representation.
  // Preserve microseconds rather than losing meaningful PG precision in Date.
  const match = /^(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d:\d\d)(?:\.(\d{1,6}))?(Z|[+-]\d\d(?::?\d\d)?)$/.exec(text);
  if (!match) throw new Error("Manifest time requires an explicit timezone and at most microsecond precision");
  const zone = match[4] === "Z" ? "Z" : match[4].length === 3 ? `${match[4]}:00`
    : match[4].length === 5 ? `${match[4].slice(0, 3)}:${match[4].slice(3)}` : match[4];
  const [hours, minutes, seconds] = match[2].split(":").map(Number);
  if (hours > 23 || minutes > 59 || seconds > 59) throw new Error("Invalid manifest clock time");
  const parsed = new Date(`${match[1]}T${match[2]}${zone}`);
  if (!Number.isFinite(parsed.getTime())) throw new Error("Invalid manifest time");
  // Reject JS rollover dates rather than quietly changing a supplied fact.
  const day = Number(text.slice(8, 10));
  const month = Number(text.slice(5, 7));
  const year = Number(text.slice(0, 4));
  if (month < 1 || month > 12 || day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate()) throw new Error("Invalid manifest calendar date");
  return parsed.toISOString().replace(".000Z", `.${(match[3] ?? "").padEnd(6, "0")}Z`);
}
const time = cell(z.union([z.string(), z.date()]).transform(instant));
const provenance = label(["OWNER_REPORTED", "SYSTEM_TRACKED", "DOCUMENT_PROVIDED", "WORKSHOP_VERIFIED",
  "MANUFACTURER_VERIFIED", "MIXED_EVIDENCE", "UNKNOWN", "LEGACY"]);
const source = label(["INITIAL_OWNER_REPORTED", "SYSTEM_TRACKED", "MANUAL_ENTRY", "MAINTENANCE_RECORD",
  "DOCUMENTED", "WORKSHOP_CONFIRMED", "CORRECTED", "UNKNOWN"]);
const eligibility = z.object({
  scope: z.enum(["motorcycle", "component", "category", "input"]),
  decision: z.enum(["eligible", "ineligible", "undecided", "not_applicable"]),
  states: z.object(Object.fromEntries(eligibilityStates.map((key) => [key, z.boolean().nullable()])) as Record<typeof eligibilityStates[number], z.ZodNullable<z.ZodBoolean>>).strict(),
  requirementPolicy: z.object({
    requiredInputs: z.enum(["established", "not_established"]), authority: z.enum(["established", "not_established"]),
    sufficiency: z.enum(["established", "not_established"]), freshness: z.enum(["established", "not_established"]),
  }).strict(),
  blockingStates: z.array(z.enum(eligibilityStates)),
  undecidedReasons: z.array(z.enum([
    "requiredInputs_not_established", "authority_not_established", "sufficiency_not_established",
    "freshness_not_established", "applicability_not_established", "unsupported_configuration_not_established",
    "unsupported_component_not_established", "configurationRevision_not_established", "mileageContext_not_established",
    "calculationGeneration_not_established", "unavailable_input_not_examined", "protected_input_not_examined",
    "authorization_not_established", "presence_not_established", "coherence_not_established",
    "conflict_semantics_not_established", "authorityRule_not_established", "sufficiencyRule_not_established",
    "freshnessRule_not_established", "evidence_authority_not_established", "freshness_asOf_not_established",
  ])),
  productionFormula: z.literal("not_established"),
}).strict();
export const manifestMeasurementSchema = z.object({
  states: z.object({
    reported: z.boolean(), observed: z.boolean(), documented: z.boolean(), measured: z.literal(false),
    conflicted: z.boolean(), correction_proposed: z.boolean(), adjudication_pending: z.boolean(),
    adjudication_not_established: z.literal(true),
  }).strict(),
  measurementAuthority: z.literal("not_established"),
  conflictBasis: z.enum(["proposal_value_disagreement", "not_established"]),
  resolution: z.literal("not_established"), verifier: z.null(), adjudicatedAt: z.null(),
}).strict();
const semantic = { measurement: manifestMeasurementSchema, eligibility };
const generationSchema = z.object({
  purpose: z.enum(["internal_boundary", "semantic_test"]),
  implementation: z.string().regex(/^[a-zA-Z0-9_.:/-]{1,128}$/),
  version: z.string().regex(/^[a-zA-Z0-9_.-]{1,64}$/),
}).strict();
export const manifestInputSchema = z.object({
  generation: generationSchema,
  effectiveAt: time,
  motorcycle: z.object({ id: reference, revision: numberCell }).strict(),
  configuration: z.object({
    id: ref, revision: ref, basis: z.literal("present_catalog_not_historical_pin"),
    manufacturer: ref, model: ref, modelYear: numberCell, engineSize: ref,
    market: ref, variant: ref, language: ref, support: label(["supported", "unsupported"]),
  }).strict(),
  scope: z.object({ kind: z.literal("authorized_current_read"), epoch: ref, startedAt: time }).strict(),
  mileage: z.object({
    value: numberCell, semantic: z.literal("application_current_value"),
    physicalAuthority: z.literal("not_established"), lineage: z.literal("not_established"),
  }).strict(),
  components: z.array(z.object({
    id: reference, configurationId: ref, typeId: ref, slot: ref,
    profileId: ref, immutableProfileVersion: numberCell, revision: numberCell,
    state: label(["STAGED", "CURRENT", "REMOVED"]), fitment: label(["CONFIRMED", "UNCONFIRMED", "INCOMPATIBLE", "NOT_APPLICABLE"]),
    provenance, isOem: cell(z.boolean()), installedAt: time, removedAt: time,
    installedMileage: numberCell, removedMileage: numberCell,
    overrides: absent, ...semantic,
  }).strict()),
  maintenance: z.array(z.object({
    id: reference, ruleId: ref, scheduleId: ref, completedMileage: numberCell, completedAt: time,
    verification: label(["owner_recorded", "document_verified", "workshop_verified", "verified"]),
    provenance, evidenceTier: label(["SELF_REPORTED", "VERIFIED_OCR", "WORKSHOP_VERIFIED", "MANUFACTURER_VERIFIED"]),
    ownershipEpoch: ref, sourceVersion: ref, privateWork: absent, ...semantic,
  }).strict()),
  evidence: z.array(z.object({
    id: reference, kind: z.enum(["evidence", "document"]), provenance,
    createdAt: time, availability: z.literal("authorized_row_only"),
    authority: z.literal("not_established"), contents: absent,
  }).strict()),
  evidenceLinks: z.array(z.object({
    componentId: reference, evidenceId: reference, createdAt: time,
  }).strict()),
  observations: z.array(z.object({
    id: reference, kind: z.enum(["mileage_event", "mileage_correction"]), value: numberCell,
    previousValue: numberCell, source, provenance, recordedAt: time, effectiveAt: time, ownershipEpoch: ref,
    evidenceId: ref, ...semantic,
  }).strict()),
  history: z.array(z.object({
    id: reference, eventType: label(["NOTE", "DAMAGE", "INCIDENT", "MAINTENANCE", "OWNERSHIP_TRANSFER", "COMPONENT"]),
    effectiveAt: time, mileage: numberCell, provenance, revision: numberCell, details: absent,
  }).strict()),
  eligibility,
}).strict();
export type ManifestInput = z.input<typeof manifestInputSchema>;
export type ManifestGeneration = z.infer<typeof generationSchema>;

// Every array in this version is a semantic SET. No ordered sequences are
// accepted. Full-record dedup retains conflicting/adverse same-ID variants.
function stable(value: unknown): unknown {
  if (Array.isArray(value)) {
    const entries = value.map((item) => JSON.stringify(stable(item)));
    return [...new Set(entries)].sort().map((item) => JSON.parse(item));
  }
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value)
    .sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, item]) => [key, stable(item)]));
  return value;
}
export function canonicalizeHealthInputs(input: ManifestInput) {
  const parsed = manifestInputSchema.parse(input);
  const manifest = stable({
    ...parsed, manifestVersion: MANIFEST_VERSION,
    normalization: {
      version: 1, encoding: "utf8-json", keys: "code_unit_order", arrays: "sets_full_record_dedup",
      references: "case_sensitive_exact", decimals: "exact_base10_strings", times: "utc_iso_microseconds",
      absence: "explicit_tagged_cells", selection: "current_authorized_minimized_rows",
      effectiveAt: "caller_evaluation_coordinate_not_historical_selection",
    },
    replay: { guarantee: "canonical_input_equivalence_only", completeCalculationReplay: false,
      exclusions: ["private_narratives_and_artifacts", "untyped_component_overrides", "manufacturer_rule_selection",
        "historical_configuration_versions", "physical_measurement_authority"] },
  }) as z.output<typeof manifestInputSchema> & {
    manifestVersion: typeof MANIFEST_VERSION; normalization: Record<string, string | number>;
    replay: { guarantee: string; completeCalculationReplay: false; exclusions: string[] };
  };
  const serialization = JSON.stringify(manifest);
  return { manifest, serialization,
    hash: `sha256:${MANIFEST_VERSION}:${createHash("sha256").update(serialization, "utf8").digest("hex")}` };
}

/** Absence is explicit: undefined/absent => missing; SQL null => null, never zero. */
export function valueCell<T>(value: T | null | undefined): { state: "present"; value: T } | Absence {
  return value === undefined ? missing() : value === null ? { state: "null" } : { state: "present", value };
}
/** Bounded enums alone are case/whitespace normalized; never IDs or source prose. */
export function labelCell(value: unknown, allowed: readonly string[]): { state: "present"; value: string } | Absence {
  if (value === undefined) return missing();
  if (value === null) return { state: "null" };
  if (typeof value !== "string") return { state: "unsupported" };
  const found = allowed.find((item) => item.toUpperCase() === value.trim().toUpperCase());
  if (!found) return { state: "unsupported" };
  return found === "UNKNOWN" ? { state: "unknown" } : valueCell(found);
}