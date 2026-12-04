const assert=require('node:assert/strict');
const {validateIdentityReservation:v}=require('./identity-reservation.cjs');
const i={callback:'motorcycle-create',operationId:'op-A',privateId:'private-A',suppliedId:'private-A',existingBefore:false,
  attempts:[{publicId:'RAHAL-MC-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',reserved:true,inserted:true,existingAfter:false}]};
const a={dataClass:'EXPECTED',observed:false,callback:'motorcycle-create',operationId:'op-A',privateId:'private-A',result:'CREATED',
  retainedReservations:['RAHAL-MC-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'],createdPublicId:'RAHAL-MC-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'};
let n=0;function check(name,f){f();n++;console.log('PASS',name);}
check('public identity linked to successful reservation',()=>assert.deepEqual(v(i,a),{status:'EXPECTED_RESERVATION_RELATION_VALID',nativeProofVerified:false}));
for(const key of ['callback','operationId','privateId','createdPublicId','result'])check(`wrong ${key}`,()=>assert.throws(()=>v(i,{...a,[key]:'wrong'})));
check('missing reservation',()=>assert.throws(()=>v(i,{...a,retainedReservations:[]})));
check('duplicate reservation',()=>assert.throws(()=>v(i,{...a,retainedReservations:[...a.retainedReservations,...a.retainedReservations]})));
check('unreserved insert',()=>{const b=structuredClone(i);b.attempts[0].reserved=false;assert.throws(()=>v(b,a),/RESERVATION_REQUIRED/);});
check('fabricated generated private identity',()=>assert.throws(()=>v({...i,suppliedId:null},a),/GENERATED_PRIVATE_ID/));
check('supplied identity mismatch',()=>assert.throws(()=>v({...i,suppliedId:'other'},a),/SUPPLIED_ID/));
check('existing skips reservation',()=>assert.throws(()=>v({...i,existingBefore:true},a),/EXISTING_MUST_NOT_RESERVE/));
console.log(`COMPLETE: ${n} reservation relationship checks; pure only`);
