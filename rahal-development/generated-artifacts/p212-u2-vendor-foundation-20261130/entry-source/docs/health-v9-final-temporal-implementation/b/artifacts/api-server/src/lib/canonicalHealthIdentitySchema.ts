import { z } from "zod";
import { f64, milliKm } from "./canonicalHealthIdentityEncoding";

const object = <T extends z.ZodRawShape>(shape: T) => z.object(shape).strict();
const text = z.string();
const number = z.number().finite().transform(f64);
const integer = z.number().finite().refine(Number.isSafeInteger, "Exact safe integer required").transform(f64);
const maybeText = text.nullable().optional();

/** Representation validation, not a scheduling/date normalization algorithm.
 * Finite execution is separately required by caller proof. Leap seconds cannot
 * produce a finite Date in the frozen pipeline and are not repaired here.
 */
export function validSourceDate(s: string, expanded = false): boolean {
  const m = /^(\d{4}|[+-]\d{6})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:[Zz]|([+-])(\d{2}):(\d{2}))$/.exec(s);
  if (!m) return false;
  if (!expanded && m[1].length !== 4) return false;
  const [y, mo, d, h, mi, sec] = m.slice(1, 7).map(Number);
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return mo >= 1 && mo <= 12 && d >= 1 && d <= days[mo - 1] && h < 24 && mi < 60 && sec < 60
    && (!m[7] || (Number(m[8]) < 24 && Number(m[9]) < 60))
    && Number.isFinite(Date.parse(s));
}
const sourceDate = text.refine(s => validSourceDate(s), "Invalid admitted source date");
// C/D preserve captured JSON spelling, not G's narrower RFC3339 admission
// grammar. Existing source/execution proof is required (including larger years).
const capturedDate = text.refine(s => validSourceDate(s, true), "Unrepresentable captured timestamp");
const derivedDate = text.refine(s => {
  const d = new Date(s);
  return Number.isFinite(d.getTime()) && d.toISOString() === s;
}, "Exact producer ISO milliseconds required");
const decodedDate = z.date().transform(d => Date.prototype.toISOString.call(d));

/** Proposed known ISO raw-query boundary; validation never rewrites the value.
 * Other DateStyle outputs, infinity, BC/expanded years, unsupported offsets and
 * nonfinite application dates deny eligibility. Caller must prove actual query
 * provenance: this shape is not an authorization/admission certificate.
 */
