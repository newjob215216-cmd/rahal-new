// Pure adversarial probes. Does not import runtime fixture, app, DB or auth.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { prepareCase } = require('./plan.cjs');
const { validateDescriptor } = require('./pi-schema.cjs');
const { validateRecord, validateOutcome } = require('./accounting-schema.cjs');
const { createLedger } = require('./evidence.cjs');
const { resolveNativeEvidence } = require('./proof-boundary.cjs');
const { validateDomainExpectation } = require('./domain-matrix.cjs');
const { validateStaticBinding } = require('./static-check.cjs');
const outcome = (extra = {}) => ({ command: 'INSERT', commandOutcome: 'PENDING',
  callerKnowledge: 'UNKNOWN', databaseTruth: 'PENDING', connectionDisposition: 'UNKNOWN',
  poolOwnership: 'UNKNOWN', ...extra });
function example() {
  return { caseId: 'PI-01', dataClass: 'EXPECTED', observed: false, callback: 'sync-mutate',
    stage: 'probe', hashVariant: 'equal', operationHashBranch: 'present', reachability: 'preparation only',
    expectedHolder: 'A', expectedWaiters: ['B'], expectedNativePrimitive: 'PENDING_UNIQUE_INSERT',
    primitiveStatus: 'UNPROVEN',
    oracle: { caseId: 'PI-01', primitive: 'PENDING_UNIQUE_INSERT', primitiveOutcome: 'RECEIPT_MATCH',
      databaseTruth: 'COMMITTED', disposition: 'INDEPENDENTLY_ACCOUNTED_UNKNOWN_STOPS',
      observationTypes: ['WAIT_EDGE', 'INSERT_RESULT', 'RECEIPT_READ', 'TRANSACTION_END', 'LEASE_DISPOSITION'],
      waitWitness: { holder: 'A', waiters: ['B'] }, insertOwnership: 'NO_RETURNING_ROW',
      allowedProofStates: ['UNPROVEN', 'REQUIRES_NATIVE_VERIFICATION'] },
    actors: ['A', 'B'].map((actorId, i) => ({
      actorId, label: actorId, actorRole: i ? 'WAITER' : 'HOLDER',
      kind: i ? 'actual-route' : 'native-primitive', accountId: 'fixture-owner', ownerId: 'fixture-owner',
      motorcycleId: 'fixture-bike', operationId: 'fixture-operation', receiptId: 'fixture-operation',
      ownershipEpoch: 'fixture-epoch', requestHash: 'same-hash', callback: 'sync-mutate',
      transactionStage: i ? 'probe' : 'holder',
      expected: i ? outcome() : outcome({command:'COMMIT',commandOutcome:'CONFIRMED',databaseTruth:'COMMITTED'}),
      expectedAccountingEvidence: ['native command source required later'], stopConditions: ['no native source'],
    })) };
}
function record(actor, i) {
  return { ...actor, ...outcome(), dataClass: 'SYNTHETIC', observed: false,
    stage: actor.transactionStage, clientId: `client-${i}`, leaseId: `lease-${i}`,
    commandId: `cmd-${i}`, invocationId: `invocation-${i}`, backendPid: 101+i,
    backendEpoch: 'synthetic-start', transactionId: `xid-${i}`, transactionEpoch: 'synthetic-cluster' };
}
let checks = 0;
function check(name, body) { body(); console.log(`ok ${++checks} - ${name}`); }
function rejects(name, run, reason) { check(name, () => assert.throws(run, reason)); }
check('authored PI01 retains exact unproven state', () => {
  const p = prepareCase(example());
  assert.equal(p.caseId, 'PI-01'); assert.equal(p.oracle.primitiveOutcome, 'RECEIPT_MATCH');
  assert.equal(p.nativeProofVerified, false); assert.equal(p.primitiveStatus, 'UNPROVEN');
});
for (const id of [['PI-01'], {}, 1, true, new String('PI-01'), 'toString', 'constructor', 'valueOf', '__proto__']) {
  rejects(`noncanonical identity ${String(id)}`, () => prepareCase({...example(), caseId:id}), /CANONICAL_CASE_ID_REQUIRED/);
  rejects(`exported validator identity ${String(id)}`, () => validateDescriptor({...example(), caseId:id}), /CANONICAL_CASE_ID_REQUIRED/);
}
rejects('inherited case identity', () => {
  const d = example(); delete d.caseId; Object.setPrototypeOf(d, {caseId:'PI-01'}); prepareCase(d);
}, /PLAIN_RECORD_REQUIRED/);
rejects('different hash same case', () => {
  const d = example(); d.hashVariant='different'; d.actors[1].requestHash='different'; prepareCase(d);
}, /different.*equal|equal/s);
for (const key of ['waitWitness', 'insertOwnership', 'observationTypes']) {
  rejects(`missing ${key}`, () => { const d=example(); delete d.oracle[key]; prepareCase(d); }, new RegExp(`OWN_FIELD_REQUIRED:${key}`));
}
rejects('wrong PI result', () => { const d=example(); d.oracle.primitiveOutcome='RECEIPT_MISMATCH'; prepareCase(d); }, /ORACLE_OUTCOME/);
rejects('PI05 confirmed probe COMMIT', () => {
  const d=example(); d.caseId='PI-05';d.oracle.caseId='PI-05';
  d.oracle.primitiveOutcome='PENDING_PROBE';d.oracle.databaseTruth='PENDING';
  d.oracle.insertOwnership='NOT_YET_RESOLVED';
  d.actors[1].expected=outcome({command:'COMMIT',commandOutcome:'CONFIRMED',databaseTruth:'COMMITTED'});
  prepareCase(d);
}, /PROBE_MUST_BE_PENDING_INSERT/);
for (const key of ['primitiveStatus', 'nativeProofVerified']) {
  rejects(`false proven contradiction ${key}`, () => {
    const d=example(); d.primitiveStatus='PROVEN_FROM_RETAINED_EVIDENCE'; d.retainedEvidence=['invented'];
    d.nativeProofVerified=key === 'nativeProofVerified'; prepareCase(d);
  }, /NATIVE_EVIDENCE_RESOLVER_UNAVAILABLE|PREPARATION_IS_NOT_PROVEN/);
}
check('fabricated reference remains unproven', () => assert.deepEqual(resolveNativeEvidence('invented'), {
  status:'UNPROVEN',nativeProofVerified:false,reason:'NATIVE_EVIDENCE_RESOLVER_UNAVAILABLE',
}));
for (const change of [
  {dataClass:'NATIVE',backendPid:99999}, {dataClass:'NATIVE',backendPid:1},
  {evidenceSource:'NATIVE'}, {observed:true}, {expected:true,observed:true},
  {dataClass:'SYNTHETIC',evidenceSource:'NATIVE'},
]) rejects(`forged observation ${JSON.stringify(change)}`, () =>
  validateRecord({...record(example().actors[0],0),...change}),
  /NATIVE_EVIDENCE_RESOLVER_UNAVAILABLE|CALLER_PROVENANCE_FORBIDDEN|PREPARATION_IS_NOT_OBSERVED/);
