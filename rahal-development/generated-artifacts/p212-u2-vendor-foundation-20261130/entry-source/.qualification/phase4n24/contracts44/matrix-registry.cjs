'use strict';
const v=require('./vectors.cjs'),clear=require('./clear-vectors.cjs');
const bases={'15':v.history,'16':()=>v.replay('sync-mutate'),'17':v.clear,'18':clear.overlap,'19':clear.privacy,'20':()=>v.replay('sync-clear'),'21':()=>v.tombstone()};
// Independently enumerated from the requirements module.
const fields={
 '15':['callback','ownerId','operationId','branch','effects','response'],
 '16':['callback','ownerId','operationId','branch','effects','response.historical.oldEpoch'],
 '17':['callback','ownerId','operationId','effects.0.ownerState.after.clearEpoch','effects.0.ownerState.after.updatedAt','effects.0.receipt.response.deleted','effects.0.receipt.requestHash'],
 '18':['effects.0.motorcycles.0.after.id','effects.0.motorcycles.0.after.revision','effects.0.syncEntities.0.after.payload.nickname','effects.0.syncEntities.1.after.payload.nickname','effects.0.syncChanges.0.payload.nickname','effects.0.syncChanges.1.payload.nickname','effects.0.receipt.response.deleted'],
 '19':['effects.0.privacy.passport.0.after.revokedAt','effects.0.privacy.sale.0.after.status','effects.0.privacy.transfer.0.after.status','effects.0.privacy.evidence.0.after','effects.0.ownerState.after.clearEpoch','effects.0.receipt.requestHash'],
 '20':['callback','ownerId','operationId','branch','effects','response.historical.oldEpoch'],
 '21':['callback','ownerId','operationId','branch','effects.0.after.entityId','effects.0.after.clearEpoch','effects.0.after.revision','effects.1.cursor','effects.2.requestHash','response.officialRide.id','response.officialRide.motorcycleId','response.officialRide.deletedAt','response.officialRide.purgeAt','response.officialRide.tombstone'],
};
function locate(o,path){const keys=path.split('.'),key=keys.pop();return [keys.reduce((x,k)=>x[k],o),key];}
function register(r){
 for(const [id,factory]of Object.entries(bases)){
  for(const path of fields[id])for(const type of ['canonical','missing','null','string','number','boolean','object','array','malformed','extra']){
   r[`${id}/field/${path}/${type}`]=api=>{
    const p=factory(),[parent,key]=locate(p.a,path);
    if(type==='canonical'){api.accept(p.i,p.a);return;}
    if(type==='missing')delete parent[key];
    else if(type==='extra')parent.unexpected='forged';
    else{
     const values={null:null,string:'wrong',number:-999,boolean:false,object:{wrong:true},array:['wrong'],malformed:'\0invalid'};
     if(Object.is(parent[key],values[type])){api.accept(p.i,p.a);return;}
     parent[key]=values[type];
    }
    api.reject(p.i,p.a);
   };
  }
  const changes={
   owner:(i,a)=>a.ownerId='other',callback:(i,a)=>a.callback='other',operation:(i,a)=>a.operationId='other',
   epoch:(i,a)=>{if(id==='15')i.fresh.lockedEpoch=99;else if(id==='16'||id==='20')a.response.historical.oldEpoch=99;else if(id==='21')a.effects[0].after.clearEpoch=99;else a.effects[0].ownerState.after.clearEpoch=99;},
   motorcycle:(i,a)=>{if(id==='21')a.response.officialRide.motorcycleId='other';else if(id==='18'||id==='19')a.effects[0].motorcycles[0].after.id='other';else a.effects.push({motorcycleId:'forged'});},
   'extra-physical':(i,a)=>a.effects.push({kind:'domain'}),
   'extra-receipt':(i,a)=>a.effects.push({kind:'receipt'}),
   'extra-publication':(i,a)=>a.effects.push({kind:'publication'}),
   'extra-Y':(i,a)=>a.effects.push({kind:'Y'}),
   'extra-tombstone':(i,a)=>a.effects.push({kind:'tombstone'}),
   missing:(i,a)=>{if(a.effects.length)a.effects.pop();else a.branch='WRONG';},
   duplicate:(i,a)=>a.effects.push(a.effects.length?v.cp(a.effects[0]):{fake:true}),
   substitution:(i,a)=>{if(a.effects.length)a.effects[0]=v.cp(a.response);else a.effects=[v.cp(a.response)];},
  };
  for(const [name,change]of Object.entries(changes))r[`${id}/attack/${name}`]=api=>{const p=factory();change(p.i,p.a);api.reject(p.i,p.a,'false-evidence');};
  for(const target of ['input','nested','shared-mutation'])r[`${id}/independence/${target}`]=api=>{
   const p=factory(),expected=JSON.stringify(p.a);api.accept(p.i,p.a);
   if(target==='shared-mutation'){
    if(p.i.receipt){p.i.receipt.response=p.a.response;p.a.response.shared='changed';}
    else {p.i.body.injected=p.a.effects;p.a.effects.push({shared:'changed'});}
    api.reject(p.i,p.a);return;
   }
   if(target==='input')p.i.ownerId='changed';
   else if(target==='nested')p.i.body.operationId='changed';
   if(JSON.stringify(p.a)!==expected)throw Error('EXPECTED_ALIAS');
   // Identity mutations must invalidate the unchanged candidate. For the
   // history branch the unused clock is not a source requirement.
   api.reject(p.i,p.a);
  };
 }
}
module.exports={register};
