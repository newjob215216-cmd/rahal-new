/** NEW development checks only. Never launches Guardian/Owner or installs
 * production authority. Uses the actual retained V2 SQL without editing it. */
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {V2_RETAINED_SCHEMA_SQL} from '../../artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts';
import {inspectOriginalMain436} from '../../artifacts/rahal/lib/rawEvidence/persistence/privateConnectionA29.node.ts';
import {A22Refusal} from '../../artifacts/rahal/lib/rawEvidence/persistence/inspectionMemory.node.ts';
const extension=process.env.RAHAL_A436_FIXTURE;
assert(extension,'EXPLICIT_DEVELOPMENT_FIXTURE_EXTENSION_REQUIRED');
const root=mkdtempSync(join(tmpdir(),'rahal436-fixture-')),file=join(root,'catalog.sqlite');
const writer=new DatabaseSync(file);
writer.exec(V2_RETAINED_SCHEMA_SQL);
const tables=Number(writer.prepare("SELECT count(*) AS n FROM sqlite_schema WHERE type='table'").get()!.n);
assert(tables>1,'ACTUAL_V2_SCHEMA_REQUIRED');writer.close();
const digest=()=>createHash('sha256').update(readFileSync(file)).digest('hex'),before=digest();
const host=new DatabaseSync(':memory:',{allowExtension:true});
host.loadExtension(resolve(extension),'sqlite3_fixture436_init');host.enableLoadExtension(false);
const run=(action:string)=>host.prepare('SELECT a436_development(?,?) AS n').get(action,file)!.n;
try{
 for(const [action,expected] of [
  ['read',tables],['readonly',1],['association',1],['changed-grant',1],
  ['production-refused',1],['journal',1],['delete-refused',1],['retire-uncertain',1],
  ['observe-close',1],['observe-uncertain',1],
  ['deferred-begin',1],['pin-snapshot',1],
 ] as const){
  test(`new original Unix-VFS role: ${action}`,()=>{
   assert.equal(run(action),expected);
   assert.equal(digest(),before,'SOURCE_BYTES_MUST_NOT_CHANGE');
  });
 }
 test('fixture contains the unchanged actual Guard catalog, not a generic data table',()=>{
  const read=new DatabaseSync(file,{readOnly:true});
  try{
   const rows=read.prepare("SELECT sql FROM sqlite_schema WHERE sql IS NOT NULL ORDER BY name").all();
   assert(rows.length>tables);assert.equal(digest(),before);
  }finally{read.close();}
 });
 test('new Owner source caller preserves canonical A22 refusal before native installation or SQLite',()=>{
  assert.throws(()=>inspectOriginalMain436(file,64*1024*1024),error=>error instanceof A22Refusal);
  assert.equal(digest(),before);
 });
 test.after(()=>{host.close();rmSync(root,{recursive:true,force:true});});
}catch(error){host.close();rmSync(root,{recursive:true,force:true});throw error;}
