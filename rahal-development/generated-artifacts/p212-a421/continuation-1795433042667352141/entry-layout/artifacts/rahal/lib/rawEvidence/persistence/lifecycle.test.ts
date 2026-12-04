import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, descriptor, event } from './sqlite.node.test.ts';
import { Coordinator, finalizeSession, purgeSession } from './lifecycle.ts';
const acceptance = { acceptDeclaredLoss: false, acceptUnknownCaptureLoss: false };

/**
 * Local JS ownership fixture: does not construct a Repository or implement SQL,
 * supply Entry Authority, reserve durable capacity, or prove native Close/Cut.
 */
function localCoordinator(call: (payload: unknown) => unknown, limit = 2) {
  const c = Object.create(Coordinator.prototype);
  Object.assign(c, {
    repository: { store: { policy: { maxCoordinatorInFlight: limit, drainBudgetMs: 1 },
      transaction() { throw new Error('native transaction must not run in pure fixture'); } } },
    adapter: { captureCallback: call, close() {} },
    accepting: true, inFlight: new Set(), synchronousDepth: 0,
    admitted: 0, acknowledged: 0, knownLoss: 0, refused: 0, unresolved: false,
  });
  return c;
}
const localSuccess = { status: 'SINK_RESULT', sinkResult: { status: 'DURABLY_COMMITTED' } };
test('pure: owned slot precedes nested calls and every admitted local call has one charge', async () => {
  const entered: unknown[] = [];
  let nested: Promise<unknown> | undefined, refused: Promise<unknown> | undefined;
  const c = localCoordinator(payload => {
    entered.push(payload);
    assert.equal(c.inFlight.size, payload === 'outer' ? 1 : 2);
    if (payload === 'outer') nested = c.captureCallback('inner');
    else refused = c.captureCallback('third');
    return localSuccess;
  });
  const outer = c.captureCallback('outer');
  assert.equal(c.inFlight.size, 2);
  assert.deepEqual(await refused, { status: 'COORDINATOR_REFUSED' });
  await Promise.all([outer, nested]);
  assert.deepEqual(entered, ['outer', 'inner']);
  assert.equal(c.inFlight.size, 0);
  assert.equal(c.admitted, 2);
  assert.equal(c.acknowledged, 2);
});
for (const kind of ['synchronous return', 'fulfillment', 'synchronous throw', 'rejection', 'throwing then getter']) {
  test(`pure: preregistered local completion handles ${kind}`, async () => {
    const original = new Error(kind);
    const c = localCoordinator(() => {
      assert.equal(c.inFlight.size, 1);
      if (kind === 'synchronous throw') throw original;
      if (kind === 'rejection') return Promise.reject(original);
      if (kind === 'throwing then getter') return { get then() { throw original; } };
      return kind === 'fulfillment' ? Promise.resolve(localSuccess) : localSuccess;
    });
    const completion = c.captureCallback(null);
    if (['synchronous throw', 'rejection', 'throwing then getter'].includes(kind)) {
      await assert.rejects(completion, e => e === original);
      assert.equal(c.unresolved, true);
      assert.equal(c.admitted, 0); // No invented capture/non-retention classification.
    } else {
      assert.equal(await completion, localSuccess);
      assert.equal(c.acknowledged, 1);
    }
    assert.equal(c.inFlight.size, 0);
    assert.equal(c.synchronousDepth, 0);
  });
}
test('pure: registration failure, including insertion then failure, never dispatches', async () => {
  for (const insert of [false, true]) {
    let calls = 0;
    const original = new Error('registration failure');
    const c = localCoordinator(() => { calls++; return localSuccess; });
    c.inFlight = new class extends Set<Promise<unknown>> {
      add(slot: Promise<unknown>): this {
        if (insert) super.add(slot);
        throw original;
      }
    }();
    await assert.rejects(c.captureCallback(null), e => e === original);
    assert.equal(calls, 0);
    assert.equal(c.inFlight.size, 0);
  }
});
test('pure: reentrant repeated Close does not wait for its synchronous ancestor or claim clean Close', async () => {
  const closings: Promise<unknown>[] = [];
  const c = localCoordinator(() => {
    closings.push(c.close(), c.close());
    assert.equal(c.inFlight.size, 1);
    return localSuccess;
  });
  const outer = c.captureCallback(null);
  assert.deepEqual(await Promise.all(closings), [
    { status: 'RECOVERY_REQUIRED' }, { status: 'RECOVERY_REQUIRED' },
  ]);
  await outer;
  assert.equal(c.closedResult, undefined);
  assert.equal(c.inFlight.size, 0);
  assert.deepEqual(await c.captureCallback(null), { status: 'COORDINATOR_REFUSED' });
});
test('pure: elapsed drain budget alone never removes a still-capable local task', async () => {
  let complete!: (out: unknown) => void;
  const pending = new Promise(resolve => { complete = resolve; });
  const c = localCoordinator(() => pending, 1);
  const completion = c.captureCallback(null);
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(c.inFlight.size, 1);
  assert.deepEqual(await c.captureCallback(null), { status: 'COORDINATOR_REFUSED' });
  complete(localSuccess);
  assert.equal(await completion, localSuccess);
  assert.equal(c.inFlight.size, 0);
  // This is NOT a test of the native/durable Close timeout path.
});
test('normal coordinator close drains, records clean accounting, fences and seals COMPLETE', async () => {
  const f = fixture();
  try {
    const c = new Coordinator(f.repo, f.access, f.writer, { sourceDescriptor: descriptor, receiptClock: () => 1700000001000 });
    const pending = c.captureCallback({ timestamp: 1700000000000, coords: { latitude: 24, longitude: 46 } });
    const closing = c.close(); await pending;
    assert.equal((await closing).status, 'CLOSED_WITH_ACCOUNTING');
    assert.equal((await c.close()).status, 'CLOSED_WITH_ACCOUNTING');
    assert.equal((await c.captureSourceError('SOURCE_ERROR')).status, 'COORDINATOR_REFUSED');
    const r = f.recovery.recoverSession(f.access, f.session);
    assert.equal(r.status, 'RESOLVED');
    const manifest = finalizeSession(f.repo, f.access, r.barrier!, 'FINALIZED_COMPLETE', acceptance);
    assert.equal(manifest.captureLossCount, 0); assert.equal(manifest.publishedRecordCount, 1);
    assert.deepEqual(finalizeSession(f.repo, f.access, r.barrier!, 'FINALIZED_COMPLETE', acceptance), manifest);
    assert.throws(() => finalizeSession(f.repo, f.access, r.barrier!, 'FINALIZED_WITH_DECLARED_LOSS', acceptance), /FINALIZATION_CONFLICT/);
  } finally { f.cleanup(); }
});
test('construction failure is admitted known loss and requires explicit declared-loss acceptance', async () => {
  const f = fixture();
  try {
    const c = new Coordinator(f.repo, f.access, f.writer, { sourceDescriptor: descriptor, receiptClock: () => 1700000001000 });
    const out = await c.captureCallback(() => 1);
    assert.equal(out.status, 'CAPTURE_FAILURE');
    await c.close();
    const r = f.recovery.recoverSession(f.access, f.session);
    assert.throws(() => finalizeSession(f.repo, f.access, r.barrier!, 'FINALIZED_COMPLETE', acceptance), /DECLARED_LOSS_REQUIRED/);
    assert.throws(() => finalizeSession(f.repo, f.access, r.barrier!, 'FINALIZED_WITH_DECLARED_LOSS', acceptance), /DECLARED_LOSS_NOT_AUTHORIZED/);
    const m = finalizeSession(f.repo, f.access, r.barrier!, 'FINALIZED_WITH_DECLARED_LOSS', { ...acceptance, acceptDeclaredLoss: true });
    assert.equal(m.captureLossCount, 1); assert.equal(m.captureLossCountKnowledge, 'KNOWN');
  } finally { f.cleanup(); }
});
test('missing clean-close evidence seals only as interrupted UNKNOWN with explicit acceptance', () => {
  const f = fixture();
  try {
    const e = event(f.writer); f.repo.prepare(f.access, f.writer, e);
    const r = f.recovery.recoverSession(f.access, f.session);
    assert.throws(() => finalizeSession(f.repo, f.access, r.barrier!, 'FINALIZED_COMPLETE', acceptance), /CLEAN_CLOSE_REQUIRED/);
    assert.throws(() => finalizeSession(f.repo, f.access, r.barrier!, 'FINALIZED_INTERRUPTED_LOSS_UNKNOWN', acceptance), /UNKNOWN_LOSS_NOT_AUTHORIZED/);
    const m = finalizeSession(f.repo, f.access, r.barrier!, 'FINALIZED_INTERRUPTED_LOSS_UNKNOWN', { ...acceptance, acceptUnknownCaptureLoss: true });
    assert.equal(m.captureLossCount, null); assert.equal(m.captureLossCountKnowledge, 'UNKNOWN');
    assert.equal(m.cleanCloseManifestPresent, false); assert.equal(m.recoveredPreparedCount, 1);
    assert.throws(() => f.repo.prepare(f.access, f.writer, event(f.writer, 2)), /SESSION_CLOSED/);
    assert.throws(() => f.repo.publishRecovered(f.access, r.barrier!, e.eventId), /STALE_BARRIER/);
    assert.equal(f.recovery.reconcile(f.access, f.session, e.eventId).status, 'COMMITTED');
    purgeSession(f.repo, f.access, f.session);
    assert.equal(f.recovery.reconcile(f.access, f.session, e.eventId).status, 'PURGED');
  } finally { f.cleanup(); }
});
test('prepared storage blocks finalization and quarantine cannot be hidden as unknown capture loss', () => {
  const f = fixture();
  try {
    f.repo.prepare(f.access, f.writer, event(f.writer));
    const b = f.namespaces.fence(f.access, f.session);
    assert.throws(() => finalizeSession(f.repo, f.access, b, 'FINALIZED_INTERRUPTED_LOSS_UNKNOWN',
      { ...acceptance, acceptUnknownCaptureLoss: true }), /UNRESOLVED_STORAGE/);
    f.store.transaction(tx => tx.run("UPDATE sessions SET state='QUARANTINED' WHERE id=?", f.session));
    assert.throws(() => finalizeSession(f.repo, f.access, b, 'FINALIZED_INTERRUPTED_LOSS_UNKNOWN',
      { ...acceptance, acceptUnknownCaptureLoss: true }), /STALE_BARRIER/);
  } finally { f.cleanup(); }
});
test('bounded coordinator refuses excess calls without consuming extra source sequence', async () => {
  const f = fixture({ maxCoordinatorInFlight: 1 });
  try {
    const c = new Coordinator(f.repo, f.access, f.writer, { sourceDescriptor: descriptor, receiptClock: () => 1700000001000 });
    const first = c.captureSourceError('SOURCE_ERROR');
    assert.equal((await c.captureSourceError('SOURCE_ERROR')).status, 'COORDINATOR_REFUSED');
    await first;
    const next = await c.captureSourceError('SOURCE_ERROR');
    assert.ok('record' in next); assert.equal(next.record.sequence, 2);
  } finally { f.cleanup(); }
});
test('drain timeout preserves CLOSING without claiming finalization or cancellation', async () => {
  const f = fixture({ drainBudgetMs: 5 });
  try {
    const sink = f.repo.sink(f.access, f.writer);
    f.repo.sink = () => ({
      appendObservation: sink.appendObservation,
      async appendCaptureEvent(lease, record) {
        await new Promise(resolve => setTimeout(resolve, 30));
        return sink.appendCaptureEvent(lease, record);
      },
    });
    const c = new Coordinator(f.repo, f.access, f.writer, { sourceDescriptor: descriptor, receiptClock: () => 1700000001000 });
    const pending = c.captureSourceError('SOURCE_ERROR');
    assert.equal((await c.close()).status, 'DRAIN_TIMEOUT');
    assert.equal(f.store.read(tx => tx.get('SELECT state FROM sessions WHERE id=?', f.session)!.state), 'CLOSING');
    await pending;
    assert.equal((await c.close()).status, 'RECOVERY_REQUIRED');
    assert.equal(f.recovery.recoverSession(f.access, f.session).status, 'RESOLVED');
  } finally { f.cleanup(); }
});
test('all stream close accounting is required; multiple clean streams can seal together', async () => {
  const f = fixture();
  try {
    const second = f.namespaces.openStream(f.access, f.session);
    const a = new Coordinator(f.repo, f.access, f.writer, { sourceDescriptor: descriptor, receiptClock: () => 1700000001000 });
    const b = new Coordinator(f.repo, f.access, second, { sourceDescriptor: descriptor, receiptClock: () => 1700000001000 });
    await Promise.all([a.captureSourceError('SOURCE_ERROR'), b.captureSourceError('SOURCE_ERROR')]);
    await a.close(); await b.close();
    const r = f.recovery.recoverSession(f.access, f.session);
    assert.equal(finalizeSession(f.repo, f.access, r.barrier!, 'FINALIZED_COMPLETE', acceptance).publishedRecordCount, 2);
  } finally { f.cleanup(); }
});
