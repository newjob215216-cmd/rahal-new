// Pure checks. All evidence-shaped attack inputs below are explicitly fabricated.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ingestObservationInput, refineNativeTransaction } = require('./native-boundary.cjs');
const { validateDomainExpectation } = require('./domain-matrix.cjs');
const { validateStaticBinding } = require('./static-check.cjs');
let count = 0;
function check(name, fn) { fn(); console.log(`ok ${++count} - ${name}`); }
const blocked = {status:'BLOCKED',reason:'TRUSTED_INGESTION_SOURCE_UNAVAILABLE',
  proofState:'UNPROVEN',nativeProofVerified:false,runtimeAuthorized:false};
for (const input of [
  {dataClass:'EXPECTED'}, {dataClass:'SYNTHETIC'}, {dataClass:'OBSERVED_NATIVE'},
  {dataClass:'RETAINED_NATIVE_EVIDENCE'}, {dataClass:'ADJUDICATED'},
  {evidenceSource:'NATIVE'}, {pid:123}, {backendPid:123}, {commandId:'cmd'},
  {transactionId:'xid'}, {proofStatus:'PROVEN'}, {provenance:'NATIVE'},
  {retainedReference:'invented'}, {observed:true},
  {ingestionIdentity:'invented',observed:true,nativeProofVerified:true},
]) check(`ingestion bypass ${JSON.stringify(input)}`,()=>assert.deepEqual(ingestObservationInput(input),blocked));
for (const record of [
  {transactionId:'supplied',observed:true}, {transactionId:'other-actor',actorId:'B'},
  {transactionId:'other-lease',leaseId:'L2'}, {transactionId:'other-invocation',invocationId:'I2'},
  {transactionId:null,databaseTruth:'ROLLED_BACK'}, {ingestionIdentity:'invented'},
]) check(`native refinement blocked ${JSON.stringify(record)}`,()=>{
  const context={transactionId:null,actorId:'A',leaseId:'L1',invocationId:'I1'};
  const before=structuredClone(context);
  assert.deepEqual(refineNativeTransaction(context,record),blocked);
  assert.deepEqual(context,before);
});
const old='2025-01-01T00:00:00.000Z', now='2026-01-01T00:00:00.000Z';
// Hand-authored outputs, never produced by the contract under test.
const cases=[
  ['passport.revocation',
    [{id:'p',motorcycleId:'bike',revokedAt:null,updatedAt:old}],
    [{id:'p',motorcycleId:'bike',revokedAt:now,updatedAt:now}]],
  ['sale.archive',
    [{id:'s',motorcycleId:'bike',status:'ACTIVE',updatedAt:old}],
    [{id:'s',motorcycleId:'bike',status:'ARCHIVED',updatedAt:now}]],
  ['transfer.revocation',
    [{id:'t',motorcycleId:'bike',status:'ACTIVE',revokedAt:null,updatedAt:old}],
    [{id:'t',motorcycleId:'bike',status:'REVOKED',revokedAt:now,updatedAt:now}]],
  ['component_evidence.unlink',
    [{id:'e',motorcycleId:'bike'}], []],
];
function expectation([selector,before,after]) {
  return {dataClass:'EXPECTED',observed:false,domain:'privacy-state',selector,before,after,now,
    scenario:'FRESH',relation:'EXACT',branch:'FRESH_ACCESSIBLE_CLEAR',condition:'eligible clear',
    source:'routes/sync.ts:574-582',scope:{ownerId:'owner',motorcycleId:'bike',ownershipEpoch:'epoch',eligible:true}};
}
for(const sample of cases) {
  check(`positive ${sample[0]}`,()=>{
    const input=expectation(sample),result=validateDomainExpectation('sync-clear',input);
    assert.deepEqual(result.after,sample[2]);assert.equal(result.observed,false);
  });
  for(const [name,mutate,reason] of [
    ['missing',e=>{e.after=e.before;},/PRIVACY_EFFECT_MISMATCH/],
    ['invented',e=>{e.after=[...e.after,{...e.before[0],id:'invented'}];},/PRIVACY_EFFECT_MISMATCH/],
    ['duplicate',e=>{e.before=[...e.before,e.before[0]];},/DUPLICATE_EFFECT/],
    ['wrong motorcycle',e=>{e.before=[{...e.before[0],motorcycleId:'wrong'}];},/WRONG_MOTORCYCLE/],
    ['extra Health field',e=>{e.before=[{...e.before[0],healthScore:100}];},/UNSUPPORTED_ROW_SHAPE/],
    ['locked',e=>{e.scope.eligible=false;},/LOCKED_BIKE_MUST_NOT_CHANGE/],
  ]) check(`${sample[0]} ${name}`,()=>{
    const e=structuredClone(expectation(sample));mutate(e);
    assert.throws(()=>validateDomainExpectation('sync-clear',e),reason);
  });
  check(`${sample[0]} wrong callback`,()=>assert.throws(()=>
    validateDomainExpectation('raw-ride',expectation(sample)),/DOMAIN_CALLBACK_MISMATCH/));
}
check('retained revocation time is not resampled',()=>{
  const e=expectation(['passport.revocation',
    [{id:'p',motorcycleId:'bike',revokedAt:old,updatedAt:old}],
    [{id:'p',motorcycleId:'bike',revokedAt:old,updatedAt:now}]]);
  assert.equal(validateDomainExpectation('sync-clear',e).after[0].revokedAt,old);
});
check('inactive sale remains unchanged',()=>{
  const rows=[{id:'s',motorcycleId:'bike',status:'ARCHIVED',updatedAt:old}];
  const e=expectation(['sale.archive',rows,rows]);
  assert.deepEqual(validateDomainExpectation('sync-clear',e).after,rows);
});
check('replay makes no privacy changes',()=>{
  const e=expectation(cases[0]);e.scenario='REPLAY';e.branch='NO_WRITE';e.relation='UNCHANGED';e.after=e.before;
  assert.deepEqual(validateDomainExpectation('sync-clear',e).after,cases[0][1]);
});
check('unchanged arbitrary row is not silently supported',()=>{
  const e={...expectation(cases[0]),domain:'resource-state',selector:'sync_entities',
    relation:'UNCHANGED',before:{madeUp:1},after:{madeUp:1},branch:'UNSUPPORTED'};
  delete e.scope.eligible;
  assert.throws(()=>validateDomainExpectation('raw-ride',e),/ROW_EFFECT_CONTRACT_NOT_IMPLEMENTED/);
});
const root=path.resolve(__dirname,'../../artifacts/api-server/src'),sources={};
for(const [key,file]of Object.entries({app:'app.ts',index:'routes/index.ts',guard:'middlewares/garageAccess.ts',
  sync:'routes/sync.ts',ride:'routes/ride.ts',garage:'routes/garage.ts'}))
  sources[key]=fs.readFileSync(path.join(root,file),'utf8');
check('static binding still has no runtime authority',()=>assert.deepEqual(validateStaticBinding(sources),
  {status:'STATIC_BINDING_PASS',runtimeAuthorized:false,authenticatedTraversal:'BLOCKED'}));
console.log(`COMPLETE: ${count} continuation checks; pure only; native portions BLOCKED`);
