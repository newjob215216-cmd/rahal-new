const assert = require('node:assert/strict');
const { text, validateOutcome } = require('./accounting-schema.cjs');
const { caseIdentity, preparation } = require('./proof-boundary.cjs');
const primitiveStatuses = Object.freeze(['PROVEN_FROM_RETAINED_EVIDENCE',
  'REQUIRES_NATIVE_VERIFICATION', 'UNPROVEN', 'NOT_APPLICABLE']);
const callbackIds = Object.freeze(['sync-mutate', 'sync-clear', 'raw-ride', 'motorcycle-create', 'legacy-ride-create']);
function receiptFor(callback, operationId) {
  assert(callbackIds.includes(callback)); text(operationId);
  return (callback === 'motorcycle-create' ? 'motorcycle-create:' :
    callback === 'legacy-ride-create' ? 'ride-create:' : '') + operationId;
}
function validateDescriptor(s) {
  caseIdentity(s);
  preparation(s);
  require('./pi-oracle.cjs').validatePIOracle(s);
  assert.notEqual(s.primitiveStatus, 'PROVEN_FROM_RETAINED_EVIDENCE', 'NATIVE_EVIDENCE_RESOLVER_UNAVAILABLE');
  assert(primitiveStatuses.includes(s.primitiveStatus), 'invalid primitiveStatus');
  text(s.expectedNativePrimitive);
  assert(s.expectedNativePrimitive === 'PENDING_UNIQUE_INSERT');
  assert.notEqual(s.primitiveStatus, 'NOT_APPLICABLE', 'PI requires native primitive');
  if (s.primitiveStatus === 'PROVEN_FROM_RETAINED_EVIDENCE') {
    assert(Array.isArray(s.retainedEvidence) && s.retainedEvidence.length);
    s.retainedEvidence.forEach(text); // references are obligations, not proof verification
  }
  assert(Array.isArray(s.expectedWaiters) && s.expectedWaiters.length);
  assert(new Set(s.expectedWaiters).size === s.expectedWaiters.length);
  const holders = s.actors.filter(a => a.actorRole === 'HOLDER');
  assert.equal(holders.length, 1);
  assert.equal(holders[0].actorId, s.expectedHolder);
  const waiters = s.actors.filter(a => a.actorRole === 'WAITER');
  assert.deepEqual(waiters.map(a => a.actorId).sort(), [...s.expectedWaiters].sort());
  assert(waiters.some(a => a.kind === 'actual-route'), 'real route waiter required');
  const ids = new Set();
  for (const a of s.actors) {
    ['actorId', 'accountId', 'motorcycleId', 'operationId', 'receiptId', 'ownershipEpoch', 'requestHash'].forEach(k => text(a[k]));
    assert(!ids.has(a.actorId)); ids.add(a.actorId);
    assert.equal(a.label, a.actorId); assert.equal(a.ownerId, a.accountId);
    assert.equal(a.receiptId, receiptFor(s.callback, a.operationId), 'operation/receipt mismatch');
    assert(['HOLDER', 'WAITER'].includes(a.actorRole));
    assert.equal(a.callback, s.callback);
    assert.equal(a.transactionStage, a.actorRole === 'HOLDER' ? 'holder' : s.stage);
    assert(a.expected && typeof a.expected === 'object');
    validateOutcome(a.expected);
    for (const k of ['expectedAccountingEvidence', 'stopConditions']) {
      assert(Array.isArray(a[k]) && a[k].length); a[k].forEach(text);
    }
  }
  assert.equal(waiters.length + holders.length, s.actors.length);
  const terminal = { 'PI-01': 'COMMIT', 'PI-02': 'ROLLBACK', 'PI-03': 'COMMIT', 'PI-04': 'ROLLBACK' }[s.caseId];
  if (terminal) {
    assert.equal(holders[0].expected.command, terminal);
    assert.equal(holders[0].expected.commandOutcome, 'CONFIRMED');
  }
  if (s.caseId === 'PI-07') {
    const h = holders[0].requestHash;
    assert(waiters.some(a => a.requestHash === h) && waiters.some(a => a.requestHash !== h));
  }
  if (s.caseId === 'PI-10') {
    const lost = s.actors.find(a => a.actorId === s.lossActor);
    assert(lost); assert.equal(lost.expected.callerKnowledge, 'UNKNOWN');
  }
  if (s.caseId === 'PI-08') {
    const winner = waiters.find(a => a.actorId === s.committingWaiter);
    assert(winner && ['actual-route', 'native-primitive'].includes(winner.kind), 'legitimate committing waiter required');
    assert.equal(s.stage, 'final', 'probe placeholder must not commit');
    assert.equal(winner.expected.command, 'COMMIT');
    assert.equal(winner.expected.commandOutcome, 'CONFIRMED');
  }
  if (s.caseId === 'PI-09') {
    assert(Array.isArray(s.rollbackWaiters) && s.rollbackWaiters.length);
    assert(new Set(s.rollbackWaiters).size === s.rollbackWaiters.length);
    for (const id of s.rollbackWaiters) {
      const a = waiters.find(a => a.actorId === id); assert(a);
      assert.equal(a.expected.command, 'ROLLBACK'); assert.equal(a.expected.commandOutcome, 'CONFIRMED');
    }
    assert.equal(s.maxRetainedFreshCommits, 1);
  }
  return s;
}
module.exports = { validateDescriptor, primitiveStatuses, receiptFor, callbackIds };
