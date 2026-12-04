/** Pure/source-extracted checks. No native module, SQLite, Store or actor launch. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {DescriptorEvidence35} from '../../artifacts/rahal/lib/rawEvidence/persistence/mappingEvidenceA33.node.ts';

const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const runtime=fs.readFileSync(prefix+'runtimeClosureA28.node.ts','utf8');
function collector(failure){
  const ast=ts.createSourceFile('runtime.ts',runtime,ts.ScriptTarget.Latest,true);
  const fn=ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='collectCurrentRuntime28');
  const emitted=ts.transpileModule(fn.getText(ast).replace(/^export /,''),{
    compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext},
  }).outputText;
  const effects=[],fault=new Error('controlled '+failure);
  let allocations=0;
  class Observer{observe(){}close(){}finish(){return {unresolved:[],relationships:[],mappingLifetimes:{}};}}
  const context={
    Map,Set,Number,JSON,Object,String,APPROVED_RUNTIME28:{},
    insist:(v,r)=>{if(!v)throw Error(r);},
    constants:{O_RDONLY:0,O_NOFOLLOW:1},
    openSync:()=>{effects.push('open');if(failure==='open')throw fault;return 71;},
    closeSync:fd=>{assert.equal(fd,71);effects.push('close');},
    readSync:()=>{effects.push('read');if(failure==='read')throw fault;return 0;},
    Buffer:{allocUnsafeSlow:n=>{effects.push('alloc:'+n);if(failure==='buffer'+(++allocations))throw fault;return Buffer.alloc(n);}},
    createHash:()=>{effects.push('hash');if(failure==='hash')throw fault;return {digest:()=>'',update(){}};},
    TextDecoder:class{constructor(){effects.push('decoder');if(failure==='decoder')throw fault;}},
    MappingEvidence33:Observer,DescriptorEvidence35:Observer,CausalTransportEvidence39:Observer,RuntimeEvidence40:Observer,
  };
  vm.runInNewContext(emitted+';this.collect=collectCurrentRuntime28;',context);
  return {run:()=>context.collect('/never-opened-by-test'),effects,fault};
}
for(const failure of ['buffer1','buffer2','hash','decoder']){
  test('runtime setup '+failure+' cannot leak a trace descriptor',()=>{
    const c=collector(failure);assert.throws(c.run,e=>e===c.fault);
    assert.equal(c.effects.includes('open'),false);
    assert.equal(c.effects.includes('read'),false);
  });
}
test('failed trace open does not close an unacquired descriptor',()=>{
  const c=collector('open');assert.throws(c.run,e=>e===c.fault);
  assert.equal(c.effects.filter(x=>x==='close').length,0);
});
test('failed trace read closes the exact owned descriptor once',()=>{
  const c=collector('read');assert.throws(c.run,e=>e===c.fault);
  assert.deepEqual(c.effects.slice(-3),['open','read','close']);
  assert.equal(c.effects.filter(x=>x==='close').length,1);
});
test('incomplete trace closes before refusing; no closure success is inferred',()=>{
  const c=collector('none');assert.throws(c.run,/A28_INCOMPLETE_CURRENT_TRACE/);
  assert.equal(c.effects.filter(x=>x==='close').length,1);
});
function saturated(){
  const observer=new DescriptorEvidence35();
  // Deliberately seed the pure receipt ledger, not native FD state. The
  // TypeScript-private fields are ordinary JS properties in this module.
  observer.generations=new Map(Array.from({length:100000},(_,i)=>['1:'+i,1]));
  return observer;
}
test('new descriptor generation is refused before either ledger mutates at capacity',()=>{
  const o=saturated(),before=o.generations.size;
  assert.throws(()=>o.observe({event:'scm-rights-observed',fdtable:2,fd:7}),/A35_DESCRIPTOR_LEDGER_BOUND/);
  assert.equal(o.generations.size,before);assert.equal(o.tables.has(2),false);
});
test('existing descriptor key can advance at capacity without erasing retained history',()=>{
  const o=saturated();o.observe({event:'scm-rights-observed',fdtable:1,fd:7});
  assert.equal(o.generations.size,100000);assert.equal(o.generations.get('1:7'),2);
  assert.equal(o.finish().physicalResourcesReleased,false);
});
test('descriptor generation overflow refuses before changing tables or generation',()=>{
  const o=new DescriptorEvidence35();o.generations.set('1:7',Number.MAX_SAFE_INTEGER);
  assert.throws(()=>o.observe({event:'scm-rights-observed',fdtable:1,fd:7}),/A35_DESCRIPTOR_GENERATION_BOUND/);
  assert.equal(o.generations.get('1:7'),Number.MAX_SAFE_INTEGER);assert.equal(o.tables.size,0);
});
for(const kind of ['unknown','inspection','']){
  test('actual receipt caller refuses kind '+JSON.stringify(kind)+' before trace, input or output effects',()=>{
    const source=fs.readFileSync(prefix+'runtimeReceiptA29.node.ts','utf8');
    const ast=ts.createSourceFile('receipt.ts',source,ts.ScriptTarget.Latest,true);
    const fn=ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='emitRuntimeReceipt29');
    const body=fn.getText(ast).replace(/^export /,'')+
      `\nemitRuntimeReceipt29('trace','owner','out',${JSON.stringify(kind)});`;
    const effects=[];
    const code=ts.transpileModule(body,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
    const context={
      process:{argv:['tool','receipt','trace','owner','out',kind]},
      collectCurrentRuntime28(){effects.push('trace');throw Error('trace effect');},
      readFileSync(){effects.push('read');throw Error('read effect');},
      writeFileSync(){effects.push('write');throw Error('write effect');},
    };
    assert.throws(()=>vm.runInNewContext(code,context),/A30_RUNTIME_RECEIPT_KIND/);
    assert.deepEqual(effects,[]);
  });
}
