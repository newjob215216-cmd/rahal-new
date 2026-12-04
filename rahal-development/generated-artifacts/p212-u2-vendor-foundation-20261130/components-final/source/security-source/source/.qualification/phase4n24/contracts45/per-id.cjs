'use strict';
const {gate}=require('./gate.cjs'),{registry}=require('./registry.cjs'),{required,effects}=require('./requirements.cjs');
const id=process.argv[2];
if(!Object.hasOwn(required(),id))throw Error('Expected inventory ID 22–28');
const result=gate(registry(),{[id]:required()[id]},effects(),true);
console.log(JSON.stringify({id,...result.ids[id],assertions:result.assertions},null,2));
console.log(`COMPLETE: ID ${id}; ${result.ids[id].executed.length} cells; ${result.assertions} assertions; ${result.ids[id].status}`);
if(result.ids[id].status!=='CLOSED')process.exitCode=1;
