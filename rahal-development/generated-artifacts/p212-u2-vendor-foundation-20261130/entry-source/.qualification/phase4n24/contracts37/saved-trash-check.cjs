const assert=require('node:assert/strict');
const {validateTrashManifest:v}=require('./saved-trash.cjs');
const i={trash:{callback:'raw-ride',command:'DELETE_SAVED',ownerId:'A',ownershipEpoch:'epoch-A',motorcycleId:'bike-A',rideId:'ride-A',
  operationId:'delete-A',now:'2026-10-07T12:00:00.000Z',recordedAt:'2026-10-07T11:00:00.000Z',
  parent:{id:'bike-A',ownerId:'A',deletedAt:null},
  ride:{id:'ride-A',motorcycleId:'bike-A',startedAt:'2026-10-07T09:00:00.000Z',endedAt:'2026-10-07T10:00:00.000Z',deletedAt:null,purgeAt:null},deletionEvent:null},
  rideData:{distanceKm:'12.000',durationSeconds:3600},session:null,motorcycle:{id:'bike-A',currentMileage:'112.000'},prior:null,
  requestHash:'a'.repeat(64),publicationTime:'2026-10-07T12:00:00.001Z',
  relation:{dataClass:'EXPECTED',observed:false,callback:'raw-ride',command:'DELETE_SAVED',ownerId:'A',ownershipEpoch:'epoch-A',motorcycleId:'bike-A',rideId:'ride-A',operationId:'delete-A',
    domain:{dimension:'DOMAIN_EFFECT',operation:'UPDATE',deletedAt:'2026-10-07T11:00:00.000Z',purgeAt:'2026-10-14T11:00:00.000Z'},
    deletionEvent:{dimension:'DOMAIN_EFFECT',operation:'INSERT',after:{rideId:'ride-A',ownerId:'A',recordedAt:'2026-10-07T11:00:00.000Z'}},
    publicationRequired:true,receiptRequired:true,mileageDelta:0,historyWrites:0}};
const after={id:'ride-A',motorcycleId:'bike-A',startedAt:'2026-10-07T09:00:00.000Z',endedAt:'2026-10-07T10:00:00.000Z',deletedAt:'2026-10-07T11:00:00.000Z',purgeAt:'2026-10-14T11:00:00.000Z',distanceKm:'12.000',durationSeconds:3600};
const payload={id:'ride-A',motorcycleId:'bike-A',startedAt:'2026-10-07T09:00:00.000Z',endedAt:'2026-10-07T10:00:00.000Z',distanceKm:'12.000',durationSeconds:3600};
const a={dataClass:'EXPECTED',observed:false,callback:'raw-ride',operationId:'delete-A',ownerId:'A',ownershipEpoch:'epoch-A',
  ride:{before:{id:'ride-A',motorcycleId:'bike-A',startedAt:'2026-10-07T09:00:00.000Z',endedAt:'2026-10-07T10:00:00.000Z',deletedAt:null,purgeAt:null,distanceKm:'12.000',durationSeconds:3600},after},
  deletionEvent:{before:null,after:{rideId:'ride-A',ownerId:'A',recordedAt:'2026-10-07T11:00:00.000Z'}},
  syncEntity:{before:null,after:{ownerId:'A',entityType:'ride',entityId:'ride-A',revision:1,clearEpoch:0,deletedAt:'2026-10-07T12:00:00.000Z',payload,updatedAt:'2026-10-07T12:00:00.001Z'}},
  syncChange:{ownerId:'A',entityType:'ride',entityId:'ride-A',operation:'delete',revision:1,payload},
  receipt:{ownerId:'A',operationId:'delete-A',requestHash:'a'.repeat(64),response:{operationId:'delete-A',session:null,officialRide:after,motorcycle:{id:'bike-A',currentMileage:'112.000'}}}};
let n=0;function check(name,f){f();n++;console.log('PASS',name);}
check('literal delete domain/event/Y/receipt with distinct clocks',()=>assert.deepEqual(v(i,a),{dataClass:'EXPECTED',nativeProofVerified:false}));
for(const [name,edit] of [
  ['missing-ride',b=>b.ride=null],['missing-event',b=>b.deletionEvent=null],['missing-Y',b=>b.syncEntity=null],
  ['wrong-delete-time-in-Y',b=>b.syncEntity.after.deletedAt='2026-10-07T11:00:00.000Z'],
  ['wrong-receipt',b=>b.receipt.operationId='wrong'],['missing-receipt',b=>b.receipt=null],
  ['invented-mileage-write',b=>b.mileage={delta:12}],['invented-history',b=>b.history=[]],
  ['wrong-domain-correct-receipt',b=>b.ride.after.purgeAt='2026-10-15T11:00:00.000Z'],
])check(name,()=>{const b=JSON.parse(JSON.stringify(a));edit(b);if(name==='wrong-domain-correct-receipt')assert.deepEqual(b.receipt,a.receipt);assert.throws(()=>v(i,b));});
console.log(`COMPLETE: ${n} saved-trash physical checks; selected saved-delete branch`);
