/** Prepared U4 cases. DO NOT run during the A28 source/build wave. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {APPROVED_RUNTIME28} from './runtimeClosureA28.node.ts';
import {U2_CATALOG_PHASE28,U3_SPECIFICATION_PHASE28,requireU3Enforced28} from './catalogPhaseA28.node.ts';
import {OPERATION_SUPPORT28,compileMutation28,executeMutation28} from './mutationCompilerA28.node.ts';
import {conservation28,authorizeAccounting28} from './logicalAccountingA28.node.ts';
import type {LoadedOperation28} from './operationLoaderA28.node.ts';
import type {InvocationEvent,ReductionFacts} from './model.ts';
import {requireA28AcceptedScratch} from './scratchLifecycleA28.node.ts';
test('runtime_identity',()=>{
  assert.equal(process.version,'v26.13.0');
  assert.equal(createHash('sha256').update(readFileSync('/proc/self/exe')).digest('hex'),APPROVED_RUNTIME28.node);
});
test('sqlite_identity',()=>{
  type Db={prepare(sql:string):{get():{version:string;source:string};close():void};close():void};
  const sqlite=createRequire(import.meta.url)('node:sqlite') as {Database:new(path:string)=>Db};
  const db=new sqlite.Database(':memory:');
  try{
    const statement=db.prepare('SELECT sqlite_version() AS version,sqlite_source_id() AS source');
    try{const row=statement.get();assert.equal(row.version,APPROVED_RUNTIME28.sqliteVersion);assert.equal(row.source,APPROVED_RUNTIME28.sqliteSource);}
    finally{statement.close();}
  }finally{db.close();}
});
test('catalog_phase',()=>{
  assert.equal(U2_CATALOG_PHASE28.phase,'U2_PRE_ENFORCEMENT_CATALOG');
  assert.equal(U2_CATALOG_PHASE28.proposals.length,28);
  assert.equal(U2_CATALOG_PHASE28.physicalTriggers.length,0);
  assert.equal(U3_SPECIFICATION_PHASE28.enforced,false);
  assert.throws(requireU3Enforced28,/FINAL_CATALOG_T_O/);
});
test('unsupported_plans',()=>{
  assert.equal(OPERATION_SUPPORT28.length,15);
  assert.equal(OPERATION_SUPPORT28.filter(p=>p.compiler==='UNSUPPORTED_EXACT_RELATIONAL_PLAN').length,14);
  for(const plan of OPERATION_SUPPORT28.filter(p=>p.compiler==='UNSUPPORTED_EXACT_RELATIONAL_PLAN')){
    const result=compileMutation28({} as LoadedOperation28,{event_type:plan.event} as InvocationEvent,{} as ReductionFacts);
    assert.equal(result.kind,'UNSUPPORTED');assert.equal(result.executable,false);assert.deepEqual(result.statements,[]);
  }
  assert.throws(executeMutation28,/BEFORE_FIRST_WRITE/);
});
test('maximum_live_admission',()=>{
  assert.throws(()=>requireA28AcceptedScratch(1000000),/MAXIMUM_LIVE_UNPROVED/);
});
test('accounting_no_default_zero',()=>{
  const result=conservation28([]);assert.equal(result.complete,false);assert.ok(result.missing.length>0);
  assert.throws(()=>authorizeAccounting28([]),/INCOMPLETE_ACCOUNTING_NOT_ZERO/);
});
test('native_authority_no_host',()=>{
  type Db={loadExtension(path:string,entry:string):void;exec(sql:string):void;close():void};
  const sqlite=createRequire(import.meta.url)('node:sqlite') as {Database:new(path:string,options:object)=>Db};
  const db=new sqlite.Database(':memory:',{allowExtension:true,defensive:true});
  try{
    const extension=process.env.RAHAL_A28_AUTHORITY;assert.ok(extension);
    db.loadExtension(extension,'sqlite3_authority28_init');
    assert.throws(()=>db.exec('CREATE TABLE bypass(id INTEGER)'));
    assert.throws(()=>db.exec("SELECT rahal_v2_authorize_row('fake',NULL,'forged')"));
    assert.throws(()=>db.exec('SELECT a28_issue_grant()'));
  }finally{db.close();}
});
