/* Changed N-API lifecycle only. No database, Guardian authority, provider
 * receipt, mocks, injected N-API functions or synthetic host is created. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import path from 'node:path';

assert.equal(process.version,'v26.13.0');
assert.equal(process.env.DATABASE_URL,undefined);
assert.equal(process.env.MIGRATION_DATABASE_URL,undefined);
const file=path.resolve(process.argv[2]);
assert.match(file,/\/generated-artifacts\/p212-a412\/delivery-\d+\/build\/connection-host\.node$/);
const host=createRequire(import.meta.url)(file);
const object={}; // Object-identity host input, explicitly NOT database authority.
assert.throws(()=>host.create(null),/DATABASE_OBJECT_REQUIRED/);
let handles=Array.from({length:16},()=>host.create(object));
const first=handles[0],tx=host.begin(first,object);
assert.equal(tx,1);
assert.throws(()=>host.begin(first,object),/EXACT_CONNECTION_OR_TRANSACTION_STATE/);
assert.throws(()=>host.consume(first,object),/STATEMENT_REUSE_OR_SUBSTITUTION/);
// The absent Core issuer remains absent: no test export arms BOUND29.
assert.throws(()=>host.prepare(first,tx,{},'', '', '', '', []),
  /TRUSTED_CORE_CAPABILITY_ISSUER_DISABLED/);
assert.equal(host.invalidate(first),true);
assert.equal(host.invalidate(first),true);
assert.throws(()=>host.begin(first,object),/EXACT_CONNECTION_OR_TRANSACTION_STATE/);
for(let n=1;n<handles.length;n++)assert.equal(host.invalidate(handles[n]),true);
assert.throws(()=>host.create(object),/PRIVATE_CONTEXT_COUNT_BOUND/);
// Keep one exact External alive; collect only the others.
handles=null;
let replacement;
assert.equal(typeof global.gc,'function');
for(let cycle=0;cycle<12&&!replacement;cycle++){
  global.gc();await new Promise(resolve=>setImmediate(resolve));
  try{replacement=host.create(object);}
  catch(e){assert.match(e.message,/PRIVATE_CONTEXT_COUNT_BOUND/);}
}
assert.ok(replacement,'Expected finalized native slot within bounded GC window');
assert.equal(host.invalidate(replacement),true);
assert.equal(host.invalidate(first),true);
// Exercise real environment teardown with live references. No database opens.
const child=spawnSync(process.execPath,['-e',`
  const h=require(process.argv[1]);
  const a={};global.handles=Array.from({length:16},()=>h.create(a));
  const tx=h.begin(global.handles[0],a);
  if(tx!==1)process.exitCode=2;
`,file],{env:process.env,encoding:'utf8',timeout:15000});
assert.equal(child.error,undefined);
assert.equal(child.signal,null);
assert.equal(child.status,0,child.stderr);
// New revocation-only production entry: GC and repeated invalidation cannot
// recycle a slot associated with an uncertain database close.
const retained=spawnSync(process.execPath,['--expose-gc','-e',`
  const assert=require('node:assert/strict'),h=require(process.argv[1]);
  (async()=>{
    let handles=Array.from({length:16},()=>h.create({}));
    for(const x of handles){
      h.quarantine(x);
      assert.equal(h.invalidate(x),false);
      assert.throws(()=>h.begin(x,{}),/EXACT_CONNECTION_OR_TRANSACTION_STATE/);
    }
    handles=null;
    for(let n=0;n<8;n++){
      global.gc();await new Promise(r=>setImmediate(r));
      assert.throws(()=>h.create({}),/PRIVATE_CONTEXT_COUNT_BOUND/);
    }
    console.log('all-sixteen-uncertain-slots-retained-after-finalization');
  })().catch(e=>{console.error(e);process.exitCode=1;});
`,file],{env:process.env,encoding:'utf8',timeout:15000});
assert.equal(retained.error,undefined);
assert.equal(retained.signal,null);
assert.equal(retained.status,0,retained.stderr);
assert.match(retained.stdout,/all-sixteen-uncertain-slots-retained-after-finalization/);
process.stdout.write(JSON.stringify({
  event:'a412-actual-napi-reference-lifecycle',
  checks:['invalid-input','real-reference-invalidation','idempotent-invalidation',
    'expired-context-refused','missing-core-issuer-retained','live-external-charged',
    'finalized-slot-reused','real-environment-teardown',
    'uncertain-close-native-quarantine','quarantine-survives-gc-and-invalidation'],
  deletionFailureInjected:false,
  consumeFailedDeletionRuntimeCoverage:false,
  reason:'BOUND29 requires the absent real Core issuer; no synthetic authority added',
  actualOwnerOpened:false,actualGuardianAuthenticated:false,
  integratedAcceptance:false,
  supportMappings:readFileSync('/proc/self/maps','utf8').split('\n').filter(x=>x.includes('libatomic.so')),
  mappingBackingIdentity:'UNKNOWN',
  child:{status:child.status,stdout:child.stdout,stderr:child.stderr},
  quarantinedChild:{status:retained.status,stdout:retained.stdout,stderr:retained.stderr}
})+'\n');
