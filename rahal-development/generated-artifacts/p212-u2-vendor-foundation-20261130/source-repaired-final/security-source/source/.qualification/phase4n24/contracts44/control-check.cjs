'use strict';
const assert=require('node:assert/strict');
const {gate,evaluate}=require('./gate.cjs'),{required,effects}=require('./requirements.cjs'),{registry}=require('./registry.cjs');
let checks=0,attempts=0;
const run=(r,m)=>{const g=evaluate(r,m);attempts+=g.assertions;return g;};
const complete=(r,m,e)=>{const g=gate(r,m,e);attempts+=g.assertions;return g;};
for(const id of Object.keys(required())){
 const baseline=Object.fromEntries(Object.entries(registry()).filter(([ref])=>ref.startsWith(id+'/'))),key=required()[id].find(x=>baseline[x.testReference]).testReference;
 const missing={...baseline};delete missing[key];
 assert(run(missing,required()).ids[id].missing.includes(key));checks++;
 for(const replacement of [null,{metadata:true},()=>{}]){
  const changed={...baseline,[key]:replacement};assert(run(changed,required()).ids[id].invalid.includes(key));checks++;
 }
 const m=required(),other=m[id].find(x=>x.testReference!==key&&baseline[x.testReference]);
 if(other){
  const changed={...baseline,[other.testReference]:baseline[key]};
  assert(run(changed,m).ids[id].invalid.includes(other.testReference));checks++;
 }
 const restored=complete(baseline);assert.equal(restored.ids[id].status,'CLOSED');checks++;
 const removed=required();removed[id]=removed[id].filter(x=>x.testReference!==key);
 assert(complete(baseline,removed).ids[id].missing.includes(key));checks++;
 const absentEffects=effects();absentEffects[id]=[];
 assert(complete(baseline,required(),absentEffects).ids[id].missing.includes('required-effects'));checks++;
 console.log('PASS',id,'negative controls and restoration; remaining gaps stay visible');
}
console.log(`COMPLETE: ${checks} controls; ${checks} outer assertions; ${attempts} nested manifest assertions`);
