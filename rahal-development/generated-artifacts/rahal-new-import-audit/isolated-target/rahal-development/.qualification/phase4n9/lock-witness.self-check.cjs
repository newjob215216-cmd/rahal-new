// In-memory/native-free checks. Temporary append-only evidence only.
const assert = require('node:assert/strict');
const { PassThrough } = require('node:stream');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { lockWitness, PREFIX } = require('./lock-witness.cjs');
const { verifySession } = require('./observer.cjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase4n14-check-'));
let serial = 0;
const diagnostic = (pid=9, db=42, key=4121001) =>
  `N14:${pid} LOG:  process ${pid} still waiting for ExclusiveLock on advisory lock [${db},0,${key},1] after 1000.000 ms\n`;
async function setup(change = {}) {
  const stream = new PassThrough(); let expire, validations=0, injections=0;
  const witness = lockWitness(stream, path.join(dir, `${++serial}.jsonl`), 5000,
    { set(fn) { expire=fn; return 1; }, clear() {} });
  const row = { pid:9,backend_start:'start',xact_start:'transaction',database_oid:42,
    state:'active',wait_event_type:'Lock',wait_event:'advisory',classid:'0',
    objid:'4121001',objsubid:1,mode:'ExclusiveLock',granted:false,holder:8,
    blocked_by_holder:true,...change };
  const admin = { async query(sql) {
    if (sql.includes('current_user AS role')) return {rows:[{database:'phase4n_qualification',
      role:'qualification',address:'127.0.0.1',port:43210,directory:'/tmp/phase4n-check/data',observer_pid:8}]};
    if (sql.includes('AS waits')) return {rows:[{backend_start:'start',xact_start:'transaction',database_oid:42,
      waits:'on',prefix:PREFIX,language:'C',collector:'off',destination:'stderr'}]};
    if (sql.includes('FROM pg_stat_activity a') && sql.includes('JOIN pg_locks')) {
      validations++; return {rows:[row]};
    }
    if (sql.includes('pg_terminate_backend')) { injections++;return {rows:[{terminated:true}]}; }
    throw Error(`Unexpected SQL ${sql}`);
  }};
  const observer=await verifySession(admin,{database:'phase4n_qualification',port:43210,dataDirectory:'/tmp/phase4n-check/data'},witness);
  await observer.armPending(9,4121001);
  const done=observer.provePendingAndTerminate(9); done.catch(()=>{});
  return {stream,witness,done,observer,expire:()=>expire(),counts:()=>[validations,injections]};
}
async function main() {
  const good=await setup(); good.stream.write(diagnostic()+diagnostic());
  await good.done; assert.deepEqual(good.counts(),[1,1]);
  await assert.rejects(good.observer.provePendingAndTerminate(9));
  assert.deepEqual(good.counts(),[1,1]);good.witness.closeAfterEvidence();
  const concurrent=await setup();
  await assert.rejects(concurrent.observer.provePendingAndTerminate(9));
  concurrent.stream.write(diagnostic().slice(0,30));
  assert.deepEqual(concurrent.counts(),[0,0]);
  concurrent.stream.write(diagnostic().slice(30));await concurrent.done;
  assert.deepEqual(concurrent.counts(),[1,1]);concurrent.witness.closeAfterEvidence();
  for (const raw of [diagnostic(10),diagnostic(9,43),diagnostic(9,42,4121002),'']) {
    const c=await setup();c.stream.write(raw);
    assert.deepEqual(c.counts(),[0,0]);c.expire();
    await assert.rejects(c.done,/BLOCKED/);assert.deepEqual(c.counts(),[0,0]);c.witness.closeAfterEvidence();
  }
  for (const change of [{holder:7},{blocked_by_holder:false},{database_oid:43},
    {objid:'4121002'},{backend_start:'replacement'},{granted:true},{xact_start:null},{xact_start:'replacement'},
    {wait_event:'other'},{mode:'ShareLock'},{pid:10},{objsubid:2}]) {
    const c=await setup(change);c.stream.write(diagnostic());
    await assert.rejects(c.done,/BLOCKED/);assert.deepEqual(c.counts(),[1,0]);
    await assert.rejects(c.observer.provePendingAndTerminate(9));
    assert.deepEqual(c.counts(),[1,0]);c.witness.closeAfterEvidence();
  }
  for (const fault of [
    c=>c.stream.write('process ??? still waiting for advisory lock malformed\n'),
    c=>c.stream.emit('error',Error('feed failure')),
    c=>c.expire(),
    c=>{c.stream.write(diagnostic());c.stream.emit('error',Error('after event'));},
  ]) {
    const c=await setup();fault(c);await assert.rejects(c.done,/BLOCKED/);
    assert.equal(c.counts()[1],0);c.witness.closeAfterEvidence();
  }
  // A local admission gate alone produces no event/SQL authorization.
  const c=await setup();const {gate}=require('./primitives.cjs');
  const entered=gate();entered.open();await entered.promise;
  assert.deepEqual(c.counts(),[0,0]);c.expire();await assert.rejects(c.done,/BLOCKED/);
  c.witness.closeAfterEvidence();
  console.log('Lock witness in-memory checks PASS: matching, wrong PID/key/database, holder/blocker, duplicates, malformed/feed failures, validation failures, deadline, local admission. No native execution.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
