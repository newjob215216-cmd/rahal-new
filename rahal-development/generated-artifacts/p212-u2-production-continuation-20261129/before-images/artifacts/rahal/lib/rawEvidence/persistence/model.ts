import type { RawObservation, CaptureEvent, RawScope } from '../contracts.ts';
import type { RawEvidenceLimits } from '../serialization.ts';
import type { CaptureLease, DurableReceipt } from '../sink.ts';
import { createHash } from 'node:crypto';
import { types as nodeTypes } from 'node:util';

export type Envelope = RawObservation | CaptureEvent;
export const TRANSPORT = 'RAHAL_RAW_ENVELOPE_JSON_V1' as const;
export type Action = 'WRITE' | 'READ' | 'RECOVER' | 'FINALIZE' | 'PURGE';
export type Access = Readonly<{ scope: RawScope }>;
export type Writer = Readonly<{ lease: CaptureLease; epoch: number; secret: string }>;
export type Barrier = Readonly<{ sessionId: string; scopeKey: string; epoch: number }>;
export type Classification = 'FINALIZED_COMPLETE' | 'FINALIZED_WITH_DECLARED_LOSS'
  | 'FINALIZED_INTERRUPTED_LOSS_UNKNOWN';
export type SessionState = 'OPEN' | 'CLOSING' | 'RECOVERING' | 'QUARANTINED' | Classification;
export type Manifest = Readonly<{
  classification: Classification;
  cleanCloseManifestPresent: boolean;
  captureLossCount: number | null;
  captureLossCountKnowledge: 'KNOWN' | 'UNKNOWN';
  reasonCode: 'CLEAN_CLOSE' | 'DECLARED_LOSS' | 'CLEAN_CLOSE_EVIDENCE_MISSING';
  publishedRecordCount: number;
  recoveredPreparedCount: number;
  knownFailureCounts: number;
}>;
export type CleanClose = Readonly<{ admitted: number; acknowledged: number; knownLoss: number; refused: number }>;
export type Inspection =
  | { status: 'COMMITTED'; receipt: DurableReceipt }
  | { status: 'PREPARED_NOT_PUBLISHED' }
  | { status: 'CONFLICT' }
  | { status: 'NOT_COMMITTED_AS_OF_BARRIER' }
  | { status: 'UNKNOWN' }
  | { status: 'PURGED' };
export type ParserLimits = Readonly<{
  maxBytes: number; maxDepth: number; maxTokens: number; maxContainerEntries: number; maxStringCodeUnits: number;
}>;
/** All values are required caller policy. There are deliberately no production defaults.
 * Coordinator admission is per coordinator, pending counters per Repository, recovery
 * concurrency per Recovery service. Persistent quotas/counters are repository-wide.
 * Cross-process recovery exclusivity is enforced by the durable barrier epoch.
 * Physical high waters stop preparation; they are NOT hard disk/WAL capacity guarantees.
 */
export type Policy = Readonly<{
  raw: RawEvidenceLimits; parser: ParserLimits;
  maxActiveSessions: number; maxStreamsPerSession: number; maxStreams: number;
  maxCoordinatorInFlight: number; maxPendingOperations: number; maxPendingBytes: number;
  maxPreparedRecords: number; maxPreparedBytes: number;
  maxPublishedRecords: number; maxPublishedBytes: number;
  maxSessionRecords: number; maxSessionBytes: number;
  maxAccountRecords: number; maxAccountBytes: number;
  maxRepositoryRecords: number; maxRepositoryBytes: number;
  recoveryPageSize: number; maxRecoveryConcurrency: number;
  operationBudgetMs: number; drainBudgetMs: number; recoveryBudgetMs: number;
  maxMetadataRows: number; maxWalBytes: number; maxDatabaseBytes: number;
  maxInspectionSnapshotBytes: number; maxInspectionScratchBytes: number;
  maxInspectionSnapshots: number; maxInspectionProcesses: number;
  maxInspectionOutputBytes: number; maxInspectionBufferBytes: number;
  inspectionCopyChunkBytes: number; inspectionScratchAllowanceBytes: number;
  inspectionLockWaitMs: number; inspectionBudgetMs: number; inspectionLeaseBudgetMs: number;
}>;
export type InspectionFileMeasurement =
  | Readonly<{ presence: 'present'; logicalBytes: number }>
  | Readonly<{ presence: 'absent' }>
  | Readonly<{ presence: 'unobserved' }>;
export type InspectionMeasurements = Readonly<{
  main: InspectionFileMeasurement; wal: InspectionFileMeasurement; shm: InspectionFileMeasurement;
}>;

/** Pure requirements, NOT a reservation receipt, identity proof or opening credential.
 * Measurements must come from the future trusted filesystem authority. This checks
 * their shape/arithmetic only; aggregate admission and release remain unresolved.
 */
export function inspectionResourceRequirements(policy: Policy, measured: InspectionMeasurements) {
  validatePolicy(policy);
  dataFields(measured, ['main', 'wal', 'shm'], 'INCOMPLETE_INSPECTION_MEASUREMENTS');
  const capture = (value: InspectionFileMeasurement, main: boolean): InspectionFileMeasurement => {
    insist(value !== null && typeof value === 'object', 'INVALID_INSPECTION_FILE_STATE');
    const descriptor = Object.getOwnPropertyDescriptor(value, 'presence');
    insist(descriptor && 'value' in descriptor, 'INVALID_INSPECTION_FILE_STATE');
    if (descriptor.value === 'absent') {
      dataFields(value, ['presence'], 'INVALID_INSPECTION_FILE_STATE');
      insist(!main, 'INSPECTION_MAIN_REQUIRED');
      return Object.freeze({ presence: 'absent' });
    }
    insist(descriptor.value === 'present', 'INCOMPLETE_INSPECTION_MEASUREMENTS');
    dataFields(value, ['presence', 'logicalBytes'], 'INVALID_INSPECTION_FILE_STATE');
    const bytes = (value as { logicalBytes: number }).logicalBytes;
    insist(Number.isSafeInteger(bytes) && bytes >= (main ? 1 : 0), 'INVALID_INSPECTION_FILE_SIZE');
    return Object.freeze({ presence: 'present', logicalBytes: bytes });
  };
  const source = Object.freeze({
    main: capture(measured.main, true), wal: capture(measured.wal, false), shm: capture(measured.shm, false),
  });
  const sum = Object.values(source).reduce((n, file) =>
    n + (file.presence === 'present' ? BigInt(file.logicalBytes) : 0n), 0n);
  const scratch = sum + BigInt(policy.inspectionScratchAllowanceBytes);
  insist(sum <= BigInt(Number.MAX_SAFE_INTEGER) && scratch <= BigInt(Number.MAX_SAFE_INTEGER),
    'INSPECTION_SIZE_OVERFLOW');
  insist(sum <= BigInt(policy.maxInspectionSnapshotBytes), 'INSPECTION_SNAPSHOT_LIMIT');
  // Necessary single-operation check only, not aggregate capacity admission.
  insist(scratch <= BigInt(policy.maxInspectionScratchBytes), 'INSPECTION_SCRATCH_LIMIT');
  return Object.freeze({
    source, snapshotBytes: Number(sum), requiredScratchBytes: Number(scratch),
    requiredSnapshots: 1 as const, requiredProcesses: 1 as const, capacityStatus: 'NOT_RESERVED' as const,
  });
}

export type InspectionTimingBudget =
  | 'inspectionLockWaitMs' | 'inspectionBudgetMs' | 'inspectionLeaseBudgetMs';
/**
 * The accepted durations/order do not establish clock origins, domains, phase
 * relationships or equality-at-limit rules. No observation format is accepted
 * yet: do not inspect caller data, equate origin labels, calculate a deadline,
 * restart a budget or misclassify this missing contract as budget exhaustion.
 */
export function requireInspectionTimingContract(
  policy: Policy, budget: InspectionTimingBudget, observations: unknown,
): never {
  validatePolicy(policy);
  const reasons = {
    inspectionLockWaitMs: 'INSPECTION_LOCK_WAIT_TIMING_CONTRACT_UNRESOLVED',
    inspectionBudgetMs: 'INSPECTION_BUDGET_TIMING_CONTRACT_UNRESOLVED',
    inspectionLeaseBudgetMs: 'INSPECTION_LEASE_TIMING_CONTRACT_UNRESOLVED',
  } as const;
  insist(typeof budget === 'string' && Object.hasOwn(reasons, budget), 'INVALID_INSPECTION_TIMING_BUDGET');
  // Deliberately uninterpreted, not measured or normalized into an approved
  // clock relationship. This gate cannot grant a timeout, lease or reservation.
  void observations;
  throw new Error(reasons[budget]);
}

/**
 * Local, synchronous accounting for EXPLICIT measured output/buffer bytes only.
 * Does not define an encoding, measure JS/native objects, reserve capacity or
 * identify physical allocations. The caller must retain the original output
 * reference across layers; equal content in distinct objects is not deduplicated.
 */
export function inspectionOutputAccounting(policy: Policy) {
  validatePolicy(policy);
  const outputLimit = policy.maxInspectionOutputBytes, bufferLimit = policy.maxInspectionBufferBytes;
  const retained = new WeakMap<object, number>();
  let outputBytes = 0, bufferBytes = 0, refused = false;
  const check = (condition: unknown, code: string): void => {
    if (!condition) { refused = true; insist(false, code); }
  };
  const live = () => insist(!refused, 'INSPECTION_OUTPUT_REFUSED');
  const size = (value: number) => check(Number.isSafeInteger(value) && value >= 0,
    'INVALID_INSPECTION_OUTPUT_MEASUREMENT');
  const add = (a: number, b: number) => {
    const total = BigInt(a) + BigInt(b);
    check(total <= BigInt(Number.MAX_SAFE_INTEGER), 'INSPECTION_OUTPUT_SIZE_OVERFLOW');
    return Number(total);
  };
  return Object.freeze({
    retain<T extends object>(output: T, measuredBytes: number): T {
      live(); size(measuredBytes);
      check(output !== null && typeof output === 'object', 'INVALID_INSPECTION_OUTPUT_REFERENCE');
      const prior = retained.get(output);
      if (prior !== undefined) {
        check(prior === measuredBytes, 'CONFLICTING_INSPECTION_OUTPUT_MEASUREMENT');
        return output;
      }
      const next = add(outputBytes, measuredBytes);
      check(next <= outputLimit, 'INSPECTION_OUTPUT_LIMIT');
      // Validate before extending this accounting layer's retained references.
      retained.set(output, measuredBytes); outputBytes = next;
      return output;
    },
    withBuffer<T>(measuredBytes: number, use: () => T): T {
      live(); size(measuredBytes);
      check(typeof use === 'function', 'INVALID_INSPECTION_BUFFER_OPERATION');
      // Native async functions are recognizable without invoking the callback.
      // This is not general detection of async work, wrappers or escaped buffers.
      check(!nodeTypes.isAsyncFunction(use), 'ASYNC_INSPECTION_BUFFER_UNSUPPORTED');
      const next = add(bufferBytes, measuredBytes);
      check(next <= bufferLimit, 'INSPECTION_BUFFER_LIMIT');
      // Admission precedes the synchronous callback's allocation/extension.
      // No native allocation or trusted measurement producer is supplied here.
      bufferBytes = next;
      try {
        const result = use();
        // A synchronous callback can already have initiated side effects before
        // returning a Thenable. Refuse permanently; neither cancel nor undo them.
        check(!(result !== null && (typeof result === 'object' || typeof result === 'function')
          && 'then' in result), 'ASYNC_INSPECTION_BUFFER_UNSUPPORTED');
        live(); // A swallowed nested refusal must not return a partial result.
        return result;
      } catch (error) {
        refused = true; throw error;
      } finally {
        bufferBytes -= measuredBytes;
      }
    },
    status() {
      return Object.freeze({ outputBytes, bufferBytes, refused, complete: false as const,
        capacityStatus: 'NOT_RESERVED' as const });
    },
  });
}

function dataFields(value: unknown, fields: readonly string[], code: string): void {
  insist(value !== null && typeof value === 'object'
    && [Object.prototype, null].includes(Object.getPrototypeOf(value)), code);
  const keys = Reflect.ownKeys(value);
  insist(keys.length === fields.length && keys.every(k => typeof k === 'string' && fields.includes(k)), code);
  for (const key of fields) {
    const d = Object.getOwnPropertyDescriptor(value, key);
    insist(d && 'value' in d && d.enumerable, code);
  }
}
export class PersistenceError extends Error {
  readonly code: string;
  constructor(code: string) { super(code); this.name = 'PersistenceError'; this.code = code; }
}
export class AmbiguousCommitError extends PersistenceError {
  constructor() { super('STORAGE_DISPOSITION_UNKNOWN'); }
}
/**
 * Retained C2.4 projection order (42 independent fields), NOT an enabled V2 schema.
 * Generated row_projection/publication_discovery/purged_discovery_requirement are excluded.
 */
