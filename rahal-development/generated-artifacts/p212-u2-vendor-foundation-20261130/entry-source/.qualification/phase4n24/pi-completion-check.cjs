const assert = require('node:assert/strict');
const { prepareCase } = require('./plan.cjs');
const { reconcileNativePI } = require('./native-boundary.cjs');
// Test-only authored specification; no imports of rule tables or receipt helpers.
const cases = [
  ['PI-01','RECEIPT_MATCH','COMMITTED','NO_RETURNING_ROW','equal','probe','COMMIT'],
  ['PI-02','OWN_INSERT_OR_PEER_RECEIPT','ROLLED_BACK','OWN_RETURNING_OR_PEER','equal','probe','ROLLBACK'],
  ['PI-03','RECEIPT_MISMATCH','COMMITTED','NO_RETURNING_ROW','different','probe','COMMIT'],
  ['PI-04','OWN_INSERT_OR_PEER_RECEIPT','ROLLED_BACK','OWN_RETURNING_OR_PEER','different','probe','ROLLBACK'],
  ['PI-05','PENDING_PROBE','PENDING','NOT_YET_RESOLVED','equal','probe','COMMIT'],
  ['PI-06','FRESH_FINAL_INSERT_OR_RECEIPT','PENDING','FRESH_FINAL_ONLY','equal','final','COMMIT'],
  ['PI-07','INDEPENDENT_MIXED_RESULTS','UNKNOWN','PER_WAITER','mixed','probe','COMMIT'],
  ['PI-08','PEER_COMMIT_THEN_RECEIPT','COMMITTED','COMMITTER_OWN_INSERT','equal','final','COMMIT'],
  ['PI-09','ROLLBACK_THEN_INDEPENDENT_CLAIMS','ROLLED_BACK','PER_WAITER','equal','probe','COMMIT'],
  ['PI-10','LOSS_THEN_SURVIVOR_RESULTS','UNKNOWN','SURVIVOR_OWN_INSERT_OR_RECEIPT','equal','probe','COMMIT'],
];
function input([caseId,primitiveOutcome,databaseTruth,insertOwnership,hashVariant,stage,terminal]) {
  const actors=['A','B','C'].map((actorId,i)=>({
    actorId,label:actorId,actorRole:i?'WAITER':'HOLDER',kind:i?'actual-route':'native-primitive',
    accountId:'owner',ownerId:'owner',motorcycleId:'bike',operationId:'op',receiptId:'op',ownershipEpoch:'epoch',
    requestHash:(hashVariant==='different'&&i>0)||(hashVariant==='mixed'&&i===1)?'other':'same',
    callback:'sync-mutate',transactionStage:i?stage:'holder',
    expected:{callerKnowledge:'UNKNOWN',databaseTruth:i?'PENDING':terminal==='COMMIT'?'COMMITTED':'ROLLED_BACK',
      command:i?'INSERT':terminal,commandOutcome:i?'PENDING':'CONFIRMED',connectionDisposition:'UNKNOWN',poolOwnership:'UNKNOWN'},
    expectedAccountingEvidence:['independent observation required'],stopConditions:['unverified source'],
  }));
  if(caseId==='PI-08')Object.assign(actors[1].expected,{command:'COMMIT',commandOutcome:'CONFIRMED',databaseTruth:'COMMITTED'});
  if(caseId==='PI-09')Object.assign(actors[1].expected,{command:'ROLLBACK',commandOutcome:'CONFIRMED',databaseTruth:'ROLLED_BACK'});
  return {caseId,actors,callback:'sync-mutate',stage,hashVariant,operationHashBranch:'present',reachability:'expected only',
    dataClass:'EXPECTED',observed:false,expectedHolder:'A',expectedWaiters:['B','C'],
    expectedNativePrimitive:'PENDING_UNIQUE_INSERT',primitiveStatus:'UNPROVEN',
    committingWaiter:'B',rollbackWaiters:['B'],maxRetainedFreshCommits:1,lossActor:'B',
    oracle:{caseId,primitive:'PENDING_UNIQUE_INSERT',primitiveOutcome,databaseTruth,insertOwnership,
      disposition:'INDEPENDENTLY_ACCOUNTED_UNKNOWN_STOPS',
      observationTypes:['WAIT_EDGE','INSERT_RESULT','RECEIPT_READ','TRANSACTION_END','LEASE_DISPOSITION'],
      allowedProofStates:['UNPROVEN','REQUIRES_NATIVE_VERIFICATION'],waitWitness:{holder:'A',waiters:['B','C']}}};
}
let count=0;
function check(name,fn){fn();console.log(`ok ${++count} - ${name}`);}
for(const sample of cases){
  check(`${sample[0]} expectation is never observation`,()=>{
    const plan=prepareCase(input(sample));
    assert.equal(plan.oracle.primitiveOutcome,sample[1]);assert.equal(plan.nativeProofVerified,false);
    const result=reconcileNativePI(plan,plan.actors.map(a=>({...a.expected,observed:true,proofStatus:'PROVEN'})));
    assert.equal(result.status,'BLOCKED');assert.equal(result.proofState,'UNPROVEN');
  });
  for(const field of ['caseId','primitive','primitiveOutcome','databaseTruth','disposition','observationTypes',
    'waitWitness','insertOwnership','allowedProofStates']){
    check(`${sample[0]} missing ${field}`,()=>{
      const d=input(sample);delete d.oracle[field];
      assert.throws(()=>prepareCase(d),new RegExp(`OWN_FIELD_REQUIRED:${field}`));
    });
  }
  check(`${sample[0]} wrong primitive result`,()=>{
    const d=input(sample);d.oracle.primitiveOutcome='NEW_FROM_NULL_PAYLOAD';
    assert.throws(()=>prepareCase(d),/ORACLE_OUTCOME/);
  });
  check(`${sample[0]} wrong actor witness`,()=>{
    const d=input(sample);d.oracle.waitWitness.holder='C';
    assert.throws(()=>prepareCase(d),/ORACLE_WAIT_WITNESS/);
  });
  check(`${sample[0]} wrong oracle case`,()=>{
    const d=input(sample);d.oracle.caseId=sample[0]==='PI-01'?'PI-02':'PI-01';
    assert.throws(()=>prepareCase(d),/ORACLE_CASE_MISMATCH/);
  });
  check(`${sample[0]} wrong callback`,()=>{
    const d=input(sample);d.callback='unknown';
    assert.throws(()=>prepareCase(d),/only five approved callbacks/);
  });
}
check('wrong equal-case hash',()=>{
  const d=input(cases[0]);d.actors[1].requestHash='wrong';
  assert.throws(()=>prepareCase(d),/hashVariant/);
});
console.log(`COMPLETE: ${count} PI expectation/boundary checks; observed reconciliation BLOCKED`);
