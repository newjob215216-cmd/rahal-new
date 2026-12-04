import { childEnvironment } from './childEnvironment.node.ts';
/** Node-only V2 ownership qualification. This module has no application
 * entrypoint. Its bootstrap creates a new disposable store, never adopts one. */
import { fork, type ChildProcess } from 'node:child_process';
import { createHash } from 'node:crypto';
import {HISTORICAL_V1_FIXTURE30} from './v1FixtureA30.node.ts';
import { closeSync, constants as fs, fstatSync, lstatSync, mkdtempSync, openSync, readSync,
  realpathSync, readdirSync, rmdirSync, unlinkSync, writeSync } from 'node:fs';
import { createRequire } from 'node:module';
import { inheritedLeaseModule415 } from './pinnedImageA415.node.ts';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import * as sqlite from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import {guardianSqliteUri413} from './guardianSqliteUriA413.node.ts';
import { insist, inspectionResourceRequirements, validatePolicy, type Policy } from './model.ts';
import { applyV2ScratchLimits, checkV2U2CatalogLogicalPreflight, configureV2ScratchPragmas,
  measureV2ScratchCatalogLogical, readV2InspectionFileIdentities, V2_METADATA, V2_RETAINED_SCHEMA_SQL,V2_INDEXES,V2_INDEX_SQL,V2_TABLE_SQL,
  verifyV2InspectionFileContinuity, verifyV2ScratchPageEnvelope, v2ScratchConnectionOptions,
  type V2InspectionFileIdentities, type V2SqliteLimits } from './sqlite.node.ts';
import { runA22SupervisedScratch, type A22LaunchConfig } from './inspectionSupervisorBounded.node.ts';
import { A22Refusal } from './inspectionMemory.node.ts';
import { loadPrivateA23Support, type A23NativeSupport } from './inspectionAddressSpace.node.ts';
import { A23_NATIVE_PINS } from './inspectionA23Pins.node.ts';
import { runA24SupervisedFixture,a24CleanupProved,type A24RunConfig } from './inspectionSupervisorA24.node.ts';
import { withInspectionCleanup } from './inspectionCleanup.node.ts';
import { withInspectionAsyncCleanup } from './inspectionAsyncCleanup.node.ts';
import { inspectionFailureEnvelope, inspectionFailureSummary, inspectionWorkerFailure } from './inspectionFailure.node.ts';

type Db = Parameters<typeof configureV2ScratchPragmas>[0] & {
  close(): void;
  setAuthorizer(callback: (action: number, arg1: string | null, arg2: string | null,
    schema: string | null, origin: string | null) => number): void;
};
const { Database, backup, constants: sql } = sqlite as unknown as {
  Database: new (path: string, options: object) => Db;
  backup(source: Db, destination: string, options: { rate: number; progress(): void }): Promise<number>;
  constants: Record<string, number>;
};
type FixtureBinding = Readonly<{
  root: string; rootDev: bigint; rootIno: bigint; lockDev: bigint; lockIno: bigint; helper: string;
}>;
const fixtures = new WeakMap<FixtureBinding, { workers: number; inspecting: boolean }>();
function fixtureState(binding: FixtureBinding) {
  const state = fixtures.get(binding);
  insist(state, 'V2_FIXTURE_BOOTSTRAP_REQUIRED');
  return state;
}
type NativeLease = {
  acquire(path: string, rootDev: bigint, rootIno: bigint, lockDev: bigint, lockIno: bigint,
    exclusive: boolean, timeout: number): unknown;
  verify(handle: unknown): void;
  release(handle: unknown): void;
  duplicate?(handle:unknown):number;
  scratchCreate30?():string;
  scratchClean30?():void;
};
const lockName = 'v2-store.lock';
const storeName = 'catalog.sqlite';
const sourceId = '2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3';
const noExtensions = { allowExtension: false, enableDoubleQuotedStringLiterals: false, defensive: true };
const scalar = (db: Db, statement: string) => {
  const s = db.prepare(statement);
  return withInspectionCleanup(() => s.get(), () => s.close());
};
function verifyRuntime(db: Db) {
  const id = scalar(db, 'SELECT sqlite_version() AS version, sqlite_source_id() AS sourceId');
  insist(process.version === 'v26.13.0' && id?.version === '3.54.0' && id.sourceId === sourceId,
    'V2_OWNERSHIP_RUNTIME_MISMATCH');
}
function acquire(binding: FixtureBinding, exclusive: boolean, timeout: number) {
  insist(process.platform === 'linux' && process.arch === 'x64' && process.version === 'v26.13.0',
    'V2_OWNERSHIP_RUNTIME_MISMATCH');
  insist(Number.isInteger(timeout) && timeout >= 0 && timeout <= 0x7fffffff, 'LEASE_TIMEOUT_CONFIGURATION');
  insist(realpathSync(binding.root) === binding.root, 'LEASE_IDENTITY');
  const native = (inheritedLeaseModule415(binding.helper) ??
    createRequire(import.meta.url)(binding.helper)) as NativeLease;
  const handle = native.acquire(binding.root, binding.rootDev, binding.rootIno, binding.lockDev, binding.lockIno,
    exclusive, timeout);
  return Object.freeze({ verify: () => native.verify(handle), release: () => native.release(handle),
    scratch: native.scratchCreate30 && native.scratchClean30 ? {
      create:()=>native.scratchCreate30!(), clean:()=>native.scratchClean30!(),
    } : undefined,
    retainGuardian:()=>{
      native.verify(handle);insist(native.duplicate,'A24_GUARDIAN_LEASE_UNAVAILABLE');
      return native.duplicate(handle);
    },
  });
}

