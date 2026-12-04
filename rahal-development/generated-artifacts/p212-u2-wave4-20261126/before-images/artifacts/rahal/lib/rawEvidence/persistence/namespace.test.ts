import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, scope, event, proposedPolicy } from './sqlite.node.test.ts';
import {
  INVOCATION_FIELDS, INVOCATION_BALANCES, invocationProjectionImage,
  invocationProjectionChargeImage, validateInvocationShape, evidenceBalance,
  validatePolicy, inspectionResourceRequirements, inspectionOutputAccounting,
  requireInspectionTimingContract, type InspectionTimingBudget,
  type InspectionMeasurements, type Policy, type InvocationProjection,
} from './model.ts';

const inspectionFields = [
  'maxInspectionSnapshotBytes', 'maxInspectionScratchBytes', 'maxInspectionSnapshots',
  'maxInspectionProcesses', 'maxInspectionOutputBytes', 'maxInspectionBufferBytes',
  'inspectionCopyChunkBytes', 'inspectionScratchAllowanceBytes', 'inspectionLockWaitMs',
  'inspectionBudgetMs', 'inspectionLeaseBudgetMs',
] as const;
test('pure: every inspection Policy field is required and a positive safe integer', () => {
  assert.doesNotThrow(() => validatePolicy(proposedPolicy));
  for (const key of inspectionFields) {
    const missing = { ...proposedPolicy }; delete (missing as Record<string, unknown>)[key];
    assert.throws(() => validatePolicy(missing), /INVALID_POLICY/);
    for (const value of [undefined, null, 0, -1, 0.5, NaN, Infinity, -Infinity,
      Number.MAX_SAFE_INTEGER + 1, '1', 1n]) {
      assert.throws(() => validatePolicy({ ...proposedPolicy, [key]: value } as Policy), /INVALID_POLICY/);
    }
  }
});
test('pure: Policy rejects unknown, inherited and accessor configuration without invoking getters', () => {
  assert.throws(() => validatePolicy({ ...proposedPolicy, inspectionBudegtMs: 1 } as Policy), /INVALID_POLICY_FIELDS/);
  assert.throws(() => validatePolicy({ ...proposedPolicy, [Symbol('inspection')]: 1 }), /INVALID_POLICY_FIELDS/);
  assert.throws(() => validatePolicy(Object.create(proposedPolicy)), /INVALID_POLICY_FIELDS/);
  const getter = { ...proposedPolicy };
  Object.defineProperty(getter, 'inspectionBudgetMs', { get() { throw new Error('must not execute'); } });
  assert.throws(() => validatePolicy(getter), /INVALID_POLICY_FIELDS/);
  for (const patch of [
    { inspectionCopyChunkBytes: proposedPolicy.maxInspectionBufferBytes + 1 },
    { inspectionLockWaitMs: proposedPolicy.inspectionBudgetMs + 1 },
    { inspectionBudgetMs: proposedPolicy.inspectionLeaseBudgetMs + 1 },
  ]) assert.throws(() => validatePolicy({ ...proposedPolicy, ...patch }), /INVALID_INSPECTION/);
  assert.doesNotThrow(() => validatePolicy({ ...proposedPolicy,
    inspectionCopyChunkBytes: proposedPolicy.maxInspectionBufferBytes,
    inspectionLockWaitMs: 100, inspectionBudgetMs: 100, inspectionLeaseBudgetMs: 100 }));
});
const measured: InspectionMeasurements = {
  main: { presence: 'present', logicalBytes: 100 },
  wal: { presence: 'present', logicalBytes: 20 }, shm: { presence: 'absent' },
};
test('pure: S/H preserve presence and request one snapshot/process without claiming admission', () => {
  const before = JSON.stringify(measured), result = inspectionResourceRequirements(proposedPolicy, measured);
  assert.equal(result.snapshotBytes, 120);
  assert.equal(result.requiredScratchBytes, 120 + proposedPolicy.inspectionScratchAllowanceBytes);
  assert.equal(result.requiredSnapshots, 1); assert.equal(result.requiredProcesses, 1);
  assert.equal(result.capacityStatus, 'NOT_RESERVED');
  assert.deepEqual(result.source, measured);
  assert.equal(JSON.stringify(measured), before);
  assert.ok(Object.isFrozen(result) && Object.isFrozen(result.source) && Object.isFrozen(result.source.main));
  assert.notEqual(result.source.main, measured.main);
  const emptyWal = inspectionResourceRequirements(proposedPolicy,
    { ...measured, wal: { presence: 'present', logicalBytes: 0 } });
  const absentWal = inspectionResourceRequirements(proposedPolicy, { ...measured, wal: { presence: 'absent' } });
  assert.equal(emptyWal.snapshotBytes, absentWal.snapshotBytes);
  assert.notDeepEqual(emptyWal.source.wal, absentWal.source.wal);
});
test('pure: incomplete, ambiguous and malformed file measurements never become absent zero-byte files', () => {
  const invalid: unknown[] = [
    {}, { ...measured, extra: 0 }, { ...measured, wal: undefined },
    { ...measured, wal: { presence: 'unobserved' } }, { ...measured, main: { presence: 'absent' } },
    { ...measured, main: { presence: 'present', logicalBytes: 0 } },
    { ...measured, shm: { presence: 'absent', logicalBytes: 0 } },
    { ...measured, wal: { presence: 'present' } },
  ];
  for (const size of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '1', 1n]) {
    invalid.push({ ...measured, wal: { presence: 'present', logicalBytes: size } });
  }
  const getter = { ...measured };
  Object.defineProperty(getter, 'shm', { get() { throw new Error('must not execute'); } });
  invalid.push(getter);
  for (const value of invalid) assert.throws(() =>
    inspectionResourceRequirements(proposedPolicy, value as InspectionMeasurements), /INSPECTION/);
});
test('pure: S and H use checked arithmetic and enforce necessary per-operation limits', () => {
  const max = Number.MAX_SAFE_INTEGER, policy = { ...proposedPolicy,
    maxInspectionSnapshotBytes: max, maxInspectionScratchBytes: max, inspectionScratchAllowanceBytes: 1 };
  const capture = (main: number, wal = 0): InspectionMeasurements => ({
    main: { presence: 'present', logicalBytes: main }, wal: { presence: 'present', logicalBytes: wal },
    shm: { presence: 'absent' },
  });
  assert.equal(inspectionResourceRequirements(policy, capture(max - 1)).requiredScratchBytes, max);
  assert.throws(() => inspectionResourceRequirements(policy, capture(max, 1)), /OVERFLOW/);
  assert.throws(() => inspectionResourceRequirements(policy, capture(max)), /OVERFLOW/);
  assert.throws(() => inspectionResourceRequirements({ ...proposedPolicy, maxInspectionSnapshotBytes: 119 }, measured),
    /SNAPSHOT_LIMIT/);
  assert.throws(() => inspectionResourceRequirements({ ...proposedPolicy, maxInspectionScratchBytes: 375 }, measured),
    /SCRATCH_LIMIT/);
  assert.equal(inspectionResourceRequirements({ ...proposedPolicy, maxInspectionSnapshotBytes: 120,
    maxInspectionScratchBytes: 376 }, measured).requiredScratchBytes, 376);
});
test('pure: inspection Policy admits exact safe endpoints without extra quota relationships', () => {
  for (const value of [1, Number.MAX_SAFE_INTEGER]) {
    const policy = { ...proposedPolicy, ...Object.fromEntries(inspectionFields.map(key => [key, value])) };
    assert.doesNotThrow(() => validatePolicy(policy));
  }
  // Snapshot/scratch and output/buffer are independent Policy fields. Do not
  // introduce guessed cross-field relationships or physical high-water claims.
  assert.doesNotThrow(() => validatePolicy({ ...proposedPolicy,
    maxInspectionSnapshotBytes: 2, maxInspectionScratchBytes: 1,
    maxInspectionOutputBytes: 1, maxInspectionBufferBytes: 2, inspectionCopyChunkBytes: 2 }));
});
test('pure: every main WAL SHM measurement rejects missing invalid or unsafe bytes without coercion', () => {
  for (const key of ['main', 'wal', 'shm'] as const) {
    const missing = { ...measured }; delete (missing as Record<string, unknown>)[key];
    assert.throws(() => inspectionResourceRequirements(proposedPolicy, missing), /INSPECTION/);
    for (const value of [undefined, null, -1, 0.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1, '1', 1n]) {
      const input = { ...measured, [key]: { presence: 'present', logicalBytes: value } } as InspectionMeasurements;
      assert.throws(() => inspectionResourceRequirements(proposedPolicy, input), /INSPECTION/);
    }
    for (const file of [undefined, null, { presence: 'present' }, { presence: 'unobserved' }]) {
      assert.throws(() => inspectionResourceRequirements(proposedPolicy,
        { ...measured, [key]: file } as InspectionMeasurements), /INSPECTION/);
    }
    const accessor = { presence: 'present' };
    Object.defineProperty(accessor, 'logicalBytes', { enumerable: true, get() { throw new Error('must not execute'); } });
    assert.throws(() => inspectionResourceRequirements(proposedPolicy,
      { ...measured, [key]: accessor } as InspectionMeasurements), /INSPECTION/);
  }
});
test('pure: all three logical sizes contribute exactly and SHM addition cannot bypass overflow', () => {
  const input: InspectionMeasurements = { main: { presence: 'present', logicalBytes: 1 },
    wal: { presence: 'present', logicalBytes: 2 }, shm: { presence: 'present', logicalBytes: 3 } };
  const policy = { ...proposedPolicy, inspectionScratchAllowanceBytes: 1,
    maxInspectionSnapshotBytes: 6, maxInspectionScratchBytes: 7, maxWalBytes: 1, maxDatabaseBytes: 1 };
  const result = inspectionResourceRequirements(policy, input);
  assert.equal(result.snapshotBytes, 6); assert.equal(result.requiredScratchBytes, 7);
  assert.equal(result.capacityStatus, 'NOT_RESERVED', 'logical limits do not reserve physical capacity');
  assert.equal('physicalWalBytes' in result, false);
  assert.equal('complete' in result, false, 'requirements cannot certify unknown allocation components');
  const max = Number.MAX_SAFE_INTEGER;
  assert.throws(() => inspectionResourceRequirements({ ...policy,
    maxInspectionSnapshotBytes: max, maxInspectionScratchBytes: max }, {
    ...input, main: { presence: 'present', logicalBytes: max - 1 },
  }), /OVERFLOW/);
  assert.throws(() => inspectionResourceRequirements({ ...policy, maxInspectionSnapshotBytes: max,
    maxInspectionScratchBytes: max, inspectionScratchAllowanceBytes: max }, input), /OVERFLOW/);
});

