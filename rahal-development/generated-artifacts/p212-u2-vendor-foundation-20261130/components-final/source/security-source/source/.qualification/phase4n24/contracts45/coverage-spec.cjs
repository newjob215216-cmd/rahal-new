'use strict';
// Explicit source/capture paths. This inventory does not inspect validator output.
const common=['callback','boundary','ownerId','epoch','body.operationId','body.clientRideId','body.motorcycleId','body.command','body.recordedAt','now','bike.id','bike.ownerId','bike.deletedAt','bike.currentMileage','captures.sqlNow','captures.publicationAt','captures.cursor','captures.auditId'];
const session=['clientRideId','ownerId','motorcycleId','state','startedAt','stoppedAt','discardAt','distanceKm','durationSeconds','deviceMetadata','deletedAt','purgeAt','updatedAt'];
const ride=['id','motorcycleId','startedAt','endedAt','distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh','route','startLocation','endLocation','syncStatus','clientRequestId','createdAt','deletedAt','purgeAt'];
const source=Object.fromEntries(['22','23','24','25','26','27','28'].map(id=>[id,[...common,...(['22','28'].includes(id)?session.map(x=>'session.'+x):[]),...(['24','25','26'].includes(id)?ride.map(x=>'ride.'+x):[])]]));
const states=['IDLE','ACTIVE','PAUSED','STOPPING','SAVED','DISCARDED'];
const commands={'22':['DELETE_SAVED'],'23':['DELETE_SAVED'],'24':['DELETE_SAVED'],'25':['DELETE_SAVED'],'26':['RESTORE_SAVED'],'27':['START','PAUSE','RESUME','STOP'],'28':['DISCARD','UNDO','RESTORE']};
function outputPaths(id){
 const p=['branch','dataClass','nativeProofVerified',...['branch','callback','ownerId','epoch','operationId','sessionWrites','rideWrites','auditWrites','deletionEvents','Y','publications','receipt'].map(x=>'effects.'+x)];
 const receipt=['ownerId','operationId','requestHash','status','createdAt','response.operationId','response.session','response.officialRide','response.motorcycle.id','response.motorcycle.currentMileage'];
 for(const x of receipt)p.push('effects.receipt.'+x,'receiptTransitions.1.after.'+x);
 p.push('receiptTransitions.0.before');
 for(const x of ['ownerId','operationId','requestHash','status','response','createdAt'])p.push('receiptTransitions.0.after.'+x,'receiptTransitions.1.before.'+x);
 for(const x of ['status','body.operationId','body.session','body.officialRide','body.motorcycle.id','body.motorcycle.currentMileage'])p.push('wire.'+x);
 if(['22','27','28'].includes(id))for(const x of session)p.push('effects.sessionWrites.0.after.'+x,'effects.receipt.response.session.'+x,'wire.body.session.'+x);
 if(['24','26'].includes(id))for(const x of ride)p.push('effects.rideWrites.0.before.'+x,'effects.rideWrites.0.after.'+x);
 if(['24','25','26'].includes(id))for(const x of ride)p.push('effects.receipt.response.officialRide.'+x,'wire.body.officialRide.'+x);
 if(['22','23'].includes(id))for(const x of ['id','motorcycleId','deletedAt','purgeAt','tombstone'])p.push('effects.receipt.response.officialRide.'+x,'wire.body.officialRide.'+x);
 if(['22','24','26'].includes(id)){
  for(const x of ['ownerId','entityType','entityId','revision','clearEpoch','deletedAt','payload','updatedAt'])p.push('effects.Y.0.after.'+x);
  for(const x of ['cursor','ownerId','entityType','entityId','operation','revision','payload','createdAt'])p.push('effects.publications.0.'+x);
 }
 if(id==='22')for(const x of ['id','clientRideId','ownerId','motorcycleId','event','startedAt','discardedAt','distanceKm','durationSeconds','reason','deviceMetadata','createdAt'])p.push('effects.auditWrites.0.'+x);
 return p;
}
function names(id){
 return [...source[id].map(x=>'source/'+x),...outputPaths(id).map(x=>'field/'+x),...['requestAt','auditCreatedAt','returned','failure'].map(x=>'capture/'+x),
  ...['effects','receiptTransitions','wire'].map(x=>'output/'+x),
  ...commands[id].flatMap(cmd=>states.map(state=>'state/'+cmd+'/'+state)),
  'late/receiptResponse','attack/generated-origin','attack/response','attack/persisted','attack/deadline','attack/cross-state','attack/missing-effect',
  ...(['26','28'].includes(id)?['late/absent-return']:[]),
  ...(id==='27'?['optional/startedAt','optional/deviceMetadata','optional/distanceKm','optional/durationSeconds']:[]),
  ...({'22':['session','audit','Y','publication'],'23':[],'24':['ride','deletionEvent','Y','publication'],'25':[],'26':['ride','deletionEvent','Y','publication'],'27':['session'],'28':['session']}[id].map(x=>'late/'+x)),
  ...(['22','28'].includes(id)?['capture/audit-created-at']:[])];
}
module.exports={source,states,commands,names,outputPaths};