type Lease = ReturnType<typeof acquire>;
// On an exception in open/setup or closure the lease is not released. This
// disposable owner is process-isolated; only process death recovers uncertainty.
function openSharedReader(binding: FixtureBinding, timeout: number) {
  const lease = acquire(binding, false, timeout);
  const path = join(binding.root, storeName);
  let db: Db;
  let constructing = false;
  try {
    readSourceIdentity(path);
    constructing = true;
    // This fixture connection needs write-capable SQLite for its fixed WAL
    // checkpoint, but it never offers SQL, transactional writes, or DDL.
    db = new Database(path, noExtensions);
    verifyRuntime(db);
    db.exec('PRAGMA trusted_schema=OFF');
    insist(scalar(db, 'PRAGMA trusted_schema')?.trusted_schema === 0, 'V2_OWNERSHIP_TRUSTED_SCHEMA');
  } catch (error) {
    if (!constructing) lease.release();
    throw error;
  }
  let state: 'idle' | 'read' | 'checkpoint' | 'denial-probe' | 'closing' | 'closed' = 'idle';
  db.setAuthorizer((action, table, column, schema, origin) => {
    if (origin !== null) return sql.SQLITE_DENY;
    if (state === 'checkpoint') {
      return action === sql.SQLITE_PRAGMA && table === 'wal_checkpoint' && column === 'PASSIVE' && schema === 'main'
        ? sql.SQLITE_OK : sql.SQLITE_DENY;
    }
    if (state !== 'read') return sql.SQLITE_DENY;
    if (action === sql.SQLITE_SELECT) return sql.SQLITE_OK;
    return action === sql.SQLITE_READ && table === 'meta' && column === 'version' && schema === 'main'
      ? sql.SQLITE_OK : sql.SQLITE_DENY;
  });
  return Object.freeze({
    readVersion() {
      insist(state === 'idle', 'V2_OWNER_UNAVAILABLE'); lease.verify();
      state = 'read';
      try { return scalar(db, 'SELECT version FROM main.meta')?.version; }
      catch (error) { state = 'closing'; throw error; }
      finally { if (state === 'read') state = 'idle'; }
    },
    proveWriteDenied() {
      insist(state === 'idle', 'V2_OWNER_UNAVAILABLE'); lease.verify();
      state = 'denial-probe';
      try { scalar(db, 'INSERT INTO meta(version) VALUES(2)'); }
      finally { state = 'idle'; }
    },
    checkpoint() {
      insist(state === 'idle', 'V2_OWNER_UNAVAILABLE'); lease.verify();
      state = 'checkpoint';
      try { return scalar(db, 'PRAGMA main.wal_checkpoint(PASSIVE)'); }
      catch (error) { state = 'closing'; throw error; }
      finally { if (state === 'checkpoint') state = 'idle'; }
    },
    close() {
      insist(state === 'idle', 'V2_OWNER_UNAVAILABLE');
      state = 'closing'; // no retry or release after an exception
      db.close();
      lease.release();
      state = 'closed';
    },
    // Fault injection for the isolated worker only: simulate an unconfirmed
    // close with the REAL connection and REAL shared lease still live.
    refuseUncertainClose() { state = 'closing'; throw new Error('FIXTURE_CLOSE_UNCERTAIN'); },
  });
}

function prepareFixture(binding: FixtureBinding) {
  const lease = acquire(binding, true, 0);
  const path = join(binding.root, storeName);
  closeSync(openSync(path, 'wx', 0o600));
  const db = new Database(path, noExtensions);
  verifyRuntime(db);
  // Private one-shot fixture initializer, not a callable SQL or Core writer.
  db.exec(`PRAGMA page_size=4096; PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; PRAGMA trusted_schema=OFF;
      ${V2_RETAINED_SCHEMA_SQL}
      PRAGMA application_id=${V2_METADATA.application_id}; PRAGMA user_version=2;
      INSERT INTO meta VALUES(1,2,'RAHAL_RAW_EVIDENCE_SQLITE_V2','fixture-wal',1,1,'{}');`);
  db.setAuthorizer(() => sql.SQLITE_DENY);
  return () => { db.close(); lease.release(); };
}

/** Fixed adversaries on a newly issued disposable fixture only. Never a
 * generic SQL/path endpoint, application opener or schema migration. */
