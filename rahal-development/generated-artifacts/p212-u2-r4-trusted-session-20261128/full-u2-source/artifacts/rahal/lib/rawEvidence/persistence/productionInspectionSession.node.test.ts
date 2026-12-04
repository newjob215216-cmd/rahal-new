/** Boundary tests, NOT an authenticated Guardian run or Scratch acceptance.
 * File-backed inputs remain unopened by SQLite and unchanged by refusals. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {mkdtempSync,writeFileSync,readFileSync,lstatSync,readdirSync,unlinkSync,rmdirSync,
  symlinkSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {beginProductionInspectionSession,prepareProductionInspection,productionInspectionState,
  type ProductionInspectionSession} from './productionInspectionSession.node.ts';
import {inheritedProductionLease415} from './pinnedImageA415.node.ts';
import {prepareProductionStoreInspection29,openStoreConnection29} from './privateConnectionA29.node.ts';
import {requireWholeInspectionMaterialization29} from './inspectionAdmissionA29.node.ts';
import {a22MemoryLedger,A22Refusal} from './inspectionMemory.node.ts';
import {withInspectionAsyncCleanup} from './inspectionAsyncCleanup.node.ts';

assert.equal(process.version,'v26.13.0','APPROVED_NATIVE_TEST_RUNTIME_REQUIRED');
assert.ok(!('DATABASE_URL' in process.env)&&!('RAHAL_A27_SOCKET' in process.env));
const root=process.env.RAHAL_P212_TEST_ROOT;
assert.ok(root&&realpathSync(root)===root&&root.startsWith('/tmp/rahal-p212-'));
const addon=process.env.RAHAL_R4_TEST_ADDON;
assert.ok(addon&&addon.startsWith(process.cwd()+'/generated-artifacts/'));
const native=createRequire(import.meta.url)(addon) as {
 productionAcquireR4(root:unknown,timeout:unknown):unknown;
 productionVerifyR4(handle:unknown):void;productionRootR4(handle:unknown):string;
 productionPreflightR4(handle:unknown):void;
};
function snapshot(directory:string){
 return readdirSync(directory).sort().map(name=>{
  const path=join(directory,name),s=lstatSync(path,{bigint:true});
  return {name,dev:String(s.dev),ino:String(s.ino),size:String(s.size),mode:String(s.mode),
   nlink:String(s.nlink),mtime:String(s.mtimeNs),ctime:String(s.ctimeNs),
   sha256:s.isSymbolicLink()?'SYMLINK_NOT_FOLLOWED':createHash('sha256').update(readFileSync(path)).digest('hex')};
 });
}
async function fixture(use:(directory:string)=>unknown|Promise<unknown>){
 const directory=mkdtempSync(join(root!,'r4-boundary-'));
 for(const name of ['catalog.sqlite','catalog.sqlite-wal','catalog.sqlite-shm','v2-store.lock'])
  writeFileSync(join(directory,name),name==='v2-store.lock'?'':'DISPOSABLE_NON_SQLITE_INPUT:'+name,{mode:0o600,flag:'wx'});
 const before=snapshot(directory);
 return withInspectionAsyncCleanup(async()=>{
  await use(directory);assert.deepEqual(snapshot(directory),before);
  console.info('R4_ORIGINAL_WITNESS '+JSON.stringify({directory,before,after:snapshot(directory),
   sqliteOpened:false,authenticGuardianSessionExercised:false}));
 },()=>{
  assert.deepEqual(readdirSync(directory).sort(),before.map(row=>row.name));
  for(const row of before){
   const path=join(directory,row.name),s=lstatSync(path,{bigint:true});
   assert.ok(s.isFile()&&s.nlink===1n&&String(s.dev)===row.dev&&String(s.ino)===row.ino);
   unlinkSync(path);
  }
  rmdirSync(directory);
 });
}
test('R4 production: inherited native image is mandatory before any source selection',async()=>{
 await fixture(async directory=>{
  assert.throws(()=>inheritedProductionLease415(),/R4_INHERITED_PRODUCTION_LEASE_IMAGE_REQUIRED/);
  assert.throws(()=>beginProductionInspectionSession(directory,0),/R4_INHERITED_PRODUCTION_LEASE_IMAGE_REQUIRED/);
  await assert.rejects(prepareProductionStoreInspection29(directory,0,1048576),
   /R4_INHERITED_PRODUCTION_LEASE_IMAGE_REQUIRED/);
  await assert.rejects(prepareProductionStoreInspection29(directory+'/absent',0,1048576),
   /R4_INHERITED_PRODUCTION_LEASE_IMAGE_REQUIRED/);
 });
});
test('R4 production: ordinary native image and root identity are not Guardian authority',async()=>{
 await fixture(directory=>{
  assert.throws(()=>native.productionAcquireR4(directory,0),/A403_PRELEASE_PRIVATE_SUPERVISOR_UNBOUND/);
  assert.throws(()=>native.productionAcquireR4(directory+'/absent',0),/A403_PRELEASE_PRIVATE_SUPERVISOR_UNBOUND/);
 });
});
test('R4 production: FixtureBinding and Boolean selectors cannot issue a lease',()=>{
 for(const value of [{root:'/tmp/fixture',rootDev:1n,rootIno:1n,lockDev:1n,lockIno:1n,helper:addon},true,null])
  assert.throws(()=>native.productionAcquireR4(value,0),/R4_PRODUCTION_SELECTOR_ARGUMENT/);
 for(const timeout of [-1,1.5,NaN,Infinity,0x80000000])
  assert.throws(()=>native.productionAcquireR4('/absent',timeout),/R4_PRODUCTION_SELECTOR_ARGUMENT/);
});
test('R4 production: forged session and native handle cannot inspect, preflight, or report ownership',()=>{
 const fake=Object.freeze({kind:'R4_PRODUCTION_INSPECTION_SESSION'}) as ProductionInspectionSession;
 assert.throws(()=>prepareProductionInspection(fake,1048576),/R4_AUTHENTIC_PRODUCTION_SESSION_REQUIRED/);
 assert.throws(()=>productionInspectionState(fake),/R4_AUTHENTIC_PRODUCTION_SESSION_REQUIRED/);
 for(const handle of [{},null,17,'lease']){
  assert.throws(()=>native.productionVerifyR4(handle),/R4_AUTHENTIC_PRODUCTION_LEASE_REQUIRED/);
  assert.throws(()=>native.productionRootR4(handle),/R4_AUTHENTIC_PRODUCTION_LEASE_REQUIRED/);
  assert.throws(()=>native.productionPreflightR4(handle),/R4_AUTHENTIC_PRODUCTION_LEASE_REQUIRED/);
 }
});
test('R4 production: unauthenticated source-root symlink cannot be followed or adopted',async()=>{
 await fixture(directory=>{
  const alias=join(root!,'source-alias-'+directory.split('/').at(-1));
  symlinkSync(directory,alias);
  try{
   assert.throws(()=>native.productionAcquireR4(alias,0),/A403_PRELEASE_PRIVATE_SUPERVISOR_UNBOUND/);
   assert.ok(lstatSync(alias).isSymbolicLink());
  }finally{unlinkSync(alias);}
 });
});
test('R4 production: changed MAIN WAL SHM topology cannot bypass missing authority',async()=>{
 await fixture(directory=>{
  // Selection of these inputs MUST still fail before source inspection. This
  // does not claim that authenticated topology/Backup acceptance has run.
  for(const suffix of ['', '-wal','-shm']){
   const name=join(directory,'catalog.sqlite'+suffix),alias=name+'.alias';
   symlinkSync(name,alias);
   try{assert.throws(()=>native.productionAcquireR4(alias,0),/A403_PRELEASE_PRIVATE_SUPERVISOR_UNBOUND/);}
   finally{unlinkSync(alias);}
  }
 });
});
test('R4 production: UNKNOWN accounting and A22 remain refusal, not capacity',()=>{
 const ledger=a22MemoryLedger(1048576);
 assert.equal(ledger.complete,false);assert.equal(ledger.capacityStatus,'NOT_RESERVED');
 assert.equal(ledger.nativeMaterialization,'REFUSED');assert.equal(ledger.accounting.complete,false);
 assert.throws(()=>requireWholeInspectionMaterialization29(1048576),error=>{
  assert.ok(error instanceof A22Refusal);assert.match(error.message,/A22_MAXIMUM_LIVE_UNPROVED/);return true;
 });
});
test('R4 production: existing Store factory still refuses before SQLite open',async()=>{
 await fixture(directory=>{
  assert.throws(()=>openStoreConnection29(join(directory,'catalog.sqlite')),
   /V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED/);
 });
});
test('R4 production: native production entry points cannot be replaced by caller callbacks',()=>{
 for(const name of ['productionAcquireR4','productionVerifyR4','productionRootR4','productionPreflightR4']){
  const descriptor=Object.getOwnPropertyDescriptor(native,name);
  assert.ok(descriptor);assert.equal(typeof descriptor.value,'function');
  assert.equal(descriptor.writable,false);assert.equal(descriptor.configurable,false);
  assert.equal(Reflect.set(native,name,()=>true),false);
 }
 // Real production-handle release/uncertain-cleanup behavior needs the
 // unavailable authenticated run. Do not fabricate an issuer to test it.
});
