'use strict';
const {clear,cp}=require('./vectors.cjs');
function overlap(){
 const p=clear();
 p.i.fresh.bikes=[{id:'bike',ownerId:'owner',garageAccessType:'OWNED',revision:2,deletedAt:null,purgeAt:null,updatedAt:'2026-01-01T00:00:00.000Z',nickname:'Tourer'}];
 p.i.fresh.entities=[{ownerId:'owner',entityType:'motorcycle',entityId:'bike',revision:7,clearEpoch:1,deletedAt:null,payload:{id:'bike',nickname:'old'},updatedAt:'2026-01-01T00:00:00.000Z'}];
 p.i.fresh.publicationTimes={bike:'2026-10-08T10:00:00.001Z'};
 const a=p.a.effects[0];
 a.motorcycles=[{before:{id:'bike',ownerId:'owner',garageAccessType:'OWNED',revision:2,deletedAt:null,purgeAt:null,updatedAt:'2026-01-01T00:00:00.000Z',nickname:'Tourer'},
  after:{id:'bike',ownerId:'owner',garageAccessType:'OWNED',revision:3,deletedAt:'2026-10-08T10:00:00.000Z',purgeAt:'2026-11-07T10:00:00.000Z',updatedAt:'2026-10-08T10:00:00.000Z',nickname:'Tourer'}}];
 const payload='{"id":"bike","ownerId":"owner","garageAccessType":"OWNED","revision":3,"deletedAt":"2026-10-08T10:00:00.000Z","purgeAt":"2026-11-07T10:00:00.000Z","updatedAt":"2026-01-01T00:00:00.000Z","nickname":"Tourer"}';
 const first=()=>({ownerId:'owner',entityType:'motorcycle',entityId:'bike',revision:3,clearEpoch:5,deletedAt:'2026-10-08T10:00:00.000Z',payload:JSON.parse(payload),updatedAt:'2026-10-08T10:00:00.001Z'});
 a.syncEntities=[
  {before:{ownerId:'owner',entityType:'motorcycle',entityId:'bike',revision:7,clearEpoch:1,deletedAt:null,payload:{id:'bike',nickname:'old'},updatedAt:'2026-01-01T00:00:00.000Z'},after:first()},
  {before:first(),after:{ownerId:'owner',entityType:'motorcycle',entityId:'bike',revision:8,clearEpoch:5,deletedAt:'2026-10-08T10:00:00.000Z',payload:JSON.parse(payload),updatedAt:'2026-10-08T10:00:00.000Z'}}];
 a.syncChanges=[
  {ownerId:'owner',entityType:'motorcycle',entityId:'bike',operation:'delete',revision:3,payload:JSON.parse(payload)},
  {ownerId:'owner',entityType:'motorcycle',entityId:'bike',operation:'delete',revision:8,payload:{id:'bike',nickname:'old'}}];
 a.receipt.response.deleted=2;p.a.response.deleted=2;return p;
}
function excluded(){
 const p=clear();
 p.i.fresh.bikes=[
  {id:'null',ownerId:'owner',garageAccessType:null,revision:1,deletedAt:null,purgeAt:null,updatedAt:'2026-01-01T00:00:00.000Z'},
  {id:'locked',ownerId:'owner',garageAccessType:'SUBSCRIPTION_ONLY',revision:1,deletedAt:null,purgeAt:null,updatedAt:'2026-01-01T00:00:00.000Z'},
  {id:'foreign',ownerId:'other',garageAccessType:'OWNED',revision:1,deletedAt:null,purgeAt:null,updatedAt:'2026-01-01T00:00:00.000Z'}];
 p.i.fresh.entities=[{ownerId:'owner',entityType:'ride',entityId:'ride',revision:1,clearEpoch:1,deletedAt:null,payload:{motorcycleId:'locked'},updatedAt:'2026-01-01T00:00:00.000Z'}];
 return p;
}
function privacy(){
 const p=overlap();
 p.i.fresh.privacy={passport:[{id:'p',motorcycleId:'bike',revokedAt:null,updatedAt:'2026-01-01T00:00:00.000Z'}],sale:[{id:'s',motorcycleId:'bike',status:'ACTIVE',updatedAt:'2026-01-01T00:00:00.000Z'}],transfer:[{id:'t',motorcycleId:'bike',status:'ACTIVE',revokedAt:null,updatedAt:'2026-01-01T00:00:00.000Z'}],evidence:[{id:'e',motorcycleId:'bike'}]};
 p.a.effects[0].privacy={
  passport:[{before:{id:'p',motorcycleId:'bike',revokedAt:null,updatedAt:'2026-01-01T00:00:00.000Z'},after:{id:'p',motorcycleId:'bike',revokedAt:'2026-10-08T09:59:59.000Z',updatedAt:'2026-10-08T09:59:59.000Z'}}],
  sale:[{before:{id:'s',motorcycleId:'bike',status:'ACTIVE',updatedAt:'2026-01-01T00:00:00.000Z'},after:{id:'s',motorcycleId:'bike',status:'ARCHIVED',updatedAt:'2026-10-08T09:59:59.000Z'}}],
  transfer:[{before:{id:'t',motorcycleId:'bike',status:'ACTIVE',revokedAt:null,updatedAt:'2026-01-01T00:00:00.000Z'},after:{id:'t',motorcycleId:'bike',status:'REVOKED',revokedAt:'2026-10-08T09:59:59.000Z',updatedAt:'2026-10-08T09:59:59.000Z'}}],
  evidence:[{before:{id:'e',motorcycleId:'bike'},after:null}]};return p;
}
module.exports={overlap,excluded,privacy};