export const CATALOG_ADVERSARIES_A30=Object.freeze([
  'missing-object','extra-trigger','unexpected-view','wrong-metadata','altered-check',
  'altered-generated','wrong-fk-timing','wrong-index-order','wrong-index-predicate',
  'missing-check','altered-ddl','wrong-fk-action','wrong-types','v1','incompatible','duplicate-object','no-sidecars',
] as const);
type CatalogAdversary30=typeof CATALOG_ADVERSARIES_A30[number];
function mutateCatalogFixture30(binding:FixtureBinding,adversary:CatalogAdversary30){
  insist(CATALOG_ADVERSARIES_A30.includes(adversary),'A30_UNKNOWN_CATALOG_ADVERSARY');
  // Intentionally corrupt only the disposable adversary's catalog. This is
  // not the approved inspection/application profile, which remains defensive.
  const lease=acquire(binding,true,0),db=new Database(join(binding.root,storeName),{...noExtensions,defensive:false});
  verifyRuntime(db);db.exec('PRAGMA wal_autocheckpoint=0;PRAGMA trusted_schema=OFF;');
  const rewrite=(from:string,to:string)=>{
    insist(from!==to&&V2_RETAINED_SCHEMA_SQL.includes(from),'A30_ADVERSARY_TOKEN_NOT_PRESENT');
    const quote=(s:string)=>"'"+s.replaceAll("'","''")+"'";
    db.exec(`PRAGMA writable_schema=ON;
      UPDATE sqlite_schema SET sql=replace(sql,${quote(from)},${quote(to)})
        WHERE type='table' AND instr(sql,${quote(from)})>0;
      PRAGMA writable_schema=OFF;`);
    const check=db.prepare('SELECT changes() AS n');
    withInspectionCleanup(()=>{
      insist(Number(check.get()?.n)>0,'A30_ADVERSARY_DID_NOT_CHANGE_PHYSICAL_CATALOG');
    },()=>check.close());
  };
  if(adversary==='missing-object')db.exec(`DROP INDEX ${V2_INDEXES[0].name}`);
  if(adversary==='extra-trigger')db.exec('CREATE TRIGGER a30_unexpected AFTER INSERT ON meta BEGIN SELECT 1; END');
  if(adversary==='unexpected-view')db.exec('CREATE VIEW a30_unexpected AS SELECT 1 AS value');
  if(adversary==='wrong-metadata')db.exec('PRAGMA user_version=177');
  if(adversary==='no-sidecars'){
    const result=scalar(db,'PRAGMA wal_checkpoint(TRUNCATE)');
    insist(Number(result?.busy)===0,'A30_MISSING_SIDECARS_CHECKPOINT_BUSY');
  }
  if(adversary==='incompatible')db.exec('PRAGMA application_id=177');
  if(adversary==='duplicate-object'){
    // Ordinary CREATE correctly denies a duplicate name. Writable-schema is
    // confined to this corrupt input fixture, not inspection or application.
    db.exec(`PRAGMA writable_schema=ON;
      INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)
        SELECT type,name,tbl_name,rootpage,sql FROM sqlite_schema WHERE name='${V2_INDEXES[0].name}';
      PRAGMA writable_schema=OFF;`);
    const count=scalar(db,`SELECT count(*) AS n FROM sqlite_schema WHERE name='${V2_INDEXES[0].name}'`);
    insist(Number(count?.n)===2,'A30_DUPLICATE_FIXTURE_NOT_INSTALLED');
  }
  if(adversary==='v1'){
    db.exec('PRAGMA foreign_keys=OFF');
    for(const table of Object.keys(V2_TABLE_SQL))db.exec(`DROP TABLE ${table}`);
    db.exec(HISTORICAL_V1_FIXTURE30);
    db.exec("PRAGMA user_version=1;PRAGMA application_id=0;INSERT INTO meta VALUES(1,1,'fixture-v1',1,1,'{}')");
  }
  if(adversary==='altered-check')rewrite('CONSTRAINT m_id CHECK (id = 1)','CONSTRAINT m_id CHECK (id >= 1)');
  if(adversary==='missing-check')rewrite('CONSTRAINT m_id CHECK (id = 1),','');
  if(adversary==='altered-ddl')rewrite(') STRICT',')');
  if(adversary==='wrong-fk-action')rewrite('ON DELETE NO ACTION','ON DELETE CASCADE');
  if(adversary==='wrong-types'){
    rewrite('version INTEGER NOT NULL','version TEXT NOT NULL');
    db.exec("PRAGMA schema_version=1000;UPDATE meta SET version='2'");
  }
  if(adversary==='altered-generated')rewrite("CASE WHEN origin <> 'COORDINATOR' THEN NULL WHEN state",
    "CASE WHEN origin <> 'COORDINATOR' THEN 0 WHEN state");
  if(adversary==='wrong-fk-timing')rewrite('DEFERRABLE INITIALLY DEFERRED','NOT DEFERRABLE INITIALLY IMMEDIATE');
  if(adversary==='wrong-index-order'||adversary==='wrong-index-predicate'){
    const n=V2_INDEXES.findIndex(i=>adversary==='wrong-index-order'?i.columns.length>1:i.where!==null);
    insist(n>=0,'A30_ADVERSARY_INDEX_REQUIRED');const index=V2_INDEXES[n],original=V2_INDEX_SQL[n];
    const changed=adversary==='wrong-index-order'
      ?original.replace(`(${index.columns.join(', ')})`,`(${[...index.columns].reverse().join(', ')})`)
      :original.replace(/WHERE\s+[\s\S]+/,'WHERE 0;');
    insist(changed!==original,'A30_ADVERSARY_INDEX_UNCHANGED');db.exec(`DROP INDEX ${index.name};${changed}`);
  }
  db.setAuthorizer(()=>sql.SQLITE_DENY);
  return ()=>{db.close();lease.release();};
}

/** New root and one stable lock inode, provisioned once by trusted test
 * bootstrap. Child workers only receive this binding over inherited IPC. */
export async function withV2OwnershipFixture<T>(helper: string, use: (binding: FixtureBinding) => Promise<T>) {
  const state = { workers: 0, inspecting: false };
  // Source-fixture provisioning is not inspection Scratch. It precedes lease
  // acquisition and never supplies registration to the Scratch controller.
  const root=mkdtempSync(join(realpathSync(tmpdir()),'rahal-v2-source-'));
  const original=lstatSync(root,{bigint:true});
  let failed=false,originalFailure:unknown;
  try {
    const lock = join(root, lockName);
    closeSync(openSync(lock, 'wx', 0o600));
    const dir = lstatSync(root, { bigint: true });
    const file = lstatSync(lock, { bigint: true });
    const binding = Object.freeze({ root, rootDev: dir.dev, rootIno: dir.ino, lockDev: file.dev, lockIno: file.ino,
      helper: realpathSync(helper) });
    fixtures.set(binding, state);
    try { return await use(binding); }
    finally { fixtures.delete(binding); }
  } catch(error) {
    failed=true;originalFailure=error;throw error;
  } finally {
    try {
    insist(state.workers===0&&!state.inspecting,'V2_FIXTURE_CLOSE_UNCERTAIN');
    const current=lstatSync(root,{bigint:true});
    insist(current.dev===original.dev&&current.ino===original.ino&&current.isDirectory(),'V2_FIXTURE_ROOT_CHANGED');
    const entries=readdirSync(root);
    const allowed=[storeName,storeName+'-wal',storeName+'-shm',lockName];
    insist(entries.length<=allowed.length&&entries.every(name=>allowed.includes(name)),'V2_FIXTURE_UNKNOWN_ENTRY');
    // Flat disposable source-fixture teardown only, after all native release
    // proof. Unknown entries, including quarantine/registry, are preserved.
    for(const name of entries){
      const path=join(root,name),fd=openSync(path,fs.O_RDONLY|fs.O_NOFOLLOW|fs.O_NONBLOCK);
      try {
        const pinned=fstatSync(fd,{bigint:true}),named=lstatSync(path,{bigint:true});
        insist(pinned.isFile()&&pinned.nlink===1n&&pinned.ino===named.ino&&pinned.dev===named.dev,'V2_FIXTURE_FILE_CHANGED');
        unlinkSync(path);
      } finally {closeSync(fd);}
    }
    rmdirSync(root);
    } catch(cleanupError) {
      if(failed)throw new AggregateError([originalFailure,cleanupError],'V2_FIXTURE_CLEANUP_FAILED');
      throw cleanupError;
    }
  }
}

