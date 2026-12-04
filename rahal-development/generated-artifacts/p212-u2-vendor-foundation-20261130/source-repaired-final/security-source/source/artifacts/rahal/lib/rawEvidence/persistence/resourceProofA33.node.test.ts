import test from 'node:test';
import assert from 'node:assert/strict';
import {resourceProof33,maximumLive33,MEMORY_OBLIGATIONS33,DISK_OBLIGATIONS33,type Obligation33} from './resourceProofA33.node.ts';
import {requireA22MemoryAdmission} from './inspectionMemory.node.ts';
import {MappingEvidence33} from './mappingEvidenceA33.node.ts';
const known:Obligation33={...MEMORY_OBLIGATIONS33[0],payloadBytes:10,overheadBytes:2,maximumInstances:2};
test('A33 unknown whole-engine bounds cannot become zero, reserved or materializable',()=>{
  const proof=resourceProof33();
  assert.equal(proof.memory.maximumBytes,null);assert.equal(proof.disk.maximumBytes,null);
  assert.equal(proof.accountingComplete,false);assert.equal(proof.capacityStatus,'NOT_RESERVED');
  assert.equal(proof.nativeMaterialization,'REFUSED');
  assert.throws(()=>requireA22MemoryAdmission(Number.MAX_SAFE_INTEGER),/MAXIMUM_LIVE_UNPROVED/);
  assert.equal(DISK_OBLIGATIONS33.length,10);
  for(const phase of proof.memory.phases)assert.equal(phase.live.length,MEMORY_OBLIGATIONS33.length);
});
test('A33 lifetimes sum coexistence and inclusive endpoints, not individual maxima',()=>{
  const first={...known,id:'first',start:'BOOTSTRAP',end:'COPY'} as const;
  const second={...known,id:'second',start:'COPY',end:'TERMINATE'} as const;
  const proof=maximumLive33([first,second]);assert.equal(proof.maximumBytes,'48');
  assert.equal(proof.phases.find(p=>p.phase==='COPY')?.bytes,'48');
});
test('A33 unknown count, payload or overhead propagates through every overlapping phase',()=>{
  for(const field of ['payloadBytes','maximumInstances','overheadBytes'] as const)
    assert.equal(maximumLive33([{...known,[field]:null}]).maximumBytes,null);
});
test('A33 invalid bounds, duplicate terms, crossed lifetimes and mixed domains refuse',()=>{
  for(const terms of [[known,known],[{...known,maximumInstances:0}],[{...known,payloadBytes:-1}],
    [{...known,overheadBytes:Infinity}],[{...known,start:'COMPARE',end:'COPY'}],
    [known,{...known,id:'disk',domain:'DISK'}]])
    assert.throws(()=>maximumLive33(terms as Obligation33[]),/A33_/);
});
test('A33 integer arithmetic never silently rounds an aggregate above Number.MAX_SAFE_INTEGER',()=>{
  assert.equal(maximumLive33([{...known,payloadBytes:Number.MAX_SAFE_INTEGER,overheadBytes:1}]).maximumBytes,
    (2n*(BigInt(Number.MAX_SAFE_INTEGER)+1n)).toString());
});
const pin={event:'kernel-pin',id:1,scope:7,tid:100,tgid:100,fd:4,dev:'0:1',inode:12};
const entry={event:'memory-entry',id:1,scope:7,tid:100,tgid:100,syscall:9,args:[0,4096,1,2,4,0]};
const exit={event:'memory-exit',id:1,tid:100,result:8192,failed:false};
const vma={event:'causal-vma',id:1,address:8192,start:8192,end:12288,offset:0,permissions:'r--p',dev:'0:1',inode:12};
function mapping(events:Record<string,unknown>[]){const observer=new MappingEvidence33();for(const e of events)observer.observe(e);return observer.finish();}
test('A33 synthetic kernel mapping without owned FD lineage never becomes trusted VMA',()=>{
  const proof=mapping([pin,entry,exit,vma]);assert.equal(proof.relationships.length,1);
  assert.equal(proof.runtimeClosureComplete,false);
  assert.ok(proof.unresolved.some(x=>x.includes('OWNED_DESCRIPTOR_GENERATION_UNPROVED')));
  assert.equal(proof.mappingLifetimes.live.length,0);
  assert.equal(proof.mappingLifetimes.complete,false);
});
test('A33 mapping requires a causally matching original descriptor and successful exit',()=>{
  for(const events of [[pin,vma],[pin,entry,vma],[pin,entry,{...exit,failed:true},vma],
    [pin,{...entry,args:[0,4096,1,2,5,0]},exit,vma],
    [pin,{...entry,tid:101},{...exit,tid:101},vma],
    [pin,{...entry,scope:8},exit,vma],[pin,entry,entry],[pin,entry,exit,exit],[pin,entry,exit,vma,vma]])
    assert.throws(()=>mapping(events),/A33_/);
});
test('A33 VMA range, result, offset and numeric identities cannot be substituted',()=>{
  for(const altered of [{address:8193},{end:9000},{offset:4096},{inode:0},{permissions:'rwx?'},{start:'8192'}])
    assert.throws(()=>mapping([pin,entry,exit,{...vma,...altered}]),/A33_/);
});
test('A33 filesystem identity mismatch remains explicit and separate, not waived by equal bytes',()=>{
  const proof=mapping([pin,entry,exit,{...vma,dev:'0:2',inode:13}]);
  assert.ok(proof.unresolved.some(x=>x.includes('IDENTITY_TRANSLATION_UNPROVED')));
  assert.equal(proof.relationships[0].descriptor?.inode,12);
  assert.equal(proof.relationships[0].vma?.inode,13);
});
test('A33 incomplete mapping execution never becomes a successful backing observation',()=>{
  assert.ok(mapping([pin,entry]).unresolved.includes('MAPPING_WITHOUT_EXIT:1'));
  assert.ok(mapping([pin,entry,exit]).unresolved.includes('SUCCESSFUL_FILE_MAPPING_WITHOUT_VMA:1'));
  assert.equal(mapping([{...entry,args:[0,4096,1,34,Number.MAX_SAFE_INTEGER,0]},exit]).relationships.length,1);
});
