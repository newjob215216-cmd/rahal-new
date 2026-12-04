// Pure actor ledger. Synthetic inputs never become observed qualification.
const assert = require('node:assert/strict');
const { validateRecord, identityKeys } = require('./accounting-schema.cjs');
const { caseIdentity } = require('./proof-boundary.cjs');
function createLedger(plan) {
  caseIdentity(plan);
  require('./pi-schema.cjs').validateDescriptor(plan);
  assert.equal(plan.qualificationOnly, true);
  const actors = new Map(plan.actors.map(a => [a.actorId, a]));
  assert.equal(actors.size, plan.actors.length);
  const contexts = new Map(), events = [], attempts = new Set(), commands = new Map();
  function correlate(actorId, input) {
    const a = actors.get(actorId); assert(a);
    validateRecord(input);
    const r = structuredClone(input); validateRecord(r);
    for (const key of ['actorId', 'accountId', 'motorcycleId', 'operationId', 'receiptId', 'ownershipEpoch', 'callback', 'actorRole'])
      assert.equal(r[key], a[key], `descriptor mismatch: ${key}`);
    assert.equal(r.stage, a.transactionStage);
    const old = contexts.get(actorId);
    if (old) {
      for (const key of [...identityKeys.filter(k => k !== 'commandId'), 'backendPid', 'backendEpoch', 'transactionEpoch', 'actorRole', 'stage', 'dataClass'])
        assert.deepEqual(r[key], old[key], `context changed: ${key}`);
      if (old.transactionId !== null) assert.equal(r.transactionId, old.transactionId, 'TRANSACTION_ID_CHANGED');
      // Synthetic progression is explicitly not a verified native observation.
      for (const key of ['databaseTruth', 'callerKnowledge'])
        if (['COMMITTED', 'ROLLED_BACK', 'KNOWN_SUCCESS', 'KNOWN_FAILURE'].includes(old[key]))
          assert.equal(r[key], old[key], `TERMINAL_REVERSAL:${key}`);
      if (old.connectionDisposition === 'REMOVED')
        assert.equal(r.connectionDisposition, 'REMOVED', 'TERMINAL_REVERSAL:connectionDisposition');
    }
    if (commands.has(r.commandId)) assert.deepEqual(commands.get(r.commandId), { actorId, command: r.command });
    for (const [other, row] of contexts) if (other !== actorId) {
      // Concurrent PI actors must never share a lease/client/backend/invocation.
      for (const key of ['clientId', 'leaseId', 'invocationId', 'commandId'])
        assert.notEqual(r[key], row[key], `duplicate actor context: ${key}`);
      assert(!(r.backendPid === row.backendPid && r.backendEpoch === row.backendEpoch), 'duplicate backend context');
      if (r.transactionId !== null && row.transactionId !== null)
        assert(!(r.transactionId === row.transactionId && r.transactionEpoch === row.transactionEpoch), 'TRANSACTION_ID_ALIAS');
    }
    commands.set(r.commandId, { actorId, command: r.command });
    contexts.set(actorId, r);
    return r;
  }
  return {
    begin(actorId) {
      assert(actors.has(actorId)); assert(!attempts.has(actorId), 'second attempt forbidden');
      attempts.add(actorId);
    },
    correlate(actorId, input) { assert(attempts.has(actorId)); correlate(actorId, input); },
    record(actorId, type, input) {
      assert(attempts.has(actorId) && contexts.has(actorId), 'correlate before evidence');
      assert(['insert-result', 'receipt-read', 'native-wait', 'command-result', 'executor-outcome',
        'pool', 'backend', 'domain-before', 'domain-after', 'http'].includes(type));
      const record = correlate(actorId, input);
      events.push(structuredClone({ sequence: events.length + 1, actorId, type, record }));
    },
    capture() {
      return structuredClone({ qualificationOnly: true, adjudication: 'NOT_ADJUDICATED',
        caseId: plan.caseId, actors: [...actors.values()], contexts: [...contexts.values()],
        missingActors: [...actors.keys()].filter(id => !contexts.has(id)), events });
    },
    assertCompleteAccounting() {
      assert.equal(contexts.size, actors.size, 'incomplete actor accounting');
      return true; // completeness of supplied records, not truth of their observations
    },
  };
}
module.exports = { createLedger };
