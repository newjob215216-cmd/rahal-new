/**
 * D09 INTERNAL CONTRACT / PURE SIMULATION ONLY.
 * No production caller, persistence, provider operation or policy approval.
 * A synthetic capability is not authentication or legal permission.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { assertResearchData, researchInstant } from "./healthResearchLeakage";

const id = z.string().regex(/^[A-Za-z0-9_-]{1,96}$/);
const version = z.string().regex(/^[A-Za-z0-9_./-]{1,96}$/);
const time = z.string().max(40).transform(researchInstant);
const scopeSchema = z.object({ owner: id, motorcycle: id, epoch: id }).strict();
const pin = z.object({ id, version, contentIdentity: id }).strict();
export const fieldDispositions = Object.freeze([
  "PINNABLE", "REFERENCE_ONLY", "PROTECTED_VALUE", "NOT_RETAINED", "UNAVAILABLE", "POLICY_REQUIRED",
] as const);
export const reviewRequirements = Object.freeze([
  "POLICY_REQUIRED", "LEGAL_REVIEW_REQUIRED", "PRIVACY_REVIEW_REQUIRED",
  "PROVIDER_VERIFICATION_REQUIRED", "DEVICE_VERIFICATION_REQUIRED",
] as const);
const availability = z.enum(["AVAILABLE", "REDACTED", "DELETED", "UNAVAILABLE", "UNKNOWN"]);
const sourceSchema = z.object({
  id, version, contentIdentity: id, sourceClass: z.enum([
    "MAINTENANCE", "HISTORY", "INSPECTION", "EVIDENCE", "REFERENCE", "CATALOG", "EXTERNAL",
  ]),
  scope: scopeSchema, effectiveAt: time, recordedAt: time,
  disposition: z.enum(fieldDispositions), availability,
  calculationRequired: z.boolean(), causalGroup: id,
  correction: z.enum(["NONE", "CORRECTED", "TOMBSTONED"]),
  verification: z.object({ decision: id, version, verifierReference: id.nullable(),
    authority: z.literal("NOT_ESTABLISHED") }).strict(),
}).strict();
const contributionSchema = z.object({
  id, sourceId: id, evidenceReferences: z.array(id).max(64),
  target: id, domain: id, scope: scopeSchema,
  component: id, generation: z.number().int().nonnegative().safe(), slot: id,
  configuration: id, effectiveAt: time, recordedAt: time,
  transform: version, verificationDecision: id,
  privacyScope: z.enum(["PROTECTED", "POLICY_REQUIRED"]),
  inclusion: z.enum(["INCLUDED", "EXCLUDED", "UNDECIDED"]), reason: id,
  dependsOn: z.array(id).max(64),
  independence: z.enum(["DEPENDENT", "UNKNOWN"]),
}).strict();
const manifestSchema = z.object({
  contract: z.literal("d09-closure-contract/1"), environment: z.literal("SYNTHETIC_INTERNAL_ONLY"),
  scope: scopeSchema, ownershipStartedAt: time, asOf: time,
  calculation: pin, candidate: pin, parameters: pin,
  normalization: version, transform: version, deduplication: version, eligibility: version,
  target: id, domain: id, contributionSchema: version,
  configuration: pin, profile: pin, catalog: pin, ruleSelection: pin,
  component: z.object({ id, generation: z.number().int().nonnegative().safe(), slot: id,
    transition: id, overrideRepresentation: pin }).strict(),
  odometer: z.object({ authorityDecision: id, authorityVersion: version,
    value: z.string().regex(/^(0|[1-9]\d{0,8})(\.\d{1,3})?$/),
    anchor: id, effectiveAt: time, recordedAt: time }).strict(),
  decisions: z.object({ eligibility: id, conflict: id, selection: id }).strict(),
  fields: z.array(z.object({ field: id, disposition: z.enum(fieldDispositions),
    representation: pin.nullable() }).strict()).min(1).max(128),
  sources: z.array(sourceSchema).min(1).max(256),
  contributions: z.array(contributionSchema).max(256),
  canonicalSet: z.array(id).max(256),
}).strict();
export type ClosureManifest = z.input<typeof manifestSchema>;
export type ClosureScope = z.input<typeof scopeSchema>;
export type ReplayState = "STORED_RESULT" | "REPLAYABLE" | "REPLAYABLE_WITH_REDACTION" | "UNAVAILABLE_TO_REPLAY";

function parse<T extends z.ZodTypeAny>(schema: T, raw: unknown): z.output<T> {
  assertResearchData(raw);
  return schema.parse(raw);
}
function fail(code: string): never { throw new Error(`D09_${code}`); }
function stable(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${stable((value as Record<string, unknown>)[k])}`).join(",")}}`;
}
function same(a: unknown, b: unknown) { return stable(a) === stable(b); }
function freeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.values(value).forEach(freeze); Object.freeze(value);
  }
  return value;
}
function unique<T extends { id: string }>(rows: T[]): T[] {
  const map = new Map<string, T>();
  for (const row of rows) {
    const prior = map.get(row.id);
    if (prior && !same(prior, row)) fail("CONTRADICTORY_DUPLICATE");
    map.set(row.id, row);
  }
  return [...map.values()].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
const set = (values: string[]) => [...new Set(values)].sort();

/** Canonical identity includes all modeled inputs. Not a proof of authenticity,
 * source existence, lawful retention, authorization or computational sufficiency. */
