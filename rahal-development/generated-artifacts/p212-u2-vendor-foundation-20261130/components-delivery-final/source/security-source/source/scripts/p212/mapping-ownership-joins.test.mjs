/** New lifecycle controls, no traced application, Store, Guardian or Owner. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {MappingEvidence33,DescriptorEvidence35} from '../../artifacts/rahal/lib/rawEvidence/persistence/mappingEvidenceA33.node.ts';
import {RuntimeObserverBudget as Budget} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeObserverBudget.node.ts';
import {runtimeAllocationProof,RUNTIME_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts';
import {resourceProof34} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts';
const out=resolve(process.env.RAHAL_P212_EVIDENCE_DIR||'generated-artifacts/p212-u2-ownership-joins-20261129');
assert.ok(out.startsWith(resolve('generated-artifacts')+'/'));mkdirSync(out,{recursive:true});
function controls(work){
 const root=new Budget(),mapping=new MappingEvidence33(undefined,root),descriptors=new DescriptorEvidence35(undefined,root);
 const base={tid:41,tgid:41,scope:1,epoch:0,mmspace:2,fdtable:3};let op=0;
 const feed=e=>{e={...base,...e};descriptors.observe(e);mapping.observe(e,descriptors.mappingBinding(Number(e.id)));};
 const syscall=(nr,args,result)=>{const operation35=++op;feed({event:'syscall-entry',nr,args,operation35});
  feed({event:'syscall-exit',nr,args,result,operation35});};
 feed({event:'initial-resource-lineage'});
 const mmap=(id,dev='00:01')=>{
  feed({event:'kernel-pin',id,fd:4,dev:'00:01',inode:17,sha256:'1'.repeat(64)});
  feed({event:'memory-entry',id,syscall:9,args:[0,4096,3,2,4,0]});
  feed({event:'memory-exit',id,result:4096,failed:false});
  feed({event:'causal-vma',id,address:4096,start:4096,end:8192,offset:0,permissions:'rw-p',dev,inode:17});
 };
 try{return work({root,mapping,descriptors,feed,syscall,mmap});}
 finally{mapping.close();descriptors.close();root.close();}
}
test('new descriptor generation is captured at mmap entry and survives close/reuse',()=>controls(c=>{
 c.syscall(257,[-100,0,0,0,0,0],4);c.mmap(1);
 const before=c.mapping.finish().mappingLifetimes.live[0];assert(before);
 assert.equal(before.descriptorLineage.generation,1);
 c.syscall(3,[4,0,0,0,0,0],0);c.syscall(257,[-100,0,0,0,0,0],4);
 const d=c.descriptors.finish();assert.equal(d.tables[0].bindings[0].generation,2);
 const after=c.mapping.finish().mappingLifetimes.live[0];
 assert.equal(after.descriptorLineage.generation,1);
 assert.notEqual(after.descriptorLineage.origin,d.tables[0].bindings[0].origin);
 assert.equal(c.mapping.finish().runtimeClosureComplete,false);
}));
test('new unknown descriptor lineage cannot populate trusted mapping segments despite equal backing',()=>controls(c=>{
 c.mmap(1);const p=c.mapping.finish();assert.equal(p.mappingLifetimes.live.length,0);
 assert(p.unresolved.some(s=>s.includes('OWNED_DESCRIPTOR_GENERATION_UNPROVED')));
}));
test('new current device mismatch still refuses a proven descriptor-generation join',()=>controls(c=>{
 c.syscall(257,[-100,0,0,0,0,0],4);c.mmap(1,'00:02');
 const p=c.mapping.finish();assert.equal(p.mappingLifetimes.live.length,0);
 assert(p.unresolved.some(s=>s.includes('DESCRIPTOR_VMA_IDENTITY_TRANSLATION_UNPROVED')));
}));
test('new fork/unmap keeps the child mapping and immutable original descriptor edge',()=>controls(c=>{
 c.syscall(257,[-100,0,0,0,0,0],4);c.mmap(1);
 c.feed({event:'mmspace-lineage',child:42,parentMM:2,mmspace:4,parentTable:3,fdtable:5,flags:0});
 assert.equal(c.mapping.finish().mappingLifetimes.live.length,2);
 c.feed({event:'memory-entry',id:2,syscall:11,args:[4096,4096,0,0,0,0]});
 c.feed({event:'memory-exit',id:2,result:0,failed:false});
 const live=c.mapping.finish().mappingLifetimes.live;assert.equal(live.length,1);
 assert.equal(live[0].mmspace,4);assert.equal(live[0].inheritedFromMM,2);
 assert.equal(live[0].descriptorLineage.generation,1);assert.equal(live[0].cowPages,'UNKNOWN');
}));
test('new descriptor context accessors are rejected without executing the getter',()=>{
 const m=new MappingEvidence33();let calls=0;
 try{assert.throws(()=>m.observe({event:'memory-entry'},Object.defineProperty({},'actor',{enumerable:true,get(){calls++;return 1;}})));
  assert.equal(calls,0);}
 finally{m.close();}
});
test('new descriptor context consumes the same family budget before event retention',()=>{
 const root=new Budget({events:8,bytes:16,eventBytes:16}),m=new MappingEvidence33(undefined,root);
 try{assert.throws(()=>m.observe({event:'memory-entry'},{actor:1,table:1,fd:4,generation:1,
  origin:'x'.repeat(64),uncertain:false}),/BYTE_LIMIT/);
  assert.equal(root.accounting().physicalReleaseProved,false);}
 finally{m.close();root.close();}
});
test('new populated resource consumer joins all retained semantic sites without inventing capacities',()=>{
 const p='artifacts/rahal/lib/rawEvidence/persistence/';
 const sources=Object.fromEntries(Object.keys(RUNTIME_ALLOCATION_BINDINGS).map(n=>[n,
  readFileSync(p+n,'utf8')]));
 const model=runtimeAllocationProof(sources),proof=resourceProof34(undefined,undefined,sources);
 assert.equal(model.sites.length,130);assert.equal(proof.sourceResourceOwnership.sites.length,130);
 assert(model.sites.every(s=>s.ownership.sourceRoleClassified&&!s.ownership.allocationApproved&&
  !s.ownership.physicalAccountingComplete&&s.ownership.multiplicity.processGlobal===null));
 assert.equal(new Set(model.sites.map(s=>s.site)).size,130);
 const sourceSHA256=createHash('sha256').update(readFileSync(p+'runtimeAllocationProof.node.ts')).digest('hex');
 writeFileSync(join(out,'current-resource-ownership-'+sourceSHA256+'.json'),
  JSON.stringify({sourceSHA256,model,proof},null,2),{flag:'wx'});
 const dir=mkdtempSync(join(out,'ownership-evidence-'));
 try{const file=join(dir,'ownership.json');writeFileSync(file,JSON.stringify(model));
  const decoded=JSON.parse(readFileSync(file,'utf8'));assert.equal(decoded.sites.length,130);
  assert(decoded.sites.every(s=>!s.ownership.allocationApproved));}
 finally{rmSync(dir,{recursive:true});}
});
