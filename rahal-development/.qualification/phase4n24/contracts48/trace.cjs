'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),{registry,required}=require('./gate.cjs'),{validate,execute}=require('./manifest.cjs');
function encode(v){if(v instanceof Date)return {$type:'Date',value:Number.isFinite(v.getTime())?v.toISOString():'Invalid Date'};if(v===undefined)return {$type:'undefined'};if(typeof v==='number'&&!Number.isFinite(v))return {$type:'Number',value:String(v)};if(Array.isArray(v))return v.map(encode);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,encode(x)]));return v;}
const reg=registry(),records={},cells=[];
for(const[id,requiredCells]of Object.entries(required()))for(const cell of requiredCells){
 const refs=[];assert.equal(typeof reg[cell.testReference],'function');
 function record(i,a,accepted){let observed;try{observed={returned:execute(i)};}catch(e){observed={thrown:e.message};}const value=encode({input:i,independentCandidate:a,accepted,observed}),key=crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');records[key]=value;refs.push(key);}
 reg[cell.testReference]({accept(i,a){validate(i,a);record(i,a,true);},reject(i,a){assert.throws(()=>validate(i,a));record(i,a,false);}});
 assert(refs.length&&cell.source.length);
 cells.push({...cell,command:`node .qualification/phase4n24/contracts48/run.cjs ${id}`,oracle:'Declared literal vectors or retained independent expectations; never candidate execution',records:refs});
}
console.log(JSON.stringify({dataClass:'PURE_TEST_EVIDENCE',nativeProofVerified:false,cells,records}));
