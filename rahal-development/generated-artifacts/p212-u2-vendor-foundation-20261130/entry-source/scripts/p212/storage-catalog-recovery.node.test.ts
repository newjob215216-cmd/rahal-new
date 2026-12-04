/** New development-file cases only. Uses retained SQL, production SQL plan,
 * comparator and owned-cleanup combinator. No Guardian/provider/admission
 * authority is installed; Node tooling is not the frozen qualified runtime. */
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,mkdirSync,readdirSync,rmSync,statSync,existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {A22_NATIVE_PINS} from '../../artifacts/rahal/lib/rawEvidence/persistence/inspectionPins.node.ts';
import {join,resolve} from 'node:path';
import {fork} from 'node:child_process';
import {V2_RETAINED_SCHEMA_SQL,V2_METADATA,V2_CATALOG_SQL_PLAN,V2_CATALOG_QUERY_SHAPES,
 type V2PhysicalObservation} from '../../artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts';
import {INVOCATION_FIELDS,JOURNAL_FIELDS} from '../../artifacts/rahal/lib/rawEvidence/persistence/model.ts';
import {compareV2CatalogStage} from '../../artifacts/rahal/lib/rawEvidence/persistence/catalogStage.node.ts';
import {withInspectionCleanup} from '../../artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.ts';
type Cell=string|number|null;
const base=process.env.RAHAL_P212_EVIDENCE_DIR?
 join(resolve(process.env.RAHAL_P212_EVIDENCE_DIR),'r5-owned-file-fixtures'):
 resolve('generated-artifacts/p212-u2-resource-holders-20261129/file-fixtures');
