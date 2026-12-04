'use strict';
const {vector,service}=require('./sequence-vectors.cjs'),{independentHash}=require('../contracts40/harness.cjs');
const cp=structuredClone,cases=[];
function add(id,name,make){cases.push({id,name,make});}
function hash(p){if(p.a.receipts.length)p.a.receipts[0].requestHash=independentHash({kind:'motorcycle-create',body:p.i.parent.body});}
function changeMileage(p,input,stored,event,numeric){
 p.i.parent.body.currentMileage=input;
 function walk(x){if(!x||typeof x!=='object')return;for(const[k,v]of Object.entries(x)){if(k==='currentMileage')x[k]=stored;else walk(v);}}walk(p.a);
 p.a.mileage[0].mileage=event;p.a.mileage[0].operationHash=independentHash({motorcycleId:'bike',mileage:numeric,source:'INITIAL_OWNER_REPORTED'});hash(p);
}
for(const [name,input,stored,event,n]of [['null',null,'0.000','0.0',0],['empty','', '0.000','0.0',0],['string','12.3456','12.346','12.3',12.3456],['boolean',true,'1.000','1.0',1],['number',4.55,'4.550','4.5',4.55]])add('36','mileage-'+name,()=>{const p=vector('36');changeMileage(p,input,stored,event,n);return p;});
for(const id of ['36','37','38','40'])for(const mode of ['before','after']){
 add(id,'existing-'+mode,()=>{
  const p=service(id),row=cp(p.a.parent.motorcycles[0]);
  p.i.parent.body.initialService={broken:true};hash(p);
  if(mode==='before'){p.i.parent.existingBefore=row;p.i.parent.attempts=[];p.a.parent.reservations=[];}
  else{p.i.parent.attempts[0].inserted=false;p.i.parent.attempts[0].existingAfter=row;}
  p.a.parent.motorcycles=[];p.a.parent.ownerships=[];p.a.parent.Y=[];p.a.parent.publications=[];p.a.parent.response.created=false;p.a.parent.wire.status=200;p.a.result.created=false;p.a.wire.status=200;
  p.a.mileage=[];p.a.maintenance=[];p.a.history=[];p.a.stages=['access','parent','profile','receipt'];return p;
 });
}
for(const [name,value]of [['null',null],['string','ignored'],['false',false],['number',1]])add('37','service-absent-'+name,()=>{const p=vector('37');p.i.parent.body.initialService=value;hash(p);return p;});
function serviceError(p,stage,status=409){
 p.a.stages=p.a.stages.slice(0,p.a.stages.indexOf(stage)+1);p.a.maintenance=[];p.a.history=cp(p.i.history);p.a.receipts=[];p.a.parent.Y=[];p.a.parent.publications=[];p.a.result=null;p.a.wire={status,body:{error:status===409?'Motorcycle ID is unavailable':'Storage unavailable'}};
}
for(const[key,value,name]of [['completedAt',null,'null-date'],['completedAt','bad','invalid-date'],['performedWork',' ','empty-work'],['performedWork',5,'nonstring-work'],['completedMileage',-1,'negative'],['completedMileage','NaN','nonfinite']])add('37','service-invalid-'+name,()=>{const p=service('37');p.i.parent.body.initialService[key]=value;serviceError(p,'service-parse');return p;});
add('37','service-array-invalid',()=>{const p=service('37');p.i.parent.body.initialService=[];serviceError(p,'service-parse');return p;});
add('37','rounding-and-history-equal',()=>{const p=service('37');changeMileage(p,12.7,'12.700','12.7',12.7);p.i.parent.body.initialService.completedMileage='11.5';p.i.history=[{id:'old',motorcycleId:'bike',completedMileage:12,completedAt:'2027-01-01'},{id:'foreign',motorcycleId:'other',completedMileage:1000}];for(const r of p.a.maintenance)r.completedMileage=12;p.a.history=[...cp(p.i.history),...cp(p.a.maintenance)];hash(p);return p;});
for(const name of ['above-current','below-history'])add('37',name,()=>{const p=service('37');if(name==='above-current')p.i.parent.body.initialService.completedMileage=1;else p.i.history=[{id:'old',motorcycleId:'bike',completedMileage:1}];serviceError(p,'history',503);return p;});
add('37','null-provider-notes',()=>{const p=service('37');Object.assign(p.i.parent.body.initialService,{providerName:null,notes:null});for(const r of [...p.a.history,...p.a.maintenance]){r.providerName=null;r.notes=null;}hash(p);return p;});
add('38','existing-profile-no-owner-scope',()=>{const p=vector('38');p.i.profileConflict=true;p.i.profileBaseline={id:'existing',configurationId:'cfg',status:'VERIFIED',facts:{retained:true},profileVersion:8};p.a.profiles=[];return p;});
add('38','concurrent-profile-conflict',()=>{const p=vector('38');p.i.profileConflict=true;p.a.profiles=[];return p;});
function bike(id,type=null){return {id,ownerId:'owner',deletedAt:null,createdAt:'2020-01-01',garageAccessType:type};}
function capacity(p,used,owned,sub,capacity,plus,purchased,permitted,type,assignments=[]){
 p.a.classifications=assignments.map(([id,garageAccessType])=>({id,garageAccessType,updatedAt:p.i.now}));
 p.a.access={includedGarage:1,purchasedGarageSlots:purchased,plusSubscription:plus,premiumAi:plus,capacity,used,available:Math.max(0,capacity-used),ownedMotorcycles:owned,subscriptionOnlyMotorcycles:sub,lockedMotorcycles:plus?Math.max(0,used-capacity):sub+Math.max(0,owned-(1+purchased))};
 if(!permitted){p.a.stages=['access'];p.a.parent=null;p.a.mileage=[];p.a.profiles=[];p.a.receipts=[];p.a.result=null;p.a.wire={status:409,body:{error:`Garage capacity is ${capacity}; delete a motorcycle or obtain verified entitlement`,code:'GARAGE_CAPACITY_EXCEEDED'}};}
 else if(type==='SUBSCRIPTION_ONLY'){
  function walk(x){if(x&&typeof x==='object')for(const[k,v]of Object.entries(x))if(k==='garageAccessType')x[k]=type;else walk(v);}walk(p.a);
 }
}
for(const status of ['ACTIVE','GRACE_PERIOD','PAST_DUE','CANCELED','EXPIRED','INACTIVE'])add('39','subscription-'+status,()=>{
 const p=vector('39');p.i.bikes=[bike('a','OWNED')];p.i.subscriptions=[{userId:'owner',status,currentPeriodEndsAt:'2030-01-01'}];
 const plus=['ACTIVE','GRACE_PERIOD','PAST_DUE','CANCELED'].includes(status);capacity(p,1,1,0,plus?5:1,plus,0,plus,'SUBSCRIPTION_ONLY');return p;
});
for(const [name,date,user]of [['expired','2020-01-01','owner'],['equal','2026-10-09T09:00:00.006Z','owner'],['null',null,'owner'],['foreign','2030-01-01','other']])add('39','subscription-'+name,()=>{const p=vector('39');p.i.bikes=[bike('a','OWNED')];p.i.subscriptions=[{userId:user,status:'ACTIVE',currentPeriodEndsAt:date}];capacity(p,1,1,0,1,false,0,false);return p;});
add('39','plus-exhausted',()=>{const p=vector('39');p.i.bikes=Array.from({length:5},(_,n)=>bike('b'+n,n===0?'OWNED':'SUBSCRIPTION_ONLY'));p.i.subscriptions=[{userId:'owner',status:'ACTIVE',currentPeriodEndsAt:'2030-01-01'}];capacity(p,5,1,4,5,true,0,false);return p;});
add('39','purchased-promotes-and-permits',()=>{const p=vector('39');p.i.entitlements=[{userId:'owner',kind:'purchased_garage_slots',status:'ACTIVE',quantity:2,validUntil:'2000-01-01'}];p.i.bikes=[bike('b','SUBSCRIPTION_ONLY'),bike('a')];capacity(p,2,2,0,3,false,2,true,'OWNED',[['a','OWNED'],['b','OWNED']]);return p;});
add('39','never-demote-owned',()=>{const p=vector('39');p.i.bikes=[bike('a','OWNED'),bike('b','OWNED')];capacity(p,2,2,0,1,false,0,false);return p;});
add('39','null-classifications-exhausted',()=>{const p=vector('39');p.i.bikes=[bike('b'),bike('a')];capacity(p,2,1,1,1,false,0,false,undefined,[['a','OWNED'],['b','SUBSCRIPTION_ONLY']]);return p;});
add('39','excluded-entitlements-and-bikes',()=>{const p=vector('39');p.i.entitlements=[{userId:'other',kind:'purchased_garage_slots',status:'ACTIVE',quantity:9},{userId:'owner',kind:'purchased_garage_slots',status:'INACTIVE',quantity:9}];p.i.bikes=[{...bike('a'),ownerId:'other'},{...bike('b'),deletedAt:'2025-01-01'}];return p;});
for(const expiry of [null,'2030-01-01','2020-01-01'])add('39','premium-'+expiry,()=>{const p=vector('39');p.i.entitlements=[{userId:'owner',kind:'premium_ai',status:'ACTIVE',quantity:1,validUntil:expiry}];p.a.access.premiumAi=expiry!=='2020-01-01';return p;});
for(const id of ['36','37','38','40'])for(const key of ['mileageId','profileId','maintenanceId','accessAt','mileageAt','sqlNow'])add(id,'capture-'+key,()=>{const p=service(id);p.i[key]=key.endsWith('Id')?'99999999-9999-4999-8999-999999999999':'2030-01-01T00:00:00.000Z';p.reject=true;return p;});
add('36','distinct-application-clock-captures',()=>{const p=vector('36');p.i.mileageAt='2026-10-09T09:00:00.008Z';p.a.mileage[0].recordedAt='2026-10-09T09:00:00.008Z';return p;});
for(const id of ['36','37','38','40'])add(id,'generated-private-parent-composition',()=>{
 const p=service(id),newId='22222222-2222-4222-8222-222222222222';p.i.parent.suppliedId=null;delete p.i.parent.body.id;
 function replace(x){if(!x||typeof x!=='object')return;for(const[k,v]of Object.entries(x)){if(v==='bike')x[k]=newId;else if(v==='motorcycle-create-mileage:bike')x[k]='motorcycle-create-mileage:'+newId;else replace(v);}}
 replace(p.a);p.a.mileage[0].operationHash=independentHash({motorcycleId:newId,mileage:0,source:'INITIAL_OWNER_REPORTED'});hash(p);return p;
});
for(const id of ['37','40'])add(id,'existing-without-receipt',()=>{
 const template=cases.find(c=>c.id===id&&c.name==='existing-before'),p=template.make();delete p.i.parent.body.operationId;p.a.stages.pop();p.a.receipts=[];return p;
});
add('39','capacity-before-invalid-catalog',()=>{const p=vector('39');p.i.bikes=[bike('a','OWNED')];p.i.parent.catalog=[];capacity(p,1,1,0,1,false,0,false);return p;});
for(const [name,change,status,message,code]of [
 ['missing',p=>delete p.i.parent.body.configurationId,409,'Motorcycle ID is unavailable'],
 ['unsupported',p=>p.i.parent.catalog[0].supported=false,409,'Not yet supported','NOT_YET_SUPPORTED'],
 ['mismatch',p=>p.i.parent.body.market='wrong',400,'Configuration identity does not match catalog','CONFIGURATION_IDENTITY_MISMATCH'],
])add('41','catalog-'+name,()=>{const p=vector('41');change(p);p.a.stages=['access','parent'];p.a.parent=null;p.a.mileage=[];p.a.profiles=[];p.a.receipts=[];p.a.result=null;p.a.wire={status,body:code?{error:message,code}:{error:message}};return p;});
add('41','foreign-existing-parent',()=>{const p=vector('41');p.i.parent.existingBefore={...cp(p.a.parent.motorcycles[0]),ownerId:'foreign'};p.i.parent.attempts=[];p.a.stages=['access','parent'];p.a.parent=null;p.a.mileage=[];p.a.profiles=[];p.a.receipts=[];p.a.result=null;p.a.wire={status:409,body:{error:'Motorcycle ID is unavailable'}};return p;});
for(const id of ['38','40'])add(id,'existing-other-configuration',()=>{
 const p=cases.find(c=>c.id===id&&c.name==='existing-before').make();
 p.i.parent.existingBefore.configurationId='previous-cfg';
 function replace(x){if(!x||typeof x!=='object')return;for(const[k,v]of Object.entries(x)){if(v==='cfg')x[k]='previous-cfg';else replace(v);}}replace(p.a);
 return p;
});
function requirements(id){return cases.filter(c=>c.id===id).map(c=>'state/'+c.name);}
function register(r){for(const c of cases)r[c.id+'/state/'+c.name]=api=>{const p=c.make();if(p.reject)api.reject(p.i,p.a);else{api.accept(p.i,p.a);p.a.wire={status:200,body:{fabricated:true}};api.reject(p.i,p.a);}};}
module.exports={requirements,register};