export const INVOCATION_FIELDS = Object.freeze([
  'id', 'scope_key', 'session_id', 'stream_id', 'origin', 'original_writer_epoch',
  'invocation_no', 'creation_counter', 'related_invocation_id', 'core_admitted',
  'adapter_capture_admitted', 'candidate_record_id', 'candidate_sequence', 'candidate_kind',
  'candidate_length', 'candidate_digest', 'canonical_permit_id', 'canonical_record_id',
  'resolution_relationship', 'resolution_invocation_id', 'disposition', 'settled',
  'capture_fact', 'storage_status', 'failure_observed', 'failure_kind', 'failure_stage',
  'failure_code', 'ack_observed', 'resolution_epoch', 'reserve_record', 'reserve_ride',
  'reserved_payload_bytes', 'reserved_evidence_events', 'reserved_evidence_bytes',
  'receipt_record_id', 'receipt_commit_id', 'receipt_ordinal', 'receipt_length',
  'purged_discovery_event_id', 'head_event_no', 'head_event_id',
] as const);
export type InvocationField = typeof INVOCATION_FIELDS[number];
export type InvocationProjection = Readonly<Record<InvocationField, string | number | null>>;
/** Exactly the resulting balance fields; counters, grants and receipt values are NOT masked. */
export const INVOCATION_BALANCES = Object.freeze([
  'reserve_record', 'reserve_ride', 'reserved_payload_bytes',
  'reserved_evidence_events', 'reserved_evidence_bytes',
] as const);
const invocationPositive = new Set<InvocationField>([
  'original_writer_epoch', 'invocation_no', 'creation_counter', 'candidate_sequence',
  'candidate_length', 'resolution_epoch', 'receipt_ordinal', 'receipt_length', 'head_event_no',
]);
const invocationNullable = new Set<InvocationField>([
  'related_invocation_id', 'adapter_capture_admitted', 'candidate_record_id', 'candidate_sequence',
  'candidate_kind', 'candidate_length', 'candidate_digest', 'canonical_permit_id',
  'canonical_record_id', 'resolution_invocation_id', 'failure_kind', 'failure_stage',
  'failure_code', 'ack_observed', 'resolution_epoch', 'receipt_record_id',
  'receipt_commit_id', 'receipt_ordinal', 'receipt_length', 'purged_discovery_event_id',
]);
const invocationBits = new Set<InvocationField>([
  'core_admitted', 'adapter_capture_admitted', 'settled', 'failure_observed',
  'ack_observed', 'reserve_record', 'reserve_ride',
]);
/** Structural/type validation only. It does NOT prove legal events, evidence or authority. */
export function validateInvocationShape(value: unknown): asserts value is InvocationProjection {
  insist(value !== null && typeof value === 'object'
    && [Object.prototype, null].includes(Object.getPrototypeOf(value)), 'INVALID_INVOCATION_SHAPE');
  const keys = Reflect.ownKeys(value);
  insist(keys.length === INVOCATION_FIELDS.length
    && keys.every((k, i) => k === INVOCATION_FIELDS[i]),
  'INVALID_INVOCATION_FIELDS');
  const p = value as InvocationProjection;
  for (const field of INVOCATION_FIELDS) {
    const descriptor = Object.getOwnPropertyDescriptor(p, field)!;
    insist('value' in descriptor && descriptor.enumerable, 'INVALID_INVOCATION_FIELD');
    const v = descriptor.value;
    if (v === null) { insist(invocationNullable.has(field), 'INVALID_INVOCATION_NULL'); continue; }
    if (invocationBits.has(field)) {
      insist(v === 0 || v === 1, 'INVALID_INVOCATION_BIT');
      if (field === 'core_admitted' || field === 'ack_observed') insist(v === 1, 'INVALID_INVOCATION_BIT');
    } else if (invocationPositive.has(field) || (INVOCATION_BALANCES as readonly string[]).includes(field)) {
      insist(Number.isSafeInteger(v) && v >= (invocationPositive.has(field) ? 1 : 0),
        'INVALID_INVOCATION_INTEGER');
    } else {
      insist(typeof v === 'string' && v.length > 0
        && !/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/u.test(v),
      'INVALID_INVOCATION_TEXT');
    }
  }
  for (const group of [
    ['candidate_record_id', 'candidate_sequence', 'candidate_kind', 'candidate_length', 'candidate_digest'],
    ['receipt_record_id', 'receipt_commit_id', 'receipt_ordinal', 'receipt_length'],
    ['failure_kind', 'failure_stage', 'failure_code'],
  ] as const) {
    insist(group.every(k => p[k] === null) || group.every(k => p[k] !== null), 'INVALID_INVOCATION_GROUP');
  }
}
function projectionImage(p: InvocationProjection, maskBalances: boolean): string {
  validateInvocationShape(p);
  return `{${INVOCATION_FIELDS.map(k => `${JSON.stringify(k)}:${JSON.stringify(
    maskBalances && (INVOCATION_BALANCES as readonly string[]).includes(k) ? Number.MAX_SAFE_INTEGER : p[k],
  )}`).join(',')}}`;
}
export function invocationProjectionImage(p: InvocationProjection): string {
  return projectionImage(p, false);
}
/**
 * Pure Projection component of the approved accounting image. Not a Journal charge,
 * SQL-side proof, physical allocation measure, or permission to consume reservations.
 */
export function invocationProjectionChargeImage(p: InvocationProjection): string {
  return projectionImage(p, true);
}
export function evidenceBalance(prior: number, granted: number, consumed: number): number {
  for (const n of [prior, granted, consumed]) {
    insist(Number.isSafeInteger(n) && n >= 0, 'INVALID_EVIDENCE_BALANCE');
  }
  const available = BigInt(prior) + BigInt(granted);
  insist(available <= BigInt(Number.MAX_SAFE_INTEGER), 'EVIDENCE_BALANCE_OVERFLOW');
  const result = available - BigInt(consumed);
  insist(result >= 0n, 'EVIDENCE_BALANCE_UNDERFLOW');
  return Number(result);
}

/** C3's 47 independent Journal columns, in physical/canonical order. No generated marker. */
export const JOURNAL_FIELDS = Object.freeze([
  'event_id', 'invocation_id', 'event_no', 'event_type', 'actor_category', 'scope_key',
  'session_id', 'stream_id', 'original_writer_epoch', 'resolution_epoch', 'evidence_kind',
  'secondary_evidence_kind', 'candidate_record_id', 'candidate_sequence', 'candidate_kind',
  'candidate_length', 'candidate_digest', 'canonical_permit_id', 'canonical_record_id',
  'comparison_permit_id', 'comparison_record_id', 'discovered_record_id', 'discovered_owner_permit_id',
  'discovered_commit_id', 'discovered_ordinal', 'discovered_length', 'discovered_publication_counter',
  'discovered_purged', 'evidence_invocation_id', 'evidence_event_no', 'evidence_record_id',
  'evidence_commit_id', 'comparison_result', 'conflict_kind', 'block_reason', 'failure_stage',
  'failure_code', 'observed_receipt_record_id', 'observed_receipt_commit_id', 'observed_receipt_ordinal',
  'observed_receipt_length', 'affected_permit_id', 'permit_before', 'permit_after',
  'granted_evidence_events', 'granted_evidence_bytes', 'result_projection',
] as const);
export const INVOCATION_EVENTS = Object.freeze([
  'INVOCATION_ADMITTED', 'ADAPTER_ADMISSION_REFUSED', 'CONSTRUCTION_FAILURE_OBSERVED',
  'CANDIDATE_BOUND', 'CANDIDATE_PREPARED', 'EXISTING_CANDIDATE_MATCHED',
  'EXISTING_PUBLICATION_MATCHED', 'PUBLICATION_COMMITTED', 'INVOCATION_FAILURE_OBSERVED',
  'OUTCOME_UNKNOWN_RECORDED', 'CANDIDATE_CONFLICT_RECORDED', 'INVOCATION_QUARANTINED',
  'RECOVERY_RESOLUTION_RECORDED', 'ACK_OBSERVED', 'INVOCATION_SETTLED',
] as const);
export type InvocationEvent = Readonly<Record<typeof JOURNAL_FIELDS[number], string | number | null>>;
export const PERMIT_FIELDS = Object.freeze([
  'id', 'session_id', 'stream_id', 'creating_invocation_id', 'writer_epoch', 'origin', 'state',
  'last_confirmed_phase', 'record_id', 'sequence', 'kind', 'candidate_length', 'candidate_digest',
  'retained_record_id', 'failure_kind', 'block_reason', 'resolution_epoch', 'reserve_record',
  'reserve_ride', 'reserved_payload_bytes', 'last_event_id', 'absence_event_id',
] as const);
export type PermitFacts = Readonly<Record<typeof PERMIT_FIELDS[number], string | number | null>>;
export type BalanceFacts = Readonly<Record<typeof INVOCATION_BALANCES[number], number>>;
export type AllocationFacts = Readonly<{
  incarnation: string; scope_key: string; session_id: string; stream_id: string;
  origin: string; original_writer_epoch: number; invocation_no: number; creation_counter: number;
  related_invocation_id: string | null; resolution_epoch: number | null; close_high_water: number | null;
  reserve_record: number; reserve_ride: number; reserved_payload_bytes: number;
}>;
export type RecordFacts = Readonly<{
  id: string; scope_key: string; session_id: string; stream_id: string; owner_permit_id: string;
  sequence: number; kind: string; length: number; digest: string; bytes: Uint8Array | null;
  lifecycle_state: string; published: 0 | 1; purged: 0 | 1; commit_id: string | null;
  ordinal: number | null; publication_counter: number | null;
}>;
/**
 * Data read from a trusted consistent snapshot / exact original observation.
 * These pure inputs are NOT credentials or a new authority. The future persistence
 * caller must independently establish Access/Root/barrier and resource admission.
 */
export type ReductionFacts = Readonly<{
  incarnation: string; allocation?: AllocationFacts;
  observation?: Readonly<{ event_id: string; invocation_id: string; scope_key: string;
    session_id: string; stream_id: string; kind: string; outcome: string }>;
  grants: Readonly<{ events: number; bytes: number }>;
  input?: Uint8Array; permit?: PermitFacts; permitBefore?: PermitFacts;
  attemptPermit?: PermitFacts; ownerInvocation?: InvocationProjection; record?: RecordFacts;
  relatedInvocation?: InvocationProjection;
  history?: readonly InvocationEvent[];
  recovery?: Readonly<{ scope_key: string; session_id: string; stream_id: string; epoch: number }>;
  exclusion?: Readonly<{ invocation_id: string; event_id: string; writer_epoch: number; epoch: number }>;
  release?: BalanceFacts;
}>;
const candidateFields = ['candidate_record_id', 'candidate_sequence', 'candidate_kind',
  'candidate_length', 'candidate_digest'] as const;
const receiptFields = ['receipt_record_id', 'receipt_commit_id', 'receipt_ordinal', 'receipt_length'] as const;
const evidenceKinds = ['DURABLE_ADMISSION', 'ADAPTER_COMPLETION', 'ORIGINAL_CANONICAL_INPUT',
  'RETAINED_CANONICAL_CUSTODY', 'ORIGINAL_SURVIVOR', 'AUTHORITATIVE_ABSENCE',
  'PUBLICATION_TRANSACTION', 'EXISTING_PUBLICATION', 'CORE_ACK_OBSERVATION',
  'INVOCATION_FAILURE', 'PROTOCOL_FAILURE', 'ACCOUNTED_SETTLEMENT'];
function member(value: unknown, choices: readonly unknown[], code = 'INVALID_EVENT_EVIDENCE'): void {
  insist(choices.includes(value), code);
}
function nonnegative(value: unknown): asserts value is number {
  insist(Number.isSafeInteger(value) && (value as number) >= 0, 'INVALID_EVIDENCE_BALANCE');
}
function orderedData(value: unknown, fields: readonly string[]): asserts value is Record<string, any> {
  insist(value !== null && typeof value === 'object'
    && [Object.prototype, null].includes(Object.getPrototypeOf(value)), 'INVALID_CANONICAL_OBJECT');
  const keys = Reflect.ownKeys(value);
  insist(keys.length === fields.length && keys.every((k, i) => k === fields[i]), 'INVALID_CANONICAL_FIELDS');
  for (const key of fields) {
    const d = Object.getOwnPropertyDescriptor(value, key)!;
    insist('value' in d && d.enumerable, 'INVALID_CANONICAL_FIELD');
    insist(d.value === null || typeof d.value === 'string' || Number.isSafeInteger(d.value),
      'INVALID_CANONICAL_TYPE');
    if (typeof d.value === 'string') insist(
      !/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/u.test(d.value),
      'INVALID_CANONICAL_TEXT');
  }
}
function orderedImage(value: Record<string, any>, fields: readonly string[]): string {
  return `{${fields.map(k => `${JSON.stringify(k)}:${JSON.stringify(value[k])}`).join(',')}}`;
}
export function invocationEventId(id: string, number: number): string {
  insist(typeof id === 'string' && id.length > 0 && Number.isSafeInteger(number) && number > 0, 'INVALID_EVENT_ID');
  return `raw-invocation-event:v1:${JSON.stringify([id, number])}`;
}
export function permitFactsImage(p: PermitFacts): string {
  orderedData(p, PERMIT_FIELDS);
  return orderedImage(p, PERMIT_FIELDS);
}
/** Semantic checks on the retained image, not a persistence/authority credential.
 * D9A's pure non-entry state stays distinct from the blocked SQL representation.
 */
