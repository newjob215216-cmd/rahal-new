const assert=require('node:assert/strict');
const {validateSyncChild:v}=require('./sync-child.cjs');
const input={callback:'sync-mutate',operationId:'update-A',requestHash:'a'.repeat(64),ownerId:'A',ownershipEpoch:'epoch-A',
  motorcycleId:'bike-A',entityType:'expense',entityId:'expense-A',operation:'upsert',clearEpoch:4,requestClearEpoch:4,
  expectedRevision:2,now:'2026-10-07T12:00:00.000Z',parent:{id:'bike-A',ownerId:'A',deletedAt:null},
  before:{id:'expense-A',motorcycleId:'bike-A',values:{category:'repair',amount:25},maintenanceMarkers:null},patch:{amount:30},
  prior:{ownerId:'A',entityType:'expense',entityId:'expense-A',revision:2,clearEpoch:1,deletedAt:null,
    payload:{id:'expense-A',motorcycleId:'bike-A',category:'repair',amount:25},updatedAt:'2026-10-06T12:00:00.000Z'},
  attachmentClaim:null};
// These values are independent literals, not generated from input or the validator.
const expected={dataClass:'EXPECTED',observed:false,callback:'sync-mutate',operationId:'update-A',ownerId:'A',ownershipEpoch:'epoch-A',
  domain:[{dimension:'DOMAIN_EFFECT',identity:'expense-A',resource:'expenses',operation:'UPDATE',
    before:{id:'expense-A',motorcycleId:'bike-A',category:'repair',amount:25},
    after:{id:'expense-A',motorcycleId:'bike-A',category:'repair',amount:30}}],
  publications:[
    {dimension:'PUBLICATION_EFFECT',identity:'expense-A',resource:'sync_entities',operation:'UPDATE',
      before:{ownerId:'A',entityType:'expense',entityId:'expense-A',revision:2,clearEpoch:1,deletedAt:null,
        payload:{id:'expense-A',motorcycleId:'bike-A',category:'repair',amount:25},updatedAt:'2026-10-06T12:00:00.000Z'},
      after:{ownerId:'A',entityType:'expense',entityId:'expense-A',revision:3,clearEpoch:1,deletedAt:null,
        payload:{id:'expense-A',motorcycleId:'bike-A',category:'repair',amount:30},updatedAt:'2026-10-07T12:00:00.000Z'}},
    {dimension:'PUBLICATION_EFFECT',identity:'expense-A',resource:'sync_changes',operation:'INSERT',before:null,
      after:{ownerId:'A',entityType:'expense',entityId:'expense-A',operation:'upsert',revision:3,
        payload:{id:'expense-A',motorcycleId:'bike-A',category:'repair',amount:30}}}],
  receipt:{dimension:'RECEIPT_EFFECT',ownerId:'A',operationId:'update-A',requestHash:'a'.repeat(64),
    response:{operationId:'update-A',entity:{id:'expense-A',motorcycleId:'bike-A',category:'repair',amount:30},revision:3}}};
const deleted={dataClass:'EXPECTED',observed:false,callback:'sync-mutate',operationId:'update-A',ownerId:'A',ownershipEpoch:'epoch-A',
  domain:[{dimension:'DOMAIN_EFFECT',identity:'expense-A',resource:'expenses',operation:'DELETE',
    before:{id:'expense-A',motorcycleId:'bike-A',category:'repair',amount:25},after:null}],
  publications:[
    {dimension:'PUBLICATION_EFFECT',identity:'expense-A',resource:'sync_entities',operation:'UPDATE',
      before:{ownerId:'A',entityType:'expense',entityId:'expense-A',revision:2,clearEpoch:1,deletedAt:null,
        payload:{id:'expense-A',motorcycleId:'bike-A',category:'repair',amount:25},updatedAt:'2026-10-06T12:00:00.000Z'},
      after:{ownerId:'A',entityType:'expense',entityId:'expense-A',revision:3,clearEpoch:1,deletedAt:'2026-10-07T12:00:00.000Z',
        payload:{id:'expense-A',motorcycleId:'bike-A',category:'repair',amount:25},updatedAt:'2026-10-07T12:00:00.000Z'}},
    {dimension:'PUBLICATION_EFFECT',identity:'expense-A',resource:'sync_changes',operation:'INSERT',before:null,
      after:{ownerId:'A',entityType:'expense',entityId:'expense-A',operation:'delete',revision:3,
        payload:{id:'expense-A',motorcycleId:'bike-A',category:'repair',amount:25}}}],
  receipt:{dimension:'RECEIPT_EFFECT',ownerId:'A',operationId:'update-A',requestHash:'a'.repeat(64),
    response:{operationId:'update-A',entity:{id:'expense-A',motorcycleId:'bike-A',category:'repair',amount:25},revision:3}}};
let n=0;function check(name,f){f();n++;console.log('PASS',name);}
for(const [name,i,a] of [['update',input,expected],['delete',{...input,operation:'delete',patch:{}},deleted]]){
  check(`${name}/literal`,()=>assert.deepEqual(v(i,a),{status:'EXPECTED_SYNC_CHILD_RELATION_VALID',nativeProofVerified:false}));
  for(const [label,edit] of [
    ['missing-child',b=>b.domain=[]],['missing-Y',b=>b.publications=[]],['missing-receipt',b=>b.receipt=null],
    ['wrong-epoch-update',b=>b.publications[0].after.clearEpoch=4],
    ['wrong-revision',b=>b.receipt.response.revision=2],
    ['wrong-owner',b=>b.ownerId='B'],
    ['duplicate-domain',b=>b.domain.push(structuredClone(b.domain[0]))],
    ['delete-update-inversion',b=>b.domain[0].operation=name==='delete'?'UPDATE':'DELETE'],
  ])check(`${name}/${label}`,()=>{const b=JSON.parse(JSON.stringify(a));edit(b);assert.throws(()=>v(i,b));});
  for(const [label,edit] of [
    ['wrong-child-parent',b=>b.before.motorcycleId='bike-B'],
    ['wrong-child',b=>b.before.id='expense-B'],
    ['stale-request',b=>b.expectedRevision=1],
    ['deleted-Y',b=>b.prior.deletedAt='2026-10-06T12:00:00.000Z'],
    ['missing-prior',b=>b.prior=null],
  ])check(`${name}/${label}`,()=>{const b=structuredClone(i);edit(b);assert.throws(()=>v(b,a));});
}
for(const marker of ['maintenanceRuleKey','maintenanceEventKey','completionOperationId']){
  check(`immutable-derived-from-${marker}`,()=>{
    const i=structuredClone(input);i.entityType='maintenance-record';i.patch={};
    i.before.values={};i.before.maintenanceMarkers={maintenanceRuleKey:null,maintenanceEventKey:null,completionOperationId:null};
    i.before.maintenanceMarkers[marker]='existing-marker';
    assert.throws(()=>v(i,expected),/IMMUTABLE_CHILD/);
  });
}
console.log(`COMPLETE: ${n} child update/delete checks; canonical expense rows and immutable-marker guards`);
