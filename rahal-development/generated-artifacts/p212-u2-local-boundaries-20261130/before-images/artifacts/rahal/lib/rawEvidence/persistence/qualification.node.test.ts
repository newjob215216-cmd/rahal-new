import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fixture, proposedPolicy, scope, event } from './sqlite.node.test.ts';
import { SqliteStore } from './sqlite.node.ts';
import { Authority, Namespaces } from './namespace.ts';
import { Repository } from './repository.ts';
import { Recovery } from './recovery.ts';

/** All subprocesses use process.execPath: the owner-approved isolated Node runtime.
 * This is process-crash testing, NOT power-loss, mobile or production qualification.
 * Numeric policies are PROPOSED and NOT OWNER-APPROVED.
 */
const backendUrl = new URL('./sqlite.node.ts', import.meta.url).href;
const namespaceUrl = new URL('./namespace.ts', import.meta.url).href;
const repositoryUrl = new URL('./repository.ts', import.meta.url).href;
const lifecycleUrl = new URL('./lifecycle.ts', import.meta.url).href;
test('qualification uses the exact owner-approved Node binary and platform', () => {
  assert.equal(process.version, 'v26.13.0'); assert.equal(process.platform, 'linux'); assert.equal(process.arch, 'x64');
  assert.equal(createHash('sha256').update(readFileSync(process.execPath)).digest('hex'),
    '0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b');
});
function child(source: string, expectedMarker?: string): Promise<{ code: number | null; signal: string | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const processChild = spawn(process.execPath, ['--input-type=module', '-e', source], {
      env: { ...process.env }, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '', stderr = '', killed = false;
    const timer = setTimeout(() => { processChild.kill('SIGKILL'); reject(new Error('qualification child timeout')); }, 15000);
    processChild.stdout.on('data', chunk => {
      stdout += chunk;
      if (expectedMarker && !killed && stdout.includes(expectedMarker)) {
        killed = true; processChild.kill('SIGKILL');
      }
    });
    processChild.stderr.on('data', chunk => { stderr += chunk; });
    processChild.on('error', error => { clearTimeout(timer); reject(error); });
    processChild.on('exit', (code, signal) => { clearTimeout(timer); resolve({ code, signal, stdout, stderr }); });
  });
}
function setup(path: string, policy = proposedPolicy): string {
  return `import{SqliteStore}from${JSON.stringify(backendUrl)};
import{Authority,Namespaces}from${JSON.stringify(namespaceUrl)};
import{Repository}from${JSON.stringify(repositoryUrl)};
const store=new SqliteStore(${JSON.stringify(path)},${JSON.stringify(policy)});
const authority=new Authority(store);const access=authority.grant(${JSON.stringify(scope)},['WRITE','READ','RECOVER','FINALIZE']);
const ns=new Namespaces(authority);const repo=new Repository(ns);`;
}
for (const boundary of ['PREPARED', 'PUBLISHED'] as const) {
  test(`real subprocess crash after observed ${boundary}, reopen and recover exact bytes`, async () => {
    const f = fixture();
    let reopened: SqliteStore | undefined;
    try {
      const e = event(f.writer), bytes = f.repo.encode(e);
      f.store.close();
      const source = setup(f.path) + `
const writer=${JSON.stringify(f.writer)};const record=${JSON.stringify(e)};
repo.prepare(access,writer,record);
${boundary === 'PUBLISHED' ? `repo.publish(access,writer,${JSON.stringify(e.eventId)});` : ''}
console.log(${JSON.stringify(boundary)});setInterval(()=>{},1000);`;
      const result = await child(source, boundary);
      assert.equal(result.signal, 'SIGKILL', result.stderr);
      assert.ok(result.stdout.includes(boundary));
      reopened = new SqliteStore(f.path, f.policy);
      const a = new Authority(reopened), access = a.grant(scope, ['READ', 'RECOVER']);
      const repo = new Repository(new Namespaces(a)), recovery = new Recovery(repo);
      const disposition = recovery.reconcile(access, f.session, e.eventId, bytes);
      assert.equal(disposition.status, boundary === 'PREPARED' ? 'PREPARED_NOT_PUBLISHED' : 'COMMITTED');
      assert.equal(recovery.recoverSession(access, f.session).status, 'RESOLVED');
      assert.deepEqual(reopened.read(tx => tx.get('SELECT bytes FROM records WHERE id=?', e.eventId)!.bytes), bytes);
      assert.equal(recovery.reconcile(access, f.session, e.eventId, bytes).status, 'COMMITTED');
    } finally { reopened?.close(); f.cleanup(); }
  });
}
test('crash inside an uncommitted transaction retains no candidate after authoritative recovery', async () => {
  const f = fixture();
  let reopened: SqliteStore | undefined;
  try {
    const before = f.store.read(tx => tx.get('SELECT next_publication FROM meta')!.next_publication);
    f.store.close();
    const result = await child(setup(f.path) + `
store.transaction(tx=>{tx.run('UPDATE meta SET next_publication=99');console.log('UNCOMMITTED');process.kill(process.pid,'SIGKILL');});`);
    assert.equal(result.signal, 'SIGKILL', result.stderr);
    assert.ok(result.stdout.includes('UNCOMMITTED'));
    reopened = new SqliteStore(f.path, f.policy);
    assert.equal(reopened.read(tx => tx.get('SELECT next_publication FROM meta')!.next_publication), before);
  } finally { reopened?.close(); f.cleanup(); }
});
test('independent subprocess writers deduplicate identical bytes and receive the same receipt', async () => {
  const f = fixture();
  try {
    const e = event(f.writer);
    const source = setup(f.path) + `
const writer=${JSON.stringify(f.writer)};const record=${JSON.stringify(e)};
const result=await repo.sink(access,writer).appendCaptureEvent(writer.lease,record);
console.log(JSON.stringify(result));store.close();`;
    const results = await Promise.all([child(source), child(source)]);
    for (const result of results) assert.equal(result.code, 0, result.stderr);
    const outputs = results.map(r => JSON.parse(r.stdout.trim()));
    assert.deepEqual(outputs.map(r => r.status).sort(), ['ALREADY_DURABLY_COMMITTED', 'DURABLY_COMMITTED']);
    assert.deepEqual(outputs[0].receipt, outputs[1].receipt);
    assert.equal(f.store.read(tx => tx.get('SELECT COUNT(*) AS n FROM records')!.n), 1);
  } finally { f.cleanup(); }
});
test('cross-process conflicting first candidates never overwrite the winner', async () => {
  const f = fixture();
  try {
    const sources = [event(f.writer), event(f.writer, 1, 'SESSION_STARTED')].map(e => setup(f.path) + `
const writer=${JSON.stringify(f.writer)};console.log(JSON.stringify(await repo.sink(access,writer).appendCaptureEvent(writer.lease,${JSON.stringify(e)})));store.close();`);
    const results = await Promise.all(sources.map(s => child(s)));
    results.forEach(r => assert.equal(r.code, 0, r.stderr));
    const outputs = results.map(r => JSON.parse(r.stdout.trim()));
    assert.equal(outputs.filter(r => r.status === 'DURABLY_COMMITTED').length, 1);
    assert.equal(outputs.filter(r => r.status === 'REJECTED' && r.code === 'IDENTITY_COLLISION').length, 1);
  } finally { f.cleanup(); }
});
test('bounded cross-process lock wait fails without hidden busy retries', async () => {
  const f = fixture();
  try {
    const source = setup(f.path) + `store.transaction(()=>{console.log('LOCKED');Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,1500);});store.close();`;
    const holder = spawn(process.execPath, ['--input-type=module', '-e', source], { env: { ...process.env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let errors = '';
    holder.stderr.on('data', chunk => { errors += chunk; });
    const exited = new Promise<number | null>((resolve, reject) => { holder.on('exit', resolve); holder.on('error', reject); });
    try {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('lock holder timeout')), 10000);
        holder.stdout.on('data', chunk => { if (String(chunk).includes('LOCKED')) { clearTimeout(timer); resolve(); } });
        holder.on('error', e => { clearTimeout(timer); reject(e); });
      });
      const start = Date.now();
      assert.throws(() => f.repo.prepare(f.access, f.writer, event(f.writer)), /locked|busy/i);
      const elapsed = Date.now() - start;
      assert.ok(elapsed >= 150 && elapsed < 1200, `observed wait ${elapsed} ms`);
      assert.equal(await exited, 0, errors);
    } finally { holder.kill('SIGKILL'); }
  } finally { f.cleanup(); }
});
test('crash during actual preparation rolls back the uncommitted candidate', async () => {
  const f = fixture();
  let reopened: SqliteStore | undefined;
  try {
    const e = event(f.writer); f.store.close();
    const source = setup(f.path).replace(
      `new SqliteStore(${JSON.stringify(f.path)},${JSON.stringify(proposedPolicy)})`,
      `new SqliteStore(${JSON.stringify(f.path)},${JSON.stringify(proposedPolicy)},b=>{
        if(armed&&b==='BEFORE_COMMIT'){console.log('PREPARATION_UNCOMMITTED');Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,60000);}
      })`);
    const result = await child(`let armed=false;` + source + `
armed=true;repo.prepare(access,${JSON.stringify(f.writer)},${JSON.stringify(e)});`, 'PREPARATION_UNCOMMITTED');
    assert.equal(result.signal, 'SIGKILL', result.stderr);
    assert.ok(result.stdout.includes('PREPARATION_UNCOMMITTED'));
    reopened = new SqliteStore(f.path, f.policy);
    const a = new Authority(reopened), access = a.grant(scope, ['READ', 'RECOVER']);
    const repo = new Repository(new Namespaces(a)), recovery = new Recovery(repo);
    const r = recovery.recoverSession(access, f.session);
    assert.equal(recovery.reconcile(access, f.session, e.eventId, undefined, r.barrier).status, 'NOT_COMMITTED_AS_OF_BARRIER');
  } finally { reopened?.close(); f.cleanup(); }
});
test('crash after recovery publication preserves recovery disposition and stable receipt', async () => {
  const f = fixture();
  let reopened: SqliteStore | undefined;
  try {
    const e = event(f.writer); f.repo.prepare(f.access, f.writer, e); f.store.close();
    const result = await child(setup(f.path) + `
const b=ns.fence(access,${JSON.stringify(f.session)});
const result=repo.publishRecovered(access,b,${JSON.stringify(e.eventId)});
console.log('RECOVERED '+JSON.stringify(result.receipt));setInterval(()=>{},1000);`, 'RECOVERED ');
    assert.equal(result.signal, 'SIGKILL', result.stderr);
    const originalReceipt = JSON.parse(result.stdout.trim().slice('RECOVERED '.length));
    reopened = new SqliteStore(f.path, f.policy);
    const a = new Authority(reopened), access = a.grant(scope, ['READ', 'RECOVER']);
    const recovery = new Recovery(new Repository(new Namespaces(a)));
    assert.equal(recovery.recoverSession(access, f.session).recovered, 0);
    const state = recovery.reconcile(access, f.session, e.eventId);
    assert.ok(state.status === 'COMMITTED'); assert.deepEqual(state.receipt, originalReceipt);
    assert.equal(reopened.read(tx => tx.get('SELECT recovered FROM records')!.recovered), 1);
  } finally { reopened?.close(); f.cleanup(); }
});
test('crash after terminal manifest commit retains the seal and rejects late writers after reopen', async () => {
  const f = fixture();
  let reopened: SqliteStore | undefined;
  try {
    const e = event(f.writer); f.repo.prepare(f.access, f.writer, e); f.store.close();
    const result = await child(setup(f.path) + `
import{finalizeSession}from${JSON.stringify(lifecycleUrl)};
const b=ns.fence(access,${JSON.stringify(f.session)});repo.publishRecovered(access,b,${JSON.stringify(e.eventId)});
const m=finalizeSession(repo,access,b,'FINALIZED_INTERRUPTED_LOSS_UNKNOWN',{acceptDeclaredLoss:false,acceptUnknownCaptureLoss:true});
console.log('SEALED '+JSON.stringify(m));setInterval(()=>{},1000);`, 'SEALED ');
    assert.equal(result.signal, 'SIGKILL', result.stderr);
    const originalManifest = JSON.parse(result.stdout.trim().slice('SEALED '.length));
    reopened = new SqliteStore(f.path, f.policy);
    const a = new Authority(reopened), access = a.grant(scope, ['WRITE', 'READ', 'RECOVER']);
    const repo = new Repository(new Namespaces(a));
    assert.throws(() => repo.prepare(access, f.writer, event(f.writer, 2)), /SESSION_CLOSED/);
    assert.deepEqual(JSON.parse(reopened.read(tx => tx.get('SELECT manifest FROM sessions WHERE id=?', f.session)!.manifest)), originalManifest);
    assert.equal(originalManifest.captureLossCount, null);
    assert.equal(new Recovery(repo).reconcile(access, f.session, e.eventId).status, 'COMMITTED');
  } finally { reopened?.close(); f.cleanup(); }
});