const timingRefusals = [
  ['inspectionLockWaitMs', 'INSPECTION_LOCK_WAIT_TIMING_CONTRACT_UNRESOLVED'],
  ['inspectionBudgetMs', 'INSPECTION_BUDGET_TIMING_CONTRACT_UNRESOLVED'],
  ['inspectionLeaseBudgetMs', 'INSPECTION_LEASE_TIMING_CONTRACT_UNRESOLVED'],
] as const;
// Candidate records are counterexamples, NOT an approved measurement format.
// Equality, exhaustion, origin binding and deadline arithmetic stay unresolved.
test('pure: every inspection timing boundary and overrun refuses its own missing contract', () => {
  for (const [budget, reason] of timingRefusals) {
    for (const elapsedMs of [proposedPolicy[budget] - 1, proposedPolicy[budget], proposedPolicy[budget] + 1]) {
      assert.throws(() => requireInspectionTimingContract(proposedPolicy, budget,
        { originMs: 0, observedMs: elapsedMs }), { message: reason });
    }
  }
  assert.equal(new Set(timingRefusals.map(([, reason]) => reason)).size, 3);
  for (const invalid of [undefined, null, {}, 1, '__proto__', 'operationBudgetMs']) {
    assert.throws(() => requireInspectionTimingContract(proposedPolicy,
      invalid as InspectionTimingBudget, {}), /INVALID_INSPECTION_TIMING_BUDGET/);
  }
  assert.throws(() => requireInspectionTimingContract({ ...proposedPolicy, inspectionBudgetMs: 0 },
    'inspectionBudgetMs', {}), /INVALID_POLICY/);
});
test('pure: missing invalid backwards or overflowing timing candidates cannot acquire timing authority', () => {
  const max = Number.MAX_SAFE_INTEGER;
  const candidates: unknown[] = [
    undefined, null, {}, { originMs: 2, observedMs: 1 },
    { originMs: max, budgetMs: 1, observedMs: max },
    { originMs: 0, observedMs: max + 1 },
  ];
  for (const invalid of [undefined, null, -1, 0.5, NaN, Infinity, -Infinity, max + 1, '1', 1n]) {
    candidates.push({ originMs: invalid, observedMs: 1 }, { originMs: 0, observedMs: invalid });
  }
  for (const [budget, reason] of timingRefusals) {
    for (const candidate of candidates) {
      assert.throws(() => requireInspectionTimingContract(proposedPolicy, budget, candidate), { message: reason });
    }
  }
  // These assert refusal before interpretation, not implemented measurement
  // validation, subtraction, checked deadline addition or exhaustion semantics.
});
test('pure: origin claims partial progress and implicit clock hooks cannot bypass timing refusal', () => {
  const before = timingRefusals.map(([key]) => proposedPolicy[key]);
  const unreadable = new Proxy({}, {
    get() { throw new Error('must not read an implicit clock or scheduler'); },
    ownKeys() { throw new Error('no observation format has been accepted'); },
    getPrototypeOf() { throw new Error('no clock identity inference'); },
  });
  for (const [budget, reason] of timingRefusals) {
    assert.throws(() => requireInspectionTimingContract(proposedPolicy, budget, unreadable), { message: reason });
    for (const candidate of [
      { lockOriginMs: 1, inspectionOriginMs: 2, leaseOriginMs: 3, observedMs: 4 },
      { clockOrigin: 'same-claimed-origin', observedOrigin: 'same-claimed-origin', elapsedMs: 0 },
      { originMs: 0, observedMs: proposedPolicy[budget], partialProgress: 1 },
      { originMs: proposedPolicy[budget], observedMs: proposedPolicy[budget], restart: true },
    ]) assert.throws(() => requireInspectionTimingContract(proposedPolicy, budget, candidate), { message: reason });
  }
  assert.deepEqual(timingRefusals.map(([key]) => proposedPolicy[key]), before);
});