function validPostgresQueryTimestamp(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,6}))?([+-])(\d{2})(?::(\d{2})(?::(\d{2}))?)?$/.exec(value);
  if (!m) return false;
  const [year, month, day, hour, minute, second] = m.slice(1, 7).map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]
    && hour < 24 && minute < 60 && second < 60
    && Number(m[9]) < 24 && Number(m[10] ?? "0") < 60 && Number(m[11] ?? "0") < 60
    && Number.isFinite(Date.parse(value));
}
const postgresQueryTimestamp = <P extends "motorcycle_ownerships.started_at" | "maintenance_records.completed_at">(sourcePath: P) => object({
  kind: z.literal("postgres-query-text"),
  path: z.literal(sourcePath),
  value: text.refine(validPostgresQueryTimestamp, "Unsupported raw-query timestamp"),
});
const jsonTimestamp = object({ kind: z.literal("postgres-json-text"), path: z.literal("maintenance_records.completed_at"), branch: z.enum(["numeric-anchor","legacy-anchor"]), value: capturedDate });
const syntheticTimestamp = object({ kind: z.literal("synthetic-iso"), path: z.literal("maintenance_records.completed_at"), branch: z.literal("no-anchor"), value: z.literal("1970-01-01T00:00:00.000Z") });
export function isSourceTimestampCell(v: unknown, kind: string, path: string): boolean {
 return typeof v === "object" && v !== null && (v as any).kind === kind && (v as any).path === path;
}
const ownershipQueryTimestamp = postgresQueryTimestamp("motorcycle_ownerships.started_at");
const completionQueryTimestamp = postgresQueryTimestamp("maintenance_records.completed_at");
export type PostgresQueryTimestamp = z.input<typeof ownershipQueryTimestamp> | z.input<typeof completionQueryTimestamp>;
export function isPostgresQueryTimestamp(value: unknown, sourcePath: PostgresQueryTimestamp["path"]): value is PostgresQueryTimestamp {
  return value !== null && typeof value === "object" && !(value instanceof Date)
    && (value as PostgresQueryTimestamp).kind === "postgres-query-text"
    && (value as PostgresQueryTimestamp).path === sourcePath;
}
const anchor = <T extends z.ZodTypeAny>(value: T) => z.discriminatedUnion("state", [
  object({ state: z.literal("absent") }), object({ state: z.literal("null") }),
  object({ state: z.literal("excluded") }), object({ state: z.literal("value"), value }),
]);
export const admittedMetadataSchema = object({
  interval: object({ dueMileage: anchor(integer), dueDate: anchor(sourceDate) }),
  lineage: object({ sourceId: text.optional(), sourceVersionId: text.optional(), sourceChunkId: maybeText, historyAnchor: maybeText }),
});
const completion = object({
  id: text, ruleId: maybeText, ruleKey: maybeText, eventKey: maybeText,
  completedMileage: integer, completedAt: z.union([capturedDate, decodedDate]), verification: maybeText,
  calculationMetadata: admittedMetadataSchema,
  occurrenceSummary: object({
    legacyCount: integer, numericCount: integer, numericDistinct: integer,
    numericMin: integer.optional(), numericMax: integer.optional(),
    malformedCount: integer, duplicateCount: integer,
  }).optional(),
});
const item = object({
  ruleId: text, ruleKey: text, eventKey: text, item: object({ key: text, label: text }),
  action: z.enum(["inspect", "check", "adjust", "clean", "lubricate", "replace", "tighten", "drain", "refill", "test"]),
  serviceGroup: text.optional(), status: z.enum(["NOT_APPLICABLE", "UPCOMING", "APPROACHING", "DUE", "OVERDUE", "COMPLETED", "INSUFFICIENT_EVIDENCE", "CONFLICTING_EVIDENCE"]),
  dueMileage: number.optional(), dueDate: derivedDate.optional(),
  remainingKm: number.optional(), remainingDays: number.optional(),
  warningThreshold: number.optional(), timeWarningThresholdDays: number.optional(),
  dueBasis: z.enum(["mileage", "time", "mileage_or_time"]).optional(), nextBy: z.enum(["MILEAGE", "TIME", "EITHER"]), breakIn: z.boolean(), oneTime: z.boolean(),
  severeUseApplied: z.boolean(), supportedSevereUseConditions: z.array(text),
  provenance: object({
    factId: text, sourceId: text, sourceVersionId: text, sourceChunkId: maybeText,
    verificationState: text,
    applicability: object({ manufacturer: text, model: text, modelYear: integer,
      engineSize: text, variant: text, market: text, language: text }),
  }),
  lastCompletion: completion.optional(),
});
export const identitySchema = object({
  identityFormat: z.literal("health-v9-option-b-1"),
  calculationVersion: z.literal("9.0.0"), motorcycleId: text,
  ownership: object({ epoch: text, startedAt: decodedDate }),
  utcTimeBucket: derivedDate.refine(s => new Date(s).getTime() % 900000 === 0, "Producer bucket required"),
  motorcycle: object({ currentMileage: text.transform(milliKm) }),
  maintenance: object({
    status: z.enum(["NOT_APPLICABLE", "UPCOMING", "APPROACHING", "DUE", "OVERDUE", "COMPLETED", "INSUFFICIENT_EVIDENCE", "CONFLICTING_EVIDENCE"]),
    knowledgeStatus: z.enum(["MANUFACTURER_VERIFIED", "MANUFACTURER_SUPPORTED", "INSUFFICIENT_EVIDENCE", "CONFLICTING_EVIDENCE"]), currentMileage: number,
    items: z.array(item), nextMaintenance: item.optional(),
    breakIn: object({ active: z.boolean(), endpointMileage: number.optional(), eventKey: text.optional() }),
    warningThresholds: z.array(number), history: z.array(completion).optional(),
    conflicts: z.array(object({ conflictId: text, factId: text, conflictingFactId: text, conflictType: text, status: text })).optional(),
    discrepancies: z.array(object({ ruleKey: text, factId: text, conflictingFactId: text,
      sourceId: text, conflictingSourceId: text, sourceVersionId: text, conflictingSourceVersionId: text, type: text })).optional(),
  }),
  safeEvidence: z.array(object({
    id: text, sourceKey: text.optional(),
    category: z.enum(["maintenance", "engine_drivetrain", "brakes", "tires", "chain_final_drive", "fluids", "electrical_battery", "suspension", "service_history", "evidence_coverage"]),
    provenance: z.enum(["DOCUMENT_VERIFIED", "WORKSHOP_VERIFIED", "MANUFACTURER_BACKED_COMPLETION", "SYSTEM_GENERATED", "OWNER_REPORTED", "UNKNOWN"]), health: integer,
    recordedAt: z.union([capturedDate, decodedDate]).optional(), recordedMileage: number.optional(),
  })),
  safeHistory: z.array(text),
});
export type AdmittedHealthIdentity = z.input<typeof identitySchema>;
export type AdmittedMetadata = z.input<typeof admittedMetadataSchema>;

/** Trusted producer attestation, not credentials and not an authorization check.
 * No client/raw-metadata entry point is provided. This describes preconditions;
 * the future caller must actually establish them before calling the serializer.
 */
const decodedCaptureProofSchema = object({
  admission: z.literal("proven"), lineage: z.literal("proven"),
  authorization: z.literal("established"), execution: z.enum(["complete","numerical-input-detached"]),
  sourceBoundary: z.literal("health-v9-path-specific-1"),
  decoder: z.literal("pg-types@2.2.0/postgres-date@1.0.7:text"),
  ownershipTimestampSource: z.literal("decoded-date").optional(),
  completionTimestampSources: z.record(text,z.enum(["decoded-date","postgres-json-text","synthetic-iso","json-string"])).optional(),
  evidenceTimestampSources: z.array(z.enum(["decoded-date", "json-string", "postgres-json-text", "synthetic-iso", "absent"])),
});
const rawQueryCaptureProofSchema = object({
  admission: z.literal("proven"), lineage: z.literal("proven"),
  authorization: z.literal("established"), execution: z.enum(["complete","numerical-input-detached"]),
  sourceBoundary: z.literal("health-v9-raw-query-text-1"),
  decoder: z.literal("drizzle-orm@0.45.2/pg@8.22.0:raw-query-text"),
  isoDateStyle: z.literal("established"),
  ownershipTimestampSource: z.literal("postgres-query-text"),
  completionTimestampSources: z.record(text, z.enum(["postgres-query-text", "postgres-json-text", "synthetic-iso", "json-string"])),
  evidenceTimestampSources: z.array(z.enum(["decoded-date", "json-string", "postgres-query-text", "postgres-json-text", "synthetic-iso", "absent"])),
});
// Raw-direct capture is not an admitted current policy. Historical fixtures
// remain untouched, but cannot claim eligibility under the approved boundary.
export const captureProofSchema = decodedCaptureProofSchema;
export type IdentityCaptureProof = z.input<typeof captureProofSchema>;
