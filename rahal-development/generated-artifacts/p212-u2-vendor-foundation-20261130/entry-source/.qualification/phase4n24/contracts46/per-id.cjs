'use strict';
const {gate,required}=require('./gate.cjs'),id=process.argv[2];
if(!Object.hasOwn(required(),id))throw Error('Expected ID 29–35');
const g=gate(undefined,{[id]:required()[id]});console.log(JSON.stringify({id,...g.ids[id],assertions:g.assertions},null,2));
console.log(`COMPLETE: ID ${id}; ${g.ids[id].executed.length} cells; ${g.assertions} assertions; ${g.ids[id].status}`);
if(g.ids[id].status!=='CLOSED')process.exitCode=1;
