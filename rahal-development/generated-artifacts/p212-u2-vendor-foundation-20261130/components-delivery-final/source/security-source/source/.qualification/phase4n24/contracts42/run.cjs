'use strict';
const {required}=require('./requirements.cjs'),{registry}=require('./registry.cjs'),{gate}=require('./gate.cjs');
const result=gate(registry());
console.log(JSON.stringify(result));
const all=Object.values(result.ids);
console.log('COUNTS',JSON.stringify({checks:all.reduce((n,r)=>n+r.executed.length,0),assertions:all.reduce((n,r)=>n+r.executed.reduce((m,t)=>m+t.assertions,0),0),missing:all.reduce((n,r)=>n+r.missing.length,0),failed:all.reduce((n,r)=>n+r.failed.length,0)}));
console.log(result.closed?'IDS 01–07 CLOSED':'BLOCKED — FIXTURE CORRECTION INCOMPLETE');
process.exitCode=result.closed?0:1;