function readSourceIdentity(path: string) {
  const files = readV2InspectionFileIdentities(path);
  for (const [suffix, present] of [['', files.main], ['-wal', files.wal], ['-shm', files.shm]] as const) {
    if (!present) continue;
    const s = lstatSync(path + suffix, { bigint: true });
    insist(s.uid === BigInt(process.geteuid!()) && (s.mode & 0o777n) === 0o600n, 'V2_SOURCE_NOT_PRIVATE');
  }
  return files;
}
function captureBytes(source: string, identity: V2InspectionFileIdentities['main'],
  bytes: Buffer, verify: () => void, destination?: string, pinned?:{input?:number;output?:number}) {
  insist(identity.bytes>=0n&&identity.bytes<=BigInt(Number.MAX_SAFE_INTEGER)&&bytes.length>0,
    'V2_SOURCE_COPY_NUMERIC_BOUND');
  const input = pinned?.input ?? openSync(source, fs.O_RDONLY | fs.O_NOFOLLOW | fs.O_NONBLOCK);
  return withInspectionCleanup(() => {
    const s = fstatSync(input, { bigint: true });
    insist(s.isFile() && s.nlink === 1n && s.dev === identity.dev && s.ino === identity.ino &&
      s.size === identity.bytes && s.mtimeNs === identity.mtime && s.ctimeNs === identity.ctime, 'V2_SOURCE_IDENTITY');
    const output = pinned?.output ?? (destination === undefined ? undefined : openSync(destination, 'wx', 0o600));
    return withInspectionCleanup(() => {
      const hash = createHash('sha256');
      let remaining = Number(identity.bytes);
      let position=0;
      while (remaining > 0) {
        verify();
        const count = readSync(input, bytes, 0, Math.min(remaining, bytes.length), position);
        insist(count > 0, 'V2_SOURCE_TRUNCATED');
        hash.update(bytes.subarray(0, count));
        if (output !== undefined) {
          let offset = 0;
          while (offset < count) {
            const wrote = writeSync(output, bytes, offset, count - offset,position+offset);
            insist(wrote > 0, 'V2_SCRATCH_WRITE_FAILED');
            offset += wrote;
          }
        }
        remaining -= count;
        position+=count;
      }
      insist(readSync(input, bytes, 0, 1,position) === 0, 'V2_SOURCE_GREW');
      return hash.digest('hex');
    }, () => { if (output !== undefined&&pinned?.output===undefined) closeSync(output); });
  }, () => { if(pinned?.input===undefined)closeSync(input); });
}

type Request = { mode: 'shared' | 'exclusive' | 'seed'; binding: FixtureBinding; timeout: number } |
  {mode:'mutate-catalog';binding:FixtureBinding;timeout:number;adversary:CatalogAdversary30} |
  { mode: 'catalog'; path: string; policy: Policy; limits: V2SqliteLimits };
export function startV2OwnershipFixtureWorker(request: Exclude<Request, { mode: 'catalog' }>) {
  const state = fixtureState(request.binding);
  const child = startWorker(request);
  state.workers++;
  child.once('close', () => state.workers--);
  return child;
}
function startWorker(request: Request) {
  const child = fork(fileURLToPath(import.meta.url), ['--v2-fixture-child'], {
    // /proc/self/exe preserves the verified current inode even for sealed memfd
    // Node. process.execPath may name an unopenable "(deleted)" memfd pathname.
    execPath:'/proc/self/exe',
    serialization: 'advanced', stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
    execArgv: ['--experimental-strip-types'], env: childEnvironment({ LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH }),
  });
  child.send(request);
  return child;
}
function catalogChild(path: string, policy: Policy, limits: V2SqliteLimits) {
  readSourceIdentity(path);
  const db = new Database(path, v2ScratchConnectionOptions(policy));
  return withInspectionCleanup(() => {
    verifyRuntime(db);
    configureV2ScratchPragmas(db, policy);
    for (const [key, limit] of Object.entries(limits)) {
      insist(Number.isSafeInteger(limit) && limit >= 0 && db.limits[key] >= limit, 'V2_INSPECTOR_LIMIT_RAISE');
    }
    const readbacks = applyV2ScratchLimits(db, limits);
    db.exec('BEGIN');
    return withInspectionCleanup(() => {
      const measured = measureV2ScratchCatalogLogical(db, readbacks);
      const logical = checkV2U2CatalogLogicalPreflight(policy, measured, readbacks);
      // Exercise only a constant scalar, not a catalog-cell iterator. The
      // catalog remains refused until both native and JS peak bounds exist.
      const statement = db.prepare('SELECT 1') as ReturnType<Db['prepare']> & {
        setReturnArrays(enabled: boolean): void;
        iterate(): Iterator<unknown>;
      };
      withInspectionCleanup(() => {
        statement.setReturnArrays(true);
        const rows = statement.iterate();
        const first = rows.next();
        insist(!first.done && Array.isArray(first.value) && first.value.length === 1 && first.value[0] === 1n
          && rows.next().done, 'V2_INSPECTOR_ARRAY_SMOKE');
      }, () => statement.close());
      return { ...logical, limitReadbacks: readbacks, arrayScalarSmoke: true,
        schemaLimitExposed: Object.hasOwn(db.limits, 'schema'), v8: process.versions.v8 };
    }, () => db.exec('ROLLBACK'));
  }, () => db.close());
}
function supervisedCatalog(path: string, policy: Policy, limits: V2SqliteLimits, timeout: number) {
  insist(timeout > 0, 'V2_INSPECTION_LEASE_DEADLINE');
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    const child = startWorker({ mode: 'catalog', path, policy, limits });
    let receipt: Record<string, unknown> | undefined;
    let failure: Error | undefined;
    const fail=(error:Error)=>{
      failure=failure===undefined?error:new AggregateError([failure,error],'V2_INSPECTOR_SUPERVISION_FAILED');
      try{child.kill('SIGKILL');}
      catch(killError){failure=new AggregateError([failure,killError],'V2_INSPECTOR_TERMINATION_UNPROVEN');}
    };
    const timer = setTimeout(() => fail(new Error('V2_INSPECTOR_TIMEOUT')), timeout);
    child.on('error', fail);
    child.on('message', (data: unknown) => {
      if (receipt || !data || typeof data !== 'object') {
        fail(new Error('V2_INSPECTOR_RECEIPT'));
      } else receipt = data as Record<string, unknown>;
    });
    child.on('close', code => {
      clearTimeout(timer);
      if (!failure && code === 0 && receipt?.nativeMaterialization === 'REFUSED') resolve(receipt);
      else {
        const remote=inspectionWorkerFailure(receipt?.errorEvidence);
        reject(failure===undefined?remote:receipt?.errorEvidence===undefined?failure:
          new AggregateError([failure,remote],'V2_INSPECTOR_SUPERVISION_FAILED'));
      }
    });
  });
}

