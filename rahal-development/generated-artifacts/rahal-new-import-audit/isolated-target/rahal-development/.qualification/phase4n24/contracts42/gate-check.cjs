'use strict';
const assert=require('node:assert/strict'),{evaluate}=require('./gate.cjs');
let nestedAssertions=0;
function gate(...args){const r=evaluate(...args);nestedAssertions+=r.assertionAttempts;return r;}
const {registry}=require('./field-registry.cjs');
let count=0;
function check(name,run){run();count++;console.log('PASS',name);}
const good=registry()['01/physical/name/canonical'];
check('missing requirement list',()=>assert.equal(gate({},{}).ids['01'].status,'MISSING_COVERAGE'));
check('empty test list',()=>assert.equal(gate({'01':[]},{}).closed,false));
check('unregistered test',()=>assert.equal(gate({'01':['01/test']},{}).ids['01'].status,'MISSING_COVERAGE'));
check('metadata-only test',()=>assert.equal(gate({'01':['01/test']},{'01/test':{passed:true,assertions:1}}).ids['01'].status,'INVALID_TEST_REFERENCE'));
check('executable without assertion',()=>assert.equal(gate({'01':['01/test']},{'01/test':()=>true}).ids['01'].status,'INVALID_TEST_REFERENCE'));
check('wildcard',()=>assert.equal(gate({'01':['01/*']},{'01/*':good}).ids['01'].status,'INVALID_TEST_REFERENCE'));
check('duplicate reference',()=>assert.equal(gate({'01':['01/test','01/test']},{'01/test':good}).ids['01'].status,'INVALID_TEST_REFERENCE'));
check('throwing test',()=>assert.equal(gate({'01':['01/test']},{'01/test':()=>{throw Error('failed');}}).ids['01'].status,'BLOCKED'));
check('real manifest assertion',()=>assert.equal(gate({'01':['01/test']},{'01/test':good}).ids['01'].status,'CLOSED'));
check('one ID cannot close seven',()=>assert.equal(gate({'01':['01/test']},{'01/test':good}).closed,false));
check('nonmanifest assertion cannot close a cell',()=>assert.equal(gate({'01':['01/test']},{'01/test':api=>api.invariant(1,1)}).ids['01'].status,'INVALID_TEST_REFERENCE'));
console.log(`COMPLETE: ${count} gate checks; ${count} outer assertions; ${nestedAssertions} nested test assertions; ${count+nestedAssertions} total test assertions`);