check('synthetic positive PID remains unobserved', () => {
  const p=prepareCase(example()), l=createLedger(p);l.begin('A');l.correlate('A',record(p.actors[0],0));
  assert.equal(l.capture().contexts[0].observed,false);
  assert.equal(l.capture().adjudication,'NOT_ADJUDICATED');
});
for (const key of ['clientId','leaseId','invocationId','commandId','backend','transaction']) rejects(`isolated ${key} collision`, () => {
  const p=prepareCase(example()),l=createLedger(p),a=record(p.actors[0],0),b=record(p.actors[1],1);
  l.begin('A');l.begin('B');l.correlate('A',a);
  if(key==='backend'){b.backendPid=a.backendPid;b.backendEpoch=a.backendEpoch;}
  else if(key==='transaction'){b.transactionId=a.transactionId;b.transactionEpoch=a.transactionEpoch;}
  else b[key]=a[key];
  l.correlate('B',b);
}, /duplicate|TRANSACTION_ID_ALIAS|deep-equal/);
check('synthetic unknown xid progresses without native claim', () => {
  const p=prepareCase(example()),l=createLedger(p),r=record(p.actors[0],0);
  l.begin('A');l.correlate('A',{...r,transactionId:null,transactionNotAssignedReason:'synthetic unassigned'});
  l.correlate('A',r);assert.equal(l.capture().contexts[0].transactionId,'xid-0');
  assert.equal(l.capture().contexts[0].observed,false);
});
check('rejected collision leaves ledger unchanged', () => {
  const p=prepareCase(example()),l=createLedger(p),a=record(p.actors[0],0),b=record(p.actors[1],1);
  l.begin('A');l.begin('B');l.correlate('A',a);const before=l.capture();
  assert.throws(()=>l.correlate('B',{...b,leaseId:a.leaseId}),/duplicate actor context: leaseId/);
  assert.deepEqual(l.capture(),before);
  l.correlate('B',b);assert.equal(l.capture().contexts.length,2);
});
rejects('terminal truth reversal', () => {
  const p=prepareCase(example()),l=createLedger(p),r=record(p.actors[0],0);
  l.begin('A');l.correlate('A',{...r,databaseTruth:'COMMITTED'});
  l.correlate('A',{...r,databaseTruth:'ROLLED_BACK'});
}, /TERMINAL_REVERSAL:databaseTruth/);
check('four-dimensional independence and input preservation', () => {
  for(const extra of [{databaseTruth:'COMMITTED'},{databaseTruth:'ROLLED_BACK'},
    {command:'ROLLBACK',commandOutcome:'CONFIRMED',databaseTruth:'ROLLED_BACK'},
    {databaseTruth:'COMMITTED',connectionDisposition:'REMOVED',poolOwnership:'NONE'}]) {
    const r=outcome(extra),copy=structuredClone(r);validateOutcome(r);assert.deepEqual(r,copy);
  }
});
const domain = {domain:'mileage',dataClass:'EXPECTED',selector:'motorcycles.current_mileage',scenario:'DUPLICATE',observed:false,
  condition:'duplicate',source:'routes/garage.ts',before:100,after:199,relation:'DELTA',delta:99};