export function validatePermitFacts(p: PermitFacts): void {
  orderedData(p, PERMIT_FIELDS);
  for (const k of ['id', 'session_id', 'stream_id', 'creating_invocation_id', 'last_event_id'] as const) {
    const value = p[k];
    insist(typeof value === 'string' && value.length > 0, 'INVALID_PERMIT_IDENTITY');
  }
  insist(Number.isSafeInteger(p.writer_epoch) && (p.writer_epoch as number) > 0, 'INVALID_PERMIT_WRITER');
  member(p.origin, ['COORDINATOR', 'DIRECT_APPEND', 'RECOVERY_SURVIVOR']);
  member(p.state, ['RESERVED', 'BOUND', 'PREPARED', 'PUBLISHED', 'REFUSED', 'KNOWN_FAILURE',
    'INTERRUPTED_UNKNOWN', 'UNRESOLVED', 'QUARANTINED', 'RESOLVED_EXISTING']);
  member(p.last_confirmed_phase, ['RESERVED', 'BOUND', 'PREPARED', 'PUBLISHED']);
  const candidate = ['record_id', 'sequence', 'kind', 'candidate_length', 'candidate_digest'] as const;
  insist(candidate.every(k => p[k] === null) || candidate.every(k => p[k] !== null), 'INVALID_PERMIT_CANDIDATE');
  if (p.record_id !== null) {
    insist(typeof p.record_id === 'string' && p.record_id.length > 0
      && Number.isSafeInteger(p.sequence) && (p.sequence as number) > 0
      && Number.isSafeInteger(p.candidate_length) && (p.candidate_length as number) > 0
      && typeof p.candidate_digest === 'string' && /^[0-9a-f]{64}$/.test(p.candidate_digest),
    'INVALID_PERMIT_CANDIDATE');
    member(p.kind, ['GPS_POSITION_CALLBACK', 'CAPTURE_EVENT']);
  }
  insist(p.last_confirmed_phase === 'RESERVED' ? p.record_id === null && p.retained_record_id === null
    : p.last_confirmed_phase === 'BOUND' ? p.record_id !== null && p.retained_record_id === null
      : p.record_id !== null && p.retained_record_id === p.record_id, 'INVALID_PERMIT_PHASE');
  if (['RESERVED', 'BOUND', 'PREPARED', 'PUBLISHED'].includes(p.state as string)) {
    insist(p.last_confirmed_phase === p.state, 'INVALID_PERMIT_PHASE');
  }
  if (p.state === 'RESOLVED_EXISTING' || p.state === 'REFUSED') {
    insist(p.last_confirmed_phase === 'RESERVED' && p.failure_kind === null, 'INVALID_PERMIT_PHASE');
  }
  for (const k of ['reserve_record', 'reserve_ride'] as const) member(p[k], [0, 1]);
  nonnegative(p.reserved_payload_bytes);
  insist(p.reserve_record === p.reserve_ride && (p.reserve_record === 0
    ? p.reserved_payload_bytes === 0 : (p.reserved_payload_bytes as number) > 0), 'INVALID_PERMIT_RESERVATION');
  if (p.resolution_epoch !== null) {
    insist(Number.isSafeInteger(p.resolution_epoch) && (p.resolution_epoch as number) > 0, 'INVALID_PERMIT_EPOCH');
  }
  for (const k of ['failure_kind', 'block_reason', 'absence_event_id'] as const) {
    const value = p[k];
    insist(value === null || typeof value === 'string' && value.length > 0, 'INVALID_PERMIT_TEXT');
  }
  insist(p.origin !== 'RECOVERY_SURVIVOR' || p.resolution_epoch !== null, 'INVALID_PERMIT_EPOCH');
  if (p.state === 'RESERVED' || p.state === 'BOUND') {
    insist(p.failure_kind === null && p.reserve_record === 1, 'INVALID_PERMIT_PHASE');
  }
  if (['PREPARED', 'PUBLISHED'].includes(p.last_confirmed_phase as string)) {
    insist(p.reserve_record === 0, 'INVALID_PERMIT_RESERVATION');
  }
  if (p.state === 'KNOWN_FAILURE') {
    insist(p.failure_kind === 'CANDIDATE_NOT_RETAINED' ? p.last_confirmed_phase === 'BOUND'
      : ['CONSTRUCTION_NO_CANDIDATE', 'CORE_DISPATCH_PREVENTED'].includes(p.failure_kind as string)
        && p.origin === 'COORDINATOR' && p.last_confirmed_phase === 'RESERVED', 'INVALID_PERMIT_FAILURE');
  }
  if (p.failure_kind !== null) {
    member(p.failure_kind, ['CONSTRUCTION_NO_CANDIDATE', 'CANDIDATE_NOT_RETAINED', 'CORE_DISPATCH_PREVENTED']);
    insist(p.failure_kind === 'CANDIDATE_NOT_RETAINED'
      ? ['BOUND', 'PREPARED', 'PUBLISHED'].includes(p.last_confirmed_phase as string) && p.absence_event_id !== null
      : p.origin === 'COORDINATOR' && p.last_confirmed_phase === 'RESERVED'
        && ['KNOWN_FAILURE', 'QUARANTINED'].includes(p.state as string), 'INVALID_PERMIT_FAILURE');
  }
  if (p.reserve_record === 1 && p.last_confirmed_phase === 'BOUND') {
    insist(p.reserved_payload_bytes === p.candidate_length, 'INVALID_PERMIT_RESERVATION');
  }
  if (['REFUSED', 'KNOWN_FAILURE', 'INTERRUPTED_UNKNOWN'].includes(p.state as string)
    && p.failure_kind !== 'CORE_DISPATCH_PREVENTED') {
    insist(p.reserve_record === 0, 'INVALID_PERMIT_RESERVATION');
  }
  if (p.state === 'INTERRUPTED_UNKNOWN') {
    insist(['RESERVED', 'BOUND'].includes(p.last_confirmed_phase as string) && p.failure_kind === null
      && p.resolution_epoch !== null, 'INVALID_PERMIT_PHASE');
  }
  if (p.state === 'UNRESOLVED') member(p.block_reason, ['STORAGE_UNKNOWN', 'EXACT_BYTES_UNAVAILABLE']);
  else if (p.state === 'QUARANTINED') {
    member(p.block_reason, ['CANDIDATE_CONFLICT', 'RECORD_INTEGRITY', 'PROTOCOL_VIOLATION']);
  } else insist(p.block_reason === null, 'INVALID_PERMIT_BLOCK');
}
/** SQL-facing subset. Pure D9A semantics are not a persisted reservation shape. */
export function validatePersistentPermitFacts(p: PermitFacts): void {
  validatePermitFacts(p);
  insist(p.failure_kind !== 'CORE_DISPATCH_PREVENTED', 'BLOCKED_PERSISTENT_D9A');
  if (['REFUSED', 'KNOWN_FAILURE', 'INTERRUPTED_UNKNOWN'].includes(p.state as string)) {
    insist(p.reserve_record === 0, 'INVALID_PERSISTENT_PERMIT_RESERVATION');
  }
  insist(!(p.state === 'KNOWN_FAILURE' && p.failure_kind === 'CANDIDATE_NOT_RETAINED')
    || p.resolution_epoch !== null, 'INVALID_PERSISTENT_PERMIT_EPOCH');
}
/** Journal relationships only; never reconstructs observations or exclusion authority. */
export function validatePermitEventBinding(e: InvocationEvent, p: PermitFacts, role: 'LAST' | 'ABSENCE'): void {
  journalImage(e); validatePersistentPermitFacts(p);
  const image = parseInvocationImage(e.result_projection);
  validateInvocationState(image);
  insist(image.id === e.invocation_id && image.scope_key === e.scope_key
    && image.head_event_id === e.event_id && image.head_event_no === e.event_no
    && e.session_id === p.session_id && e.stream_id === p.stream_id
    && image.session_id === p.session_id && image.stream_id === p.stream_id
    && image.original_writer_epoch === e.original_writer_epoch,
  'CORRUPT_PERMIT_EVENT_OWNER');
  insist((role === 'LAST' ? p.last_event_id : p.absence_event_id) === e.event_id, 'CORRUPT_PERMIT_EVENT_ID');
  if (role === 'ABSENCE') {
    insist(e.event_type === 'RECOVERY_RESOLUTION_RECORDED' && e.actor_category === 'CORE_RECOVERY'
      && e.evidence_kind === 'AUTHORITATIVE_ABSENCE' && e.resolution_epoch === p.resolution_epoch
      && image.storage_status === 'ABSENT' && image.canonical_record_id === null
      && image.candidate_record_id === p.record_id, 'CORRUPT_PERMIT_ABSENCE_EVENT');
    // The Recovery event has its own Invocation identity/origin/original Writer.
    // Only an authoritative exclusion proof could bind it to the original creator;
    // namespace, Candidate and epoch correspondence alone do not establish that proof.
    insist(false, 'UNRESOLVED_ABSENCE_EXCLUSION_PROOF');
  }
  insist(e.invocation_id === p.creating_invocation_id && e.original_writer_epoch === p.writer_epoch
    && image.origin === p.origin, 'CORRUPT_PERMIT_EVENT_OWNER');
  if (e.event_type === 'INVOCATION_ADMITTED') {
    insist(e.event_no === 1 && e.evidence_kind === 'DURABLE_ADMISSION' && e.comparison_result === 'NOT_PERFORMED'
      && image.disposition === 'AWAITING_CANDIDATE'
      && p.state === 'RESERVED' && image.candidate_record_id === null && image.canonical_permit_id === null
      && e.affected_permit_id === null && e.permit_before === null && e.permit_after === null,
    'CORRUPT_PERMIT_ADMISSION_EVENT');
    for (const k of ['reserve_record', 'reserve_ride', 'reserved_payload_bytes'] as const) {
      insist(p[k] === image[k], 'CORRUPT_PERMIT_ADMISSION_EVENT');
    }
    return;
  }
  if (['EXISTING_CANDIDATE_MATCHED', 'EXISTING_PUBLICATION_MATCHED'].includes(e.event_type as string)) {
    insist(p.state === 'RESOLVED_EXISTING'
      && image.canonical_permit_id !== null && image.canonical_permit_id !== p.id
      && image.canonical_permit_id === e.canonical_permit_id
      && image.canonical_record_id === e.canonical_record_id && image.canonical_record_id === image.candidate_record_id
      && image.ack_observed === null && e.affected_permit_id === null
      && e.permit_before === null && e.permit_after === null, 'CORRUPT_D8_PERMIT_EVENT');
    insist(image.resolution_relationship === (e.event_type === 'EXISTING_PUBLICATION_MATCHED'
      ? 'EXISTING_PUBLICATION' : 'EXISTING_OWNER')
      && image.disposition === (e.event_type === 'EXISTING_PUBLICATION_MATCHED'
        ? 'EXISTING_PUBLICATION_MATCH' : 'EXISTING_CANDIDATE_MATCH')
      && (e.comparison_result === 'EXACT' || e.comparison_result === 'NOT_PERFORMED'
        && e.evidence_invocation_id !== null && (e.evidence_kind === 'RETAINED_CANONICAL_CUSTODY'
          || e.secondary_evidence_kind === 'RETAINED_CANONICAL_CUSTODY')), 'CORRUPT_D8_PERMIT_EVENT');
    for (const k of ['reserve_record', 'reserve_ride', 'reserved_payload_bytes'] as const) {
      insist(p[k] === image[k], 'UNRESOLVED_PERMIT_RESERVATION_EFFECT');
    }
    for (const k of ['candidate_record_id', 'candidate_sequence', 'candidate_kind', 'candidate_length', 'candidate_digest'] as const) {
      insist(e[k] === image[k], 'CORRUPT_D8_PERMIT_EVENT');
    }
    const publication = e.event_type === 'EXISTING_PUBLICATION_MATCHED';
    insist(image.storage_status === (publication ? 'PUBLISHED' : 'PREPARED')
      && kindForEvent[e.event_type as string].includes(e.evidence_kind as string), 'CORRUPT_D8_PERMIT_EVENT');
    if (publication) {
      insist(e.evidence_kind === 'EXISTING_PUBLICATION' || e.secondary_evidence_kind === 'EXISTING_PUBLICATION',
        'CORRUPT_D8_PERMIT_EVENT');
      for (const field of ['record_id', 'commit_id', 'ordinal', 'length'] as const) {
        insist(e[`observed_receipt_${field}` as keyof InvocationEvent] === image[`receipt_${field}` as keyof InvocationProjection],
          'CORRUPT_D8_PERMIT_EVENT');
      }
    }
    return; // P1 has no Candidate, retained Record, receipt or ownership transfer.
  }
  const phases: Record<string, readonly [string, string]> = {
    CANDIDATE_BOUND: ['RESERVED', 'BOUND'], CANDIDATE_PREPARED: ['BOUND', 'PREPARED'],
    PUBLICATION_COMMITTED: ['PREPARED', 'PUBLISHED'],
  };
  const transition = phases[e.event_type as string];
  insist(transition, 'UNRESOLVED_PERMIT_EVENT_EFFECT');
  insist(e.comparison_result === 'NOT_PERFORMED' && image.capture_fact === 'CANDIDATE_KNOWN'
    && ['CANDIDATE_RESOLVED', 'KNOWN_INVOCATION_FAILURE'].includes(image.disposition as string),
  'CORRUPT_PERMIT_EVENT_EFFECT');
  if (e.event_type === 'CANDIDATE_BOUND') {
    insist(['ORIGINAL_CANONICAL_INPUT', 'ORIGINAL_SURVIVOR'].includes(e.evidence_kind as string),
      'CORRUPT_PERMIT_EVENT_EFFECT');
  } else if (e.event_type === 'CANDIDATE_PREPARED') {
    insist(e.evidence_kind === 'RETAINED_CANONICAL_CUSTODY' && image.storage_status === 'PREPARED'
      && e.observed_receipt_record_id === null && e.observed_receipt_commit_id === null
      && e.observed_receipt_ordinal === null && e.observed_receipt_length === null, 'CORRUPT_PERMIT_EVENT_EFFECT');
  } else {
    insist(e.evidence_kind === 'PUBLICATION_TRANSACTION' && image.storage_status === 'PUBLISHED',
      'CORRUPT_PERMIT_EVENT_EFFECT');
    for (const field of ['record_id', 'commit_id', 'ordinal', 'length'] as const) {
      insist(e[`observed_receipt_${field}` as keyof InvocationEvent] === image[`receipt_${field}` as keyof InvocationProjection],
        'CORRUPT_PERMIT_EVENT_RECEIPT');
    }
  }
  insist(e.affected_permit_id === p.id && typeof e.permit_before === 'string'
    && e.permit_after === permitFactsImage(p), 'CORRUPT_PERMIT_EVENT_IMAGE');
  const before = JSON.parse(e.permit_before); validatePersistentPermitFacts(before);
  insist(before.state === transition[0] && before.last_confirmed_phase === transition[0]
    && p.state === transition[1] && p.last_confirmed_phase === transition[1], 'CORRUPT_PERMIT_EVENT_PHASE');
  for (const k of ['id', 'session_id', 'stream_id', 'creating_invocation_id', 'writer_epoch', 'origin'] as const) {
    insist(before[k] === p[k], 'CORRUPT_PERMIT_EVENT_OWNER');
  }
  insist(image.resolution_relationship === 'CREATED_OWNER'
    && e.canonical_permit_id === p.id && image.canonical_permit_id === p.id
    && e.canonical_record_id === p.retained_record_id && image.canonical_record_id === p.retained_record_id,
  'CORRUPT_PERMIT_EVENT_CANDIDATE');
  for (const [candidate, permit] of [['candidate_record_id', 'record_id'], ['candidate_sequence', 'sequence'],
    ['candidate_kind', 'kind'], ['candidate_length', 'candidate_length'], ['candidate_digest', 'candidate_digest']] as const) {
    insist(e[candidate] === p[permit] && image[candidate] === p[permit]
      && (before[permit] === null || before[permit] === p[permit]), 'CORRUPT_PERMIT_EVENT_CANDIDATE');
  }
}
export function validateRecordEventBinding(
  e: InvocationEvent, p: PermitFacts, r: RecordFacts, role: 'PREPARE' | 'PUBLISH', incarnation: string,
): void {
  journalImage(e); validatePersistentPermitFacts(p); validateRecordFacts(r, incarnation);
  insist(e.event_type !== 'RECOVERY_RESOLUTION_RECORDED', 'UNRESOLVED_RECORD_EVENT_ROLE');
  insist(e.event_type === (role === 'PREPARE' ? 'CANDIDATE_PREPARED' : 'PUBLICATION_COMMITTED'),
    'CORRUPT_RECORD_EVENT_TYPE');
  const image = parseInvocationImage(e.result_projection);
  insist(image.id === e.invocation_id && p.session_id === r.session_id && p.stream_id === r.stream_id
    && p.record_id === r.id && p.retained_record_id === r.id
    && e.session_id === r.session_id && e.stream_id === r.stream_id && e.scope_key === r.scope_key
    && e.canonical_permit_id === r.owner_permit_id && e.canonical_record_id === r.id
    && image.canonical_permit_id === r.owner_permit_id && image.canonical_record_id === r.id,
  'CORRUPT_RECORD_EVENT_OWNER');
  for (const [candidate, record, permit] of [['candidate_record_id', 'id', 'record_id'],
    ['candidate_sequence', 'sequence', 'sequence'], ['candidate_kind', 'kind', 'kind'],
    ['candidate_length', 'length', 'candidate_length'], ['candidate_digest', 'digest', 'candidate_digest']] as const) {
    insist(e[candidate] === r[record] && image[candidate] === r[record] && p[permit] === r[record],
      'CORRUPT_RECORD_EVENT_CANDIDATE');
  }
  insist(typeof e.permit_after === 'string', 'CORRUPT_RECORD_EVENT_IMAGE');
  const after = JSON.parse(e.permit_after);
  validatePermitEventBinding(e, after, 'LAST');
  for (const k of ['id', 'session_id', 'stream_id', 'creating_invocation_id', 'writer_epoch', 'origin'] as const) {
    insist(after[k] === p[k], 'CORRUPT_RECORD_EVENT_OWNER');
  }
  insist(after.id === p.id && after.retained_record_id === r.id
    && image.storage_status === (role === 'PREPARE' ? 'PREPARED' : 'PUBLISHED'),
  'CORRUPT_RECORD_EVENT_IMAGE');
  if (role === 'PUBLISH') {
    insist(r.published === 1 && e.evidence_kind === 'PUBLICATION_TRANSACTION'
      && r.commit_id === `raw-publication:v1:${JSON.stringify([incarnation, r.publication_counter])}`,
    'CORRUPT_PUBLICATION_EVENT');
    for (const [field, value] of [['record_id', r.id], ['commit_id', r.commit_id],
      ['ordinal', r.ordinal], ['length', r.length]] as const) {
      insist(e[`observed_receipt_${field}` as keyof InvocationEvent] === value
        && image[`receipt_${field}` as keyof InvocationProjection] === value,
        'CORRUPT_PUBLICATION_EVENT');
    }
  } else insist(e.evidence_kind === 'RETAINED_CANONICAL_CUSTODY', 'CORRUPT_PREPARATION_EVENT');
}
export function validateRecordFacts(r: RecordFacts, incarnation: string): void {
  dataFields(r, ['id', 'scope_key', 'session_id', 'stream_id', 'owner_permit_id', 'sequence', 'kind',
    'length', 'digest', 'bytes', 'lifecycle_state', 'published', 'purged', 'commit_id', 'ordinal',
    'publication_counter'], 'INVALID_RECORD_FIELDS');
  for (const k of ['id', 'scope_key', 'session_id', 'stream_id', 'owner_permit_id'] as const) {
    insist(typeof r[k] === 'string' && r[k].length > 0
      && !/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/u.test(r[k]),
    'INVALID_RECORD_IDENTITY');
  }
  insist(Number.isSafeInteger(r.sequence) && r.sequence > 0
    && Number.isSafeInteger(r.length) && r.length > 0, 'INVALID_RECORD_LENGTH');
  member(r.kind, ['GPS_POSITION_CALLBACK', 'CAPTURE_EVENT']);
  member(r.lifecycle_state, ['PREPARED', 'PUBLISHED', 'UNRESOLVED', 'QUARANTINED']);
  member(r.published, [0, 1]); member(r.purged, [0, 1]);
  insist(typeof r.digest === 'string' && /^[0-9a-f]{64}$/.test(r.digest), 'INVALID_RECORD_DIGEST');
  insist(r.purged === 1 ? r.published === 1 && r.bytes === null
    : r.bytes instanceof Uint8Array && r.bytes.byteLength === r.length
      && createHash('sha256').update(r.bytes).digest('hex') === r.digest, 'INVALID_RECORD_CUSTODY');
  insist(r.lifecycle_state !== 'PREPARED' || r.published === 0, 'INVALID_RECORD_PHASE');
  insist(r.lifecycle_state !== 'PUBLISHED' || r.published === 1, 'INVALID_RECORD_PHASE');
  insist(r.published === 0 ? r.commit_id === null && r.ordinal === null && r.publication_counter === null
    : Number.isSafeInteger(r.ordinal) && r.ordinal! > 0 && Number.isSafeInteger(r.publication_counter)
      && r.publication_counter! > 0 && r.commit_id
        === `raw-publication:v1:${JSON.stringify([incarnation, r.publication_counter])}`, 'INVALID_RECORD_RECEIPT');
}
export function parseInvocationImage(image: unknown): InvocationProjection {
  insist(typeof image === 'string', 'INVALID_PROJECTION_IMAGE');
  const parsed = JSON.parse(image);
  validateInvocationShape(parsed);
  insist(invocationProjectionImage(parsed) === image, 'NONCANONICAL_PROJECTION_IMAGE');
  return parsed;
}
export function journalImage(e: InvocationEvent): string {
  validateJournalShape(e);
  validateJournalPermitImages(e);
  return orderedImage(e, JOURNAL_FIELDS);
}
export function validateJournalShape(e: InvocationEvent): void {
  orderedData(e, JOURNAL_FIELDS);
  const positive = ['event_no', 'original_writer_epoch', 'resolution_epoch', 'candidate_sequence', 'candidate_length',
    'discovered_ordinal', 'discovered_length', 'discovered_publication_counter', 'evidence_event_no',
    'observed_receipt_ordinal', 'observed_receipt_length'];
  const required = ['event_id', 'invocation_id', 'event_type', 'actor_category', 'scope_key', 'session_id',
    'stream_id', 'original_writer_epoch', 'event_no', 'evidence_kind', 'comparison_result', 'result_projection',
    'granted_evidence_events', 'granted_evidence_bytes'];
  for (const k of JOURNAL_FIELDS) {
    const v = e[k];
    if (v === null) { insist(!required.includes(k), 'INVALID_JOURNAL_NULL'); continue; }
    if (positive.includes(k)) insist(Number.isSafeInteger(v) && (v as number) > 0, 'INVALID_JOURNAL_INTEGER');
    else if (k === 'granted_evidence_events' || k === 'granted_evidence_bytes') nonnegative(v);
    else if (k === 'discovered_purged') insist(v === 1, 'INVALID_JOURNAL_BIT');
    else insist(typeof v === 'string' && v.length > 0, 'INVALID_JOURNAL_TEXT');
  }
  member(e.event_type, INVOCATION_EVENTS);
  member(e.evidence_kind, evidenceKinds);
  if (e.secondary_evidence_kind !== null) member(e.secondary_evidence_kind,
    ['ORIGINAL_CANONICAL_INPUT', 'ORIGINAL_SURVIVOR', 'RETAINED_CANONICAL_CUSTODY', 'EXISTING_PUBLICATION']);
  member(e.actor_category, ['CORE_WRITER', 'CORE_RECOVERY']);
  insist(e.actor_category === 'CORE_WRITER' ? e.resolution_epoch === null : e.resolution_epoch !== null,
    'INVALID_JOURNAL_EPOCH');
  member(e.comparison_result, ['NOT_PERFORMED', 'EXACT', 'DIFFERENT', 'UNAVAILABLE', 'PURGED']);
  insist(e.event_id === invocationEventId(e.invocation_id as string, e.event_no as number), 'INVALID_EVENT_ID');
  parseInvocationImage(e.result_projection);
}
function validateJournalPermitImages(e: InvocationEvent): void {
  for (const image of [e.permit_before, e.permit_after]) if (image !== null) {
    insist(typeof image === 'string', 'INVALID_PERMIT_IMAGE');
    const permit = JSON.parse(image); validatePermitFacts(permit);
    insist(permitFactsImage(permit) === image, 'NONCANONICAL_PERMIT_IMAGE');
  }
}
/** Full logical Journal image; the result is stored TEXT, so its escaping is charged too. */
export function journalChargeImage(e: InvocationEvent, derived: InvocationProjection): string {
  validateJournalShape(e);
  validateJournalPermitImages(e);
  const stored = parseInvocationImage(e.result_projection);
  const masked = invocationProjectionChargeImage(derived);
  insist(e.invocation_id === derived.id && e.event_id === derived.head_event_id
    && e.event_no === derived.head_event_no, 'JOURNAL_PROJECTION_IDENTITY_MISMATCH');
  for (const k of ['scope_key', 'session_id', 'stream_id', 'original_writer_epoch'] as const) {
    insist(e[k] === derived[k], 'JOURNAL_PROJECTION_IDENTITY_MISMATCH');
  }
  insist(invocationProjectionChargeImage(stored) === masked, 'PROJECTION_DIVERGENCE');
  return orderedImage({ ...e, result_projection: masked }, JOURNAL_FIELDS);
}
export function journalChargeBytes(e: InvocationEvent, derived: InvocationProjection): number {
  return new TextEncoder().encode(journalChargeImage(e, derived)).byteLength;
}
/** Supported logical images only; absent allocation manifests are BLOCKED, never zero. */
export function logicalImageComponents(e: InvocationEvent, derived: InvocationProjection) {
  const journal = journalChargeImage(e, derived), ledger = invocationProjectionImage(derived);
  // One snapshot of the known logical rows, not cumulative Ledger update costs.
  // No separate Projection allocation: that TEXT is already inside the Journal.
  const allocations = Object.freeze([
    Object.freeze({ identity: `invocation_evidence:${e.event_id}`, image: journal }),
    Object.freeze({ identity: `invocations:${derived.id}`, image: ledger }),
  ]);
  return Object.freeze({
    journalImageBytes: new TextEncoder().encode(journal).byteLength,
    ledgerImageBytes: new TextEncoder().encode(ledger).byteLength,
    allocations, knownImageBytes: logicalAllocationTotal(allocations),
    // Exact image size is known; absent change-image is NOT a zero-cost Permit.
    permitImageBytes: e.permit_after === null ? null : new TextEncoder().encode(e.permit_after as string).byteLength,
    // Projection TEXT inside Journal was already charged there; no third allocation.
    complete: false as const,
    blocked: Object.freeze(['Permit allocation identity/lifetime manifest', 'Ledger update/lifetime allocation manifest',
      'Witness physical representation', 'metadata/index-key allocation manifest',
      'retained idempotency allocation manifest', 'physical pages/WAL/emergency capacity']),
  });
}

