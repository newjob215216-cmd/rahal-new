import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, event, scope, proposedPolicy } from './sqlite.node.test.ts';
import { persistentRow, synchronousTransaction, type Tx, type Row } from './store.ts';
import { SqliteStore } from './sqlite.node.ts';
import { Authority, Namespaces } from './namespace.ts';
import { Repository } from './repository.ts';
import { Recovery } from './recovery.ts';
import { createHash } from 'node:crypto';
import { verifyInvocationReplay, type ReplayEntry } from './recovery.ts';
import {
  INVOCATION_FIELDS, INVOCATION_EVENTS, JOURNAL_FIELDS, PERMIT_FIELDS, INVOCATION_BALANCES,
  reduceInvocation, invocationProjectionImage, invocationEventId, journalChargeBytes,
  journalChargeImage, journalImage, permitFactsImage, evidenceBalance, logicalAllocationTotal,
  maximumCumulativeAllocation, logicalImageComponents, type InvocationProjection, type InvocationEvent,
  type ReductionFacts, type PermitFacts, type RecordFacts,
  scopeKey, rideKey, TRANSPORT,
  validatePermitFacts, validatePersistentPermitFacts, validatePermitEventBinding, validateRecordEventBinding,
} from './model.ts';

// Pure source-contract vectors. Facts are deterministic test observations/snapshots,
// NOT native authority, physical non-entry proof, or a production capacity admission.
const originalBytes = new TextEncoder().encode('original "canonical" input\\\n العربية 😀');
const originalDigest = createHash('sha256').update(originalBytes).digest('hex');
const originalId = 'raw-invocation:v1:["pure",1]';
const tuple = { candidate_record_id: 'record-original', candidate_sequence: 1,
  candidate_kind: 'CAPTURE_EVENT', candidate_length: originalBytes.length, candidate_digest: originalDigest };
function permitRow(state: string, creator = originalId, id = 'owner', confirmed = state): PermitFacts {
  const candidate = !['RESERVED', 'KNOWN_FAILURE'].includes(state) || confirmed === 'BOUND';
  return {
    id, session_id: 'session', stream_id: 'stream', creating_invocation_id: creator, writer_epoch: 1,
    origin: creator === originalId ? 'COORDINATOR' : 'DIRECT_APPEND', state,
    last_confirmed_phase: confirmed, record_id: candidate ? tuple.candidate_record_id : null,
    sequence: candidate ? 1 : null, kind: candidate ? 'CAPTURE_EVENT' : null,
    candidate_length: candidate ? originalBytes.length : null, candidate_digest: candidate ? originalDigest : null,
    retained_record_id: ['PREPARED', 'PUBLISHED'].includes(state) ? tuple.candidate_record_id : null,
    failure_kind: state === 'KNOWN_FAILURE' ? 'CORE_DISPATCH_PREVENTED' : null,
    block_reason: null, resolution_epoch: null, reserve_record: ['PREPARED', 'PUBLISHED'].includes(state) ? 0 : 1,
    reserve_ride: ['PREPARED', 'PUBLISHED'].includes(state) ? 0 : 1,
    reserved_payload_bytes: ['PREPARED', 'PUBLISHED'].includes(state) ? 0 : originalBytes.length,
    last_event_id: 'permit-fact', absence_event_id: null,
  };
}
function recordRow(published: boolean): RecordFacts {
  return { id: tuple.candidate_record_id, scope_key: 'scope', session_id: 'session', stream_id: 'stream',
    owner_permit_id: 'owner', sequence: 1, kind: 'CAPTURE_EVENT', length: originalBytes.length,
    digest: originalDigest, bytes: originalBytes, lifecycle_state: published ? 'PUBLISHED' : 'PREPARED',
    published: published ? 1 : 0, purged: 0, commit_id: published ? 'raw-publication:v1:["pure",1]' : null,
    ordinal: published ? 1 : null, publication_counter: published ? 1 : null };
}
type Vector = { name: string; prior: InvocationProjection | null; event: InvocationEvent;
  facts: ReductionFacts; expected: InvocationProjection; prefix: readonly ReplayEntry[] };
function vector(
  name: string, before: Vector | null, type: string, changes: Partial<InvocationProjection>,
  fields: Partial<InvocationEvent>, proof: Partial<ReductionFacts> = {},
): Vector {
  const prior = before?.expected ?? null, n = prior ? (prior.head_event_no as number) + 1 : 1;
  const id = prior?.id ?? changes.id ?? originalId;
  const initial = Object.fromEntries(INVOCATION_FIELDS.map(k => [k, null]));
  const p = { ...initial, ...(prior ?? {}), ...changes, head_event_no: n,
    head_event_id: invocationEventId(id as string, n) } as Record<keyof InvocationProjection, any>;
  const defaults = {
    event_id: p.head_event_id, invocation_id: id, event_no: n, event_type: type,
    actor_category: 'CORE_WRITER', scope_key: p.scope_key, session_id: p.session_id,
    stream_id: p.stream_id, original_writer_epoch: p.original_writer_epoch, resolution_epoch: null,
    evidence_kind: 'PROTOCOL_FAILURE', comparison_result: 'NOT_PERFORMED',
    granted_evidence_events: prior ? 0 : 100, granted_evidence_bytes: prior ? 0 : 1000000,
    result_projection: '{}', ...fields,
  };
  const e: Record<keyof InvocationEvent, any> = Object.fromEntries(JOURNAL_FIELDS.map(k =>
    [k, k in defaults ? defaults[k as keyof typeof defaults] : null])) as any;
  const outcome: Record<string, string> = {
    ADAPTER_ADMISSION_REFUSED: 'REFUSED', CONSTRUCTION_FAILURE_OBSERVED: 'CONSTRUCTION_FAILURE',
    CANDIDATE_BOUND: 'CANDIDATE', CANDIDATE_PREPARED: 'PREPARED', PUBLICATION_COMMITTED: 'PUBLISHED',
    EXISTING_CANDIDATE_MATCHED: 'MATCHED', EXISTING_PUBLICATION_MATCHED: 'MATCHED',
    INVOCATION_FAILURE_OBSERVED: fields.failure_stage === 'CORE_PRE_DISPATCH' ? 'CORE_NOT_DISPATCHED' : 'FAILED',
    OUTCOME_UNKNOWN_RECORDED: 'UNKNOWN', INVOCATION_QUARANTINED: 'QUARANTINED',
    RECOVERY_RESOLUTION_RECORDED: 'RECOVERY', CANDIDATE_CONFLICT_RECORDED: 'CONFLICT',
    ACK_OBSERVED: 'ACK', INVOCATION_SETTLED: 'SETTLED',
  };
  const facts: any = { incarnation: 'pure', grants: { events: e.granted_evidence_events, bytes: e.granted_evidence_bytes },
    observation: type === 'INVOCATION_ADMITTED' ? undefined : {
      event_id: e.event_id, invocation_id: id, scope_key: p.scope_key, session_id: p.session_id,
      stream_id: p.stream_id, kind: e.evidence_kind, outcome: outcome[type],
    }, ...proof };
  if (p.reserved_evidence_events === null) p.reserved_evidence_events = 0;
  if (p.reserved_evidence_bytes === null) p.reserved_evidence_bytes = 0;
  e.result_projection = invocationProjectionImage(p);
  const charge = journalChargeBytes(e, p);
  p.reserved_evidence_events = evidenceBalance(prior?.reserved_evidence_events as number ?? 0, facts.grants.events, 1);
  p.reserved_evidence_bytes = evidenceBalance(prior?.reserved_evidence_bytes as number ?? 0, facts.grants.bytes, charge);
  if (type === 'INVOCATION_SETTLED') {
    facts.release = Object.fromEntries(INVOCATION_BALANCES.map(k => [k, p[k]]));
    for (const k of INVOCATION_BALANCES) p[k] = 0;
  }
  e.result_projection = invocationProjectionImage(p);
  return { name, prior, event: Object.freeze(e), facts: Object.freeze(facts), expected: Object.freeze(p),
    prefix: before ? [...before.prefix, { event: before.event, facts: before.facts }] : [] };
}
function admitted(creator = originalId): Vector {
  const direct = creator !== originalId;
  const allocation = { incarnation: 'pure', scope_key: 'scope', session_id: 'session', stream_id: 'stream',
    origin: direct ? 'DIRECT_APPEND' : 'COORDINATOR', original_writer_epoch: 1,
    invocation_no: direct ? 2 : 1, creation_counter: direct ? 2 : 1, related_invocation_id: null,
    resolution_epoch: null, close_high_water: null, reserve_record: 1, reserve_ride: 1,
    reserved_payload_bytes: originalBytes.length };
  const { incarnation: _incarnation, close_high_water: _h, ...values } = allocation;
  return vector('admission', null, 'INVOCATION_ADMITTED', {
    ...values, id: creator, core_admitted: 1, resolution_relationship: 'NONE', disposition: 'AWAITING_CANDIDATE',
    settled: 0, capture_fact: 'PENDING', storage_status: 'PENDING', failure_observed: 0,
  }, { evidence_kind: 'DURABLE_ADMISSION' },
  { allocation, permit: permitRow('RESERVED', creator, direct ? 'attempt' : 'owner') });
}
function ownerFields(before: PermitFacts, after: PermitFacts) {
  return { ...tuple, canonical_permit_id: after.id, affected_permit_id: after.id,
    permit_before: permitFactsImage(before), permit_after: permitFactsImage(after) };
}
function receiptFieldsForEvent() {
  return { observed_receipt_record_id: tuple.candidate_record_id,
    observed_receipt_commit_id: 'raw-publication:v1:["pure",1]',
    observed_receipt_ordinal: 1, observed_receipt_length: originalBytes.length };
}
function receiptValues() {
  return { receipt_record_id: tuple.candidate_record_id, receipt_commit_id: 'raw-publication:v1:["pure",1]',
    receipt_ordinal: 1, receipt_length: originalBytes.length };
}
const a = admitted();
const bound = vector('bound', a, 'CANDIDATE_BOUND', { ...tuple, canonical_permit_id: 'owner',
  capture_fact: 'CANDIDATE_KNOWN', adapter_capture_admitted: 1,
  resolution_relationship: 'CREATED_OWNER', disposition: 'CANDIDATE_RESOLVED' },
{ ...ownerFields(permitRow('RESERVED'), permitRow('BOUND')), evidence_kind: 'ORIGINAL_CANONICAL_INPUT' },
{ input: originalBytes, permitBefore: permitRow('RESERVED'), permit: permitRow('BOUND') });
const prepared = vector('prepared', bound, 'CANDIDATE_PREPARED', { canonical_record_id: tuple.candidate_record_id,
  storage_status: 'PREPARED', reserve_record: 0, reserve_ride: 0, reserved_payload_bytes: 0 },
{ ...ownerFields(permitRow('BOUND'), permitRow('PREPARED')), evidence_kind: 'RETAINED_CANONICAL_CUSTODY',
  canonical_record_id: tuple.candidate_record_id },
{ input: originalBytes, permitBefore: permitRow('BOUND'), permit: permitRow('PREPARED'), record: recordRow(false) });
const published = vector('published', prepared, 'PUBLICATION_COMMITTED', { storage_status: 'PUBLISHED', ...receiptValues() },
{ ...ownerFields(permitRow('PREPARED'), permitRow('PUBLISHED')), ...receiptFieldsForEvent(),
  canonical_record_id: tuple.candidate_record_id, evidence_kind: 'PUBLICATION_TRANSACTION' },
{ input: originalBytes, permitBefore: permitRow('PREPARED'), permit: permitRow('PUBLISHED'), record: recordRow(true) });
const unknown = vector('unknown', a, 'OUTCOME_UNKNOWN_RECORDED', { disposition: 'UNKNOWN_INVOCATION_OUTCOME' },
  { block_reason: 'STORAGE_UNKNOWN' });
const unknownPublished = vector('unknown published', published, 'OUTCOME_UNKNOWN_RECORDED',
  { disposition: 'UNKNOWN_INVOCATION_OUTCOME' }, { block_reason: 'STORAGE_UNKNOWN' },
  { permit: permitRow('PUBLISHED'), record: recordRow(true) });
