/* Executes only changed native arena/lifetime paths. No Store opening, host
 * authentication, Guardian grant, provider receipt or application admission. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
import {Worker} from 'node:worker_threads';
import {once} from 'node:events';
import {readFileSync} from 'node:fs';
import path from 'node:path';
assert.equal(process.version,'v26.13.0');
assert.equal(process.env.DATABASE_URL,undefined);
assert.equal(process.env.MIGRATION_DATABASE_URL,undefined);
const file=path.resolve(process.argv[2]);
assert.match(file,/\/generated-artifacts\/p212-a411\/delivery-\d+\/build\/connection-host\.node$/);
const native=createRequire(import.meta.url)(file),db=new DatabaseSync(':memory:');
assert.deepEqual(db.prepare('SELECT sqlite_version() AS v,sqlite_source_id() AS s').get(),
  Object.assign(Object.create(null),{v:'3.54.0',s:'2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3'}));
let handles=Array.from({length:16},()=>native.create(db));
assert.throws(()=>native.create(db),/PRIVATE_CONTEXT_COUNT_BOUND/);
for(const h of handles)assert.equal(native.invalidate(h),true);
// Invalidation does not free a live External or make its arena slot reusable.
assert.throws(()=>native.create(db),/PRIVATE_CONTEXT_COUNT_BOUND/);
const worker=new Worker(`
  const {parentPort,workerData}=require('node:worker_threads');
  try { require(workerData); parentPort.postMessage('UNEXPECTED_SECOND_ENVIRONMENT'); }
  catch(e) { parentPort.postMessage(e.message); }
`,{eval:true,workerData:file});
const message=once(worker,'message'),exit=once(worker,'exit');
assert.match((await message)[0],/PRIVATE_OWNER_ENVIRONMENT_ALREADY_BOUND/);
assert.equal((await exit)[0],0);
assert.throws(()=>native.create(db),/PRIVATE_CONTEXT_COUNT_BOUND/);
handles=null;
assert.equal(typeof global.gc,'function');
let replacement;
for(let cycle=0;cycle<8&&!replacement;cycle++){
  global.gc();await new Promise(resolve=>setImmediate(resolve));
  try {replacement=native.create(db);}
  catch(e){assert.match(e.message,/PRIVATE_CONTEXT_COUNT_BOUND/);}
}
assert.ok(replacement,'No finalized slot reclaimed within bounded test window');
assert.equal(native.invalidate(replacement),true);
const compileOptions=db.prepare('PRAGMA compile_options').all();
db.close();
console.log(JSON.stringify({event:'a411-native-host-arena',cases:6,
  slotsPerLoadedImage:16,ownerEnvironmentsPerLoadedImage:1,
  actualGuardianHostAuthenticated:false,actualOwnerConnectionOpened:false,
  wholeEngineR3:'UNKNOWN',integratedAcceptance:false,
  sqliteCompileOptions:compileOptions,
  atomicMappings:readFileSync('/proc/self/maps','utf8').split('\n').filter(s=>s.includes('libatomic.so')),
  backingIdentity:'UNKNOWN'}));
