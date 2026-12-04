'use strict';
const {gate}=require('./gate.cjs'),{registry}=require('./registry.cjs');
const result=gate(registry());console.log(JSON.stringify(result,null,2));
console.log(`COMPLETE: ${Object.values(result.ids).reduce((n,i)=>n+i.executed.length,0)} executed cells; ${result.assertions} assertions; closed=${result.closed}`);
if(!result.closed)process.exitCode=1;
