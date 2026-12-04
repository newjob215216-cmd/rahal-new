'use strict';
const assert=require('node:assert/strict'),{gate,registry,required}=require('./gate.cjs');
let count=0;
const matrix=Object.fromEntries(Object.entries(required()).map(([id,cells])=>[id,cells.filter(c=>Object.hasOwn(registry(),c.testReference))]));
assert(gate(registry(),matrix,false).closed);count++;
for(const id of Object.keys(matrix)){
 for(const mode of ['missing','metadata','no-assertion','duplicate']){
  const r=registry(),ref=matrix[id][0].testReference;
  if(mode==='missing')delete r[ref];
  if(mode==='metadata')r[ref]={asserted:true};
  if(mode==='no-assertion')r[ref]=()=>{};
  if(mode==='duplicate')r[ref]=r[matrix[id][1].testReference];
  assert(!gate(r,matrix,false).closed);count++;
 }
}
for(const id of Object.keys(matrix)){
 const reduced=structuredClone(matrix);reduced[id]=reduced[id].slice(1);assert(!gate(registry(),reduced).closed);count++;
 const r=registry(),ref=matrix[id].find(c=>c.requirement.includes('/')).testReference;r[ref]=r[id+'/positive'];assert(!gate(r).closed);count++;
}
assert(gate().closed);count++;
console.log(`COMPLETE: ${count} control assertions; restored full inventory CLOSED`);
