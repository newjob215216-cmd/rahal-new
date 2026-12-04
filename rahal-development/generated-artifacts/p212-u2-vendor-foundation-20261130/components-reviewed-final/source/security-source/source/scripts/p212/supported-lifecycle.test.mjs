import assert from 'node:assert/strict';
import test from 'node:test';
import {MappingEvidence33} from '../../artifacts/rahal/lib/rawEvidence/persistence/mappingEvidenceA33.node.ts';
import {RuntimeObserverBudget} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeObserverBudget.node.ts';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {V2_RETAINED_SCHEMA_SQL} from '../../artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts';
const out=path.resolve(process.env.RAHAL_P212_EVIDENCE_DIR||'generated-artifacts/p212-u2-supported-lifecycle-20261130');
const generated=path.resolve('generated-artifacts');
assert.ok(out.startsWith(generated+path.sep),'Owned evidence must stay below generated-artifacts');
fs.mkdirSync(out,{recursive:true});
function owned(name,work){
 const dir=fs.mkdtempSync(path.join(out,name+'-')),file=path.join(dir,'retained.sqlite');
 const db=new DatabaseSync(file,{allowExtension:true});let success=false;
 try{
  db.exec('PRAGMA journal_mode=WAL;PRAGMA foreign_keys=ON;PRAGMA busy_timeout=0');
  db.exec(V2_RETAINED_SCHEMA_SQL);
  db.loadExtension(process.env.RAHAL_SUPPORTED_LIFECYCLE_EXTENSION,'sqlite3_supportedlifecycle_init');
  db.exec('PRAGMA query_only=ON');
  const run=(mode,dest='')=>JSON.parse(db.prepare('SELECT lifecycle_run(?,?) AS j').get(mode,dest).j);
  work({db,file,dir,run});success=true;
 }finally{
  try{db.close();}catch(error){success=false;console.error('OWNED_FIXTURE_CLOSE_FAILED',dir,error);throw error;}
  if(success)fs.rmSync(dir,{recursive:true});else console.error('FAILED_OWNED_FIXTURE_RETAINED',dir);
 }
}
function receipt(name,value){
 fs.writeFileSync(path.join(out,name+(process.env.RAHAL_EVIDENCE_RECEIPT_SUFFIX||'')+'.json'),JSON.stringify(value,null,2),{flag:'wx'});
}

