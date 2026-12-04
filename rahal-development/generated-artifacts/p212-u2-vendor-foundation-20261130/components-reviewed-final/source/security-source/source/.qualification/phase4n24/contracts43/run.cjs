'use strict';
const {gate}=require('./gate.cjs'),{registry}=require('./registry.cjs');
const result=gate(registry());
console.log(JSON.stringify(result,null,2));
console.log(`COMPLETE: ${result.checks} checks; ${result.assertions} assertions; EXPECTED only; closed=${result.closed}`);
if(!result.closed)process.exitCode=1;
