'use strict';
function base(){return {i:{id:'42',complete:'parser',body:{startedAt:'2026-01-01T00:00:00Z',clientRequestId:'client'},motorcycleId:'bike',generatedId:'11111111-1111-4111-8111-111111111111'},a:{id:'42',dataClass:'EXPECTED',nativeProofVerified:false,prepared:{id:'11111111-1111-4111-8111-111111111111',motorcycleId:'bike',startedAt:new Date('2026-01-01T00:00:00Z'),clientRequestId:'client'},operationId:null}};}
const cases=[];
function add(name,edit){cases.push({name,edit});}
for(const [name,v,expected]of [
 ['Date',new Date('2026-01-01T00:00:00Z'),new Date('2026-01-01T00:00:00Z')],
 ['number',1767225600000,new Date('2026-01-01T00:00:00Z')],
 ['date-only','2026-01-01',new Date('2026-01-01T00:00:00Z')],
 ['PG-micro','2026-01-01 01:00:00.123456+01','2026-01-01T00:00:00.123456Z'],
 ['offset-micro','2026-01-01T01:00:00.1234+01:00','2026-01-01T00:00:00.123400Z'],
 ['zero-micro','2026-01-01T00:00:00.123000Z',new Date('2026-01-01T00:00:00.123Z')],
])for(const key of ['startedAt','endedAt'])add(key+'/'+name,p=>{p.i.body[key]=v;p.a.prepared[key]=expected;});
for(const k of ['distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh']){
 for(const [name,v]of [['null',null],['zero',0],['string','12'],['space',' 1 '],['max',k==='durationSeconds'?604800:1000000]])add(k+'/'+name,p=>{p.i.body[k]=v;p.a.prepared[k]=v;});
 for(const[name,v]of [['negative',-1],['empty',''],['bool',true],['object',{}],['NaN',NaN],['infinity',Infinity],['above-max',k==='durationSeconds'?604801:1000001]])add(k+'/reject-'+name,p=>{p.i.body[k]=v;p.reject=true;});
}
for(const [name,v]of [['null',null],['empty',''],['object',{}],['bool',false],['invalid','garbage'],['too-precise','2026-01-01T00:00:00.1234567Z'],['invalid-Date',new Date(NaN)]])add('date-reject/'+name,p=>{p.i.body.startedAt=v;p.reject=true;});
for(const[name,v]of [['null',null],['string','x'],['object',{}],['oversize',Array(21601).fill(null)]])add('route-reject/'+name,p=>{p.i.body.route=v;p.reject=true;});
for(const[name,v]of [['empty',[]],['null-point',[null]],['max',Array(21600).fill(null)],['aliases',[{lat:90,lon:-180,telemetry:{anything:true}}]],['point-Date',[{latitude:0,longitude:0,timestamp:new Date('2026-01-01')}]],['numeric-telemetry',[{latitude:-90,longitude:180,accuracy:'0',altitude:-100,speed:'1',heading:360}]]])add('route/'+name,p=>{p.i.body.route=v;p.a.prepared.route=structuredClone(v);});
for(const key of ['startLocation','endLocation'])for(const[name,v]of [['null',null],['empty',{}],['alias',{lat:0,lng:0}],['extra',{foo:'bar'}]])add(key+'/'+name,p=>{p.i.body[key]=v;p.a.prepared[key]=structuredClone(v);});
for(const[key,v]of [['latitude',91],['longitude',181],['latitude','0'],['accuracy',-1],['speed',-1],['heading',361],['timestamp',null]])add('coordinate-reject/'+key+'/'+typeof v,p=>{p.i.body.route=[{latitude:0,longitude:0,[key]:v}];p.reject=true;});
for(const[name,v]of [['empty',{}],['array',[]],['number',1]])add('point-reject/'+name,p=>{p.i.body.route=[v];p.reject=true;});
add('client-absent',p=>{delete p.i.body.clientRequestId;p.reject=true;});
add('client-long',p=>{p.i.body.clientRequestId='x'.repeat(257);p.reject=true;});
add('duration-fraction',p=>{p.i.body.durationSeconds=1.5;p.reject=true;});
add('end-before-start',p=>{p.i.body.endedAt='2025-01-01';p.reject=true;});
add('micro-order',p=>{p.i.body.startedAt='2026-01-01T00:00:00.123457Z';p.i.body.endedAt='2026-01-01T00:00:00.123456Z';p.reject=true;});
add('route-order',p=>{p.i.body.route=[{lat:0,lon:0,timestamp:2},{lat:0,lon:0,timestamp:1}];p.reject=true;});
add('empty-caller-id',p=>{p.i.body.id='';p.a.prepared.id='';});
add('ignored-authority-fields',p=>{p.i.body.createdAt='ignored';p.i.body.motorcycleId='wrong';});
add('operation-present',p=>{p.i.body.operationId='op';p.a.operationId='op';});
add('operation-empty',p=>{p.i.body.operationId='';});
add('operation-long',p=>{p.i.body.operationId='x'.repeat(257);p.reject=true;});
for(const key of ['endedAt','distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh','startLocation','endLocation','syncStatus'])add('optional-null/'+key,p=>{p.i.body[key]=null;p.a.prepared[key]=null;});
for(const value of [undefined,null,false,123,{}])add('operation-ignored/'+String(value),p=>{p.i.body.operationId=value;});
add('sync-status-preserved',p=>{p.i.body.syncStatus='custom';p.a.prepared.syncStatus='custom';});
add('client-max-length',p=>{p.i.body.clientRequestId='c'.repeat(256);p.a.prepared.clientRequestId='c'.repeat(256);});
add('operation-max-length',p=>{p.i.body.operationId='o'.repeat(256);p.a.operationId='o'.repeat(256);});
add('id-generated-nonstring',p=>{p.i.body.id=5;});
add('caller-id',p=>{p.i.body.id='caller';p.a.prepared.id='caller';});
add('optional-undefined-dropped',p=>{p.i.body.endedAt=undefined;p.i.body.route=undefined;});
add('route-equal-times',p=>{const route=[{lat:0,lng:0,timestamp:0},null,{lat:0,lon:0,timestamp:0}];p.i.body.route=route;p.a.prepared.route=structuredClone(route);});
add('alias-null-fallback',p=>{const route=[{latitude:null,lat:0,longitude:null,lng:null,lon:0}];p.i.body.route=route;p.a.prepared.route=structuredClone(route);});
add('alias-primary-precedence',p=>{const route=[{latitude:0,lat:100,longitude:0,lng:1000}];p.i.body.route=route;p.a.prepared.route=structuredClone(route);});
add('micro-equal',p=>{p.i.body.startedAt='2026-01-01T00:00:00.123456Z';p.i.body.endedAt='2026-01-01T00:00:00.123456Z';p.a.prepared.startedAt='2026-01-01T00:00:00.123456Z';p.a.prepared.endedAt='2026-01-01T00:00:00.123456Z';});
add('rollover-precise-rejected',p=>{p.i.body.startedAt='2026-02-30T00:00:00.123456Z';p.reject=true;});
for(const [key,value]of [['startedAt',{}],['endedAt',true],['clientRequestId',3],['startLocation',[]],['endLocation','x']])add('typed-error/'+key,p=>{p.i.body[key]=value;p.reject=true;});
function requirements(id){return id==='42'?cases.map(c=>'parser/'+c.name):[];}
function register(r){for(const c of cases)r['42/parser/'+c.name]=api=>{const p=base();c.edit(p);if(p.reject)api.reject(p.i,p.a);else{api.accept(p.i,p.a);p.a.prepared.fabricated=true;api.reject(p.i,p.a);}};}
module.exports={requirements,register};
