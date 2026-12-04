const c=require('../rows/core.cjs');
function validateIdentityReservation(i,actual){
  c.exact(i,['callback','operationId','privateId','suppliedId','existingBefore','attempts']);
  c.assert(['motorcycle-create','sync-mutate'].includes(i.callback),'IDENTITY_CALLBACK');
  c.text(i.operationId);c.text(i.privateId);
  if(i.callback==='sync-mutate')c.assert.equal(i.suppliedId,i.privateId,'SYNC_ID_IS_SUPPLIED');
  if(i.suppliedId!==null)c.assert.equal(i.privateId,i.suppliedId,'SUPPLIED_ID');
  else c.assert(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(i.privateId),'GENERATED_PRIVATE_ID');
  c.assert(typeof i.existingBefore==='boolean');
  c.assert(Array.isArray(i.attempts)&&i.attempts.length<=5,'ATTEMPT_BOUND');
  const reservations=[];let result=i.existingBefore?'EXISTING':null,publicId=null;
  if(i.existingBefore)c.assert.equal(i.attempts.length,0,'EXISTING_MUST_NOT_RESERVE');
  for(const a of i.attempts){
    c.assert.equal(result,null,'ATTEMPT_AFTER_RESULT');
    c.exact(a,['publicId','reserved','inserted','existingAfter']);
    c.assert(/^RAHAL-MC-[A-F0-9]{32}$/.test(a.publicId),'GENERATED_PUBLIC_ID');
    for(const k of ['reserved','inserted','existingAfter'])c.assert(typeof a[k]==='boolean','ATTEMPT_BOOLEAN');
    if(!a.reserved){c.assert(!a.inserted&&!a.existingAfter,'RESERVATION_REQUIRED');continue;}
    c.assert(!reservations.includes(a.publicId),'DUPLICATE_RESERVATION');
    reservations.push(a.publicId);
    if(a.inserted){c.assert(!a.existingAfter,'INSERT_CONFLICT');result='CREATED';publicId=a.publicId;}
    else if(a.existingAfter)result='EXISTING';
  }
  if(result===null){c.assert.equal(i.attempts.length,5,'INCOMPLETE_ATTEMPTS');result='ROLLBACK_COLLISION';}
  c.exact(actual,['dataClass','observed','callback','operationId','privateId','result','retainedReservations','createdPublicId']);
  c.json(actual);
  c.assert.deepEqual(actual,{dataClass:'EXPECTED',observed:false,callback:i.callback,operationId:i.operationId,
    privateId:i.privateId,result,retainedReservations:result==='ROLLBACK_COLLISION'?[]:reservations,createdPublicId:publicId},'RESERVATION_EFFECT');
  return {status:'EXPECTED_RESERVATION_RELATION_VALID',nativeProofVerified:false};
}
module.exports={validateIdentityReservation};
