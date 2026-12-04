'use strict';
const {gate}=require('./gate.cjs'),r=gate(undefined,process.argv.includes('--trace'));
console.log(JSON.stringify(r,null,2));
console.log(`COMPLETE: ${r.cells} retained coverage cells; ${r.assertions} assertions; closure BLOCKED`);
if(Object.values(r.ids).some(x=>x.failed.length))process.exitCode=1;
