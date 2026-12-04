import { createHash } from "node:crypto";
import { types } from "node:util";
import schemaDocument from "./runner-plan.schema.json" with { type: "json" };

/**
 * Pure offline inspection of caller-supplied, explicitly inventoried bytes.
 * No fs/process/env/pg imports, harness imports, client construction, workers,
 * network access, writes, execution authority or live ownership verification.
 */
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type ObjectValue = { [key: string]: Json };
type Artifact = { id: string; kind: string; path: string; sha256: string };
type Approval = {
  id: string; scope: string; receiptArtifactId: string;
  receiptSha256: string; subjectSha256: string; state: string;
};
type StageReference = {
  approvalRef: string; verificationState: "unresolved"; authorized: false;
};
type Plan = {
  campaignId: string; target: ObjectValue;
  cases: { id: string; foundationStatus: string; planningReview: string; approvalId: string }[];
  artifacts: Artifact[];
  bindings: {
    sourceArtifactIds: string[]; migrationArtifactIds: string[]; runtimeArtifactIds: string[];
    schemaArtifactIds: string[]; workerArtifactIds: string[]; lockfileArtifactId: string;
  };
  runtime: { nodeArtifactId: string; pnpmArtifactId: string; pgArtifactId: string };
  approvals: Approval[]; planApprovalId: string; evidenceApprovalId: string;
  stageApprovalReferences: {
    testCaseExecution: (StageReference & { caseId: string })[];
    evidenceInspection: StageReference;
    evidenceAcceptance: StageReference;
    resourceCleanup: StageReference;
  };
  bounds: { maxCaseWallMs: number; maxCampaignWallMs: number; maxFixtures: number };
  evidence: { destination: { prefix: string } };
};
type Foundation = {
  target: { endpoint: string; port: number; region: string; engineVersion: string };
  permissions: Record<string, boolean>;
  sources: Record<string, { path: string; sha256: string }>;
  cases: {
    caseIds: string[]; status: string; review: string; execution: string;
    source: string; sourceLines: number[];
    assertionRefs: { source: string; lines: number[] }[];
  }[];
};
export type SuppliedArtifact = Readonly<{
  id: string; kind: string; path: string; bytes: Uint8Array;
}>;
/**
 * These are independently supplied documentary planning records, NOT an
 * authenticated execution capability. Authentication/signature verification is
 * outside this phase. Never derive this inventory from the proposed plan itself.
 */
export type TrustedPlanningRecord = Readonly<{
  id: string; scope: string; campaignId: string; targetEndpoint: string; targetPort: number;
  subjectSha256: string; receiptSha256: string; caseIds: readonly string[];
  state: "approved-for-planning";
}>;
export type OfflineInputs = Readonly<{
  planBytes: Uint8Array;
  foundationManifestBytes: Uint8Array;
  artifacts: readonly SuppliedArtifact[];
  trustedPlanningRecords: readonly TrustedPlanningRecord[];
}>;
// A frozen opaque handle, not a caller-owned/mutable typed-array reference.
// The corresponding copy is private, never exposed and never modified.
declare const snapshotBrand: unique symbol;
type ByteSnapshot = Readonly<{ [snapshotBrand]: true }>;
type SnapshotArtifact = Omit<SuppliedArtifact, "bytes"> & { readonly bytes: ByteSnapshot };
type SnapshotInputs = Omit<OfflineInputs, "planBytes" | "foundationManifestBytes" | "artifacts"> & {
  readonly planBytes: ByteSnapshot;
  readonly foundationManifestBytes: ByteSnapshot;
  readonly artifacts: readonly SnapshotArtifact[];
};
export type OfflineResult = Readonly<{
  outcome: "OFFLINE_PREFLIGHT_CONSISTENT";
  authority: "DOCUMENTARY_ONLY";
  executionAuthorized: false;
  connectionVerified: false;
  qualificationVerified: false;
  resourceFitVerified: false;
  evidenceInspectionAuthorized: false;
  evidenceAcceptanceAuthorized: false;
  cleanupAuthorized: false;
  subjectSha256: string;
  selectedCases: readonly Readonly<{ id: string; foundationStatus: string; execution: "not-run" }>[];
}>;

