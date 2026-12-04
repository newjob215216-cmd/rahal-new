'use strict';
const v=require('./vectors.cjs'),clear=require('./clear-vectors.cjs');
function entityOnly(){
 const p=clear.excluded();
 p.i.fresh.entities=[{ownerId:'owner',entityType:'motorcycle',entityId:'null',revision:7,clearEpoch:1,deletedAt:null,payload:{id:'null'},updatedAt:'2026-01-01T00:00:00.000Z'}];
 p.a.effects[0].syncEntities=[{before:{ownerId:'owner',entityType:'motorcycle',entityId:'null',revision:7,clearEpoch:1,deletedAt:null,payload:{id:'null'},updatedAt:'2026-01-01T00:00:00.000Z'},after:{ownerId:'owner',entityType:'motorcycle',entityId:'null',revision:8,clearEpoch:5,deletedAt:'2026-10-08T10:00:00.000Z',payload:{id:'null'},updatedAt:'2026-10-08T10:00:00.000Z'}}];
 p.a.effects[0].syncChanges=[{ownerId:'owner',entityType:'motorcycle',entityId:'null',revision:8,operation:'delete',payload:{id:'null'}}];
 p.a.effects[0].receipt.response.deleted=1;p.a.response.deleted=1;return p;
}
function register(r){
 r['17/selection-asymmetries']=api=>{
  const p=entityOnly();api.accept(p.i,p.a);
  p.a.effects[0].motorcycles.push({id:'null'});api.reject(p.i,p.a,'false-evidence');
  const excluded=clear.excluded();
  excluded.i.fresh.entities.push({ownerId:'owner',entityType:'motorcycle',entityId:'locked',revision:7,clearEpoch:1,deletedAt:null,payload:{},updatedAt:'2026-01-01T00:00:00.000Z'});
  excluded.i.fresh.bikes.push({id:'deleted',ownerId:'owner',garageAccessType:'OWNED',revision:1,deletedAt:'2026-01-01T00:00:00.000Z',purgeAt:null,updatedAt:'2026-01-01T00:00:00.000Z'});
  excluded.i.fresh.entities.push({ownerId:'other',entityType:'ride',entityId:'foreign',revision:1,clearEpoch:1,deletedAt:null,payload:{},updatedAt:'2026-01-01T00:00:00.000Z'});
  excluded.i.fresh.entities.push({ownerId:'owner',entityType:'ride',entityId:'deleted',revision:1,clearEpoch:1,deletedAt:'2026-01-01T00:00:00.000Z',payload:{},updatedAt:'2026-01-01T00:00:00.000Z'});
  api.accept(excluded.i,excluded.a);excluded.a.response.deleted=4;api.reject(excluded.i,excluded.a);
 };
 r['21/prior-live-Y']=api=>{
  const p=v.tombstone();
  p.i.fresh.prior={ownerId:'owner',entityType:'ride',entityId:'ride',revision:7,clearEpoch:3,deletedAt:null};
  p.a.effects[0].before={ownerId:'owner',entityType:'ride',entityId:'ride',revision:7,clearEpoch:3,deletedAt:null};
  p.a.effects[0].after.revision=8;p.a.effects[0].after.clearEpoch=3;p.a.effects[1].revision=8;
  api.accept(p.i,p.a);p.a.effects[0].after.clearEpoch=4;api.reject(p.i,p.a);
 };
 r['21/generated-fields-and-request-time']=api=>{
  const p=v.tombstone();
  p.i.fresh.captures={changeCreatedAt:'2026-10-08T09:59:59.950Z',receiptCreatedAt:'2026-10-08T09:59:59.950Z'};
  p.a.effects[1].createdAt='2026-10-08T09:59:59.950Z';p.a.effects[2].status='applied';p.a.effects[2].createdAt='2026-10-08T09:59:59.950Z';
  api.accept(p.i,p.a);
  p.i.body.recordedAt='2026-10-08T10:05:00.000Z';api.reject(p.i,p.a);
 };
}
module.exports={register};
