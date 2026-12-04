// Synchronous pure checks only. No runtime fixture/app/driver imports.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { prepareCase, pi, callbackMatrix } = require('./plan.cjs');
const { validateOutcome, validateRecord } = require('./accounting-schema.cjs');
const { createLedger } = require('./evidence.cjs');
const { serializeResponse } = require('./response.cjs');
const { validateCell, validateDomainExpectation } = require('./domain-matrix.cjs');
const binding = require('./static-binding.cjs');
let checks = 0;
function test(name, run) { run(); checks++; console.log(`ok ${checks} - ${name}`); }
const outcome = (extra = {}) => ({ command: 'INSERT', commandOutcome: 'UNKNOWN',
  callerKnowledge: 'UNKNOWN', databaseTruth: 'UNKNOWN', connectionDisposition: 'UNKNOWN',
  poolOwnership: 'UNKNOWN', ...extra });
function descriptor(caseId = 'PI-01', callback = 'sync-mutate') {
  const different = ['PI-03', 'PI-04'].includes(caseId), mixed = caseId === 'PI-07';
  const stage = ['PI-06', 'PI-08'].includes(caseId) ? 'final' : 'probe';
  const terminal = ['PI-02', 'PI-04'].includes(caseId) ? 'ROLLBACK' : 'COMMIT';
  const actors = ['A', 'B', 'C'].map((actorId, i) => ({
    actorId, label: actorId, actorRole: i === 0 ? 'HOLDER' : 'WAITER',
    kind: i === 0 ? 'native-primitive' : 'actual-route',
    accountId: 'synthetic-account', ownerId: 'synthetic-account', motorcycleId: 'synthetic-bike',
    operationId: 'synthetic-op', receiptId: ({
      'sync-mutate': 'synthetic-op', 'sync-clear': 'synthetic-op', 'raw-ride': 'synthetic-op',
      'motorcycle-create': 'motorcycle-create:synthetic-op', 'legacy-ride-create': 'ride-create:synthetic-op',
    })[callback],
    ownershipEpoch: 'synthetic-epoch', callback, transactionStage: i === 0 ? 'holder' : stage,
    requestHash: (different && i > 0) || (mixed && i === 1) ? 'other' : 'same',
    expected: i === 0 ? outcome({ command: terminal, commandOutcome: 'CONFIRMED',
      databaseTruth: terminal === 'COMMIT' ? 'COMMITTED' : 'ROLLED_BACK' }) : outcome(),
    expectedAccountingEvidence: ['actual INSERT/R', 'independent lease disposition'],
    stopConditions: ['missing native correlation', 'any second attempt'],
  }));
  if (caseId === 'PI-08') actors[1].expected = outcome({ command: 'COMMIT', commandOutcome: 'CONFIRMED', databaseTruth: 'COMMITTED' });
  if (caseId === 'PI-09') actors[1].expected = outcome({ command: 'ROLLBACK', commandOutcome: 'CONFIRMED', databaseTruth: 'ROLLED_BACK' });
  if (caseId === 'PI-05') for (const a of actors.slice(1)) a.expected = outcome({ commandOutcome: 'PENDING', databaseTruth: 'PENDING' });
  const authored = {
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
  }[caseId] ?? ['INVALID', 'UNKNOWN', 'INVALID'];
  const oracle = { caseId, primitive: 'PENDING_UNIQUE_INSERT', primitiveOutcome: authored[0],
    databaseTruth: authored[1], insertOwnership: authored[2], disposition: 'INDEPENDENTLY_ACCOUNTED_UNKNOWN_STOPS',
    observationTypes: ['WAIT_EDGE', 'INSERT_RESULT', 'RECEIPT_READ', 'TRANSACTION_END', 'LEASE_DISPOSITION'],
    allowedProofStates: ['UNPROVEN', 'REQUIRES_NATIVE_VERIFICATION'], waitWitness: { holder: 'A', waiters: ['B', 'C'] } };
  return { caseId, dataClass: 'EXPECTED', observed: false, oracle, callback, stage, actors, committingWaiter: 'B', rollbackWaiters: ['B'], maxRetainedFreshCommits: 1, hashVariant: mixed ? 'mixed' : different ? 'different' : 'equal',
    operationHashBranch: 'present', reachability: 'source preparation only',
    lossActor: 'B', expectedHolder: 'A', expectedWaiters: ['B', 'C'],
    expectedNativePrimitive: 'PENDING_UNIQUE_INSERT', primitiveStatus: 'REQUIRES_NATIVE_VERIFICATION' };
}
function record(a, i = 1, extra = {}) {
  return { ...a, ...outcome(), dataClass: 'SYNTHETIC', observed: false, stage: a.transactionStage, clientId: `client-${i}`, leaseId: `lease-${i}`,
    commandId: `command-${i}`, invocationId: `invocation-${i}`, backendPid: 100 + i,
    backendEpoch: 'synthetic-backend-start', transactionId: `tx-${i}`, transactionEpoch: `epoch-${i}`, ...extra };
}
for (const [name, value] of [
  ['UNKNOWN/COMMITTED', { databaseTruth: 'COMMITTED' }],
  ['UNKNOWN/ROLLED_BACK', { databaseTruth: 'ROLLED_BACK' }],
  ['ROLLBACK_CONFIRMED/DISPOSITION_UNKNOWN', { command: 'ROLLBACK', commandOutcome: 'CONFIRMED', databaseTruth: 'ROLLED_BACK' }],
  ['COMMITTED/REMOVED', { databaseTruth: 'COMMITTED', connectionDisposition: 'REMOVED', poolOwnership: 'NONE' }],
  ['POOL_OWNERSHIP_UNKNOWN', {}],
  ['KNOWN_FAILURE/database UNKNOWN', { callerKnowledge: 'KNOWN_FAILURE' }],
]) test(name, () => validateOutcome(outcome(value)));
test('impossible confirmed rollback/committed rejected', () => assert.throws(() => validateOutcome(outcome({ command: 'ROLLBACK', commandOutcome: 'CONFIRMED', databaseTruth: 'COMMITTED' }))));
test('removed connection cannot belong to pool', () => assert.throws(() => validateOutcome(outcome({ connectionDisposition: 'REMOVED', poolOwnership: 'POOL' }))));
for (const value of [null, {}, { status: 'retained', nested: [null, 1] }, []])
  test(`exact JSON ${JSON.stringify(value)}`, () => assert.deepEqual(JSON.parse(serializeResponse({ response: value })), value));