/** Full retained state checks plus later accepted D9A, without any I/O or repair. */
export function validateInvocationState(p: InvocationProjection): void {
  validateInvocationShape(p);
  member(p.origin, ['COORDINATOR', 'DIRECT_APPEND', 'RECOVERY_SURVIVOR'], 'INVALID_ORIGIN');
  member(p.disposition, ['AWAITING_CANDIDATE', 'ADMISSION_REFUSED', 'CANDIDATE_RESOLVED',
    'EXISTING_CANDIDATE_MATCH', 'EXISTING_PUBLICATION_MATCH', 'KNOWN_INVOCATION_FAILURE',
    'UNKNOWN_INVOCATION_OUTCOME', 'CONFLICTING_CANDIDATE', 'QUARANTINED_INVOCATION'], 'INVALID_DISPOSITION');
  member(p.capture_fact, ['PENDING', 'NOT_ADMITTED', 'CONSTRUCTION_FAILED', 'CANDIDATE_KNOWN',
    'UNKNOWN', 'CORE_NOT_DISPATCHED'], 'INVALID_CAPTURE_FACT');
  member(p.storage_status, ['PENDING', 'NONE', 'PREPARED', 'PUBLISHED', 'ABSENT', 'UNKNOWN', 'PURGED'],
    'INVALID_STORAGE_STATUS');
  member(p.resolution_relationship, ['NONE', 'CREATED_OWNER', 'EXISTING_OWNER', 'EXISTING_PUBLICATION']);
  insist(p.origin === 'COORDINATOR' || p.adapter_capture_admitted === null, 'INVALID_ADAPTER_ADMISSION');
  insist(p.origin !== 'RECOVERY_SURVIVOR' || p.resolution_epoch !== null, 'INVALID_RECOVERY_EPOCH');
  insist(p.related_invocation_id !== p.id, 'INVALID_RELATED_INVOCATION');
  insist(p.reserve_record === p.reserve_ride && (p.reserve_record === 1
    ? (p.reserved_payload_bytes as number) > 0 : p.reserved_payload_bytes === 0), 'INVALID_PAYLOAD_HOLD');
  insist(p.settled === 0 || INVOCATION_BALANCES.every(k => p[k] === 0), 'SETTLED_RESERVATION');
  insist(p.head_event_id === invocationEventId(p.id as string, p.head_event_no as number), 'INVALID_HEAD');
  if (p.candidate_record_id !== null) {
    member(p.candidate_kind, ['GPS_POSITION_CALLBACK', 'CAPTURE_EVENT']);
    insist(/^[0-9a-f]{64}$/.test(p.candidate_digest as string)
      && p.capture_fact === 'CANDIDATE_KNOWN', 'INVALID_CANDIDATE');
    insist(p.origin !== 'COORDINATOR' || p.adapter_capture_admitted === 1, 'INVALID_ADAPTER_ADMISSION');
  }
  insist(p.canonical_permit_id === null || p.candidate_record_id !== null, 'OWNER_WITHOUT_CANDIDATE');
  insist(p.canonical_record_id === null || (p.canonical_permit_id !== null
    && p.canonical_record_id === p.candidate_record_id), 'INVALID_CANONICAL_RECORD');
  insist((p.canonical_permit_id === null) === (p.resolution_relationship === 'NONE'), 'INVALID_OWNER_RELATIONSHIP');
  if (p.receipt_record_id !== null) insist(p.receipt_record_id === p.canonical_record_id, 'INVALID_RECEIPT');
  if (p.failure_observed === 0) insist(p.failure_kind === null, 'INVALID_FAILURE');
  else {
    member(p.failure_kind, ['CONSTRUCTION_NO_CANDIDATE', 'INVOCATION_FAILURE', 'CORE_DISPATCH_PREVENTED']);
    insist(p.failure_stage !== null && p.failure_code !== null, 'INVALID_FAILURE');
  }
  if (p.disposition === 'AWAITING_CANDIDATE') insist(p.capture_fact === 'PENDING'
    && p.storage_status === 'PENDING' && p.candidate_record_id === null
    && p.adapter_capture_admitted === null && p.failure_observed === 0 && p.settled === 0
    && p.ack_observed === null && p.receipt_record_id === null, 'INVALID_AWAITING_STATE');
  if (p.disposition === 'ADMISSION_REFUSED') insist(p.origin === 'COORDINATOR'
    && p.adapter_capture_admitted === 0 && p.capture_fact === 'NOT_ADMITTED'
    && p.candidate_record_id === null, 'INVALID_REFUSAL');
  if (p.capture_fact === 'CONSTRUCTION_FAILED') insist(p.origin === 'COORDINATOR'
    && p.adapter_capture_admitted === 1 && p.failure_kind === 'CONSTRUCTION_NO_CANDIDATE'
    && p.candidate_record_id === null, 'INVALID_CONSTRUCTION_FAILURE');
  if (p.capture_fact === 'CORE_NOT_DISPATCHED') insist(p.origin === 'COORDINATOR'
    && p.disposition === 'KNOWN_INVOCATION_FAILURE'
    && p.failure_kind === 'CORE_DISPATCH_PREVENTED' && p.failure_stage === 'CORE_PRE_DISPATCH'
    && p.failure_code === 'DISPATCH_PREVENTED' && p.adapter_capture_admitted === null
    && p.candidate_record_id === null && p.canonical_permit_id === null && p.ack_observed === null
    && p.storage_status === 'NONE', 'INVALID_CORE_PREVENTION');
  if (['PREPARED', 'PUBLISHED'].includes(p.storage_status as string)) {
    insist(p.canonical_record_id !== null, 'STORAGE_WITHOUT_RECORD');
  }
  if (p.storage_status === 'PUBLISHED' || p.ack_observed === 1) insist(p.receipt_record_id !== null, 'MISSING_RECEIPT');
  if (p.storage_status === 'ABSENT') insist(p.canonical_record_id === null, 'ABSENT_RETAINED_RECORD');
  if (p.storage_status === 'NONE') insist(p.canonical_permit_id === null, 'NONE_WITH_OWNER');
  if (p.storage_status === 'PURGED') insist(p.candidate_record_id !== null
    && p.purged_discovery_event_id !== null && p.disposition !== 'EXISTING_PUBLICATION_MATCH', 'INVALID_PURGED_STATE');
}

