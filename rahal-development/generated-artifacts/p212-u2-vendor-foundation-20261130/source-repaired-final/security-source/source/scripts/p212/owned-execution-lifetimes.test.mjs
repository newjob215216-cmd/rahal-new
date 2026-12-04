import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {executeOwnedRead29} from '../../artifacts/rahal/lib/rawEvidence/persistence/ownedReadStatement.node.ts';
import {V2_RETAINED_SCHEMA_SQL,V2_METADATA} from '../../artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts';
const base=resolve('generated-artifacts/p212-u2-native-execution-20261129/files');
mkdirSync(base,{recursive:true});
function recording({before=false,prepare=false,bind=false,evaluate=false,close=false}={}){
 const events=[],h={},stmt={
  get(){events.push('get');if(evaluate)throw Error('EVALUATE');return {n:1};},
  all(){events.push('all');if(evaluate)throw Error('EVALUATE');return [{n:1}];},
  close(){events.push('close');if(close)throw Error('CLOSE');}
 };
 const native={
  readPrepare(handle,tx,digest){assert.equal(handle,h);assert.equal(tx,1);assert.match(digest,/^[0-9a-f]{64}$/);
   events.push('before');if(before)throw Error('BEFORE');},
  readBind(handle,s){assert.equal(s,stmt);events.push('bind');if(bind)throw Error('BIND');},
  step(){},
  readDone(handle,s,success){assert.equal(s,stmt);events.push('done:'+success);},
  readClosed(handle,s,success){assert.equal(s,stmt);events.push('closed:'+success);},
  quarantine(){events.push('quarantine');}
 };
 const run=()=>executeOwnedRead29(native,h,1,'SELECT n',[],false,()=>{
  events.push('prepare');if(prepare)throw Error('PREPARE');return stmt;
 });
 return {events,run};
}
test('actual Owner read adapter admits before prepare and retains identity until close acknowledgement',()=>{
 const x=recording();assert.deepEqual(x.run(),{n:1});
 assert.deepEqual(x.events,['before','prepare','bind','get','done:true','close','closed:true']);
});
test('native pre-effect refusal prevents actual prepare callback',()=>{
 const x=recording({before:true});assert.throws(x.run,/BEFORE/);assert.deepEqual(x.events,['before']);
});
test('ambiguous prepare retains native context, without inventing a statement to close',()=>{
 const x=recording({prepare:true});assert.throws(x.run,/PREPARE/);
 assert.deepEqual(x.events,['before','prepare','quarantine']);
});
test('failed reference binding still closes actual statement and quarantines context',()=>{
 const x=recording({bind:true});assert.throws(x.run,/BIND/);
 assert.deepEqual(x.events,['before','prepare','bind','close','quarantine']);
});
test('read evaluation failure is independently observed and statement closed exactly once',()=>{
 const x=recording({evaluate:true});assert.throws(x.run,/EVALUATE/);
 assert.deepEqual(x.events,['before','prepare','bind','get','done:false','close','closed:true']);
});
test('close failure retains uncertainty rather than accepting query success',()=>{
 const x=recording({close:true});assert.throws(x.run,/CLOSE/);
 assert.deepEqual(x.events,['before','prepare','bind','get','done:true','close','closed:false']);
});
test('evaluation and close failures both survive; no retry or dropped primary failure',()=>{
 const x=recording({evaluate:true,close:true});let failure;
 try{x.run();}catch(e){failure=e;}
 assert(failure instanceof AggregateError);assert.match(String(failure.errors[0]),/EVALUATE/);
 assert.match(String(failure.errors[1]),/CLOSE/);assert.equal(x.events.filter(x=>x==='close').length,1);
});
function physical(use){
 const dir=mkdtempSync(join(base,'reader-')),path=join(dir,'source.sqlite');
 const writer=new DatabaseSync(path);
 writer.exec(V2_RETAINED_SCHEMA_SQL);
 writer.exec(`PRAGMA application_id=${V2_METADATA.application_id};PRAGMA user_version=2`);
 writer.prepare('INSERT INTO meta VALUES(1,2,?,?,1,1,?)').run(V2_METADATA.schema_identity,'execution438','{}');
 writer.close();
 const db=new DatabaseSync(path,{readOnly:true,allowExtension:true});
 try{
  db.loadExtension(resolve('generated-artifacts/p212-u2-native-execution-20261129/reader-fixture.so'),'sqlite3_executionfixture438_init');
  use(db);
 }finally{db.close();rmSync(dir,{recursive:true});}
}
test('real retained file schema runs actual native owned catalog statement and sorting observations',()=>physical(db=>{
 const r=JSON.parse(db.prepare('SELECT fixture_execution438(0) AS j').get().j);
 assert.equal(r.rc,101);assert.equal(r.rows,63);assert.equal(r.prepared,1);assert.equal(r.finalized,1);
 assert.equal(r.owned,0);assert.equal(r.bytes,0);assert(r.peak>0);assert(r.vmSteps>0);
 assert.equal(r.unknown,0);assert.equal(r.qualification,false);assert.equal(r.capacity,'NOT_RESERVED');
}));
test('actual native statement slot refuses a concurrent prepare before allocating a second statement',()=>physical(db=>{
 const r=JSON.parse(db.prepare('SELECT fixture_execution438(1) AS j').get().j);
 assert.equal(r.denied,1);assert.equal(r.prepared,1);assert.equal(r.finalized,1);assert.equal(r.rows,63);
}));
test('actual interrupted engine execution finalizes the owned statement and permits a fresh isolated invocation',()=>physical(db=>{
 const r=JSON.parse(db.prepare('SELECT fixture_execution438(2) AS j').get().j);
 assert.equal(r.rc,9);assert.equal(r.finalize,9);assert.equal(r.prepared,r.finalized);assert.equal(r.owned,0);
 const recovered=JSON.parse(db.prepare('SELECT fixture_execution438(0) AS j').get().j);
 assert.equal(recovered.rc,101);assert.equal(recovered.rows,63);
}));
test('real SQLite prepare failure leaves no abandoned statement, reentrant finalization retains ownership until safe close',()=>physical(db=>{
 const invalid=JSON.parse(db.prepare('SELECT fixture_execution438(3) AS j').get().j);
 assert.equal(invalid.rc,1);assert.equal(invalid.owned,0);assert.equal(invalid.prepared,invalid.finalized);
 const active=JSON.parse(db.prepare('SELECT fixture_execution438(4) AS j').get().j);
 assert.equal(active.denied,1);assert.equal(active.owned,0);assert.equal(active.prepared,active.finalized);
}));
test('actual engine progress callback cannot return a row after poisoning its owned Reader',()=>physical(db=>{
 const r=JSON.parse(db.prepare('SELECT fixture_execution438(5) AS j').get().j);
 assert.equal(r.rc,4);assert.equal(r.rows,0);assert.equal(r.prepared,1);assert.equal(r.finalized,1);
 assert.equal(r.owned,0);
}));
test('all 86 actual retained native catalog projections retire independently through the changed owned SQLite wrappers',()=>physical(db=>{
 const r=JSON.parse(db.prepare('SELECT fixture_execution438(6) AS j').get().j);
 assert.equal(r.rc,101);assert.equal(r.projections,86);
 assert.equal(r.prepared,86);assert.equal(r.finalized,86);assert.equal(r.owned,0);
 assert.equal(r.unknown,0);assert.equal(r.bytes,0);assert(r.vmSteps>0);assert(r.peak>0);
 assert.equal(r.qualification,false);assert.equal(r.capacity,'NOT_RESERVED');
 assert(r.readerPayloadBytes>65536);
}));
