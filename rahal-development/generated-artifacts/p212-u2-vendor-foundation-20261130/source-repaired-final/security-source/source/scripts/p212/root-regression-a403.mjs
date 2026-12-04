/* New native build-catalog tests, not the unchanged A402 root/FD-reuse batch.
 * No COW/UFFD call, SQLite open, API request, or application startup. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const [mode,addon,fixture]=process.argv.slice(2);
assert.equal(process.version,'v26.13.0');
const native=createRequire(import.meta.url)(path.resolve(addon));
if(mode==='lease'){
  assert.throws(()=>native.acquire(fixture,null,null,null,null,null,null),/A403_PRELEASE/);
  assert.deepEqual(fs.readdirSync(fixture),[]);
  console.log(JSON.stringify({event:'a403-prelease-probe',nativeLoaded:true,sourceRootEffects:false,
    fakeAckCannotAuthorize:true,providerReceiptCreated:false,applicationAdmission:'CLOSED'}));
}else{
  assert.equal(mode,'catalog');
  const root=path.resolve('artifacts/rahal/lib/rawEvidence');
  const fd=fs.openSync(root,fs.constants.O_RDONLY|fs.constants.O_DIRECTORY|fs.constants.O_NOFOLLOW);
  const pin=native.bindTrustedSourceRoot403(fd);fs.closeSync(fd);
  assert.equal(pin.sourceAuthority,'NATIVE_BUILD_SOURCE_CATALOG');
  const relative='persistence/moduleBoundaryA40.node.mjs';
  const identity=native.trustedSourceInfo403(pin.capability,relative);
  const source=native.readTrustedSource403(pin.capability,relative);
  const sha=createHash('sha256').update(source.bytes).digest('hex');
  assert.equal(sha,identity.sha256);assert.equal(identity.format,'module');
  assert.deepEqual(source.bytes,fs.readFileSync(path.join(root,relative)));
  assert.throws(()=>native.readPinnedSource40(pin.capability,relative,'f'.repeat(64)),/CALLER_HASH/);
  assert.throws(()=>native.readTrustedSource403({},relative),/SOURCE_ARGUMENT/);
  assert.throws(()=>native.trustedSourceInfo403(pin.capability,'../package.json'),/NATIVE_CATALOG/);
  assert.throws(()=>native.readTrustedSource403(pin.capability,'persistence/a22Inspection.node.test.ts'),/NATIVE_CATALOG/);
  const other=fs.openSync(fixture,fs.constants.O_RDONLY|fs.constants.O_DIRECTORY);
  assert.throws(()=>native.bindTrustedSourceRoot403(other),/ROOT_IDENTITY/);fs.closeSync(other);
  const maps=fs.readFileSync('/proc/self/maps','utf8').split('\n').filter(s=>s.includes('libatomic.so'));
  assert(maps.length>0);
  console.log(JSON.stringify({event:'a403-native-build-catalog',nativeLoaded:true,sourceSHA256:sha,
    callerDigestOverrideRejected:true,foreignRootRejected:true,unapprovedSourceRejected:true,
    sourceAuthority:'NATIVE_BUILD_SOURCE_CATALOG',trustedPreloadAuthority:'UNBOUND',
    executionGraphApproval:'UNPROVED',runtimeClosureComplete:false,loadedSupportMappings:maps,
    exactSupportBackingIdentityProven:false}));
}