const recovery = vector('recovery', unknownPublished, 'RECOVERY_RESOLUTION_RECORDED', { resolution_epoch: 2 },
  { actor_category: 'CORE_RECOVERY', resolution_epoch: 2, evidence_kind: 'RETAINED_CANONICAL_CUSTODY',
    ...receiptFieldsForEvent() },
  { recovery: { scope_key: 'scope', session_id: 'session', stream_id: 'stream', epoch: 2 },
    input: originalBytes, permit: permitRow('PUBLISHED'), record: recordRow(true) });
const ack = vector('ACK', published, 'ACK_OBSERVED', { ack_observed: 1 },
  { evidence_kind: 'CORE_ACK_OBSERVATION', ...receiptFieldsForEvent(),
    evidence_record_id: tuple.candidate_record_id, evidence_commit_id: 'raw-publication:v1:["pure",1]' },
  { input: originalBytes, permit: permitRow('PUBLISHED'), record: recordRow(true) });
const settled = vector('settled', ack, 'INVOCATION_SETTLED', { settled: 1 },
  { evidence_kind: 'ACCOUNTED_SETTLEMENT' }, { permit: permitRow('PUBLISHED'), record: recordRow(true) });
const direct = admitted('raw-invocation:v1:["pure",2]');
const directAttempt = {
  ...permitRow('RESERVED', direct.expected.id as string, 'attempt'),
  state: 'RESOLVED_EXISTING',
};
const existing = vector('D8 prepared non-owner', direct, 'EXISTING_CANDIDATE_MATCHED', {
  ...tuple, canonical_permit_id: 'owner', canonical_record_id: tuple.candidate_record_id,
  resolution_relationship: 'EXISTING_OWNER', disposition: 'EXISTING_CANDIDATE_MATCH',
  capture_fact: 'CANDIDATE_KNOWN', storage_status: 'PREPARED',
}, { ...tuple, canonical_permit_id: 'owner', canonical_record_id: tuple.candidate_record_id,
  comparison_result: 'EXACT', evidence_kind: 'ORIGINAL_CANONICAL_INPUT' },
{ input: originalBytes, permit: permitRow('PREPARED'), record: recordRow(false),
  attemptPermit: directAttempt, ownerInvocation: prepared.expected });
const existingPublished = vector('D8 published non-owner', direct, 'EXISTING_PUBLICATION_MATCHED', {
  ...tuple, ...receiptValues(), canonical_permit_id: 'owner', canonical_record_id: tuple.candidate_record_id,
  resolution_relationship: 'EXISTING_PUBLICATION', disposition: 'EXISTING_PUBLICATION_MATCH',
  capture_fact: 'CANDIDATE_KNOWN', storage_status: 'PUBLISHED',
}, { ...tuple, ...receiptFieldsForEvent(), canonical_permit_id: 'owner', canonical_record_id: tuple.candidate_record_id,
  comparison_result: 'EXACT', evidence_kind: 'EXISTING_PUBLICATION' },
{ input: originalBytes, permit: permitRow('PUBLISHED'), record: recordRow(true),
  attemptPermit: directAttempt, ownerInvocation: published.expected });
const prevented = vector('D9A semantic non-entry only', a, 'INVOCATION_FAILURE_OBSERVED', {
  disposition: 'KNOWN_INVOCATION_FAILURE', capture_fact: 'CORE_NOT_DISPATCHED', storage_status: 'NONE',
  failure_observed: 1, failure_kind: 'CORE_DISPATCH_PREVENTED', failure_stage: 'CORE_PRE_DISPATCH',
  failure_code: 'DISPATCH_PREVENTED',
}, { evidence_kind: 'INVOCATION_FAILURE', failure_stage: 'CORE_PRE_DISPATCH', failure_code: 'DISPATCH_PREVENTED',
  affected_permit_id: 'owner', permit_before: permitFactsImage(permitRow('RESERVED')),
  permit_after: permitFactsImage(permitRow('KNOWN_FAILURE', originalId, 'owner', 'RESERVED')) },
{ permitBefore: permitRow('RESERVED'), permit: permitRow('KNOWN_FAILURE', originalId, 'owner', 'RESERVED') });
const quarantine = vector('quarantine', unknown, 'INVOCATION_QUARANTINED',
  { disposition: 'QUARANTINED_INVOCATION' }, { block_reason: 'PROTOCOL_VIOLATION' });
const preventedSettled = vector('D9A E then S (no physical W claim)', prevented, 'INVOCATION_SETTLED',
  { settled: 1 }, { evidence_kind: 'ACCOUNTED_SETTLEMENT' });
