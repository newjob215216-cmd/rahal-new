'use strict';
const {evaluate:gate}=require('./gate.cjs'),{registry}=require('./registry.cjs'),{required}=require('./requirements.cjs');
const lane=process.argv[2];
const allowed={field:['physical','request','update-request','numeric','identifier'],attachment:['attachment'],late:['late'],authority:['authority'],separation:['separation','independence']};
if(!Object.hasOwn(allowed,lane))throw Error('NAMED_SUITE_REQUIRED');
const requirements=required(),tests=registry();
for(const id of Object.keys(requirements))requirements[id]=requirements[id].filter(key=>allowed[lane].includes(key.split('/')[1]));
const result=gate(requirements,tests);
result.scope=lane;result.adjudicatesIds=false;
result.inapplicableIds=Object.keys(requirements).filter(id=>requirements[id].length===0);
console.log(JSON.stringify(result));
const rows=Object.entries(result.ids).filter(([id])=>requirements[id].length>0).map(([,row])=>row);
console.log('COUNTS',JSON.stringify({checks:rows.reduce((n,r)=>n+r.executed.length,0),assertions:rows.reduce((n,r)=>n+r.executed.reduce((m,t)=>m+t.assertions,0),0),missing:rows.reduce((n,r)=>n+r.missing.length,0),failed:rows.reduce((n,r)=>n+r.failed.length,0)}));
// No attachment/late requirement for IDs 01,03,04 is source inapplicability,
// not an empty-list closure. Those IDs stay MISSING_COVERAGE in this subrun;
// only the full required matrix can adjudicate an ID.
process.exitCode=rows.some(r=>r.missing.length||r.failed.length||r.invalid.length)?1:0;
