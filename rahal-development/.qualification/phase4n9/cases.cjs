const assert = require('node:assert/strict');
const { gate } = require('./primitives.cjs');
const { releaseFault } = require('./accounting.cjs');

function terminal(error) {
  return { name: error?.name, outcome: error?.outcome, disposition: error?.disposition,
    callbackOutcome: error?.callbackOutcome };
}
function launch(run, callback, record) {
  let callbackState = 'NOT_RUN';
  const observedCallback = async tx => {
    callbackState = 'PENDING';
    try {
      const value = await callback(tx); callbackState = 'RETURNED';
      record('fixture-callback-settlement', { callbackState }); return value;
    } catch (error) {
      callbackState = 'CALLBACK_FAILED';
      record('fixture-callback-settlement', { callbackState }); throw error;
    }
  };
  // Both settlement branches attached immediately. No unhandled rejected tail.
  return run(observedCallback).then(value => {
    const result = { terminal: 'RETURNED', command: 'COMMAND_CONFIRMED', callbackState, value };
    record('executor-terminal', result); return result;
  }, error => {
    const result = { terminal: 'REJECTED', command: 'COMMAND_UNKNOWN', callbackState, ...terminal(error) };
    record('executor-terminal', result); return result;
  });
}
async function awaitBarrier(barrier, done) {
  await Promise.race([
    barrier,
    done.then(result => { throw Object.assign(Error('executor terminated before required fixture barrier'), { result }); }),
  ]);
}
async function f1({ run, sql, account, observer, record }, key) {
  await observer.holdNativeLock(key);
  const entered = gate(), callbackGate = gate();
  let calls = 0;
  const done = launch(run, async tx => {
    calls++; const original = account.current();
    record('callback-start', { original, calls });
    await observer.armPending(original.pid, key);
    try {
      record('native-operation-start', { original });
      const pending = tx.execute(sql`SELECT pg_advisory_xact_lock(${key}::bigint)`);
      entered.open(original);
      try { await pending; }
      finally { record('native-operation-settled', { original }); }
    } finally {
      await callbackGate.promise;
      record('callback-gate-released-before-promise-settlement');
    }
  }, record);
  await awaitBarrier(entered.promise, done);
  const original = await entered.promise;
  // Local admission is not readiness. Observer requires the native diagnostic
  // gate and exactly one precise lock validation before the retained injection.
  const killed = await observer.provePendingAndTerminate(original.pid);
  record('native-pending-and-termination-witness', killed);
  await account.fatal(original.id);
  const pendingSnapshot = account.snapshot();
  assert.equal(pendingSnapshot.publicLedger.find(e => e.id === original.id).releaseEvents, 0);
  record('callback-pending-at-fatal-barrier', { original, pendingSnapshot, calls });
  callbackGate.open();
  const result = await done;
  await account.removed(original.id);
  const backend = await observer.snapshot(original.pid);
  assert(backend.oldBackendAbsent);
  const borrower = await account.borrower();
  assert.notEqual(borrower.id, original.id); assert.notEqual(borrower.pid, original.pid);
  assert.equal(borrower.rows[0]?.fixture_borrower_probe, 42);
  assert.equal(calls, 1); assert.equal(result.terminal, 'REJECTED');
  assert.equal(result.name, 'D1TransactionInfrastructureError');
  assert.equal(result.disposition, 'REMOVAL_REQUESTED');
  assert.equal(account.snapshot().publicLedger.find(e => e.id === original.id).releaseEvents, 1);
  record('f1-external-evidence', { original, result, backend, borrower, calls });
  await observer.unlockAfterEvidence(key);
  return { result, backend, borrower };
}
async function ackCase({ run, sql, account, observer, relay, record }, { marker, action }) {
  assert(['release', 'drop-and-disconnect'].includes(action));
  let original, control, calls = 0;
  const armed = gate();
  const done = launch(run, async tx => {
    calls++; original = account.current();
    control = relay.arm('COMMIT', original.pid); armed.open();
    await tx.execute(sql`INSERT INTO qualification_markers(marker) VALUES (${marker})`);
  }, record);
  await awaitBarrier(armed.promise, done);
  await awaitBarrier(control.held.promise, done);
  const held = account.snapshot(), backend = await observer.snapshot(original.pid);
  const rows = await observer.marker(marker);
  record('commit-completion-held', { original, held, backend, rows });
  assert.equal(rows.length, 1, 'server commit not independently confirmed');
  assert.equal(held.publicLedger.find(e => e.id === original.id).releaseEvents, 0);
  if (action === 'release') relay.release(); else relay.dropAndDisconnect();
  const result = await done;
  if (action === 'release') assert.equal(result.terminal, 'RETURNED');
  else {
    assert.equal(result.terminal, 'REJECTED');
    assert.equal(result.outcome, 'COMMIT_UNKNOWN');
    await account.fatal(original.id);
    await account.removed(original.id);
    assert((await observer.snapshot(original.pid)).oldBackendAbsent);
  }
  const borrower = await account.borrower();
  if (action !== 'release') {
    assert.notEqual(borrower.id, original.id); assert.notEqual(borrower.pid, original.pid);
  }
  assert.equal(calls, 1); assert.equal(borrower.rows[0]?.fixture_borrower_probe, 42);
  record('ack-case-evidence', { result, borrower, calls,
    command: action === 'release' ? 'COMMAND_CONFIRMED' : 'COMMAND_UNKNOWN',
    connection: action === 'release' ? 'RETAINED' : 'CONNECTION_LOST' });
  return result;
}
async function beforeRelease({ run, sql, pool, account, observer, record }, { destructive = false } = {}) {
  let fault, original, calls = 0;
  const sentinel = Symbol('qualification callback failure');
  const done = launch(run, async tx => {
    calls++; original = account.current();
    fault = releaseFault(pool, original.pid, record);
    if (destructive) {
      // Native termination makes the existing executor select destructive release.
      // No private client flag or forced release argument.
      await tx.execute(sql`SELECT pg_terminate_backend(pg_backend_pid())`);
    } else {
      await tx.execute(sql`SELECT 1`);
      record('callback-failed-intentionally'); throw sentinel;
    }
  }, record);
  const result = await done;
  assert.equal(calls, 1); assert.equal(result.disposition, 'DISPOSITION_UNCONFIRMED');
  assert.deepEqual(fault.snapshot(), { throws: 1, entries: 1 });
  const evidence = { result, fault: fault.snapshot(), ledger: account.snapshot(),
    backend: await observer.snapshot(original.pid), cleanup: 'UNRESOLVED_NOT_PASS' };
  record('release-exception-evidence', evidence);
  // No next borrower, compensating release, retry or removal assertion:
  // the deliberately interrupted handoff is unresolved and campaign must STOP.
  return evidence;
}
module.exports = { f1, ackCase, beforeRelease };
