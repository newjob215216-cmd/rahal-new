/** A22 AUTHORED / NOT EXECUTED. Native cases accept explicit disposable build
 * paths/bounds, never an application DB or an implicit production budget. */
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, openSync, closeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { once } from 'node:events';
import * as sqlite from 'node:sqlite';
import { A22_NATIVE_PINS, assertA22ArtifactDigest, assertA22EmbeddedIdentity } from './inspectionPins.node.ts';
import { a22MemoryLedger, a22WireBound, requireA22MemoryAdmission } from './inspectionMemory.node.ts';
import { inspectA22BinaryHeader, constructA22Observation, verifyA22Digest } from './catalogBinary.node.ts';
import { checkA22WorkerExit, checkA22OutputFrame, runA22SupervisedScratch, type A22LaunchConfig } from './inspectionSupervisorBounded.node.ts';
import { A22_STARTUP_ORDER } from './inspectionWorker.node.ts';
import { V2_INDEXES, V2_AUTOINDEXES, V2_CATALOG_QUERY_SHAPES, V2_RETAINED_SCHEMA_SQL,
  V2_METADATA, V2_U2_CATALOG_CARDINALITY } from './sqlite.node.ts';
import { readV2InspectionFileIdentities } from './sqlite.node.ts';
import { withV2OwnershipFixture, startV2OwnershipFixtureWorker, inspectV2BoundedOwnershipFixture } from './storeOwnership.node.ts';
import type { Policy } from './model.ts';
const source=(file:string)=>readFileSync(new URL(file,import.meta.url),'utf8');
test('a22: wrong binary, extension, SQLite identity or compile-option fingerprint cannot authorize loading',()=>{
  for(const kind of ['executable','support','extension','launcher','lease'] as const) {
    assert.doesNotThrow(()=>assertA22ArtifactDigest(kind,A22_NATIVE_PINS[kind]));
    for(const bad of ['', '0'.repeat(64), A22_NATIVE_PINS[kind].slice(1)])assert.throws(()=>assertA22ArtifactDigest(kind,bad));
  }
  const identity={version:'3.54.0',sourceId:A22_NATIVE_PINS.sqliteSourceId,compileOptions:A22_NATIVE_PINS.compileOptions};
  assert.doesNotThrow(()=>assertA22EmbeddedIdentity(identity));
  for(const key of ['version','sourceId','compileOptions'] as const)assert.throws(()=>assertA22EmbeddedIdentity({...identity,[key]:'wrong'}));
});

