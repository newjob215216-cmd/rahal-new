'use strict';
const {c,clone}=require('./common.cjs');
// A pure transcript of the source helper's SELECT/RETURNING boundaries.
// Outcomes are EXPECTED inputs, never a claim of observed insertion.
function insert(i,e,values,ownershipId){
 const b=i.baseline;
 if(b.existingPrivate){
  c.assert.equal(b.existingPrivate.id,i.command.entityId);
  c.assert.equal(b.attempts.length,0);
  return clone(b.existingPrivate);
 }
 c.assert(b.attempts.length>0&&b.attempts.length<=5,'IDENTITY_ATTEMPTS');
 for(const [index,attempt]of b.attempts.entries()){
  c.exact(attempt,['publicId','origin','operationId','reservation','insert','existing','ownershipInserted']);
  c.assert.equal(attempt.origin,'EXPECTED_SERVER_GENERATION');
  c.assert.equal(attempt.operationId,i.command.operationId,'IDENTITY_OPERATION');
  c.assert(/^RAHAL-MC-[A-F0-9]{32}$/.test(attempt.publicId),'PUBLIC_ID');
  c.assert(['CONFLICT','INSERTED'].includes(attempt.reservation));
  e.generated.push({key:'public:'+index,value:attempt.publicId});
  if(attempt.reservation==='CONFLICT'){c.assert.equal(attempt.insert,null);c.assert.equal(attempt.existing,null);continue;}
  e.domain.push({table:'motorcycle_identity_reservations',operation:'INSERT',before:null,after:{rahalMotorcycleId:attempt.publicId,createdAt:i.captures.sqlNow}});
  c.assert(['INSERTED','CONFLICT'].includes(attempt.insert));
  if(attempt.insert==='INSERTED'){
   c.assert.equal(index,b.attempts.length-1,'UNREACHED_ATTEMPT');c.assert.equal(attempt.existing,null);
   const row={...values,rahalMotorcycleId:attempt.publicId};
   e.domain.push({table:'motorcycles',operation:'INSERT',before:null,after:clone(row)});
   c.assert(typeof attempt.ownershipInserted==='boolean');
   const id=ownershipId();
   if(attempt.ownershipInserted)e.domain.push({table:'motorcycle_ownerships',operation:'INSERT',before:null,after:{id,motorcycleId:row.id,ownerId:row.ownerId,status:'CURRENT',startedAt:i.captures.sqlNow,endedAt:null,createdAt:i.captures.sqlNow,updatedAt:i.captures.sqlNow}});
   return row;
  }
  if(attempt.existing){
   c.assert.equal(attempt.existing.id,i.command.entityId);c.assert.equal(index,b.attempts.length-1,'UNREACHED_ATTEMPT');
   return clone(attempt.existing);
  }
 }
 c.assert.equal(b.attempts.length,5,'INCOMPLETE_IDENTITY_TRANSCRIPT');
 return null;
}
module.exports={insert};