test('swallowed nested observer transitions poison the outer snapshot and the shared family',()=>{
 const family=new RuntimeObserverBudget(),child=family.fork();
 assert.throws(()=>child.snapshot(()=>{
  assert.throws(()=>family.capture({event:'nested'}),/REENTRANCY/);
  return {notAnUninterruptedHistory:true};
 }),/PARTIAL_TRANSITION/);
 assert.throws(()=>family.capture({event:'later'}),/PARTIAL_TRANSITION/);
 assert.equal(child.accounting().partialTransition,true);
});
test('failed invalid mmap retains exact syscall identity without requiring a successful FD pin',()=>{
 const m=new MappingEvidence33();
 const entry={event:'memory-entry',id:21,tid:1,tgid:1,scope:1,mmspace:10,fdtable:2,
  syscall:9,args:[0,0,1,2,-1,-4096]};
 m.observe(entry);
 m.observe({event:'memory-exit',id:21,tid:1,failed:true,result:-22});
 const r=m.finish();
 assert.deepEqual(r.relationships[0].entry.args,entry.args);
 assert.equal(r.relationships[0].exit.failed,true);
 assert.equal(r.mappingLifetimes.live.length,0);
 assert.equal(r.runtimeClosureComplete,false);
});
test('duplicate kernel pin cannot replace immutable first backing evidence',()=>{
 const m=new MappingEvidence33();
 const first={event:'kernel-pin',id:31,tid:1,tgid:1,scope:1,fd:7,dev:'a:b',inode:17,sha256:'a'.repeat(64)};
 m.observe(first);m.observe({...first,inode:99});
 const r=m.finish();
 assert.ok(r.mappingLifetimes.events.some(e=>e.operation==='conflicting-kernel-pin-retained'&&e.conflictingPin.inode===99));
 assert.ok(r.unresolved.some(e=>e.includes('DUPLICATE_KERNEL_PIN')));
});
test('private fork cannot reuse a previously occupied but now empty MM identity',()=>{
 const m=new MappingEvidence33();
 m.observe({event:'initial-resource-lineage',tid:1,mmspace:10});
 m.observe({event:'initial-resource-lineage',tid:2,mmspace:20});
 m.observe({event:'task-exit',tid:2});
 // An observed failed operation still binds MM 20's historical identity.
 m.observe({event:'memory-entry',id:40,tid:2,tgid:2,scope:2,mmspace:20,fdtable:3,
  syscall:11,args:[4096,4096,0,0,0,0]});
 m.observe({event:'memory-exit',id:40,tid:2,failed:true,result:-22});
 assert.throws(()=>m.observe({event:'mmspace-lineage',child:3,mmspace:20,parentMM:10,flags:0}),/COPIED_MM_IDENTITY/);
 assert.throws(()=>m.finish(),/PARTIAL_TRANSITION/);
});
test('actual Backup scalar preserves step failure without inventing another finalization error',()=>{
 owned('scalar-owned',({db,run})=>{
  const failed=run(0),prepare=run(2);
  receipt('sqlite-scalar-current',{failed,prepare});
  assert.equal(failed.rc&255,19);assert.equal(failed.finalizeRaw&255,19);
  assert.equal(failed.finalizeError,0);assert.equal(failed.statementOwned,0);
  assert.equal(failed.statementUncertain,0);
  assert.equal(prepare.rc,1);assert.equal(prepare.statementOwned,0);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
 });
});
test('actual Backup scalar refuses swallowed SQLite callback reentry and finalizes once',()=>{
 owned('reentry-owned',({db,run})=>{
  const r=run(1);receipt('sqlite-reentry-current',r);
  assert.equal(r.rc,4);assert.equal(r.primary,21);assert.equal(r.statementUncertain,1);
  assert.equal(r.statementOwned,0);assert.equal(r.prepareBusy+r.stepBusy+r.finalizeBusy,0);
  assert.equal(db.prepare('SELECT 1 AS v').get().v,1);
 });
});
test('actual Reader partial catalog finalization and Backup preserve borrowed WAL snapshot',()=>{
 owned('copy-owned',({db,file,dir,run})=>{
  db.exec('BEGIN');const original=db.prepare('SELECT type,name,tbl_name,sql FROM sqlite_schema ORDER BY type,name').all();
  const hash=p=>fs.existsSync(p)?createHash('sha256').update(fs.readFileSync(p)).digest('hex'):null;
  const before=[hash(file),hash(file+'-wal')];
  const partial=run(7),copied=run(5,path.join(dir,'copy.sqlite'));
  assert.equal(partial.readerRows,3);assert.equal(partial.readerPrepared,1);assert.equal(partial.readerFinalized,1);
  assert.equal(copied.rc,101);assert.equal(copied.backupFinished,1);assert.equal(copied.backupOwned,0);
  assert.equal(copied.destinationRetained,0);assert.equal(copied.sourceBorrowed,1);
  assert.ok(copied.steps>=1);assert.deepEqual([hash(file),hash(file+'-wal')],before);
  const copy=new DatabaseSync(path.join(dir,'copy.sqlite'),{readOnly:true});
  try{assert.deepEqual(copy.prepare('SELECT type,name,tbl_name,sql FROM sqlite_schema ORDER BY type,name').all(),original);}
  finally{copy.close();}
  const other=new DatabaseSync(file);
  let pinned;
  try{other.exec('PRAGMA busy_timeout=0');pinned=other.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get();}
  finally{other.close();}
  assert.equal(pinned.busy,1); /* independent actual reader lock, not any error */
  db.exec('ROLLBACK');
  receipt('sqlite-reader-backup-current',{partial,copied,pinned,originalObjects:original.length,sourceBytesUnchanged:true});
 });
});
test('actual interruption finishes Backup without treating borrowed source as released',()=>{
 owned('interrupted-owned',({db,dir,run})=>{
  db.exec('BEGIN');db.prepare('SELECT count(*) FROM sqlite_schema').get();
  try{run(3,path.join(dir,'interrupted.sqlite'));}
  catch(error){assert.ok(error.errcode===9||/interrupted/i.test(error.message));}
  const r=JSON.parse(db.prepare('SELECT lifecycle_result() AS j').get().j);
  receipt('sqlite-interrupted-current',r);
  assert.equal(r.rc,9);assert.equal(r.backupFinished,1);assert.equal(r.backupOwned,0);
  assert.equal(r.steps,0);assert.equal(r.sourceBorrowed,1);assert.equal(r.physicalRelease,false);
  db.exec('ROLLBACK');
 });
});
test('actual BUSY destination close retains original handle and never retries it',()=>{
 owned('busy-close-owned',({db,dir,run})=>{
  db.exec('BEGIN');db.prepare('SELECT count(*) FROM sqlite_schema').get();
  const r=run(6,path.join(dir,'busy.sqlite'));receipt('sqlite-busy-close-current',r);
  assert.equal(r.rc,101);assert.equal(r.destinationUnknown,1);assert.equal(r.destinationRetained,1);
  assert.equal(r.closeCalls,1);assert.equal(r.sourceBorrowed,1);assert.equal(r.physicalRelease,false);
  db.exec('ROLLBACK');
 });
});
test('actual terminal callback cannot swallow recursive retirement verification',()=>{
 owned('terminal-owned',({run})=>{
  const r=run(8);receipt('sqlite-terminal-reentry-current',r);
  assert.equal(r.rc,0);assert.equal(r.primary,21);assert.equal(r.statementUncertain,1);
  assert.equal(r.finalizeBusy,0);assert.equal(r.productionAuthority,false);assert.equal(r.physicalRelease,false);
 });
});
