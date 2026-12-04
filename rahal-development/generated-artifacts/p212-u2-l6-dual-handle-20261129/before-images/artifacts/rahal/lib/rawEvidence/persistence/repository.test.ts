import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, event, observation, id } from './sqlite.node.test.ts';
import { proposedPolicy, scope } from './sqlite.node.test.ts';
import { Repository } from './repository.ts';
import { PersistenceError, rideKey, scopeKey, TRANSPORT } from './model.ts';
import { synchronousTransaction, type Tx, type Row } from './store.ts';

/** Legacy ordering fixture only, not V2 qualification, SQL execution or authority.
 * Evidence guards are isolated here; the guard regressions below restore the real methods.
 */
function prepareOrdering(counter?: Row, failRecord = false, metadataRows = 0,
  canonicalScope: Row | null = { key: scopeKey(scope), ride_key: rideKey(scope) }) {
  const trace: string[] = [], writes: string[] = [];
  const tx: Tx = {
    get(sql) {
      if (sql === 'SELECT * FROM rides WHERE key=?') return counter;
      if (sql === 'SELECT * FROM scopes WHERE key=?') return canonicalScope ?? undefined;
      if (sql === 'SELECT id FROM streams WHERE id=? AND session_id=?') return { id: 'fixture-stream' };
      if (sql.includes('COUNT(*)')) return { n: metadataRows };
      throw new Error(`unexpected read: ${sql}`);
    },
    all(sql) {
      if (sql === 'SELECT key,next_ordinal FROM rides WHERE key=?') return counter === undefined ? [] : [counter];
      if (sql === 'SELECT key,ride_key FROM scopes WHERE key=?') return canonicalScope === null ? [] : [canonicalScope];
      throw new Error(`unexpected scan: ${sql}`);
    },
    run(sql) {
      writes.push(sql); trace.push(sql.startsWith('INSERT INTO rides') ? 'ride' : 'record');
      if (failRecord && sql.startsWith('INSERT INTO records')) throw new Error('record failure');
      return { changes: 1 };
    },
  };
  const store = {
    policy: proposedPolicy,
    digest() { return 'method-boundary-only'; },
    transaction<T>(body: (tx: Tx) => T): T {
      return synchronousTransaction({
        begin() { trace.push('begin'); }, commit() { trace.push('commit'); },
        rollback() { trace.push('rollback'); }, quarantine() { trace.push('quarantine'); },
        dispose() { trace.push('dispose'); },
      }, () => body(tx));
    },
  };
  const repo = Object.create(Repository.prototype) as Repository;
  Object.assign(repo, {
    namespaces: { store, checkWriter() { trace.push('writer'); }, checkBarrier() { trace.push('barrier'); } },
    load() { return undefined; }, quota() { trace.push('quota'); },
    requirePrepareEvidence() {}, requireRetainedEvidence() {},
  });
  const writer = { lease: { scope, acquisitionSessionId: 'fixture-session', streamId: 'fixture-stream' },
    epoch: 1, secret: 'fixture-only' };
  return { repo, writer, trace, writes, tx };
}
test('pure: actual Prepare and Sink guards do not promote missing legacy evidence or write any rows', async () => {
  for (const operation of ['prepare', 'prepareRecovered', 'sink'] as const) {
    const f = prepareOrdering(), all = f.tx.all;
    Object.assign(f.repo, { requirePrepareEvidence: Reflect.get(Repository.prototype, 'requirePrepareEvidence') });
    Object.assign(f.repo.store, { healthy: true });
    f.tx.all = (sql, ...values) => sql === 'SELECT id FROM permits WHERE record_id=?' ? [] : all(sql, ...values);
    const record = event(f.writer);
    if (operation === 'sink') {
      Object.assign(f.repo, { pending: 0, pendingBytes: 0 });
      await assert.rejects(f.repo.sink({ scope }, f.writer).appendCaptureEvent(f.writer.lease, record),
        /INCOMPLETE_V2_PREPARE_EVIDENCE/);
      assert.equal(Reflect.get(f.repo, 'pending'), 0);
    } else assert.throws(() => {
      if (operation === 'prepare') f.repo.prepare({ scope }, f.writer, record);
      else f.repo.prepareRecovered({ scope }, {
        sessionId: record.acquisitionSessionId, scopeKey: scopeKey(scope), epoch: 2,
      }, f.repo.encode(record));
    }, /INCOMPLETE_V2_PREPARE_EVIDENCE/);
    assert.equal(f.writes.length, 0);
    assert.equal(f.trace.at(-1), 'rollback');
    assert.equal(f.trace.includes('quota'), false);
  }
});
test('pure: duplicate Prepare and both Publish entries use actual retained loader before accepting legacy custody', () => {
  for (const operation of ['prepare', 'publish', 'publishRecovered'] as const) {
    const f = prepareOrdering({ key: rideKey(scope), next_ordinal: 2 }), record = event(f.writer);
    const row = retainedOrderingRow(f, operation === 'prepare' ? 0 : 1), all = f.tx.all;
    Object.assign(f.repo, { load() { return row; },
      requireRetainedEvidence: Reflect.get(Repository.prototype, 'requireRetainedEvidence') });
    Object.assign(f.repo.namespaces, { authority: { check() { return scopeKey(scope); } } });
    f.tx.all = (sql, ...values) => {
      if (sql === 'SELECT id,scope_key,ride_key FROM sessions WHERE id=?') return [{
        id: row.session_id, scope_key: scopeKey(scope), ride_key: rideKey(scope),
      }];
      if (sql === 'SELECT id,session_id FROM streams WHERE id=?') return [{ id: row.stream_id, session_id: row.session_id }];
      if (sql.startsWith('SELECT id,owner_permit_id,')) return [];
      return all(sql, ...values);
    };
    assert.throws(() => {
      if (operation === 'prepare') f.repo.prepare({ scope }, f.writer, record);
      else if (operation === 'publish') f.repo.publish({ scope }, f.writer, record.eventId);
      else f.repo.publishRecovered({ scope }, {
        sessionId: row.session_id, scopeKey: scopeKey(scope), epoch: 2,
      }, record.eventId);
    }, /INCOMPLETE_V2_RECORD_EVIDENCE/);
    assert.equal(f.writes.length, 0);
  }
});
function retainedOrderingRow(f: ReturnType<typeof prepareOrdering>, published = 0): Row {
  const record = event(f.writer), bytes = f.repo.encode(record);
  return {
    id: record.eventId, session_id: record.acquisitionSessionId, stream_id: record.streamId,
    ride_key: rideKey(scope), sequence: record.sequence, kind: record.kind, transport: TRANSPORT,
    bytes, length: bytes.byteLength, digest: f.repo.store.digest(bytes), published, purged: 0,
    ordinal: published ? 1 : null, commit_id: published ? 'raw-publication:v1:["fixture",1]' : null,
  };
}
test('pure: Record loader distinguishes purged metadata from invalid flags and missing retained bytes', () => {
  const f = prepareOrdering(), reads: string[] = [], bytes = new Uint8Array([1, 2, 3]);
  const base = { id: 'retained', session_id: 'session', stream_id: 'stream', ride_key: 'ride',
    sequence: 1, kind: 'CAPTURE_EVENT', transport: TRANSPORT, digest: f.repo.store.digest(bytes),
    length: 3, preparing_epoch: 1, published: 0, commit_id: null, ordinal: null, recovered: 0,
    purged: 0, stored_length: 3 };
  const load = (row: Row, payload: Row | undefined = { bytes }) => Repository.prototype.load.call(f.repo, {
    get() { throw new Error('unexpected get'); },
    run() { throw new Error('read-only loader'); },
    all(sql) { reads.push(sql); const result = sql.startsWith('SELECT bytes') ? payload : row;
      return result === undefined ? [] : [result]; },
  }, 'retained');
  for (const flag of ['published', 'purged', 'recovered']) {
    for (const value of [undefined, null, '0', 0n, -1, 2, false]) {
      reads.length = 0;
      assert.throws(() => load({ ...base, [flag]: value }), /CORRUPT_/);
      assert.equal(reads.length, 1);
    }
  }
  for (const patch of [
    { id: 'wrong-id' }, { length: 0 }, { length: Number.MAX_SAFE_INTEGER + 1 },
    { stored_length: null }, { stored_length: 2 }, { stored_length: '3' },
  ]) assert.throws(() => load({ ...base, ...patch }), /CORRUPT_RECORD/);
  for (const payload of [{ bytes: null }, { bytes: new Uint8Array(2) }, {}]) {
    assert.throws(() => load(base, payload), /CORRUPT_/);
  }
  const missingPayload: Tx = {
    get() { throw new Error('unexpected get'); },
    run() { throw new Error('read-only loader'); },
    all(sql) { return sql.startsWith('SELECT bytes') ? [] : [base]; },
  };
  assert.throws(() => Repository.prototype.load.call(f.repo, missingPayload, 'retained'), /CORRUPT_RECORD_LENGTH/);
  reads.length = 0;
  const purged = { ...base, published: 1, commit_id: 'raw-publication:v1:["fixture",1]',
    ordinal: 1, purged: 1, stored_length: null };
  assert.equal(load(purged), purged);
  assert.equal(reads.length, 1, 'purged payload is not loaded or reconstructed');
  assert.throws(() => load({ ...purged, stored_length: 3 }), /CORRUPT_RECORD_LENGTH/);
  assert.deepEqual(load(base)?.bytes, bytes);
});
test('pure: duplicate Prepare binds decoded Record and actual Scope to the same canonical Ride', () => {
  const otherRide = rideKey({ ...scope, motorcycleId: 'different-bike' });
  for (const storedScope of [
    null, { key: 'wrong-scope', ride_key: rideKey(scope) },
    { key: scopeKey(scope), ride_key: otherRide },
  ]) {
    const f = prepareOrdering({ key: rideKey(scope), next_ordinal: 1 }, false, 0, storedScope);
    const row = retainedOrderingRow(f);
    Object.assign(f.repo, { load() { return row; } });
    assert.throws(() => f.repo.prepare({ scope }, f.writer, event(f.writer)), /CORRUPT_SCOPE/);
    assert.equal(f.writes.length, 0);
  }
  const f = prepareOrdering({ key: otherRide, next_ordinal: 1 }), row = retainedOrderingRow(f);
  row.ride_key = otherRide;
  Object.assign(f.repo, { load() { return row; } });
  assert.throws(() => f.repo.prepare({ scope }, f.writer, event(f.writer)), /CORRUPT_RECORD/);
  assert.equal(f.writes.length, 0);
  const duplicate = prepareOrdering({ key: rideKey(scope), next_ordinal: 7 });
  const retained = retainedOrderingRow(duplicate), before = JSON.stringify(retained);
  Object.assign(duplicate.repo, { load() { return retained; } });
  assert.equal(duplicate.repo.prepare({ scope }, duplicate.writer, event(duplicate.writer)), retained.id);
  assert.equal(duplicate.writes.length, 0);
  assert.equal(JSON.stringify(retained), before);
});
test('pure: new/recovered Prepare and ordinary/recovered duplicate Publish reject corrupt Scope bindings', () => {
  for (const storedScope of [
    null, { key: 'wrong-scope', ride_key: rideKey(scope) }, { key: scopeKey(scope), ride_key: 'wrong-ride' },
  ]) {
    for (const operation of ['prepare', 'prepareRecovered', 'publish', 'publishRecovered'] as const) {
      const f = prepareOrdering({ key: rideKey(scope), next_ordinal: 1 }, false, 0, storedScope);
      const record = event(f.writer);
      const barrier = { sessionId: record.acquisitionSessionId, scopeKey: scopeKey(scope), epoch: 2 };
      if (operation.startsWith('publish')) {
        const row = retainedOrderingRow(f, 1);
        Object.assign(f.repo, { load() { return row; } });
      }
      assert.throws(() => {
        if (operation === 'prepare') f.repo.prepare({ scope }, f.writer, record);
        else if (operation === 'prepareRecovered') f.repo.prepareRecovered({ scope }, barrier, f.repo.encode(record));
        else if (operation === 'publish') f.repo.publish({ scope }, f.writer, record.eventId);
        else f.repo.publishRecovered({ scope }, barrier, record.eventId);
      }, /CORRUPT_SCOPE/);
      assert.equal(f.writes.length, 0);
    }
  }
});
test('pure: Ride counters reject malformed identities and accessor/nonnumeric ordinals without repair', () => {
  const counters: Row[] = [null as unknown as Row];
  for (const key of [undefined, null, '', 'wrong-ride', 1]) counters.push({ key, next_ordinal: 1 });
  for (const next_ordinal of [undefined, null, '1', 1n, false, {}, -0]) {
    counters.push({ key: rideKey(scope), next_ordinal });
  }
  counters.push({ key: rideKey(scope), get next_ordinal() { throw new Error('must not execute'); } });
  for (const counter of counters) {
    const f = prepareOrdering(counter);
    assert.throws(() => f.repo.prepare({ scope }, f.writer, event(f.writer)), /CORRUPT_/);
    assert.equal(f.writes.length, 0);
  }
});
test('pure: direct Prepare creates Ride before Record in one transaction without allocating publication', () => {
  const f = prepareOrdering();
  f.repo.prepare({ scope }, f.writer, event(f.writer));
  assert.deepEqual(f.trace, ['begin', 'writer', 'quota', 'ride', 'record', 'commit']);
  assert.ok(f.writes[0].includes('(key,next_ordinal) VALUES(?,1)'));
  assert.equal(f.writes.some(sql => /UPDATE|ordinal|publication/.test(sql.replace('next_ordinal', 'counter'))), false);
});
test('pure: existing Ride counter is preserved and failed Record requests rollback, not commit', () => {
  const counter = { key: rideKey(scope), next_ordinal: 7 }, f = prepareOrdering(counter);
  f.repo.prepare({ scope }, f.writer, event(f.writer));
  assert.equal(f.writes.length, 1);
  assert.equal(counter.next_ordinal, 7);
  const failed = prepareOrdering(undefined, true);
  assert.throws(() => failed.repo.prepare({ scope }, failed.writer, event(failed.writer)), /record failure/);
  assert.deepEqual(failed.trace, ['begin', 'writer', 'quota', 'ride', 'record', 'rollback']);
});
test('pure: Prepare reserves both parent and Record metadata and refuses corrupt counters', () => {
  const full = prepareOrdering(undefined, false, proposedPolicy.maxMetadataRows - 1);
  assert.throws(() => full.repo.prepare({ scope }, full.writer, event(full.writer)), /QUOTA_EXCEEDED/);
  assert.equal(full.writes.length, 0);
  for (const next_ordinal of [0, -1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '1']) {
    const f = prepareOrdering({ key: rideKey(scope), next_ordinal });
    assert.throws(() => f.repo.prepare({ scope }, f.writer, event(f.writer)), /CORRUPT_RIDE_COUNTER/);
    assert.equal(f.writes.length, 0);
  }
});
test('pure: recovered Prepare uses the same Ride-first transaction without a Coordinator', () => {
  const f = prepareOrdering(), bytes = f.repo.encode(event(f.writer));
  f.repo.prepareRecovered({ scope }, {
    sessionId: f.writer.lease.acquisitionSessionId, scopeKey: scopeKey(scope), epoch: 2,
  }, bytes);
  assert.deepEqual(f.trace, ['begin', 'barrier', 'quota', 'ride', 'record', 'commit']);
});
test('pure: direct Sink Append prepares its Ride parent before the separate publication call', async () => {
  const f = prepareOrdering();
  f.repo.publish = (_access, _writer, id) => {
    f.trace.push('publish');
    return { status: 'REJECTED', recordId: id, code: 'SESSION_CLOSED' };
  };
  // The ordering fixture bypasses the Repository constructor; initialize only
  // its local queue counters, not durable capacity or physical authority.
  Object.assign(f.repo, { pending: 0, pendingBytes: 0 });
  const pending = f.repo.sink({ scope }, f.writer).appendCaptureEvent(f.writer.lease, event(f.writer));
  assert.deepEqual(f.trace, ['begin', 'writer', 'quota', 'ride', 'record', 'commit']);
  assert.equal((await pending).status, 'REJECTED');
  assert.equal(f.trace.at(-1), 'publish');
});
test('pure: direct/recovered Publish and duplicate paths cannot repair a missing Ride parent', () => {
  for (const published of [0, 1]) for (const recovered of [false, true]) {
    const f = prepareOrdering(), record = event(f.writer);
    Object.assign(f.repo, {
      load() { return { id: record.eventId, published, ride_key: rideKey(scope),
        session_id: record.acquisitionSessionId, stream_id: record.streamId }; },
      verify() { return record; },
    });
    assert.throws(() => {
      if (recovered) f.repo.publishRecovered({ scope }, {
        sessionId: record.acquisitionSessionId, scopeKey: scopeKey(scope), epoch: 2,
      }, record.eventId);
      else f.repo.publish({ scope }, f.writer, record.eventId);
    }, /MISSING_RIDE_COUNTER/);
    assert.equal(f.writes.length, 0);
    assert.equal(f.trace.at(-1), 'rollback');
  }
});

