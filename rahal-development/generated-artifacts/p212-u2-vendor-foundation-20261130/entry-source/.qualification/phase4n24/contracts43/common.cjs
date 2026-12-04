'use strict';
const c=require('../rows/core.cjs');
const {bodyHash}=require('../contracts39/semantic-input.cjs');
const {validateClassification}=require('../contracts36/garage-classification.cjs');
const clone=v=>structuredClone(v);
const empty=()=>({classification:[],entitlement:[],domain:[],Y:[],publication:[],receipt:[],audit:[],privacy:[],generated:[]});
function scope(i,a){
 c.exact(i,['callback','ownerId','clearEpoch','command','bike','prior','garage','captures','baseline']);
 c.assert.equal(i.callback,'sync-mutate');c.text(i.ownerId);c.integer(i.clearEpoch);
 c.json(i.command);c.text(i.command.operationId);c.text(i.command.entityId);
 c.assert.equal(i.command.clearEpoch,i.clearEpoch,'EPOCH');
 c.exact(i.captures,['dataClass','observed','origin','operationId','now','sqlNow','cursors','ids']);
 c.assert.equal(i.captures.dataClass,'EXPECTED');c.assert.equal(i.captures.observed,false);
 c.assert.equal(i.captures.origin,'EXPECTED_SERVER_CAPTURE');
 c.assert.equal(i.captures.operationId,i.command.operationId,'CAPTURE_OPERATION');
 c.time(i.captures.now);c.time(i.captures.sqlNow);
 c.assert(Array.isArray(i.captures.cursors));c.assert.equal(new Set(i.captures.cursors).size,i.captures.cursors.length);
 for(const cursor of i.captures.cursors){c.integer(cursor);c.assert(cursor>0);}
 c.json(i.captures.ids);c.json(i.baseline);c.json(i.bike);c.json(i.prior);
 c.exact(a,['dataClass','nativeProofVerified','callback','ownerId','operationId','clearEpoch','branch','effects','response','error']);
 c.assert.equal(a.dataClass,'EXPECTED');c.assert.equal(a.nativeProofVerified,false);
 for(const [key,value] of Object.entries({callback:'sync-mutate',ownerId:i.ownerId,operationId:i.command.operationId,clearEpoch:i.clearEpoch}))c.assert.equal(a[key],value,'SCOPE:'+key);
 c.exact(a.effects,Object.keys(empty()));c.json(a);
 if(i.bike){c.assert.equal(i.bike.ownerId,i.ownerId,'OWNER');c.assert.equal(i.bike.id,i.command.entityType==='ride'?i.command.motorcycleId:i.command.entityId,'BIKE');}
 if(i.prior){
  c.assert.equal(i.prior.ownerId,i.ownerId);c.assert.equal(i.prior.entityId,i.command.entityId);
  c.assert.equal(i.prior.entityType,i.command.entityType);
 }
}
function garage(i,branch,e){
 const g=i.garage;
 c.exact(g,['bikes','entitlements','subscriptions','includedExists']);
 c.assert(typeof g.includedExists==='boolean');c.json(g);
 const purchased=g.entitlements.filter(r=>r.userId===i.ownerId&&r.kind==='purchased_garage_slots'&&r.status==='ACTIVE').reduce((n,r)=>n+r.quantity,0);
 const plus=g.subscriptions.some(r=>r.userId===i.ownerId&&['ACTIVE','GRACE_PERIOD','PAST_DUE','CANCELED'].includes(r.status)&&r.currentPeriodEndsAt&&Date.parse(r.currentPeriodEndsAt)>Date.parse(i.captures.now));
 const ordered=g.bikes.filter(r=>r.ownerId===i.ownerId&&r.deletedAt===null).sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt)||(a.id<b.id?-1:a.id>b.id?1:0));
 // Reuse the retained physical classification validator. Its `after` is a
 // physical expectation, not the source helper's two-column return object.
 const rows=ordered.map(({id,ownerId,createdAt,garageAccessType,updatedAt})=>({id,ownerId,createdAt,garageAccessType,updatedAt}));
 const after=clone(rows),writes=[];let owned=0;
 for(const b of after){
  if(b.garageAccessType!==null){if(b.garageAccessType==='OWNED')owned++;continue;}
  const value=owned<1+purchased?'OWNED':'SUBSCRIPTION_ONLY';
  writes.push({id:b.id,before:null,after:value,updatedAt:i.captures.now});
  b.garageAccessType=value;b.updatedAt=i.captures.now;if(value==='OWNED')owned++;
 }
 for(const b of after){
  if(owned>=1+purchased)break;if(b.garageAccessType!=='SUBSCRIPTION_ONLY')continue;
  writes.push({id:b.id,before:'SUBSCRIPTION_ONLY',after:'OWNED',updatedAt:i.captures.now});
  b.garageAccessType='OWNED';b.updatedAt=i.captures.now;owned++;
 }
 validateClassification({callback:'sync-mutate',ownerId:i.ownerId,purchasedSlots:purchased,now:i.captures.now,bikes:rows},
  {callback:'sync-mutate',ownerId:i.ownerId,writes,after});
 e.classification=writes;
 const capacity=Math.max(1+purchased,plus?5:1+purchased);
 if(branch==='CREATE'){
  if(!g.includedExists)e.entitlement=[{id:`billing-entitlement:${i.ownerId}:included_garage`,userId:i.ownerId,kind:'included_garage',sourceType:'SYSTEM',sourceId:i.ownerId,quantity:1,status:'ACTIVE',validUntil:null,updatedAt:i.captures.now}];
  if(after.length>=capacity)return {error:'GARAGE_CAPACITY_EXCEEDED'};
 }else if(i.bike){
  const index=after.findIndex(r=>r.id===i.bike.id);
  if(index<0||index>=capacity||!(after[index].garageAccessType==='OWNED'||plus))return {error:'GARAGE_MOTORCYCLE_LOCKED'};
 }
 return {owned,purchased,plus,after};
}
function receipt(i,e,response){
 e.receipt=[{ownerId:i.ownerId,operationId:i.command.operationId,requestHash:bodyHash(i.command),response:clone(response)}];
}
function publish(i,e,type,id,payload,revision,prior=null,deleting=false){
 e.Y.push({before:clone(prior),after:{ownerId:i.ownerId,entityType:type,entityId:id,revision,clearEpoch:prior?.clearEpoch??i.clearEpoch,deletedAt:deleting?i.captures.now:null,payload:clone(payload),updatedAt:i.captures.now}});
 const cursor=i.captures.cursors[e.publication.length];c.integer(cursor);c.assert(cursor>0,'PUBLICATION_CAPTURE');
 e.publication.push({ownerId:i.ownerId,entityType:type,entityId:id,operation:deleting?'delete':'upsert',revision,payload:clone(payload),cursor,createdAt:i.captures.sqlNow});
}
function finish(i,a,branch,e,response,error=null){
 c.assert.equal(a.branch,branch,'BRANCH');c.assert.equal(a.error,error,'ERROR');
 c.assert.deepEqual(a.effects,e,'CALLBACK_EFFECTS');c.assert.deepEqual(a.response,response,'RESPONSE');
 return {dataClass:'EXPECTED',nativeProofVerified:false,branch};
}
function failure(i,a,code){return finish(i,a,'REJECTED',empty(),null,code);}
module.exports={c,clone,empty,scope,garage,receipt,publish,finish,failure};
