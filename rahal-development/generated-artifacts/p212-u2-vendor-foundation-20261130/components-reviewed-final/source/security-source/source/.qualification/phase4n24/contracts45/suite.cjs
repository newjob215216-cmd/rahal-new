'use strict';
const {gate}=require('./gate.cjs'),{registry}=require('./registry.cjs'),{required,effects}=require('./requirements.cjs');
const name=process.argv[2],filters={
 manifest:x=>x.requirement.startsWith('branch/')||x.requirement.startsWith('complete/state/'),field:x=>x.requirement==='fields'||/complete\/(field|source|optional)\//.test(x.requirement),
 authority:x=>/attack\/(owner|epoch|operation|callback|motorcycle|identity)/.test(x.requirement),
 separation:x=>/attack\/(physical|child|Y|publication|receipt|missing|duplicate|substitution)/.test(x.requirement),
 generated:x=>/generated|audit|prior-Y|finalize/.test(x.requirement),
 independence:x=>x.requirement==='independence',
};
if(!filters[name])throw Error('Unknown suite');
const matrix=Object.fromEntries(Object.entries(required()).map(([id,rows])=>[id,rows.filter(filters[name])]).filter(([,rows])=>rows.length));
const g=gate(registry(),matrix,effects(),false);console.log(JSON.stringify(g,null,2));
console.log(`COMPLETE: ${name}; ${Object.values(g.ids).reduce((n,x)=>n+x.executed.length,0)} checks; ${g.assertions} assertions; subset only`);
if(!g.closed)process.exitCode=1;
