'use strict';
const assert=require('node:assert/strict');
const {gate,evaluate}=require('./gate.cjs'),{required}=require('./requirements.cjs'),{registry}=require('./registry.cjs');
let checks=0;let nested=0;
function check(name,fn){fn();checks++;console.log('PASS',name);}
const run=(m,r)=>{const result=evaluate(m,r);nested+=result.assertions;return result;};
for(const id of ['08','09','10','11','12','13','14']){
 const key=required()[id].cells[0];
 for(const [name,entry,status]of [
  ['missing',undefined,'MISSING_COVERAGE'],['invalid',{},'INVALID_TEST_REFERENCE'],
  ['metadata',{category:'positive',run:null},'INVALID_TEST_REFERENCE'],
  ['no-assertion',{category:'positive',run(){}},'INVALID_TEST_REFERENCE'],
  ['helper-only',{category:'positive',run(api){api.equal(1,1);}},'INVALID_TEST_REFERENCE'],
  ['failing',{category:'positive',run(){throw Error('controlled');}},'BLOCKED'],
 ])check(id+'/'+name,()=>{const r=registry();if(entry===undefined)delete r[key];else r[key]=entry;assert.equal(run(required(),r).ids[id].status,status);});
 check(id+'/empty-effects',()=>{const m=required();m[id].effects=[];assert.equal(run(m,registry()).ids[id].status,'MISSING_COVERAGE');});
 check(id+'/empty-cells',()=>{const m=required();m[id].cells=[];assert.equal(run(m,registry()).ids[id].status,'MISSING_COVERAGE');});
 check(id+'/wildcard',()=>{const m=required();m[id].cells=[id+'/*'];assert.equal(run(m,registry()).ids[id].status,'INVALID_TEST_REFERENCE');});
}
check('hardwired empty registry',()=>assert.equal(gate({}).closed,false));
console.log(`COMPLETE: ${checks} controls; ${checks} outer assertions; ${nested} nested assertion attempts`);
