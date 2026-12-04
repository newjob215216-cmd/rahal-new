'use strict';
const {vector}=require('./vectors.cjs'),{independentHash}=require('../contracts40/harness.cjs');
const cp=x=>JSON.parse(JSON.stringify(x));
const commands=['START','PAUSE','RESUME','STOP','SAVE','DISCARD','UNDO','RESTORE','DELETE_SAVED','RESTORE_SAVED','UNKNOWN'];
function full(cmd='DISCARD'){
 const old=vector('30'),i={...old.i,complete:'composition',failure:null};i.next.body.command=cmd;
 const prelude=cp(old.a.effects[0].manifest);prelude.auditWrites[0].createdAt='2026-10-09T09:59:59.999Z';
 const a={id:'30',dataClass:'EXPECTED',nativeProofVerified:false,ownerId:'owner',operationId:'op',prelude,next:null,response:null,termination:'NOT_ESTABLISHED',committedEffects:'not established'};
 const errors={START:[409,'Ride already exists','RIDE_EXISTS'],PAUSE:[409,'Invalid ride transition DISCARDED -> PAUSED'],RESUME:[409,'Invalid ride transition DISCARDED -> ACTIVE'],STOP:[409,'Invalid ride transition DISCARDED -> STOPPING'],SAVE:[409,'Invalid ride transition DISCARDED -> SAVED'],UNDO:[409,'Undo window expired','UNDO_EXPIRED'],RESTORE_SAVED:[404,'Ride not found','NOT_FOUND'],UNKNOWN:[409,'Unknown ride command','INVALID_COMMAND']};
 if(errors[cmd]){const[status,error,code]=errors[cmd];a.response={status,body:code?{error,code}:{error}};if(cmd==='UNDO')a.prelude=null;return {i,a};}
 const next=cp(old.a.effects[1].manifest);
 if(cmd==='RESTORE'){
  i.next.body.recordedAt='2026-10-09T10:00:00.000Z';
  const before=cp(prelude.sessionWrites[0].after),after={...before,state:'STOPPING',deletedAt:null,purgeAt:null};
  next.branch='RESTORE';next.sessionWrites=[{before,after}];next.receipt.response.session=cp(after);
 }
 if(cmd==='DELETE_SAVED'){
  next.branch='FINALIZED_NO_ROW_DELETE';const payload={id:'ride',motorcycleId:'bike'};
  next.Y=[{before:null,after:{ownerId:'owner',entityType:'ride',entityId:'ride',revision:1,clearEpoch:0,deletedAt:'2026-10-09T10:00:00.000Z',payload:cp(payload),updatedAt:'2026-10-09T10:00:00.001Z'}}];
  next.publications=[{cursor:41,ownerId:'owner',entityType:'ride',entityId:'ride',operation:'delete',revision:1,payload:cp(payload),createdAt:'2026-10-09T09:59:59.999Z'}];
  next.receipt.response.officialRide={id:'ride',motorcycleId:'bike',deletedAt:'2026-10-09T10:00:00.000Z',purgeAt:'2026-10-16T10:00:00.000Z',tombstone:true};
 }
 next.receipt.requestHash=independentHash({operationId:'op',clientRideId:'ride',motorcycleId:'bike',command:cmd,recordedAt:cmd==='RESTORE'?'2026-10-09T10:00:00.000Z':'2026-10-09T09:00:00.000Z'});
 a.next=next;a.response=cp(next.receipt.response);return {i,a};
}
const fields=['id','clientRideId','ownerId','motorcycleId','event','startedAt','discardedAt','distanceKm','durationSeconds','reason','deviceMetadata','createdAt'];
const session=['clientRideId','ownerId','motorcycleId','state','startedAt','stoppedAt','discardAt','distanceKm','durationSeconds','deviceMetadata','deletedAt','purgeAt','updatedAt'];
const outputPaths=[...session.flatMap(k=>['prelude.sessionWrites.0.before.'+k,'prelude.sessionWrites.0.after.'+k,'next.receipt.response.session.'+k,'response.session.'+k]),...['ownerId','operationId','requestHash','status','createdAt'].map(k=>'next.receipt.'+k),'prelude.receipt','response.operationId','response.officialRide','response.motorcycle.id','response.motorcycle.currentMileage'];
function requirements(id){return id==='30'?[...commands.map(c=>'composition/command/'+c),...fields.map(k=>'composition/audit/'+k),...outputPaths.map(k=>'composition/field/'+k),...['audit-conflict','late-audit','late-session','late-receiptResponse','omitted-prelude','false-finalizer-receipt','cross-epoch','cross-session','saved-row-conflict','restore-before-delete'].map(x=>'composition/'+x)]:[];}
function register(r){
 for(const path of outputPaths)r['30/composition/field/'+path]=api=>{const p=full();api.accept(p.i,p.a);const parts=path.split('.');let o=p.a;for(const k of parts.slice(0,-1))o=o[k];delete o[parts.at(-1)];api.reject(p.i,p.a,true);};
 r['30/composition/saved-row-conflict']=api=>{const p=full('DELETE_SAVED');p.i.next.ride={id:'ride',motorcycleId:'bike'};p.a.next=null;p.a.response={status:409,body:{error:'Ride is not saved',code:'RIDE_NOT_SAVED'}};api.accept(p.i,p.a);};
 r['30/composition/restore-before-delete']=api=>{const p=full('RESTORE');p.i.next.body.recordedAt='2026-10-09T09:00:09.999Z';api.reject(p.i,p.a);};
 for(const cmd of commands)r['30/composition/command/'+cmd]=api=>{const p=full(cmd);api.accept(p.i,p.a);p.a.prelude={fabricated:true};api.reject(p.i,p.a,true);};
 for(const key of fields)r['30/composition/audit/'+key]=api=>{const p=full();api.accept(p.i,p.a);delete p.a.prelude.auditWrites[0][key];api.reject(p.i,p.a,true);};
 r['30/composition/audit-conflict']=api=>{const p=full();p.i.finalizer.auditPrior={clientRideId:'ride',event:'DISCARDED',ownerId:'foreign'};p.a.prelude.auditWrites=[];api.accept(p.i,p.a);p.a.prelude.auditWrites=[{fabricated:true}];api.reject(p.i,p.a,true);};
 for(const stage of ['audit','session','receiptResponse'])r['30/composition/late-'+stage]=api=>{const p=full();p.i.failure=stage;api.accept(p.i,{id:'30',dataClass:'EXPECTED',nativeProofVerified:false,ownerId:'owner',operationId:'op',termination:'NOT_ESTABLISHED',committedEffects:'not established',response:{status:400,body:{error:'Synthetic statement failure'}}});api.reject(p.i,p.a,true);};
 for(const name of ['omitted-prelude','false-finalizer-receipt','cross-epoch','cross-session'])r['30/composition/'+name]=api=>{const p=full();if(name==='omitted-prelude')p.a.prelude=null;if(name==='false-finalizer-receipt')p.a.prelude.receipt={operationId:'op'};if(name==='cross-epoch')p.i.next.epoch='wrong';if(name==='cross-session')p.i.next.session.clientRideId='wrong';api.reject(p.i,p.a,true);};
 for(const name of ['all-subsequent-command-compositions','audit-conflict-and-late-failure-composition'])r['30/'+name]=api=>{for(const cmd of commands){const p=full(cmd);api.accept(p.i,p.a);}};
}
module.exports={requirements,register};