const conflictingBytes = new Uint8Array([1, 2, 3]);
const conflictingDigest = createHash('sha256').update(conflictingBytes).digest('hex');
const vectors: readonly Vector[] = [
  a,
  vector('refusal', a, 'ADAPTER_ADMISSION_REFUSED', { adapter_capture_admitted: 0,
    capture_fact: 'NOT_ADMITTED', storage_status: 'NONE', disposition: 'ADMISSION_REFUSED' },
  { evidence_kind: 'ADAPTER_COMPLETION' }),
  vector('construction', a, 'CONSTRUCTION_FAILURE_OBSERVED', { adapter_capture_admitted: 1,
    capture_fact: 'CONSTRUCTION_FAILED', storage_status: 'NONE', disposition: 'KNOWN_INVOCATION_FAILURE',
    failure_observed: 1, failure_kind: 'CONSTRUCTION_NO_CANDIDATE', failure_stage: 'CONSTRUCTION', failure_code: 'FAILED' },
  { evidence_kind: 'ADAPTER_COMPLETION', failure_stage: 'CONSTRUCTION', failure_code: 'FAILED' }),
  bound, prepared, existing, existingPublished, published,
  vector('typed failure', bound, 'INVOCATION_FAILURE_OBSERVED', { failure_observed: 1,
    failure_kind: 'INVOCATION_FAILURE', failure_stage: 'SINK', failure_code: 'STORAGE_UNAVAILABLE',
    disposition: 'KNOWN_INVOCATION_FAILURE' },
  { evidence_kind: 'INVOCATION_FAILURE', failure_stage: 'SINK', failure_code: 'STORAGE_UNAVAILABLE' },
  { permit: permitRow('BOUND') }),
  unknown,
  vector('byte conflict', a, 'CANDIDATE_CONFLICT_RECORDED', { ...tuple, capture_fact: 'CANDIDATE_KNOWN',
    adapter_capture_admitted: 1, disposition: 'CONFLICTING_CANDIDATE' },
  { ...tuple, comparison_result: 'DIFFERENT', conflict_kind: 'BYTE_INEQUALITY' },
  { input: originalBytes, permit: { ...permitRow('PREPARED', direct.expected.id as string, 'conflict-owner'),
    candidate_length: 3, candidate_digest: conflictingDigest },
  record: { ...recordRow(false), owner_permit_id: 'conflict-owner',
    bytes: conflictingBytes, length: 3, digest: conflictingDigest } }),
  quarantine, recovery, ack, settled, preventedSettled,
];
function finalBindings(v: Vector) {
  const all = [...v.prefix, { event: v.event, facts: v.facts }];
  const permits = new Map<string, PermitFacts>(), records = new Map<string, RecordFacts>();
  for (const { facts } of all) {
    if (facts.permit) permits.set(facts.permit.id as string, facts.permit);
    if (facts.attemptPermit) permits.set(facts.attemptPermit.id as string, facts.attemptPermit);
    if (facts.record) records.set(facts.record.id, facts.record);
  }
  return { permits: [...permits.values()], records: [...records.values()] };
}
function replay(v: Vector, event = v.event, facts = v.facts, ledger = v.expected) {
  return verifyInvocationReplay([...v.prefix, { event, facts }], ledger, finalBindings(v));
}
test('pure: new vectors cover the exact 15-event catalog without adding an event', () => {
  assert.deepEqual([...new Set(vectors.map(v => v.event.event_type))].sort(), [...INVOCATION_EVENTS].sort());
  assert.equal(JOURNAL_FIELDS.length, 47);
  assert.equal(PERMIT_FIELDS.length, 22);
});
for (const v of vectors) {
  test(`pure: reducer/replay positive ${v.name}`, () => {
    const before = JSON.stringify(v);
    assert.deepEqual(reduceInvocation(v.prior, v.event, v.facts), v.expected);
    const result = replay(v);
    assert.equal(result.ok, true, result.ok ? undefined : result.code);
    if (result.ok) assert.deepEqual(result.projection, v.expected);
    assert.equal(JSON.stringify(v), before, 'read-only replay must not rewrite history/snapshots');
  });
  test(`pure: reducer/replay rejects forged projection ${v.name}`, () => {
    const p = { ...v.expected, original_writer_epoch: 2 };
    const forged = { ...v.event, result_projection: invocationProjectionImage(p) };
    assert.throws(() => reduceInvocation(v.prior, forged, v.facts), /PROJECTION_DIVERGENCE/);
    assert.equal(replay(v, forged).ok, false);
  });
  test(`pure: reducer/replay rejects absent typed evidence ${v.name}`, () => {
    const facts = { ...v.facts };
    if (v.prior === null) delete facts.allocation; else delete facts.observation;
    assert.throws(() => reduceInvocation(v.prior, v.event, facts));
    assert.equal(replay(v, v.event, facts).ok, false);
  });
  test(`pure: reducer/replay rejects extra or wrong-typed event evidence ${v.name}`, () => {
    const forged = { ...v.event, secondary_evidence_kind: 'CORE_ACK_OBSERVATION' };
    assert.throws(() => reduceInvocation(v.prior, forged, v.facts));
    assert.equal(replay(v, forged).ok, false);
    assert.throws(() => reduceInvocation(v.prior, { ...v.event, unrecognized: 1 } as InvocationEvent, v.facts));
  });
}
function rejectedBoth(v: Vector, e: InvocationEvent, facts = v.facts, code?: RegExp) {
  if (code) assert.throws(() => reduceInvocation(v.prior, e, facts), code);
  else assert.throws(() => reduceInvocation(v.prior, e, facts));
  assert.equal(replay(v, e, facts).ok, false);
}
for (const key of ['scope_key', 'session_id', 'stream_id', 'invocation_id'] as const) {
  test(`pure: reducer/replay rejects wrong ${key} even with matching observation`, () => {
    const e = { ...bound.event, [key]: 'foreign' };
    if (key === 'invocation_id') e.event_id = invocationEventId('foreign', e.event_no as number);
    rejectedBoth(bound, e, { ...bound.facts, observation: { ...bound.facts.observation!, [key]: 'foreign',
      event_id: e.event_id as string } }, /INVOCATION_IDENTITY_MISMATCH/);
  });
}
test('pure: duplicate admission, gaps, duplicate positions and nondeterministic IDs fail', () => {
  for (const e of [
    { ...bound.event, event_type: 'INVOCATION_ADMITTED', evidence_kind: 'DURABLE_ADMISSION' },
    { ...bound.event, event_no: 3, event_id: invocationEventId(originalId, 3) },
    { ...bound.event, event_no: 1, event_id: invocationEventId(originalId, 1) },
    { ...bound.event, event_id: 'not-deterministic' },
  ]) rejectedBoth(bound, e);
  assert.equal(verifyInvocationReplay([...bound.prefix, { event: a.event, facts: a.facts }],
    bound.expected, finalBindings(bound)).ok, false);
  assert.equal(verifyInvocationReplay([], a.expected, finalBindings(a)).ok, false);
});
test('pure: exact committed duplicate returns prior without another charge; conflict cannot replay', () => {
  assert.equal(reduceInvocation(bound.expected, bound.event, bound.facts, bound.event), bound.expected);
  assert.throws(() => reduceInvocation(bound.expected, bound.event, bound.facts,
    { ...bound.event, granted_evidence_events: 1 }), /EVENT_REPLAY_CONFLICT/);
  assert.throws(() => reduceInvocation(bound.expected, bound.event, bound.facts), /NONCONTIGUOUS/);
  assert.equal(verifyInvocationReplay([...bound.prefix, { event: bound.event, facts: bound.facts },
    { event: bound.event, facts: bound.facts }], bound.expected, finalBindings(bound)).ok, false);
});
test('pure: every Projection field is independently compared, not trusted from the stored image', () => {
  for (const k of INVOCATION_FIELDS) {
    const bad = { ...published.expected };
    if (bad[k] === null) bad[k] = 'forged';
    else if (typeof bad[k] === 'number') bad[k] = (bad[k] as number) + 1;
    else bad[k] = `${bad[k]}-forged`;
    rejectedBoth(published, { ...published.event, result_projection: JSON.stringify(bad) });
  }
});
test('pure: committed duplicate cannot borrow another Invocation identity or scope to skip Core checks', () => {
  for (const field of ['invocation_id', 'scope_key', 'session_id', 'stream_id', 'original_writer_epoch'] as const) {
    const forged = { ...bound.event, [field]: field === 'original_writer_epoch' ? 2 : 'foreign' };
    forged.event_id = invocationEventId(forged.invocation_id as string, forged.event_no as number);
    const facts = { ...bound.facts, observation: { ...bound.facts.observation!,
      event_id: forged.event_id as string, invocation_id: forged.invocation_id as string,
      scope_key: forged.scope_key as string, session_id: forged.session_id as string,
      stream_id: forged.stream_id as string } };
    assert.throws(() => reduceInvocation(bound.expected, forged, facts, forged), /INVOCATION_IDENTITY_MISMATCH/);
  }
  const before = invocationProjectionImage(bound.expected);
  assert.equal(reduceInvocation(bound.expected, bound.event, bound.facts, bound.event), bound.expected);
  assert.equal(invocationProjectionImage(bound.expected), before);
});
test('pure: P0 admission cannot import a partially bound or retained Candidate into a RESERVED Permit', () => {
  for (const [key, value] of [
    ['id', null], ['id', ''], ['sequence', 1], ['kind', 'CAPTURE_EVENT'],
    ['candidate_length', 1], ['candidate_digest', originalDigest], ['retained_record_id', tuple.candidate_record_id],
  ] as const) {
    rejectedBoth(a, a.event, { ...a.facts, permit: { ...a.facts.permit!, [key]: value } },
      /INVALID_ADMISSION_PERMIT/);
  }
});
test('pure: replay rejects noncanonical final owners and missing nonpurged byte custody without repair', () => {
  const entries = [...published.prefix, { event: published.event, facts: published.facts }];
  const snapshot = finalBindings(published), before = JSON.stringify({ entries, snapshot });
  for (const owner of [
    { ...snapshot.permits[0], extra: null },
    Object.fromEntries(Object.entries(snapshot.permits[0]).reverse()),
  ]) {
    assert.equal(verifyInvocationReplay(entries, published.expected,
      { ...snapshot, permits: [owner as PermitFacts] }).ok, false);
  }
  for (const patch of [
    { bytes: null }, { bytes: new Uint8Array(0) }, { bytes: new Uint8Array(originalBytes.length) },
    { purged: 1 as const }, { published: 0 as const },
  ]) {
    assert.equal(verifyInvocationReplay(entries, published.expected,
      { ...snapshot, records: snapshot.records.map(r => ({ ...r, ...patch })) }).ok, false);
  }
  assert.equal(JSON.stringify({ entries, snapshot }), before);
  assert.equal(verifyInvocationReplay(entries, published.expected, snapshot).ok, true);
});
test('pure: missing, extra, reordered, duplicate-key and type-invalid Projection images are rejected', () => {
  const p = { ...bound.expected }; delete (p as any).id;
  for (const image of [
    JSON.stringify(p), JSON.stringify({ ...bound.expected, row_projection: '{}' }),
    JSON.stringify(Object.fromEntries(Object.entries(bound.expected).reverse())),
    JSON.stringify({ ...bound.expected, reserve_record: '1' }),
    bound.event.result_projection!.toString().replace('"id":', '"id":"duplicate","id":'),
    `${bound.event.result_projection} `,
  ]) rejectedBoth(bound, { ...bound.event, result_projection: image });
});
test('pure: every evidenced final Permit, including non-owning D8 P1, must retain its full image', () => {
  for (const v of [a, bound, prepared, published, existing, existingPublished, preventedSettled]) {
    const entries = [...v.prefix, { event: v.event, facts: v.facts }], snapshot = finalBindings(v);
    const before = JSON.stringify({ entries, snapshot });
    for (const p of snapshot.permits) {
      assert.equal(verifyInvocationReplay(entries, v.expected,
        { ...snapshot, permits: snapshot.permits.filter(x => x.id !== p.id) }).ok, false);
      for (const patch of [
        { state: 'INVALID' }, { last_confirmed_phase: 'INVALID' }, { creating_invocation_id: 'foreign' },
        { writer_epoch: 2 }, { origin: 'RECOVERY_SURVIVOR' }, { session_id: 'foreign' }, { stream_id: 'foreign' },
        { record_id: 'assigned' }, { retained_record_id: 'assigned' }, { sequence: 2 },
        { candidate_digest: '0'.repeat(64) }, { last_event_id: 'changed' }, { reserve_record: 0 },
      ]) {
        if (Object.entries(patch).every(([k, value]) => p[k as keyof PermitFacts] === value)) continue;
        assert.equal(verifyInvocationReplay(entries, v.expected, { ...snapshot,
          permits: snapshot.permits.map(x => x.id === p.id ? { ...x, ...patch } as PermitFacts : x) }).ok, false);
      }
    }
    assert.equal(verifyInvocationReplay(entries, v.expected,
      { ...snapshot, permits: [...snapshot.permits, snapshot.permits[0]] }).ok, false);
    assert.equal(JSON.stringify({ entries, snapshot }), before);
    assert.equal(verifyInvocationReplay(entries, v.expected, snapshot).ok, true);
  }
  for (const v of [existing, existingPublished]) {
    assert.equal(reduceInvocation(v.expected, v.event, v.facts, v.event), v.expected);
  }
});
test('pure: final Record cannot advance, reverse, duplicate or lose evidenced custody', () => {
  for (const v of [prepared, published, existing, existingPublished]) {
    const entries = [...v.prefix, { event: v.event, facts: v.facts }], snapshot = finalBindings(v);
    for (const patch of [
      { id: 'foreign' }, { bytes: null }, { bytes: new Uint8Array(originalBytes.length) },
      { length: originalBytes.length + 1 }, { digest: '0'.repeat(64) }, { purged: 1 as const },
      { published: v === prepared || v === existing ? 1 as const : 0 as const },
      { lifecycle_state: 'QUARANTINED' }, { commit_id: 'foreign' }, { ordinal: 2 },
      { owner_permit_id: 'attempt' },
    ]) assert.equal(verifyInvocationReplay(entries, v.expected, { ...snapshot,
      records: snapshot.records.map(r => ({ ...r, ...patch })) }).ok, false);
    assert.equal(verifyInvocationReplay(entries, v.expected, { ...snapshot, records: [] }).ok, false);
    assert.equal(verifyInvocationReplay(entries, v.expected,
      { ...snapshot, records: [...snapshot.records, snapshot.records[0]] }).ok, false);
  }
});
test('pure: Candidate tuple, immutable creator, original Writer and wrong Permit phase cannot change', () => {
  rejectedBoth(prepared, { ...prepared.event, candidate_sequence: 2 });
  rejectedBoth(prepared, prepared.event, { ...prepared.facts,
    permit: { ...prepared.facts.permit!, creating_invocation_id: 'foreign' } });
  rejectedBoth(prepared, { ...prepared.event, original_writer_epoch: 2 });
  const wrongPhase = { ...prepared.facts.permitBefore!, state: 'PREPARED', last_confirmed_phase: 'PREPARED' };
  rejectedBoth(prepared, { ...prepared.event, permit_before: permitFactsImage(wrongPhase) },
    { ...prepared.facts, permitBefore: wrongPhase }, /INVALID_PERMIT_PHASE/);
});
test('pure: unknown cannot jump to publication; unsupported failure cannot rewrite unknown as failure', () => {
  const jump = vector('bad jump', unknown, 'PUBLICATION_COMMITTED', { ...published.expected,
    disposition: 'CANDIDATE_RESOLVED' }, { ...published.event, event_no: 3,
    event_id: invocationEventId(originalId, 3) }, { ...published.facts,
    observation: { ...published.facts.observation!, event_id: invocationEventId(originalId, 3) } });
  rejectedBoth(jump, jump.event, jump.facts, /INVALID_STORAGE_TRANSITION/);
  const guessedFailure = vector('bad loss inference', unknown, 'INVOCATION_FAILURE_OBSERVED',
    { disposition: 'KNOWN_INVOCATION_FAILURE', failure_observed: 1, failure_kind: 'INVOCATION_FAILURE',
      failure_stage: 'SINK', failure_code: 'FAILED' },
    { evidence_kind: 'INVOCATION_FAILURE', failure_stage: 'SINK', failure_code: 'FAILED' });
  rejectedBoth(guessedFailure, guessedFailure.event, guessedFailure.facts, /PROJECTION_DIVERGENCE/);
});
test('pure: observed failure remains sticky through later proven Prepare and Publish', () => {
  const failure = vectors.find(v => v.name === 'typed failure')!;
  const restored = vector('prepared after attempt failure', failure, 'CANDIDATE_PREPARED',
    { canonical_record_id: tuple.candidate_record_id, storage_status: 'PREPARED',
      reserve_record: 0, reserve_ride: 0, reserved_payload_bytes: 0 },
    { ...prepared.event, event_no: 4, event_id: invocationEventId(originalId, 4) },
    { ...prepared.facts, observation: { ...prepared.facts.observation!, event_id: invocationEventId(originalId, 4) } });
  assert.deepEqual(reduceInvocation(restored.prior, restored.event, restored.facts), restored.expected);
  assert.equal(replay(restored).ok, true);
  assert.equal(restored.expected.failure_observed, 1);
  assert.equal(restored.expected.disposition, 'KNOWN_INVOCATION_FAILURE');
  const laterPublication = vector('published after attempt failure', restored, 'PUBLICATION_COMMITTED',
    { storage_status: 'PUBLISHED', ...receiptValues() }, { ...published.event,
      event_no: 5, event_id: invocationEventId(originalId, 5) },
    { ...published.facts, observation: { ...published.facts.observation!, event_id: invocationEventId(originalId, 5) } });
  assert.deepEqual(reduceInvocation(laterPublication.prior, laterPublication.event, laterPublication.facts),
    laterPublication.expected);
  assert.equal(replay(laterPublication).ok, true);
  assert.equal(laterPublication.expected.failure_observed, 1);
  assert.equal(laterPublication.expected.failure_code, 'STORAGE_UNAVAILABLE');
});
test('pure: incorrect receipt, another Invocation ACK and recovery-fabricated original ACK fail', () => {
  rejectedBoth(ack, { ...ack.event, observed_receipt_commit_id: 'other-commit' });
  rejectedBoth(ack, ack.event, { ...ack.facts,
    observation: { ...ack.facts.observation!, invocation_id: direct.expected.id as string } });
  rejectedBoth(recovery, { ...recovery.event,
    result_projection: invocationProjectionImage({ ...recovery.expected, ack_observed: 1 }) });
  assert.equal(reduceInvocation(recovery.prior, recovery.event, recovery.facts).ack_observed, null);
  assert.equal(recovery.expected.original_writer_epoch, 1);
});
test('pure: double settlement, unproven releases and an intervening D9A event fail', () => {
  assert.throws(() => reduceInvocation(settled.expected, { ...settled.event, event_no: 7,
    event_id: invocationEventId(originalId, 7) }, settled.facts));
  rejectedBoth(settled, settled.event, { ...settled.facts, release: undefined });
  rejectedBoth(settled, settled.event, { ...settled.facts,
    release: { ...settled.facts.release!, reserved_evidence_bytes: 0 } });
  const intervening = vector('D9A intervening', prevented, 'OUTCOME_UNKNOWN_RECORDED',
    { disposition: 'UNKNOWN_INVOCATION_OUTCOME' }, {});
  rejectedBoth(intervening, intervening.event, intervening.facts, /D9A_SETTLEMENT_MUST_FOLLOW/);
  assert.equal(replay(prevented).ok, false, 'persisted E without immediately following S is incomplete');
  const result = reduceInvocation(prevented.prior, prevented.event, prevented.facts);
  for (const key of ['adapter_capture_admitted', 'candidate_record_id', 'canonical_permit_id',
    'canonical_record_id', 'receipt_record_id', 'ack_observed'] as const) assert.equal(result[key], null);
  assert.equal(result.capture_fact, 'CORE_NOT_DISPATCHED');
  assert.equal(result.failure_kind, 'CORE_DISPATCH_PREVENTED');
  assert.equal(replay(preventedSettled).ok, true); // semantic E/S only, not a physical W assertion
});
test('pure: quarantine cannot reverse and a divergent final Ledger/owner/Record is never repaired', () => {
  const reversal = vector('bad reversal', quarantine, 'OUTCOME_UNKNOWN_RECORDED',
    { disposition: 'UNKNOWN_INVOCATION_OUTCOME' }, {});
  rejectedBoth(reversal, reversal.event, reversal.facts, /QUARANTINE_TERMINAL/);
  assert.equal(replay(bound, bound.event, bound.facts, { ...bound.expected, invocation_no: 2 }).ok, false);
  const entries = [...published.prefix, { event: published.event, facts: published.facts }];
  const snapshot = finalBindings(published);
  assert.equal(verifyInvocationReplay(entries, published.expected, { ...snapshot,
    permits: snapshot.permits.map(p => ({ ...p, creating_invocation_id: 'other' })) }).ok, false);
  assert.equal(verifyInvocationReplay(entries, published.expected, { ...snapshot,
    records: snapshot.records.map(r => ({ ...r, owner_permit_id: 'other' })) }).ok, false);
  assert.equal(verifyInvocationReplay(entries, published.expected, { permits: [], records: [] }).ok, false);
});
test('pure: D8 is a non-owning exact match, not digest equality, phase borrowing or Sequence policy', () => {
  assert.equal(existing.expected.resolution_relationship, 'EXISTING_OWNER');
  assert.equal(existing.facts.permit!.creating_invocation_id, originalId);
  assert.equal(existing.facts.attemptPermit!.last_confirmed_phase, 'RESERVED');
  assert.equal(existingPublished.expected.ack_observed, null);
  rejectedBoth(existing, { ...existing.event, comparison_result: 'UNAVAILABLE' });
  rejectedBoth(existing, { ...existing.event, comparison_result: 'NOT_PERFORMED' });
  rejectedBoth(existing, existing.event, { ...existing.facts, record: { ...existing.facts.record!, bytes: null } });
  rejectedBoth(existing, existing.event, { ...existing.facts,
    attemptPermit: { ...existing.facts.attemptPermit!, last_confirmed_phase: 'PUBLISHED' } });
  for (const patch of [
    { original_writer_epoch: 2 },
    // A direct owner has no adapter admission; only its origin should disagree with the Permit.
    { origin: 'DIRECT_APPEND', adapter_capture_admitted: null },
    { creation_counter: 2 },
  ]) {
    rejectedBoth(existing, existing.event, { ...existing.facts,
      ownerInvocation: { ...existing.facts.ownerInvocation!, ...patch } }, /OWNER_INVOCATION_MISMATCH/);
  }
  const coordinatorMatch = vector('sequence choice refused', a, 'EXISTING_CANDIDATE_MATCHED',
    { ...existing.expected, id: originalId, origin: 'COORDINATOR', creation_counter: 1, invocation_no: 1,
      adapter_capture_admitted: 1 }, { ...existing.event, invocation_id: originalId,
      event_id: invocationEventId(originalId, 2) }, { ...existing.facts,
      observation: { ...existing.facts.observation!, invocation_id: originalId,
        event_id: invocationEventId(originalId, 2) } });
  rejectedBoth(coordinatorMatch, coordinatorMatch.event, coordinatorMatch.facts, /SEQUENCE_POLICY_UNRESOLVED/);
});
for (const v of [existing, existingPublished]) {
  test(`pure: ${v.name} keeps P1 non-owning and Candidate evidence on its Invocation and Journal`, () => {
    const before = JSON.stringify(v.facts);
    const p1 = v.facts.attemptPermit!, p0 = v.facts.permit!, record = v.facts.record!;
    assert.deepEqual(Object.keys(p1), [...PERMIT_FIELDS]);
    assert.equal(p1.state, 'RESOLVED_EXISTING');
    assert.equal(p1.last_confirmed_phase, 'RESERVED');
    assert.equal(p1.retained_record_id, null);
    assert.notEqual(p1.id, p0.id);
    assert.equal(p1.creating_invocation_id, v.event.invocation_id);
    assert.equal(v.event.invocation_id, v.expected.id);
    assert.equal(p0.creating_invocation_id, originalId);
    assert.equal(record.owner_permit_id, p0.id);
    assert.equal(p0.retained_record_id, record.id);
    const result = reduceInvocation(v.prior, v.event, v.facts);
    assert.deepEqual(result, v.expected);
    assert.equal(replay(v).ok, true);
    for (const [own, observed] of [
      ['record_id', 'candidate_record_id'], ['sequence', 'candidate_sequence'],
      ['kind', 'candidate_kind'], ['candidate_length', 'candidate_length'],
      ['candidate_digest', 'candidate_digest'],
    ] as const) {
      assert.equal(p1[own], null);
      assert.equal(p0[own], tuple[observed]);
      assert.equal(v.event[observed], tuple[observed]);
      assert.equal(result[observed], tuple[observed]);
    }
    for (const key of ['affected_permit_id', 'permit_before', 'permit_after'] as const) {
      assert.equal(v.event[key], null);
    }
    assert.equal(result.canonical_permit_id, p0.id);
    assert.equal(result.canonical_record_id, record.id);
    assert.equal(result.ack_observed, null);
    for (const key of ['reserve_record', 'reserve_ride', 'reserved_payload_bytes'] as const) {
      assert.equal(result[key], v.prior![key], 'D8 does not release resource reservations');
      assert.equal(p1[key], direct.facts.permit![key]);
    }
    assert.equal(result.receipt_commit_id, record.commit_id);
    assert.equal(result.receipt_ordinal, record.ordinal);
    assert.equal(JSON.stringify(v.facts), before, 'P0, P1, Record and owner Invocation remain unchanged');
  });
  for (const [field, value] of [
    ['record_id', tuple.candidate_record_id], ['sequence', tuple.candidate_sequence],
    ['kind', tuple.candidate_kind], ['candidate_length', tuple.candidate_length],
    ['candidate_digest', tuple.candidate_digest],
  ] as const) {
    test(`pure: ${v.name} rejects P1-owned ${field} even when it matches the Candidate`, () => {
      rejectedBoth(v, v.event, { ...v.facts,
        attemptPermit: { ...v.facts.attemptPermit!, [field]: value } }, /NONOWNER_CANDIDATE_MISMATCH/);
    });
  }
  test(`pure: ${v.name} rejects invalid P1 phases, ownership, identity and retained Record`, () => {
    for (const phase of ['BOUND', 'PREPARED', 'PUBLISHED']) {
      rejectedBoth(v, v.event, { ...v.facts,
        attemptPermit: { ...v.facts.attemptPermit!, last_confirmed_phase: phase } }, /INVALID_NONOWNER/);
    }
    rejectedBoth(v, v.event, { ...v.facts,
      attemptPermit: permitRow('RESOLVED_EXISTING', direct.expected.id as string, 'attempt', 'BOUND') },
    /INVALID_NONOWNER/);
    for (const [key, value] of [
      ['state', 'RESERVED'], ['creating_invocation_id', originalId], ['id', 'owner'],
      ['session_id', 'foreign'], ['stream_id', 'foreign'], ['origin', 'COORDINATOR'],
      ['writer_epoch', 2], ['retained_record_id', tuple.candidate_record_id],
    ] as const) {
      rejectedBoth(v, v.event, { ...v.facts,
        attemptPermit: { ...v.facts.attemptPermit!, [key]: value } }, /INVALID_NONOWNER/);
    }
    rejectedBoth(v, v.event, { ...v.facts, attemptPermit: undefined }, /INVALID_NONOWNER/);
    const wrongInvocation = { ...v.event, invocation_id: originalId,
      event_id: invocationEventId(originalId, v.event.event_no as number) };
    rejectedBoth(v, wrongInvocation, { ...v.facts,
      observation: { ...v.facts.observation!, invocation_id: originalId,
        event_id: wrongInvocation.event_id as string } }, /INVOCATION_IDENTITY_MISMATCH/);
  });
  test(`pure: ${v.name} preserves event NULL restrictions, P0 validation and exact custody`, () => {
    for (const [key, value] of [
      ['affected_permit_id', 'attempt'],
      ['permit_before', permitFactsImage(direct.facts.permit!)],
      ['permit_after', permitFactsImage(v.facts.attemptPermit!)],
    ] as const) {
      rejectedBoth(v, { ...v.event, [key]: value }, v.facts, /UNSUPPORTED_EVENT_EVIDENCE/);
    }
    rejectedBoth(v, { ...v.event, affected_permit_id: 'attempt',
      permit_before: permitFactsImage(direct.facts.permit!),
      permit_after: permitFactsImage(v.facts.attemptPermit!) }, v.facts, /UNSUPPORTED_EVENT_EVIDENCE/);
    rejectedBoth(v, v.event, { ...v.facts, input: undefined });
    rejectedBoth(v, v.event, { ...v.facts, record: { ...v.facts.record!, bytes: null } });
    rejectedBoth(v, v.event, { ...v.facts, ownerInvocation: undefined });
    rejectedBoth(v, v.event, { ...v.facts,
      permit: { ...v.facts.permit!, creating_invocation_id: 'foreign' } });
    rejectedBoth(v, v.event, { ...v.facts,
      permit: { ...v.facts.permit!, candidate_digest: '0'.repeat(64) } });
    rejectedBoth(v, v.event, { ...v.facts,
      record: { ...v.facts.record!, owner_permit_id: 'attempt' } });
    rejectedBoth(v, { ...v.event, comparison_result: 'UNAVAILABLE' });
    rejectedBoth(v, { ...v.event, result_projection: invocationProjectionImage({
      ...v.expected, ack_observed: 1,
    }) }, v.facts, /PROJECTION_DIVERGENCE/);
  });
  test(`pure: ${v.name} duplicate is effect-free and conflicting event content is rejected`, () => {
    const before = JSON.stringify(v);
    assert.equal(reduceInvocation(v.expected, v.event, v.facts, v.event), v.expected);
    assert.equal(JSON.stringify(v), before);
    assert.throws(() => reduceInvocation(v.expected, v.event, v.facts,
      { ...v.event, candidate_digest: '0'.repeat(64) }), /EVENT_REPLAY_CONFLICT/);
    assert.throws(() => reduceInvocation(v.expected, v.event, v.facts,
      { ...v.event, comparison_result: 'DIFFERENT' }), /EVENT_REPLAY_CONFLICT/);
    // A foreign Invocation with the old event ID is malformed, not a same-ID content conflict.
    assert.throws(() => reduceInvocation(v.expected, v.event, v.facts,
      { ...v.event, invocation_id: originalId }), /INVALID_EVENT_ID/);
    assert.equal(verifyInvocationReplay([...v.prefix, { event: v.event, facts: v.facts },
      { event: v.event, facts: v.facts }], v.expected, finalBindings(v)).ok, false);
  });
}
test('pure: D8 published resolution requires the exact existing receipt without a new publication', () => {
  const v = existingPublished, record = v.facts.record!;
  for (const [key, value] of [
    ['observed_receipt_record_id', 'foreign'], ['observed_receipt_commit_id', 'foreign'],
    ['observed_receipt_ordinal', 2], ['observed_receipt_length', originalBytes.length + 1],
  ] as const) rejectedBoth(v, { ...v.event, [key]: value });
  rejectedBoth(v, v.event, { ...v.facts, record: { ...record, publication_counter: 2 } });
  const result = reduceInvocation(v.prior, v.event, v.facts);
  assert.equal(result.receipt_record_id, record.id);
  assert.equal(result.receipt_commit_id, record.commit_id);
  assert.equal(result.receipt_ordinal, record.ordinal);
  assert.equal(result.receipt_length, record.length);
  assert.equal(record.publication_counter, 1);
  assert.equal(v.facts.permit!.state, 'PUBLISHED');
  assert.equal(v.facts.ownerInvocation!.ack_observed, null);
});
test('pure: D8 does not transfer the canonical owner Invocation ACK to the resolver', () => {
  const v = existingPublished;
  const facts = { ...v.facts, ownerInvocation: ack.expected };
  const before = JSON.stringify(facts);
  assert.equal(facts.ownerInvocation.ack_observed, 1);
  const result = reduceInvocation(v.prior, v.event, facts);
  assert.deepEqual(result, v.expected);
  assert.equal(result.ack_observed, null);
  assert.equal(replay(v, v.event, facts).ok, true);
  assert.equal(JSON.stringify(facts), before);
});
test('pure: full Journal charge includes all 47 columns, escaped Projection TEXT and explicit nulls', () => {
  for (const v of vectors) {
    const p: any = JSON.parse(v.event.result_projection as string);
    for (const k of ['reserve_record', 'reserve_ride', 'reserved_payload_bytes',
      'reserved_evidence_events', 'reserved_evidence_bytes']) p[k] = 9007199254740991;
    const full = { ...v.event, result_projection: JSON.stringify(p) };
    const independent = JSON.stringify(full);
    assert.equal(journalChargeImage(v.event, v.expected), independent);
    assert.equal(journalChargeBytes(v.event, v.expected), Buffer.byteLength(independent, 'utf8'));
    assert.deepEqual(Object.keys(JSON.parse(independent)), [...JOURNAL_FIELDS]);
    assert.ok(independent.includes('"comparison_record_id":null'));
    assert.ok(Buffer.byteLength(journalImage(v.event)) <= Buffer.byteLength(independent));
  }
  const unicode = { ...bound.event, block_reason: 'العربية 😀 "quote"\\\n' };
  assert.ok(journalChargeBytes(unicode, bound.expected) > journalChargeImage(unicode, bound.expected).length);
  assert.throws(() => journalChargeBytes({ ...bound.event, generated_marker: 1 } as InvocationEvent,
    bound.expected), /INVALID_CANONICAL_FIELDS/);
});
test('pure: sequential/coexisting allocations add; exclusive complete paths use cumulative maximum', () => {
  const path = (v: Vector) => [...v.prefix, { event: v.event, facts: v.facts }].map(({ event }) => ({
    identity: `Journal:${event.event_id}`, image: journalChargeImage(event, JSON.parse(event.result_projection as string)),
  }));
  const full = path(published), other = path(existingPublished);
  const expected = full.reduce((n, a) => n + Buffer.byteLength(a.image), 0);
  assert.equal(logicalAllocationTotal(full), expected);
  assert.equal(logicalAllocationTotal([...full, ...full]), expected, 'exact replay has no repeated allocation');
  assert.ok(expected > Math.max(...full.map(a => Buffer.byteLength(a.image))), 'not max(single event)');
  assert.equal(maximumCumulativeAllocation([full, other]),
    Math.max(logicalAllocationTotal(full), logicalAllocationTotal(other)));
  assert.equal(logicalAllocationTotal([...full, ...other]),
    logicalAllocationTotal(full) + logicalAllocationTotal(other), 'distinct Invocations coexist');
  assert.throws(() => logicalAllocationTotal([...full, { ...full[0], image: 'conflicting image' }]), /REPLAY_CONFLICT/);
  const components = logicalImageComponents(published.event, published.expected);
  assert.equal(components.complete, false);
  assert.ok(components.blocked.some(x => x.includes('Witness')));
  assert.ok(components.blocked.some(x => x.includes('index')));
  assert.equal(logicalAllocationTotal([{ identity: 'Journal', image: journalChargeImage(published.event, published.expected) },
    { identity: 'Ledger', image: invocationProjectionImage(published.expected) }]),
  components.journalImageBytes + components.ledgerImageBytes); // no third Projection allocation
});
test('pure: event/grant arithmetic rejects invalid values, underflow and forged authorized grants', () => {
  for (const value of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '1']) {
    rejectedBoth(a, { ...a.event, granted_evidence_bytes: value } as InvocationEvent);
  }
  rejectedBoth(a, { ...a.event, granted_evidence_events: 0, granted_evidence_bytes: 0 },
    { ...a.facts, grants: { events: 0, bytes: 0 } }, /UNDERFLOW/);
  rejectedBoth(bound, { ...bound.event, granted_evidence_events: 1 });
});
test('pure: allocation accounting rejects malformed text/fields instead of charging normalized evidence', () => {
  for (const text of ['\ud800', '\udfff', 'a\ud800b']) {
    assert.throws(() => logicalAllocationTotal([{ identity: text, image: '{}' }]), /INVALID_ALLOCATION_TEXT/);
    assert.throws(() => logicalAllocationTotal([{ identity: 'Journal', image: text }]), /INVALID_ALLOCATION_TEXT/);
  }
  for (const allocation of [
    { identity: 'Journal', image: undefined }, { identity: 'Journal', image: null },
    { identity: 'Journal', image: '{}', generated: 0 },
    { identity: 'Journal', get image() { throw new Error('must not execute'); } },
  ]) assert.throws(() => logicalAllocationTotal([allocation as { identity: string; image: string }]),
    /INVALID_ALLOCATION/);
  const allocation = { identity: 'Journal', image: '{"text":"العربية 😀 \\"quote\\""}' };
  const before = JSON.stringify(allocation);
  assert.equal(logicalAllocationTotal([allocation, allocation]), Buffer.byteLength(allocation.image, 'utf8'));
  assert.equal(JSON.stringify(allocation), before);
  assert.equal(logicalImageComponents(published.event, published.expected).complete, false);
});
test('pure: known accounting rows have stable identities without claiming an unknown Permit allocation', () => {
  for (const v of vectors) {
    const components = logicalImageComponents(v.event, v.expected);
    assert.equal(components.knownImageBytes, components.journalImageBytes + components.ledgerImageBytes);
    assert.equal(logicalAllocationTotal([...components.allocations, ...components.allocations]),
      components.knownImageBytes);
    assert.equal(components.permitImageBytes, v.event.permit_after === null ? null
      : Buffer.byteLength(v.event.permit_after as string, 'utf8'));
    assert.equal(components.complete, false);
    assert.ok(components.blocked.some(x => x.includes('Permit')));
    assert.equal(components.allocations.length, 2, 'Projection TEXT is not charged as a third allocation');
    assert.ok(Object.isFrozen(components.allocations) && components.allocations.every(Object.isFrozen));
  }
  const image = JSON.parse(bound.event.permit_after as string);
  for (const bad of [JSON.stringify({ ...image, generated: 0 }),
    JSON.stringify(Object.fromEntries(Object.entries(image).reverse())), JSON.stringify({ ...image, record_id: null })]) {
    assert.throws(() => journalChargeImage({ ...bound.event, permit_after: bad }, bound.expected));
  }
  assert.equal(logicalImageComponents(a.event, a.expected).permitImageBytes, null, 'unknown is not zero');
  const foreign = { ...bound.event, invocation_id: 'foreign', event_id: invocationEventId('foreign', 2) };
  assert.throws(() => journalChargeImage(foreign, bound.expected), /IDENTITY_MISMATCH/);
});

