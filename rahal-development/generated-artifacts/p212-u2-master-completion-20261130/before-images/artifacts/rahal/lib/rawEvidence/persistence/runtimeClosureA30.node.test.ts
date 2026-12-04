import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {collectCurrentRuntime28} from './runtimeClosureA28.node.ts';

// Synthetic collector inputs only: these are not native tracing receipts,
// proof of runtime closure, or permission to admit application materialization.
const lineage=[
  {event:'initial-resource-lineage',tid:100,mmspace:1,fdtable:2},
  // Match the maintained native tracer's explicit parent/flags contract.
  // Shared VM, independently copied descriptor table (CLONE_VM only).
  {event:'mmspace-lineage',parent:100,child:101,parentMM:1,mmspace:1,parentTable:2,fdtable:3,flags:0x100},
];
function freeze(scope:number){
  return [
    {event:'freeze-scope',stage:'begin',scope,caller:100,mmspace:1,fdtable:2},
    {event:'freeze-scope',stage:'stable-members',scope,members:[
      {tid:100,mmspace:1,fdtable:2,status:4991,reason:'both',stopRequested:false},
      {tid:101,mmspace:1,fdtable:3,status:4991,reason:'same-memory-space',stopRequested:true,stopResult:0},
    ]},
  ] as const;
}
function pin(scope:number,id=1){
  return {event:'kernel-pin',scope,id,tid:100,tgid:100,sha256:'a'.repeat(64),
    method:'pidfd_getfd',allTrackedTasksStopped:false,scopedResourceSetStopped:true};
}
function collect(events:unknown[]){
  const dir=mkdtempSync(join(tmpdir(),'rahal-a30-scope-'));
  try{
    const path=join(dir,'trace.jsonl');
    writeFileSync(path,[...events,{event:'trace-ended',rootExit:0}].map(e=>JSON.stringify(e)).join('\n')+'\n');
    return collectCurrentRuntime28(path);
  }finally{rmSync(dir,{recursive:true,force:true});}
}
test('A30 collector accepts a pin in an active exact scope without opening R4',()=>{
  const result=collect([...lineage,...freeze(7),pin(7)]);
  assert.equal(result.currentPins.length,1);
  assert.equal(result.scopedPinCount,1);
  assert.equal(result.runtimeClosureComplete,false);
  assert.equal(result.accountingComplete,false);
  assert.equal(result.R4,'REFUSED');
  assert.ok(result.unresolved.some(reason=>reason.startsWith('IMMUTABLE_BACKING_AND_PRIVATE_COW:')));
});
test('collector refuses missing or contradictory native lineage rather than filling in authority',()=>{
  for(const patch of [{parentMM:undefined},{flags:undefined},{flags:0},{flags:0x500}]){
    assert.throws(()=>collect([lineage[0],{...lineage[1],...patch},...freeze(7),pin(7)]),/A35_/);
  }
});
for(const tid of [100,101]){
  test(`A30 collector rejects a stale scope after task ${tid} resumes`,()=>{
    assert.throws(()=>collect([...lineage,...freeze(7),
      {event:'freeze-scope',stage:'resume',scope:7,tid,result:0},pin(7)]),/A30_PIN_SCOPE_UNKNOWN/);
  });
}
test('A30 collector accepts a fresh scope after resume while preserving earlier pins',()=>{
  const result=collect([...lineage,...freeze(7),pin(7),
    {event:'freeze-scope',stage:'resume',scope:7,tid:101,result:0},...freeze(8),pin(8,2)]);
  assert.deepEqual(result.currentPins.map(p=>p.id),[1,2]);
  assert.equal(result.scopedPinCount,2);
  assert.equal(result.runtimeClosureComplete,false);
  assert.equal(result.R4,'REFUSED');
});
test('A30 collector does not invalidate another active scope for an unrelated resume event',()=>{
  const result=collect([...lineage,...freeze(7),
    {event:'freeze-scope',stage:'resume',scope:99,tid:999,result:0},pin(7)]);
  assert.equal(result.currentPins.length,1);
  assert.equal(result.R4,'REFUSED');
});
test('A30 collector cannot restore a resumed scope by replaying member evidence',()=>{
  const members=freeze(7)[1];
  assert.throws(()=>collect([...lineage,...freeze(7),
    {event:'freeze-scope',stage:'resume',scope:7,tid:101,result:0},members,pin(7)]),/A30_PIN_SCOPE_UNKNOWN/);
});