const base = "artifacts/api-server/.qualification/rds-v9/";
const foundations: readonly Artifact[] = [
  { id: "foundation-manifest", kind: "foundation", path: base + "manifest.json", sha256: "85ed0d1a1bde0fa9ed778e01df2a54894154affb9d83c1f5e0ff2753d4b3f5e3" },
  { id: "foundation-transport", kind: "foundation", path: base + "transport.ts", sha256: "57f465225963a161cd07db9675ab21653c07c9c8dd6edaa51a083346943bf9bf" },
  { id: "foundation-fixture", kind: "foundation", path: base + "fixture.ts", sha256: "854a67cb52151eec2dc3073da081784d36e313f96ca923a1c0b80b774ca37040" },
];
// Copy schema metadata, never import executable foundation or test modules.
const schema = JSON.parse(JSON.stringify(schemaDocument)) as ObjectValue;
const refusalCodes = new WeakMap<object, string>();
function reject(code: string): never {
  // Only fixed implementation codes; never echo input, bytes or parser errors.
  const error = new Error("RDS_OFFLINE_" + code);
  Object.defineProperty(error, "executionAuthorized", { value: false, enumerable: true });
  refusalCodes.set(error, code);
  throw error;
}
function sanitized<T>(inspect: () => T): T {
  try {
    return inspect();
  } catch (error) {
    // Do not inspect message/cause/stack, even on an apparent RDS_OFFLINE error.
    // Reissue our private immutable code, never a caller-mutated error message.
    const code = error !== null && typeof error === "object" ? refusalCodes.get(error) : undefined;
    reject(code ?? "INVALID_INPUT");
  }
}
const snapshotStorage = new WeakMap<ByteSnapshot, Buffer>();
const typedArrayPrototype = Object.getPrototypeOf(Uint8Array.prototype);
const nativeBufferGetter = Object.getOwnPropertyDescriptor(typedArrayPrototype, "buffer")!.get!;
const nativeLengthGetter = Object.getOwnPropertyDescriptor(typedArrayPrototype, "byteLength")!.get!;
const nativeSet = Uint8Array.prototype.set;
function snapshotBytes(value: unknown, cache: WeakMap<object, ByteSnapshot>): ByteSnapshot {
  // Node's native Proxy/type checks do not dispatch traps. Only this realm's
  // plain Uint8Array and Buffer views are supported; subclasses are refused.
  if (types.isProxy(value) || !types.isUint8Array(value) ||
      ![Uint8Array.prototype, Buffer.prototype].includes(Object.getPrototypeOf(value))) reject("INVALID_BYTES");
  const existing = cache.get(value);
  if (existing) return existing;
  const backing = Reflect.apply(nativeBufferGetter, value, []);
  if (!types.isArrayBuffer(backing)) reject("INVALID_BYTES"); // No shared backing.
  const length: number = Reflect.apply(nativeLengthGetter, value, []);
  const keys = Reflect.ownKeys(value);
  // Native integer-indexed views cannot have index accessors. Every extra
  // string/symbol property (including valueOf, length or constructor) is refused
  // without reading it. No iterator, species or coercion hook is called.
  if (keys.length !== length || keys.some((key, index) => key !== String(index))) reject("INVALID_BYTES");
  const copy = Buffer.alloc(length);
  // The intrinsic typed-array-to-typed-array path reads internal slots, not
  // source.length, source.valueOf, source.constructor or source[Symbol.iterator].
  Reflect.apply(nativeSet, copy, [value]);
  const snapshot = Object.freeze({}) as ByteSnapshot;
  snapshotStorage.set(snapshot, copy);
  cache.set(value, snapshot);
  return snapshot;
}
function ownedBytes(snapshot: ByteSnapshot): Buffer {
  const copy = snapshotStorage.get(snapshot);
  if (!copy) reject("INVALID_BYTES");
  return copy;
}
/** Copy only own data descriptors; never invoke supplied accessors or Proxy traps. */
function fields(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || types.isProxy(value) ||
      ![null, Object.prototype].includes(Object.getPrototypeOf(value))) reject("INVALID_INPUT");
  const ownKeys = Reflect.ownKeys(value);
  if (ownKeys.length !== keys.length || ownKeys.some(key =>
    typeof key !== "string" || !keys.includes(key))) reject("INVALID_INPUT");
  const result: Record<string, unknown> = Object.create(null);
  for (const key of keys) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !("value" in descriptor)) reject("INVALID_INPUT");
    result[key] = descriptor.value;
  }
  return result;
}
function dataArray(value: unknown, max: number): unknown[] {
  if (types.isProxy(value) || !Array.isArray(value) ||
      Object.getPrototypeOf(value) !== Array.prototype) reject("INVALID_INPUT");
  const length = Object.getOwnPropertyDescriptor(value, "length")?.value;
  if (!Number.isSafeInteger(length) || length < 0 || length > max ||
      Reflect.ownKeys(value).length !== length + 1) reject("INVALID_INPUT");
  const result: unknown[] = [];
  for (let i = 0; i < length; i++) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(i));
    if (!descriptor || !("value" in descriptor)) reject("INVALID_INPUT");
    result.push(descriptor.value);
  }
  return result;
}
function inputSnapshot(value: unknown): SnapshotInputs {
  const input = fields(value, ["planBytes", "foundationManifestBytes", "artifacts", "trustedPlanningRecords"]);
  const cache = new WeakMap<object, ByteSnapshot>();
  const planBytes = snapshotBytes(input.planBytes, cache);
  const foundationManifestBytes = snapshotBytes(input.foundationManifestBytes, cache);
  const artifacts = dataArray(input.artifacts, 256).map(value => {
    const artifact = fields(value, ["id", "kind", "path", "bytes"]);
    if (["id", "kind", "path"].some(key => typeof artifact[key] !== "string")) reject("INVALID_INPUT");
    artifact.bytes = snapshotBytes(artifact.bytes, cache);
    return Object.freeze(artifact) as unknown as SnapshotArtifact;
  });
  const records = dataArray(input.trustedPlanningRecords, 78).map(value => {
    const record = fields(value, [
      "id", "scope", "campaignId", "targetEndpoint", "targetPort",
      "subjectSha256", "receiptSha256", "caseIds", "state",
    ]);
    if (["id", "scope", "campaignId", "targetEndpoint", "subjectSha256", "receiptSha256", "state"]
      .some(key => typeof record[key] !== "string") || !Number.isSafeInteger(record.targetPort)) reject("INVALID_INPUT");
    const caseIds = dataArray(record.caseIds, 75);
    if (caseIds.some(id => typeof id !== "string")) reject("INVALID_INPUT");
    record.caseIds = Object.freeze(caseIds);
    return Object.freeze(record) as unknown as TrustedPlanningRecord;
  });
  return Object.freeze({
    planBytes,
    foundationManifestBytes,
    artifacts: Object.freeze(artifacts), trustedPlanningRecords: Object.freeze(records),
  });
}
function sha256(value: ByteSnapshot): string {
  return createHash("sha256").update(ownedBytes(value)).digest("hex");
}
function object(value: Json): value is ObjectValue {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function canonical(value: Json): string {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (object(value)) return "{" + Object.keys(value).sort().map(key =>
    JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  return JSON.stringify(value);
}
function parse(value: ByteSnapshot, requireCanonical: boolean): Json {
  const copy = ownedBytes(value);
  if (copy.byteLength < 1 || copy.byteLength > 2_097_152) reject("JSON_SIZE");
  try {
    const text = copy.toString("utf8");
    const parsed = JSON.parse(text) as Json;
    // Reject duplicate keys, ambiguous encodings and lossy UTF-8 by requiring
    // exact canonical bytes for new plans. The foundation is instead hash-pinned.
    if (requireCanonical && !Buffer.from(canonical(parsed), "utf8").equals(copy)) {
      reject("NONCANONICAL_PLAN");
    }
    return parsed;
  } catch {
    reject("INVALID_JSON_OR_CANONICAL_ENCODING");
  }
}

/** Implements only the JSON Schema keywords used by the bundled local schema. */
function validate(value: Json, rule: ObjectValue): void {
  if (typeof rule.$ref === "string") {
    if (!/^#\/\$defs\/[A-Za-z0-9]+$/.test(rule.$ref)) reject("SCHEMA_REFERENCE");
    const defs = schema.$defs;
    const referenced = object(defs) ? defs[rule.$ref.slice(8)] : undefined;
    if (!referenced || !object(referenced)) reject("SCHEMA_REFERENCE");
    validate(value, referenced);
    return;
  }
  if ("const" in rule && canonical(value) !== canonical(rule.const)) reject("SCHEMA_CONST");
  if (Array.isArray(rule.enum) && !rule.enum.some(candidate => canonical(candidate) === canonical(value))) reject("SCHEMA_ENUM");
  if (rule.type === "object") {
    if (!object(value)) reject("SCHEMA_OBJECT");
    const properties = object(rule.properties) ? rule.properties : {};
    if (Array.isArray(rule.required) && rule.required.some(key =>
      typeof key !== "string" || !Object.prototype.hasOwnProperty.call(value, key))) reject("SCHEMA_REQUIRED");
    for (const key of Object.keys(value)) {
      if (!Object.prototype.hasOwnProperty.call(properties, key)) {
        if (rule.additionalProperties === false) reject("SCHEMA_EXTRA_FIELD");
      } else {
        const child = properties[key];
        if (!object(child)) reject("SCHEMA_RULE");
        validate(value[key], child);
      }
    }
  } else if (rule.type === "array") {
    if (!Array.isArray(value)) reject("SCHEMA_ARRAY");
    if ((typeof rule.minItems === "number" && value.length < rule.minItems) ||
        (typeof rule.maxItems === "number" && value.length > rule.maxItems)) reject("SCHEMA_ARRAY_BOUNDS");
    if (rule.uniqueItems === true && new Set(value.map(canonical)).size !== value.length) reject("SCHEMA_DUPLICATE");
    if (object(rule.items)) for (const item of value) validate(item, rule.items);
  } else if (rule.type === "string") {
    if (typeof value !== "string") reject("SCHEMA_STRING");
    if ((typeof rule.minLength === "number" && value.length < rule.minLength) ||
        (typeof rule.maxLength === "number" && value.length > rule.maxLength) ||
        (typeof rule.pattern === "string" && !new RegExp(rule.pattern).test(value))) reject("SCHEMA_STRING_BOUNDS");
  } else if (rule.type === "integer") {
    if (typeof value !== "number" || !Number.isSafeInteger(value) ||
        (typeof rule.minimum === "number" && value < rule.minimum) ||
        (typeof rule.maximum === "number" && value > rule.maximum)) reject("SCHEMA_INTEGER_BOUNDS");
  } else if (rule.type !== undefined) {
    reject("UNSUPPORTED_SCHEMA_TYPE");
  }
}
function validatedPlan(planBytes: ByteSnapshot): { json: ObjectValue; plan: Plan } {
  const json = parse(planBytes, true);
  // No independently trusted provenance mechanism exists in this phase.
  // An explicit P01 request remains unresolved regardless of supplied receipts.
  if (object(json) && Array.isArray(json.cases) && json.cases.some(selection =>
    object(selection) && Object.prototype.hasOwnProperty.call(selection, "id") &&
    selection.id === "P01")) reject("P01_PLANNING_APPROVAL_UNRESOLVED");
  validate(json, schema);
  if (!object(json)) reject("PLAN_OBJECT");
  return { json, plan: json as unknown as Plan };
}
/**
 * Receipt subjects exclude approval references/IDs to avoid circular hashing.
 * Case identity and review state remain bound; case.approvalId alone is excluded.
 * Domain separation distinguishes this digest from an ordinary artifact hash.
 */
export function offlinePlanSubjectSha256(planBytes: Uint8Array): string {
  return sanitized(() => planSubjectSha256(snapshotBytes(planBytes, new WeakMap())));
}
function planSubjectSha256(planBytes: ByteSnapshot): string {
  const { json } = validatedPlan(planBytes);
  const subject = JSON.parse(JSON.stringify(json)) as ObjectValue;
  delete subject.approvals; delete subject.planApprovalId; delete subject.evidenceApprovalId;
  if (Array.isArray(subject.cases)) for (const selection of subject.cases) {
    if (object(selection)) delete selection.approvalId;
  }
  if (Array.isArray(subject.artifacts)) subject.artifacts = subject.artifacts.filter(artifact =>
    !object(artifact) || artifact.kind !== "approval-receipt");
  return createHash("sha256").update("RAHAL-RDS-OFFLINE-SUBJECT-1\n" + canonical(subject), "utf8").digest("hex");
}
function safePath(path: string): void {
  if (path.split("/").some(part => !part || part === "." || part === "..") ||
      /(?:^|\/)(?:\.env[^/]*|[^/]*(?:secret|credential|password|private.?key)[^/]*)(?:\/|$)/i.test(path)) reject("ARTIFACT_PATH");
}
function unique<T>(values: readonly T[], key: (value: T) => string, code: string): Map<string, T> {
  const result = new Map<string, T>();
  for (const value of values) {
    const id = key(value);
    if (result.has(id)) reject(code);
    result.set(id, value);
  }
  return result;
}

export function preflightOffline(inputs: OfflineInputs): OfflineResult {
  return sanitized(() => inspectOffline(inputSnapshot(inputs)));
}
function inspectOffline(inputs: SnapshotInputs): OfflineResult {
  const { plan } = validatedPlan(inputs.planBytes);
  if (sha256(inputs.foundationManifestBytes) !== foundations[0].sha256) reject("FOUNDATION_DIGEST");
  const foundation = parse(inputs.foundationManifestBytes, false) as unknown as Foundation;
  if (Object.values(foundation.permissions).some(permission => permission !== false)) reject("FOUNDATION_PERMISSION");
  for (const key of ["endpoint", "port", "region", "engineVersion"] as const) {
    if (plan.target[key] !== foundation.target[key]) reject("TARGET_BINDING");
  }
  if (!Array.isArray(inputs.artifacts) || inputs.artifacts.length > 256 ||
      !Array.isArray(inputs.trustedPlanningRecords) || inputs.trustedPlanningRecords.length > 78) reject("INVENTORY");
  const supplied = unique(inputs.artifacts, artifact => artifact.id, "DUPLICATE_SUPPLIED_ARTIFACT");
  const descriptors = unique(plan.artifacts, artifact => artifact.id, "DUPLICATE_ARTIFACT");
  unique(plan.artifacts, artifact => artifact.path, "DUPLICATE_ARTIFACT_PATH");
  if (supplied.size !== descriptors.size) reject("AMBIGUOUS_ARTIFACT_INVENTORY");
  for (const artifact of plan.artifacts) {
    safePath(artifact.path);
    const actual = supplied.get(artifact.id);
    if (!actual || actual.kind !== artifact.kind || actual.path !== artifact.path ||
        sha256(actual.bytes) !== artifact.sha256) reject("ARTIFACT_DIGEST_OR_BINDING");
  }
  for (const required of foundations) {
    const actual = descriptors.get(required.id);
    if (!actual || canonical(actual as unknown as Json) !== canonical(required as unknown as Json)) reject("FOUNDATION_ARTIFACT");
  }
  const manifestArtifact = supplied.get("foundation-manifest");
  if (!manifestArtifact || sha256(manifestArtifact.bytes) !== sha256(inputs.foundationManifestBytes)) reject("MANIFEST_BYTES_BINDING");
  const sources = plan.bindings.sourceArtifactIds.map(id => {
    const artifact = descriptors.get(id);
    if (!artifact || artifact.kind !== "source") reject("SOURCE_BINDING");
    return artifact;
  });
  for (const source of Object.values(foundation.sources)) {
    if (sources.filter(artifact => artifact.path === source.path && artifact.sha256 === source.sha256).length !== 1) reject("SOURCE_IDENTITY");
  }
  const groups: [string[], string][] = [
    [plan.bindings.migrationArtifactIds, "migration"],
    [plan.bindings.runtimeArtifactIds, "runtime"],
    [plan.bindings.schemaArtifactIds, "schema"],
    [plan.bindings.workerArtifactIds, "worker-source"],
    [[plan.bindings.lockfileArtifactId], "lockfile"],
  ];
  for (const [ids, kind] of groups) for (const id of ids) {
    if (descriptors.get(id)?.kind !== kind) reject("ARTIFACT_KIND_BINDING");
  }
  const runtimeIds = [plan.runtime.nodeArtifactId, plan.runtime.pnpmArtifactId, plan.runtime.pgArtifactId];
  if (new Set(runtimeIds).size !== 3 || runtimeIds.some(id => !plan.bindings.runtimeArtifactIds.includes(id))) reject("RUNTIME_BINDING");
  if (plan.bounds.maxCampaignWallMs < plan.cases.length * plan.bounds.maxCaseWallMs ||
      plan.bounds.maxFixtures < plan.cases.filter(selection => selection.id !== "P01").length) reject("INCONSISTENT_BOUNDS");
  if (!plan.evidence.destination.prefix.split("/").includes(plan.campaignId) ||
      plan.evidence.destination.prefix.includes("//")) reject("EVIDENCE_CAMPAIGN_BINDING");
  const catalog = new Map<string, Foundation["cases"][number]>();
  for (const entry of foundation.cases) for (const id of entry.caseIds) {
    if (catalog.has(id)) reject("AMBIGUOUS_FOUNDATION_CASE");
    catalog.set(id, entry);
  }
  unique(plan.cases, selection => selection.id, "DUPLICATE_CASE");
  const stages = plan.stageApprovalReferences;
  const executionReferences = unique(stages.testCaseExecution, reference => reference.caseId, "DUPLICATE_EXECUTION_REFERENCE");
  if (executionReferences.size !== plan.cases.length ||
      plan.cases.some(selection => !executionReferences.has(selection.id))) reject("EXECUTION_REFERENCE_BINDING");
  const stageReferences = [
    ...stages.testCaseExecution, stages.evidenceInspection,
    stages.evidenceAcceptance, stages.resourceCleanup,
  ];
  unique(stageReferences, reference => reference.approvalRef, "REUSED_STAGE_APPROVAL_REFERENCE");
  if (stageReferences.some(reference => plan.approvals.some(planning =>
    planning.id === reference.approvalRef))) reject("PLANNING_REFERENCE_IS_NOT_STAGE_AUTHORIZATION");
  const approvals = unique(plan.approvals, approval => approval.id, "DUPLICATE_APPROVAL");
  const records = unique(inputs.trustedPlanningRecords, record => record.id, "AMBIGUOUS_PLANNING_RECORD");
  const subjectSha256 = planSubjectSha256(inputs.planBytes);
  const used = new Set<string>();
  const requireApproval = (id: string, scope: string, caseId?: string): void => {
    const reference = approvals.get(id), record = records.get(id);
    const receipt = reference && descriptors.get(reference.receiptArtifactId);
    if (!reference || !record || !receipt || reference.scope !== scope || record.scope !== scope ||
        reference.state !== "approved-for-planning" || record.state !== "approved-for-planning" ||
        reference.subjectSha256 !== subjectSha256 || record.subjectSha256 !== subjectSha256 ||
        reference.receiptSha256 !== record.receiptSha256 || receipt.sha256 !== record.receiptSha256 ||
        receipt.kind !== "approval-receipt" || record.campaignId !== plan.campaignId ||
        record.targetEndpoint !== foundation.target.endpoint || record.targetPort !== foundation.target.port ||
        !Array.isArray(record.caseIds) || new Set(record.caseIds).size !== record.caseIds.length ||
        record.caseIds.some((caseId: string) => !plan.cases.some(selection => selection.id === caseId)) ||
        (caseId !== undefined && !record.caseIds.includes(caseId))) reject("MISSING_OR_MISMATCHED_PLANNING_APPROVAL");
    used.add(id);
  };
  requireApproval(plan.planApprovalId, "offline-plan-review");
  requireApproval(plan.evidenceApprovalId, "evidence-retention-review");
  const selected = plan.cases.map(selection => {
    const entry = catalog.get(selection.id);
    if (!entry) reject("UNKNOWN_CASE");
    if (entry.status === "blocked") reject("BLOCKED_CASE");
    if (selection.foundationStatus !== entry.status || entry.execution !== "not-run") reject("CASE_STATE");
    if (selection.planningReview !== "approved-for-planning") reject("UNREVIEWED_SELECTION");
    requireApproval(selection.approvalId, selection.id === "P01" ? "probe-planning-review" : "case-equivalence-review", selection.id);
    return Object.freeze({ id: selection.id, foundationStatus: entry.status, execution: "not-run" as const });
  });
  if (used.size !== approvals.size || records.size !== approvals.size) reject("UNUSED_OR_AMBIGUOUS_APPROVAL");
  return Object.freeze({
    outcome: "OFFLINE_PREFLIGHT_CONSISTENT",
    authority: "DOCUMENTARY_ONLY",
    executionAuthorized: false,
    connectionVerified: false,
    qualificationVerified: false,
    resourceFitVerified: false,
    evidenceInspectionAuthorized: false,
    evidenceAcceptanceAuthorized: false,
    cleanupAuthorized: false,
    subjectSha256,
    selectedCases: Object.freeze(selected),
  });
}