test('pure: Sink cannot convert an unusable-store error into definitive rejection', async () => {
  const writer = { lease: { scope, acquisitionSessionId: 'fixture-session', streamId: 'fixture-stream' },
    epoch: 1, secret: 'fixture-only' };
  const record = event(writer);
  for (const healthy of [false, true]) {
    for (const code of ['STORAGE_UNAVAILABLE', 'QUEUE_FULL', 'QUOTA_EXCEEDED']) {
      // Faulting method boundary only: no SQL emulator or native database.
      const repo = Object.create(Repository.prototype);
      Object.assign(repo, {
        namespaces: { store: { policy: proposedPolicy, healthy } }, pending: 0, pendingBytes: 0,
        prepare() { throw new PersistenceError(code); },
        publish() { throw new Error('must not publish'); },
      });
      const result = repo.sink({ scope }, writer).appendCaptureEvent(writer.lease, record);
      if (healthy) {
        assert.deepEqual(await result, { status: 'REJECTED', recordId: record.eventId, code });
      } else {
        await assert.rejects(result, /STORAGE_DISPOSITION_UNKNOWN/);
      }
      assert.equal(repo.pending, 0);
      assert.equal(repo.pendingBytes, 0);
    }
  }
});
test('preparation is durable but creates no publication receipt or ordinal', () => {
  const f = fixture();
  try {
    const e = event(f.writer); f.repo.prepare(f.access, f.writer, e);
    assert.equal(f.recovery.reconcile(f.access, f.session, e.eventId).status, 'PREPARED_NOT_PUBLISHED');
    assert.equal(f.store.read(tx => tx.get('SELECT next_publication FROM meta')!.next_publication), 1);
    assert.equal(f.store.read(tx => tx.get('SELECT COUNT(*) AS n FROM rides')!.n), 1);
    assert.equal(f.store.read(tx => tx.get('SELECT next_ordinal FROM rides WHERE key=?', rideKey(scope))!.next_ordinal), 1);
    const retained = f.store.read(tx => tx.get('SELECT ordinal,commit_id FROM records WHERE id=?', e.eventId))!;
    assert.equal(retained.ordinal, null); assert.equal(retained.commit_id, null);
  } finally { f.cleanup(); }
});
test('native: Prepare rollback removes its new Ride and Record together without advancing publication', () => {
  let armed = false;
  const f = fixture({}, boundary => {
    if (armed && boundary === 'BEFORE_COMMIT') throw new Error('rollback Prepare');
  });
  try {
    const e = event(f.writer); armed = true;
    assert.throws(() => f.repo.prepare(f.access, f.writer, e), /rollback Prepare/);
    armed = false;
    assert.equal(f.store.read(tx => tx.get('SELECT key FROM rides WHERE key=?', rideKey(scope))), undefined);
    assert.equal(f.store.read(tx => tx.get('SELECT id FROM records WHERE id=?', e.eventId)), undefined);
    assert.equal(f.store.read(tx => tx.get('SELECT next_publication FROM meta WHERE id=1')!.next_publication), 1);
  } finally { f.cleanup(); }
});
test('exact duplicate returns original receipt; immutable first candidate wins conflicts', async () => {
  const f = fixture();
  try {
    const e = event(f.writer), sink = f.repo.sink(f.access, f.writer);
    const a = await sink.appendCaptureEvent(f.writer.lease, e);
    const b = await sink.appendCaptureEvent(f.writer.lease, e);
    assert.equal(a.status, 'DURABLY_COMMITTED'); assert.equal(b.status, 'ALREADY_DURABLY_COMMITTED');
    if ('receipt' in a && 'receipt' in b) assert.deepEqual(a.receipt, b.receipt);
    const conflict = await sink.appendCaptureEvent(f.writer.lease, event(f.writer, 1, 'SESSION_STARTED'));
    assert.equal(conflict.status, 'REJECTED');
    if (conflict.status === 'REJECTED') assert.equal(conflict.code, 'IDENTITY_COLLISION');
    assert.equal(f.store.read(tx => tx.get('SELECT COUNT(*) AS n FROM records')!.n), 1);
  } finally { f.cleanup(); }
});
test('concurrent identical and conflicting submissions preserve one stable publication', async () => {
  const f = fixture();
  try {
    const sink = f.repo.sink(f.access, f.writer), e = event(f.writer);
    const results = await Promise.all([sink.appendCaptureEvent(f.writer.lease, e), sink.appendCaptureEvent(f.writer.lease, e),
      sink.appendCaptureEvent(f.writer.lease, event(f.writer, 1, 'SESSION_STARTED'))]);
    assert.equal(results.filter(r => r.status === 'DURABLY_COMMITTED').length, 1);
    assert.equal(results.filter(r => r.status === 'ALREADY_DURABLY_COMMITTED').length, 1);
    assert.equal(results.filter(r => r.status === 'REJECTED').length, 1);
    assert.equal(f.store.read(tx => tx.get('SELECT next_publication FROM meta')!.next_publication), 2);
  } finally { f.cleanup(); }
});
test('mixed kinds have distinct identities and publication ordinal is not source sequence', () => {
  const f = fixture();
  try {
    const a = event(f.writer, 9), b = observation(f.writer, undefined, 2);
    f.repo.prepare(f.access, f.writer, a); f.repo.prepare(f.access, f.writer, b);
    const first = f.repo.publish(f.access, f.writer, id(b)), second = f.repo.publish(f.access, f.writer, id(a));
    assert.ok('receipt' in first && 'receipt' in second);
    assert.equal(first.receipt.rideAppendOrdinal, 1); assert.equal(second.receipt.rideAppendOrdinal, 2);
  } finally { f.cleanup(); }
});
test('quota saturation preserves exact duplicates and rejects new identities without eviction', async () => {
  const f = fixture({ maxRepositoryRecords: 1 });
  try {
    const sink = f.repo.sink(f.access, f.writer), e = event(f.writer);
    await sink.appendCaptureEvent(f.writer.lease, e);
    assert.equal((await sink.appendCaptureEvent(f.writer.lease, e)).status, 'ALREADY_DURABLY_COMMITTED');
    const out = await sink.appendCaptureEvent(f.writer.lease, event(f.writer, 2));
    assert.deepEqual(out, { status: 'REJECTED', recordId: event(f.writer, 2).eventId, code: 'QUOTA_EXCEEDED' });
    assert.equal(f.store.read(tx => tx.get('SELECT COUNT(*) AS n FROM records')!.n), 1);
  } finally { f.cleanup(); }
});
test('pending-operation backpressure refuses before extra preparation', async () => {
  const f = fixture({ maxPendingOperations: 1 });
  try {
    const sink = f.repo.sink(f.access, f.writer);
    const a = sink.appendCaptureEvent(f.writer.lease, event(f.writer));
    const b = await sink.appendCaptureEvent(f.writer.lease, event(f.writer, 2));
    assert.deepEqual(b, { status: 'REJECTED', recordId: event(f.writer, 2).eventId, code: 'QUEUE_FULL' });
    await a;
  } finally { f.cleanup(); }
});
test('publication counter exhaustion rolls back record, receipt and ordinal together', () => {
  const f = fixture();
  try {
    const e = event(f.writer); f.repo.prepare(f.access, f.writer, e);
    f.store.transaction(tx => tx.run('UPDATE meta SET next_publication=?', Number.MAX_SAFE_INTEGER));
    assert.throws(() => f.repo.publish(f.access, f.writer, e.eventId), /COUNTER_EXHAUSTED/);
    assert.equal(f.store.read(tx => tx.get('SELECT published FROM records')!.published), 0);
    assert.equal(f.store.read(tx => tx.get('SELECT COUNT(*) AS n FROM rides')!.n), 1);
    assert.equal(f.store.read(tx => tx.get('SELECT next_ordinal FROM rides WHERE key=?', rideKey(scope))!.next_ordinal), 1);
  } finally { f.cleanup(); }
});
test('digest equality alone cannot establish idempotency', () => {
  const f = fixture();
  try {
    // Controlled collision fixture: integrity digest is constant, exact-byte comparison still governs.
    f.store.digest = () => 'synthetic-collision';
    const writer = f.namespaces.openStream(f.access, f.session);
    f.repo.prepare(f.access, writer, event(writer));
    assert.throws(() => f.repo.prepare(f.access, writer, event(writer, 1, 'SESSION_STARTED')), /IDENTITY_COLLISION/);
  } finally { f.cleanup(); }
});
for (const key of ['maxPreparedBytes', 'maxPublishedBytes', 'maxSessionBytes',
  'maxAccountBytes', 'maxRepositoryBytes', 'maxDatabaseBytes', 'maxPendingBytes'] as const) {
  test(`explicit resource policy ${key} rejects without truncation or evidence eviction`, async () => {
    const f = fixture({ [key]: 1 });
    try {
      const result = await f.repo.sink(f.access, f.writer).appendCaptureEvent(f.writer.lease, event(f.writer));
      assert.equal(result.status, 'REJECTED');
      if (result.status === 'REJECTED') assert.ok(['QUOTA_EXCEEDED', 'QUEUE_FULL'].includes(result.code));
      assert.equal(f.store.read(tx => tx.get('SELECT COUNT(*) AS n FROM records')!.n), 0);
    } finally { f.cleanup(); }
  });
}
for (const key of ['maxPreparedRecords', 'maxPublishedRecords', 'maxSessionRecords', 'maxAccountRecords'] as const) {
  test(`explicit ${key} count limit reserves capacity before retaining a second identity`, () => {
    const f = fixture({ [key]: 1 });
    try {
      f.repo.prepare(f.access, f.writer, event(f.writer));
      assert.throws(() => f.repo.prepare(f.access, f.writer, event(f.writer, 2)), /QUOTA_EXCEEDED/);
      assert.equal(f.store.read(tx => tx.get('SELECT COUNT(*) AS n FROM records')!.n), 1);
    } finally { f.cleanup(); }
  });
}
test('publication ordinal is shared across sessions of the exact ride and excludes scope-fence churn', () => {
  const f = fixture();
  try {
    const another = f.namespaces.openStream(f.access, f.namespaces.allocateSession(f.access));
    const a = event(f.writer), b = event(another);
    f.repo.prepare(f.access, f.writer, a); f.repo.prepare(f.access, another, b);
    const first = f.repo.publish(f.access, f.writer, a.eventId);
    const second = f.repo.publish(f.access, another, b.eventId);
    assert.ok('receipt' in first && 'receipt' in second);
    assert.equal(first.receipt.rideAppendOrdinal, 1); assert.equal(second.receipt.rideAppendOrdinal, 2);
  } finally { f.cleanup(); }
});
test('operation budget expiry leaves prepared retention reconcilable instead of silently retrying', async () => {
  let armed = false;
  const f = fixture({ operationBudgetMs: 1 }, boundary => {
    if (armed && boundary === 'BEFORE_COMMIT') Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
  });
  try {
    armed = true;
    const e = event(f.writer);
    const result = await f.repo.sink(f.access, f.writer).appendCaptureEvent(f.writer.lease, e);
    assert.deepEqual(result, { status: 'REJECTED', recordId: e.eventId, code: 'STORAGE_UNAVAILABLE' });
    assert.equal(f.recovery.reconcile(f.access, f.session, e.eventId).status, 'PREPARED_NOT_PUBLISHED');
    assert.equal(f.store.read(tx => tx.get('SELECT published FROM records')!.published), 0);
  } finally { f.cleanup(); }
});
