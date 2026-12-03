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
  completedMileage: integer, completedAt: capturedDate, verification: maybeText,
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
    recordedAt: z.union([decodedDate, capturedDate]).optional(), recordedMileage: number.optional(),
  })),
  safeHistory: z.array(text),
});
export type AdmittedHealthIdentity = z.input<typeof identitySchema>;
export type AdmittedMetadata = z.input<typeof admittedMetadataSchema>;

/** Trusted producer attestation, not credentials and not an authorization check.
 * No client/raw-metadata entry point is provided. This describes preconditions;
 * the future caller must actually establish them before calling the serializer.
 */
export const captureProofSchema = object({
  admission: z.literal("proven"), lineage: z.literal("proven"),
  authorization: z.literal("established"), execution: z.literal("complete"),
  sourceBoundary: z.literal("health-v9-path-specific-1"),
  decoder: z.literal("pg-types@2.2.0/postgres-date@1.0.7:text"),
  evidenceTimestampSources: z.array(z.enum(["decoded-date", "json-string", "absent"])),
});
export type IdentityCaptureProof = z.input<typeof captureProofSchema>;