export function canonicalManifest(raw: unknown) {
  const m = parse(manifestSchema, raw);
  m.sources = unique(m.sources);
  m.contributions = unique(m.contributions.map(c => ({
    ...c, evidenceReferences: set(c.evidenceReferences), dependsOn: set(c.dependsOn),
  })));
  m.fields = unique(m.fields.map(f => ({ ...f, id: f.field }))).map(({ id: _id, ...f }) => f);
  m.canonicalSet = set(m.canonicalSet);
  const bySource = new Map(m.sources.map(s => [s.id, s]));
  const byContribution = new Map(m.contributions.map(c => [c.id, c]));
  const before = (effective: string, recorded: string) => {
    if (effective > recorded || recorded > m.asOf) fail("AS_OF");
  };
  if (m.ownershipStartedAt > m.asOf) fail("EPOCH_TIME");
  before(m.odometer.effectiveAt, m.odometer.recordedAt);
  for (const f of m.fields) {
    if (["NOT_RETAINED", "UNAVAILABLE", "POLICY_REQUIRED"].includes(f.disposition) && f.representation !== null)
      fail("UNAPPROVED_REPRESENTATION");
  }
  for (const s of m.sources) {
    if (!same(s.scope, m.scope)) fail("SOURCE_SCOPE");
    before(s.effectiveAt, s.recordedAt);
    if (s.correction === "TOMBSTONED" && s.availability === "AVAILABLE") fail("TOMBSTONE");
  }
  for (const c of m.contributions) {
    const s = bySource.get(c.sourceId);
    if (!s || !same(c.scope, m.scope) || c.target !== m.target || c.domain !== m.domain ||
      c.configuration !== m.configuration.id || c.component !== m.component.id ||
      c.generation !== m.component.generation || c.slot !== m.component.slot ||
      c.transform !== m.transform || c.verificationDecision !== s.verification.decision) fail("CONTRIBUTION_SCOPE");
    before(c.effectiveAt, c.recordedAt);
    if (c.evidenceReferences.some(r => !bySource.has(r))) fail("MISSING_REFERENCE");
    if (c.dependsOn.some(d => !byContribution.has(d))) fail("MISSING_DEPENDENCY");
    if (c.independence === "DEPENDENT" && !c.dependsOn.length) fail("DEPENDENCY_REQUIRED");
  }
  const visited = new Set<string>(), active = new Set<string>();
  const visit = (key: string) => {
    if (active.has(key)) fail("DEPENDENCY_CYCLE");
    if (visited.has(key)) return;
    active.add(key);
    for (const dep of byContribution.get(key)!.dependsOn) visit(dep);
    active.delete(key); visited.add(key);
  };
  for (const c of m.contributions) visit(c.id);
  const canonical = stable(m);
  return freeze({ manifest: m, canonical,
    digest: createHash("sha256").update("d09-closure-contract/1\0").update(canonical).digest("hex"),
    authority: "NONE" as const });
}
export function equivalentManifests(a: unknown, b: unknown) {
  return canonicalManifest(a).canonical === canonicalManifest(b).canonical;
}
/** Deliberately no production approval parameter. */
export function productionReplayBoundary() {
  return freeze({ authorized: false, productionReplay: false, status: "POLICY_REQUIRED",
    requirements: [...reviewRequirements], scientificAuthority: "NOT_ESTABLISHED" });
}

