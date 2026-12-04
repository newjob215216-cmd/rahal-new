'use strict';
const assert=require('node:assert/strict'),{gate,registry,required}=require('./gate.cjs');let n=0;
const subset=Object.fromEntries(Object.entries(required()).map(([id,c])=>[id,c.slice(0,5)]));
assert(gate(registry(),subset,false).closed);n++;
for(const id of Object.keys(subset))for(const kind of ['missing','metadata','empty','duplicate']){
 const r=registry(),key=id+'/positive';if(kind==='missing')delete r[key];if(kind==='metadata')r[key]={asserted:true};if(kind==='empty')r[key]=()=>{};if(kind==='duplicate')r[key]=r[id+'/false-field'];assert(!gate(r,subset,false).closed);n++;
}
for(const id of Object.keys(subset))for(const cell of required()[id].slice(5,7)){
 const matrix=required();matrix[id]=matrix[id].filter(c=>c.testReference!==cell.testReference);assert(!gate(registry(),matrix).closed);n++;
 const r=registry();r[cell.testReference]=api=>{const p=require('./vectors.cjs').vector(id);api.accept(p.i,p.a);};assert(!gate(r).closed);n++;
}
assert(gate().closed);n++;console.log(`COMPLETE: ${n} controls; full inventory restored CLOSED`);
