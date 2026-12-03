/** Actual bounded encoder and observer; no trace, lease, SQLite or actors. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {types} from 'node:util';
import {boundedReadinessEvidence24,A24_READY_BYTES} from '../../artifacts/rahal/lib/rawEvidence/persistence/readinessEvidenceA24.node.ts';
import {RuntimeObserverBudget} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeObserverBudget.node.ts';
const P='artifacts/rahal/lib/rawEvidence/persistence/';
function instrumentedEncoder(){
  const input=fs.readFileSync(P+'readinessEvidenceA24.node.ts','utf8');
  const output=ts.transpileModule(input.replace(/^import .*;\n/gm,'').replace(/^export /gm,''),
    {compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
  const allocations=[];
  const context={types,Buffer:{alloc(n){allocations.push(n);return Buffer.alloc(n);}}};
  vm.runInNewContext(output+';this.encode=boundedReadinessEvidence24;',context);
  // Objects supplied to vm have different prototypes; primitive tests avoid
  // changing the production prototype policy to accommodate a fixture.
  return {encode:context.encode,allocations};
}
test('narrowed encoder allocates exactly the approved remaining capacity',()=>{
  const e=instrumentedEncoder();
  assert.equal(e.encode('hi',4).toString(),'"hi"');
  assert.deepEqual(e.allocations,[4]);
  assert.throws(()=>e.encode('long',4),/A24_READY_BOUND/);
  assert.deepEqual(e.allocations,[4,4]);
});
test('invalid or increased ceiling refuses before the first Buffer allocation',()=>{
  const e=instrumentedEncoder();
  for(const n of [0,-1,NaN,Infinity,1.5,A24_READY_BYTES+1,null,'10'])
    assert.throws(()=>e.encode(0,n),/A24_READY_CAPACITY/);
  assert.deepEqual(e.allocations,[]);
});
test('default protocol bound and JSON semantics remain unchanged',()=>{
  const value={a:[null,1,true,'\ud800','😀'],b:123n};
  assert.equal(boundedReadinessEvidence24(value).toString(),
    JSON.stringify(value,(_k,v)=>typeof v==='bigint'?v.toString():v));
  assert.equal(boundedReadinessEvidence24(false,5).toString(),'false');
  assert.throws(()=>boundedReadinessEvidence24(false,4),/A24_READY_BOUND/);
  assert.equal(boundedReadinessEvidence24(0n,3).toString(),'"0"');
  assert.throws(()=>boundedReadinessEvidence24(10n,3),/A24_READY_BOUND/);
  assert.throws(()=>boundedReadinessEvidence24(-10n,3),/A24_READY_BOUND/);
  assert.throws(()=>boundedReadinessEvidence24(10n**10000n,8),/A24_READY_BOUND/);
});
test('actual observers pass remaining encoded bytes before constructing each arena',()=>{
  const b=new RuntimeObserverBudget({events:3,bytes:4,eventBytes:4});
  assert.deepEqual(b.capture({}),{});
  assert.deepEqual(b.capture({}),{});
  assert.throws(()=>b.capture({}),/RUNTIME_OBSERVER_BYTE_LIMIT/);
  assert.equal(b.accounting().encodedBytes,4);
  assert.equal(b.accounting().events,2);
  assert.equal(b.accounting().maximumPhysicalBytes,null);
  const c=new RuntimeObserverBudget({events:3,bytes:4,eventBytes:4});
  assert.throws(()=>c.capture({a:1}),e=>e.message==='RUNTIME_OBSERVER_BYTE_LIMIT'&&
    e.cause?.message==='A24_READY_BOUND');
  assert.equal(c.accounting().encodedBytes,0);
  assert.equal(c.accounting().events,0);
  assert.deepEqual(c.capture({}),{});
});
test('proxy limits are refused without executing the supplied traps',()=>{
  let effects=0;
  const proxy=new Proxy({events:1,bytes:1,eventBytes:1},{
    getPrototypeOf(){effects++;throw Error('effect');},
    ownKeys(){effects++;throw Error('effect');},
  });
  assert.throws(()=>new RuntimeObserverBudget(proxy),/RUNTIME_OBSERVER_LIMITS/);
  assert.equal(effects,0);
});
