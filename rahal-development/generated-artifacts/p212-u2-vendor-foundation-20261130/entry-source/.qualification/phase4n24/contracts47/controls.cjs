'use strict';
const assert=require('node:assert/strict'),{gate,registry,required}=require('./gate.cjs');
let count=0;const partial=Object.fromEntries(Object.entries(required()).map(([id,cells])=>[id,cells.slice(0,5)]));
assert(gate(registry(),partial,false).closed);count++;
for(const id of Object.keys(partial))for(const kind of ['missing','metadata','empty','duplicate']){
 const r=registry(),key=id+'/positive';
 if(kind==='missing')delete r[key];
 if(kind==='metadata')r[key]={asserted:true};
 if(kind==='empty')r[key]=()=>{};
 if(kind==='duplicate')r[key]=r[id+'/false-field'];
 assert(!gate(r,partial,false).closed);count++;
}
for(const id of Object.keys(partial)){
 const reduced=required();reduced[id]=reduced[id].slice(1);assert(!gate(registry(),reduced).closed);count++;
 const r=registry(),ref=required()[id][5].testReference;r[ref]=r[id+'/positive'];assert(!gate(r).closed);count++;
}
assert(gate().closed);count++;
console.log(`COMPLETE: ${count} controls; full inventory restored CLOSED`);
