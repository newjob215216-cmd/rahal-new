/**
 * D07 internal, response-only mileage interpretation. Not an authorization
 * capability, writer, approval workflow or physical odometer authenticator.
 * Application callers use mileageEvidenceProjection, never caller-supplied rows.
 */
import { z } from "zod";
import { decimal, instant } from "./canonicalHealthInputManifest";
import { assertCanonicalEnvelopeData, assertProfileData, profileReference } from "./componentProfilePrimitives";
import { serializeResearch, verifyCandidateInput, type CandidateInput } from "./candidateModelFramework";
import { inspectUsageBulk } from "./usageEvidenceBoundary";
import { odometerAuthority } from "./odometerAuthority";

export const mileageRecordTypes = ["reported_mileage", "observed_mileage", "documented_mileage", "ride_distance",
  "imported_mileage", "correction_proposal", "adjudication_pending", "authoritative_current_mileage",
  "historical_mileage_context", "unsupported_or_unresolved_mileage"] as const;
export const mileageLayers = ["owner_reported", "documented", "observed", "device_reported", "workshop_reported",
  "manufacturer_claim", "system_derived", "correction_proposal", "adjudicated", "physical_truth"] as const;
const ref = profileReference, time = z.string().max(64).transform(instant);
const quantity = z.string().max(128).refine((v) => /^[+]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(v), "D07_DECIMAL")
  .refine((v) => (v.split(".")[1]?.length ?? 0) <= 32, "D07_PRECISION")
  .transform(decimal).refine((v) => !v.startsWith("-"), "D07_NEGATIVE");
