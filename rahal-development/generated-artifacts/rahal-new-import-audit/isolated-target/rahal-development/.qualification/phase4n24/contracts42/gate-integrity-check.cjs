'use strict';
const assert=require('node:assert/strict'),{gate}=require('./gate.cjs'),{registry}=require('./registry.cjs');
let checks=0,assertions=0,nestedAssertions=0;
for(const [name,key,replacement,status]of [
 ['missing actual field cell','01/request/name/canonical',null,'MISSING_COVERAGE'],
 ['metadata-only actual attachment cell','07/attachment/storageKey/applied',{passed:true,assertions:9},'INVALID_TEST_REFERENCE'],
 ['no assertion in actual type cell','03/request/liters/number',()=>true,'INVALID_TEST_REFERENCE'],
 ['nonmanifest assertion in actual authority cell','04/authority/owner/trusted',api=>api.invariant(1,1),'INVALID_TEST_REFERENCE'],
]){
 const tests=registry();if(replacement===null)delete tests[key];else tests[key]=replacement;
 const result=gate(tests);
 nestedAssertions+=result.assertionAttempts;
 assert.equal(result.ids[key.slice(0,2)].status,status);assertions++;
 assert.equal(result.closed,false);assertions++;
 checks++;console.log('PASS',name);
}
console.log(`COMPLETE: ${checks} real-gate controls; ${assertions} outer assertions; ${nestedAssertions} nested test assertions; ${assertions+nestedAssertions} total test assertions`);