/** Allocations stay identified; exact replays cannot be charged twice or conflictingly. */
export function logicalAllocationTotal(
  allocations: readonly Readonly<{ identity: string; image: string }>[],
): number {
  const retained = new Map<string, string>();
  let total = 0n;
  for (const a of allocations) {
    dataFields(a, ['identity', 'image'], 'INVALID_ALLOCATION');
    insist(typeof a.identity === 'string' && a.identity.length > 0 && typeof a.image === 'string',
      'INVALID_ALLOCATION');
    // TextEncoder replaces isolated surrogates. Reject instead of normalizing an
    // invalid logical allocation image or identity into different UTF-8 evidence.
    for (const text of [a.identity, a.image]) insist(
      !/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/u.test(text),
      'INVALID_ALLOCATION_TEXT');
    if (retained.has(a.identity)) {
      insist(retained.get(a.identity) === a.image, 'ALLOCATION_REPLAY_CONFLICT'); continue;
    }
    retained.set(a.identity, a.image); total += BigInt(new TextEncoder().encode(a.image).byteLength);
    insist(total <= BigInt(Number.MAX_SAFE_INTEGER), 'ALLOCATION_OVERFLOW');
  }
  return Number(total);
}
/** Complete paths are mutually exclusive; allocations within one path/coexisting work add. */
export function maximumCumulativeAllocation(
  paths: readonly (readonly Readonly<{ identity: string; image: string }>[])[],
): number {
  insist(paths.length > 0, 'MISSING_COMPLETE_PATH');
  let maximum = 0;
  for (const path of paths) maximum = Math.max(maximum, logicalAllocationTotal(path));
  return maximum;
}