export const mileageSourceSchema = z.object({
  id: ref, recordId: ref, kind: z.enum(mileageRecordTypes).refine((v) => v !== "authoritative_current_mileage", "D07_CURRENT_SERVER_ONLY"),
  layer: z.enum(mileageLayers), sourceType: z.enum(["owner", "document", "workshop", "manufacturer", "device", "gps", "ride",
    "import", "maintenance", "ai", "ocr", "historical", "unknown"]),
  motorcycleId: ref, ownershipEpoch: ref.nullable(), configurationId: ref.nullable(),
  configurationRevision: ref.nullable(), componentId: ref.nullable(),
  value: quantity.nullable(), previousValue: quantity.nullable(), unit: z.enum(["km", "mi"]).nullable(),
  eventAt: time.nullable(), observedAt: time.nullable(), recordedAt: time.nullable(), effectiveAt: time.nullable(),
  documentId: ref.nullable(), rideId: ref.nullable(), deviceId: ref.nullable(), providerId: ref.nullable(),
  sourceVersion: ref.nullable(), extraction: z.enum(["not_recorded", "reported", "ocr", "ai"]),
  privacy: z.enum(["owner_private", "deleted", "revoked", "public", "unknown"]),
  lineage: z.array(ref).max(32), dependency: z.enum(["original", "copied", "derived", "unknown"]),
  replacementClaim: z.enum(["none", "owner", "document", "workshop", "manufacturer", "unknown"]),
  proposal: z.object({ reason: z.string().min(1).max(1024), proposedAt: time, supportingRefs: z.array(ref).max(32) }).strict().nullable(),
}).strict();
export type MileageSource = z.input<typeof mileageSourceSchema>;
const requestSchema = z.object({
  schemaVersion: z.literal("health-mileage-d07/1"),
  manifestHash: z.string().regex(/^sha256:canonical-health-input\/1:[a-f0-9]{64}$/), evaluatedAt: time,
}).strict();
export type MileageRequest = z.input<typeof requestSchema>;
export function parseMileageRequest(raw: unknown) {
  assertProfileData(raw);
  return requestSchema.parse(raw);
}
export function parseMileageTransport(text: string) {
  if (typeof text !== "string" || Buffer.byteLength(text) > 262144) throw new Error("D07_TRANSPORT_BUDGET");
  const parsed = parseMileageRequest(JSON.parse(text));
  if (serializeResearch(parsed) !== text) throw new Error("D07_NONCANONICAL_TRANSPORT");
  return parsed;
}
const order = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
/** Compare normalized base-ten representations exactly; no conversion policy. */
function compare(a: string, b: string) {
  const [aw, af = ""] = a.split("."), [bw, bf = ""] = b.split(".");
  const p = Math.max(af.length, bf.length);
  const av = BigInt(aw + af.padEnd(p, "0")), bv = BigInt(bw + bf.padEnd(p, "0"));
  return av < bv ? -1 : av > bv ? 1 : 0;
}
export function evaluateMileageEvidence(input: CandidateInput, rawRequest: unknown, rawSources: unknown) {
  assertCanonicalEnvelopeData(input);
  const error = verifyCandidateInput(input, input.manifest.generation);
  if (error) throw new Error(`D07_${error.code}`);
  const request = parseMileageRequest(rawRequest), m = input.manifest;
  if (request.manifestHash !== input.hash) throw new Error("D07_MANIFEST_BINDING");
  if (m.effectiveAt.state !== "present" || request.evaluatedAt !== m.effectiveAt.value)
    throw new Error("D07_EVALUATION_BINDING");
  // Bulk budget is separate from unchanged D01-D06 semantic budgets. Inspect
  // descriptors before indexing or serializing, and bound bytes across all rows.
  if (!Array.isArray(rawSources) || rawSources.length > 10000 ||
    Object.getPrototypeOf(rawSources) !== Array.prototype || Object.keys(rawSources).length !== rawSources.length)
    throw new Error("D07_SOURCE_BUDGET");
  let bytes = 0;
  for (const key of Reflect.ownKeys(rawSources)) {
    if (key === "length") continue;
    const d = Object.getOwnPropertyDescriptor(rawSources, key)!;
    if (typeof key !== "string" || !/^(0|[1-9]\d*)$/.test(key) || !d.enumerable || !("value" in d))
      throw new Error("D07_NOT_DATA");
    inspectUsageBulk(d.value);
    bytes += Buffer.byteLength(JSON.stringify(d.value));
    if (bytes > 16777216) throw new Error("D07_BYTE_BUDGET");
  }
  const sources = z.array(mileageSourceSchema).max(10000).parse(rawSources);
  const originalValues = new Map<string, Set<string>>();
  for (const s of rawSources as MileageSource[]) {
    if (!originalValues.has(s.id)) originalValues.set(s.id, new Set());
    if (s.value !== null) originalValues.get(s.id)!.add(s.value);
  }
  const byId = new Map<string, typeof sources[number]>();
  for (const s of sources) {
    const previous = byId.get(s.id);
    if (previous && serializeResearch(previous) !== serializeResearch(s)) throw new Error("D07_DUPLICATE_VARIANT");
    byId.set(s.id, s);
  }
  const rows = [...byId.values()].sort((a, b) => order(a.id, b.id));
  const reasons = new Map(rows.map((s) => [s.id, new Set<string>()]));
  const flag = (id: string, reason: string) => reasons.get(id)!.add(reason);
  const visiting = new Set<string>(), heights = new Map<string, number>();
  function walk(id: string, depth: number): number {
    if (depth > 32 || visiting.has(id)) throw new Error("D07_LINEAGE_CYCLE_OR_DEPTH");
    if (heights.has(id)) return heights.get(id)!;
    const s = byId.get(id);
    if (!s) throw new Error("D07_DANGLING_LINEAGE");
    visiting.add(id);
    const h = s.lineage.length ? 1 + Math.max(...s.lineage.map((p) => walk(p, depth + 1))) : 0;
    if (h > 32) throw new Error("D07_LINEAGE_CYCLE_OR_DEPTH");
    visiting.delete(id); heights.set(id, h); return h;
  }
  for (const s of rows) walk(s.id, 0);
  for (const s of rows) {
    if (s.motorcycleId !== m.motorcycle.id) flag(s.id, "FOREIGN_MOTORCYCLE");
    if (m.scope.epoch.state !== "present" || s.ownershipEpoch !== m.scope.epoch.value) flag(s.id, "EPOCH_NOT_ESTABLISHED");
    if (m.configuration.id.state !== "present" || s.configurationId !== m.configuration.id.value ||
      m.configuration.revision.state !== "present" || s.configurationRevision !== m.configuration.revision.value)
      flag(s.id, "CONFIGURATION_NOT_ESTABLISHED");
    if (s.privacy !== "owner_private") flag(s.id, "PRIVATE_SCOPE_WITHHELD");
    if (s.value === null) flag(s.id, "VALUE_MISSING");
    if (s.unit === null) flag(s.id, "UNIT_MISSING");
    if (s.unit === "mi") flag(s.id, "UNIT_CONVERSION_NOT_ESTABLISHED");
    if (s.observedAt === null) flag(s.id, "OBSERVATION_TIME_MISSING");
    for (const t of [s.eventAt, s.observedAt, s.recordedAt, s.effectiveAt, s.proposal?.proposedAt ?? null])
      if (t !== null && t > request.evaluatedAt) flag(s.id, "FUTURE_TIME");
    const epochStart = m.scope.startedAt.state === "present" ? m.scope.startedAt.value : null;
    if (epochStart !== null && [s.observedAt, s.eventAt, s.effectiveAt].some((t) =>
      t !== null && t < epochStart)) flag(s.id, "HISTORICAL_EPOCH_UNRESOLVED");
    if (s.observedAt && s.recordedAt && s.recordedAt < s.observedAt) flag(s.id, "CLOCK_ORDER_CONFLICT");
    if (s.sourceType === "ai" || s.sourceType === "ocr") flag(s.id, "EXTRACTION_NOT_ORIGINAL");
    if (s.dependency !== "original" || s.lineage.length) flag(s.id, "DEPENDENT_OR_UNKNOWN_ORIGIN");
    if (s.layer === "adjudicated" || s.layer === "physical_truth") flag(s.id, "EXTERNAL_AUTHORITY_NOT_ESTABLISHED");
    if (s.kind === "unsupported_or_unresolved_mileage" || s.kind === "adjudication_pending") flag(s.id, "SOURCE_UNRESOLVED");
    if (s.replacementClaim !== "none") flag(s.id, "REPLACEMENT_CLAIM_NOT_AUTHENTICATED");
    if ((s.kind === "correction_proposal") !== (s.proposal !== null)) throw new Error("D07_PROPOSAL_SHAPE");
    if (s.kind === "correction_proposal" && s.previousValue !== null && s.value !== null && s.previousValue !== s.value)
      flag(s.id, "PROPOSAL_VALUE_CONFLICT");
    for (const id of s.proposal?.supportingRefs ?? []) if (!byId.has(id)) throw new Error("D07_PROPOSAL_REFERENCE");
  }
  // Group only same motorcycle/epoch/configuration/unit and observation instant.
  // Never compare GPS with odometers, or today's current value with historical readings.
  const groups = new Map<string, typeof rows>();
  const timeline = new Map<string, Map<string, typeof rows>>();
  for (const s of rows) {
    if (s.kind === "ride_distance" || s.sourceType === "gps" || s.sourceType === "ride") continue;
    if (s.value === null || s.unit !== "km" || s.observedAt === null ||
      reasons.get(s.id)!.size || s.kind === "correction_proposal") continue;
    const key = JSON.stringify([s.motorcycleId, s.ownershipEpoch, s.configurationId, s.configurationRevision, s.unit]);
    const sameTime = key + s.observedAt;
    if (!groups.has(sameTime)) groups.set(sameTime, []);
    groups.get(sameTime)!.push(s);
    if (!timeline.has(key)) timeline.set(key, new Map());
    timeline.get(key)!.set(s.observedAt, groups.get(sameTime)!);
  }
  for (const group of groups.values()) {
    if (new Set(group.map((s) => s.value)).size > 1)
      for (const s of group) flag(s.id, "SAME_TIME_VALUE_CONFLICT");
  }
  const transitions: { from: string[]; to: string[]; classification: string }[] = [];
  for (const times of timeline.values()) {
    const sorted = [...times.entries()].sort(([a], [b]) => order(a, b));
    for (let i = 1; i < sorted.length; i++) {
      const previous = sorted[i - 1][1], current = sorted[i][1];
      const a = [...new Set(previous.map((s) => s.value!))], b = [...new Set(current.map((s) => s.value!))];
      const cmp = a.length === 1 && b.length === 1 ? compare(a[0], b[0]) : null;
      const classification = cmp === null ? "UNRESOLVED_CONFLICT" : cmp < 0 ? "INCREASE_REPORTED"
        : cmp === 0 ? "EQUAL_REPORTED" : "DECREASE_UNRESOLVED";
      if (cmp !== null && cmp > 0) for (const s of current) flag(s.id, "DECREASE_REQUIRES_ADJUDICATION");
      transitions.push({ from: previous.map((s) => s.id), to: current.map((s) => s.id), classification });
    }
  }
  // Propagate blockers forward only, never let a copied claim launder its origin.
  const propagated = new Set<string>();
  function propagate(id: string) {
    if (propagated.has(id)) return;
    const s = byId.get(id)!;
    for (const p of s.lineage) { propagate(p); if (reasons.get(p)!.size) flag(id, "ANCESTOR_UNRESOLVED"); }
    propagated.add(id);
  }
  for (const s of rows) propagate(s.id);
  const provenance = rows.map((s) => {
    const withheld = s.motorcycleId !== m.motorcycle.id || s.privacy !== "owner_private";
    const diagnostics = [...reasons.get(s.id)!].sort();
    const semantic = s.sourceType === "gps" || s.sourceType === "ride" ? "ride_distance" : s.kind;
    return {
      ...s, value: withheld ? null : s.value, originalValues: withheld ? [] : [...originalValues.get(s.id)!].sort(),
      previousValue: withheld ? null : s.previousValue, proposal: withheld ? null : s.proposal,
      semantic, authority: "not_established", authentication: "NOT_ESTABLISHED",
      approvedCorrection: false, independenceBenefit: false,
      metadataEligible: diagnostics.length === 0,
      conflict: diagnostics.some((r) => r.includes("CONFLICT") || r.includes("DECREASE")) ? "CONFLICT"
        : diagnostics.length ? "NOT_ESTABLISHED" : "NO_CONFLICT",
      adjudication: s.kind === "correction_proposal" || diagnostics.some((r) => r.includes("CONFLICT") || r.includes("DECREASE"))
        ? "ADJUDICATION_PENDING" : "ADJUDICATION_NOT_ESTABLISHED",
      reasons: diagnostics,
    };
  });
  const currentValue = m.mileage.value.state === "present" ? m.mileage.value.value : null;
  return {
    schemaVersion: request.schemaVersion, manifestHash: input.hash, evaluatedAt: request.evaluatedAt,
    operational: { value: currentValue, unit: "km", ...odometerAuthority({ id: m.motorcycle.id, currentMileage: currentValue }, "motorcycle") },
    provenance, transitions: transitions.sort((a, b) => order(JSON.stringify(a), JSON.stringify(b))),
    winner: null, canWriteCurrentMileage: false, canApproveCorrection: false,
    authenticatedOdometerTruth: "NOT_ESTABLISHED", physicalHealth: "NOT_ESTABLISHED",
    conversion: "NOT_ESTABLISHED", historicalReplay: "NOT_ESTABLISHED",
  };
}