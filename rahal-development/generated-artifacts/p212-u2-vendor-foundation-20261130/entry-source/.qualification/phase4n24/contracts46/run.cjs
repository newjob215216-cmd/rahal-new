'use strict';
const {gate}=require('./gate.cjs');
const g=gate();console.log(JSON.stringify(g,null,2));
console.log(`COMPLETE: ${Object.values(g.ids).reduce((n,r)=>n+r.executed.length,0)} cells; ${g.assertions} assertions; closed=${g.closed}`);
if(!g.closed)process.exitCode=1;