export const copyDomains = Object.freeze([
  "DATABASE", "ATTACHMENT", "CLEANUP_JOB", "QUEUE", "SERVER_CACHE", "DEVICE_STORAGE",
  "PASSPORT_EXPORT", "QR_PNG", "GPX", "AI_MEDIA", "PROVIDER", "CDN", "OBJECT_STORAGE",
  "BACKUP", "REPLICA", "RESTORE", "OS_SHARE_TARGET", "RELEASED_CLIENT",
] as const);
const copyState = z.enum(["UNKNOWN", "PRESENT", "PENDING", "FAILED", "TERMINAL",
  "BLOCKED", "LOCALLY_REMOVED", "WORKER_REPORTED_COMPLETE"]);
const deletionSchema = z.object(Object.fromEntries(copyDomains.map(k => [k, copyState])) as
  Record<typeof copyDomains[number], typeof copyState>).strict();
export type DeletionState = z.input<typeof deletionSchema>;
export function deletionSummary(raw: unknown) {
  const states = parse(deletionSchema, raw);
  return freeze({ simulationOnly: true, states, globalErasure: "NOT_ESTABLISHED",
    providerErasure: "PROVIDER_VERIFICATION_REQUIRED", deviceErasure: "DEVICE_VERIFICATION_REQUIRED" });
}
/** Simulated per-subsystem progress, never a global erasure certificate.
 * A later restore is a separate policy gate, not an inverse deletion event. */
export function advanceDeletion(raw: unknown, rawDomain: unknown, rawNext: unknown) {
  const states = parse(deletionSchema, raw);
  const domain = parse(z.enum(copyDomains), rawDomain), next = parse(copyState, rawNext);
  const transitions: Record<z.output<typeof copyState>, readonly z.output<typeof copyState>[]> = {
    UNKNOWN: ["PRESENT", "PENDING", "BLOCKED"],
    PRESENT: ["PENDING", "BLOCKED"],
    PENDING: ["FAILED", "TERMINAL", "BLOCKED", "LOCALLY_REMOVED", "WORKER_REPORTED_COMPLETE"],
    FAILED: ["PENDING", "TERMINAL", "BLOCKED"],
    TERMINAL: [], BLOCKED: [], LOCALLY_REMOVED: [], WORKER_REPORTED_COMPLETE: [],
  };
  if (!transitions[states[domain]].includes(next)) fail("DELETION_TRANSITION");
  if (next === "LOCALLY_REMOVED" && !["DATABASE", "SERVER_CACHE", "QUEUE"].includes(domain))
    fail("EXTERNAL_VERIFICATION_REQUIRED");
  states[domain] = next;
  return deletionSummary(states);
}

const requestSchema = z.object({
  scope: scopeSchema, requester: id, purpose: z.enum(["REPLAY", "DISPLAY"]),
  protectedScope: z.array(id).max(256), disclosure: z.literal("INTERNAL_PROTECTED"),
}).strict();
const observationSchema = z.object({
  actualManifest: manifestSchema, storedResultExists: z.boolean(), resultPurged: z.boolean(),
  sourceStatus: z.array(z.object({ id, version, contentIdentity: id, availability }).strict()).max(256),
  algorithmAvailable: z.boolean(), redacted: z.boolean(), calculationRepresentationSufficient: z.boolean(),
  outputMatches: z.boolean(), origin: z.enum(["PINNED", "CACHE", "PUBLIC", "BACKUP", "CURRENT", "STORED_OUTPUT"]),
}).strict();
export type ReplayObservation = z.input<typeof observationSchema>;
export type ReplayRequest = z.input<typeof requestSchema>;
const grantSchema = requestSchema.extend({
  approvedForSimulation: z.literal(true), expiresAt: time,
  allowStoredDisplay: z.boolean(), approveRedactedRepresentation: z.boolean(),
}).strict();
const jobSchema = z.object({
  id, scope: scopeSchema, objectReference: id, purpose: z.literal("ERASURE_SIMULATION"),
  operation: z.literal("DELETE"), lease: id, leaseExpiresAt: time,
  entityDeleted: z.boolean(), liveReference: z.boolean(), providerKnown: z.boolean(),
}).strict();
export type WorkerJob = z.input<typeof jobSchema>;
const legacyReaders = Object.freeze(["V9", "HISTORY", "PASSPORT", "AI", "SALE", "MOBILE_CACHE", "OLD_CLIENT"] as const);
export function mixedVersionProjection(reader: unknown, versionValue: unknown) {
  // No private envelope is accepted by this projection, including for V9.
  if (typeof reader !== "string" || !legacyReaders.includes(reader as typeof legacyReaders[number]))
    fail("UNKNOWN_READER");
  if (typeof versionValue !== "string") fail("VERSION");
  return freeze({ simulationOnly: true, reader, calculationVersion: versionValue === "9.0.0" ? "9.0.0" : "UNSUPPORTED",
    meaning: versionValue === "9.0.0" ? "STORED_SERVICE_PROXY_NOT_PHYSICAL_CONDITION" : "UNAVAILABLE",
    manifestDisclosure: false, replayAuthorized: false });
}

