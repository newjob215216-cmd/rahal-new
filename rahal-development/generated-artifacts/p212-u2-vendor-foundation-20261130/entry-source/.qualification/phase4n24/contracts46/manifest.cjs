'use strict';
const c=require('../rows/core.cjs'),codecs=require('../contracts43/codecs.cjs');
const {bodyHash}=require('../contracts39/semantic-input.cjs');
const {execute:ride}=require('../contracts45/manifest.cjs');
const {validateCatalogCreate}=require('../contracts37/catalog.cjs');
function execute(i){
 if(i.complete==='create')return require('./create-complete.cjs').execute(i);
 if(i.complete==='ride')return require('./ride-complete.cjs').execute(i);
 if(i.complete==='composition')return require('./composition.cjs').execute(i);
 c.json(i);c.text(i.ownerId);c.text(i.operationId);
 const out={dataClass:'EXPECTED',nativeProofVerified:false,id:i.id,ownerId:i.ownerId,operationId:i.operationId,effects:[],response:null,termination:'NOT_ESTABLISHED'};
 switch(i.id){
 case '29':{
  c.assert.equal(i.command,'SAVE');c.assert.equal(i.session.state,'STOPPING');
  c.assert.equal(i.session.ownerId,i.ownerId);c.assert.equal(i.session.motorcycleId,i.bike.id);
  c.assert.equal(i.bike.ownerId,i.ownerId);c.assert.equal(i.bike.deletedAt,null);c.assert.equal(i.tombstone,false);
  if(!i.insertReturned){
   out.response={error:'Ride save conflicts with existing clientRideId',code:'RIDE_CONFLICT'};
   c.assert(['ROLLBACK_CONFIRMED','NOT_ESTABLISHED'].includes(i.termination));
   out.termination=i.termination;out.effects=i.termination==='ROLLBACK_CONFIRMED'?[]:'NOT_ESTABLISHED';break;
  }
  const row={...i.persistedRide,id:i.session.clientRideId,motorcycleId:i.session.motorcycleId,startedAt:i.session.startedAt,endedAt:i.endedAt??i.now,distanceKm:i.session.distanceKm,durationSeconds:i.session.durationSeconds,syncStatus:'synced',clientRequestId:i.session.clientRideId};
  const session={...i.session,state:'SAVED',stoppedAt:i.now,updatedAt:i.now};
  out.effects.push({dimension:'RIDE',after:row});
  if(Number(i.session.distanceKm)>0)out.effects.push({dimension:'MILEAGE_SQL',motorcycleId:i.bike.id,ownerId:i.ownerId,increment:String(i.session.distanceKm),revisionIncrement:1,updatedAt:i.sqlNow});
  out.effects.push({dimension:'SESSION',before:i.session,after:session});
  out.response={operationId:i.operationId,session,officialRide:row,motorcycle:i.responseMotorcycle};
  out.effects.push({dimension:'RECEIPT_RESPONSE',ownerId:i.ownerId,operationId:i.operationId,response:out.response});break;
 }
 case '30':{
  c.assert.equal(i.session.state,'STOPPING');c.time(i.session.discardAt);c.time(i.now);
  c.assert(Date.parse(i.session.discardAt)<=Date.parse(i.now));c.assert.notEqual(i.next.body.command,'UNDO');
  const first=ride(i.finalizer);c.assert.equal(first.branch,'FINALIZE_BOUNDARY');c.assert.equal(first.receipt,null);
  c.assert.deepEqual(i.finalizer.session,i.session);c.assert.deepEqual(i.next.session,first.sessionWrites[0].after);
  c.assert.equal(i.finalizer.now,i.now);c.assert.equal(i.next.ownerId,i.ownerId);
  const second=ride(i.next);
  out.effects=[{dimension:'PRE_COMMAND_FINALIZATION',manifest:first},{dimension:'SUBSEQUENT_COMMAND',manifest:second}];out.response=second.receipt?.response??null;break;
 }
 case '31':{
  c.assert.equal(i.command,'CODEC_BOUNDARY');
  out.response={instant:codecs.date(i.instant),distanceKm:codecs.decimal(i.distanceKm,10,3),speed:codecs.decimal(i.speed,6,1)};
  c.assert(out.response.instant>=i.lowerInstant,'INSTANT_ORDER');break;
 }
 case '32':{
  c.assert.equal(i.command,'HISTORICAL_RECEIPT');c.assert.equal(i.receipt.ownerId,i.ownerId);c.assert.equal(i.receipt.operationId,i.operationId);
  c.assert.equal(i.body.operationId,i.operationId);
  if(bodyHash(i.body)!==i.receipt.requestHash)out.response={error:'Operation ID was already used with a different request',code:'IDEMPOTENCY_HASH_MISMATCH'};
  else out.response=i.receipt.response;
  // Receipt replay precedes the current session/motorcycle lookups.
  break;
 }
 case '33':{
  c.assert.equal(i.command,'CATALOG_CREATE');
  validateCatalogCreate(i.request,i.catalog,i.canonical);
  c.text(i.privateId);if(i.suppliedId!==null)c.assert.equal(i.privateId,i.suppliedId);
  else c.assert(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(i.privateId));
  out.effects=[{dimension:'CATALOG_VALIDATION',canonical:i.canonical}];
  out.response={privateId:i.privateId,existing:i.existing,canonical:i.canonical};break;
 }
 case '34':{
  c.assert.equal(i.command,'RESERVE_IDENTITY');c.text(i.privateId);
  if(i.existingBefore!==null){c.assert.equal(i.attempts.length,0);c.assert.equal(i.existingBefore.id,i.privateId);out.response={row:i.existingBefore,created:false};break;}
  c.assert(Array.isArray(i.attempts)&&i.attempts.length<=5);
  let finished=false;
  for(const a of i.attempts){
   c.assert(!finished);c.assert(/^RAHAL-MC-[A-F0-9]{32}$/.test(a.publicId));c.assert(typeof a.reserved==='boolean');
   if(!a.reserved){c.assert.equal(a.created,null);c.assert.equal(a.existingAfter,null);continue;}
   out.effects.push({dimension:'RESERVATION',rahalMotorcycleId:a.publicId,createdAt:a.createdAt});
   if(a.created){c.assert.equal(a.created.id,i.privateId);c.assert.equal(a.created.rahalMotorcycleId,a.publicId);out.effects.push({dimension:'MOTORCYCLE',after:a.created});out.response={row:a.created,created:true};finished=true;}
   else if(a.existingAfter){c.assert.equal(a.existingAfter.id,i.privateId);out.response={row:a.existingAfter,created:false};finished=true;}
  }
  if(!finished){
   c.assert.equal(i.attempts.length,5);c.assert(['ROLLBACK_CONFIRMED','NOT_ESTABLISHED'].includes(i.termination));
   out.termination=i.termination;out.effects=i.termination==='ROLLBACK_CONFIRMED'?[]:'NOT_ESTABLISHED';out.response={error:'Unable to assign a permanent motorcycle identity'};
  }break;
 }
 case '35':{
  c.assert.equal(i.command,'OWNERSHIP_INSERT');c.assert.equal(i.createdRow.ownerId,i.ownerId);
  c.assert(typeof i.tableAvailable==='boolean');c.assert(typeof i.conflict==='boolean');
  if(i.tableAvailable){c.assert(/^[a-f0-9-]{36}$/i.test(i.generatedId));
   if(!i.conflict)out.effects.push({dimension:'OWNERSHIP',after:{id:i.generatedId,motorcycleId:i.createdRow.id,ownerId:i.createdRow.ownerId,status:'CURRENT',createdAt:i.createdAt}});
  }
  out.response={row:i.createdRow,created:true};break;
 }
 default:throw Error('OUT_OF_SCOPE_INVENTORY_ID');
 }
 return out;
}
function validate(i,a){
 const refs=new Set();function collect(x){if(x&&typeof x==='object'){refs.add(x);Object.values(x).forEach(collect);}}collect(i);
 function check(x){if(x&&typeof x==='object'){c.assert(!refs.has(x),'ALIASED_ORACLE');Object.values(x).forEach(check);}}check(a);
 c.json(a);c.assert.deepEqual(execute(i),a);return {nativeProofVerified:false};
}
module.exports={execute,validate};