// Explicit measurements below are arithmetic fixtures, not a catalog encoding,
// native measurements, a provider or physical allocation qualification.
test('pure: measured fragments enforce exact output boundary and deduplicate original references', () => {
  const budget = inspectionOutputAccounting({ ...proposedPolicy, maxInspectionOutputBytes: 5 });
  const first = {}, second = {}, layers = { original: first, alias: first };
  assert.equal(budget.retain(layers.original, 2), first);
  assert.equal(budget.retain(layers.alias, 2), first);
  assert.equal(budget.retain(second, 3), second);
  assert.equal(budget.status().outputBytes, 5);
  assert.throws(() => budget.retain({}, 1), /INSPECTION_OUTPUT_LIMIT/);
  assert.equal(budget.status().outputBytes, 5, 'no partial fragment or truncation');
  assert.equal(budget.status().refused, true);
  assert.equal(budget.status().complete, false);
  assert.throws(() => budget.retain(first, 2), /INSPECTION_OUTPUT_REFUSED/);
  const conflict = inspectionOutputAccounting(proposedPolicy), output = {};
  conflict.retain(output, 0);
  assert.throws(() => conflict.retain(output, 1), /CONFLICTING_INSPECTION_OUTPUT_MEASUREMENT/);
  const distinct = inspectionOutputAccounting({ ...proposedPolicy, maxInspectionOutputBytes: 1 });
  distinct.retain({}, 1);
  assert.throws(() => distinct.retain({}, 1), /INSPECTION_OUTPUT_LIMIT/);
});
test('pure: buffer bounds precede callbacks and cover nested live buffers not cumulative output', () => {
  const budget = inspectionOutputAccounting({ ...proposedPolicy,
    maxInspectionBufferBytes: 4, inspectionCopyChunkBytes: 1 });
  let entered = 0;
  assert.equal(budget.withBuffer(4, () => { entered++; return 'unchanged result'; }), 'unchanged result');
  assert.equal(budget.status().bufferBytes, 0);
  budget.withBuffer(2, () => budget.withBuffer(2, () => {
    assert.equal(budget.status().bufferBytes, 4);
  }));
  assert.equal(budget.status().outputBytes, 0, 'temporary buffers are not output fragments');
  budget.withBuffer(4, () => { entered++; });
  assert.equal(entered, 2, 'released buffer can be reused');
  assert.throws(() => budget.withBuffer(3, () => {
    try { budget.withBuffer(2, () => { entered++; }); } catch { /* outer must still refuse */ }
    return 'partial';
  }), /INSPECTION_OUTPUT_REFUSED/);
  assert.equal(entered, 2, 'over-limit callback was never entered');
  assert.equal(budget.status().bufferBytes, 0);
  assert.equal(budget.status().complete, false);
  assert.throws(() => budget.withBuffer(0, () => {}), /INSPECTION_OUTPUT_REFUSED/);
  const over = inspectionOutputAccounting(proposedPolicy);
  assert.throws(() => over.withBuffer(proposedPolicy.maxInspectionBufferBytes + 1,
    () => { throw new Error('must not allocate'); }), /INSPECTION_BUFFER_LIMIT/);
});
test('pure: output and live-buffer addition reject safe-integer overflow before retention or allocation', () => {
  const max = Number.MAX_SAFE_INTEGER;
  const policy = { ...proposedPolicy, maxInspectionOutputBytes: max, maxInspectionBufferBytes: max };
  const output = inspectionOutputAccounting(policy);
  output.retain({}, max);
  assert.throws(() => output.retain({}, 1), /INSPECTION_OUTPUT_SIZE_OVERFLOW/);
  const buffer = inspectionOutputAccounting(policy);
  let allocated = false;
  assert.throws(() => buffer.withBuffer(max, () => buffer.withBuffer(1, () => { allocated = true; })),
    /INSPECTION_OUTPUT_SIZE_OVERFLOW/);
  assert.equal(allocated, false);
  assert.equal(buffer.status().bufferBytes, 0);
});
test('pure: invalid or missing output and buffer measurements poison the local accounting scope', () => {
  for (const value of [undefined, null, -1, 0.5, NaN, Infinity, -Infinity,
    Number.MAX_SAFE_INTEGER + 1, '1', 1n]) {
    for (const operation of ['retain', 'buffer'] as const) {
      const budget = inspectionOutputAccounting(proposedPolicy);
      let called = false;
      assert.throws(() => operation === 'retain' ? budget.retain({}, value as number)
        : budget.withBuffer(value as number, () => { called = true; }), /INVALID_INSPECTION_OUTPUT_MEASUREMENT/);
      assert.equal(called, false);
      assert.equal(budget.status().outputBytes, 0);
      assert.equal(budget.status().complete, false);
      assert.equal(budget.status().refused, true);
    }
  }
  const missing = inspectionOutputAccounting(proposedPolicy);
  assert.throws(() => missing.retain(null as unknown as object, 0), /INVALID_INSPECTION_OUTPUT_REFERENCE/);
  const callback = inspectionOutputAccounting(proposedPolicy);
  assert.throws(() => callback.withBuffer(0, undefined as unknown as () => void), /INVALID_INSPECTION_BUFFER_OPERATION/);
  const asyncResult = inspectionOutputAccounting(proposedPolicy);
  assert.throws(() => asyncResult.withBuffer(0, () => ({ then() {} })), /ASYNC_INSPECTION_BUFFER_UNSUPPORTED/);
  const failed = inspectionOutputAccounting(proposedPolicy);
  assert.throws(() => failed.withBuffer(0, () => { throw new Error('producer failed'); }), /producer failed/);
  assert.equal(failed.status().refused, true);
});
test('pure: measured output and buffers do not imply scratch limits, physical allocation or reservation', () => {
  const policy = { ...proposedPolicy, maxInspectionSnapshotBytes: 1, maxInspectionScratchBytes: 1,
    maxInspectionOutputBytes: 6, maxInspectionBufferBytes: 3, inspectionCopyChunkBytes: 1 };
  const budget = inspectionOutputAccounting(policy), fragment = {};
  budget.withBuffer(3, () => budget.retain(fragment, 6));
  assert.equal(budget.status().outputBytes, 6, 'buffer and output are not added together');
  assert.equal(budget.status().capacityStatus, 'NOT_RESERVED');
  assert.equal(budget.status().complete, false);
  assert.equal('physicalWalBytes' in budget.status(), false);
  assert.throws(() => inspectionResourceRequirements(policy, measured), /INSPECTION_SNAPSHOT_LIMIT/);
  // Capture Policy limits once: later caller mutation cannot expand this scope.
  policy.maxInspectionOutputBytes = 100;
  assert.throws(() => budget.retain({}, 1), /INSPECTION_OUTPUT_LIMIT/);
});
test('pure: recognizable async Buffer callbacks are refused before invocation', () => {
  let started = 0;
  async function named() { started++; }
  const arrow = async () => { started++; };
  const methods = { async callback() { started++; } };
  for (const callback of [named, arrow, methods.callback]) {
    const budget = inspectionOutputAccounting(proposedPolicy);
    assert.throws(() => budget.withBuffer(1, callback), /ASYNC_INSPECTION_BUFFER_UNSUPPORTED/);
    assert.equal(started, 0);
    assert.equal(budget.status().bufferBytes, 0);
    assert.equal(budget.status().refused, true);
    assert.equal(budget.status().complete, false);
    assert.equal(budget.status().capacityStatus, 'NOT_RESERVED');
    assert.throws(() => budget.withBuffer(0, () => {}), /INSPECTION_OUTPUT_REFUSED/);
  }
});
test('pure: synchronous Thenable producers may have started side effects which refusal cannot undo', () => {
  const budget = inspectionOutputAccounting(proposedPolicy);
  let initiated = 0, thenInvoked = 0;
  assert.throws(() => budget.withBuffer(1, () => {
    initiated++; // Marker for work already initiated; no async work is run here.
    return { then() { thenInvoked++; } };
  }), /ASYNC_INSPECTION_BUFFER_UNSUPPORTED/);
  assert.equal(initiated, 1, 'post-return refusal does not reverse callback side effects');
  assert.equal(thenInvoked, 0, 'the helper must not assimilate or schedule a Thenable');
  assert.equal(budget.status().bufferBytes, 0);
  assert.equal(budget.status().refused, true);
  assert.equal(budget.status().complete, false);
  assert.throws(() => budget.retain({}, 0), /INSPECTION_OUTPUT_REFUSED/);
  // Preserve synchronous callbacks and their return contract, even if named async.
  const sync = inspectionOutputAccounting(proposedPolicy);
  const methods = { async() { return 'synchronous result'; } };
  assert.equal(sync.withBuffer(0, methods.async), 'synchronous result');
});

