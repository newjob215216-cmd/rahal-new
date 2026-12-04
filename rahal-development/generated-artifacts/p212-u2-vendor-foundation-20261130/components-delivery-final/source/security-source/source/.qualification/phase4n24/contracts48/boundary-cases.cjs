'use strict';
const {vector}=require('./sequence-vectors.cjs'),{independentHash}=require('../contracts40/harness.cjs'),cases=[];
function add(id,name,make){cases.push({id,name,make});}
for(const value of [undefined,null,false,123,''])add('46','optional-receipt-'+typeof value+'-'+String(value),()=>{const p=vector('46',false);p.i.body.operationId=value;return p;});
for(const[key,value,status,error,code]of [
 ['route',null,400,'Route must be an array','INVALID_RIDE'],
 ['operationId','x'.repeat(257),400,'Invalid operationId','INVALID_RIDE'],
 ['startedAt','bad',400,'Invalid startedAt',null],
 ['startedAt','2026-01-01T00:00:00.1234567Z',503,'Storage unavailable',null],
 ['clientRequestId',null,400,'startedAt and clientRequestId are required',null],
 ['distanceKm',-1,400,'Invalid distanceKm','INVALID_RIDE'],
 ['route',Array(21601).fill(null),413,'Route may contain at most 21600 points','ROUTE_TOO_LARGE'],
 ['odometer_truth',true,403,'Owner commands cannot assign server-owned mileage authority or verification','ODOMETER_AUTHORITY_FORBIDDEN'],
])for(const id of ['44','46','48'])add(id,'error/'+key+'/'+status,()=>{
 const p=vector(id,id!=='46');p.i.body[key]=value;p.a.stages=['preflight-lock','preflight-classify','prepare'];p.a.prepared=null;p.a.rides=[];p.a.motorcycles=[];p.a.Y=[];p.a.publications=[];p.a.receipt=null;p.a.result=null;p.a.wire={status,body:code?{error,code}:{error}};return p;
});
for(const id of ['43','44','48'])add(id,'body-Date-hash',()=>{const p=vector(id);p.i.body.startedAt=new Date('2026-01-01');p.a.receipt.requestHash=independentHash({kind:'ride-create',motorcycleId:'bike',body:p.i.body});return p;});
function requirements(id){return cases.filter(c=>c.id===id).map(c=>'boundary/'+c.name);}
function register(r){for(const c of cases)r[c.id+'/boundary/'+c.name]=api=>{const p=c.make();if(p.a.prepared===null)p.a.claims=[];else if(p.a.receipt)for(const claim of p.a.claims)claim.row.requestHash=p.a.receipt.requestHash;api.accept(p.i,p.a);p.a.receipt={fabricated:true};api.reject(p.i,p.a);};}
module.exports={requirements,register};
