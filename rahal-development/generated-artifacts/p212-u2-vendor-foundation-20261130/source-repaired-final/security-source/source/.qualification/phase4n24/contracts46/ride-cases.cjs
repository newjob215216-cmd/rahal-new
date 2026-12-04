'use strict';
const {full,cp}=require('./ride-vectors.cjs');
const ride=['id','motorcycleId','startedAt','endedAt','distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh','route','startLocation','endLocation','syncStatus','clientRequestId','createdAt','deletedAt','purgeAt'];
const session=['clientRideId','ownerId','motorcycleId','state','startedAt','stoppedAt','discardAt','distanceKm','durationSeconds','deviceMetadata','deletedAt','purgeAt','updatedAt'];
const fields=[...ride.flatMap(k=>['rides.0.after.'+k,'receipts.1.after.response.officialRide.'+k,'wire.body.officialRide.'+k]),...session.flatMap(k=>['sessions.0.before.'+k,'sessions.0.after.'+k,'wire.body.session.'+k]),...['id','ownerId','deletedAt','currentMileage','revision','updatedAt'].flatMap(k=>['motorcycles.0.before.'+k,'motorcycles.0.after.'+k]),...['ownerId','operationId','requestHash','status','response','createdAt'].flatMap(k=>['receipts.0.after.'+k,'receipts.1.before.'+k,'receipts.1.after.'+k]),'wire.status','wire.body.operationId','wire.body.motorcycle.id','wire.body.motorcycle.currentMileage','Y','publications'];
const states=['IDLE','ACTIVE','PAUSED','STOPPING','SAVED','DISCARDED'];
const branches=['zero-mileage','missing-return','rollback-capture','response-no-motorcycle','late-ride','late-mileage','late-session','late-receiptResponse','microsecond-order','exact-instant','replay','mismatch','missing-prior','invalid-envelope','required-time'];
const refs={'29':['full-ride-validation-defaults','positive-mileage-returned-row-and-receipt','save-state-and-late-failure-matrix'],'31':['full-ride-session-codec-fields','independent-instant-boundary-matrix'],'32':['terminal-guard-error-order','receipt-physical-and-wire-wrappers','termination-qualified-rollback-matrix']};
function parent(o,p){return p.slice(0,-1).reduce((o,k)=>o[k],o);}
function variant(id,name){
 const p=full(id),{i,a}=p;
 if(name==='zero-mileage'){
  i.session.distanceKm='0.000';a.motorcycles=[];
  for(const row of [a.sessions[0].before,a.sessions[0].after,a.rides[0].after,a.receipts[1].after.response.session,a.receipts[1].after.response.officialRide,a.wire.body.session,a.wire.body.officialRide])row.distanceKm='0.000';
  a.receipts[1].after.response.motorcycle.currentMileage='100.000';a.wire.body.motorcycle.currentMileage='100.000';
 }
 if(name==='response-no-motorcycle'){i.responseMotorcycleAbsent=true;a.receipts[1].after.response.motorcycle=null;a.wire.body.motorcycle=null;}
 function empty(){a.rides=[];a.sessions=[];a.motorcycles=[];a.receipts=[];}
 if(['missing-return','rollback-capture'].includes(name)){
  i.insertReturned=false;empty();a.wire={status:409,body:{error:'Ride save conflicts with existing clientRideId',code:'RIDE_CONFLICT'}};
  if(name==='rollback-capture'){i.termination='ROLLBACK_CONFIRMED';a.termination='ROLLBACK_CONFIRMED';a.committedEffects=[];}
 }
 if(name.startsWith('late-')){
  i.failure=name.slice(5);p.a={id,dataClass:'EXPECTED',nativeProofVerified:false,ownerId:'owner',operationId:'op',wire:{status:400,body:{error:'Synthetic statement failure'}},termination:'NOT_ESTABLISHED',committedEffects:'not established'};
 }
 if(['microsecond-order','exact-instant'].includes(name)){
  i.session.startedAt=name==='microsecond-order'?'2026-10-09T09:00:00.123458Z':'2026-10-09T09:00:00.123457Z';
  if(name==='microsecond-order')p.reject=true;
  else for(const row of [a.sessions[0].before,a.sessions[0].after,a.rides[0].after,a.receipts[1].after.response.session,a.receipts[1].after.response.officialRide,a.wire.body.session,a.wire.body.officialRide])row.startedAt='2026-10-09T09:00:00.123457Z';
 }
 if(['replay','mismatch','missing-prior'].includes(name)){
  i.claimed=false;i.prior=cp(a.receipts[1].after);i.session=null;i.bike=null;empty();
  if(name==='mismatch'){i.body.extra='altered';a.wire={status:409,body:{error:'Operation ID was already used with a different request',code:'IDEMPOTENCY_HASH_MISMATCH'}};}
  if(name==='missing-prior'){i.prior=null;a.wire={status:409,body:{error:'Operation ID was already used with a different request',code:'IDEMPOTENCY_HASH_MISMATCH'}};}
 }
 if(name==='invalid-envelope'){i.body.clientRideId='';empty();a.wire={status:400,body:{error:'clientRideId, operationId, and command are required'}};}
 if(name==='required-time'){i.body.command='RESTORE';empty();a.wire={status:400,body:{error:'recordedAt is required for RESTORE'}};}
 return p;
}
function requirements(id){return refs[id]?[...fields.map(x=>'ride/field/'+x),...states.map(x=>'ride/state/'+x),...branches.map(x=>'ride/branch/'+x),'ride/attack/SAVE-Y','ride/attack/fresh-replay-effects']:[];}
function register(r){
 for(const id of Object.keys(refs)){
  for(const path of fields)r[id+'/ride/field/'+path]=api=>{const p=full(id);api.accept(p.i,p.a);const parts=path.split('.');delete parent(p.a,parts)[parts.at(-1)];api.reject(p.i,p.a,true);const q=full(id);parent(q.a,parts)[parts.at(-1)]={fabricated:true};api.reject(q.i,q.a,true);};
  for(const state of states)r[id+'/ride/state/'+state]=api=>{const p=full(id);p.i.session.state=state;if(state!=='STOPPING'){p.a.rides=[];p.a.sessions=[];p.a.motorcycles=[];p.a.receipts=[];p.a.wire={status:409,body:{error:`Invalid ride transition ${state} -> SAVED`}};}api.accept(p.i,p.a);};
  for(const name of branches)r[id+'/ride/branch/'+name]=api=>{const p=variant(id,name);if(p.reject)api.reject(p.i,p.a);else api.accept(p.i,p.a);};
  r[id+'/ride/attack/SAVE-Y']=api=>{const p=full(id);p.a.Y.push({entityId:'ride',entityType:'ride'});p.a.publications.push({entityId:'ride'});api.reject(p.i,p.a,true);};
  r[id+'/ride/attack/fresh-replay-effects']=api=>{const p=variant(id,'replay');p.a.rides.push({inserted:true});api.reject(p.i,p.a,true);};
  for(const ref of refs[id])r[id+'/'+ref]=api=>{const p=full(id);api.accept(p.i,p.a);for(const name of branches){const p=variant(id,name);if(p.reject)api.reject(p.i,p.a);else api.accept(p.i,p.a);}};
 }
}
module.exports={requirements,register};
