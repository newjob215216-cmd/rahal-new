'use strict';
const {full,bike,cp,withWire}=require('./create-vectors.cjs');
const bikeFields=['id','ownerId','manufacturer','model','modelYear','configurationId','identityType','engineSize','currentMileage','nickname','color','description','plateNumber','vin','imageUrl','rahalMotorcycleId','status','createdAt','updatedAt','revision','garageAccessType','deletedAt','purgeAt'];
const paths=[
 ...bikeFields.flatMap(k=>['motorcycles.0.'+k,'response.row.'+k,'Y.0.payload.'+k,'publications.0.payload.'+k,'wire.body.'+k]),
 ...['id','motorcycleId','ownerId','status','startedAt','endedAt','createdAt','updatedAt'].map(k=>'ownerships.0.'+k),
 ...['rahalMotorcycleId','createdAt'].map(k=>'reservations.0.'+k),
 ...['ownerId','entityType','entityId','revision','clearEpoch','deletedAt','updatedAt'].map(k=>'Y.0.'+k),
 ...['cursor','ownerId','entityType','entityId','operation','revision','createdAt'].map(k=>'publications.0.'+k),
 'response.created','response.replayed','ownerId','operationId','termination','committedEffects','wire.status','wire.body.configurationTruth','wire.body.measurementAdjudication','wire.body.healthEligibility','wire.body.odometerAuthority',
];
const variants=['generated-private','explicit-values','existing-before','existing-after','ownership-conflict','ownership-absent','reservation-conflict','public-collision','exhausted','exhausted-unknown','late-reservation','late-motorcycle','late-ownership','late-publication','foreign-owner','unsupported-existing','wrong-catalog'];
function parent(o,p){return p.slice(0,-1).reduce((o,k)=>o[k],o);}
function variant(id,name){
 const p=full(id),{i,a}=p;
 if(name==='generated-private'){
  i.suppliedId=null;
  for(const r of [a.motorcycles[0],a.response.row,a.Y[0].payload,a.publications[0].payload])r.id='22222222-2222-4222-8222-222222222222';
  a.ownerships[0].motorcycleId='22222222-2222-4222-8222-222222222222';a.Y[0].entityId='22222222-2222-4222-8222-222222222222';a.publications[0].entityId='22222222-2222-4222-8222-222222222222';
 }
 if(name==='explicit-values'){
  Object.assign(i.body,{currentMileage:12.3456,nickname:42,color:false,plateNumber:123,vin:1234,imageUrl:'image',description:'ignored',status:'ignored',engineSize:'ignored'});i.garageAccessType='SUBSCRIPTION_ONLY';
  for(const r of [a.motorcycles[0],a.response.row,a.Y[0].payload,a.publications[0].payload])Object.assign(r,{currentMileage:'12.346',nickname:'42',color:'false',plateNumber:'123',vin:'1234',imageUrl:'image',garageAccessType:'SUBSCRIPTION_ONLY'});
 }
 if(['existing-before','existing-after','unsupported-existing','foreign-owner'].includes(name)){
  const row=cp(bike);row.updatedAt='2026-10-09T09:00:00.000Z';
  if(name==='existing-after'){i.attempts[0].inserted=false;i.attempts[0].existingAfter=row;}else{i.existingBefore=row;i.attempts=[];a.reservations=[];}
  a.motorcycles=[];a.ownerships=[];a.Y=[];a.publications=[];a.response.created=false;
  if(name==='unsupported-existing'){i.catalog[0].supported=false;p.reject=true;}
  if(name==='foreign-owner'){i.existingBefore.ownerId='foreign';p.reject=true;}
 }
 if(name==='wrong-catalog'){i.body.market='US';p.reject=true;}
 if(name==='ownership-conflict'){i.ownershipConflict=true;a.ownerships=[];}
 if(name==='ownership-absent'){i.ownershipTable=false;a.ownerships=[];}
 if(['reservation-conflict','public-collision'].includes(name)){
  const first={publicId:'RAHAL-MC-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',reserved:name==='public-collision',inserted:false,existingAfter:null,reservationCreatedAt:'2026-10-09T09:00:00.000Z'};i.attempts.unshift(first);
  if(first.reserved)a.reservations.unshift({rahalMotorcycleId:'RAHAL-MC-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',createdAt:'2026-10-09T09:00:00.000Z'});
 }
 if(name.startsWith('exhausted')){
  i.attempts=Array.from({length:5},(_,n)=>({publicId:'RAHAL-MC-'+String(n+1).repeat(32),reserved:n%2===0,inserted:false,existingAfter:null,reservationCreatedAt:'2026-10-09T09:00:00.000Z'}));
  a.reservations=[];a.motorcycles=[];a.ownerships=[];a.Y=[];a.publications=[];a.response={error:'Unable to assign a permanent motorcycle identity',created:false};
  if(name==='exhausted'){i.termination='ROLLBACK_CONFIRMED';a.termination='ROLLBACK_CONFIRMED';a.committedEffects=[];}
  else a.reservations=[1,3,5].map(n=>({rahalMotorcycleId:'RAHAL-MC-'+String(n).repeat(32),createdAt:'2026-10-09T09:00:00.000Z'}));
 }
 if(name.startsWith('late-')){
  i.failure=name.slice(5);p.a={id,dataClass:'EXPECTED',nativeProofVerified:false,ownerId:'owner',operationId:'op',scope:'catalog-parent-reservation-ownership-publication',termination:'NOT_ESTABLISHED',committedEffects:'not established',response:{error:'Synthetic statement failure'}};
 }
 withWire(p.a);return p;
}
function requirements(id){return ['33','34','35'].includes(id)?[...paths.map(x=>'create/field/'+x),...variants.map(x=>'create/branch/'+x),...['createdAt','updatedAt','ownershipId','ownershipStartedAt','ownershipCreatedAt','ownershipUpdatedAt','publicationAt','yUpdatedAt','cursor'].map(x=>'create/capture/'+x),...['false-exhaustion-success','false-receipt','false-epoch','generated-identity-substitution','sixth-attempt'].map(x=>'create/attack/'+x)]:[];}
function register(r){
 for(const id of ['33','34','35']){
  for(const path of paths)r[id+'/create/field/'+path]=api=>{const f=full(id);api.accept(f.i,f.a);const p=path.split('.');for(const value of [{fabricated:true},null]){const q=full(id);if(JSON.stringify(parent(q.a,p)[p.at(-1)])===JSON.stringify(value))continue;parent(q.a,p)[p.at(-1)]=value;api.reject(q.i,q.a,true);}const q=full(id);delete parent(q.a,p)[p.at(-1)];api.reject(q.i,q.a,true);};
  for(const name of variants)r[id+'/create/branch/'+name]=api=>{const p=variant(id,name);if(p.reject)api.reject(p.i,p.a);else{api.accept(p.i,p.a);p.a.response={created:true,fabricated:true};api.reject(p.i,p.a,true);}};
  for(const key of ['createdAt','updatedAt','ownershipId','ownershipStartedAt','ownershipCreatedAt','ownershipUpdatedAt','publicationAt','yUpdatedAt','cursor'])r[id+'/create/capture/'+key]=api=>{const p=full(id);api.accept(p.i,p.a);p.i.captures[key]='fabricated';api.reject(p.i,p.a,true);};
  for(const name of ['false-exhaustion-success','false-receipt','false-epoch','generated-identity-substitution','sixth-attempt'])r[id+'/create/attack/'+name]=api=>{
   const p=name==='false-exhaustion-success'||name==='sixth-attempt'?variant(id,'exhausted'):full(id);
   if(name==='false-exhaustion-success')p.a.response={created:true,row:cp(bike)};
   if(name==='false-receipt')p.a.receipt={operationId:'invented'};
   if(name==='false-epoch')p.a.Y[0].clearEpoch=2;
   if(name==='generated-identity-substitution')p.a.ownerships[0].id='22222222-2222-4222-8222-222222222222';
   if(name==='sixth-attempt')p.i.attempts.push(cp(p.i.attempts[0]));
   api.reject(p.i,p.a,true);
  };
 }
 const refs={'33':['full-persisted-motorcycle-defaults','generated-public-private-identity-integration'],'34':['full-reservation-persisted-fields','publication-result-and-exhaustion-integration'],'35':['full-ownership-defaults','ownership-reservation-branch-integration']};
 for(const [id,names]of Object.entries(refs))for(const name of names)r[id+'/'+name]=api=>{const p=full(id);api.accept(p.i,p.a);for(const branch of variants){const p=variant(id,branch);if(p.reject)api.reject(p.i,p.a);else api.accept(p.i,p.a);}};
}
module.exports={register,requirements,variant};