/** Only executable in a test process. Trusted fixture setup owns issuance.
 * All handles are local identities, not signed payloads or production sessions.
 * Hostile code controlling this factory controls the simulation, NOT the app. */
export function createClosureSimulation() {
  if (process.env.NODE_ENV !== "test") fail("TEST_ONLY");
  const grants = new WeakMap<object, z.output<typeof grantSchema>>();
  const manifests = new WeakMap<object, ReturnType<typeof canonicalManifest>>();
  const jobs = new WeakMap<object, z.output<typeof jobSchema>>();
  const invalidations = new WeakMap<object, "INPUT_REMOVED" | "TRANSFERRED" | "PURGED">();
  const outcomes = new WeakMap<object, { grant: object; request: string | null }>();
  const leases = new Map<string, object>(), completed = new Set<string>();
  let registrations = 0;
  function budget() { if (++registrations > 4096) fail("SIMULATION_BUDGET"); }
  const issue = (raw: unknown) => {
    const grant = parse(grantSchema, raw); budget();
    const handle = Object.freeze({ kind: "SYNTHETIC_GRANT" });
    grants.set(handle, freeze(grant)); return handle;
  };
  const register = (raw: unknown) => {
    const manifest = canonicalManifest(raw); budget();
    const handle = Object.freeze({ kind: "SYNTHETIC_MANIFEST" });
    manifests.set(handle, manifest); return handle;
  };
  function invalidate(handle: object, rawReason: unknown) {
    if (!manifests.has(handle)) fail("MANIFEST_HANDLE");
    const reason = parse(z.enum(["INPUT_REMOVED", "TRANSFERRED", "PURGED"]), rawReason);
    // Monotone: later input loss cannot downgrade a purge/transfer denial.
    const previous = invalidations.get(handle);
    if (!previous || reason === "PURGED" || previous === "INPUT_REMOVED")
      invalidations.set(handle, reason);
  }
  function replay(manifestHandle: object, grantHandle: object, rawRequest: unknown, rawObservation: unknown, rawNow: unknown) {
    // Identity lookup before reading any caller properties.
    const record = manifests.get(manifestHandle), grant = grants.get(grantHandle);
    let admittedRequest: string | null = null;
    const unavailable = (reason: string, state: ReplayState = "UNAVAILABLE_TO_REPLAY") => {
      const outcome = freeze({ simulationOnly: true, productionAuthorized: false, state, reason });
      outcomes.set(outcome, { grant: grantHandle, request: admittedRequest });
      return outcome;
    };
    if (!record || !grant) return unavailable("AUTHORIZATION_REQUIRED");
    const req = parse(requestSchema, rawRequest), now = parse(time, rawNow);
    admittedRequest = stable(req);
    if (now < record.manifest.asOf || now >= grant.expiresAt || req.requester !== grant.requester || !same(req.scope, grant.scope) ||
      !same(req.scope, record.manifest.scope) || req.purpose !== grant.purpose ||
      req.disclosure !== grant.disclosure || !same(set(req.protectedScope), set(grant.protectedScope)))
      return unavailable("SCOPE_DENIED");
    if (!record.manifest.sources.every(s => req.protectedScope.includes(s.id)))
      return unavailable("PROTECTED_SCOPE_DENIED");
    const o = parse(observationSchema, rawObservation);
    const invalidation = invalidations.get(manifestHandle);
    if (o.resultPurged || invalidation === "PURGED") return unavailable("PURGED");
    if (invalidation === "TRANSFERRED") return unavailable("SCOPE_DENIED");
    const unavailableInput = () => unavailable("INPUT_UNAVAILABLE",
      o.storedResultExists && grant.allowStoredDisplay ? "STORED_RESULT" : "UNAVAILABLE_TO_REPLAY");
    if (req.purpose === "DISPLAY") return o.storedResultExists && grant.allowStoredDisplay
      ? unavailable("HISTORICAL_NOT_RECOMPUTED", "STORED_RESULT") : unavailable("DISPLAY_DENIED");
    if (invalidation === "INPUT_REMOVED") return unavailableInput();
    if (!equivalentManifests(record.manifest, o.actualManifest) || o.origin !== "PINNED" ||
      !o.algorithmAvailable || !o.calculationRepresentationSufficient || !o.outputMatches ||
      !o.storedResultExists) return unavailableInput();
    const statuses = unique(o.sourceStatus);
    if (statuses.length !== record.manifest.sources.length) return unavailableInput();
    for (const s of record.manifest.sources) {
      const live = statuses.find(l => l.id === s.id);
      if (!live || live.version !== s.version || live.contentIdentity !== s.contentIdentity) return unavailableInput();
      if (s.calculationRequired && (s.availability !== "AVAILABLE" || live.availability !== "AVAILABLE" ||
        ["NOT_RETAINED", "UNAVAILABLE", "POLICY_REQUIRED"].includes(s.disposition))) return unavailableInput();
    }
    if (record.manifest.fields.some(f => f.disposition === "POLICY_REQUIRED" ||
      f.disposition === "UNAVAILABLE" || f.disposition === "NOT_RETAINED")) return unavailableInput();
    const hasRedaction = o.redacted || statuses.some(s => s.availability === "REDACTED") ||
      record.manifest.sources.some(s => s.availability === "REDACTED");
    if (hasRedaction && !grant.approveRedactedRepresentation) return unavailableInput();
    return unavailable("SYNTHETIC_MATCH_ONLY", hasRedaction ? "REPLAYABLE_WITH_REDACTION" : "REPLAYABLE");
  }
  function registerJob(raw: unknown) {
    const job = parse(jobSchema, raw); budget();
    if (completed.has(job.id)) fail("JOB_COMPLETED");
    const handle = Object.freeze({ kind: "SYNTHETIC_JOB" });
    jobs.set(handle, freeze(job)); leases.set(job.id, handle); return handle;
  }
  function runJob(handle: object, rawScope: unknown, rawNow: unknown) {
    const job = jobs.get(handle);
    if (!job) return "DENIED";
    const scope = parse(scopeSchema, rawScope), now = parse(time, rawNow);
    if (!same(scope, job.scope) || leases.get(job.id) !== handle || completed.has(job.id) ||
      now >= job.leaseExpiresAt || !job.entityDeleted || job.liveReference || !job.providerKnown) return "DENIED";
    completed.add(job.id);
    return "SIMULATED_LOCAL_OPERATION_ONLY";
  }
  function audit(grantHandle: object, rawRequest: unknown, rawNow: unknown, outcome: object) {
    const req = parse(requestSchema, rawRequest), now = parse(time, rawNow);
    const grant = grants.get(grantHandle), provenance = outcomes.get(outcome);
    if (!grant || req.requester !== grant.requester || !same(req.scope, grant.scope) ||
      now >= grant.expiresAt || provenance?.grant !== grantHandle ||
      provenance.request !== stable(req)) fail("AUDIT_SCOPE");
    const issued = outcome as ReturnType<typeof replay>;
    return freeze({ simulationOnly: true, actorReference: req.requester, scope: req.scope,
      operation: req.purpose, result: issued.state, at: now,
      authorization: ["AUTHORIZATION_REQUIRED", "SCOPE_DENIED", "PROTECTED_SCOPE_DENIED"].includes(issued.reason)
        ? "DENIED" : "SYNTHETIC_ONLY",
      retention: "POLICY_REQUIRED", reason: issued.reason });
  }
  return Object.freeze({ issue, register, invalidate, replay, registerJob, runJob, audit });
}
