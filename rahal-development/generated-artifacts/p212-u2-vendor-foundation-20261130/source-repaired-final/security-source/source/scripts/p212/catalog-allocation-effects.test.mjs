/* Negative-effect/source tests only. No SQLite/Store/actor module imports.
 * The VM executes exact selected producer method text with effects denied.
 * This is not native-runtime, successful admission or physical release proof. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {CATALOG_BOUNDS28} from '../../artifacts/rahal/lib/rawEvidence/persistence/inspectionLimitsA33.node.ts';
import {MEMORY_OBLIGATIONS33,maximumLive33} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA33.node.ts';

const root=new URL('../../artifacts/rahal/lib/rawEvidence/persistence/',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const parse=name=>ts.createSourceFile(name,read(name),ts.ScriptTarget.ESNext,true);
const predicate=(ok,reason)=>{if(!ok)throw Error(reason);};
function receiverMethod(){
  const source=parse('boundedObservation.node.ts');
  const declaration=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='BoundedV2PhysicalObservation');
  const method=declaration.members.find(n=>n.name?.getText(source)==='receive');
  assert.ok(method,'actual receive method must exist');
  const effects=[];
  const code=ts.transpileModule(`class Subject {
    static #finish(){throw Error('UNREACHABLE_FINISH');}
    ${method.getText(source)}
  }`,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
  const Subject=vm.runInNewContext(code+'\nSubject;',{
    CATALOG_BOUNDS28,insist:predicate,
    Buffer:{allocUnsafeSlow(){effects.push('ALLOCATE');throw Error('DENIED_ALLOCATION');}},
    readSync(){effects.push('READ');throw Error('DENIED_READ');},
    createHash(){effects.push('HASH');throw Error('DENIED_HASH');},
  });
  return {Subject,effects};
}
function inspectHeader(){
  const source=parse('catalogBinary.node.ts');
  const functions=['natural','inspectA22BinaryHeader'].map(name=>{
    const fn=source.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name);
    assert.ok(fn,'actual header function must exist');
    return fn.getText(source).replace(/^export /,'');
  }).join('\n');
  const code=ts.transpileModule(functions,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
  return vm.runInNewContext(code+'\ninspectA22BinaryHeader;',{CATALOG_BOUNDS28,insist:predicate,SharedArrayBuffer});
}
function frame(length,rows){
  const bytes=Buffer.alloc(length);
  bytes.write('RAHAL22\0');bytes.writeUInt32BE(1,8);bytes.writeUInt32BE(86,12);
  bytes.writeBigUInt64BE(BigInt(length),16);bytes.writeBigUInt64BE(BigInt(rows),24);
  return bytes;
}

test('receive rejects every invalid digest before allocation, hashing or IO',()=>{
  for(const digest of ['', 'f'.repeat(63), 'F'.repeat(64), 'not-a-digest',null,0,false,undefined,
    {toString(){throw Error('UNTRUSTED_DIGEST_COERCION');}}]){
    const {Subject,effects}=receiverMethod();
    assert.throws(()=>Subject.receive(3,32,digest,32),/A23_BINARY_BUDGET/);
    assert.deepEqual(effects,[]);
  }
});
test('receive rejects an invalid length before allocation, hashing or IO',()=>{
  for(const length of [31,-1,Infinity,NaN,1.5,CATALOG_BOUNDS28.bodyBytes+33]){
    const {Subject,effects}=receiverMethod();
    assert.throws(()=>Subject.receive(3,length,'f'.repeat(64),length),/A23_BINARY_BUDGET/);
    assert.deepEqual(effects,[]);
  }
});
test('header refuses payload above source catalog ceiling even with a larger caller budget',()=>{
  const bytes=frame(CATALOG_BOUNDS28.bodyBytes+33,1);
  assert.throws(()=>inspectHeader()(bytes,bytes.length),/A22_FRAME_LENGTH/);
});
test('header refuses row totals above the source catalog ceiling',()=>{
  const bytes=frame(32,CATALOG_BOUNDS28.rows+1);
  assert.throws(()=>inspectHeader()(bytes,32),/A22_FRAME_ROWS/);
});
test('structural decoder guards cell and row bytes before UTF16 materialization',()=>{
  const source=read('catalogBinary.node.ts');
  const decode=source.slice(source.indexOf('function decodeAdmitted('));
  for(const reason of ['A22_CELL_BYTE_LIMIT','A22_ROW_BYTE_LIMIT']){
    assert.ok(decode.indexOf(reason)>=0&&decode.indexOf(reason)<decode.indexOf('decoder.decode('),reason);
  }
  assert.ok(decode.indexOf('const rowStart=offset;')<decode.indexOf('const value:'));
});
test('scanner allocates retained offset table only after validating the complete header',()=>{
  const source=read('boundedObservation.node.ts');
  const scan=source.slice(source.indexOf('static #scan('),source.indexOf('static #own('));
  assert.ok(scan.indexOf("'A23_BINARY_HEADER'")<scan.indexOf('new Uint32Array(87)'));
});
test('CatalogArena per-invocation one cannot be promoted into a global maximum',()=>{
  const arena=MEMORY_OBLIGATIONS33.find(t=>t.id==='CatalogArena');
  assert.equal(arena.maximumInstances,null);
  assert.equal(maximumLive33(MEMORY_OBLIGATIONS33).maximumBytes,null);
});
test('maximum-live arithmetic conservatively includes teardown coexistence and UNKNOWN',()=>{
  const base=MEMORY_OBLIGATIONS33[0];
  const a={...base,id:'arithmetic-a',start:'COPY',end:'TERMINATE',payloadBytes:8,overheadBytes:2,maximumInstances:2};
  const b={...base,id:'arithmetic-b',start:'TERMINATE',end:'TERMINATE',payloadBytes:6,overheadBytes:3,maximumInstances:2};
  assert.equal(maximumLive33([a,b]).maximumBytes,'38');
  assert.equal(maximumLive33([a,{...b,overheadBytes:null}]).maximumBytes,null);
});
test('standalone digest verifier refuses invalid types before coercion or hash allocation',()=>{
  const source=parse('catalogBinary.node.ts');
  const fn=source.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='verifyA22Digest');
  assert.ok(fn);
  const effects=[];
  const code=ts.transpileModule(fn.getText(source).replace(/^export /,'')+
    '\nglobalThis.subject=verifyA22Digest;', {compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
  const context={insist:predicate,createHash(){effects.push('hash');throw Error('DENIED_HASH_EFFECT');}};
  vm.runInNewContext(code,context);
  for(const value of [null,undefined,false,0,{},Symbol('digest'),{toString(){throw Error('DENIED_COERCION');}}]){
    assert.throws(()=>context.subject(new Uint8Array(),value),/A22_FRAME_DIGEST/);
    assert.deepEqual(effects,[]);
  }
});
test('all 86 static projection routes preserve destinations without allocating selector arrays',()=>{
  const source=read('catalogBinary.node.ts'),start=source.indexOf('let target:');
  const route=source.slice(start,source.indexOf('for(let row=',start));
  assert.ok(start>=0);
  const ast=ts.createSourceFile('routing.ts',route,ts.ScriptTarget.ESNext,true);
  let arrays=0;
  const visit=n=>{if(ts.isArrayLiteralExpression(n))arrays++;ts.forEachChild(n,visit);};
  visit(ast);assert.equal(arrays,0);
  const code=ts.transpileModule('globalThis.select=function(id,tables,indexes,observation){'+
    route+'return target;};',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
  const context={};vm.runInNewContext(code,context);
  const tables=Array.from({length:9},()=>({columns:[],foreignKeys:[],indexes:[]}));
  const indexes=Array.from({length:54},()=>({keys:[]})),observation={schema:[],metadata:[]};
  for(let id=0;id<86;id++){
    const original=id===1?observation.schema:id<29&&id>=2?
      [tables[Math.floor((id-2)/3)].columns,tables[Math.floor((id-2)/3)].foreignKeys,tables[Math.floor((id-2)/3)].indexes][(id-2)%3]:
      id>=29&&id<83?indexes[id-29].keys:id===83?observation.metadata:null;
    assert.equal(context.select(id,tables,indexes,observation),original,'projection '+id);
  }
});
