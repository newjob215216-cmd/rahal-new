'use strict';
const {gate,required}=require('./gate.cjs'),id=process.argv[2];
if(id&&!Object.hasOwn(required(),id))throw Error('Expected ID 36–42');
const g=gate(undefined,id?{[id]:required()[id]}:undefined);
console.log(JSON.stringify(id?{id,...g.ids[id],assertions:g.assertions}:g,null,2));
console.log(`COMPLETE: ${id?'ID '+id:'combined'}; ${Object.values(g.ids).reduce((n,r)=>n+r.executed.length,0)} cells; ${g.assertions} assertions; closed=${id?g.ids[id].status==='CLOSED':g.closed}`);
if(id?g.ids[id].status!=='CLOSED':!g.closed)process.exitCode=1;
