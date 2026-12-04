'use strict';
const {vector}=require('./sequence-vectors.cjs'),{independentHash}=require('../contracts40/harness.cjs'),cp=structuredClone,cases=[];
function add(id,name,make){cases.push({id,name,make});}
for(const id of ['44','48'])for(const when of ['early','late']){
 function base(){
  const p=vector(id),row={...cp(p.a.result.row),id:'historical-id',motorcycleId:'historical-bike',createdAt:'2020-01-01'};
  const prior={ownerId:'owner',operationId:'ride-create:op',requestHash:independentHash({kind:'ride-create',motorcycleId:'bike',body:p.i.body}),response:{row,duplicate:false,extra:'historical'}};
  p.i.probeClaimed=when==='late';p.i.probePrior=cp(prior);p.i.finalClaimed=false;p.i.finalPrior=cp(prior);
  p.a.stages=p.a.stages.slice(0,p.a.stages.indexOf(when==='early'?'probe-claim':'final-claim')+1);
  p.a.claims=p.a.claims.slice(0,when==='early'?0:1);
  p.a.rides=[];p.a.motorcycles=[];p.a.Y=[];p.a.publications=[];p.a.receipt=null;p.a.result=cp(prior.response);
  p.a.wire.status=200;Object.assign(p.a.wire.body,{extra:'historical'});Object.assign(p.a.wire.body.row,row);p.a.wire.body.row.odometerAuthority.scope.motorcycleId='historical-bike';
  return p;
 }
 add(id,when+'/historical',base);
 add(id,when+'/missing-receipt',()=>{const p=base();p.i[when==='early'?'probePrior':'finalPrior']=null;p.a.result=null;p.a.wire={status:503,body:{error:'Storage unavailable'}};return p;});
 add(id,when+'/mismatch',()=>{const p=base();p.i[when==='early'?'probePrior':'finalPrior'].requestHash='different';p.a.result=null;p.a.wire={status:409,body:{error:'hash',code:'IDEMPOTENCY_HASH_MISMATCH'}};return p;});
 for(const[key,value]of [['startedAt','2026-01-02'],['distanceKm',3],['clientRequestId','other'],['id','caller'],['ignoredField','hash-significant'],['route',[null]]])add(id,when+'/context-'+key,()=>{
  const p=base();p.i.body[key]=value;
  if(key==='startedAt')p.a.prepared.startedAt=new Date('2026-01-02');else if(key!=='ignoredField')p.a.prepared[key]=cp(value);
  for(const c of p.a.claims)c.row.requestHash=independentHash({kind:'ride-create',motorcycleId:'bike',body:p.i.body});
  p.a.result=null;p.a.wire={status:409,body:{error:'hash',code:'IDEMPOTENCY_HASH_MISMATCH'}};return p;
 });
 if(when==='late')add(id,'owner-lock-before-replay',()=>{const p=base();p.i.failure='owner-lock';p.a.stages.pop();p.a.result=null;p.a.wire={status:503,body:{error:'Storage unavailable'}};return p;});
}
function requirements(id){return cases.filter(c=>c.id===id).map(c=>'replay/'+c.name);}
function register(r){for(const c of cases)r[c.id+'/replay/'+c.name]=api=>{const p=c.make();api.accept(p.i,p.a);p.a.result={fabricated:true};api.reject(p.i,p.a);};}
module.exports={requirements,register};
