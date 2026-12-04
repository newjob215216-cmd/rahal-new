// Pure qualification schema. No runtime imports or authority inference.
const assert = require('node:assert/strict');
const { own, preparation } = require('./proof-boundary.cjs');
const states = Object.freeze({
  callerKnowledge: ['UNKNOWN', 'KNOWN_SUCCESS', 'KNOWN_FAILURE'],
  databaseTruth: ['UNKNOWN', 'COMMITTED', 'ROLLED_BACK', 'PENDING'],
  connectionDisposition: ['UNKNOWN', 'REMOVED', 'CLEAN_REUSABLE', 'LEASED'],
  poolOwnership: ['UNKNOWN', 'ACTOR', 'POOL', 'NONE'],
  command: ['BEGIN', 'INSERT', 'SELECT', 'COMMIT', 'ROLLBACK'],
  commandOutcome: ['UNKNOWN', 'PENDING', 'CONFIRMED', 'FAILED'],
  actorRole: ['HOLDER', 'WAITER'],
  stage: ['holder', 'probe', 'final'],
});
Object.values(states).forEach(Object.freeze);
function text(v) { assert(typeof v === 'string' && v.trim().length > 0); }
function enumValue(key, value) { assert(states[key].includes(value), `invalid ${key}`); }
const identityKeys = Object.freeze(['accountId', 'motorcycleId', 'operationId', 'receiptId',
  'ownershipEpoch', 'clientId', 'leaseId', 'commandId', 'callback', 'actorId', 'invocationId']);
function validateOutcome(r) {
  own(r, ['callerKnowledge', 'databaseTruth', 'connectionDisposition', 'poolOwnership', 'command', 'commandOutcome']);
  for (const key of ['callerKnowledge', 'databaseTruth', 'connectionDisposition', 'poolOwnership',
    'command', 'commandOutcome']) enumValue(key, r[key]);
  // Only semantic contradictions, not guesses from liveness.
  if (r.commandOutcome === 'CONFIRMED' && r.command === 'ROLLBACK')
    assert.equal(r.databaseTruth, 'ROLLED_BACK');
  if (r.commandOutcome === 'CONFIRMED' && r.command === 'COMMIT')
    assert.equal(r.databaseTruth, 'COMMITTED');
  if (r.connectionDisposition === 'REMOVED') assert(!['ACTOR', 'POOL'].includes(r.poolOwnership));
  if (r.connectionDisposition === 'LEASED') assert(!['POOL', 'NONE'].includes(r.poolOwnership));
  return r;
}
function validateRecord(r) {
  own(r, [...identityKeys, 'backendPid', 'backendEpoch', 'transactionId', 'transactionEpoch', 'actorRole', 'stage']);
  preparation(r);
  identityKeys.forEach(k => text(r[k]));
  assert(['sync-mutate', 'sync-clear', 'raw-ride', 'motorcycle-create', 'legacy-ride-create'].includes(r.callback));
  enumValue('actorRole', r.actorRole); enumValue('stage', r.stage);
  assert(Number.isInteger(r.backendPid) && r.backendPid > 0);
  text(r.backendEpoch);
  // PostgreSQL may not yet have assigned an xid at BEGIN.
  assert(r.transactionId === null || typeof r.transactionId === 'string');
  if (r.transactionId === null) text(r.transactionNotAssignedReason);
  else text(r.transactionId);
  text(r.transactionEpoch);
  validateOutcome(r);
  return r;
}
module.exports = { states, identityKeys, text, enumValue, validateOutcome, validateRecord };