/** Fixed selected-row responses only: not SQL execution, snapshot authority or native qualification. */
function loaderFixture(ordinal = 1) {
  const key = scopeKey(scope);
  let permitEvent = a.event.event_id, remainingBytes = 0;
  const journal = [...published.prefix, { event: published.event, facts: published.facts }].map(({ event }) => {
    const row = { ...event, scope_key: key };
    if (row.permit_after !== null) {
      row.permit_before = permitFactsImage({ ...JSON.parse(row.permit_before as string), last_event_id: permitEvent });
      row.permit_after = permitFactsImage({ ...JSON.parse(row.permit_after as string), last_event_id: row.event_id });
      permitEvent = row.event_id;
    }
    const projection = { ...JSON.parse(event.result_projection as string), scope_key: key };
    if (row.observed_receipt_ordinal !== null) row.observed_receipt_ordinal = ordinal;
    if (projection.receipt_ordinal !== null) projection.receipt_ordinal = ordinal;
    row.result_projection = invocationProjectionImage(projection);
    remainingBytes = evidenceBalance(remainingBytes, row.granted_evidence_bytes as number, journalChargeBytes(row, projection));
    projection.reserved_evidence_bytes = remainingBytes;
    row.result_projection = invocationProjectionImage(projection);
    return row;
  });
  const p = JSON.parse(journal[journal.length - 1].result_projection as string);
  const tables: Record<string, Row[]> = {
    invocation: [p], permit: [{ ...permitRow('PUBLISHED'), last_event_id: published.event.event_id }], journal,
    scope: [{ key, ride_key: rideKey(scope) }],
    session: [{ id: 'session', scope_key: key, ride_key: rideKey(scope) }],
    stream: [{ id: 'stream', session_id: 'session' }], ride: [{ key: rideKey(scope), next_ordinal: ordinal + 1 }],
    record: [{ id: tuple.candidate_record_id, session_id: 'session', stream_id: 'stream', ride_key: rideKey(scope),
      sequence: 1, kind: 'CAPTURE_EVENT', transport: TRANSPORT, digest: originalDigest, length: originalBytes.length,
      preparing_epoch: 1, published: 1, commit_id: recordRow(true).commit_id, ordinal, recovered: 0,
      purged: 0, stored_length: originalBytes.length }],
    payload: [{ bytes: originalBytes }],
    extra: [{ id: tuple.candidate_record_id, owner_permit_id: 'owner', lifecycle_state: 'PUBLISHED',
      confirmed_phase: 'PUBLISHED', preparing_invocation_id: originalId, preparation_event_id: prepared.event.event_id,
      publication_invocation_id: originalId, publication_event_id: published.event.event_id, publication_counter: 1 }],
  };
  const tx: Tx = {
    get() { throw new Error('unexpected get'); }, run() { throw new Error('read-only fixture'); },
    all(sql, ...values) {
      if (sql.includes('FROM invocation_evidence WHERE event_id=?')) {
        return tables.journal.filter(e => e.event_id === values[0]).map(e => ({ ...e }));
      }
      const table = sql.includes(' FROM invocations ') ? 'invocation'
        : sql.includes(' FROM permits ') ? 'permit' : sql.includes(' FROM invocation_evidence') ? 'journal'
          : sql.includes(' FROM scopes ') ? 'scope' : sql.includes(' FROM sessions ') ? 'session'
            : sql.includes(' FROM streams ') ? 'stream' : sql.includes(' FROM rides ') ? 'ride'
              : sql.startsWith('SELECT bytes ') ? 'payload'
                : sql.startsWith('SELECT id,owner_permit_id,') ? 'extra' : sql.includes('FROM records ') ? 'record' : '';
      assert.ok(table, `unexpected selected-row request: ${sql}`);
      // A Journal SELECT returns a row image, not the stored row that a test can corrupt.
      if (table === 'journal') return tables.journal.map(e => ({ ...e }));
      return tables[table];
    },
  };
  const repo = Object.create(Repository.prototype) as Repository;
  Object.assign(repo, { namespaces: { store: { policy: proposedPolicy, incarnation: 'pure',
    digest(bytes: Uint8Array) { return createHash('sha256').update(bytes).digest('hex'); } },
  authority: { check() { return key; } } } });
  return { repo, tx, tables };
}
test('pure: duplicate Publish and recovery require consistent retained Journal identity and Ride ordinal', () => {
  const writer = { lease: { scope, acquisitionSessionId: 'session', streamId: 'stream' },
    epoch: 1, secret: 'selected-row-fixture' };
  const access = { scope }, id = tuple.candidate_record_id;
  for (const mode of ['exact', 'older-publication', 'counter-equal', 'ordinal-ahead',
    'missing-parent', 'stale-writer', 'origin', 'invocation_no', 'creation_counter', 'related_invocation_id'] as const) {
    const ordinal = mode === 'ordinal-ahead' ? 3 : 1;
    const f = loaderFixture(ordinal), trace: string[] = [];
    if (mode === 'missing-parent') f.tables.ride = [];
    if (mode === 'older-publication') f.tables.ride[0].next_ordinal = 8;
    if (mode === 'counter-equal') f.tables.ride[0].next_ordinal = 1;
    if (mode === 'ordinal-ahead') {
      // The same Record, receipt, Permit and Journal pass with a consistent Ride counter.
      assert.equal(f.repo.loadRecordFacts(f.tx, access, id)?.ordinal, ordinal);
      f.tables.ride[0].next_ordinal = 2;
    }
    const corruptIdentity = mode === 'origin' || mode === 'invocation_no' || mode === 'creation_counter'
      || mode === 'related_invocation_id';
    if (corruptIdentity) {
      const journal = f.tables.journal;
      assert.ok(journal.length >= 2);
      const first = journal[0], head = journal[journal.length - 1];
      assert.notEqual(first.event_id, head.event_id);
      const unchangedHead = head.result_projection;
      const projected = JSON.parse(first.result_projection);
      projected[mode] = mode === 'origin' ? 'DIRECT_APPEND'
        : mode === 'related_invocation_id' ? 'raw-invocation:v1:["pure",2]' : 2;
      first.result_projection = invocationProjectionImage(projected);
      assert.equal(head.result_projection, unchangedHead);
      assert.equal(unchangedHead, invocationProjectionImage(f.tables.invocation[0] as InvocationProjection));
    }
    const retained = JSON.stringify(f.tables);
    if (corruptIdentity) {
      assert.throws(() => f.repo.loadJournal(f.tx, originalId), /CORRUPT_JOURNAL_PROJECTION/);
      assert.equal(JSON.stringify(f.tables), retained, 'loadJournal must not repair historical evidence');
    } else if (mode === 'exact') {
      const history = f.repo.loadJournal(f.tx, originalId);
      assert.ok(Object.isFrozen(history) && history.every(Object.isFrozen));
      assert.notEqual(history[0], f.tables.journal[0]);
    }
    f.tx.get = (sql) => {
      if (sql.includes('FROM sessions')) return { ...f.tables.session[0], state: 'OPEN' };
      assert.ok(sql.includes('FROM streams'));
      return { ...f.tables.stream[0], epoch: mode === 'stale-writer' ? 2 : 1,
        verifier: f.repo.store.digest(new TextEncoder().encode(writer.secret)) };
    };
    Object.assign(f.repo.namespaces, { checkWriter: Namespaces.prototype.checkWriter });
    // Transport is outside this structural fixture; custody and Journal loaders are real.
    Object.assign(f.repo, { verify() { return { scope }; } });
    Object.assign(f.repo.store, {
      read<T>(body: (tx: Tx) => T) { return body(f.tx); },
      transaction<T>(body: (tx: Tx) => T) {
        return synchronousTransaction({
          begin() { trace.push('begin'); }, commit() { trace.push('commit'); },
          rollback() { trace.push('rollback'); },
          quarantine() { assert.fail('unexpected quarantine'); },
          dispose() { assert.fail('unexpected disposal'); },
        }, () => body(f.tx));
      },
    });
    if (mode === 'exact' || mode === 'older-publication') {
      const receipt = { recordId: id, repositoryCommitId: recordRow(true).commit_id,
        rideAppendOrdinal: 1, encodedByteLength: originalBytes.length };
      assert.deepEqual(f.repo.publish(access, writer, id), { status: 'ALREADY_DURABLY_COMMITTED', receipt });
      assert.deepEqual(trace, ['begin', 'commit']);
      const recovery = new Recovery(f.repo);
      assert.deepEqual(recovery.reconcile(access, 'session', id, originalBytes), { status: 'COMMITTED', receipt });
      assert.deepEqual(recovery.reconcile(access, 'session', id, new Uint8Array(originalBytes.length)), { status: 'CONFLICT' });
    } else {
      const reason = mode === 'missing-parent' ? /MISSING_RIDE_COUNTER/
        : mode === 'stale-writer' ? /STALE_SCOPE/
          : mode === 'counter-equal' || mode === 'ordinal-ahead' ? /CORRUPT_PUBLICATION_ORDINAL/
            : /CORRUPT_JOURNAL_PROJECTION/;
      assert.throws(() => f.repo.publish(access, writer, id), reason);
      assert.deepEqual(trace, ['begin', 'rollback']);
      if (mode !== 'stale-writer') {
        assert.deepEqual(new Recovery(f.repo).reconcile(access, 'session', id), { status: 'UNKNOWN' });
      }
    }
    assert.equal(JSON.stringify(f.tables), retained, 'never repair or reconstruct retained evidence');
  }
});
test('pure: malformed persisted Ride counters and publication ordinals fail their authoritative validators', () => {
  const malformed = [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, null, '2', true];
  for (const value of malformed) {
    const counter = loaderFixture();
    counter.tables.ride[0].next_ordinal = value;
    assert.throws(() => counter.repo.loadRecordFacts(counter.tx, { scope }, tuple.candidate_record_id),
      /CORRUPT_RIDE_COUNTER/);

    const publication = loaderFixture();
    publication.tables.record[0].ordinal = value;
    assert.throws(() => publication.repo.loadRecordFacts(publication.tx, { scope }, tuple.candidate_record_id),
      /CORRUPT_RECEIPT/);
  }
});
test('pure: persistent Permit CHECK subset rejects D9A and missing terminal absence epoch without changing semantic D9A', () => {
  const d9a = permitRow('KNOWN_FAILURE', originalId, 'owner', 'RESERVED');
  assert.doesNotThrow(() => validatePermitFacts(d9a));
  assert.throws(() => validatePersistentPermitFacts(d9a), /BLOCKED_PERSISTENT_D9A/);
  const absent = { ...permitRow('BOUND'), state: 'KNOWN_FAILURE', failure_kind: 'CANDIDATE_NOT_RETAINED',
    reserve_record: 0, reserve_ride: 0, reserved_payload_bytes: 0, absence_event_id: 'absence' };
  assert.doesNotThrow(() => validatePermitFacts(absent));
  assert.throws(() => validatePersistentPermitFacts(absent), /PERSISTENT_PERMIT_EPOCH/);
  assert.doesNotThrow(() => validatePersistentPermitFacts({ ...absent, resolution_epoch: 2 }));
  for (const patch of [{ reserve_record: 1, reserve_ride: 1, reserved_payload_bytes: originalBytes.length },
    { reserve_ride: 1 }, { reserved_payload_bytes: 1 }]) {
    assert.throws(() => validatePersistentPermitFacts({ ...absent, resolution_epoch: 2, ...patch }));
  }
});
test('pure: actual Record loader rejects semantically wrong history links even when event IDs exist', () => {
  for (const patch of [
    { preparation_event_id: a.event.event_id }, { preparation_event_id: published.event.event_id },
    { publication_event_id: prepared.event.event_id }, { publication_event_id: bound.event.event_id },
  ]) {
    const f = loaderFixture(); Object.assign(f.tables.extra[0], patch);
    assert.throws(() => f.repo.loadRecordFacts(f.tx, { scope }, tuple.candidate_record_id), /RECORD_EVENT_TYPE/);
  }
  for (const patch of [{ last_event_id: a.event.event_id }, { last_event_id: prepared.event.event_id },
    { last_event_id: 'missing' }, { absence_event_id: published.event.event_id },
    { creating_invocation_id: 'other-creator' }]) {
    const f = loaderFixture(); Object.assign(f.tables.permit[0], patch);
    assert.throws(() => f.repo.loadPermit(f.tx, 'owner'));
  }
  for (const duplicate of [false, true]) {
    const f = loaderFixture();
    if (duplicate) f.tables.journal.push(f.tables.journal[2]);
    else f.tables.journal.splice(2, 1);
    assert.throws(() => f.repo.loadRecordFacts(f.tx, { scope }, tuple.candidate_record_id));
  }
  const broken = loaderFixture(), row = broken.tables.journal[2];
  row.permit_before = permitFactsImage({ ...JSON.parse(row.permit_before), last_event_id: published.event.event_id });
  assert.throws(() => broken.repo.loadJournal(broken.tx, originalId), /CORRUPT_PERMIT_PREDECESSOR/);
});
test('pure: actual event binding checks owner, tuple, creator, counter and receipt; recovery observation is not creation', () => {
  const f = loaderFixture(), p = f.tables.permit[0] as PermitFacts;
  const r = f.repo.loadRecordFacts(f.tx, { scope }, tuple.candidate_record_id)!;
  const preparation = f.tables.journal[2] as InvocationEvent, publication = f.tables.journal[3] as InvocationEvent;
  assert.doesNotThrow(() => validateRecordEventBinding(preparation, p, r, 'PREPARE', 'pure'));
  assert.doesNotThrow(() => validateRecordEventBinding(publication, p, r, 'PUBLISH', 'pure'));
  for (const patch of [{ canonical_record_id: 'different-record' }, { canonical_permit_id: 'different-owner' },
    { candidate_sequence: 2 }, { candidate_digest: '0'.repeat(64) }, { affected_permit_id: 'nonowner' },
    { observed_receipt_commit_id: 'raw-publication:v1:["pure",2]' }, { observed_receipt_ordinal: 2 }]) {
    assert.throws(() => validateRecordEventBinding({ ...publication, ...patch }, p, r, 'PUBLISH', 'pure'));
  }
  for (const patch of [{ owner_permit_id: 'nonowner' }, { publication_counter: 2 },
    { commit_id: 'raw-publication:v1:["pure",2]', publication_counter: 2 }]) {
    assert.throws(() => validateRecordEventBinding(publication, p, { ...r, ...patch }, 'PUBLISH', 'pure'));
  }
  assert.throws(() => validatePermitEventBinding(publication, { ...p, creating_invocation_id: 'foreign' }, 'LAST'));
  assert.throws(() => validateRecordEventBinding(publication, { ...p, creating_invocation_id: 'foreign' }, r, 'PUBLISH', 'pure'));
  const observation = { ...publication, event_type: 'RECOVERY_RESOLUTION_RECORDED',
    actor_category: 'CORE_RECOVERY', resolution_epoch: 2 };
  assert.throws(() => validateRecordEventBinding(observation, p, r, 'PUBLISH', 'pure'), /UNRESOLVED_RECORD_EVENT_ROLE/);
});
test('pure: D8 retained event binds P1 without images or ownership; absence metadata cannot substitute for exclusion', () => {
  const attempt = { ...directAttempt, last_event_id: existingPublished.event.event_id };
  assert.doesNotThrow(() => validatePermitEventBinding(existingPublished.event, attempt, 'LAST'));
  assert.equal(attempt.record_id, null); assert.equal(attempt.retained_record_id, null);
  for (const patch of [{ last_event_id: published.event.event_id }, { id: 'owner' },
    { reserve_record: 0, reserve_ride: 0, reserved_payload_bytes: 0 }]) {
    assert.throws(() => validatePermitEventBinding(existingPublished.event, { ...attempt, ...patch }, 'LAST'));
  }
  assert.throws(() => validatePermitEventBinding({ ...existingPublished.event, affected_permit_id: 'owner' }, attempt, 'LAST'));
  assert.throws(() => validatePermitEventBinding({ ...existingPublished.event, candidate_sequence: 2 }, attempt, 'LAST'));
  const absence = vector('absence relationship only', bound, 'RECOVERY_RESOLUTION_RECORDED',
    { disposition: 'UNKNOWN_INVOCATION_OUTCOME', storage_status: 'ABSENT', resolution_epoch: 2 },
    { actor_category: 'CORE_RECOVERY', resolution_epoch: 2, evidence_kind: 'AUTHORITATIVE_ABSENCE' });
  const p = { ...permitRow('BOUND'), state: 'KNOWN_FAILURE', failure_kind: 'CANDIDATE_NOT_RETAINED',
    reserve_record: 0, reserve_ride: 0, reserved_payload_bytes: 0, resolution_epoch: 2,
    absence_event_id: absence.event.event_id };
  assert.throws(() => validatePermitEventBinding(absence.event, p, 'ABSENCE'), /UNRESOLVED_ABSENCE_EXCLUSION_PROOF/);
  assert.throws(() => validatePermitEventBinding(published.event, { ...p, absence_event_id: published.event.event_id },
    'ABSENCE'), /CORRUPT_PERMIT_ABSENCE_EVENT/);
});
test('pure: D8 binding aligns origin without introducing a Coordinator exclusion or choosing Sequence policy', () => {
  for (const match of [existing, existingPublished]) {
    const projection = { ...match.expected, origin: 'COORDINATOR', adapter_capture_admitted: 1 };
    const event = { ...match.event, result_projection: invocationProjectionImage(projection) };
    const attempt = { ...directAttempt, origin: 'COORDINATOR', last_event_id: event.event_id };
    const ownerBefore = JSON.stringify(match.facts.permit), recordBefore = JSON.stringify(match.facts.record);
    assert.doesNotThrow(() => validatePermitEventBinding(event, attempt, 'LAST'));
    assert.throws(() => validatePermitEventBinding(event, { ...attempt, origin: 'DIRECT_APPEND' }, 'LAST'),
      /CORRUPT_PERMIT_EVENT_OWNER/);
    assert.equal(event.affected_permit_id, null);
    assert.equal(event.permit_before, null); assert.equal(event.permit_after, null);
    assert.equal(JSON.stringify(match.facts.permit), ownerBefore);
    assert.equal(JSON.stringify(match.facts.record), recordBefore);
    assert.equal(projection.ack_observed, null);
  }
  // The Core's separate Coordinator sequence-policy gate is not changed by
  // validating a retained D8 relationship. No new ReductionFacts are constructed.
});
test('pure: Recovery absence event identity is independent of Permit creator and cannot supply exclusion authority', () => {
  const recoveryId = direct.expected.id as string;
  const eventId = invocationEventId(recoveryId, 3);
  const projection = { ...bound.expected, id: recoveryId, origin: 'RECOVERY_SURVIVOR',
    original_writer_epoch: 7, adapter_capture_admitted: null, creation_counter: 2, invocation_no: 2, resolution_epoch: 2,
    head_event_id: eventId, head_event_no: 3,
    disposition: 'UNKNOWN_INVOCATION_OUTCOME', storage_status: 'ABSENT' };
  const event = { ...bound.event, invocation_id: recoveryId, event_id: eventId, event_no: 3,
    original_writer_epoch: 7, event_type: 'RECOVERY_RESOLUTION_RECORDED', actor_category: 'CORE_RECOVERY',
    resolution_epoch: 2, evidence_kind: 'AUTHORITATIVE_ABSENCE', affected_permit_id: null,
    permit_before: null, permit_after: null, result_projection: invocationProjectionImage(projection) };
  const permit = { ...permitRow('BOUND'), state: 'KNOWN_FAILURE', failure_kind: 'CANDIDATE_NOT_RETAINED',
    reserve_record: 0, reserve_ride: 0, reserved_payload_bytes: 0, resolution_epoch: 2, absence_event_id: eventId };
  assert.notEqual(event.invocation_id, permit.creating_invocation_id);
  assert.notEqual(event.original_writer_epoch, permit.writer_epoch);
  assert.throws(() => validatePermitEventBinding(event, permit, 'ABSENCE'), /UNRESOLVED_ABSENCE_EXCLUSION_PROOF/);
  assert.throws(() => validatePermitEventBinding({ ...event, stream_id: 'foreign' }, permit, 'ABSENCE'),
    /CORRUPT_PERMIT_EVENT_OWNER/);
  assert.throws(() => validatePermitEventBinding({ ...event, resolution_epoch: 3 }, permit, 'ABSENCE'),
    /CORRUPT_PERMIT_ABSENCE_EVENT/);
});
test('pure: retained Record metadata binds each original storage reference independently', () => {
  for (const [table, patch] of [
    ['extra', { preparing_invocation_id: direct.expected.id }],
    ['extra', { publication_invocation_id: direct.expected.id }],
    ['extra', { preparation_event_id: published.event.event_id }],
    ['extra', { publication_event_id: prepared.event.event_id }],
    ['record', { preparing_epoch: 2 }],
    ['extra', { publication_counter: 2 }],
    ['record', { commit_id: 'raw-publication:v1:["pure",2]' }],
  ] as const) {
    const f = loaderFixture(); Object.assign(f.tables[table][0], patch);
    assert.throws(() => f.repo.loadRecordFacts(f.tx, { scope }, tuple.candidate_record_id));
  }
});
test('pure: valid persistent BOUND package is measured but cannot authorize legacy Prepare allocation', () => {
  const f = loaderFixture(); f.tables.record = []; f.tables.payload = []; f.tables.extra = [];
  f.tables.journal = f.tables.journal.slice(0, 2);
  f.tables.invocation = [JSON.parse(f.tables.journal[1].result_projection)];
  f.tables.permit = [JSON.parse(f.tables.journal[1].permit_after)];
  const all = f.tx.all;
  f.tx.all = (sql, ...values) => sql === 'SELECT id FROM permits WHERE record_id=?'
    ? [{ id: 'owner' }] : all(sql, ...values);
  const candidate = { ...event({ lease: { scope, acquisitionSessionId: 'session', streamId: 'stream' } } as any),
    eventId: tuple.candidate_record_id };
  assert.throws(() => Reflect.get(f.repo, 'requirePrepareEvidence').call(f.repo, f.tx, candidate, originalBytes),
    /INCOMPLETE_PERSISTENT_ACCOUNTING/);
  const images = logicalImageComponents(f.tables.journal[1] as InvocationEvent, f.tables.invocation[0] as InvocationProjection);
  assert.equal(images.complete, false);
  assert.equal(images.allocations.length, 2);
});
test('pure: Recovery rejects legacy/incomplete and corrupt parent evidence before classifying custody', () => {
  for (const mutate of [
    (f: ReturnType<typeof loaderFixture>) => { f.tables.extra = []; },
    (f: ReturnType<typeof loaderFixture>) => { f.tables.session[0].scope_key = 'foreign'; },
    (f: ReturnType<typeof loaderFixture>) => { f.tables.permit[0].last_event_id = a.event.event_id; },
  ]) {
    const f = loaderFixture(); mutate(f);
    f.tx.get = () => ({ id: 'session', scope_key: scopeKey(scope) });
    Object.assign(f.repo.store, { read<T>(body: (tx: Tx) => T) { return body(f.tx); } });
    assert.deepEqual(new Recovery(f.repo).reconcile({ scope }, 'session', tuple.candidate_record_id), { status: 'UNKNOWN' });
  }
  const f = loaderFixture();
  f.tx.get = () => ({ id: 'session', scope_key: scopeKey(scope) });
  Object.assign(f.repo.store, { read<T>(body: (tx: Tx) => T) { return body(f.tx); } });
  // Structural selected-row custody fixture, not transport or native qualification.
  Object.assign(f.repo, { verify() { return { scope }; } });
  assert.equal(new Recovery(f.repo).reconcile({ scope }, 'session', tuple.candidate_record_id).status, 'COMMITTED');
});
test('pure: Recovery pages revalidate facts; published/purged rows never enter pending publication', () => {
  for (const mode of ['published', 'purged', 'prepared', 'corrupt-parent'] as const) {
    const f = loaderFixture(), writes: string[] = [];
    const barrier = { sessionId: 'session', scopeKey: scopeKey(scope), epoch: 2 };
    if (mode === 'purged') Object.assign(f.tables.record[0], { purged: 1, stored_length: null });
    if (mode === 'prepared') {
      f.tables.journal = f.tables.journal.slice(0, 3);
      f.tables.invocation = [JSON.parse(f.tables.journal[2].result_projection)];
      f.tables.permit = [JSON.parse(f.tables.journal[2].permit_after)];
      Object.assign(f.tables.record[0], { published: 0, commit_id: null, ordinal: null });
      f.tables.ride[0].next_ordinal = 1;
      Object.assign(f.tables.extra[0], { lifecycle_state: 'PREPARED', confirmed_phase: 'PREPARED',
        publication_invocation_id: null, publication_event_id: null, publication_counter: null });
      const preparedFacts = f.repo.loadRecordFacts(f.tx, { scope }, tuple.candidate_record_id);
      assert.equal(preparedFacts?.ordinal, null);
    }
    if (mode === 'corrupt-parent') f.tables.session[0].scope_key = 'foreign';
    const pages: Row[][] = [[{ id: tuple.candidate_record_id }], [], [{ id: tuple.candidate_record_id }], []];
    const all = f.tx.all;
    f.tx.all = (sql, ...values) => sql.startsWith('SELECT id FROM records WHERE session_id=?')
      ? pages.shift() ?? [] : all(sql, ...values);
    f.tx.run = sql => { writes.push(sql); return { changes: 1 }; };
    // Control-flow doubles only: they do not establish a physical Barrier or SQL isolation.
    Object.assign(f.repo.store, { healthy: true, transaction<T>(body: (tx: Tx) => T) { return body(f.tx); } });
    Object.assign(f.repo.namespaces, { fence() { return barrier; }, checkBarrier() {} });
    Object.assign(f.repo, { verify() { return { scope }; } });
    const result = new Recovery(f.repo).recoverSession({ scope }, 'session');
    assert.equal(result.status, mode === 'prepared' ? 'UNKNOWN' : mode === 'corrupt-parent' ? 'QUARANTINED' : 'RESOLVED');
    assert.equal(result.recovered, 0);
    assert.equal(writes.some(sql => /records|rides|meta/.test(sql)), false);
    assert.equal(writes.length, mode === 'corrupt-parent' ? 1 : 0);
  }
});
test('pure: selected-row loaders validate complete images, parents, receipts and Journal heads', () => {
  const f = loaderFixture();
  assert.equal(f.repo.loadInvocation(f.tx, originalId)?.id, originalId);
  assert.equal(f.repo.loadPermit(f.tx, 'owner')?.record_id, tuple.candidate_record_id);
  assert.equal(f.repo.loadJournal(f.tx, originalId).length, published.expected.head_event_no);
  assert.equal(f.repo.loadRecordFacts(f.tx, { scope }, tuple.candidate_record_id)?.digest, originalDigest);
  const purged = loaderFixture();
  purged.tables.record[0] = { ...purged.tables.record[0], purged: 1, stored_length: null };
  purged.tables.payload = [];
  assert.equal(purged.repo.loadRecordFacts(purged.tx, { scope }, tuple.candidate_record_id)?.bytes, null);
  purged.tables.ride[0].next_ordinal = 1;
  assert.throws(() => purged.repo.loadRecordFacts(purged.tx, { scope }, tuple.candidate_record_id),
    /CORRUPT_PUBLICATION_ORDINAL/);
  for (const [table, patch] of [
    ['invocation', { stream_id: 'foreign' }], ['session', { scope_key: 'foreign' }],
    ['invocation', { creation_counter: 2 }],
    ['session', { ride_key: 'foreign' }], ['stream', { session_id: 'foreign' }],
    ['permit', { writer_epoch: 2 }], ['extra', { owner_permit_id: 'foreign' }],
    ['extra', { publication_counter: 2 }], ['extra', { preparation_event_id: 'missing' }],
    ['record', { preparing_epoch: 2 }],
    ['extra', { preparing_invocation_id: null, preparation_event_id: null }],
    ['extra', { publication_invocation_id: null, publication_event_id: null }],
    ['record', { digest: '0'.repeat(64) }], ['payload', { bytes: null }],
    ['record', { commit_id: 'raw-publication:v1:["foreign",1]' }],
    ['ride', { key: 'foreign' }], ['ride', { next_ordinal: 0 }],
  ] as const) {
    const bad = loaderFixture();
    bad.tables[table] = [{ ...bad.tables[table][0], ...patch }];
    assert.throws(() => bad.repo.loadRecordFacts(bad.tx, { scope }, tuple.candidate_record_id));
  }
});
test('pure: loader absence is not NULL, malformed fields, duplicate identity or corrupt history', () => {
  const f = loaderFixture(); f.tables.invocation = [];
  assert.equal(f.repo.loadInvocation(f.tx, originalId), undefined);
  const nullField: Tx = { ...f.tx, all() { return [{ id: null }]; } };
  assert.deepEqual(persistentRow(nullField, 'fixed nullable selection', ['id']), { id: null });
  for (const rows of [[null], [undefined], [{}], [{ id: 'x', extra: null }],
    [{ id: 'x' }, { id: 'x' }]]) {
    const tx: Tx = { ...f.tx, all() { return rows as Row[]; } };
    assert.throws(() => persistentRow(tx, 'fixed fixture request', ['id'], 'x'));
  }
  for (const mutate of [
    (f: ReturnType<typeof loaderFixture>) => { f.tables.invocation.push(f.tables.invocation[0]); },
    (f: ReturnType<typeof loaderFixture>) => { f.tables.permit[0] =
      Object.fromEntries(Object.entries(f.tables.permit[0]).reverse()); },
    (f: ReturnType<typeof loaderFixture>) => { delete f.tables.permit[0].retained_record_id; },
    (f: ReturnType<typeof loaderFixture>) => { f.tables.journal.pop(); },
    (f: ReturnType<typeof loaderFixture>) => { f.tables.journal[1] = f.tables.journal[0]; },
    (f: ReturnType<typeof loaderFixture>) => { f.tables.journal[1] = { ...f.tables.journal[1], scope_key: 'foreign' }; },
    (f: ReturnType<typeof loaderFixture>) => { f.tables.journal[1] = { ...f.tables.journal[1], event_type: 'ACK_OBSERVED' }; },
  ]) {
    const bad = loaderFixture(); mutate(bad);
    assert.throws(() => {
      bad.repo.loadPermit(bad.tx, 'owner');
      bad.repo.loadJournal(bad.tx, originalId);
    });
  }
});
test('pure: Recovery page reader rejects duplicate, malformed and regressing identities before dispatch', () => {
  const f = loaderFixture(), recovery = new Recovery(f.repo);
  // Actual internal reader, with fixed rows rather than a SQL or recovery authority emulator.
  const page = Reflect.get(recovery, 'recordPage').bind(recovery);
  for (const rows of [
    [{ id: 'b' }, { id: 'b' }], [{ id: 'c' }, { id: 'b' }], [{ id: '' }], [{ id: '\ud800' }],
    [{ id: 'a' }], [{ id: null }], [{ id: 'b', extra: null }], [{ id: 'b' }, { id: 'c' }, { id: 'd' }],
  ]) assert.throws(() => page({ ...f.tx, all() { return rows; } }, 'session', 2, 'a'));
  assert.deepEqual(page({ ...f.tx, all() { return [{ id: 'b' }]; } }, 'session', 2, 'a'), [{ id: 'b' }]);
});
test('pure: replay separately checks nonowner creator, final byte custody and repository incarnation', () => {
  const entries = [...existingPublished.prefix, { event: existingPublished.event, facts: existingPublished.facts }];
  const snapshot = finalBindings(existingPublished);
  assert.equal(verifyInvocationReplay(entries, existingPublished.expected, { ...snapshot,
    permits: snapshot.permits.map(p => p.id === 'owner' ? { ...p, creating_invocation_id: 'different-owner' } : p) }).ok, false);
  assert.equal(verifyInvocationReplay(entries, existingPublished.expected, { ...snapshot,
    records: snapshot.records.map(r => ({ ...r, bytes: new Uint8Array(r.length) })) }).ok, false);
  assert.equal(verifyInvocationReplay(entries, existingPublished.expected, { ...snapshot,
    records: snapshot.records.map(r => ({ ...r, publication_counter: 2 })) }).ok, false);
  rejectedBoth(bound, bound.event, { ...bound.facts, incarnation: 'different-repository' }, /INCARNATION_MISMATCH/);
});
test('pure: unavailable comparison stays unknown; purged discovery creates no owner, receipt or ACK', () => {
  const unavailable = vector('unavailable', a, 'OUTCOME_UNKNOWN_RECORDED',
    { disposition: 'UNKNOWN_INVOCATION_OUTCOME' }, { comparison_result: 'UNAVAILABLE' });
  assert.deepEqual(reduceInvocation(unavailable.prior, unavailable.event, unavailable.facts), unavailable.expected);
  assert.equal(replay(unavailable).ok, true);
  const purgedRecord: RecordFacts = { ...recordRow(true), bytes: null, purged: 1 };
  const discovery = vector('purged discovery', direct, 'OUTCOME_UNKNOWN_RECORDED', {
    ...tuple, capture_fact: 'CANDIDATE_KNOWN', disposition: 'UNKNOWN_INVOCATION_OUTCOME',
    storage_status: 'PURGED', purged_discovery_event_id: invocationEventId(direct.expected.id as string, 2),
  }, { ...tuple, comparison_result: 'PURGED', evidence_kind: 'EXISTING_PUBLICATION',
    secondary_evidence_kind: 'ORIGINAL_CANONICAL_INPUT', comparison_record_id: tuple.candidate_record_id,
    comparison_permit_id: 'owner', discovered_record_id: tuple.candidate_record_id,
    discovered_owner_permit_id: 'owner', discovered_commit_id: purgedRecord.commit_id,
    discovered_ordinal: 1, discovered_length: originalBytes.length, discovered_publication_counter: 1, discovered_purged: 1 },
  { input: originalBytes, permit: permitRow('PUBLISHED'), record: purgedRecord });
  assert.deepEqual(reduceInvocation(discovery.prior, discovery.event, discovery.facts), discovery.expected);
  assert.equal(replay(discovery).ok, true);
  const entries = [...discovery.prefix, { event: discovery.event, facts: discovery.facts }];
  const snapshot = finalBindings(discovery), before = JSON.stringify({ entries, snapshot });
  assert.equal(verifyInvocationReplay(entries, discovery.expected,
    { ...snapshot, records: [...snapshot.records, snapshot.records[0]] }).ok, false);
  assert.equal(verifyInvocationReplay(entries, discovery.expected, { permits: [], records: [] }).ok, false);
  for (const patch of [
    { purged: 0 as const, bytes: originalBytes }, { bytes: originalBytes }, { published: 0 as const },
    { commit_id: 'other-publication' }, { ordinal: 2 }, { publication_counter: 2 },
    { owner_permit_id: 'different-owner' }, { scope_key: 'different-scope' }, { digest: 'different-digest' },
    { lifecycle_state: 'changed-after-purge' },
  ]) {
    assert.equal(verifyInvocationReplay(entries, discovery.expected,
      { ...snapshot, records: snapshot.records.map(r => ({ ...r, ...patch })) }).ok, false);
  }
  assert.equal(verifyInvocationReplay(entries, discovery.expected, { ...snapshot, permits: [] }).ok, false);
  assert.equal(verifyInvocationReplay(entries, discovery.expected, { ...snapshot,
    permits: snapshot.permits.map(p => ({ ...p, creating_invocation_id: 'different-creator' })) }).ok, false);
  assert.equal(JSON.stringify({ entries, snapshot }), before);
  for (const key of ['canonical_permit_id', 'canonical_record_id', 'receipt_record_id', 'ack_observed'] as const) {
    assert.equal(discovery.expected[key], null);
  }
  rejectedBoth(discovery, { ...discovery.event, comparison_result: 'EXACT' });
  rejectedBoth(discovery, discovery.event, { ...discovery.facts, input: undefined });
});
test('absence is UNKNOWN until authoritative fencing and never reconstructs a missing callback', () => {
  const f = fixture();
  try {
    const e = event(f.writer);
    assert.deepEqual(f.recovery.reconcile(f.access, f.session, e.eventId), { status: 'UNKNOWN' });
    const b = f.namespaces.fence(f.access, f.session);
    assert.deepEqual(f.recovery.reconcile(f.access, f.session, e.eventId, undefined, b), { status: 'NOT_COMMITTED_AS_OF_BARRIER' });
    assert.equal(f.store.read(tx => tx.get('SELECT COUNT(*) AS n FROM records')!.n), 0);
  } finally { f.cleanup(); }
});
test('prepared bytes recover in bounded pages, repeated recovery preserves receipts', () => {
  const f = fixture();
  try {
    for (let i = 1; i <= 5; i++) f.repo.prepare(f.access, f.writer, event(f.writer, i));
    const result = f.recovery.recoverSession(f.access, f.session);
    assert.equal(result.status, 'RESOLVED'); assert.equal(result.recovered, 5);
    const before = f.store.read(tx => tx.all('SELECT id,bytes,commit_id,ordinal FROM records ORDER BY id'));
    const again = f.recovery.recoverSession(f.access, f.session);
    assert.equal(again.recovered, 0);
    assert.deepEqual(f.store.read(tx => tx.all('SELECT id,bytes,commit_id,ordinal FROM records ORDER BY id')), before);
    assert.throws(() => f.recovery.reconcile(f.access, f.session, event(f.writer).eventId, undefined, result.barrier), /STALE_BARRIER/);
  } finally { f.cleanup(); }
});
test('post-commit acknowledgement loss quarantines connection and reopens to original durable result', () => {
  let armed = false;
  const f = fixture({}, boundary => { if (armed && boundary === 'AFTER_COMMIT') { armed = false; throw new Error('synthetic lost acknowledgement'); } });
  let reopened: SqliteStore | undefined;
  try {
    const e = event(f.writer); f.repo.prepare(f.access, f.writer, e); armed = true;
    assert.throws(() => f.repo.publish(f.access, f.writer, e.eventId), /STORAGE_DISPOSITION_UNKNOWN/);
    assert.equal(f.store.healthy, false);
    assert.equal(f.recovery.reconcile(f.access, f.session, e.eventId).status, 'UNKNOWN');
    reopened = new SqliteStore(f.path, f.policy);
    const a = new Authority(reopened), access = a.grant(scope, ['READ', 'RECOVER']), repo = new Repository(new Namespaces(a));
    const recovery = new Recovery(repo);
    assert.equal(recovery.reconcile(access, f.session, e.eventId, repo.encode(e)).status, 'COMMITTED');
    assert.equal(recovery.recoverSession(access, f.session).recovered, 0);
  } finally { reopened?.close(); f.cleanup(); }
});
test('corrupt prepared or published bytes quarantine recovery instead of repair or sealing', () => {
  for (const published of [false, true]) {
    const f = fixture();
    try {
      const e = event(f.writer); f.repo.prepare(f.access, f.writer, e);
      if (published) f.repo.publish(f.access, f.writer, e.eventId);
      f.store.transaction(tx => tx.run('UPDATE records SET bytes=?', new Uint8Array([123])));
      assert.equal(f.recovery.recoverSession(f.access, f.session).status, 'QUARANTINED');
      assert.equal(f.store.read(tx => tx.get('SELECT state FROM sessions WHERE id=?', f.session)!.state), 'QUARANTINED');
    } finally { f.cleanup(); }
  }
});
test('surviving exact candidate may be explicitly recovered before sealing, never via initialSequence', () => {
  const f = fixture();
  try {
    const e = event(f.writer), b = f.namespaces.fence(f.access, f.session);
    f.repo.prepareRecovered(f.access, b, f.repo.encode(e));
    assert.equal(f.repo.publishRecovered(f.access, b, e.eventId).status, 'DURABLY_COMMITTED');
    assert.equal(f.recovery.reconcile(f.access, f.session, e.eventId, f.repo.encode(event(f.writer, 1, 'SESSION_STARTED')), b).status, 'CONFLICT');
  } finally { f.cleanup(); }
});
test('preparation acknowledgement loss reopens as PREPARED rather than inventing non-retention', () => {
  let armed = false;
  const f = fixture({}, boundary => { if (armed && boundary === 'AFTER_COMMIT') throw new Error('synthetic acknowledgement loss'); });
  let reopened: SqliteStore | undefined;
  try {
    const e = event(f.writer); armed = true;
    assert.throws(() => f.repo.prepare(f.access, f.writer, e), /STORAGE_DISPOSITION_UNKNOWN/);
    reopened = new SqliteStore(f.path, f.policy);
    const a = new Authority(reopened), access = a.grant(scope, ['READ', 'RECOVER']);
    const repo = new Repository(new Namespaces(a)), recovery = new Recovery(repo);
    assert.equal(recovery.reconcile(access, f.session, e.eventId).status, 'PREPARED_NOT_PUBLISHED');
    assert.equal(recovery.recoverSession(access, f.session).recovered, 1);
  } finally { reopened?.close(); f.cleanup(); }
});
test('obsolete transport and corrupt receipt metadata are quarantined', () => {
  for (const sql of ["UPDATE records SET transport='FUTURE_TRANSPORT'", 'UPDATE records SET ordinal=0']) {
    const f = fixture();
    try {
      const e = event(f.writer); f.repo.prepare(f.access, f.writer, e); f.repo.publish(f.access, f.writer, e.eventId);
      f.store.transaction(tx => tx.run(sql));
      assert.equal(f.recovery.recoverSession(f.access, f.session).status, 'QUARANTINED');
    } finally { f.cleanup(); }
  }
});
test('unauthorized reads and recovery are explicit failures, not masked as UNKNOWN', () => {
  const f = fixture();
  try {
    const writeOnly = f.authority.grant(scope, ['WRITE']);
    assert.throws(() => f.recovery.reconcile(writeOnly, f.session, event(f.writer).eventId), /ACCESS_DENIED/);
    assert.throws(() => f.recovery.recoverSession(writeOnly, f.session), /ACCESS_DENIED/);
  } finally { f.cleanup(); }
});
test('recovery budget expiry preserves UNKNOWN and RECOVERING until a later explicit recovery', () => {
  let armed = false;
  const f = fixture({ recoveryBudgetMs: 1 }, boundary => {
    if (armed && boundary === 'BEFORE_COMMIT') Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
  });
  try {
    armed = true;
    assert.equal(f.recovery.recoverSession(f.access, f.session).status, 'UNKNOWN');
    assert.equal(f.store.read(tx => tx.get('SELECT state FROM sessions WHERE id=?', f.session)!.state), 'RECOVERING');
    armed = false;
    assert.equal(f.recovery.recoverSession(f.access, f.session).status, 'RESOLVED');
  } finally { f.cleanup(); }
});