assert.ok(base.startsWith(resolve('generated-artifacts')+'/'));
mkdirSync(base,{recursive:true});
function catalog(db:DatabaseSync){
 const projections=V2_CATALOG_SQL_PLAN.map(q=>db.prepare(q.sql).all());
 const shape=V2_CATALOG_QUERY_SHAPES;
 const observation={schema:projections[1],tables:shape.tables.map((t,n)=>({name:t.name,
  columns:projections[2+3*n],foreignKeys:projections[3+3*n],indexes:projections[4+3*n]})),
  indexes:shape.indexes.map((v,n)=>({name:v.name,keys:projections[29+n]})),
  metadata:projections[83],applicationId:projections[84][0].application_id,
  userVersion:projections[85][0].user_version} as V2PhysicalObservation;
 return compareV2CatalogStage('U2_PRE_ENFORCEMENT',{stage:'U2_PRE_ENFORCEMENT',observation});
}
function fixture(use:(db:DatabaseSync,open:()=>DatabaseSync,close:(db:DatabaseSync)=>void,path:string)=>void){
 const dir=mkdtempSync(join(base,'case-')),path=join(dir,'original.sqlite'),owned=new Set<DatabaseSync>();
 let uncertain=false;
 const open=()=>{const db=new DatabaseSync(path);owned.add(db);
  db.exec('PRAGMA busy_timeout=0;PRAGMA foreign_keys=ON;PRAGMA trusted_schema=OFF;PRAGMA mmap_size=0');return db;};
 const close=(db:DatabaseSync)=>{assert(owned.delete(db));try{db.close();}catch(e){uncertain=true;throw e;}};
 withInspectionCleanup(()=>{
  const db=open();db.exec('PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL');
  db.exec(V2_RETAINED_SCHEMA_SQL);
  db.exec(`PRAGMA application_id=${V2_METADATA.application_id};PRAGMA user_version=2`);
  db.prepare('INSERT INTO meta VALUES(1,2,?,?,1,1,?)').run(V2_METADATA.schema_identity,'resource-holder-fixture','{}');
  assert.equal(catalog(db).status,'BASELINE_MATCH');
  use(db,open,close,path);
 },()=>{
  const errors:unknown[]=[];
  for(const db of [...owned])try{close(db);}catch(e){errors.push(e);}
  if(uncertain||errors.length)throw new AggregateError(errors,'UNCERTAIN_FIXTURE_CLOSE_RETAINED');
  const allowed=new Set(['original.sqlite','original.sqlite-wal','original.sqlite-shm']);
  assert(readdirSync(dir).every(name=>allowed.has(name)),'ONLY_OWNED_FIXTURE_PATHS');
  rmSync(dir,{recursive:true});assert(!existsSync(dir));
 });
}
const count=(db:DatabaseSync,table:string)=>Number(db.prepare(`SELECT count(*) AS n FROM ${table}`).get()!.n);
function namespace(db:DatabaseSync){
 db.exec(`INSERT INTO scopes VALUES('fk-scope','fk-account','fk-ride',1,0);
 INSERT INTO sessions VALUES('fk-session','fk-scope','OPEN',1,NULL,'fk-ride');
 INSERT INTO streams VALUES('fk-stream','fk-session',1,'fixture-verifier',0,NULL,'OPEN','LIVE',1,NULL,NULL,NULL,NULL)`);
}
function pair(){
 const id='raw-invocation:v1:'+JSON.stringify(['resource-holder-fixture',1]);
 const eventId='raw-invocation-event:v1:'+JSON.stringify([id,1]);
 const invocation:Record<string,Cell>=Object.fromEntries(INVOCATION_FIELDS.map(k=>[k,null]));
 Object.assign(invocation,{id,scope_key:'fk-scope',session_id:'fk-session',stream_id:'fk-stream',
  origin:'COORDINATOR',original_writer_epoch:1,invocation_no:1,creation_counter:1,core_admitted:1,
  resolution_relationship:'NONE',disposition:'AWAITING_CANDIDATE',settled:0,capture_fact:'PENDING',
  storage_status:'PENDING',failure_observed:0,reserve_record:1,reserve_ride:1,reserved_payload_bytes:1,
  reserved_evidence_events:0,reserved_evidence_bytes:0,head_event_no:1,head_event_id:eventId});
 const journal:Record<string,Cell>=Object.fromEntries(JOURNAL_FIELDS.map(k=>[k,null]));
 Object.assign(journal,{event_id:eventId,invocation_id:id,event_no:1,event_type:'INVOCATION_ADMITTED',
  actor_category:'CORE_WRITER',scope_key:'fk-scope',session_id:'fk-session',stream_id:'fk-stream',
  original_writer_epoch:1,evidence_kind:'DURABLE_ADMISSION',comparison_result:'NOT_PERFORMED',
  granted_evidence_events:0,granted_evidence_bytes:0,result_projection:JSON.stringify(invocation)});
 return {invocation,journal};
}
function insert(db:DatabaseSync,table:string,fields:readonly string[],row:Record<string,Cell>){
 db.prepare(`INSERT INTO ${table}(${fields.join(',')}) VALUES(${fields.map(()=>'?').join(',')})`)
  .run(...fields.map(k=>row[k]));
}
test('new physical lifecycle: pinned WAL reader prevents checkpoint until actual release',()=>fixture((db,open,close,path)=>{
 const reader=open();reader.exec('BEGIN');assert.equal(count(reader,'scopes'),0);
 db.exec("INSERT INTO scopes VALUES('new-scope','account','ride',1,0)");
 assert.equal(count(reader,'scopes'),0);assert.equal(count(db,'scopes'),1);
 const held=db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get()!;
 assert.equal(held.busy,1);assert(statSync(path+'-wal').size>0);assert(existsSync(path+'-shm'));
 reader.exec('ROLLBACK');close(reader);
 assert.equal(db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get()!.busy,0);
 assert.equal(statSync(path+'-wal').size,0);assert.equal(catalog(db).status,'BASELINE_MATCH');
 console.log('R437_WAL_HELD_THEN_RELEASED '+JSON.stringify(held));
}));
test('new physical recovery: active transaction close rolls back before fresh reopening',()=>fixture((db,open,close)=>{
 db.exec("BEGIN;INSERT INTO scopes VALUES('uncommitted','account','ride',1,0)");
 assert.equal(count(db,'scopes'),1);close(db);
 const recovered=open();assert.equal(count(recovered,'scopes'),0);
 assert.deepEqual(recovered.prepare('PRAGMA foreign_key_check').all(),[]);
 assert.equal(catalog(recovered).status,'BASELINE_MATCH');
}));
test('new physical recovery: failed deferred COMMIT remains isolated across reopen and exact retry',()=>fixture((db,open,close)=>{
 namespace(db);const p=pair(),observer=open();
 db.exec('BEGIN');insert(db,'invocation_evidence',JOURNAL_FIELDS,p.journal);
 assert.throws(()=>db.exec('COMMIT'),/FOREIGN KEY constraint failed/);
 assert.equal(count(db,'invocation_evidence'),1);assert.equal(count(observer,'invocation_evidence'),0);
 assert(db.prepare('PRAGMA foreign_key_check').all().length>0);
 db.exec('ROLLBACK');close(db);
 const recovered=open();assert.equal(count(recovered,'invocation_evidence'),0);
 recovered.exec('BEGIN');insert(recovered,'invocation_evidence',JOURNAL_FIELDS,p.journal);
 insert(recovered,'invocations',INVOCATION_FIELDS,p.invocation);recovered.exec('COMMIT');
 assert.equal(count(observer,'invocations'),1);assert.equal(count(observer,'invocation_evidence'),1);
 assert.deepEqual(observer.prepare('PRAGMA foreign_key_check').all(),[]);
 assert.equal(catalog(recovered).status,'BASELINE_MATCH');
 assert.equal(catalog(recovered).operationallyAccepted,false);
 console.log('R437_DEFERRED_RECOVERY '+JSON.stringify({committedInvocations:1,committedEvidence:1}));
}));
test('new physical catalog recovery: transactional index loss rolls back to retained relationships',()=>fixture((db,open,close)=>{
 const index=db.prepare("SELECT name FROM sqlite_schema WHERE type='index' AND sql IS NOT NULL LIMIT 1").get()!.name;
 assert.equal(typeof index,'string');
 db.exec('BEGIN');db.exec('DROP INDEX "'+String(index).replaceAll('"','""')+'"');
 assert.equal(catalog(db).status,'INCOMPATIBLE');db.exec('ROLLBACK');close(db);
 const recovered=open();assert.equal(catalog(recovered).status,'BASELINE_MATCH');
 assert.equal(catalog(recovered).operationallyAccepted,false);
}));
test('new physical owner-death case: reap a development WAL actor before recovery and owned cleanup',async()=>{
 const dir=mkdtempSync(join(base,'death-')),path=join(dir,'original.sqlite');
 let uncertainClose=false;
 const close=(db:DatabaseSync)=>{try{db.close();}catch(e){uncertainClose=true;throw e;}};
 const count=(db:DatabaseSync)=>db.prepare('SELECT count(*) AS n FROM scopes').get()!.n;
 let setup:DatabaseSync|undefined=new DatabaseSync(path),recovered:DatabaseSync|undefined;
 setup.exec(V2_RETAINED_SCHEMA_SQL);
 setup.exec(`PRAGMA application_id=${V2_METADATA.application_id};PRAGMA user_version=2;PRAGMA trusted_schema=OFF`);
 setup.prepare('INSERT INTO meta VALUES(1,2,?,?,1,1,?)').run(V2_METADATA.schema_identity,'death-fixture','{}');
 close(setup);setup=undefined;
 const childEnvironment:NodeJS.ProcessEnv={NODE_NO_WARNINGS:'1'};
 if(process.env.RAHAL_P212_EVIDENCE_DIR)
  childEnvironment.RAHAL_P212_EVIDENCE_DIR=process.env.RAHAL_P212_EVIDENCE_DIR;
 if(process.env.LD_PRELOAD){
  assert.equal(process.env.LD_PRELOAD,A22_NATIVE_PINS.supportPath,'ONLY_APPROVED_SUPPORT_FOR_DEVELOPMENT_CHILD');
  assert.equal(createHash('sha256').update(readFileSync(process.env.LD_PRELOAD)).digest('hex'),A22_NATIVE_PINS.support);
  childEnvironment.LD_PRELOAD=process.env.LD_PRELOAD;
 }
 const child=fork(resolve('scripts/p212/storage-crash-worker.mjs'),[path],{
  execPath:process.execPath,execArgv:[],env:childEnvironment,stdio:['ignore','pipe','pipe','ipc']});
 let reaped=false,diagnostics='';
 child.stdout?.on('data',chunk=>{diagnostics+=chunk.toString();if(diagnostics.length>65536)child.kill('SIGKILL');});
 child.stderr?.on('data',chunk=>{diagnostics+=chunk.toString();if(diagnostics.length>65536)child.kill('SIGKILL');});
 const exited=new Promise<[number|null,NodeJS.Signals|null]>((yes,no)=>{
  child.once('error',no);child.once('exit',(code,signal)=>{reaped=true;yes([code,signal]);});
 });
 let timer:ReturnType<typeof setTimeout>|undefined;
 const timeout=new Promise<never>((_,no)=>{timer=setTimeout(()=>no(Error('DEVELOPMENT_ACTOR_TIMEOUT '+diagnostics)),10000);});
 try{
  const message=await Promise.race([new Promise<Record<string,unknown>>((yes,no)=>{
   child.once('message',v=>yes(v as Record<string,unknown>));
   exited.then(()=>no(Error('ACTOR_EXIT_BEFORE_WAL '+diagnostics)),no);
  }),timeout]);
  assert.equal(message.state,'UNCOMMITTED_WAL');assert.equal(message.pid,child.pid);
  assert(Number(message.walBytes)>32);
  const observer=new DatabaseSync(path);
  try{assert.equal(count(observer),0);}finally{close(observer);}
  assert(child.kill('SIGKILL'));assert.deepEqual(await Promise.race([exited,timeout]),[null,'SIGKILL']);
  assert(reaped,'WAIT_FOR_ACTUAL_REAP_NOT_A_TIMEOUT_RELEASE');
  recovered=new DatabaseSync(path);recovered.exec('PRAGMA trusted_schema=OFF;PRAGMA foreign_keys=ON');
  assert.equal(count(recovered),0);
  assert.deepEqual(recovered.prepare('PRAGMA foreign_key_check').all(),[]);
  assert.equal(catalog(recovered).status,'BASELINE_MATCH');
  assert.equal(recovered.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get()!.busy,0);
  assert.equal(statSync(path+'-wal').size,0);
  console.log('R437_ACTUAL_DEVELOPMENT_ACTOR_REAP '+JSON.stringify({pid:child.pid,
   uncommittedWalBytes:message.walBytes,recoveredRows:0,productionAuthority:false}));
 }finally{
  if(timer)clearTimeout(timer);
  if(!reaped&&child.pid){child.kill('SIGKILL');await exited;}
  // Never remove files under an actor that has not actually been reaped.
  if(setup)close(setup);if(recovered)close(recovered);
  if(reaped&&!uncertainClose){assert(readdirSync(dir).every(n=>['original.sqlite','original.sqlite-wal','original.sqlite-shm'].includes(n)));
   rmSync(dir,{recursive:true});}
 }
});