async function withOwnedStaging<T>(closed: () => boolean, use: (path: string) => Promise<T>, onCleaned?: () => void,
  nativeCleanup?:{create():string;clean():void}) {
  // Historical helpers without an exact creation registry cannot enter the
  // supported Scratch lifecycle. There is deliberately no recursive fallback.
  insist(nativeCleanup,'A30_NATIVE_SCRATCH_CLEANUP_REQUIRED');
  const dir = nativeCleanup.create();
  let before: { mode: bigint; dev: bigint; ino: bigint } | undefined;
  let result: T;
  try {
    const created = lstatSync(dir, { bigint: true });
    before = created;
    insist(created.isDirectory(), 'V2_STAGING_NOT_DIRECTORY');
    insist((before.mode & 0o777n) === 0o700n, 'V2_STAGING_PERMISSIONS');
    result = await use(join(dir, storeName));
  } catch (error) {
    try { cleanup(); }
    catch (cleanupError) { throw new AggregateError([error, cleanupError], 'V2_STAGING_CLEANUP_FAILED'); }
    throw error;
  }
  cleanup();
  return result;

  function cleanup() {
    insist(closed(), 'V2_STAGING_CLOSE_UNCERTAIN');
    if (before !== undefined) {
      const after=lstatSync(dir,{bigint:true});
      insist(after.isDirectory() && after.dev === before.dev && after.ino === before.ino, 'V2_STAGING_DIRECTORY_CHANGED');
    }
    // A failed initial stat never entered use(). Creation has already
    // registered the namespace with Guardian; only its no-argument cleanup
    // capability may resolve that case. Its independent registry/source/
    // descriptor/resource checks still apply; there is no pathname fallback.
    nativeCleanup!.clean();
    try {
      lstatSync(dir);
      throw new Error('V2_STAGING_CLEANUP_INCOMPLETE');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    onCleaned?.();
  }
}

/** Capture end-to-end under one exclusive lease. This is fixture-only
 * preflight, not source admission or a complete physical observation. */
export async function inspectV2OwnershipFixture(binding: FixtureBinding, policy: Policy, limits: V2SqliteLimits) {
  const state = fixtureState(binding);
  insist(!state.inspecting, 'V2_INSPECTION_ALREADY_ACTIVE');
  validatePolicy(policy);
  insist(policy.inspectionLeaseBudgetMs <= 0x7fffffff, 'V2_INSPECTION_DEADLINE_CONFIGURATION');
  const deadline = performance.now() + policy.inspectionLeaseBudgetMs;
  const lease = acquire(binding, true, policy.inspectionLockWaitMs);
  state.inspecting = true;
  const verify = () => {
    lease.verify();
    insist(performance.now() < deadline, 'V2_INSPECTION_LEASE_DEADLINE');
  };
  let uncertain = false;
  let checkOriginal: (() => void) | undefined;
  let releaseStarted = false;
  try {
    verify();
    const original = join(binding.root, storeName);
    const baseline = readSourceIdentity(original);
    const captured = (file: typeof baseline.wal) => file === null ? { presence: 'absent' as const }
      : { presence: 'present' as const, logicalBytes: Number(file.bytes) };
    inspectionResourceRequirements(policy, {
      main: captured(baseline.main), wal: captured(baseline.wal), shm: captured(baseline.shm),
    });
    insist(!baseline.shm || baseline.wal, 'V2_SOURCE_ORPHAN_SHM');
    const buffer = Buffer.alloc(policy.inspectionCopyChunkBytes);
    const hashes = (files: typeof baseline, base: string, stage?: string) => ({
      main: captureBytes(base, files.main, buffer, verify, stage),
      wal: files.wal && captureBytes(base + '-wal', files.wal, buffer, verify, stage && stage + '-wal'),
      // The volatile lock/index file is observed, not copied as operational
      // state. SQLite reconstructs it only in private staging.
      shm: files.shm && captureBytes(base + '-shm', files.shm, buffer, verify),
    });
    const before = hashes(baseline, original);
    checkOriginal = () => {
      const afterIdentity = readSourceIdentity(original);
      verifyV2InspectionFileContinuity(baseline, afterIdentity);
      const after = hashes(afterIdentity, original);
      insist(after.main === before.main && after.wal === before.wal && after.shm === before.shm, 'V2_SOURCE_CONTENT_CHANGED');
      verifyV2InspectionFileContinuity(baseline, readSourceIdentity(original));
      verify();
    };
    const result = await withOwnedStaging(() => !uncertain, async staging => {
      const copied = hashes(baseline, original, staging);
      insist(before.main === copied.main && before.wal === copied.wal && before.shm === copied.shm, 'V2_SOURCE_CONTENT_CHANGED');
      const staged = readSourceIdentity(staging);
      const stageHashes = hashes(staged, staging);
      insist(stageHashes.main === before.main && stageHashes.wal === before.wal && staged.shm === null,
        'V2_SCRATCH_STAGING_MISMATCH');
      verifyV2InspectionFileContinuity(baseline, readSourceIdentity(original));
      const inspected = join(dirname(staging), 'inspection.sqlite');
      uncertain = true;
      // Both SQLite opens select Guardian independently. No raw wx creation
      // can precede native reservation/namespace authorization of destination.
      // This retained ownership path is still a qualification caller, not
      // proof that the application's trusted Inspector has been integrated.
      const stageDb = new Database(guardianSqliteUri413(staging,'rw'), noExtensions);
      const {pages,pageSize} = await withInspectionAsyncCleanup(async () => {
        stageDb.exec('PRAGMA trusted_schema=OFF');
        stageDb.exec('PRAGMA mmap_size=0');
        insist(Number(scalar(stageDb,'PRAGMA mmap_size')?.mmap_size)===0,'A413_BACKUP_SOURCE_MMAP');
        verifyRuntime(stageDb);
        const pageSize = Number(scalar(stageDb, 'PRAGMA page_size')?.page_size);
        const pageCount = Number(scalar(stageDb, 'PRAGMA page_count')?.page_count);
        // Budget the simultaneous staging and backup copies BEFORE backup.
        const predicted = BigInt(pageCount) * BigInt(pageSize);
        const stagingBytes = staged.main.bytes + (staged.wal?.bytes ?? 0n);
        // Bound staging SHM creation conservatively by the explicit scratch
        // allowance; confirm actual footprint again before inspector launch.
        insist(predicted > 0n && predicted + stagingBytes + BigInt(policy.inspectionScratchAllowanceBytes)
          <= BigInt(policy.maxInspectionScratchBytes), 'INSPECTION_SCRATCH_LIMIT');
        verify();
        const pages = await backup(stageDb, guardianSqliteUri413(inspected,'rwc'), { rate: 1, progress() { verify(); } });
        insist(pages === pageCount, 'V2_SCRATCH_BACKUP_PAGE_COUNT');
        return {pages,pageSize};
      }, () => { stageDb.close(); uncertain = false; });
      const image = readSourceIdentity(inspected);
      const envelope = verifyV2ScratchPageEnvelope(policy, image, pages, pageSize);
      const stagedAfter = readSourceIdentity(staging);
      insist(stagedAfter.main.bytes + (stagedAfter.wal?.bytes ?? 0n) + (stagedAfter.shm?.bytes ?? 0n)
        + image.main.bytes <= BigInt(policy.maxInspectionScratchBytes), 'INSPECTION_SCRATCH_LIMIT');
      verify();
      const preflight = await supervisedCatalog(inspected, policy, limits,
        Math.floor(Math.min(policy.inspectionBudgetMs, deadline - performance.now())));
      checkOriginal!();
      return { envelope, preflight };
    }, undefined, lease.scratch);
    checkOriginal();
    const receipt = { ...result, original: before, preserved: true, scratchCleaned: true } as const;
    releaseStarted = true;
    lease.release();
    state.inspecting = false;
    return receipt;
  } catch (error) {
    // Failure never reports a completed inspection. Release on refusal only
    // when the local handle is proven closed and Scratch cleanup did not fail.
    if (!releaseStarted && !uncertain && !(error instanceof AggregateError) &&
      !(error instanceof Error && /CLEANUP|DIRECTORY_CHANGED|LEASE_IDENTITY|LEASE_DEADLINE/.test(error.message))) {
      try { checkOriginal?.(); lease.release(); state.inspecting = false; }
      catch (proofError) { throw new AggregateError([error, proofError], 'V2_INSPECTION_RELEASE_UNPROVEN'); }
    }
    throw error;
  }
}

/** A22 source route: same A16 fixture-issued binding and native exclusive
 * lease, direct MAIN/WAL capture, no pre-schema-limit Backup/SQLite open.
 * The original A16 qualification path above remains unchanged.
 * Current admission refuses before worker spawn; no application path is added. */
export async function inspectV2BoundedOwnershipFixture(binding:FixtureBinding,policy:Policy,config:A22LaunchConfig) {
  const result=await inspectBoundedCore(binding,policy,config);
  insist('observation'in result,'A22_FIXTURE_RESULT');return result;
}

/** A23 disposable path. Factory-issued binding only; no application opener. */
export async function inspectV2ReservedOwnershipFixture(binding:FixtureBinding,policy:Policy,config:A22LaunchConfig) {
  fixtureState(binding);
  const native=loadPrivateA23Support(join(dirname(fileURLToPath(import.meta.url)),
    'native-artifacts/a23/inspectionAddressSpace.node'),A23_NATIVE_PINS.support);
  const result=await inspectBoundedCore(binding,policy,config,native);
  insist('observation'in result,'A23_FIXTURE_RESULT');return result;
}
/** Separate synthetic qualification only. Never called by application/A22 admission. */
export async function inspectV2A24OwnershipFixture(binding:FixtureBinding,policy:Policy,config:A24RunConfig){
  fixtureState(binding);
  const native=loadPrivateA23Support(join(dirname(fileURLToPath(import.meta.url)),
    'native-artifacts/a23/inspectionAddressSpace.node'),A23_NATIVE_PINS.support);
  const result=await inspectBoundedCore(binding,policy,undefined,native,config);
  insist('report'in result,'A24_FIXTURE_RESULT');return result;
}
async function inspectBoundedCore(binding:FixtureBinding,policy:Policy,config:A22LaunchConfig|undefined,native?:A23NativeSupport,qualified?:A24RunConfig) {
  insist(qualified?.manifest.scratchCleanup==='A30_EARLY_GUARDIAN_REGISTRY','A30_REGISTERED_CLEANUP_MANIFEST_REQUIRED');
  validatePolicy(policy);
  insist(policy.inspectionLeaseBudgetMs <= 0x7fffffff,'V2_INSPECTION_DEADLINE_CONFIGURATION');
  const state=fixtureState(binding);
  insist(!state.inspecting,'V2_INSPECTION_ALREADY_ACTIVE');
  const deadline=performance.now()+policy.inspectionLeaseBudgetMs;
  const lease=acquire(binding,true,policy.inspectionLockWaitMs);
  state.inspecting=true;
  let workerClosed=true,cleanupConfirmed=false,releaseStarted=false,stagingStarted=false,closeUncertain=false;
  let guardianProof:unknown;
  const sources:(number|undefined)[]=[],outputs:(number|undefined)[]=[];
  let reservation:Readonly<Record<string,bigint>>|undefined;
  const closeFiles=(fds:(number|undefined)[])=>{
    const failures:unknown[]=[];
    for(let n=0;n<fds.length;n++)if(fds[n]!==undefined){
      // close(2) errors do not establish whether the numeric slot was consumed.
      // Remove it before the syscall; never retry a potentially reused number.
      // The invocation-local uncertainty also forbids staging/lease release.
      const fd=fds[n]!;fds[n]=undefined;
      try{closeSync(fd);}catch(error){closeUncertain=true;failures.push(error);}
    }
    if(failures.length)throw new AggregateError(failures,'V2_INSPECTION_CLOSE_UNCERTAIN');
  };
  const verify=()=>{lease.verify();insist(performance.now()<deadline,'V2_INSPECTION_LEASE_DEADLINE');};
  let checkOriginal:(()=>void)|undefined;
  return withInspectionAsyncCleanup(async()=>{
  try {
    verify();
    const original=join(binding.root,storeName),baseline=readSourceIdentity(original);
    const present=(v:typeof baseline.wal)=>v===null?{presence:'absent' as const}:
      {presence:'present' as const,logicalBytes:Number(v.bytes)};
    inspectionResourceRequirements(policy,{main:present(baseline.main),wal:present(baseline.wal),shm:present(baseline.shm)});
    insist(!baseline.shm||baseline.wal,'V2_SOURCE_ORPHAN_SHM');
    if(native){
      // Pin every present source before reserving/copying even the first byte.
      for(const [n,id]of [baseline.main,baseline.wal,baseline.shm].entries()){
        if(!id)continue;
        const fd=openSync(original+['','-wal','-shm'][n],fs.O_RDONLY|fs.O_NOFOLLOW|fs.O_NONBLOCK);
        sources[n]=fd;const s=fstatSync(fd,{bigint:true});
        insist(s.isFile()&&s.nlink===1n&&s.dev===id.dev&&s.ino===id.ino&&s.size===id.bytes
          &&s.mtimeNs===id.mtime&&s.ctimeNs===id.ctime,'V2_SOURCE_IDENTITY');
      }
    }
    const buffer=Buffer.alloc(policy.inspectionCopyChunkBytes);
    const hashes=(files:typeof baseline,base:string,stage?:string)=>({
      main:captureBytes(base,files.main,buffer,verify,stage,{input:base===original?sources[0]:undefined,output:stage?outputs[0]:undefined}),
      wal:files.wal&&captureBytes(base+'-wal',files.wal,buffer,verify,stage&&stage+'-wal',
        {input:base===original?sources[1]:undefined,output:stage?outputs[1]:undefined}),
      shm:files.shm&&captureBytes(base+'-shm',files.shm,buffer,verify,undefined,{input:base===original?sources[2]:undefined}),
    });
    const before=hashes(baseline,original);
    checkOriginal=()=>{
      const after=readSourceIdentity(original);
      verifyV2InspectionFileContinuity(baseline,after);
      const bytes=hashes(after,original);
      insist(bytes.main===before.main&&bytes.wal===before.wal&&bytes.shm===before.shm,'V2_SOURCE_CONTENT_CHANGED');
      verifyV2InspectionFileContinuity(baseline,readSourceIdentity(original));verify();
    };
    stagingStarted=true;
    const result=await withOwnedStaging(()=>workerClosed&&!closeUncertain,async scratch=>{
      if(native){
        // Conservative SHM extent: SQLite's minimum 512-byte database page +
        // 24-byte WAL frame header, 4062 frames per 32-KiB index region.
        const walBytes=baseline.wal?.bytes??0n,frames=walBytes>32n?(walBytes-32n)/536n:0n;
        const shmBytes=((frames+4061n)/4062n||1n)*32768n;
        const sourceTotal=baseline.main.bytes+walBytes+(baseline.shm?.bytes??0n);
        const scratchTotal=baseline.main.bytes+walBytes+shmBytes;
        insist(sourceTotal<=BigInt(Number.MAX_SAFE_INTEGER)&&scratchTotal<=BigInt(policy.maxInspectionScratchBytes),'INSPECTION_SCRATCH_LIMIT');
        reservation=Object.freeze({sourceTotal,scratchTotal,main:baseline.main.bytes,wal:walBytes,shm:shmBytes});
        try{
          // All extents allocated before hashes(...,stage) starts any copying.
          for(const [n,length]of [baseline.main.bytes,baseline.wal?.bytes,shmBytes].entries()){
            if(length===undefined)continue;
            const fd=openSync(scratch+['','-wal','-shm'][n],'wx+',0o600);outputs[n]=fd;
            native.reserve(fd,length);
          }
        }catch(error){
          // A partially reserved output remains charged. Preserve the original
          // reservation error even if consuming one of its FDs also fails.
          withInspectionCleanup(()=>{throw error;},()=>closeFiles(outputs));
        }
      }
      const copy=withInspectionCleanup(()=>hashes(baseline,original,scratch),()=>closeFiles(outputs));
      insist(copy.main===before.main&&copy.wal===before.wal&&copy.shm===before.shm,'V2_SOURCE_CONTENT_CHANGED');
      const image=readSourceIdentity(scratch);
      insist(native?image.shm?.bytes===reservation?.shm:image.shm===null,'V2_SCRATCH_STAGING_MISMATCH');
      const imageHashes=hashes(image,scratch);
      insist(imageHashes.main===before.main&&imageHashes.wal===before.wal,'V2_SCRATCH_STAGING_MISMATCH');
      verify();
      workerClosed=false;
      try {
        const captured=qualified?
          await runA24SupervisedFixture(scratch,qualified,lease.retainGuardian(),verify,checkOriginal!):
          await runA22SupervisedScratch(scratch,{
            ...config!,timeoutMs:Math.floor(Math.min(config!.timeoutMs,deadline-performance.now())),
          },verify);
        if(qualified){insist(a24CleanupProved(captured),'A24_OWNER_GUARDIAN_PROOF');guardianProof=captured;}
        workerClosed=captured.connectionClosed&&captured.workerReaped;
        checkOriginal!();
        return captured;
      } catch(error) {
        // Only a typed local proof of no child/native operation may permit
        // cleanup. Missing/abnormal child receipts leave the lease quarantined.
        if(error instanceof A22Refusal&&error.safeToCleanup)workerClosed=true;
        if(qualified&&a24CleanupProved(error)){workerClosed=true;guardianProof=error;}
        throw error;
      }
    },()=>{cleanupConfirmed=true;},lease.scratch);
    checkOriginal();
    closeFiles(sources);releaseStarted=true;lease.release();state.inspecting=false;
    return {...result,original:before,preserved:true as const,scratchCleaned:true as const};
  } catch(error) {
    // Cleanup is an explicit success signal, never inferred from an exception
    // class or diagnostic text. Failed post-success cleanup also retains lease.
    if(!releaseStarted&&!closeUncertain&&workerClosed&&(cleanupConfirmed||!stagingStarted)&&checkOriginal) {
      try {
        checkOriginal();closeFiles(sources);lease.release();state.inspecting=false;
        if(native&&reservation&&error instanceof A22Refusal)Object.assign(error,{audit:Object.freeze({
          reservation,sourceVerified:true,scratchDeleted:cleanupConfirmed,descriptorsClosed:true,leaseReleased:true,
        })});
        if(qualified&&a24CleanupProved(error)&&error instanceof Error)Object.assign(error,{ownerCleanup:Object.freeze({
          sourceVerified:true,scratchDeleted:cleanupConfirmed,descriptorsClosed:true,leaseReleased:true,
        })});
      }
      catch(proofError) {throw new AggregateError([error,proofError],'V2_INSPECTION_RELEASE_UNPROVEN');}
    }
    throw error;
  }
  },()=>withInspectionCleanup(()=>closeFiles(outputs),()=>closeFiles(sources)));
}

function runWorker() {
  process.once('message', (request: Request) => {
    const sendError = (error: unknown) => {
      const errorEvidence=inspectionFailureEnvelope(error);
      process.send?.({
      // Legacy text is retained for maintained fixture consumers. It is not
      // sufficient to classify a denial or grant cleanup/release authority.
        error: inspectionFailureSummary(errorEvidence),errorEvidence,
      });
    };
    try {
      if (request.mode === 'catalog') {
        process.send?.(catalogChild(request.path, request.policy, request.limits));
        process.disconnect?.();
        return;
      }
      let close: () => void;
      let refusal: (() => never) | undefined;
      let checkpoint: (() => unknown) | undefined;
      let version: unknown;
      if (request.mode === 'shared') {
        const reader = openSharedReader(request.binding, request.timeout);
        close = reader.close;
        refusal = reader.refuseUncertainClose;
        checkpoint = reader.checkpoint;
        version = reader.readVersion();
        try { reader.proveWriteDenied(); throw new Error('V2_OWNER_WRITE_ALLOWED'); }
        catch (error) {
          insist(error instanceof Error&&!(error instanceof AggregateError)&&
            /not authorized/i.test(error.message), 'V2_OWNER_WRITE_DENIAL_MISMATCH');
        }
      } else if (request.mode === 'seed') {
        close = prepareFixture(request.binding);
      } else if(request.mode==='mutate-catalog'){
        close=mutateCatalogFixture30(request.binding,request.adversary);
      } else {
        close = acquire(request.binding, true, request.timeout).release;
      }
      process.on('message', (command: unknown) => {
        try {
          if (command === 'uncertain' && refusal) refusal();
          if (command === 'checkpoint' && checkpoint) process.send?.({ checkpoint: checkpoint() });
          if (command === 'close') {
            close();
            process.send?.({ closed: true });
            process.disconnect?.();
          }
        } catch (error) { sendError(error); }
      });
      process.send?.({ held: request.mode, version });
    } catch (error) {
      sendError(error);
      process.exitCode = 1;
      process.disconnect?.();
    }
  });
}
if (process.send && process.argv[2] === '--v2-fixture-child') runWorker();

export type V2FixtureWorker = ChildProcess;
