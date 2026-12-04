'use strict';
// Literal field obligations. No validator or test registry import.
const fields={
 '15':['callback','ownerId','operationId','branch','effects','response'],
 '16':['callback','ownerId','operationId','branch','effects','response.historical.oldEpoch'],
 '17':['callback','ownerId','operationId','effects.0.ownerState.after.clearEpoch','effects.0.ownerState.after.updatedAt','effects.0.receipt.response.deleted','effects.0.receipt.requestHash'],
 '18':['effects.0.motorcycles.0.after.id','effects.0.motorcycles.0.after.revision','effects.0.syncEntities.0.after.payload.nickname','effects.0.syncEntities.1.after.payload.nickname','effects.0.syncChanges.0.payload.nickname','effects.0.syncChanges.1.payload.nickname','effects.0.receipt.response.deleted'],
 '19':['effects.0.privacy.passport.0.after.revokedAt','effects.0.privacy.sale.0.after.status','effects.0.privacy.transfer.0.after.status','effects.0.privacy.evidence.0.after','effects.0.ownerState.after.clearEpoch','effects.0.receipt.requestHash'],
 '20':['callback','ownerId','operationId','branch','effects','response.historical.oldEpoch'],
 '21':['callback','ownerId','operationId','branch','effects.0.after.entityId','effects.0.after.clearEpoch','effects.0.after.revision','effects.1.cursor','effects.2.requestHash','response.officialRide.id','response.officialRide.motorcycleId','response.officialRide.deletedAt','response.officialRide.purgeAt','response.officialRide.tombstone'],
};
const types=['canonical','missing','null','string','number','boolean','object','array','malformed','extra'];
module.exports={fields,types};