test('missing defaults only; explicit undefined rejected', () => {
  assert.equal(serializeResponse({}), '{}'); assert.throws(() => serializeResponse({ response: undefined }));
});
for (const id of ['toString', 'constructor', 'valueOf', '__proto__'])
  test(`prototype ID ${id} rejected`, () => assert.throws(() => prepareCase({ ...descriptor(), caseId: id })));
for (const id of Object.keys(pi)) for (const { callback } of callbackMatrix())
  test(`descriptor only ${id}/${callback}`, () => {
    const p = prepareCase(descriptor(id, callback));
    assert(Object.isFrozen(p.actors[0])); assert.equal(p.nativeProofVerified, false);
  });
for (const [name, mutate] of [
  ['receipt mismatch', d => { d.actors[1].receiptId = 'wrong'; }],
  ['role mismatch', d => { d.actors[1].actorRole = 'HOLDER'; }],
  ['invalid primitive status', d => { d.primitiveStatus = 'READY'; }],
  ['missing expected outcome', d => { delete d.actors[1].expected.poolOwnership; }],
  ['wrong holder command', d => { d.actors[0].expected.command = 'SELECT'; }],
]) test(name, () => { const d = descriptor(); mutate(d); assert.throws(() => prepareCase(d)); });
test('independent actors and duplicate contexts rejected', () => {
  const p = prepareCase(descriptor()), l = createLedger(p);
  l.begin('A'); l.begin('B'); l.correlate('A', record(p.actors[0], 1));
  assert.throws(() => l.correlate('B', record(p.actors[1], 1)));
  l.correlate('B', record(p.actors[1], 2));
  l.record('B', 'executor-outcome', record(p.actors[1], 2, { databaseTruth: 'COMMITTED' }));
  assert.equal(l.capture().contexts[0].databaseTruth, 'UNKNOWN');
  assert.equal(l.capture().contexts[1].databaseTruth, 'COMMITTED');
  assert.throws(() => l.assertCompleteAccounting());
  l.begin('C'); l.correlate('C', record(p.actors[2], 3));
  assert.equal(l.assertCompleteAccounting(), true);
  assert.throws(() => l.begin('B'));
  assert.throws(() => l.record('B', 'executor-outcome', {}));
});
test('every required record field rejects omission', () => {
  const r = record(descriptor().actors[0]);
  validateRecord(r);
  for (const key of Object.keys(r).filter(k => ['accountId','motorcycleId','operationId','receiptId','ownershipEpoch',
    'transactionId','backendPid','clientId','leaseId','command','callback','actorId','actorRole',
    'callerKnowledge','databaseTruth','connectionDisposition','poolOwnership'].includes(k))) {
    const bad = { ...r }; delete bad[key]; assert.throws(() => validateRecord(bad), key);
  }
});
test('route-specific matrix and wrong domain', () => {
  validateCell('legacy-ride-create', 'global-bike-access-transaction');
  assert.throws(() => validateCell('raw-ride', 'global-bike-access-transaction'));
  assert.throws(() => validateCell('sync-clear', 'existing-no-operation-ID'));
  const e = { domain: 'clear-epoch', dataClass: 'EXPECTED', observed: false, scenario: 'FRESH', condition: 'fresh clear', selector: 'owner clearEpoch',
    source: 'routes/sync.ts', before: 2, after: 3, delta: 1, relation: 'DELTA' };
  validateDomainExpectation('sync-clear', e);
  assert.throws(() => validateDomainExpectation('raw-ride', e));
  assert.throws(() => validateDomainExpectation('sync-clear', { ...e, after: 4 }));
  assert.throws(() => validateDomainExpectation('sync-clear', { ...e, after: 4, delta: 2 }));
});
test('static composition inspection without app evaluation', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '../..', binding.appSource), 'utf8');
  let previous = -1;
  for (const marker of binding.actualComposition) { const i = source.indexOf(marker); assert(i > previous); previous = i; }
  assert.equal(binding.runtimeAuthorized, false);
  const auth = fs.readFileSync(path.resolve(__dirname, '../..', binding.identitySource), 'utf8');
  const garage = fs.readFileSync(path.resolve(__dirname, '../..', binding.garageGuardSource), 'utf8');
  assert(auth.includes('return getAuth(req).userId'));
  assert(garage.indexOf('authenticatedUserId(req)') >= 0);
  assert(garage.indexOf('await lockGarageOwner') >= 0);
  assert(garage.indexOf('authenticatedUserId(req)') < garage.indexOf('await lockGarageOwner'));
});
test('pure imports only', () => {
  const allowed = new Set(['self-check.cjs', 'plan.cjs', 'pi-schema.cjs', 'accounting-schema.cjs',
    'evidence.cjs', 'response.cjs', 'domain-matrix.cjs', 'static-binding.cjs', 'proof-boundary.cjs', 'pi-oracle.cjs', 'domain-effects.cjs']);
  for (const file of Object.keys(require.cache)) {
    assert.equal(path.dirname(file), __dirname);
    assert(allowed.has(path.basename(file)), `unexpected evaluated module ${path.basename(file)}`);
  }
});
console.log(`COMPLETE: ${checks} pure checks; zero native/PI/HTTP/Clerk/DB executions`);
module.exports = { descriptor, record, outcome };
