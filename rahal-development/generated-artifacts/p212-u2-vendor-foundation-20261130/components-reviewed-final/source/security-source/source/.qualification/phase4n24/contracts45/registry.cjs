'use strict';
const v=require('./vectors.cjs'),{independentHash}=require('../contracts40/harness.cjs');
function registry(){
 const r={},bases={'22':()=>v.noRow(),'23':()=>v.noRow(false),'24':()=>v.saved('fresh'),'25':()=>v.saved('duplicate'),'26':()=>v.saved('restore'),'27':v.start,'28':()=>v.command('DISCARD')};
 const pos=(id,name,base,change=()=>{})=>r[id+'/branch/'+name]=api=>{const p=base();change(p.i,p.a);api.accept(p.i,p.a);};
 const neg=(id,name,base,change)=>r[id+'/branch/'+name]=api=>{const p=base();change(p.i,p.a);api.reject(p.i,p.a);};
 pos('22','stopping',bases['22']);
 for(const name of ['audit-conflict','audit-foreign-conflict'])pos('22',name,bases['22'],(i,a)=>{i.auditPrior={clientRideId:'ride',event:'DISCARDED',ownerId:name==='audit-conflict'?'owner':'other'};a.auditWrites=[];});
 pos('22','prior-tombstone',bases['22'],(i,a)=>{i.prior={ownerId:'owner',entityType:'ride',entityId:'ride',revision:7,clearEpoch:4,deletedAt:'2026-10-08T00:00:00.000Z'};a.Y=[];a.publications=[];});
 pos('22','prior-live',bases['22'],(i,a)=>{
  i.prior={ownerId:'owner',entityType:'ride',entityId:'ride',revision:7,clearEpoch:4,deletedAt:null};
  a.Y[0].before={ownerId:'owner',entityType:'ride',entityId:'ride',revision:7,clearEpoch:4,deletedAt:null};a.Y[0].after.revision=8;a.Y[0].after.clearEpoch=4;a.publications[0].revision=8;
 });
 neg('22','session-source',bases['22'],(i,a)=>a.auditWrites[0].startedAt='2026-10-09T09:00:00.000Z');
 neg('22','no-live-ride',bases['22'],(i,a)=>a.rideWrites.push({id:'ride'}));
 pos('23','duplicate',bases['23']);
 for(const state of ['SAVED','DISCARDED'])pos('23',state==='SAVED'?'saved-session':'discarded-session',bases['23'],(i,a)=>{
  i.session={ownerId:'owner',motorcycleId:'bike',clientRideId:'ride',state};
  a.receipt.response.session={ownerId:'owner',motorcycleId:'bike',clientRideId:'ride',state};
 });
 neg('23','prior-required',bases['23'],i=>i.prior=null);
 neg('23','prior-owner',bases['23'],i=>i.prior.ownerId='other');
 neg('23','prior-identity',bases['23'],i=>i.prior.entityId='other');
 pos('23','no-deadline-reset',bases['23'],i=>i.prior.deletedAt='2025-01-01T00:00:00.000Z');
 pos('24','delete',bases['24']);
 pos('24','backdated',bases['24'],(i,a)=>{a.rideWrites[0].after.deletedAt='2026-10-09T09:00:00.000Z';});
 for(const name of ['untrusted-time','future-time']){
  // Independent expected hash and date values, never taken from mutated input.
  pos('24',name,bases['24'],(i,a)=>{
   const recorded=name==='untrusted-time'?'2026-09-30T09:00:00.000Z':'2026-10-09T10:01:00.000Z';
   i.body.recordedAt=recorded;
   if(name==='untrusted-time'){i.ride.startedAt='2026-09-01T08:00:00.000Z';i.ride.endedAt='2026-09-01T08:30:00.000Z';
    for(const row of [a.rideWrites[0].before,a.rideWrites[0].after,a.receipt.response.officialRide,a.Y[0].after.payload,a.publications[0].payload]){row.startedAt='2026-09-01T08:00:00.000Z';row.endedAt='2026-09-01T08:30:00.000Z';}}
   for(const row of [a.rideWrites[0].after,a.receipt.response.officialRide]){row.deletedAt='2026-10-09T10:00:00.000Z';row.purgeAt='2026-10-16T10:00:00.000Z';}
   a.deletionEvents[0].after.recordedAt=name==='untrusted-time'?'2026-09-30T09:00:00.000Z':'2026-10-09T10:01:00.000Z';
   a.receipt.requestHash=independentHash({operationId:'op',clientRideId:'ride',motorcycleId:'bike',command:'DELETE_SAVED',recordedAt:name==='untrusted-time'?'2026-09-30T09:00:00.000Z':'2026-10-09T10:01:00.000Z'});
  });
 }
 pos('24','event-conflict',bases['24'],(i,a)=>{i.event={rideId:'ride',ownerId:'other',recordedAt:'2026-10-08T00:00:00.000Z'};a.deletionEvents=[];});
 pos('24','prior-Y',bases['24'],(i,a)=>{i.prior={ownerId:'owner',entityType:'ride',entityId:'ride',revision:4,clearEpoch:2,deletedAt:null};a.Y[0].before={ownerId:'owner',entityType:'ride',entityId:'ride',revision:4,clearEpoch:2,deletedAt:null};a.Y[0].after.revision=5;a.Y[0].after.clearEpoch=2;a.publications[0].revision=5;});
 neg('24','metadata',bases['24'],(i,a)=>a.rideWrites[0].after.route=[]);
 neg('24','before-end',bases['24'],i=>i.body.recordedAt='2026-10-09T08:29:59.999Z');
 neg('24','microsecond-end',bases['24'],i=>i.ride.endedAt='2026-10-09T09:00:00.000001Z');
 pos('25','duplicate',bases['25']);
 neg('25','preserve-deadline',bases['25'],(i,a)=>a.receipt.response.officialRide.purgeAt='2026-10-16T10:00:00.000Z');
 neg('25','exact-purge',bases['25'],i=>i.now='2026-10-16T09:00:00.000Z');
 neg('25','missing-half',bases['25'],i=>i.ride.deletedAt=null);
 neg('25','expired',bases['25'],i=>i.now='2026-10-16T09:00:00.001Z');
 neg('25','no-Y',bases['25'],(i,a)=>a.Y.push({fake:true}));
 neg('25','no-domain',bases['25'],(i,a)=>a.rideWrites.push({fake:true}));
 pos('26','restore',bases['26']);
 pos('26','event-absent',bases['26'],(i,a)=>{i.event=null;a.deletionEvents=[];});
 neg('26','event-foreign',bases['26'],i=>i.event.ownerId='other');
 pos('26','local-lower-bound',bases['26']);
 neg('26','local-upper-bound',bases['26'],i=>i.body.recordedAt='2026-10-16T09:00:00.000Z');
 pos('26','server-grace-bound',bases['26'],(i,a)=>{i.now='2026-10-23T09:00:00.000Z';});
 neg('26','server-grace-expired',bases['26'],i=>i.now='2026-10-23T09:00:00.001Z');
 pos('26','prior-Y',bases['26'],(i,a)=>{i.prior={ownerId:'owner',entityType:'ride',entityId:'ride',revision:7,clearEpoch:3,deletedAt:'2026-10-09T09:00:00.000Z'};a.Y[0].before={ownerId:'owner',entityType:'ride',entityId:'ride',revision:7,clearEpoch:3,deletedAt:'2026-10-09T09:00:00.000Z'};a.Y[0].after.revision=8;a.Y[0].after.clearEpoch=3;a.publications[0].revision=8;});
 neg('26','full-payload',bases['26'],(i,a)=>delete a.Y[0].after.payload.route);
 neg('26','no-mileage',bases['26'],(i,a)=>a.mileageDelta=-12);
 pos('27','start',v.start);
 for(const name of ['PAUSE','RESUME','STOP'])pos('27',name.toLowerCase(),()=>v.command(name));
 pos('27','metadata',v.start,(i,a)=>{
  i.body.deviceMetadata={battery:10,nested:{x:1}};a.sessionWrites[0].after.deviceMetadata={battery:'10',nested:'[object Object]'};a.receipt.response.session.deviceMetadata={battery:'10',nested:'[object Object]'};
  a.receipt.requestHash=independentHash({operationId:'op',clientRideId:'ride',motorcycleId:'bike',command:'START',recordedAt:'2026-10-09T09:00:00.000Z',deviceMetadata:{battery:10,nested:{x:1}}});
 });
 pos('27','metadata-null',v.start);
 pos('27','metadata-limit',v.start,(i,a)=>{
  i.body.deviceMetadata={['k'.repeat(65)]:'v'.repeat(257)};a.sessionWrites[0].after.deviceMetadata={['k'.repeat(64)]:'v'.repeat(256)};a.receipt.response.session.deviceMetadata={['k'.repeat(64)]:'v'.repeat(256)};
  a.receipt.requestHash=independentHash({operationId:'op',clientRideId:'ride',motorcycleId:'bike',command:'START',recordedAt:'2026-10-09T09:00:00.000Z',deviceMetadata:{['k'.repeat(65)]:'v'.repeat(257)}});
 });
 for(const [name,time]of [['startedAt','2026-10-09T08:00:00.000Z'],['microseconds','2026-10-09T08:00:00.123456Z']])pos('27',name,v.start,(i,a)=>{
  i.body.startedAt=time;a.sessionWrites[0].after.startedAt=time;a.receipt.response.session.startedAt=time;
  a.receipt.requestHash=independentHash({operationId:'op',clientRideId:'ride',motorcycleId:'bike',command:'START',recordedAt:'2026-10-09T09:00:00.000Z',startedAt:time});
 });
 for(const [name,key,value,stored]of [['distance','distanceKm','3.0045','3.005'],['duration','durationSeconds','604800',604800]])pos('27',name,()=>v.command('STOP'),(i,a)=>{
  i.body[key]=value;a.sessionWrites[0].after[key]=stored;a.receipt.response.session[key]=stored;
  a.receipt.requestHash=independentHash({operationId:'op',clientRideId:'ride',motorcycleId:'bike',command:'STOP',recordedAt:'2026-10-09T09:00:00.000Z',[key]:value});
 });
 neg('27','invalid-transition',()=>v.command('PAUSE'),i=>i.session.state='STOPPING');
 neg('27','start-existing',v.start,i=>i.session={ownerId:'owner',clientRideId:'ride',motorcycleId:'bike',state:'ACTIVE'});
 neg('27','start-tombstone',v.start,i=>i.prior={ownerId:'owner',entityType:'ride',entityId:'ride',revision:1,clearEpoch:0,deletedAt:'2026-10-08T00:00:00.000Z'});
 neg('27','owner',v.start,i=>i.bike.ownerId='other');
 neg('27','boundary-values',()=>v.command('STOP'),i=>i.body.distanceKm=1000001);
 for(const name of ['DISCARD','FINALIZE','UNDO','RESTORE'])pos('28',name.toLowerCase(),()=>v.command(name));
 pos('28','discard-duplicate',()=>v.command('DISCARD'),(i,a)=>{
  i.session.state='DISCARDED';i.session.deletedAt='2026-10-08T00:00:00.000Z';i.session.purgeAt='2026-10-15T00:00:00.000Z';
  a.branch='DISCARD_DUPLICATE';a.sessionWrites=[];a.receipt.response.session.state='DISCARDED';a.receipt.response.session.discardAt=null;a.receipt.response.session.deletedAt='2026-10-08T00:00:00.000Z';a.receipt.response.session.purgeAt='2026-10-15T00:00:00.000Z';a.receipt.response.session.updatedAt='2026-10-09T08:30:00.000Z';
 });
 pos('28','future-discard',()=>v.command('DISCARD'),(i,a)=>{i.body.recordedAt='2026-10-09T10:01:00.000Z';a.sessionWrites[0].after.discardAt='2026-10-09T10:00:10.000Z';a.receipt.response.session.discardAt='2026-10-09T10:00:10.000Z';a.receipt.requestHash=independentHash({operationId:'op',clientRideId:'ride',motorcycleId:'bike',command:'DISCARD',recordedAt:'2026-10-09T10:01:00.000Z'});});
 neg('28','undo-expired',()=>v.command('UNDO'),i=>i.session.discardAt='2026-10-09T10:00:00.000Z');
 neg('28','restore-expired',()=>v.command('RESTORE'),i=>i.now='2026-10-23T08:30:00.001Z');
 pos('28','finalize-deadline',()=>v.command('FINALIZE'),(i,a)=>{i.session.discardAt='2026-10-09T09:00:10.000Z';a.sessionWrites[0].before.discardAt='2026-10-09T09:00:10.000Z';a.sessionWrites[0].after.deletedAt='2026-10-09T09:00:10.000Z';a.sessionWrites[0].after.purgeAt='2026-10-16T09:00:10.000Z';});
 pos('28','audit-conflict',()=>v.command('FINALIZE'),(i,a)=>{i.auditPrior={clientRideId:'ride',event:'DISCARDED',ownerId:'other'};a.auditWrites=[];});
 neg('28','no-finalizer-receipt',()=>v.command('FINALIZE'),(i,a)=>a.receipt={operationId:'op'});
 require('./matrix-cases.cjs').register(r,bases);
 require('./complete-cases.cjs').register(r);
 return r;
}
module.exports={registry};
