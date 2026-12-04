const assert=require('node:assert/strict');
const {validateSyncChild:v}=require('./sync-child.cjs');
const input={callback:'sync-mutate',operationId:'op-A',requestHash:'a'.repeat(64),ownerId:'A',ownershipEpoch:'epoch-A',
  motorcycleId:'bike-A',entityType:'expense',entityId:'expense-A',operation:'upsert',clearEpoch:4,requestClearEpoch:4,
  expectedRevision:null,now:'2026-10-07T12:00:00.000Z',parent:{id:'bike-A',ownerId:'A',deletedAt:null},
  before:null,patch:{category:'repair',amount:25,mileage:100,description:'repair',occurredAt:'2026-10-07T12:00:00.000Z'},
  prior:null,attachmentClaim:null};
// Independently authored expected payload; never obtained from the implementation.
const payload={id:'expense-A',motorcycleId:'bike-A',category:'repair',amount:25,mileage:100,description:'repair',occurredAt:'2026-10-07T12:00:00.000Z'};
const actual={dataClass:'EXPECTED',observed:false,callback:'sync-mutate',operationId:'op-A',ownerId:'A',ownershipEpoch:'epoch-A',
  domain:[{dimension:'DOMAIN_EFFECT',identity:'expense-A',resource:'expenses',operation:'INSERT',before:null,after:payload}],
  publications:[
    {dimension:'PUBLICATION_EFFECT',identity:'expense-A',resource:'sync_entities',operation:'INSERT',before:null,
      after:{ownerId:'A',entityType:'expense',entityId:'expense-A',revision:1,clearEpoch:4,deletedAt:null,payload,updatedAt:'2026-10-07T12:00:00.000Z'}},
    {dimension:'PUBLICATION_EFFECT',identity:'expense-A',resource:'sync_changes',operation:'INSERT',before:null,
      after:{ownerId:'A',entityType:'expense',entityId:'expense-A',operation:'upsert',revision:1,payload}}],
  receipt:{dimension:'RECEIPT_EFFECT',ownerId:'A',operationId:'op-A',requestHash:'a'.repeat(64),
    response:{operationId:'op-A',entity:{id:'expense-A',motorcycleId:'bike-A',category:'repair',amount:25,mileage:100,description:'repair',occurredAt:'2026-10-07T12:00:00.000Z'},revision:1}}};
let count=0;
function check(name,fn){fn();count++;console.log('PASS',name);}
check('literal expense insert / domain / two publications / receipt',()=>assert.deepEqual(v(input,actual),{status:'EXPECTED_SYNC_CHILD_RELATION_VALID',nativeProofVerified:false}));
const attacks={
  'missing-child':a=>a.domain=[],
  'wrong-child':a=>a.domain[0].after.id='wrong',
  'wrong-parent':a=>a.domain[0].after.motorcycleId='wrong',
  'duplicate-child':a=>a.domain.push(structuredClone(a.domain[0])),
  'missing-Y':a=>a.publications.pop(),
  'duplicate-Y':a=>a.publications.push(structuredClone(a.publications[0])),
  'fabricated-Y':a=>a.publications[0].after.entityId='wrong',
  'publication-with-wrong-domain':a=>a.domain[0].after.amount=26,
  'receipt-without-domain':a=>a.domain=[],
  'domain-without-receipt':a=>a.receipt=null,
  'wrong-receipt-op':a=>a.receipt.operationId='other',
  'wrong-receipt-owner':a=>a.receipt.ownerId='other',
  'wrong-receipt-hash':a=>a.receipt.requestHash='b'.repeat(64),
  'duplicate-receipt':a=>a.receipt=[a.receipt,a.receipt],
  'wrong-operation':a=>a.operationId='other',
  'wrong-callback':a=>a.callback='sync-clear',
  'wrong-owner':a=>a.ownerId='other',
  'wrong-epoch':a=>a.ownershipEpoch='other',
  'wrong-resource':a=>a.domain[0].resource='parts',
  'history-substitution':a=>a.domain[0].resource='motorcycle_history_events',
  'audit-substitution':a=>a.domain[0].resource='audit_logs',
  'Health-substitution':a=>a.domain[0].resource='health_snapshots',
  'publication-substitution':a=>a.domain[0].dimension='PUBLICATION_EFFECT',
  'receipt-substitution':a=>a.publications[0].dimension='RECEIPT_EFFECT',
  'extra-effect':a=>a.domain.push({dimension:'DOMAIN_EFFECT',identity:'fake',resource:'parts',operation:'INSERT',before:null,after:{}}),
};
for(const [name,attack] of Object.entries(attacks))check(name,()=>{
  // Break aliases between literal domain/Y/receipt payloads before attacking.
  const a=JSON.parse(JSON.stringify(actual));attack(a);
  if(name==='publication-with-wrong-domain'){
    assert.deepEqual(a.publications,actual.publications);assert.deepEqual(a.receipt,actual.receipt);
  }
  assert.throws(()=>v(input,a));
});
for(const [name,edit] of [
  ['unknown-child-type',i=>i.entityType='history-event'],
  ['wrong-parent-owner',i=>i.parent.ownerId='B'],
  ['wrong-parent-id',i=>i.parent.id='wrong'],
  ['stale-clear-epoch',i=>i.requestClearEpoch=3],
  ['coercion',i=>i.patch.amount='25'],
  ['unknown-child-field',i=>i.patch.health=100],
  ['inherited-child',i=>i.patch=Object.create(i.patch)],
])check(name,()=>{const i=structuredClone(input);edit(i);assert.throws(()=>v(i,actual));});
console.log(`COMPLETE: ${count} sync-child relationship checks; pure only; other branches unqualified`);
