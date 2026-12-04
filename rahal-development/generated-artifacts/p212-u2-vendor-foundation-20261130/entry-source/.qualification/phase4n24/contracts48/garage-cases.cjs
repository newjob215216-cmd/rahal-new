'use strict';
const {vector}=require('./sequence-vectors.cjs'),cp=structuredClone,cases=[];
function add(name,make){cases.push({name,make});}
for(const status of ['ACTIVE','GRACE_PERIOD','PAST_DUE','CANCELED'])add('plus/'+status,()=>{
 const p=vector('47');p.i.bikes=[{...cp(p.i.bikes[0]),id:'first'}, {...cp(p.i.bikes[0]),garageAccessType:'SUBSCRIPTION_ONLY'}];p.i.subscriptions=[{userId:'owner',status,currentPeriodEndsAt:'2030-01-01'}];
 for(const b of [p.a.motorcycles[0],p.a.Y[1].payload,p.a.publications[1].payload])b.garageAccessType='SUBSCRIPTION_ONLY';return p;
});
add('purchase-promotion',()=>{const p=vector('47');p.i.bikes=[{...cp(p.i.bikes[0]),id:'first'}, {...cp(p.i.bikes[0]),garageAccessType:'SUBSCRIPTION_ONLY'}];p.i.entitlements=[{userId:'owner',kind:'purchased_garage_slots',quantity:1,status:'ACTIVE',validUntil:'2000-01-01'}];p.a.preflightClassifications=[{id:'bike',garageAccessType:'OWNED',updatedAt:p.i.preflightAt}];return p;});
for(const name of ['no-plus','expired','equal','inactive','foreign','capacity-exhausted'])add('locked/'+name,()=>{
 const p=vector('47');p.i.bikes=[{...cp(p.i.bikes[0]),id:'first'},{...cp(p.i.bikes[0]),garageAccessType:'SUBSCRIPTION_ONLY'}];
 if(name!=='no-plus')p.i.subscriptions=[{userId:name==='foreign'?'other':'owner',status:name==='inactive'?'INACTIVE':'ACTIVE',currentPeriodEndsAt:name==='expired'?'2000-01-01':name==='equal'?p.i.preflightAt:'2030-01-01'}];
 if(name==='capacity-exhausted')p.i.bikes.splice(1,0,...Array.from({length:4},(_,n)=>({...cp(p.i.bikes[0]),id:'extra'+n})));
 p.a.stages=['preflight-lock','preflight-classify'];p.a.prepared=null;p.a.rides=[];p.a.motorcycles=[];p.a.Y=[];p.a.publications=[];p.a.receipt=null;p.a.result=null;p.a.wire={status:423,body:{error:'This motorcycle is locked by current garage entitlements',code:'GARAGE_MOTORCYCLE_LOCKED'}};return p;
});
for(const name of ['missing','foreign','deleted'])add('preflight-'+name,()=>{
 const p=vector('47');if(name==='missing')p.i.bikes=[];if(name==='foreign')p.i.bikes[0].ownerId='other';if(name==='deleted')p.i.bikes[0].deletedAt='2026-01-01';p.a.stages=['preflight-lock','preflight-classify'];p.a.prepared=null;p.a.rides=[];p.a.motorcycles=[];p.a.Y=[];p.a.publications=[];p.a.receipt=null;p.a.result=null;p.a.wire={status:404,body:{error:'Not found'}};return p;
});
function requirements(id){return id==='47'?cases.map(c=>'garage/'+c.name):[];}
function register(r){for(const c of cases)r['47/garage/'+c.name]=api=>{const p=c.make();if(p.a.prepared===null)p.a.claims=[];api.accept(p.i,p.a);p.a.preflightClassifications.push({fabricated:true});api.reject(p.i,p.a);};}
module.exports={requirements,register};
