'use strict';
const cases=[];function add(name,kind,value,expected,extra={},reject=false){cases.push({name,i:{id:'43',complete:'codec',kind,value,...extra},a:{id:'43',value:expected,nativeProofVerified:false},reject});}
for(const[precision,scale,limit]of [[10,3,'9999999.999'],[6,1,'99999.9']]){
 for(const [name,value,a,b]of [['zero',0,'0.000','0.0'],['negative-zero',-0,'0.000','0.0'],['string','  +12.3456  ','12.346','12.3'],['number',12.3456,'12.346','12.3'],['negative','-1.2345','-1.235','-1.2'],['half','0.05','0.050','0.1'],['underflow','1e-100','0.000','0.0'],['scientific','1.5e2','150.000','150.0'],['carry','9.9995','10.000','10.0']])add(`${scale}/${name}`,'decimal',value,scale===3?a:b,{precision,scale});
 add(`${scale}/max`,'decimal',limit,limit,{precision,scale});
 for(const [name,value]of [['overflow',scale===3?'9999999.9995':'99999.95'],['bad','abc'],['NaN',NaN],['infinity',Infinity],['empty',''],['null',null],['bool',true],['object',{}]])add(`${scale}/invalid-${name}`,'decimal',value,null,{precision,scale},true);
}
for(const[name,value,expected]of [['Date',new Date('2026-01-01'),'2026-01-01T00:00:00.000Z'],['number',1767225600000,'2026-01-01T00:00:00.000Z'],['offset','2026-01-01T01:00:00.123456+01:00','2026-01-01T00:00:00.123456Z'],['PG','2026-01-01 01:00:00.1234+01','2026-01-01T00:00:00.123400Z'],['zero-micro','2026-01-01T00:00:00.123000Z','2026-01-01T00:00:00.123Z'],['date-only','2026-01-01','2026-01-01T00:00:00.000Z']])add('date/'+name,'date',value,expected);
for(const[name,value]of [['null',null],['invalid','bad'],['empty',''],['bool',false],['object',{}],['Date',new Date(NaN)]])add('date/invalid-'+name,'date',value,null,{},true);
const defaults={startedAt:null,endedAt:null,distanceKm:null,durationSeconds:null,averageSpeedKmh:null,maxSpeedKmh:null,route:null,startLocation:null,endLocation:null,syncStatus:'synced',clientRequestId:null};
function sem(name,value,patch){add('semantic/'+name,'semantic',value,JSON.stringify({...defaults,...patch}));}
sem('defaults',{},{});sem('explicit-null',Object.fromEntries(Object.keys(defaults).map(k=>[k,null])),{syncStatus:null});
for(const field of Object.keys(defaults)){
 sem(field+'/undefined',{[field]:undefined},{});
 if(['distanceKm','averageSpeedKmh','maxSpeedKmh'].includes(field))for(const[value,out]of [[0,'0.0'],['1.25','1.3'],[1.15,'1.1'],['1e2','100.0'],['NaN','NaN'],[Infinity,'Infinity'],['','0.0']])sem(field+'/'+String(value),{[field]:value},{[field]:out});
}
for(const[value,out]of [[0,'0'],['0012','12'],['1e2','100'],['1.5','1.5'],['NaN','NaN']])sem('duration/'+value,{durationSeconds:value},{durationSeconds:out});
sem('Date',{startedAt:new Date('2026-01-01')},{startedAt:'2026-01-01T00:00:00.000Z'});
sem('offset-is-not-canonicalized',{startedAt:'2026-01-01T01:00:00+01:00'},{startedAt:'2026-01-01T01:00:00+01:00'});
sem('micro-preserved',{startedAt:'2026-01-01T00:00:00.123456Z'},{startedAt:'2026-01-01T00:00:00.123456Z'});
sem('ignored-identity',{id:'different',motorcycleId:'other',createdAt:'different'}, {});
for(const field of ['route','startLocation','endLocation']){
 const value={z:1,a:{z:new Date('2026-01-01'),a:[null,1,'1']}},expected={a:{a:[null,1,'1'],z:'2026-01-01T00:00:00.000Z'},z:1};
 sem(field+'/nested',{[field]:field==='route'?[null,value]:value},{[field]:field==='route'?[null,expected]:expected});
}
for(const[value,out]of [[null,null],['',''],[12,'12'],[false,'false']])add('text/'+String(value),'text',value,out);
add('text/nul','text','a\0b',null,{},true);
function requirements(id){return id==='43'?cases.map(c=>'codec/'+c.name):[];}
function register(r){for(const c of cases)r['43/codec/'+c.name]=api=>{const i=structuredClone(c.i),a=structuredClone(c.a);if(c.reject)api.reject(i,a);else{api.accept(i,a);a.value='fabricated';api.reject(i,a);}};}
module.exports={requirements,register};
