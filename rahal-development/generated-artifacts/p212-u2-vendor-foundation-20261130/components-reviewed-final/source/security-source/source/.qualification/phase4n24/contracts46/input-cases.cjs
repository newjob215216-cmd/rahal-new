'use strict';
const rides=require('./ride-vectors.cjs'),creates=require('./create-vectors.cjs');
const ridePaths=['ownerId','body.operationId','body.clientRideId','body.command','body.ride.endedAt','body.ride.averageSpeedKmh','body.ride.maxSpeedKmh','body.ride.route','body.ride.startLocation','body.ride.endLocation','captures.now','captures.sqlNow','claimed','prior','session.clientRideId','session.ownerId','session.motorcycleId','session.state','session.startedAt','session.stoppedAt','session.discardAt','session.distanceKm','session.durationSeconds','session.deviceMetadata','session.deletedAt','session.purgeAt','session.updatedAt','bike.id','bike.ownerId','bike.deletedAt','bike.currentMileage','bike.revision','bike.updatedAt','insertReturned','failure','responseMotorcycleAbsent'];
const createPaths=['ownerId','operationId','body.configurationId','suppliedId','catalog.0.id','catalog.0.supported','catalog.0.manufacturer','catalog.0.model','catalog.0.modelYear','catalog.0.engineSize','catalog.0.variant','catalog.0.market','catalog.0.language','garageAccessType','existingBefore','ownershipTable','ownershipConflict','failure','attempts.0.publicId','attempts.0.reserved','attempts.0.inserted','attempts.0.existingAfter','attempts.0.reservationCreatedAt'];
function requirements(id){return [...(['29','31','32'].includes(id)?ridePaths:['33','34','35'].includes(id)?createPaths:[]).map(p=>'input/'+p),...(id==='32'?['authority-before-replay','measurement-before-envelope','eligibility-before-replay','recorded-time-before-replay'].map(p=>'guard/'+p):[])];}
function register(r){
 for(const id of ['29','31','32','33','34','35']){
  const make=()=>['29','31','32'].includes(id)?rides.full(id):creates.full(id),paths=['29','31','32'].includes(id)?ridePaths:createPaths;
  for(const path of paths)r[id+'/input/'+path]=api=>{
   const p=make();api.accept(p.i,p.a);
   const parts=path.split('.'),parent=o=>parts.slice(0,-1).reduce((o,k)=>o[k],o),key=parts.at(-1);
   const old=parent(p.i)[key];parent(p.i)[key]='fabricated';
   // truthy conflict flags still select the same successful INSERT; source consumes a boolean capture.
   if(['claimed','insertReturned','ownershipTable','attempts.0.reserved','attempts.0.inserted','catalog.0.supported'].includes(path)){parent(p.i)[key]=false;}
   api.reject(p.i,p.a);
  };
 }
 for(const [name,key,code,message]of [
  ['authority-before-replay','verified','ODOMETER_AUTHORITY_FORBIDDEN','Owner commands cannot assign server-owned mileage authority or verification'],
  ['measurement-before-envelope','measurementAuthority','MEASUREMENT_ADJUDICATION_FORBIDDEN','Owner commands cannot assign measurement authority, adjudication or conflict resolution'],
  ['eligibility-before-replay','healthEligibility','HEALTH_ELIGIBILITY_FORBIDDEN','Owner commands cannot assign Health eligibility, authority or sufficient-evidence approval'],
  ['recorded-time-before-replay','recordedAt',null,'recordedAt is outside the permitted offline replay window'],
 ])r['32/guard/'+name]=api=>{
  const p=rides.full('32');p.i.claimed=false;p.i.prior=JSON.parse(JSON.stringify(p.a.receipts[1].after));p.i.body[key]=key==='recordedAt'?'1900-01-01T00:00:00Z':true;
  p.a.rides=[];p.a.sessions=[];p.a.motorcycles=[];p.a.receipts=[];p.a.wire={status:code?403:400,body:code?{error:message,code}:{error:message}};api.accept(p.i,p.a);
 };
}
module.exports={requirements,register};
