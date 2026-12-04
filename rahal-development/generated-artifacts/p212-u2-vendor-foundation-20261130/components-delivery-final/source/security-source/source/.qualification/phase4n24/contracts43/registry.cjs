'use strict';
const v=require('./vectors.cjs'),create=require('./create-vectors.cjs');
const {independentHash}=require('../contracts40/harness.cjs');
const clone=v.copy;
function freeze(x){if(x&&typeof x==='object'){Object.freeze(x);for(const value of Object.values(x))freeze(value);}return x;}
function registry(){
 const r={};
 const add=(id,name,factory,category='positive')=>{
  r[id+'/branch/'+name]={category,run(api){const {i,a}=factory();api.accept(i,a,a.branch);}};
 };
 for(const name of ['insert','active','zero','update-finalize','update-finalized','delete','absent-delete'])add('08',name,()=>v.rideCase(name));
 for(const name of ['claimed','fallback','foreign-owner','different-key','existing','delete'])add('09',name,()=>v.stateCase(name),['claimed','fallback'].includes(name)?'negative':'positive');
 add('09','same-owner-other-bike',()=>{const p=v.stateCase('claimed');p.i.baseline.sessions[0].motorcycleId='else';return p;},'negative');
 add('09','no-competing-write',()=>v.stateCase('claimed'),'negative');
 for(const name of ['equal','numeric','date','prior','mismatch'])add('10',name,()=>v.duplicateCase(name),name==='mismatch'?'negative':'positive');
 for(const name of ['absent-mileage','present-mileage','zero-mileage','engine-language','profile-exists','entitlement-exists','ownership-conflict','retry','exhaustion'])add('11',name,()=>create.pair(name),name==='exhaustion'?'negative':'positive');
 for(const name of ['change','null-empty','same','multi','equal-mileage','reason'])add('12',name,()=>v.profileCase(name));
 for(const name of ['present','absent','prior-high','privacy'])add('13',name,()=>v.deleteCase(name));
 const negative=(id,name,factory,edit,code)=>add(id,name,()=>{const p=factory();edit(p.i);p.a=v.reject(code);return p;},'negative');
 negative('08','collision',()=>v.rideCase('insert'),i=>i.baseline.collision=true,'ENTITY_ID_CONFLICT');
 negative('08','revision',()=>v.rideCase('update-finalized'),i=>i.command.expectedRevision=1,'REVISION_CONFLICT');
 negative('08','negative-distance',()=>v.rideCase('insert'),i=>i.command.data.distanceKm=-1,'INVALID_SYNC_ENTITY');
 negative('08','fractional-duration',()=>v.rideCase('insert'),i=>i.command.data.durationSeconds=1.5,'INVALID_SYNC_ENTITY');
 negative('08','route-invalid',()=>v.rideCase('insert'),i=>i.command.data.route=[{latitude:91,longitude:0}],'INVALID_SYNC_ENTITY');
 add('08','nonconsecutive-cursors',()=>{const p=v.rideCase('insert');p.i.captures.cursors=[41,99];p.a.effects.publication[1].cursor=99;return p;});
 add('08','bike-epoch-replacement',()=>{const p=v.rideCase('insert');p.i.baseline.motorcyclePrior=v.copy({ownerId:'owner',entityType:'motorcycle',entityId:'bike',revision:9,clearEpoch:1,deletedAt:null,payload:{old:true},updatedAt:v.O});p.a.effects.Y[0].before={ownerId:'owner',entityType:'motorcycle',entityId:'bike',revision:9,clearEpoch:1,deletedAt:null,payload:{old:true},updatedAt:v.O};return p;});
 for(const [name,value,expected]of [['microseconds','2026-10-08T08:00:00.123456Z','2026-10-08T08:00:00.123456Z'],['numeric-rounding','4.0005','4.001']]){
  add('08',name,()=>{
   const p=v.rideCase('insert'),cmd=v.command();const field=name==='microseconds'?'startedAt':'distanceKm';
   p.i.command.data[field]=value;cmd.data[field]=value;
   p.a.effects.domain[0].after[field]=expected;p.a.effects.Y[1].after.payload[field]=expected;p.a.effects.publication[1].payload[field]=expected;p.a.response.entity[field]=expected;p.a.effects.receipt[0].response.entity[field]=expected;
   if(name==='numeric-rounding'){
    p.a.effects.domain[1].after.currentMileage='104.001';p.a.effects.Y[0].after.payload.currentMileage='104.001';p.a.effects.publication[0].payload.currentMileage='104.001';
   }
   p.a.effects.receipt[0].requestHash=independentHash(cmd);return p;
  });
 }
 add('10','nested-order',()=>{
  const p=v.duplicateCase('equal'),cmd=v.command();
  p.i.command.data.route=[{longitude:2,latitude:1}];cmd.data.route=[{longitude:2,latitude:1}];
  p.i.baseline.duplicate.route=[{latitude:1,longitude:2}];
  p.a.response.entity.route=[{latitude:1,longitude:2}];p.a.effects.receipt[0].response.entity.route=[{latitude:1,longitude:2}];
  p.a.effects.receipt[0].requestHash=independentHash(cmd);return p;
 });
 add('10','same-id-not-duplicate',()=>{const p=v.rideCase('insert');p.i.baseline.duplicate=JSON.parse(v.rideJSON);return p;});
 negative('10','duration-difference',()=>v.duplicateCase('equal'),i=>i.command.data.durationSeconds=61,'IDEMPOTENCY_HASH_MISMATCH');
 for(const [name,edit,code]of [
  ['unsupported',i=>i.baseline.catalog[0].supported=false,'NOT_YET_SUPPORTED'],
  ['catalog-case',i=>i.command.data.manufacturer='honda','INVALID_SYNC_ENTITY'],
  ['catalog-variant',i=>i.command.data.variant=null,'INVALID_SYNC_ENTITY'],
  ['catalog-market',i=>i.command.data.market='US','INVALID_SYNC_ENTITY'],
  ['catalog-year',i=>i.command.data.modelYear=2023,'INVALID_SYNC_ENTITY'],
  ['missing-configuration',i=>delete i.command.data.configurationId,'INVALID_SYNC_ENTITY'],
  ['invalid-mileage',i=>i.command.data.currentMileage=-1,'INVALID_SYNC_ENTITY'],
  ['numeric-string-mileage',i=>i.command.data.currentMileage='12','INVALID_SYNC_ENTITY'],
 ])negative('11',name,()=>create.pair(),edit,code);
 for(const [name,edit,code]of [
  ['vin-invalid',i=>i.command.data.vin='INVALID','INVALID_SYNC_ENTITY'],
  ['plate-invalid',i=>i.command.data.plateNumber='@','INVALID_SYNC_ENTITY'],
  ['operational',i=>i.command.data.status='ready','PROFILE_FIELD_IMMUTABLE'],
  ['identity',i=>i.command.data.model='other','CATALOG_IDENTITY_IMMUTABLE'],
  ['unknown-field',i=>i.command.data.extra='no','INVALID_SYNC_ENTITY'],
 ])negative('12',name,()=>v.profileCase('change'),edit,code);
 const baseline={'08':()=>v.rideCase('insert'),'09':()=>v.stateCase('claimed'),'10':()=>v.duplicateCase('equal'),'11':()=>create.pair(),'12':()=>v.profileCase('multi'),'13':()=>v.deleteCase('privacy'),'14':()=>v.profileCase('multi')};
 for(const [id,factory]of Object.entries(baseline)){
  const edits={
   callback:(i,a)=>a.callback='legacy-ride-create',operation:(i,a)=>a.operationId='other',
   motorcycle:(i,a)=>{if(i.bike)i.bike.id='other';else i.command.entityId='other';},
   owner:(i,a)=>a.ownerId='other',epoch:(i,a)=>a.clearEpoch=99,identity:(i,a)=>{if(id==='09')i.command.data.clientRequestId='other';else i.command.entityId='other';},
   branch:(i,a)=>a.branch='REPLAY',
   'missing-effect':(i,a)=>{if(a.effects.receipt.length)a.effects.receipt=[];else a.error=null;},
   'extra-effect':(i,a)=>a.effects.domain.push({table:'history',after:{id:'fake'}}),
   'duplicate-effect':(i,a)=>{if(a.effects.receipt.length)a.effects.receipt.push(clone(a.effects.receipt[0]));else a.effects.receipt.push({fake:true});},
   child:(i,a)=>a.effects.domain.push({table:'rides',after:{id:'fabricated'}}),
   Y:(i,a)=>a.effects.Y.push({fake:true}),publication:(i,a)=>a.effects.publication.push({fake:true}),
   receipt:(i,a)=>a.effects.receipt.push({fake:true}),generated:(i,a)=>a.effects.generated.push({key:'caller',value:'fake'}),
   substitution:(i,a)=>{a.effects.domain=clone(a.effects.Y.length?a.effects.Y:[{receipt:'not-domain'}]);},
  };
  for(const [name,edit]of Object.entries(edits))r[`${id}/attack/${name}`]={category:['callback','operation','motorcycle','owner','epoch','identity'].includes(name)?'authority':'false-evidence',run(api){
   const {i,a}=factory();const unchanged=clone(a.effects.publication);
   edit(i,a);
   if(name==='child'||name==='substitution')api.equal(a.effects.publication,unchanged);
   api.reject(i,a);
  }};
  for(const target of ['input','nested','authority','generated','frozen'])r[`${id}/independence/${target}`]={category:'independence',run(api){
   const {i,a}=factory(),before=JSON.stringify(a),expected=freeze(a);
   api.accept(i,a,a.branch);
   if(target==='input')i.command.operationId='mutated';
   if(target==='nested')i.command.data.nested={mutated:true};
   if(target==='authority')i.ownerId='mutated';
   if(target==='generated')i.captures.ids.mutation={value:'mutated'};
   api.equal(JSON.stringify(expected),before);
   api.frozen(()=>{expected.effects.receipt.push({});});
  }};
 }
 const rideFields=['id','motorcycleId','startedAt','endedAt','distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh','route','startLocation','endLocation','syncStatus','clientRequestId','createdAt','deletedAt','purgeAt'];
 for(const field of rideFields)for(const branch of ['insert','update-finalize','delete'])r[`08/physical/${branch}/${field}`]={category:'false-evidence',run(api){
  const p=v.rideCase(branch);if(branch==='delete')p.a.effects.domain[0].before[field]={forged:true};else p.a.effects.domain[0].after[field]={forged:true};
  api.reject(p.i,p.a);
 }};
 const bikeFields=['id','ownerId','manufacturer','model','modelYear','configurationId','identityType','engineSize','currentMileage','nickname','color','description','plateNumber','vin','imageUrl','rahalMotorcycleId','status','createdAt','updatedAt','revision','garageAccessType','deletedAt','purgeAt'];
 for(const field of bikeFields)r[`11/physical/create/${field}`]={category:'false-evidence',run(api){const p=create.pair();p.a.effects.domain[1].after[field]={forged:true};api.reject(p.i,p.a);}};
 require('./extra-registry.cjs').register(r);
 return r;
}
module.exports={registry};
