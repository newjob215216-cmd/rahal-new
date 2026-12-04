const assert=require('node:assert/strict');
const {validateMotorcycleDelete:v}=require('./motorcycle-delete.cjs');
const i={callback:'sync-mutate',operationId:'delete-A',ownerId:'A',ownershipEpoch:'epoch-A',requestHash:'a'.repeat(64),entityId:'bike-A',
  clearEpoch:4,now:'2026-10-07T12:00:00.000Z',sqlNow:'2026-10-07T11:59:59.000Z',
  before:{id:'bike-A',ownerId:'A',revision:2,deletedAt:null,purgeAt:null,updatedAt:'2026-10-06T12:00:00.000Z'},prior:null,
  privacy:{passport:[{id:'share-A',motorcycleId:'bike-A',revokedAt:null,updatedAt:'2026-10-06T12:00:00.000Z'}],sale:[],transfer:[],
    evidence:[{id:'evidence-A',motorcycleId:'bike-A'}]}};
const payload={id:'bike-A',ownerId:'A',revision:3,deletedAt:'2026-10-07T12:00:00.000Z',purgeAt:'2026-11-06T12:00:00.000Z',updatedAt:'2026-10-07T12:00:00.000Z'};
const a={dataClass:'EXPECTED',observed:false,callback:'sync-mutate',operationId:'delete-A',ownerId:'A',ownershipEpoch:'epoch-A',
  motorcycle:{before:{id:'bike-A',ownerId:'A',revision:2,deletedAt:null,purgeAt:null,updatedAt:'2026-10-06T12:00:00.000Z'},after:payload},
  privacy:{passport:[{before:{id:'share-A',motorcycleId:'bike-A',revokedAt:null,updatedAt:'2026-10-06T12:00:00.000Z'},
    after:{id:'share-A',motorcycleId:'bike-A',revokedAt:'2026-10-07T11:59:59.000Z',updatedAt:'2026-10-07T11:59:59.000Z'}}],sale:[],transfer:[],evidence:[]},
  syncEntity:{before:null,after:{ownerId:'A',entityType:'motorcycle',entityId:'bike-A',revision:3,clearEpoch:4,deletedAt:'2026-10-07T12:00:00.000Z',payload,updatedAt:'2026-10-07T12:00:00.000Z'}},
  syncChange:{ownerId:'A',entityType:'motorcycle',entityId:'bike-A',operation:'delete',revision:3,payload},
  receipt:{ownerId:'A',operationId:'delete-A',requestHash:'a'.repeat(64),response:{operationId:'delete-A',entity:payload,revision:3}}};
let n=0;function check(name,f){f();n++;console.log('PASS',name);}
check('literal tombstone/privacy/Y/receipt',()=>assert.deepEqual(v(i,a),{dataClass:'EXPECTED',nativeProofVerified:false}));
const attacks={
  cascade:b=>b.childDeletes=[{id:'ride-A'}],
  'evidence-unlink':b=>b.privacy.evidence=[{before:{id:'evidence-A',motorcycleId:'bike-A'},after:null}],
  'missing-domain':b=>b.motorcycle=null,'missing-privacy':b=>b.privacy.passport=[],
  'missing-Y':b=>b.syncEntity=null,'missing-change':b=>b.syncChange=null,
  'missing-receipt':b=>b.receipt=null,'wrong-operation':b=>b.operationId='delete-B',
  'wrong-epoch':b=>b.ownershipEpoch='epoch-B','wrong-owner':b=>b.ownerId='B',
  'wrong-domain-correct-Y':b=>b.motorcycle.after.revision=4,
  'history-substitution':b=>b.history=b.motorcycle,
};
for(const [name,edit] of Object.entries(attacks))check(name,()=>{const b=JSON.parse(JSON.stringify(a));edit(b);
  if(name==='wrong-domain-correct-Y'){assert.deepEqual(b.syncEntity,a.syncEntity);assert.deepEqual(b.receipt,a.receipt);}
  assert.throws(()=>v(i,b));});
console.log(`COMPLETE: ${n} motorcycle-delete manifest checks; selected row projection, no cascade`);