/** Shape/accounting fixtures only; no admission, SQL validation or capacity authority. */
function projectionFixture(): InvocationProjection {
  return {
    id: 'raw-invocation:v1:["fixture",1]', scope_key: 'scope', session_id: 'session',
    stream_id: 'stream', origin: 'COORDINATOR', original_writer_epoch: 1,
    invocation_no: 1, creation_counter: 1, related_invocation_id: null, core_admitted: 1,
    adapter_capture_admitted: null, candidate_record_id: null, candidate_sequence: null,
    candidate_kind: null, candidate_length: null, candidate_digest: null,
    canonical_permit_id: null, canonical_record_id: null, resolution_relationship: 'NONE',
    resolution_invocation_id: null, disposition: 'AWAITING_CANDIDATE', settled: 0,
    capture_fact: 'PENDING', storage_status: 'PENDING', failure_observed: 0, failure_kind: null,
    failure_stage: null, failure_code: null, ack_observed: null, resolution_epoch: null,
    reserve_record: 1, reserve_ride: 1, reserved_payload_bytes: 1,
    reserved_evidence_events: 1, reserved_evidence_bytes: 1, receipt_record_id: null,
    receipt_commit_id: null, receipt_ordinal: null, receipt_length: null,
    purged_discovery_event_id: null, head_event_no: 1,
    head_event_id: 'raw-invocation-event:v1:["raw-invocation:v1:[\\"fixture\\",1]",1]',
  };
}
test('pure: retained 42-field order and explicit nulls exclude generated helpers', () => {
  const p = projectionFixture();
  assert.equal(INVOCATION_FIELDS.length, 42);
  assert.equal(new Set(INVOCATION_FIELDS).size, 42);
  assert.deepEqual(Object.keys(p), [...INVOCATION_FIELDS]);
  const image = invocationProjectionImage(p);
  assert.deepEqual(Object.keys(JSON.parse(image)), [...INVOCATION_FIELDS]);
  assert.ok(image.includes('"ack_observed":null'));
  assert.equal(image.includes('row_projection'), false);
  assert.equal(image.includes('publication_discovery'), false);
  assert.throws(() => invocationProjectionImage(
    Object.fromEntries(Object.entries(p).reverse()) as InvocationProjection), /INVALID_INVOCATION_FIELDS/);
  assert.deepEqual(INVOCATION_BALANCES, [
    'reserve_record', 'reserve_ride', 'reserved_payload_bytes', 'reserved_evidence_events', 'reserved_evidence_bytes',
  ]);
});
test('pure: projection shape rejects missing, extra, symbol, accessor and partial nullable groups', () => {
  const p = projectionFixture();
  for (const key of INVOCATION_FIELDS) {
    const missing = { ...p }; delete (missing as Record<string, unknown>)[key];
    assert.throws(() => validateInvocationShape(missing), /INVALID_INVOCATION_FIELDS/);
  }
  for (const key of ['row_projection', 'publication_discovery', 'purged_discovery_requirement', 'extra']) {
    assert.throws(() => validateInvocationShape({ ...p, [key]: 1 }), /INVALID_INVOCATION_FIELDS/);
  }
  assert.throws(() => validateInvocationShape({ ...p, [Symbol('extra')]: 1 }), /INVALID_INVOCATION_FIELDS/);
  const accessor = { ...p };
  Object.defineProperty(accessor, 'id', { get() { throw new Error('must not run'); } });
  assert.throws(() => validateInvocationShape(accessor), /INVALID_INVOCATION_FIELD/);
  for (const patch of [{ candidate_record_id: 'partial' }, { receipt_record_id: 'partial' }, { failure_code: 'partial' }]) {
    assert.throws(() => validateInvocationShape({ ...p, ...patch }), /INVALID_INVOCATION_GROUP/);
  }
});
for (const field of INVOCATION_BALANCES) {
  test(`pure: ${field} validates before accounting-only masking`, () => {
    const p = projectionFixture();
    for (const bad of [null, -1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '1', 1n, undefined]) {
      assert.throws(() => invocationProjectionChargeImage({ ...p, [field]: bad } as InvocationProjection));
    }
    const values = field === 'reserve_record' || field === 'reserve_ride'
      ? [0, 1] : [0, 1, 9, 10, 99, 100, Number.MAX_SAFE_INTEGER - 1, Number.MAX_SAFE_INTEGER];
    for (const value of values) {
      const candidate = { ...p, [field]: value };
      const stored = invocationProjectionImage(candidate), charged = invocationProjectionChargeImage(candidate);
      assert.equal(JSON.parse(stored)[field], value);
      assert.equal(JSON.parse(charged)[field], Number.MAX_SAFE_INTEGER);
      assert.ok(Buffer.byteLength(charged, 'utf8') >= Buffer.byteLength(stored, 'utf8'));
      assert.equal(candidate[field], value); // charge calculation does not mutate the Projection.
      assert.equal(JSON.parse(charged).head_event_no, 1);
      assert.equal(JSON.parse(charged).invocation_no, 1);
    }
    if (field === 'reserve_record' || field === 'reserve_ride') {
      assert.throws(() => invocationProjectionChargeImage({ ...p, [field]: Number.MAX_SAFE_INTEGER }), /BIT/);
    }
  });
}
test('pure: canonical projection component handles UTF-8, escaping and repeat calculation', () => {
  for (const text of ['العربية', 'é', '😀', 'quotes" and slash\\', '\u0000\n\t\r\b\f', '\u2028\u2029']) {
    const p = { ...projectionFixture(), scope_key: text };
    const image = invocationProjectionImage(p), charge = invocationProjectionChargeImage(p);
    assert.equal(JSON.parse(image).scope_key, text);
    assert.equal(charge, invocationProjectionChargeImage(p));
    assert.ok(Buffer.byteLength(charge) >= Buffer.byteLength(image));
    if (text === '😀') assert.ok(Buffer.byteLength(image) > image.length);
  }
  for (const bad of ['\ud800', '\udfff', 'a\ud800b']) {
    assert.throws(() => invocationProjectionImage({ ...projectionFixture(), scope_key: bad }), /TEXT/);
  }
});
test('pure: reservation arithmetic never rounds overflow or releases on underflow', () => {
  assert.equal(evidenceBalance(0, 1, 1), 0);
  assert.equal(evidenceBalance(Number.MAX_SAFE_INTEGER, 0, 1), Number.MAX_SAFE_INTEGER - 1);
  assert.equal(evidenceBalance(Number.MAX_SAFE_INTEGER - 1, 1, Number.MAX_SAFE_INTEGER), 0);
  assert.throws(() => evidenceBalance(Number.MAX_SAFE_INTEGER, 1, 1), /OVERFLOW/);
  assert.throws(() => evidenceBalance(0, 0, 1), /UNDERFLOW/);
  for (const bad of [-1, 0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => evidenceBalance(bad, 0, 0), /INVALID_EVIDENCE_BALANCE/);
    assert.throws(() => evidenceBalance(0, bad, 0), /INVALID_EVIDENCE_BALANCE/);
    assert.throws(() => evidenceBalance(0, 0, bad), /INVALID_EVIDENCE_BALANCE/);
  }
  let reserve = 12;
  for (const allocation of [3, 4, 5]) reserve = evidenceBalance(reserve, 0, allocation);
  assert.equal(reserve, 0); // cumulative sequential allocations, not max(stage).
});
test('repository-issued IDs bind scope, streams differ and adapter claim is exclusive', () => {
  const f = fixture();
  try {
    const other = f.namespaces.openStream(f.access, f.session);
    assert.notEqual(other.lease.streamId, f.writer.lease.streamId);
    assert.ok(f.session.startsWith('raw-session:v1:'));
    f.namespaces.claimAdapter(f.access, f.writer);
    assert.throws(() => f.namespaces.claimAdapter(f.access, f.writer), /ADAPTER_ALREADY_CLAIMED/);
  } finally { f.cleanup(); }
});
test('raw scope/lease is not authority, action and cross-scope isolation fail closed', () => {
  const f = fixture();
  try {
    assert.throws(() => f.namespaces.allocateSession({ scope }), /ACCESS_DENIED/);
    const readOnly = f.authority.grant(scope, ['READ']);
    assert.throws(() => f.namespaces.allocateSession(readOnly), /ACCESS_DENIED/);
    const foreign = f.authority.grant({ ...scope, motorcycleId: 'other' }, ['WRITE', 'READ', 'RECOVER']);
    assert.throws(() => f.namespaces.openStream(foreign, f.session), /STALE_SCOPE/);
    assert.throws(() => f.repo.prepare(foreign, f.writer, event(f.writer)), /STALE_SCOPE/);
    assert.throws(() => f.namespaces.fence(foreign, f.session), /STALE_SCOPE/);
  } finally { f.cleanup(); }
});
test('fencing prevents both preparation and publication by old handles', () => {
  const f = fixture();
  try {
    const e = event(f.writer); f.repo.prepare(f.access, f.writer, e);
    const barrier = f.namespaces.fence(f.access, f.session);
    assert.throws(() => f.repo.prepare(f.access, f.writer, event(f.writer, 2)), /SESSION_CLOSED|STALE_SCOPE/);
    assert.throws(() => f.repo.publish(f.access, f.writer, e.eventId), /SESSION_CLOSED|STALE_SCOPE/);
    assert.equal(f.repo.publishRecovered(f.access, barrier, e.eventId).status, 'DURABLY_COMMITTED');
  } finally { f.cleanup(); }
});
test('writer secrets and revoked authority cannot be reused', () => {
  const f = fixture();
  try {
    assert.throws(() => f.repo.prepare(f.access, { ...f.writer, secret: 'not-the-grant' }, event(f.writer)), /STALE_SCOPE/);
    f.authority.revoke(scope);
    assert.throws(() => f.repo.prepare(f.access, f.writer, event(f.writer)), /STALE_SCOPE/);
  } finally { f.cleanup(); }
});
test('namespace and writer-epoch exhaustion never wrap', () => {
  const f = fixture();
  try {
    f.store.transaction(tx => tx.run('UPDATE meta SET next_namespace=?', Number.MAX_SAFE_INTEGER));
    assert.throws(() => f.namespaces.allocateSession(f.access), /COUNTER_EXHAUSTED/);
    f.store.transaction(tx => tx.run('UPDATE streams SET epoch=?', Number.MAX_SAFE_INTEGER));
    assert.throws(() => f.namespaces.fence(f.access, f.session), /COUNTER_EXHAUSTED/);
    assert.equal(f.store.read(tx => tx.get('SELECT state FROM sessions WHERE id=?', f.session)!.state), 'OPEN');
  } finally { f.cleanup(); }
});
test('active-session and stream limits reject without partial allocation', () => {
  const f = fixture({ maxActiveSessions: 1, maxStreamsPerSession: 1 });
  try {
    assert.throws(() => f.namespaces.allocateSession(f.access), /QUOTA_EXCEEDED/);
    assert.throws(() => f.namespaces.openStream(f.access, f.session), /QUOTA_EXCEEDED/);
    assert.equal(f.store.read(tx => tx.get('SELECT COUNT(*) AS n FROM streams')!.n), 1);
  } finally { f.cleanup(); }
});
test('metadata quota and total-stream cap fail closed independently of per-session limits', () => {
  for (const patch of [{ maxMetadataRows: 3 }, { maxStreams: 1 }]) {
    const f = fixture(patch);
    try {
      assert.throws(() => f.namespaces.openStream(f.access, f.session), /QUOTA_EXCEEDED/);
      assert.equal(f.store.read(tx => tx.get('SELECT COUNT(*) AS n FROM streams')!.n), 1);
    } finally { f.cleanup(); }
  }
});
