'use strict';
const {vector}=require('./sequence-vectors.cjs'),{independentHash}=require('../contracts40/harness.cjs');
const cases=[],cp=structuredClone;function add(id,name,make){cases.push({id,name,make});}
function walk(x,fn){if(x&&typeof x==='object'&&!(x instanceof Date)){fn(x);for(const v of Object.values(x))walk(v,fn);}}
function hash(p){const h=independentHash({kind:'ride-create',motorcycleId:p.i.motorcycleId,body:p.i.body});if(p.a.receipt)p.a.receipt.requestHash=h;for(const c of p.a.claims)c.row.requestHash=h;}
function duplicate(p){p.i.inserted=false;p.i.duplicate=cp(p.a.result.row);p.a.rides=[];p.a.motorcycles=[];p.a.Y=cp(p.i.priorY);p.a.publications=[];p.a.result.duplicate=true;p.a.wire.body.duplicate=true;p.a.wire.status=200;if(p.a.receipt)p.a.receipt.response.duplicate=true;p.a.stages=p.a.stages.slice(0,p.a.stages.indexOf('insert')+1).concat('duplicate',p.a.receipt?['receipt']:[]);}
function truncate(p,stage,status=503,error='Storage unavailable',code){
 const stages=p.a.stages,n=stages.indexOf(stage);p.a.stages=stages.slice(0,n+1);
 p.a.claims=p.a.claims.filter(c=>n>stages.indexOf(c.phase==='probe'?'probe-claim':'final-claim'));
 if(n<=stages.indexOf('insert'))p.a.rides=[];
 if(n<=stages.indexOf('mileage'))p.a.motorcycles=[];
 if(n<=stages.indexOf('receipt'))p.a.receipt=null;
 const k=stages.indexOf('ride-Y');if(n<=k){p.a.Y=cp(p.i.priorY);p.a.publications=[];}else if(n<=stages.indexOf('motorcycle-Y')){p.a.Y=p.a.Y.slice(0,1);p.a.publications=n<=stages.indexOf('ride-publication')?[]:p.a.publications.slice(0,1);}else p.a.publications=p.a.publications.slice(0,1);
 p.a.result=null;p.a.wire={status,body:code?{error,code}:{error}};
 if(['prepare','preflight-lock','preflight-classify'].includes(stage))p.a.prepared=null;
}
for(const id of ['44','45','46','47','48']){
 add(id,'insert',()=>vector(id,id!=='46'));
 add(id,'duplicate',()=>{const p=vector(id,id!=='46');duplicate(p);return p;});
 add(id,'duplicate-historical-identity',()=>{const p=vector(id,id!=='46');duplicate(p);p.i.duplicate.id='previous-ride';p.a.result.row.id='previous-ride';p.a.wire.body.row.id='previous-ride';if(p.a.receipt)p.a.receipt.response.row.id='previous-ride';return p;});
 add(id,'duplicate-missing',()=>{const p=vector(id,id!=='46');duplicate(p);p.i.duplicate=null;p.a.receipt=null;p.a.stages=p.a.stages.filter(s=>s!=='receipt');p.a.result=null;p.a.wire={status:400,body:{error:'Ride retry could not be resolved'}};return p;});
 add(id,'duplicate-mismatch',()=>{const p=vector(id,id!=='46');duplicate(p);p.i.duplicate.distanceKm='3.0';p.a.receipt=null;p.a.stages=p.a.stages.filter(s=>s!=='receipt');p.a.result=null;p.a.wire={status:409,body:{error:'Ride clientRequestId was reused with a different payload',code:'IDEMPOTENCY_HASH_MISMATCH'}};return p;});
 for(const stage of vector(id,id!=='46').a.stages)add(id,'failure/'+stage,()=>{const p=vector(id,id!=='46');p.i.failure=stage;truncate(p,stage);return p;});
 for(const key of ['generatedId','sqlNow','rideYAt','bikeYAt'])add(id,'capture/'+key,()=>{const p=vector(id,id!=='46');p.i[key]='changed';p.reject=true;return p;});
 add(id,'caller',()=>{const p=vector(id,id!=='46');p.i.body.id='caller';walk(p.a,x=>{for(const k of ['id','entityId'])if(x[k]==='11111111-1111-4111-8111-111111111111')x[k]='caller';});hash(p);return p;});
 add(id,'returned-bike-absent',()=>{const p=vector(id,id!=='46');p.i.returnedBike=false;p.a.Y.pop();p.a.publications.pop();p.a.stages.splice(-2);return p;});
 for(const status of ['active','pending','recording','in_progress','in-progress','ACTIVE'])add(id,'active/'+status,()=>{const p=vector(id,id!=='46');p.i.body.syncStatus=status;p.a.prepared.syncStatus=status;walk(p.a,x=>{if(x.id==='11111111-1111-4111-8111-111111111111'&&x.createdAt)x.syncStatus=status;});p.a.motorcycles=[];p.a.Y[1].revision=1;p.a.Y[1].payload=cp(p.i.bikes[0]);p.a.publications[1].revision=1;p.a.publications[1].payload=cp(p.i.bikes[0]);hash(p);return p;});
 for(const epoch of [0,1,99])add(id,'prior-epoch/'+epoch,()=>{const p=vector(id,id!=='46');p.i.priorY=[{ownerId:'owner',entityType:'ride',entityId:p.a.result.row.id,revision:9,clearEpoch:epoch,deletedAt:null,payload:{old:true},updatedAt:'old'},{ownerId:'other',entityType:'ride',entityId:p.a.result.row.id,revision:7,clearEpoch:epoch}];p.a.Y.splice(1,0,cp(p.i.priorY[1]));return p;});
 add(id,'null-classification',()=>{const p=vector(id,id!=='46');p.i.bikes[0].garageAccessType=null;p.a.preflightClassifications=[{id:'bike',garageAccessType:'OWNED',updatedAt:p.i.preflightAt}];return p;});
 add(id,'tombstone',()=>{const p=vector(id,id!=='46');p.i.tombstone=true;truncate(p,'tombstone',400,'Ride ID has an owner-scoped deletion tombstone');return p;});
}
function leaves(x,p=[],out=[]){if(x&&typeof x==='object'&&!(x instanceof Date)&&Object.keys(x).length)for(const k of Object.keys(x))leaves(x[k],[...p,k],out);else out.push(p);return out;}
const pathsFor=id=>leaves(vector(id,id!=='46').a);
for(const id of ['43','44','45','46','47','48']){
 add(id,'exact-decimal-mileage',()=>{
  const p=vector(id,id!=='46');p.i.bikes[0].currentMileage='25.005';p.i.body.distanceKm='2.5555';p.a.prepared.distanceKm='2.5555';
  walk(p.a,x=>{if(x.id==='11111111-1111-4111-8111-111111111111'&&x.createdAt)x.distanceKm='2.556';if(x.currentMileage)x.currentMileage='27.561';});hash(p);return p;
 });
 add(id,'all-nonnull-fields',()=>{
  const p=vector(id,id!=='46'),patch={endedAt:'2026-01-01T01:00:00.000Z',durationSeconds:'3600',averageSpeedKmh:'2.15',maxSpeedKmh:'3.25',route:[null,{lat:0,lon:0,timestamp:'2026-01-01T00:00:00.000Z',telemetry:{z:2,a:1}}],startLocation:{lat:0,lng:0},endLocation:{latitude:1,longitude:2},syncStatus:'completed'};
  Object.assign(p.i.body,patch);Object.assign(p.a.prepared,cp(patch),{endedAt:new Date(patch.endedAt)});
  walk(p.a,x=>{if(x.id==='11111111-1111-4111-8111-111111111111'&&x.createdAt)Object.assign(x,cp(patch),{durationSeconds:3600,averageSpeedKmh:'2.2',maxSpeedKmh:'3.3'});});hash(p);return p;
 });
 add(id,'absent-distance-default',()=>{
  const p=vector(id,id!=='46');delete p.i.body.distanceKm;delete p.a.prepared.distanceKm;
  walk(p.a,x=>{if(x.id==='11111111-1111-4111-8111-111111111111'&&x.createdAt)x.distanceKm=null;});
  p.a.motorcycles=[];p.a.Y[1].revision=1;p.a.Y[1].payload=cp(p.i.bikes[0]);p.a.publications[1].revision=1;p.a.publications[1].payload=cp(p.i.bikes[0]);p.a.wire.body.row.measurementAdjudication.states.observed=false;hash(p);return p;
 });
}
function requirements(id){return [...cases.filter(c=>c.id===id).map(c=>'sequence/'+c.name),...(['44','45','46','47','48'].includes(id)?pathsFor(id).map(p=>'sequence/field/'+p.join('.')):[])];}
function register(r){
 for(const c of cases)r[c.id+'/sequence/'+c.name]=api=>{const p=c.make();if(p.reject)api.reject(p.i,p.a);else{api.accept(p.i,p.a);p.a.committedEffects=[];api.reject(p.i,p.a);}};
 for(const id of ['44','45','46','47','48'])for(const path of pathsFor(id))r[id+'/sequence/field/'+path.join('.')]=api=>{const p=vector(id,id!=='46');api.accept(p.i,p.a);let obj=p.a;for(const k of path.slice(0,-1))obj=obj[k];delete obj[path.at(-1)];api.reject(p.i,p.a);};
}
module.exports={requirements,register};