const kindForEvent: Readonly<Record<string, readonly string[]>> = {
  INVOCATION_ADMITTED: ['DURABLE_ADMISSION'],
  ADAPTER_ADMISSION_REFUSED: ['ADAPTER_COMPLETION'],
  CONSTRUCTION_FAILURE_OBSERVED: ['ADAPTER_COMPLETION'],
  CANDIDATE_BOUND: ['ORIGINAL_CANONICAL_INPUT', 'ORIGINAL_SURVIVOR'],
  CANDIDATE_PREPARED: ['RETAINED_CANONICAL_CUSTODY'],
  EXISTING_CANDIDATE_MATCHED: ['ORIGINAL_CANONICAL_INPUT', 'ORIGINAL_SURVIVOR', 'RETAINED_CANONICAL_CUSTODY'],
  EXISTING_PUBLICATION_MATCHED: ['EXISTING_PUBLICATION', 'ORIGINAL_CANONICAL_INPUT', 'RETAINED_CANONICAL_CUSTODY'],
  PUBLICATION_COMMITTED: ['PUBLICATION_TRANSACTION'],
  INVOCATION_FAILURE_OBSERVED: ['INVOCATION_FAILURE'],
  OUTCOME_UNKNOWN_RECORDED: evidenceKinds.filter(k => !['DURABLE_ADMISSION', 'CORE_ACK_OBSERVATION', 'ACCOUNTED_SETTLEMENT'].includes(k)),
  CANDIDATE_CONFLICT_RECORDED: ['PROTOCOL_FAILURE'],
  INVOCATION_QUARANTINED: ['PROTOCOL_FAILURE', 'INVOCATION_FAILURE'],
  RECOVERY_RESOLUTION_RECORDED: evidenceKinds.filter(k => !['DURABLE_ADMISSION', 'CORE_ACK_OBSERVATION', 'ACCOUNTED_SETTLEMENT'].includes(k)),
  ACK_OBSERVED: ['CORE_ACK_OBSERVATION'],
  INVOCATION_SETTLED: ['ACCOUNTED_SETTLEMENT'],
};
function validateEvent(e: InvocationEvent, f: ReductionFacts): void {
  orderedData(e, JOURNAL_FIELDS); parseInvocationImage(e.result_projection);
  member(e.event_type, INVOCATION_EVENTS, 'INVALID_EVENT_TYPE');
  insist(e.event_id === invocationEventId(e.invocation_id as string, e.event_no as number), 'INVALID_EVENT_ID');
  member(e.evidence_kind, kindForEvent[e.event_type as string]);
  member(e.comparison_result, ['NOT_PERFORMED', 'EXACT', 'DIFFERENT', 'UNAVAILABLE', 'PURGED']);
  if (e.secondary_evidence_kind !== null) member(e.secondary_evidence_kind,
    ['ORIGINAL_CANONICAL_INPUT', 'ORIGINAL_SURVIVOR', 'RETAINED_CANONICAL_CUSTODY', 'EXISTING_PUBLICATION']);
  if (['ORIGINAL_CANONICAL_INPUT', 'ORIGINAL_SURVIVOR'].includes(e.secondary_evidence_kind as string)) {
    insist(f.input instanceof Uint8Array && e.candidate_record_id !== null, 'MISSING_SECONDARY_INPUT');
  }
  if (e.secondary_evidence_kind === 'RETAINED_CANONICAL_CUSTODY') {
    insist(f.record?.bytes instanceof Uint8Array && e.evidence_invocation_id !== null, 'MISSING_SECONDARY_CUSTODY');
  }
  if (e.secondary_evidence_kind === 'EXISTING_PUBLICATION') {
    insist(f.record?.published === 1 && f.record.commit_id !== null, 'MISSING_SECONDARY_PUBLICATION');
  }
  nonnegative(e.granted_evidence_events); nonnegative(e.granted_evidence_bytes);
  insist(e.granted_evidence_events === f.grants.events && e.granted_evidence_bytes === f.grants.bytes,
    'UNPROVEN_EVIDENCE_GRANT');
  member(e.actor_category, ['CORE_WRITER', 'CORE_RECOVERY'], 'INVALID_EVENT_ACTOR');
  if (e.actor_category === 'CORE_WRITER') insist(e.resolution_epoch === null, 'INVALID_RECOVERY_EPOCH');
  else {
    insist(f.recovery && e.resolution_epoch === f.recovery.epoch
      && Number.isSafeInteger(e.resolution_epoch) && (e.resolution_epoch as number) > 0,
    'MISSING_RECOVERY_CONTEXT');
    for (const k of ['scope_key', 'session_id', 'stream_id'] as const) {
      insist(e[k] === f.recovery[k], 'RECOVERY_SCOPE_MISMATCH');
    }
  }
  const type = e.event_type as string, match = type.startsWith('EXISTING_');
  const candidate = ['CANDIDATE_BOUND', 'CANDIDATE_PREPARED', 'PUBLICATION_COMMITTED',
    'CANDIDATE_CONFLICT_RECORDED'].includes(type) || match;
  const discovery = ['OUTCOME_UNKNOWN_RECORDED', 'RECOVERY_RESOLUTION_RECORDED'].includes(type);
  const ownerChange = ['CANDIDATE_BOUND', 'CANDIDATE_PREPARED', 'PUBLICATION_COMMITTED'].includes(type)
    || (type === 'INVOCATION_FAILURE_OBSERVED' && e.failure_stage === 'CORE_PRE_DISPATCH');
  const allowed = new Set<string>(JOURNAL_FIELDS.slice(0, 11));
  if (match || discovery) allowed.add('secondary_evidence_kind');
  if (!match && !discovery && type !== 'CANDIDATE_CONFLICT_RECORDED') {
    insist(e.comparison_result === 'NOT_PERFORMED', 'UNSUPPORTED_COMPARISON');
  }
  for (const k of ['granted_evidence_events', 'granted_evidence_bytes', 'result_projection', 'comparison_result']) allowed.add(k);
  if (candidate || discovery) for (const k of candidateFields) allowed.add(k);
  if ((candidate && type !== 'CANDIDATE_CONFLICT_RECORDED') || discovery) {
    allowed.add('canonical_permit_id'); allowed.add('canonical_record_id');
  }
  if (match || discovery || type === 'CANDIDATE_CONFLICT_RECORDED') {
    allowed.add('comparison_permit_id'); allowed.add('comparison_record_id');
  }
  if (discovery) for (const k of JOURNAL_FIELDS.filter(k => k.startsWith('discovered_'))) allowed.add(k);
  if (ownerChange) for (const k of ['affected_permit_id', 'permit_before', 'permit_after']) allowed.add(k);
  if (['CONSTRUCTION_FAILURE_OBSERVED', 'INVOCATION_FAILURE_OBSERVED'].includes(type)) {
    allowed.add('failure_stage'); allowed.add('failure_code');
  }
  if (type === 'CANDIDATE_CONFLICT_RECORDED') allowed.add('conflict_kind');
  if (discovery || ['CANDIDATE_CONFLICT_RECORDED', 'INVOCATION_QUARANTINED'].includes(type)) allowed.add('block_reason');
  if (type !== 'INVOCATION_ADMITTED' && type !== 'ADAPTER_ADMISSION_REFUSED'
    && type !== 'CONSTRUCTION_FAILURE_OBSERVED' && type !== 'CANDIDATE_BOUND') {
    for (const k of ['evidence_invocation_id', 'evidence_event_no', 'evidence_record_id', 'evidence_commit_id']) allowed.add(k);
  }
  if (['EXISTING_PUBLICATION_MATCHED', 'PUBLICATION_COMMITTED', 'ACK_OBSERVED',
    'RECOVERY_RESOLUTION_RECORDED'].includes(type)) {
    for (const k of JOURNAL_FIELDS.filter(k => k.startsWith('observed_receipt_'))) allowed.add(k);
  }
  for (const k of JOURNAL_FIELDS) {
    insist(allowed.has(k) || e[k] === null, 'UNSUPPORTED_EVENT_EVIDENCE');
    if (typeof e[k] === 'string') insist((e[k] as string).length > 0, 'EMPTY_EVENT_FIELD');
  }
  for (const group of [candidateFields, ['failure_stage', 'failure_code'],
    ['affected_permit_id', 'permit_before', 'permit_after'],
    ['evidence_invocation_id', 'evidence_event_no'],
    JOURNAL_FIELDS.filter(k => k.startsWith('observed_receipt_')),
    JOURNAL_FIELDS.filter(k => k.startsWith('discovered_'))]) {
    insist(group.every(k => e[k as keyof InvocationEvent] === null)
      || group.every(k => e[k as keyof InvocationEvent] !== null), 'PARTIAL_EVENT_EVIDENCE');
  }
  if (e.evidence_invocation_id !== null) {
    insist(Number.isSafeInteger(e.evidence_event_no) && (e.evidence_event_no as number) > 0, 'INVALID_EVIDENCE_POSITION');
    const ref = f.history?.find(x => x.invocation_id === e.evidence_invocation_id && x.event_no === e.evidence_event_no);
    insist(ref && ref.event_id === invocationEventId(ref.invocation_id as string, ref.event_no as number),
      'MISSING_REFERENCED_EVIDENCE');
    for (const k of ['scope_key', 'session_id', 'stream_id'] as const) insist(ref[k] === e[k], 'EVIDENCE_SCOPE_MISMATCH');
    insist(ref.invocation_id !== e.invocation_id || (ref.event_no as number) < (e.event_no as number), 'FORWARD_EVIDENCE_REFERENCE');
  }
  if (e.evidence_record_id !== null || e.evidence_commit_id !== null) {
    insist(f.record && e.evidence_record_id === f.record.id && f.record.scope_key === e.scope_key
      && f.record.session_id === e.session_id && f.record.stream_id === e.stream_id
      && (e.evidence_commit_id === null || e.evidence_commit_id === f.record.commit_id),
    'EVIDENCE_RECORD_MISMATCH');
  }
  if (e.comparison_permit_id !== null) {
    insist(f.permit && f.permit.id === e.comparison_permit_id
      && f.permit.session_id === e.session_id && f.permit.stream_id === e.stream_id,
    'COMPARISON_OWNER_MISMATCH');
  }
  if (e.comparison_record_id !== null) {
    insist(f.record && f.record.id === e.comparison_record_id && f.record.scope_key === e.scope_key
      && f.record.session_id === e.session_id && f.record.stream_id === e.stream_id
      && (e.comparison_permit_id === null || f.record.owner_permit_id === e.comparison_permit_id),
    'COMPARISON_RECORD_MISMATCH');
  }
  if (e.discovered_record_id !== null) insist(e.comparison_result === 'PURGED', 'UNSUPPORTED_DISCOVERY');
  if (e.event_type !== 'INVOCATION_ADMITTED') {
    const o = f.observation;
    insist(o && o.kind === e.evidence_kind, 'MISSING_TYPED_OBSERVATION');
    for (const k of ['event_id', 'invocation_id', 'scope_key', 'session_id', 'stream_id'] as const) {
      insist(o[k] === e[k], 'OBSERVATION_IDENTITY_MISMATCH');
    }
  }
}
function observeCandidate(p: Record<InvocationField, any>, e: InvocationEvent, f: ReductionFacts): void {
  insist(!['NOT_ADMITTED', 'CONSTRUCTION_FAILED', 'CORE_NOT_DISPATCHED'].includes(p.capture_fact),
    'CANDIDATE_AFTER_NO_CAPTURE');
  insist(f.input instanceof Uint8Array && e.candidate_length === f.input.byteLength
    && e.candidate_digest === createHash('sha256').update(f.input).digest('hex'), 'MISSING_ORIGINAL_BYTES');
  member(e.candidate_kind, ['GPS_POSITION_CALLBACK', 'CAPTURE_EVENT']);
  insist(typeof e.candidate_record_id === 'string' && Number.isSafeInteger(e.candidate_sequence)
    && (e.candidate_sequence as number) > 0, 'INVALID_CANDIDATE');
  for (const k of candidateFields) {
    insist(p[k] === null || p[k] === e[k], 'CANDIDATE_REASSIGNMENT'); p[k] = e[k];
  }
  p.capture_fact = 'CANDIDATE_KNOWN';
  if (p.origin === 'COORDINATOR') p.adapter_capture_admitted = 1;
}
function canonicalPermit(p: Record<InvocationField, any>, e: InvocationEvent, f: ReductionFacts): PermitFacts {
  const owner = f.permit;
  insist(owner, 'MISSING_CANONICAL_PERMIT'); orderedData(owner, PERMIT_FIELDS);
  insist(owner.id === (e.canonical_permit_id ?? p.canonical_permit_id) && owner.session_id === p.session_id
    && owner.stream_id === p.stream_id, 'PERMIT_SCOPE_MISMATCH');
  for (const [a, b] of [['record_id', 'candidate_record_id'], ['sequence', 'candidate_sequence'],
    ['kind', 'candidate_kind'], ['candidate_length', 'candidate_length'], ['candidate_digest', 'candidate_digest']] as const) {
    insist(owner[a] === p[b], 'PERMIT_CANDIDATE_MISMATCH');
  }
  insist(p.canonical_permit_id === null || p.canonical_permit_id === owner.id, 'OWNER_REASSIGNMENT');
  if (owner.creating_invocation_id !== p.id) {
    const original = f.ownerInvocation;
    insist(original, 'MISSING_OWNER_INVOCATION'); validateInvocationState(original);
    insist(original.id === owner.creating_invocation_id && original.scope_key === p.scope_key
      && original.id === `raw-invocation:v1:${JSON.stringify([f.incarnation, original.creation_counter])}`
      && original.session_id === p.session_id && original.stream_id === p.stream_id
      && original.canonical_permit_id === owner.id && original.original_writer_epoch === owner.writer_epoch
      && original.origin === owner.origin, 'OWNER_INVOCATION_MISMATCH');
  } else insist(owner.writer_epoch === p.original_writer_epoch && owner.origin === p.origin,
    'ORIGINAL_WRITER_REASSIGNMENT');
  return owner;
}
function retainedRecord(p: Record<InvocationField, any>, e: InvocationEvent, f: ReductionFacts): RecordFacts {
  const owner = canonicalPermit(p, e, f), r = f.record;
  insist(r && r.scope_key === p.scope_key && r.session_id === p.session_id
    && r.stream_id === p.stream_id && r.id === p.candidate_record_id
    && r.owner_permit_id === owner.id && owner.retained_record_id === r.id, 'RECORD_OWNERSHIP_MISMATCH');
  insist(r.kind === p.candidate_kind && r.sequence === p.candidate_sequence
    && r.length === p.candidate_length && r.digest === p.candidate_digest
    && r.lifecycle_state === owner.state, 'RECORD_PHASE_MISMATCH');
  insist(r.purged === 0 && r.bytes instanceof Uint8Array && r.bytes.byteLength === r.length
    && createHash('sha256').update(r.bytes).digest('hex') === r.digest, 'MISSING_RETAINED_CUSTODY');
  if (f.input) insist(f.input.length === r.bytes.length && f.input.every((v, i) => v === r.bytes![i]), 'BYTE_INEQUALITY');
  if (e.evidence_record_id !== null) insist(e.evidence_record_id === r.id, 'EVIDENCE_RECORD_MISMATCH');
  if (e.evidence_commit_id !== null) insist(e.evidence_commit_id === r.commit_id, 'EVIDENCE_RECEIPT_MISMATCH');
  return r;
}
function publicationReceipt(p: Record<InvocationField, any>, e: InvocationEvent, f: ReductionFacts): void {
  const r = retainedRecord(p, e, f);
  insist(r.published === 1 && Number.isSafeInteger(r.publication_counter) && r.publication_counter! > 0
    && Number.isSafeInteger(r.ordinal) && r.ordinal! > 0 && r.commit_id
    === `raw-publication:v1:${JSON.stringify([f.incarnation, r.publication_counter])}`, 'INVALID_PUBLICATION_RECEIPT');
  const values = [r.id, r.commit_id, r.ordinal, r.length];
  for (let i = 0; i < receiptFields.length; i++) {
    const k = receiptFields[i], observed = e[k.replace('receipt_', 'observed_receipt_') as keyof InvocationEvent];
    insist(observed === values[i] && (p[k] === null || p[k] === values[i]), 'RECEIPT_REASSIGNMENT');
    p[k] = values[i];
  }
}
function permitTransition(e: InvocationEvent, f: ReductionFacts, from: string, to: string): void {
  const before = f.permitBefore, after = f.permit;
  insist(before && after && e.affected_permit_id === after.id, 'MISSING_PERMIT_TRANSITION');
  insist(e.permit_before === permitFactsImage(before) && e.permit_after === permitFactsImage(after),
    'PERMIT_IMAGE_MISMATCH');
  for (const k of ['id', 'session_id', 'stream_id', 'creating_invocation_id', 'writer_epoch', 'origin'] as const) {
    insist(before[k] === after[k], 'PERMIT_IDENTITY_REASSIGNMENT');
  }
  for (const k of ['record_id', 'sequence', 'kind', 'candidate_length', 'candidate_digest'] as const) {
    insist(before[k] === null || before[k] === after[k], 'PERMIT_CANDIDATE_REASSIGNMENT');
  }
  insist(before.state === from && before.last_confirmed_phase === from
    && after.state === to && after.last_confirmed_phase === (to === 'KNOWN_FAILURE' ? 'RESERVED' : to),
  'INVALID_PERMIT_PHASE');
}

