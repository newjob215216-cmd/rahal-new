import test from 'node:test';
import assert from 'node:assert/strict';
import {validateInspectionControls29} from './inspectionAdmissionA29.node.ts';
const fields=(oom:string)=>({'memory.max':'536870912','memory.swap.max':'0','pids.max':'16',
  'memory.oom.group':oom,'memory.current':'123456'});
test('A30 U2 independent Guardian/Owner actors preserve the launcher OOM policy',()=>{
  const checked=validateInspectionControls29(fields('0'),'INDEPENDENT_ACTOR');
  assert.equal(checked.oomGroup,'0');assert.equal(checked.materializationAdmitted,false);
  assert.equal(checked.capacityStatus,'NOT_RESERVED');
  assert.throws(()=>validateInspectionControls29(fields('1'),'INDEPENDENT_ACTOR'),/OOM_POLICY/);
});
test('A30 U2 A24 Work subtree requires collective OOM isolation',()=>{
  assert.equal(validateInspectionControls29(fields('1'),'WORK_SUBTREE').oomGroup,'1');
  assert.throws(()=>validateInspectionControls29(fields('0'),'WORK_SUBTREE'),/OOM_POLICY/);
});
test('A30 U2 invalid/missing/unlimited controls and excessive charged memory refuse',()=>{
  for(const patch of [{'memory.max':'max'},{'memory.max':'0'},{'memory.max':'-1'},{'pids.max':'max'},
    {'memory.swap.max':'1'},{'memory.current':'536870913'},{'memory.current':'-1'},
    {'memory.current':'NaN'},{'memory.oom.group':undefined},{'pids.max':undefined}]){
    assert.throws(()=>validateInspectionControls29({...fields('0'),...patch} as Record<string,string>,'INDEPENDENT_ACTOR'));
  }
});