const topologyChanges=[
  {name:'shared-mm task exit',events:[{event:'task-exit',tid:101,epoch:2,waitStatus:0}]},
  {name:'leader identity retirement',events:[{event:'exec-leader-identity-retired',tid:100,epoch:1}]},
  {name:'FD table split',events:[{event:'fd-table-split',tid:101,table:4,parentTable:3}]},
  {name:'exec resource change',events:[{event:'exec-resource-lineage',tid:101,oldMM:1,mmspace:4,oldTable:3,fdtable:5}]},
  {name:'nonleader exec transition',events:[{event:'exec-tid-transition',formerTid:101,tid:100,epoch:2}]},
  {name:'creation then exit',events:[
    {event:'mmspace-lineage',parent:100,child:102,parentMM:1,mmspace:1,parentTable:2,fdtable:2,flags:0x500},
    {event:'task-exit',tid:102,epoch:3,waitStatus:0}]},
];
for(const change of topologyChanges){
  test(`A30 collector retires a frozen snapshot after ${change.name}`,()=>{
    assert.throws(()=>collect([...lineage,...freeze(7),...change.events,pin(7)]),/A30_/);
  });
}
test('A30 collector rejects a newly created sharer absent from the freeze snapshot',()=>{
  assert.throws(()=>collect([...lineage,...freeze(7),
    {event:'mmspace-lineage',parent:100,child:102,parentMM:1,mmspace:1,parentTable:2,fdtable:2,flags:0x500},pin(7)]),/A30_/);
});
test('A30 collector accepts a fresh scope after a peer exits',()=>{
  const rows=freeze(8),fresh=[rows[0],{...rows[1],members:[rows[1].members[0]]}];
  const result=collect([...lineage,...freeze(7),{event:'task-exit',tid:101},...fresh,pin(8)]);
  assert.equal(result.currentPins.length,1);
});
test('A30 collector retires overlapping scopes when resume names an older scope',()=>{
  assert.throws(()=>collect([...lineage,...freeze(7),...freeze(8),
    {event:'freeze-scope',stage:'resume',scope:7,tid:101,result:0},pin(8)]),/A30_/);
});
test('A30 collector rejects replay of a retired scope identifier',()=>{
  assert.throws(()=>collect([...lineage,...freeze(7),
    {event:'freeze-scope',stage:'resume',scope:7,tid:101,result:0},...freeze(7),pin(7)]),/A30_SCOPE_SEQUENCE/);
});
test('A30 collector rejects duplicate member evidence instead of overwriting it',()=>{
  const members=freeze(7)[1];
  assert.throws(()=>collect([...lineage,...freeze(7),members,pin(7)]),/A30_DUPLICATE_SCOPE_MEMBER/);
});
test('A30 collector rejects a boolean all-stop claim without current scope evidence',()=>{
  assert.throws(()=>collect([...lineage,{...pin(7),allTrackedTasksStopped:true}]),/A30_PIN_SCOPE_UNKNOWN/);
});
test('A30 collector refuses unknown lineage even when all listed members look stopped',()=>{
  assert.throws(()=>collect([...lineage,...freeze(7),
    {event:'freeze-scope',scope:7,stage:'unknown-lineage'},pin(7)]),/A30_PIN_SCOPE_UNKNOWN/);
});
test('A30 collector rejects data after a terminal trace event',()=>{
  assert.throws(()=>collect([...lineage,...freeze(7),{event:'trace-ended',rootExit:0},pin(7)]),/A30_EVENT_AFTER_END/);
});
test('A30 collector rejects nonnumeric task and resource identities',()=>{
  for(const patch of [{tid:'100'}, {mmspace:0}, {fdtable:-1}, {tid:1.5}]){
    assert.throws(()=>collect([{...lineage[0],...patch},...freeze(7),pin(7)]),/A30_INVALID_LINEAGE/);
  }
});
test('A30 collector retires the scope on an ordinary thread-group leader exit',()=>{
  assert.throws(()=>collect([...lineage,...freeze(7),{event:'task-exit',tid:100,epoch:1,waitStatus:0},pin(7)]),/A30_PIN_SCOPE_UNKNOWN/);
});
test('A30 collector requires evidence for independently running tasks too',()=>{
  const independent={event:'mmspace-lineage',parent:100,child:102,parentMM:1,mmspace:4,parentTable:2,fdtable:5,flags:0};
  assert.throws(()=>collect([...lineage,independent,...freeze(7),pin(7)]),/A30_UNRELATED_MEMBERSHIP_MISSING/);
  const result=collect([...lineage,independent,...freeze(7),
    {event:'freeze-scope',stage:'unrelated-members',scope:7,members:[
      {tid:102,mmspace:4,fdtable:5,reason:'unrelated-process',stopRequested:false}]},pin(7)]);
  assert.equal(result.currentPins.length,1);
});
test('A30 collector requires shared-FD peers even without shared mmspace',()=>{
  const rows=freeze(7);
  const peer={...rows[1].members[1],mmspace:4,fdtable:2,reason:'same-descriptor-table'};
  const result=collect([lineage[0],{event:'mmspace-lineage',parent:100,child:101,parentMM:1,mmspace:4,parentTable:2,fdtable:2,flags:0x400},
    rows[0],{...rows[1],members:[rows[1].members[0],peer]},pin(7)]);
  assert.equal(result.scopedPinCount,1);
});
test('A30 collector refuses non-stopped and untyped stop evidence',()=>{
  const rows=freeze(7);
  for(const patch of [{status:0},{stopRequested:'false'},{reason:'unrelated-process'}]){
    const members=[rows[1].members[0],{...rows[1].members[1],...patch}];
    assert.throws(()=>collect([...lineage,rows[0],{...rows[1],members},pin(7)]),/A30_INCOMPLETE_PIN_FREEZE/);
  }
});
test('A30 collector rejects concurrent shared-FD task creation and exit evidence reuse',()=>{
  const events:unknown[]=[];
  for(let tid=102;tid<110;tid++)events.push(
    {event:'mmspace-lineage',parent:100,child:tid,parentMM:1,mmspace:tid,parentTable:2,fdtable:2,flags:0x400},
    {event:'task-exit',tid,epoch:tid,waitStatus:0});
  assert.throws(()=>collect([...lineage,...freeze(7),...events,pin(7)]),/A30_PIN_SCOPE_UNKNOWN/);
});