/**
 * Derives all 42 values from P0/prior + typed event/facts, never from result_projection.
 * Exact duplicate lookup needs the original committed event, not just an ID/hash.
 */
export function reduceInvocation(
  prior: InvocationProjection | null, e: InvocationEvent, f: ReductionFacts, committedHead?: InvocationEvent,
): InvocationProjection {
  validateEvent(e, f);
  if (prior) {
    validateInvocationState(prior);
    insist(prior.id === `raw-invocation:v1:${JSON.stringify([f.incarnation, prior.creation_counter])}`,
      'REPOSITORY_INCARNATION_MISMATCH');
    // Duplicate replay is not an escape from the prior Invocation's identity.
    for (const [a, b] of [['invocation_id', 'id'], ['scope_key', 'scope_key'], ['session_id', 'session_id'],
      ['stream_id', 'stream_id'], ['original_writer_epoch', 'original_writer_epoch']] as const) {
      insist(e[a] === prior[b], 'INVOCATION_IDENTITY_MISMATCH');
    }
    if (e.event_no === prior.head_event_no && committedHead) {
      insist(journalImage(e) === journalImage(committedHead)
        && e.result_projection === invocationProjectionImage(prior), 'EVENT_REPLAY_CONFLICT');
      return prior;
    }
    insist(e.event_no === (prior.head_event_no as number) + 1, 'NONCONTIGUOUS_EVENT');
    insist(e.event_type !== 'INVOCATION_ADMITTED', 'DUPLICATE_ADMISSION');
    if (prior.failure_kind === 'CORE_DISPATCH_PREVENTED' && prior.settled === 0) {
      insist(e.event_type === 'INVOCATION_SETTLED', 'D9A_SETTLEMENT_MUST_FOLLOW');
    }
    if (prior.origin === 'RECOVERY_SURVIVOR') insist(e.actor_category === 'CORE_RECOVERY', 'RECOVERY_ACTOR_REQUIRED');
    if (prior.settled === 1) member(e.event_type, ['RECOVERY_RESOLUTION_RECORDED', 'ACK_OBSERVED'], 'ALREADY_SETTLED');
    if (prior.disposition === 'QUARANTINED_INVOCATION') {
      insist(e.event_type === 'RECOVERY_RESOLUTION_RECORDED' && e.comparison_result === 'PURGED', 'QUARANTINE_TERMINAL');
    }
  } else insist(e.event_type === 'INVOCATION_ADMITTED' && e.event_no === 1, 'ADMISSION_REQUIRED');
  const p: Record<InvocationField, any> = prior ? { ...prior }
    : Object.fromEntries(INVOCATION_FIELDS.map(k => [k, null])) as Record<InvocationField, any>;
  const type = e.event_type;
  if (type === 'INVOCATION_ADMITTED') {
    const a = f.allocation, permit = f.permit;
    insist(a && a.incarnation === f.incarnation && permit, 'MISSING_ADMISSION_FACTS');
    insist(e.invocation_id === `raw-invocation:v1:${JSON.stringify([a.incarnation, a.creation_counter])}`,
      'INVALID_CORE_INVOCATION_ID');
    for (const k of ['scope_key', 'session_id', 'stream_id', 'original_writer_epoch'] as const) {
      insist(e[k] === a[k], 'ADMISSION_SCOPE_MISMATCH');
    }
    if (a.origin === 'RECOVERY_SURVIVOR') insist(e.actor_category === 'CORE_RECOVERY'
      && a.close_high_water !== null && a.invocation_no > a.close_high_water
      && a.related_invocation_id === null && a.resolution_epoch === e.resolution_epoch, 'INVALID_SURVIVOR_NUMBER');
    else insist(a.close_high_water === null && a.resolution_epoch === null
      && e.actor_category === 'CORE_WRITER', 'ORDINARY_ADMISSION_CLOSED');
    if (a.related_invocation_id !== null) {
      const related = f.relatedInvocation;
      insist(related, 'MISSING_RELATED_INVOCATION'); validateInvocationState(related);
      insist(related.id === a.related_invocation_id && related.scope_key === a.scope_key
        && related.session_id === a.session_id && related.stream_id === a.stream_id, 'RELATED_INVOCATION_MISMATCH');
    }
    orderedData(permit, PERMIT_FIELDS);
    insist(typeof permit.id === 'string' && permit.id.length > 0
      && permit.state === 'RESERVED' && permit.last_confirmed_phase === 'RESERVED'
      && permit.creating_invocation_id === e.invocation_id && permit.session_id === e.session_id
      && permit.stream_id === e.stream_id && permit.writer_epoch === a.original_writer_epoch
      && permit.origin === a.origin && permit.record_id === null, 'INVALID_ADMISSION_PERMIT');
    for (const key of ['sequence', 'kind', 'candidate_length', 'candidate_digest', 'retained_record_id'] as const) {
      insist(permit[key] === null, 'INVALID_ADMISSION_PERMIT');
    }
    Object.assign(p, { id: e.invocation_id, ...Object.fromEntries([
      'scope_key', 'session_id', 'stream_id', 'origin', 'original_writer_epoch', 'invocation_no',
      'creation_counter', 'related_invocation_id', 'resolution_epoch', 'reserve_record',
      'reserve_ride', 'reserved_payload_bytes',
    ].map(k => [k, a[k as keyof AllocationFacts]])), core_admitted: 1, resolution_relationship: 'NONE',
    disposition: 'AWAITING_CANDIDATE', settled: 0, capture_fact: 'PENDING', storage_status: 'PENDING',
    failure_observed: 0, reserved_evidence_events: 0, reserved_evidence_bytes: 0 });
    for (const k of ['reserve_record', 'reserve_ride', 'reserved_payload_bytes'] as const) {
      insist(permit[k] === p[k], 'ADMISSION_RESERVATION_MISMATCH');
    }
  } else if (type === 'ADAPTER_ADMISSION_REFUSED' || type === 'CONSTRUCTION_FAILURE_OBSERVED') {
    insist(p.origin === 'COORDINATOR' && p.disposition === 'AWAITING_CANDIDATE'
      && p.candidate_record_id === null, 'INVALID_PRECAPTURE_STATE');
    const refused = type === 'ADAPTER_ADMISSION_REFUSED';
    insist(f.observation!.outcome === (refused ? 'REFUSED' : 'CONSTRUCTION_FAILURE'), 'WRONG_ADAPTER_OUTCOME');
    Object.assign(p, { adapter_capture_admitted: refused ? 0 : 1,
      capture_fact: refused ? 'NOT_ADMITTED' : 'CONSTRUCTION_FAILED', storage_status: 'NONE',
      disposition: refused ? 'ADMISSION_REFUSED' : 'KNOWN_INVOCATION_FAILURE' });
    if (!refused) Object.assign(p, { failure_observed: 1, failure_kind: 'CONSTRUCTION_NO_CANDIDATE',
      failure_stage: e.failure_stage, failure_code: e.failure_code });
  } else if (type === 'CANDIDATE_BOUND') {
    member(p.disposition, ['AWAITING_CANDIDATE', 'UNKNOWN_INVOCATION_OUTCOME']);
    insist(e.comparison_result === 'NOT_PERFORMED' && e.canonical_record_id === null, 'INVALID_BINDING');
    insist(f.observation!.outcome === 'CANDIDATE', 'WRONG_CANDIDATE_OBSERVATION');
    observeCandidate(p, e, f); canonicalPermit(p, e, f);
    insist(f.permit!.creating_invocation_id === p.id, 'BINDING_EXISTING_OWNER');
    permitTransition(e, f, 'RESERVED', 'BOUND');
    Object.assign(p, { canonical_permit_id: e.canonical_permit_id,
      resolution_relationship: 'CREATED_OWNER', disposition: 'CANDIDATE_RESOLVED' });
  } else if (type === 'CANDIDATE_PREPARED' || type === 'PUBLICATION_COMMITTED') {
    insist(['CANDIDATE_RESOLVED', 'KNOWN_INVOCATION_FAILURE'].includes(p.disposition)
      && p.capture_fact === 'CANDIDATE_KNOWN' && p.resolution_relationship === 'CREATED_OWNER',
      'INVALID_STORAGE_TRANSITION');
    for (const k of candidateFields) insist(p[k] === e[k], 'CANDIDATE_REASSIGNMENT');
    const publish = type === 'PUBLICATION_COMMITTED';
    insist(f.observation!.outcome === (publish ? 'PUBLISHED' : 'PREPARED'), 'WRONG_STORAGE_OBSERVATION');
    insist((publish ? p.storage_status === 'PREPARED' : p.canonical_record_id === null)
      && e.comparison_result === 'NOT_PERFORMED' && e.canonical_record_id === p.candidate_record_id,
    'INVALID_STORAGE_TRANSITION');
    const r = retainedRecord(p, e, f);
    permitTransition(e, f, publish ? 'PREPARED' : 'BOUND', publish ? 'PUBLISHED' : 'PREPARED');
    insist(publish ? r.published === 1 : r.published === 0
      && r.commit_id === null && r.ordinal === null && r.publication_counter === null, 'INVALID_PUBLICATION_FACTS');
    p.canonical_record_id = r.id; p.storage_status = publish ? 'PUBLISHED' : 'PREPARED';
    if (publish) publicationReceipt(p, e, f);
    else Object.assign(p, { reserve_record: 0, reserve_ride: 0, reserved_payload_bytes: 0 });
  } else if (type === 'EXISTING_CANDIDATE_MATCHED' || type === 'EXISTING_PUBLICATION_MATCHED') {
    insist(f.observation!.outcome === 'MATCHED', 'WRONG_MATCH_OBSERVATION');
    insist(p.origin !== 'COORDINATOR', 'SEQUENCE_POLICY_UNRESOLVED');
    member(p.disposition, ['AWAITING_CANDIDATE', 'CANDIDATE_RESOLVED', 'EXISTING_CANDIDATE_MATCH']);
    if (e.comparison_result === 'EXACT') observeCandidate(p, e, f);
    else insist(e.comparison_result === 'NOT_PERFORMED' && e.evidence_invocation_id !== null
      && p.canonical_record_id !== null && p.canonical_permit_id === e.canonical_permit_id
      && (e.evidence_kind === 'RETAINED_CANONICAL_CUSTODY'
        || e.secondary_evidence_kind === 'RETAINED_CANONICAL_CUSTODY'), 'UNPROVEN_EXACT_MATCH');
    const r = retainedRecord(p, e, f), attempt = f.attemptPermit;
    if (attempt) orderedData(attempt, PERMIT_FIELDS);
    insist(f.permit!.creating_invocation_id !== p.id && attempt
      && attempt.creating_invocation_id === p.id && attempt.state === 'RESOLVED_EXISTING'
      && attempt.last_confirmed_phase === 'RESERVED' && attempt.retained_record_id === null
      && attempt.id !== f.permit!.id && attempt.writer_epoch === p.original_writer_epoch
      && attempt.origin === p.origin && attempt.session_id === p.session_id
      && attempt.stream_id === p.stream_id, 'INVALID_NONOWNER');
    // The resolving Invocation/Journal carries the Candidate; P1 never owns it.
    for (const k of ['record_id', 'sequence', 'kind', 'candidate_length', 'candidate_digest'] as const) {
      insist(attempt[k] === null, 'NONOWNER_CANDIDATE_MISMATCH');
    }
    const publication = type === 'EXISTING_PUBLICATION_MATCHED';
    member(r.lifecycle_state, publication ? ['PUBLISHED'] : ['PREPARED']);
    Object.assign(p, { canonical_permit_id: e.canonical_permit_id, canonical_record_id: r.id,
      resolution_relationship: publication ? 'EXISTING_PUBLICATION' : 'EXISTING_OWNER',
      disposition: publication ? 'EXISTING_PUBLICATION_MATCH' : 'EXISTING_CANDIDATE_MATCH',
      storage_status: publication ? 'PUBLISHED' : 'PREPARED' });
    if (publication) {
      insist(e.evidence_kind === 'EXISTING_PUBLICATION' || e.secondary_evidence_kind === 'EXISTING_PUBLICATION',
        'MISSING_PUBLICATION_EVIDENCE'); publicationReceipt(p, e, f);
    }
  } else if (type === 'INVOCATION_FAILURE_OBSERVED') {
    const prevented = e.failure_stage === 'CORE_PRE_DISPATCH' && e.failure_code === 'DISPATCH_PREVENTED';
    insist(e.failure_stage !== null && e.failure_code !== null, 'MISSING_FAILURE_EVIDENCE');
    insist(f.observation!.outcome === (prevented ? 'CORE_NOT_DISPATCHED' : 'FAILED'), 'WRONG_FAILURE_OUTCOME');
    if (prevented) {
      insist(p.origin === 'COORDINATOR' && p.disposition === 'AWAITING_CANDIDATE'
        && p.candidate_record_id === null && p.adapter_capture_admitted === null, 'UNPROVEN_NON_ENTRY');
      permitTransition(e, f, 'RESERVED', 'KNOWN_FAILURE');
      insist(f.permit!.failure_kind === 'CORE_DISPATCH_PREVENTED'
        && f.permit!.record_id === null && f.permit!.retained_record_id === null, 'INVALID_PREVENTION_PERMIT');
      Object.assign(p, { capture_fact: 'CORE_NOT_DISPATCHED', storage_status: 'NONE',
        disposition: 'KNOWN_INVOCATION_FAILURE' });
    } else if (p.disposition !== 'UNKNOWN_INVOCATION_OUTCOME') p.disposition = 'KNOWN_INVOCATION_FAILURE';
    if (p.failure_observed === 0) Object.assign(p, { failure_observed: 1,
      failure_kind: prevented ? 'CORE_DISPATCH_PREVENTED' : 'INVOCATION_FAILURE',
      failure_stage: e.failure_stage, failure_code: e.failure_code });
  } else if (type === 'OUTCOME_UNKNOWN_RECORDED' || type === 'RECOVERY_RESOLUTION_RECORDED') {
    const recovery = type === 'RECOVERY_RESOLUTION_RECORDED';
    insist(f.observation!.outcome === (recovery ? 'RECOVERY' : 'UNKNOWN'), 'WRONG_RESOLUTION_OBSERVATION');
    if (recovery) insist(e.actor_category === 'CORE_RECOVERY', 'RECOVERY_ACTOR_REQUIRED');
    else insist(!['KNOWN_INVOCATION_FAILURE', 'CONFLICTING_CANDIDATE', 'QUARANTINED_INVOCATION']
      .includes(p.disposition), 'PROTECTED_DISPOSITION');
    if (e.comparison_result === 'PURGED') {
      const r = f.record;
      insist(e.evidence_kind === 'EXISTING_PUBLICATION' || e.secondary_evidence_kind === 'EXISTING_PUBLICATION',
        'MISSING_PUBLICATION_EVIDENCE');
      insist(r && r.purged === 1 && r.bytes === null && r.published === 1
        && r.scope_key === p.scope_key && r.session_id === p.session_id && r.stream_id === p.stream_id
        && r.id === e.discovered_record_id && r.owner_permit_id === e.discovered_owner_permit_id
        && r.commit_id === e.discovered_commit_id && r.ordinal === e.discovered_ordinal
        && r.length === e.discovered_length && r.publication_counter === e.discovered_publication_counter
        && r.commit_id === `raw-publication:v1:${JSON.stringify([f.incarnation, r.publication_counter])}`
        && e.comparison_record_id === r.id && e.comparison_permit_id === r.owner_permit_id
        && e.discovered_purged === 1 && e.canonical_permit_id === null && e.canonical_record_id === null,
      'INVALID_PURGED_DISCOVERY');
      insist(p.origin !== 'COORDINATOR' || p.adapter_capture_admitted === 1, 'PURGE_IS_NOT_CAPTURE_ADMISSION');
      observeCandidate(p, e, f); p.storage_status = 'PURGED'; p.purged_discovery_event_id = e.event_id;
    } else {
      member(e.comparison_result, ['NOT_PERFORMED', 'UNAVAILABLE'], 'UNSUPPORTED_RECOVERY_EVIDENCE');
      insist((e.canonical_permit_id === null || e.canonical_permit_id === p.canonical_permit_id)
        && (e.canonical_record_id === null || e.canonical_record_id === p.canonical_record_id),
      'RECOVERY_CANNOT_INVENT_OWNER');
      if (e.candidate_record_id !== null) observeCandidate(p, e, f);
      if (recovery && f.record) {
        insist(p.canonical_record_id === f.record.id, 'RECOVERY_CANNOT_INVENT_OWNER');
        const r = retainedRecord(p, e, f);
        member(r.lifecycle_state, ['PREPARED', 'PUBLISHED']);
        if (r.published) { publicationReceipt(p, e, f); p.storage_status = 'PUBLISHED'; }
        else p.storage_status = 'PREPARED';
      } else if (e.evidence_kind === 'AUTHORITATIVE_ABSENCE') {
        insist(recovery && f.exclusion && f.exclusion.invocation_id === p.id
          && f.exclusion.event_id === e.event_id && f.exclusion.writer_epoch === p.original_writer_epoch
          && f.exclusion.epoch === e.resolution_epoch && p.canonical_record_id === null, 'MISSING_EXCLUSION_PROOF');
        p.storage_status = 'ABSENT';
      }
    }
    if (!['KNOWN_INVOCATION_FAILURE', 'CONFLICTING_CANDIDATE', 'QUARANTINED_INVOCATION'].includes(p.disposition)) {
      p.disposition = 'UNKNOWN_INVOCATION_OUTCOME';
    }
  } else if (type === 'CANDIDATE_CONFLICT_RECORDED') {
    insist(f.observation!.outcome === 'CONFLICT', 'WRONG_CONFLICT_OBSERVATION');
    insist(e.comparison_result === 'DIFFERENT' && e.conflict_kind === 'BYTE_INEQUALITY',
      'SEQUENCE_POLICY_UNRESOLVED');
    const r = f.record;
    insist(r && r.scope_key === p.scope_key && r.session_id === p.session_id
      && r.stream_id === p.stream_id && r.id === e.candidate_record_id && r.bytes && f.input
      && r.purged === 0 && r.length === r.bytes.byteLength
      && createHash('sha256').update(r.bytes).digest('hex') === r.digest
      && (r.bytes.length !== f.input.length || r.bytes.some((v, i) => v !== f.input![i])), 'UNPROVEN_BYTE_CONFLICT');
    if (p.candidate_record_id === null) observeCandidate(p, e, f);
    p.disposition = 'CONFLICTING_CANDIDATE';
  } else if (type === 'INVOCATION_QUARANTINED') {
    insist(f.observation!.outcome === 'QUARANTINED', 'WRONG_QUARANTINE_OBSERVATION');
    member(e.block_reason, ['CANDIDATE_CONFLICT', 'RECORD_INTEGRITY', 'PROTOCOL_VIOLATION']);
    p.disposition = 'QUARANTINED_INVOCATION';
  } else if (type === 'ACK_OBSERVED') {
    insist(e.actor_category === 'CORE_WRITER' && p.ack_observed === null && f.observation!.outcome === 'ACK'
      && p.storage_status === 'PUBLISHED', 'INVALID_ACK_OWNERSHIP');
    publicationReceipt(p, e, f); p.ack_observed = 1;
  } else if (type === 'INVOCATION_SETTLED') {
    insist(p.disposition !== 'AWAITING_CANDIDATE' && p.settled === 0
      && f.observation!.outcome === 'SETTLED' && f.release, 'INVALID_SETTLEMENT');
    p.settled = 1;
  }
  p.head_event_no = e.event_no; p.head_event_id = e.event_id;
  if (e.actor_category === 'CORE_RECOVERY') p.resolution_epoch = e.resolution_epoch;
  const charge = journalChargeBytes(e, p);
  p.reserved_evidence_events = evidenceBalance(prior?.reserved_evidence_events as number ?? 0, f.grants.events, 1);
  p.reserved_evidence_bytes = evidenceBalance(prior?.reserved_evidence_bytes as number ?? 0, f.grants.bytes, charge);
  if (type === 'INVOCATION_SETTLED') {
    for (const k of INVOCATION_BALANCES) {
      insist(f.release![k] === p[k], 'UNPROVEN_RESERVATION_RELEASE'); p[k] = 0;
    }
  }
  const result = Object.freeze(p);
  validateInvocationState(result);
  insist(invocationProjectionImage(result) === e.result_projection, 'PROJECTION_DIVERGENCE');
  return result;
}
export function insist(condition: unknown, code: string): asserts condition {
  if (!condition) throw new PersistenceError(code);
}
export function terminal(state: string): boolean { return state.startsWith('FINALIZED_'); }
export function scopeKey(scope: RawScope): string {
  const fields = ['ownerAccountId', 'motorcycleId', 'rideId', 'scopeFenceId'] as const;
  insist(scope !== null && typeof scope === 'object' && Object.keys(scope).length === 4, 'INVALID_SCOPE');
  for (const key of fields) insist(typeof scope[key] === 'string' && scope[key].trim().length > 0
    && !/[\u0000-\u001f\u007f]/u.test(scope[key]), 'INVALID_SCOPE');
  return JSON.stringify(fields.map(key => scope[key]));
}
export function accountKey(scope: RawScope): string { return JSON.stringify(scope.ownerAccountId); }
export function rideKey(scope: RawScope): string {
  return JSON.stringify([scope.ownerAccountId, scope.motorcycleId, scope.rideId]);
}
export function nextSafe(value: unknown): number {
  insist(Number.isSafeInteger(value) && (value as number) > 0 && (value as number) < Number.MAX_SAFE_INTEGER,
    'COUNTER_EXHAUSTED');
  return (value as number) + 1;
}
export function validatePolicy(p: Policy): void {
  insist(p !== null && typeof p === 'object', 'EXPLICIT_POLICY_REQUIRED');
  const keys = ['maxActiveSessions', 'maxStreamsPerSession', 'maxStreams', 'maxCoordinatorInFlight',
    'maxPendingOperations', 'maxPendingBytes', 'maxPreparedRecords', 'maxPreparedBytes',
    'maxPublishedRecords', 'maxPublishedBytes', 'maxSessionRecords', 'maxSessionBytes',
    'maxAccountRecords', 'maxAccountBytes', 'maxRepositoryRecords', 'maxRepositoryBytes',
    'recoveryPageSize', 'maxRecoveryConcurrency', 'operationBudgetMs', 'drainBudgetMs',
    'recoveryBudgetMs', 'maxMetadataRows', 'maxWalBytes', 'maxDatabaseBytes',
    'maxInspectionSnapshotBytes', 'maxInspectionScratchBytes', 'maxInspectionSnapshots',
    'maxInspectionProcesses', 'maxInspectionOutputBytes', 'maxInspectionBufferBytes',
    'inspectionCopyChunkBytes', 'inspectionScratchAllowanceBytes', 'inspectionLockWaitMs',
    'inspectionBudgetMs', 'inspectionLeaseBudgetMs'] as const;
  dataFields(p, ['raw', 'parser', ...keys], 'INVALID_POLICY_FIELDS');
  for (const key of keys) insist(Number.isSafeInteger(p[key]) && p[key] > 0, 'INVALID_POLICY');
  insist(p.inspectionCopyChunkBytes <= p.maxInspectionBufferBytes, 'INVALID_INSPECTION_CHUNK_LIMIT');
  insist(p.inspectionLockWaitMs <= p.inspectionBudgetMs
    && p.inspectionBudgetMs <= p.inspectionLeaseBudgetMs, 'INVALID_INSPECTION_DEADLINES');
  insist(p.raw && p.parser, 'EXPLICIT_POLICY_REQUIRED');
  for (const key of ['maxBytes', 'maxDepth', 'maxTokens', 'maxContainerEntries', 'maxStringCodeUnits'] as const) {
    insist(Number.isSafeInteger(p.parser[key]) && p.parser[key] > 0, 'INVALID_PARSER_LIMITS');
  }
}
