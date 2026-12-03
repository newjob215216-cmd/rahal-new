'use strict';
const v=require('./vectors.cjs'),clear=require('./clear-vectors.cjs');
function captured(){
 const p=clear.overlap();
 p.i.fresh.captures={changes:[{cursor:901,createdAt:'2026-10-08T09:59:58.000Z'},{cursor:905,createdAt:'2026-10-08T09:59:58.000Z'}],receiptCreatedAt:'2026-10-08T09:59:58.000Z',ownerUpdatedAt:'2026-01-01T00:00:00.000Z'};
 const e=p.a.effects[0];
 e.syncChanges[0].cursor=901;e.syncChanges[0].createdAt='2026-10-08T09:59:58.000Z';
 e.syncChanges[1].cursor=905;e.syncChanges[1].createdAt='2026-10-08T09:59:58.000Z';
 e.receipt.status='applied';e.receipt.createdAt='2026-10-08T09:59:58.000Z';
 e.ownerState.before.updatedAt='2026-01-01T00:00:00.000Z';return p;
}
function failure(callback,termination,error){
 const i={callback,ownerId:'owner',body:{operationId:'op'},receipt:null,fresh:{boundary:'TRANSACTION_FAILURE',termination,error}};
 const a={dataClass:'EXPECTED',nativeProofVerified:false,callback,ownerId:'owner',operationId:'op',branch:termination,effects:termination==='ROLLBACK_CONFIRMED'?[]:null,response:null};
 const literals={
  'sync-clear/STORAGE':'{"status":503,"body":{"error":"Storage unavailable"}}',
  'sync-clear/HASH':'{"status":409,"body":{"error":"Operation ID hash mismatch","code":"IDEMPOTENCY_HASH_MISMATCH"}}',
  'sync-mutate/STORAGE':'{"status":503,"body":{"error":"Storage unavailable"}}',
  'sync-mutate/HASH':'{"status":409,"body":{"error":"Operation ID was already used with a different request","code":"IDEMPOTENCY_HASH_MISMATCH"}}',
 };
 a.response=JSON.parse(literals[callback+'/'+error]);return {i,a};
}
function privacyBaseline(){
 const p=clear.privacy();
 p.i.fresh.privacy.passport[0].revokedAt='2025-01-01T00:00:00.000Z';
 p.a.effects[0].privacy.passport[0].before.revokedAt='2025-01-01T00:00:00.000Z';
 p.a.effects[0].privacy.passport[0].after.revokedAt='2025-01-01T00:00:00.000Z';
 p.i.fresh.privacy.transfer[0].revokedAt='2025-02-01T00:00:00.000Z';
 p.a.effects[0].privacy.transfer[0].before.revokedAt='2025-02-01T00:00:00.000Z';
 p.a.effects[0].privacy.transfer[0].after.revokedAt='2025-02-01T00:00:00.000Z';
 p.i.fresh.privacy.sale.push({id:'inactive',motorcycleId:'bike',status:'ARCHIVED',updatedAt:'2025-01-01T00:00:00.000Z'});
 p.i.fresh.privacy.transfer.push({id:'inactive',motorcycleId:'bike',status:'REVOKED',revokedAt:null,updatedAt:'2025-01-01T00:00:00.000Z'});
 p.i.fresh.privacy.passport.push({id:'other',motorcycleId:'other',revokedAt:null,updatedAt:'2025-01-01T00:00:00.000Z'});
 p.i.fresh.privacy.evidence.push({id:'other',motorcycleId:'other'});
 return p;
}
module.exports={captured,failure,privacyBaseline};
