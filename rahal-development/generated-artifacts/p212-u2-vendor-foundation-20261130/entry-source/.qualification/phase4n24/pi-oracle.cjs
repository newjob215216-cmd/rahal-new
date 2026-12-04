const assert = require('node:assert/strict');
// Requirements, not observations. No entry in this table confers native proof.
const rules = Object.freeze({
  'PI-01': ['RECEIPT_MATCH', 'COMMITTED', 'NO_RETURNING_ROW'],
  'PI-02': ['OWN_INSERT_OR_PEER_RECEIPT', 'ROLLED_BACK', 'OWN_RETURNING_OR_PEER'],
  'PI-03': ['RECEIPT_MISMATCH', 'COMMITTED', 'NO_RETURNING_ROW'],
  'PI-04': ['OWN_INSERT_OR_PEER_RECEIPT', 'ROLLED_BACK', 'OWN_RETURNING_OR_PEER'],
  'PI-05': ['PENDING_PROBE', 'PENDING', 'NOT_YET_RESOLVED'],
  'PI-06': ['FRESH_FINAL_INSERT_OR_RECEIPT', 'PENDING', 'FRESH_FINAL_ONLY'],
  'PI-07': ['INDEPENDENT_MIXED_RESULTS', 'UNKNOWN', 'PER_WAITER'],
  'PI-08': ['PEER_COMMIT_THEN_RECEIPT', 'COMMITTED', 'COMMITTER_OWN_INSERT'],
  'PI-09': ['ROLLBACK_THEN_INDEPENDENT_CLAIMS', 'ROLLED_BACK', 'PER_WAITER'],
  'PI-10': ['LOSS_THEN_SURVIVOR_RESULTS', 'UNKNOWN', 'SURVIVOR_OWN_INSERT_OR_RECEIPT'],
});
function validatePIOracle(s) {
  const { caseIdentity, own } = require('./proof-boundary.cjs');
  caseIdentity(s);
  const o = s.oracle;
  own(o, ['caseId', 'primitive', 'primitiveOutcome', 'databaseTruth', 'disposition',
    'observationTypes', 'waitWitness', 'insertOwnership', 'allowedProofStates']);
  caseIdentity(o);
  assert.equal(o.caseId, s.caseId, 'ORACLE_CASE_MISMATCH');
  assert.equal(o.primitive, 'PENDING_UNIQUE_INSERT', 'ORACLE_PRIMITIVE');
  const [outcome, truth, insert] = rules[s.caseId];
  assert.equal(o.primitiveOutcome, outcome, 'ORACLE_OUTCOME');
  assert.equal(o.databaseTruth, truth, 'ORACLE_DATABASE_TRUTH');
  assert.equal(o.insertOwnership, insert, 'ORACLE_INSERT_OWNERSHIP');
  assert.equal(o.disposition, 'INDEPENDENTLY_ACCOUNTED_UNKNOWN_STOPS', 'ORACLE_DISPOSITION');
  assert.deepEqual(o.observationTypes, ['WAIT_EDGE', 'INSERT_RESULT', 'RECEIPT_READ', 'TRANSACTION_END', 'LEASE_DISPOSITION'], 'ORACLE_OBSERVATION_TYPES');
  assert.deepEqual(o.allowedProofStates, ['UNPROVEN', 'REQUIRES_NATIVE_VERIFICATION'], 'ORACLE_PROOF_STATES');
  assert.deepEqual(o.waitWitness, { holder: s.expectedHolder, waiters: s.expectedWaiters }, 'ORACLE_WAIT_WITNESS');
  if (s.caseId === 'PI-05') for (const a of s.actors.filter(a => a.actorRole === 'WAITER')) {
    assert.equal(a.expected.command, 'INSERT', 'PROBE_MUST_BE_PENDING_INSERT');
    assert.equal(a.expected.commandOutcome, 'PENDING', 'PROBE_MUST_BE_PENDING_INSERT');
    assert.equal(a.expected.databaseTruth, 'PENDING', 'PROBE_MUST_BE_PENDING_INSERT');
    assert.equal(a.expected.callerKnowledge, 'UNKNOWN', 'PROBE_MUST_BE_PENDING_INSERT');
  }
}
module.exports = { validatePIOracle };