test('a22: missing/zero budget or incomplete source proof refuses before materialization',()=>{
  for(const bad of [0,-1,NaN,Infinity,0.5])assert.throws(()=>a22MemoryLedger(bad));
  const ledger=a22MemoryLedger(1); // arithmetic/refusal fixture, not a worker quota
  assert.equal(ledger.phases.length,8);assert.equal(ledger.maximumBytes,null);
  assert.equal(ledger.complete,false);assert.equal(ledger.nativeMaterialization,'REFUSED');
  assert.equal(ledger.capacityStatus,'NOT_RESERVED');assert.equal(ledger.accounting.complete,false);
  assert.ok(ledger.unknown.some(s=>s.includes('comparator')));
  assert.ok(ledger.unknown.some(s=>s.includes('parser')));
  assert.throws(()=>requireA22MemoryAdmission(1),/MAXIMUM_LIVE_UNPROVED/);
  assert.throws(()=>constructA22Observation(new Uint8Array(0),1,1),/MAXIMUM_LIVE_UNPROVED/);
  assert.equal(a22WireBound(0,0),32+86*12);
  assert.throws(()=>a22WireBound(Number.MAX_SAFE_INTEGER,1),/OVERFLOW/);
});
test('a22: runtime placement and schema gate source order precede any catalog preflight',()=>{
  assert.ok(A22_STARTUP_ORDER.indexOf('SET_AND_READ_SCHEMA_LIMIT_BEFORE_ATTACH')<A22_STARTUP_ORDER.indexOf('ATTACH_PRIVATE_SCRATCH'));
  assert.ok(A22_STARTUP_ORDER.indexOf('DISABLE_EXTENSION_LOADING')<A22_STARTUP_ORDER.indexOf('ATTACH_PRIVATE_SCRATCH'));
  assert.ok(A22_STARTUP_ORDER.indexOf('NATIVE_PREFLIGHT')<A22_STARTUP_ORDER.indexOf('NATIVE_CAPTURE'));
  const native=source('inspectionLauncher.node.c'),worker=source('inspectionWorker.node.ts');
  assert.ok(native.indexOf('put(group,"memory.max"')<native.indexOf('child=fork()'));
  assert.ok(native.indexOf('put(group,"cgroup.procs","0")')<native.indexOf('fexecve(3'));
  assert.match(native,/CGROUP2_SUPER_MAGIC/);assert.match(native,/memory\.swap\.max/);
  assert.match(native,/memory\.oom\.group/);assert.match(native,/pids\.max/);
  assert.match(native,/waitpid/);assert.match(native,/memory\.events/);assert.match(native,/memory\.peak/);
  assert.doesNotMatch(worker,/\.all\(/);assert.doesNotMatch(worker,/backup\(/);
  assert.ok(worker.indexOf('db.close()')<worker.indexOf('process.stdout.write(header)'));
});
test('a22: missing controllers, OOM/kill, nonzero exit or missing final cleanup receipt cannot be accepted',()=>{
  for(const code of [null,1,127])assert.throws(()=>checkA22WorkerExit(code,null,''));
  assert.throws(()=>checkA22WorkerExit(0,'SIGKILL',''));
  const complete='A22_EXIT_V1 code=0 worker=2 group=rahal-a22-1-a placed=1 oom=0 oom_kill=0 peak=42 swap=1 oomgroup=1 empty=1 removed=1\n';
  assert.doesNotThrow(()=>checkA22WorkerExit(0,null,complete));
  for(const [a,b] of [['oom=0','oom=1'],['oom_kill=0','oom_kill=1'],['empty=1','empty=0'],['removed=1','removed=0'],['placed=1','placed=0']]) {
    assert.throws(()=>checkA22WorkerExit(0,null,complete.replace(a,b)));
  }
  assert.throws(()=>checkA22WorkerExit(0,null,complete.slice(0,-1)));
});
test('a22: malformed/truncated/oversized/digest-corrupted binary and partial frames are rejected',()=>{
  const bytes=Buffer.alloc(32);bytes.write('RAHAL22\0');bytes.writeUInt32BE(1,8);
  bytes.writeUInt32BE(86,12);bytes.writeBigUInt64BE(32n,16);
  assert.equal(inspectA22BinaryHeader(bytes,32).bytes,32); // header only, never a complete observation
  assert.throws(()=>inspectA22BinaryHeader(bytes,31));
  assert.throws(()=>inspectA22BinaryHeader(bytes.subarray(0,31),32));
  for(const offset of [0,8,12,16]) { const bad=Buffer.from(bytes);bad[offset]^=1;assert.throws(()=>inspectA22BinaryHeader(bad,32)); }
  verifyA22Digest(bytes,createHash('sha256').update(bytes).digest('hex'));
  assert.throws(()=>verifyA22Digest(bytes,'0'.repeat(64)));
  assert.throws(()=>checkA22OutputFrame(bytes,32));
  const frame=Buffer.alloc(160);frame.write('A22OUT1\0');frame.writeBigUInt64BE(32n,8);
  createHash('sha256').update(bytes).digest().copy(frame,16);frame.writeBigUInt64BE(32n,48);
  frame.writeUInt32BE(1,96);bytes.copy(frame,128);
  assert.equal(checkA22OutputFrame(frame,32).byteLength,32);
  for(const offset of [0,8,16,48,96,100,159]) { const bad=Buffer.from(frame);bad[offset]^=1;assert.throws(()=>checkA22OutputFrame(bad,32)); }
  assert.throws(()=>checkA22OutputFrame(frame.subarray(0,159),32));
});
test('a22: fixed native projection inventory matches retained 9/46/8/39 cardinality source',()=>{
  const header=source('catalogCapture.node.h');
  const declared=[...header.matchAll(/\{"([^"]+)",([0-9]+)\}/g)].map(m=>({name:m[1],rows:Number(m[2])}));
  assert.deepEqual(declared.map(i=>i.name),[...V2_INDEXES,...V2_AUTOINDEXES].map(i=>i.name));
  assert.deepEqual(declared.map(i=>i.rows),V2_CATALOG_QUERY_SHAPES.indexes.map(i=>i.index_xinfo.expectedRows));
  const c=source('catalogCapture.node.c');
  assert.match(c,/count>expected/);assert.match(c,/SQLITE_MISMATCH/);assert.match(c,/SQLITE_INTEGER/);
  assert.match(c,/SQLITE_TEXT/);assert.match(c,/integer < -A22_SAFE/);
  assert.ok(c.indexOf('int rc=walk(s,0,s->cap')<c.indexOf('sqlite3_malloc64(s->bytes)'));
  assert.doesNotMatch(c,/sqlite3_open|#include\s+"sqlite3\.c"/);
});
test('a22: source lease encloses direct WAL capture, worker closure, source verification and cleanup',()=>{
  const owner=source('storeOwnership.node.ts').split('export async function inspectV2BoundedOwnershipFixture')[1].split('function runWorker')[0];
  assert.match(owner,/acquire\(binding,true/);assert.match(owner,/captureBytes\(base\+'-wal'/);
  assert.match(owner,/captureBytes\(base\+'-shm'/);
  assert.doesNotMatch(owner,/backup\(|new Database/);
  assert.ok(owner.indexOf('withOwnedStaging')<owner.indexOf('lease.release()'));
  assert.ok(owner.indexOf('workerClosed=captured.connectionClosed')<owner.indexOf('lease.release()'));
  assert.match(owner,/checkOriginal\(\)/);assert.match(owner,/safeToCleanup/);
});
test('a22: no child, native operation or lease callback starts after unproved pre-admission',async()=>{
  let leaseChecks=0;
  await assert.rejects(runA22SupervisedScratch('/not-an-application-db',
    {memoryBudget:1} as A22LaunchConfig,()=>{leaseChecks++;}),/MAXIMUM_LIVE_UNPROVED/);
  assert.equal(leaseChecks,0);
});

/** Native regression registration is explicit: a future authorized runner
 * supplies disposable compiled artifacts and fixture bounds. No implicit
 * application path, production quota, module-load execution, or OOM-as-PASS. */
export function registerA22NativeRegressions(artifact:{
  extension:string; maximumCellBytes:number; maximumCaptureBytes:number; maximumRows:number; maximumCells:number;
}) {
  const {Database}=sqlite as unknown as {Database:new(path:string,options:object)=>{
    exec(q:string):void;close():void;loadExtension(path:string):void;enableLoadExtension(v:boolean):void;
    prepare(q:string):{get(...v:(string|number)[]):Record<string,unknown>|undefined;run(...v:(string|number)[]):void;close():void};
  }};
  test('a22 native: exact schema limit attaches; maximum-plus-one rejects before preflight and leaves no attachment',()=>{
    assert.equal(createHash('sha256').update(readFileSync(artifact.extension)).digest('hex'),A22_NATIVE_PINS.extension);
    const root=mkdtempSync(join(tmpdir(),'a22-schema-regression-'));
    try {
      for(const count of [3,4]) {
        const path=join(root,`new-${count}.sqlite`);closeSync(openSync(path,'wx',0o600));
        const seed=new Database(path,{allowExtension:false,defensive:true});
        try {for(let n=0;n<count;n++)seed.exec(`CREATE TABLE t${n}(n INTEGER)`);}finally{seed.close();}
        const db=new Database(':memory:',{allowExtension:true,defensive:true});
        const get=(q:string,...v:(string|number)[])=>{const s=db.prepare(q);try{return s.get(...v);}finally{s.close();}};
        try {
          db.loadExtension(artifact.extension);
          assert.equal(get('SELECT a22_configure(4,?,?,?,?) AS n',artifact.maximumCellBytes,
            artifact.maximumCaptureBytes,artifact.maximumRows,artifact.maximumCells)?.n,4);
          db.exec('PRAGMA trusted_schema=OFF');db.enableLoadExtension(false);
          const attach=db.prepare('ATTACH DATABASE ? AS scratch');
          try {
            if(count===3)attach.run(path);
            else assert.throws(()=>attach.run(path),/too many schema objects/);
          }finally{attach.close();}
          assert.equal(get("SELECT count(*) AS n FROM pragma_database_list WHERE name='scratch'")?.n,count===3?1:0);
          if(count===4) {
            // No native catalog entry after ATTACH failure; caller closes.
            assert.equal(get('PRAGMA trusted_schema')?.trusted_schema,0);
          }
        }finally{db.close();}
      }
    }finally{rmSync(root,{recursive:true});}
  });
  test('a22 native: every count and byte boundary is exact; failed preflight forbids capture',()=>{
    const root=mkdtempSync(join(tmpdir(),'a22-count-regression-'));
    const path=join(root,'disposable.sqlite');
    closeSync(openSync(path,'wx',0o600));
    try {
      const seed=new Database(path,{allowExtension:false,defensive:true});
      try {
        seed.exec(`PRAGMA page_size=4096; ${V2_RETAINED_SCHEMA_SQL}
          PRAGMA application_id=${V2_METADATA.application_id}; PRAGMA user_version=2;
          INSERT INTO meta VALUES(1,2,'RAHAL_RAW_EVIDENCE_SQLITE_V2','a22-fixture',1,1,'{}');`);
      }finally{seed.close();}
      const attempt=(bounds:typeof artifact,expectedFailure=false)=>{
        const db=new Database(':memory:',{allowExtension:true,defensive:true});
        const get=(q:string,...v:(string|number)[])=>{const s=db.prepare(q);try{return s.get(...v);}finally{s.close();}};
        try {
          db.loadExtension(artifact.extension);
          get('SELECT a22_configure(64,?,?,?,?)',bounds.maximumCellBytes,bounds.maximumCaptureBytes,bounds.maximumRows,bounds.maximumCells);
          db.exec('PRAGMA trusted_schema=OFF');db.enableLoadExtension(false);
          const attach=db.prepare('ATTACH DATABASE ? AS scratch');
          try{attach.run(path);}finally{attach.close();}
          db.exec('BEGIN');
          if(expectedFailure) {
            assert.throws(()=>get('SELECT a22_preflight() AS n'),/A22_NATIVE_CAPTURE_REFUSED/);
            assert.throws(()=>get('SELECT a22_capture() AS n'),/A22_NATIVE_CAPTURE_REFUSED/);
            return null;
          }
          const receipt=get('SELECT a22_preflight() AS n')!.n as Uint8Array;
          assert.equal(receipt.byteLength,48);
          const v=new DataView(receipt.buffer,receipt.byteOffset,48);
          const [bytes,rows,cells,logical,largest,projections]=[0,8,16,24,32,40].map(n=>Number(v.getBigUint64(n)));
          assert.equal(rows,V2_U2_CATALOG_CARDINALITY.observationRows+1);
          assert.equal(cells,V2_U2_CATALOG_CARDINALITY.observationCells+1);
          assert.equal(projections,86);assert.equal(bytes,a22WireBound(cells,logical));
          const binary=get('SELECT a22_capture() AS n')!.n as Uint8Array;
          assert.equal(binary.byteLength,bytes);assert.equal(inspectA22BinaryHeader(binary,bytes).rows,rows);
          assert.throws(()=>get('SELECT a22_capture() AS n'),/A22_NATIVE_CAPTURE_REFUSED/);
          // Exact native encoding is not a preventive JS allocation proof.
          assert.throws(()=>constructA22Observation(binary,bytes,1),/MAXIMUM_LIVE_UNPROVED/);
          return {bytes,rows,cells,largest};
        }finally{db.close();}
      };
      const measured=attempt(artifact)!;
      const exact={...artifact,maximumCaptureBytes:measured.bytes,maximumRows:measured.rows,
        maximumCells:measured.cells,maximumCellBytes:measured.largest};
      assert.deepEqual(attempt(exact),measured);
      for(const key of ['maximumCaptureBytes','maximumRows','maximumCells','maximumCellBytes'] as const) {
        attempt({...exact,[key]:exact[key]-1},true);
      }
      // Malicious metadata storage classes are created only in this disposable
      // fixture. The inspection connection never changes its security profile.
      for(const sql of [
        "UPDATE meta SET next_namespace=9007199254740992",
        "UPDATE meta SET policy=CAST(X'00' AS BLOB)",
        "UPDATE meta SET policy=0.5",
      ]) {
        const bad=new Database(path,{allowExtension:false,defensive:true});
        try {
          if(sql.includes('policy')) {
            bad.exec('DROP TABLE meta; CREATE TABLE meta(id INTEGER PRIMARY KEY,version INTEGER,schema_identity TEXT,incarnation TEXT,next_namespace INTEGER,next_publication INTEGER,policy);');
            bad.exec("INSERT INTO meta VALUES(1,2,'RAHAL_RAW_EVIDENCE_SQLITE_V2','a22-fixture',1,1,'{}')");
          } else bad.exec('PRAGMA ignore_check_constraints=ON');
          bad.exec(sql);
        }finally{bad.close();}
        attempt(artifact,true);
      }
    }finally{rmSync(root,{recursive:true});}
  });
}

/** This registers only disposable fixture tests, not a package-wide runner. */
export function registerA22LeaseRegressions(artifact:{helper:string;policy:Policy;launch:A22LaunchConfig}) {
  test('a22 lifecycle: crash WAL and source MAIN/WAL/SHM survive refusal; cleanup permits another lease',async()=>{
    assert.equal(createHash('sha256').update(readFileSync(artifact.helper)).digest('hex'),A22_NATIVE_PINS.lease);
    await withV2OwnershipFixture(artifact.helper,async binding=>{
      const seed=startV2OwnershipFixtureWorker({mode:'seed',binding,timeout:0});
      try {
        const [message]=await once(seed,'message');
        assert.equal(message.held,'seed');
      }finally{
        const exited=once(seed,'close');seed.kill('SIGKILL');await exited;
      }
      // Intentional seeder crash constructs crash-WAL input; it is NOT an
      // inspector negative-test result. Assertions below require real evidence.
      const path=join(binding.root,'catalog.sqlite');
      const identity=readV2InspectionFileIdentities(path);
      assert.ok(identity.wal&&identity.wal.bytes>0n&&identity.shm&&identity.shm.bytes>0n);
      const hashes=()=>['','-wal','-shm'].map(s=>createHash('sha256').update(readFileSync(path+s)).digest('hex'));
      const before=hashes();
      for(let n=0;n<2;n++) {
        await assert.rejects(inspectV2BoundedOwnershipFixture(binding,artifact.policy,artifact.launch),/MAXIMUM_LIVE_UNPROVED/);
        assert.deepEqual(readV2InspectionFileIdentities(path),identity);
        assert.deepEqual(hashes(),before);
      }
      // The second proof refusal, rather than ALREADY_ACTIVE, establishes that
      // cleanup was signalled and the source lease was released after it.
    });
  });
}
