'use strict';
const assert=require('node:assert/strict'),{gate,registry}=require('./gate.cjs');
let n=0;
for(const id of ['50','51','52','53','54','55','56']){
 const r=registry();for(const k of Object.keys(r))if(r[k].id===id)delete r[k];
 assert.equal(gate(r).ids[id].status,'BLOCKED — FIXTURE DEFECT');n++;
}
assert.equal(gate().closed,false);n++;
console.log(`COMPLETE: ${n} fail-closed controls; missing obligations cannot close`);
