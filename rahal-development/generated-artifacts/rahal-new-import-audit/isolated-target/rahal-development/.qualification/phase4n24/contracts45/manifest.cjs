'use strict';
const c=require('../rows/core.cjs'),{bodyHash}=require('../contracts39/semantic-input.cjs');
const codecs=require('../contracts43/codecs.cjs');
const week=604800000,ms=Date.parse,iso=n=>new Date(n).toISOString();
const instant=x=>codecs.date(x).replace(/\.(\d+)Z$/,(_,f)=>'.'+f.padEnd(6,'0')+'Z');
function execute(i){
 c.exact(i,['callback','boundary','ownerId','epoch','body','now','bike','session','ride','prior','event','auditPrior','captures']);
 c.assert.equal(i.callback,'raw-ride');c.text(i.ownerId);c.text(i.epoch);c.time(i.now);c.json(i);
 c.exact(i.captures,['sqlNow','publicationAt','cursor','auditId']);c.time(i.captures.sqlNow);c.time(i.captures.publicationAt);c.integer(i.captures.cursor);
 const b=i.body,command=b.command?.toUpperCase();for(const k of ['operationId','clientRideId']){c.text(b[k]);c.assert(b[k].length<=256);}
 c.assert.equal(i.boundary,command==='FINALIZE'?'finalizeDiscard':'post-preflight-command');
 c.assert(['DELETE_SAVED','RESTORE_SAVED','START','PAUSE','RESUME','STOP','DISCARD','UNDO','RESTORE','FINALIZE'].includes(command));
 c.assert.equal(i.bike.ownerId,i.ownerId);c.assert.equal(i.bike.deletedAt,null);
 if(typeof b.motorcycleId==='string')c.assert.equal(b.motorcycleId,i.bike.id);
 if(i.session){c.assert.equal(i.session.ownerId,i.ownerId);c.assert.equal(i.session.clientRideId,b.clientRideId);c.assert.equal(i.session.motorcycleId,i.bike.id);}
 if(i.ride){c.assert.equal(i.ride.id,b.clientRideId);c.assert.equal(i.ride.motorcycleId,i.bike.id);}
 if(i.prior){c.assert.equal(i.prior.ownerId,i.ownerId);c.assert.equal(i.prior.entityType,'ride');c.assert.equal(i.prior.entityId,b.clientRideId);c.integer(i.prior.revision);c.integer(i.prior.clearEpoch);}
 if(i.event){c.assert.equal(i.event.rideId,b.clientRideId);if(command==='RESTORE_SAVED')c.assert.equal(i.event.ownerId,i.ownerId);c.time(i.event.recordedAt);}
 const out={dataClass:'EXPECTED',nativeProofVerified:false,callback:'raw-ride',ownerId:i.ownerId,epoch:i.epoch,operationId:b.operationId,branch:null,sessionWrites:[],rideWrites:[],auditWrites:[],deletionEvents:[],Y:[],publications:[],receipt:null};
 let session=i.session,ride=i.ride,officialRide=null;
 const updateSession=patch=>{const after={...session,...patch};out.sessionWrites.push({before:session,after});session=after;};
 function audit(){
  c.assert(/^[a-f0-9-]{36}$/.test(i.captures.auditId));
  if(i.auditPrior){c.assert.equal(i.auditPrior.clientRideId,b.clientRideId);c.assert.equal(i.auditPrior.event,'DISCARDED');return;}
  out.auditWrites.push({id:i.captures.auditId,clientRideId:b.clientRideId,ownerId:i.ownerId,motorcycleId:i.bike.id,event:'DISCARDED',startedAt:session.startedAt,discardedAt:i.now,distanceKm:session.distanceKm,durationSeconds:session.durationSeconds,reason:'rider_discarded',deviceMetadata:session.deviceMetadata});
 }
 function publish(payload,deletedAt){
  const row={ownerId:i.ownerId,entityType:'ride',entityId:b.clientRideId,revision:(i.prior?.revision??0)+1,clearEpoch:i.prior?.clearEpoch??0,deletedAt,payload,updatedAt:i.captures.publicationAt};
  out.Y.push({before:i.prior,after:row});
  out.publications.push({cursor:i.captures.cursor,ownerId:i.ownerId,entityType:'ride',entityId:b.clientRideId,operation:deletedAt?'delete':'upsert',revision:row.revision,payload,createdAt:i.captures.sqlNow});
 }
 if(command==='DELETE_SAVED'&&!ride){
  c.text(b.motorcycleId);c.assert(!session||['SAVED','STOPPING','DISCARDED'].includes(session.state));
  out.branch=session?.state==='STOPPING'?'NO_ROW_STOPPING':'NO_ROW_DUPLICATE';
  if(session?.state==='STOPPING'){updateSession({state:'DISCARDED',discardAt:null,deletedAt:i.now,purgeAt:iso(ms(i.now)+week),updatedAt:i.now});audit();}
  else c.assert(i.prior?.deletedAt,'ID23_REQUIRES_EXISTING_TOMBSTONE');
  if(!i.prior?.deletedAt)publish({id:b.clientRideId,motorcycleId:i.bike.id},i.now);
  officialRide={id:b.clientRideId,motorcycleId:i.bike.id,deletedAt:i.now,purgeAt:iso(ms(i.now)+week),tombstone:true};
 }else if(['DELETE_SAVED','RESTORE_SAVED'].includes(command)){
  c.assert(ride);c.assert(!session||session.state==='SAVED');c.time(b.recordedAt);
  let patch;
  if(command==='DELETE_SAVED'){
   if(ride.deletedAt||ride.purgeAt){c.assert(ride.deletedAt&&ride.purgeAt&&ms(ride.purgeAt)>ms(i.now));out.branch='SAVED_DUPLICATE';}
   else{
    c.assert(instant(iso(ms(b.recordedAt)))>=instant(ride.endedAt??ride.startedAt));
    const deletedAt=ms(i.now)-ms(b.recordedAt)<=week?iso(Math.min(ms(b.recordedAt),ms(i.now))):i.now;
    c.assert(instant(deletedAt)>=instant(ride.endedAt??ride.startedAt));patch={deletedAt,purgeAt:iso(ms(deletedAt)+week)};out.branch='SAVED_DELETE';
    if(!i.event)out.deletionEvents.push({before:null,after:{rideId:ride.id,ownerId:i.ownerId,recordedAt:b.recordedAt}});
    publish({id:ride.id,motorcycleId:ride.motorcycleId,startedAt:ride.startedAt,endedAt:ride.endedAt,distanceKm:ride.distanceKm,durationSeconds:ride.durationSeconds},i.now);
   }
  }else{
   c.assert(ride.deletedAt&&ride.purgeAt);
   const local=ms(i.event?.recordedAt??ride.deletedAt);
   c.assert(ms(b.recordedAt)>=local&&ms(b.recordedAt)<local+week&&ms(i.now)<=ms(ride.purgeAt)+week);
   patch={deletedAt:null,purgeAt:null};out.branch='SAVED_RESTORE';
   if(i.event)out.deletionEvents.push({before:i.event,after:null});
   publish({...ride,...patch},null);
  }
  if(patch){const after={...ride,...patch};out.rideWrites.push({before:ride,after});ride=after;}
  officialRide=ride;
 }else if(command==='START'){
  c.assert.equal(session,null);c.assert(!i.prior?.deletedAt);c.assert.equal(typeof b.motorcycleId,'string');
  const started=b.startedAt??i.now;c.assert(Number.isFinite(ms(started))&&instant(started)<=instant(iso(ms(i.now)+300000))&&instant(started)>=instant(iso(ms(i.now)-30*86400000)));
  const metadata=b.deviceMetadata&&typeof b.deviceMetadata==='object'&&!Array.isArray(b.deviceMetadata)?Object.fromEntries(Object.entries(b.deviceMetadata).slice(0,12).map(([k,v])=>[k.slice(0,64),String(v).slice(0,256)])):null;
  session={clientRideId:b.clientRideId,ownerId:i.ownerId,motorcycleId:b.motorcycleId,state:'ACTIVE',startedAt:codecs.date(started),stoppedAt:null,discardAt:null,distanceKm:'0.000',durationSeconds:0,deviceMetadata:metadata,deletedAt:null,purgeAt:null,updatedAt:i.now};
  out.sessionWrites.push({before:null,after:session});out.branch='START';
 }else{
  c.assert(session);
  if(command==='FINALIZE'){
   c.assert.equal(session.state,'STOPPING');audit();
   const deletedAt=session.discardAt&&ms(session.discardAt)<=ms(i.now)?session.discardAt:i.now;
   updateSession({state:'DISCARDED',discardAt:null,deletedAt,purgeAt:iso(ms(deletedAt)+week),updatedAt:i.now});out.branch='FINALIZE_BOUNDARY';
  }else if(command==='UNDO'){
   c.assert(session.state==='STOPPING'&&session.discardAt&&ms(session.discardAt)>ms(i.now));
   updateSession({state:'STOPPING',discardAt:null,updatedAt:i.now});out.branch='UNDO';
  }else if(command==='RESTORE'){
   c.assert(session.state==='DISCARDED'&&session.deletedAt&&session.purgeAt);
   c.time(b.recordedAt);c.assert(ms(b.recordedAt)>=ms(session.deletedAt)&&ms(b.recordedAt)<ms(session.purgeAt)&&ms(i.now)<=ms(session.purgeAt)+week);
   updateSession({state:'STOPPING',discardAt:null,deletedAt:null,purgeAt:null,updatedAt:i.now});out.branch='RESTORE';
  }else if(command==='DISCARD'){
   if(session.state==='DISCARDED')out.branch='DISCARD_DUPLICATE';
   else{c.assert(['ACTIVE','PAUSED','STOPPING'].includes(session.state));c.time(b.recordedAt);updateSession({state:'STOPPING',discardAt:iso(Math.min(ms(b.recordedAt),ms(i.now))+10000),updatedAt:i.now});out.branch='DISCARD';}
  }else{
   const transitions={PAUSE:{ACTIVE:'PAUSED'},RESUME:{PAUSED:'ACTIVE'},STOP:{ACTIVE:'STOPPING',PAUSED:'STOPPING'}};
   const state=transitions[command]?.[session.state];c.assert(state);
   const patch={state,updatedAt:i.now};
   if(command==='STOP')patch.stoppedAt=i.now;
   if(b.distanceKm!==undefined){const n=Number(b.distanceKm);c.assert(Number.isFinite(n)&&n>=0&&n<=1000000);patch.distanceKm=codecs.decimal(n,10,3);}
   if(b.durationSeconds!==undefined){const n=Number(b.durationSeconds);c.assert(Number.isInteger(n)&&n>=0&&n<=604800);patch.durationSeconds=n;}
   updateSession(patch);out.branch=command;
  }
 }
 const response={operationId:b.operationId,session,officialRide,motorcycle:{id:i.bike.id,currentMileage:i.bike.currentMileage}};
 if(command!=='FINALIZE')out.receipt={ownerId:i.ownerId,operationId:b.operationId,requestHash:bodyHash(b),status:'applied',createdAt:i.captures.sqlNow,response};
 return out;
}
function validate(i,a){
 const out=execute(i);
 const refs=new Set();function collect(x){if(!x||typeof x!=='object'||refs.has(x))return;refs.add(x);for(const y of Object.values(x))collect(y);}collect(i);
 function separate(x){if(!x||typeof x!=='object')return;c.assert(!refs.has(x),'INPUT_EXPECTATION_ALIAS');for(const y of Object.values(x))separate(y);}separate(a);
 c.json(a);c.assert.deepEqual(a,out);
 return {dataClass:'EXPECTED',nativeProofVerified:false};
}
module.exports={validate,execute};
