const assert=require('node:assert/strict');
const {validateSavedTrash:v}=require('./saved-trash.cjs');
const input={callback:'raw-ride',command:'DELETE_SAVED',ownerId:'A',ownershipEpoch:'epoch-A',motorcycleId:'bike-A',rideId:'ride-A',
  operationId:'op-A',now:'2026-10-07T12:00:00.000Z',recordedAt:'2026-10-07T11:00:00.000Z',
  ride:{id:'ride-A',motorcycleId:'bike-A',startedAt:'2026-10-07T09:00:00.000Z',endedAt:'2026-10-07T10:00:00.000Z',deletedAt:null,purgeAt:null},
  deletionEvent:null,parent:{id:'bike-A',ownerId:'A',deletedAt:null}};
const deleted={dataClass:'EXPECTED',observed:false,callback:'raw-ride',command:'DELETE_SAVED',ownerId:'A',ownershipEpoch:'epoch-A',
  motorcycleId:'bike-A',rideId:'ride-A',operationId:'op-A',
  domain:{dimension:'DOMAIN_EFFECT',operation:'UPDATE',deletedAt:'2026-10-07T11:00:00.000Z',purgeAt:'2026-10-14T11:00:00.000Z'},
  deletionEvent:{dimension:'DOMAIN_EFFECT',operation:'INSERT',after:{rideId:'ride-A',ownerId:'A',recordedAt:'2026-10-07T11:00:00.000Z'}},
  publicationRequired:true,receiptRequired:true,mileageDelta:0,historyWrites:0};
const restored={dataClass:'EXPECTED',observed:false,callback:'raw-ride',command:'RESTORE_SAVED',ownerId:'A',ownershipEpoch:'epoch-A',
  motorcycleId:'bike-A',rideId:'ride-A',operationId:'op-B',
  domain:{dimension:'DOMAIN_EFFECT',operation:'UPDATE',deletedAt:null,purgeAt:null},
  deletionEvent:{dimension:'DOMAIN_EFFECT',operation:'DELETE',after:null},
  publicationRequired:true,receiptRequired:true,mileageDelta:0,historyWrites:0};
const restoreInput={callback:'raw-ride',command:'RESTORE_SAVED',ownerId:'A',ownershipEpoch:'epoch-A',motorcycleId:'bike-A',rideId:'ride-A',
  operationId:'op-B',now:'2026-10-08T12:00:00.000Z',recordedAt:'2026-10-08T11:00:00.000Z',
  ride:{id:'ride-A',motorcycleId:'bike-A',startedAt:'2026-10-07T09:00:00.000Z',endedAt:'2026-10-07T10:00:00.000Z',
    deletedAt:'2026-10-07T11:00:00.000Z',purgeAt:'2026-10-14T11:00:00.000Z'},
  deletionEvent:{rideId:'ride-A',ownerId:'A',recordedAt:'2026-10-07T11:00:00.000Z'},
  parent:{id:'bike-A',ownerId:'A',deletedAt:null}};
let count=0;
function check(name,fn){fn();count++;console.log('PASS',name);}
for(const [name,i,a] of [['delete',input,deleted],['restore',restoreInput,restored]]){
  check(name,()=>assert.deepEqual(v(i,a),{status:'EXPECTED_TRASH_RELATION_VALID',nativeProofVerified:false}));
  for(const field of ['callback','command','ownerId','ownershipEpoch','motorcycleId','rideId','operationId'])
    check(`${name}/wrong-${field}`,()=>{const b=structuredClone(a);b[field]='wrong';assert.throws(()=>v(i,b));});
  for(const field of ['mileageDelta','historyWrites'])
    check(`${name}/invented-${field}`,()=>{const b=structuredClone(a);b[field]=1;assert.throws(()=>v(i,b));});
  for(const field of ['domain','deletionEvent'])
    check(`${name}/publication-substitution-${field}`,()=>{const b=structuredClone(a);b[field].dimension='PUBLICATION_EFFECT';assert.throws(()=>v(i,b));});
  check(`${name}/missing`,()=>{const b=structuredClone(a);delete b.domain;assert.throws(()=>v(i,b));});
  check(`${name}/extra-receipt`,()=>assert.throws(()=>v(i,{...a,receipt:{}})));
}
check('restore/nondeleted',()=>assert.throws(()=>v({...input,command:'RESTORE_SAVED'},restored),/NOT_IN_TRASH/));
check('delete/preceding-end',()=>assert.throws(()=>v({...input,recordedAt:'2026-10-07T08:00:00.000Z'},deleted),/DELETE_BEFORE_RIDE/));
check('restore/window-exclusive',()=>assert.throws(()=>v({...restoreInput,recordedAt:'2026-10-14T11:00:00.000Z'},restored),/RESTORE_WINDOW/));
check('restore/not-delete-inverse',()=>assert.throws(()=>v(restoreInput,deleted)));
check('restore/actual-parent-owner',()=>assert.throws(()=>v({...restoreInput,parent:{id:'bike-A',ownerId:'B',deletedAt:null}},restored),/PARENT_OWNER/));
const duplicateExpected={dataClass:'EXPECTED',observed:false,callback:'raw-ride',command:'DELETE_SAVED',ownerId:'A',ownershipEpoch:'epoch-A',
  motorcycleId:'bike-A',rideId:'ride-A',operationId:'op-B',
  domain:{dimension:'DOMAIN_EFFECT',operation:'NONE',deletedAt:'2026-10-07T11:00:00.000Z',purgeAt:'2026-10-14T11:00:00.000Z'},
  deletionEvent:{dimension:'DOMAIN_EFFECT',operation:'NONE',after:{rideId:'ride-A',ownerId:'A',recordedAt:'2026-10-07T11:00:00.000Z'}},
  publicationRequired:false,receiptRequired:true,mileageDelta:0,historyWrites:0};
check('duplicate delete keeps original deadline and creates no Y',()=>assert.deepEqual(v({...restoreInput,command:'DELETE_SAVED'},duplicateExpected),
  {status:'EXPECTED_TRASH_RELATION_VALID',nativeProofVerified:false}));
check('duplicate delete cannot reset deadline',()=>assert.throws(()=>v({...restoreInput,command:'DELETE_SAVED'},
  {...duplicateExpected,domain:{dimension:'DOMAIN_EFFECT',operation:'UPDATE',deletedAt:'2026-10-08T12:00:00.000Z',purgeAt:'2026-10-15T12:00:00.000Z'}})));
console.log(`COMPLETE: ${count} saved-trash relation checks; pure only; full callback contract incomplete`);
