'use strict';
const c=require('../rows/core.cjs');
const fields=['id','ownerId','motorcycleId','objectPath','mimeType','declaredName','declaredSize','status','actualSize','detectedMimeType','checksum','providerGeneration','expiresAt','completedAt','consumedAt','createdAt'];
function validate(row){
 if(row===null)return;
 c.exact(row,fields);c.json(row);
 for(const key of ['id','ownerId','motorcycleId','objectPath','mimeType','status']){
  c.assert.equal(typeof row[key],'string');c.assert(!row[key].includes('\0'));
 }
 for(const key of ['declaredName','detectedMimeType','checksum','providerGeneration'])if(row[key]!==null){
  c.assert.equal(typeof row[key],'string');c.assert(!row[key].includes('\0'));
 }
 for(const key of ['declaredSize','actualSize'])if(row[key]!==null)c.assert(Number.isInteger(row[key])&&row[key]>0&&row[key]<=Number(9223372036854775807n),'CLAIM_BIGINT');
 c.assert(['PENDING','COMPLETED','CONSUMED','EXPIRED','REJECTED'].includes(row.status),'CLAIM_STATUS');
 c.assert(row.checksum===null||/^[A-Fa-f0-9]{64}$/.test(row.checksum),'CLAIM_CHECKSUM');
 for(const key of ['expiresAt','createdAt']){c.time(row[key]);c.assert.equal(new Date(row[key]).toISOString(),row[key]);}
 for(const key of ['consumedAt','completedAt'])if(row[key]!==null){c.time(row[key]);c.assert.equal(new Date(row[key]).toISOString(),row[key]);}
}
module.exports={validate};