rejects('duplicate legacy mileage',()=>validateDomainExpectation('legacy-ride-create',domain),/DUPLICATE_MUST_NOT_WRITE/);
for(const callback of ['sync-mutate','raw-ride']) rejects(`${callback} hidden history write`,()=>
  validateDomainExpectation(callback,{...domain,domain:'resource-state',selector:'motorcycle_history_events'}),/SOURCE_SELECTOR_FORBIDDEN/);
for(const selector of ['motorcycle.identity','owner.epoch','health_snapshots','passport.revocation','initial_service','sync_operations'])
  rejects(`cross-callback effect ${selector}`,()=>validateDomainExpectation('raw-ride',{...domain,domain:'resource-state',selector}),/SOURCE_SELECTOR_FORBIDDEN/);
const root=path.resolve(__dirname,'../..');
const sources={};
for(const [key,file] of Object.entries({app:'app.ts',index:'routes/index.ts',guard:'middlewares/garageAccess.ts',
  sync:'routes/sync.ts',ride:'routes/ride.ts',garage:'routes/garage.ts'}))
  sources[key]=fs.readFileSync(path.join(root,'artifacts/api-server/src',file),'utf8');
check('static AST binding',()=>assert.deepEqual(validateStaticBinding(sources),{
  status:'STATIC_BINDING_PASS',runtimeAuthorized:false,authenticatedTraversal:'BLOCKED',
}));
for(const [key,from,to] of [
  ['guard','authenticatedUserId(req)','missingIdentity(req)'],
  ['app','app.use(preAuthAbuseRateLimit);','// app.use(preAuthAbuseRateLimit);'],
  ['app','app.use(historyPayloadErrorHandler);','// app.use(historyPayloadErrorHandler);'],
  ['index','router.use(rideRouter);','// router.use(rideRouter);'],
  ['garage','router.post("/motorcycles/:motorcycleId/:resource"','router.post("/wrong"'],
]) check(`static negative ${from}`,()=>{
  assert(sources[key].includes(from),'test mutation must hit actual source');
  assert.equal(validateStaticBinding({...sources,[key]:sources[key].replace(from,to)}).status,'STATIC_BINDING_FAIL');
});
console.log(`COMPLETE: ${checks} adversarial/control checks; pure only; no native proof`);
