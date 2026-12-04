// QUALIFICATION ONLY. Pure preparation: no DB, transport, timers or runner.
const assert = require('node:assert/strict');
const { validateDescriptor } = require('./pi-schema.cjs');
const { caseIdentity } = require('./proof-boundary.cjs');
const callbacks = Object.freeze({
  'sync-mutate': { path: '/sync/mutate', key: 'raw', noReceipt: false, response: 'original sync envelope/503', effects: 'entity/state/receipt and original mileage guards' },
  'sync-clear': { path: '/sync/clear', key: 'raw', noReceipt: false, response: 'original sync envelope/503', effects: 'one fresh clearEpoch increment; no replay increment' },
  'raw-ride': { path: '/ride/state', key: 'raw', noReceipt: false, response: 'original ride envelope/400', effects: 'P before existing S; original state/time/mileage rules' },
  'motorcycle-create': { path: '/motorcycles', key: 'motorcycle-create:', noReceipt: true, response: '201 new/200 replay; original errors', effects: 'one motorcycle, initial service/Y, atomic receipt' },
  'legacy-ride-create': { path: '/motorcycles/:motorcycleId/rides', key: 'ride-create:', noReceipt: true, response: '201 insertion/200 duplicate; earlier access/404', effects: 'successful-insert-only mileage; generated ID/time not resampled' },
});
const pi = Object.freeze({
  'PI-01': ['A commits matching h while B waits', 'B has no INSERT row; authoritative R=MATCH; no fresh suffix'],
  'PI-02': ['A rolls back matching h while B waits', 'B uses own RETURNING or winning peer R; rollback alone is not NEW'],
  'PI-03': ['A commits different h while B waits', 'B authoritative R=MISMATCH; original error, no fresh suffix'],
  'PI-04': ['A rolls back different h while B waits', 'own INSERT/R determines B; aborted h does not establish mismatch'],
  'PI-05': ['B pending in actual probe', 'no O/domain/response while waiting; NEW requires full rollback and disposition'],
  'PI-06': ['B pending in final after granted O', 'fresh final INSERT/R, never cached probe result'],
  'PI-07': ['multiple equal/different-h waiters', 'independent per-waiter outcome; no fairness/fixed winner'],
  'PI-08': ['one legitimate final/primitive waiter commits', 'remaining waiters R=MATCH/MISMATCH; no probe placeholder commit'],
  'PI-09': ['one waiter rolls back while others wait', 'sequential independent NEW claims permitted; at most one retained fresh commit'],
  'PI-10': ['holder or waiter loses connection during pending INSERT', 'affected caller terminal UNKNOWN; survivors use own completed INSERT/R'],
});
const cells = Object.freeze([
  'fresh-success', 'historical-match', 'null-empty-malformed-receipt',
  'hash-mismatch', 'callback-failure', 'probe-rollback', 'final-owner-failure',
  'peer-wins-between-phases', 'clear-delete-clean-recreate', 'transfer-redaction',
  'commit-ambiguity', 'release-disposition-accounting', 'applicable-PI',
]);
const commands = Object.freeze({
  'rollback-ack-loss': { command: 'ROLLBACK', oracle: 'no final on unknown; actual old backend/client accounted', capability: 'extend retained command-aware ACK primitive; not COMMIT case reuse' },
  'begin-ack-loss': { command: 'BEGIN', oracle: 'no callback; checked-out lease accounted', capability: 'command-aware transport loss; not F2' },
  'commit-rollback-tag': { command: 'COMMIT', oracle: 'genuine ROLLBACK tag rejected; no success or second attempt', capability: 'native aborted transaction, never forged completion' },
  'finite-late-completion': { command: 'case-specific', oracle: 'no early continuation; legitimate completion differs from terminal failure', capability: 'event-driven native completion control; no timeout' },
});
const forbidden = Object.freeze(['retry', 'recovery', 'sleep', 'timeout', 'F2', 'R1', 'ACK-DROP', 'releaseFault']);
function freeze(value) {
  if (value && typeof value === 'object') {
    for (const v of Object.values(value)) freeze(v);
    Object.freeze(value);
  }
  return value;
}
function prepareCase(input) {
  caseIdentity(input);
  const s = structuredClone(input);
  assert(Object.hasOwn(pi, s.caseId), 'only PI-01 through PI-10');
  assert(Object.hasOwn(callbacks, s.callback), 'only five approved callbacks');
  assert(['probe', 'final'].includes(s.stage));
  assert(Array.isArray(s.actors) && s.actors.length >= 2);
  const labels = new Set();
  for (const a of s.actors) {
    assert(typeof a.label === 'string' && !labels.has(a.label)); labels.add(a.label);
    for (const key of ['ownerId', 'motorcycleId', 'operationId', 'receiptId', 'requestHash']) {
      assert(typeof a[key] === 'string' && a[key].length > 0, `${key} required`);
    }
    assert(['actual-route', 'native-primitive'].includes(a.kind));
    assert(a.ownerId === s.actors[0].ownerId && a.receiptId === s.actors[0].receiptId,
      'pending uniqueness actors must share actual owner/receipt key');
  }
  assert(['equal', 'different', 'mixed'].includes(s.hashVariant));
  const hashes = new Set(s.actors.map(a => a.requestHash));
  assert(s.hashVariant === 'equal' ? hashes.size === 1 : hashes.size > 1);
  if (['PI-01', 'PI-02'].includes(s.caseId)) assert.equal(s.hashVariant, 'equal');
  if (['PI-03', 'PI-04'].includes(s.caseId)) assert.equal(s.hashVariant, 'different');
  if (s.caseId === 'PI-07') assert.equal(s.hashVariant, 'mixed');
  if (['PI-07', 'PI-08', 'PI-09'].includes(s.caseId)) assert(s.actors.length >= 3);
  if (s.caseId === 'PI-05') assert.equal(s.stage, 'probe');
  if (s.caseId === 'PI-06') assert.equal(s.stage, 'final');
  if (s.caseId === 'PI-10') assert(labels.has(s.lossActor));
  assert(typeof s.reachability === 'string' && s.reachability.length > 0);
  assert.equal(s.operationHashBranch === 'present' || s.operationHashBranch === 'absent', true);
  validateDescriptor(s);
  return freeze({
    ...s, qualificationOnly: true, nativeExecutionAuthorized: false,
    nativeProofVerified: false,
    property: pi[s.caseId],
    constraints: ['effective owner/op UNIQUE', 'users FK', 'READ COMMITTED verified, not assumed'],
    locks: ['native holder/waiter PID and backend/xact epoch', 'granted O before final I', 'actual wait edge, not elapsed time'],
    callbackOracle: callbacks[s.callback],
    disposition: ['original lease/client/PID accounted', 'clean reuse or proven removal; UNKNOWN stops'],
    databaseAccounting: ['actual INSERT RETURNING/R', 'native command completion', 'before/after domain and receipt rows', 'per-actor outcomes'],
    stop: ['missing native wait/correlation', 'unresolved ownership', 'unexpected route/result', 'fault boundary drift', 'any second attempt'],
    forbidden,
  });
}
function callbackMatrix() {
  return require('./domain-matrix.cjs').callbackMatrix();
}
module.exports = { callbacks, pi, cells, commands, prepareCase, callbackMatrix };
