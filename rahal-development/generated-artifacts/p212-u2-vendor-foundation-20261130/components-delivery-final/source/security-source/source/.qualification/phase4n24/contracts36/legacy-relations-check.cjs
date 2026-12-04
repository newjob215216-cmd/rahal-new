const assert=require('node:assert/strict');
const {validateLegacyRelations:v}=require('./legacy-relations.cjs');
const prepared={id:'ride-A',motorcycleId:'bike-A',clientRequestId:'client-A',startedAt:'2026-10-07T10:00:00.000Z',endedAt:'2026-10-07T11:00:00.000Z',
  distanceKm:12,durationSeconds:3600,averageSpeedKmh:12,maxSpeedKmh:20,route:[],startLocation:null,endLocation:null,syncStatus:'synced'};
const input={callback:'legacy-ride-create',ownerId:'A',ownershipEpoch:'epoch-A',operationId:'op-A',requestHash:'a'.repeat(64),
  preparedRide:prepared,existingRide:null,motorcycle:{id:'bike-A',ownerId:'A',currentMileage:100,revision:2},
  rideY:null,motorcycleY:null,now:'2026-10-07T12:00:00.000Z'};
const saved={id:'ride-A',motorcycleId:'bike-A',clientRequestId:'client-A',startedAt:'2026-10-07T10:00:00.000Z',endedAt:'2026-10-07T11:00:00.000Z',
  distanceKm:12,durationSeconds:3600,averageSpeedKmh:12,maxSpeedKmh:20,route:[],startLocation:null,endLocation:null,syncStatus:'synced'};
const bike={id:'bike-A',ownerId:'A',currentMileage:112,revision:3};
const expected={dataClass:'EXPECTED',observed:false,callback:'legacy-ride-create',operationId:'op-A',ownerId:'A',ownershipEpoch:'epoch-A',
  domain:[
    {dimension:'DOMAIN_EFFECT',identity:'ride-A',resource:'rides',operation:'INSERT',before:null,after:saved},
    {dimension:'DOMAIN_EFFECT',identity:'bike-A',resource:'motorcycles',operation:'UPDATE',before:{id:'bike-A',ownerId:'A',currentMileage:100,revision:2},after:bike}],
  publications:[
    {dimension:'PUBLICATION_EFFECT',identity:'ride-A',resource:'sync_entities',operation:'INSERT',before:null,
      after:{ownerId:'A',entityType:'ride',entityId:'ride-A',revision:1,clearEpoch:0,deletedAt:null,payload:saved,updatedAt:'2026-10-07T12:00:00.000Z'}},
    {dimension:'PUBLICATION_EFFECT',identity:'ride-A',resource:'sync_changes',operation:'INSERT',before:null,
      after:{ownerId:'A',entityType:'ride',entityId:'ride-A',operation:'upsert',revision:1,payload:saved}},
    {dimension:'PUBLICATION_EFFECT',identity:'bike-A',resource:'sync_entities',operation:'INSERT',before:null,
      after:{ownerId:'A',entityType:'motorcycle',entityId:'bike-A',revision:3,clearEpoch:0,deletedAt:null,payload:bike,updatedAt:'2026-10-07T12:00:00.000Z'}},
    {dimension:'PUBLICATION_EFFECT',identity:'bike-A',resource:'sync_changes',operation:'INSERT',before:null,
      after:{ownerId:'A',entityType:'motorcycle',entityId:'bike-A',operation:'upsert',revision:3,payload:bike}}],
  receipt:{dimension:'RECEIPT_EFFECT',ownerId:'A',operationId:'ride-create:op-A',requestHash:'a'.repeat(64),response:{row:saved,duplicate:false}}};
let n=0;function check(name,fn){fn();n++;console.log('PASS',name);}
check('literal coupled legacy insertion',()=>assert.deepEqual(v(input,expected),{status:'EXPECTED_LEGACY_RELATIONS_VALID',nativeProofVerified:false}));
const changes={
  'wrong mileage with correct receipt':a=>a.domain[1].after.currentMileage=124,
  'missing ride with correct Y':a=>a.domain.shift(),
  'missing Y with correct ride':a=>a.publications=[],
  'duplicate mutation':a=>a.domain.push(structuredClone(a.domain[0])),
  'wrong receipt':a=>a.receipt.operationId='op-A',
  'wrong hash':a=>a.receipt.requestHash='b'.repeat(64),
  'missing receipt':a=>a.receipt=null,
  'duplicate publication':a=>a.publications.push(structuredClone(a.publications[0])),
  'wrong epoch':a=>a.ownershipEpoch='epoch-B',
  'wrong owner':a=>a.ownerId='B',
  'wrong operation':a=>a.operationId='other',
  'cross callback':a=>a.callback='raw-ride',
  'invented history':a=>a.domain[0].resource='motorcycle_history_events',
};
for(const [name,edit] of Object.entries(changes))check(name,()=>{
  const a=JSON.parse(JSON.stringify(expected));edit(a);
  if(name==='wrong mileage with correct receipt'){
    assert.deepEqual(a.receipt,expected.receipt);assert.deepEqual(a.publications,expected.publications);
  }
  assert.throws(()=>v(input,a));
});
const duplicate={dataClass:'EXPECTED',observed:false,callback:'legacy-ride-create',operationId:'op-A',ownerId:'A',ownershipEpoch:'epoch-A',
  domain:[],publications:[],receipt:{dimension:'RECEIPT_EFFECT',ownerId:'A',operationId:'ride-create:op-A',requestHash:'a'.repeat(64),response:{row:saved,duplicate:true}}};
check('literal domain duplicate has no writes or Y',()=>assert.deepEqual(v({...input,existingRide:prepared},duplicate),{status:'EXPECTED_LEGACY_RELATIONS_VALID',nativeProofVerified:false}));
check('duplicate cannot increment mileage',()=>assert.throws(()=>v({...input,existingRide:prepared},{...duplicate,domain:[expected.domain[1]]})));
console.log(`COMPLETE: ${n} legacy domain/publication/receipt checks; pure only`);
