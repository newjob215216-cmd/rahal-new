'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),{registry,required}=require('./gate.cjs'),{validate,execute}=require('./manifest.cjs');
function encode(value){
 if(value instanceof Date)return {$type:'Date',value:Number.isFinite(value.getTime())?value.toISOString():'Invalid Date'};
 if(typeof value==='number'&&!Number.isFinite(value))return {$type:'Number',value:String(value)};
 if(value===undefined)return {$type:'undefined'};
 if(Array.isArray(value))return value.map(encode);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,encode(v)]));
 return value;
}
const source={
 '36':['garage.ts:382–394','rahal.ts:1052–1075'],
 '37':['garage.ts:402–419','maintenanceCommand.ts:69–141','rahal.ts:765–796'],
 '38':['garage.ts:395–401','rahal.ts:309–321'],
 '39':['garageAccess.ts:34–195','garage.ts:317–322'],
 '40':['garage.ts:420–435','syncPrimitives.ts:39–55'],
 '41':['garage.ts:27–41,286–435','configurationTruth.ts:43–99','odometerAuthority.ts:55–102','evidenceAuthority.ts:62–80'],
 '42':['garage.ts:870–888','privateHistory.ts:1–112,202–233','canonicalHealthInputManifest.ts:53–69'],
};
const reg=registry(),records={},cells=[];
for(const[id,requirements]of Object.entries(required()))for(const cell of requirements){
 const recordIds=[];
 function record(i,a,accepted){
  let observed;try{observed={returned:execute(i)};}catch(e){observed={thrown:e.message};}
  const record=encode({input:i,candidate:a,accepted,observed});
  const key=crypto.createHash('sha256').update(JSON.stringify(record)).digest('hex');records[key]=record;recordIds.push(key);
 }
 reg[cell.testReference]({accept(i,a){validate(i,a);record(i,a,true);},reject(i,a){assert.throws(()=>validate(i,a));record(i,a,false);}});
 cells.push({...cell,source:source[id],command:`node .qualification/phase4n24/contracts47/run.cjs ${id}`,oracle:'Independent vectors or declared case literals; not execute() output',records:recordIds});
}
assert(cells.every(c=>c.source.length&&c.records.length&&c.records.every(id=>records[id])));
console.log(JSON.stringify({dataClass:'PURE_TEST_EVIDENCE',nativeProofVerified:false,cells,records}));
