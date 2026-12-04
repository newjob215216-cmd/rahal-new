/** Boundary tests, NOT an authenticated Guardian run or Scratch acceptance.
 * File-backed inputs remain unopened by SQLite and unchanged by refusals. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {mkdtempSync,writeFileSync,readFileSync,lstatSync,readdirSync,unlinkSync,rmdirSync,
  symlinkSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {Session} from 'node:inspector';
import {beginProductionInspectionSession,prepareProductionInspection,productionInspectionState,
  type ProductionInspectionSession} from './productionInspectionSession.node.ts';
import {inheritedProductionLease415} from './pinnedImageA415.node.ts';
import {prepareProductionStoreInspection29,openStoreConnection29} from './privateConnectionA29.node.ts';
import {requireWholeInspectionMaterialization29} from './inspectionAdmissionA29.node.ts';
import {a22MemoryLedger,A22Refusal,A22_UNPROVED_TERMS} from './inspectionMemory.node.ts';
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
const memoryBudget=1048576;
function canonicalRefusal(error:unknown):boolean{
 assert.ok(error instanceof A22Refusal);
 assert.equal(Object.getPrototypeOf(error),A22Refusal.prototype);
 assert.equal(error.constructor,A22Refusal);assert.equal(error.safeToCleanup,true);
 assert.equal(error.message,'A22_MAXIMUM_LIVE_UNPROVED:'+A22_UNPROVED_TERMS.join(';'));
 // A canonical term itself contains ';'. Preserve the exact joined message
 // above and compare the original structured terms, not an ambiguous split.
 assert.deepEqual([...a22MemoryLedger(memoryBudget).unknown],[...A22_UNPROVED_TERMS]);
 assert.equal('errors' in error,false);assert.equal('cause' in error,false);
 return true;
}
test('R4 production: canonical A22 refusal precedes the unresolved inherited native image',async()=>{
 await fixture(async directory=>{
  // The resolver still refuses independently. Production entry must produce
  // the exact earlier A22 error instead; no native authority is mocked.
  assert.throws(()=>inheritedProductionLease415(),/R4_INHERITED_PRODUCTION_LEASE_IMAGE_REQUIRED/);
  assert.throws(()=>beginProductionInspectionSession(directory,0,memoryBudget),canonicalRefusal);
  await assert.rejects(prepareProductionStoreInspection29(directory,0,memoryBudget),canonicalRefusal);
  await assert.rejects(prepareProductionStoreInspection29(directory+'/absent',0,memoryBudget),canonicalRefusal);
 });
});
test('R4 production: early refusal precedes source-root and timeout selector processing',async()=>{
 let reads=0;
 const selector=new Proxy({complete:true,ready:true,capacity:'reserved',reserved:true},{
  get(){reads++;throw new Error('SOURCE_SELECTOR_MUST_NOT_BE_READ');},
 });
 const path=selector as unknown as string,wait=selector as unknown as number;
 assert.throws(()=>beginProductionInspectionSession(path,wait,memoryBudget),canonicalRefusal);
 await assert.rejects(prepareProductionStoreInspection29(path,wait,memoryBudget),canonicalRefusal);
 assert.equal(reads,0);
});
test('R4 production: direct begin cannot bypass admission with omitted or fabricated budget',()=>{
 for(const budget of [undefined,{complete:true,ready:true,capacity:'reserved',reserved:true}]){
  assert.throws(()=>beginProductionInspectionSession('/not-selected',0,budget as unknown as number),
   /A22_EXPLICIT_MEMORY_BUDGET_REQUIRED/);
 }
});
test('R4 production: repeated early refusal never resolves or verifies a native production lease',async()=>{
 // In-process V8 coverage, not an inspector network listener, successful
 // A22 mock, substitute image or fabricated Guardian. Combined with the
 // first-statement AST proof, zero resolution means no native capability
 // was obtained and the token/retained-state block was never reachable.
 const profiler=new Session();profiler.connect();
 const post=(method:string,params:object={})=>new Promise<Record<string,unknown>>((resolve,reject)=>{
  profiler.post(method,params,(error,result)=>error?reject(error):resolve(result as Record<string,unknown>));
 });
 try{
  await post('Profiler.enable');
  await post('Profiler.startPreciseCoverage',{callCount:true,detailed:true});
  for(let n=0;n<3;n++){
   let returned:unknown='NO_TOKEN_RETURNED';
   assert.throws(()=>{returned=beginProductionInspectionSession('/not-selected',0,memoryBudget);},canonicalRefusal);
   assert.equal(returned,'NO_TOKEN_RETURNED');
   await assert.rejects(prepareProductionStoreInspection29('/not-selected',0,memoryBudget),canonicalRefusal);
  }
  // Calibrate with one explicit negative resolver call. Coverage can omit a
  // wholly uncalled script; requiring this known call prevents treating a
  // missing script as zero. Any early-entry resolution makes the count >1.
  assert.throws(()=>inheritedProductionLease415(),/R4_INHERITED_PRODUCTION_LEASE_IMAGE_REQUIRED/);
  const result=await post('Profiler.takePreciseCoverage');
  const scripts=result.result as {url:string;functions:{functionName:string;ranges:{count:number}[]}[]}[];
  const image=scripts.find(script=>script.url.endsWith('/pinnedImageA415.node.ts'));
  assert.ok(image,'ACTUAL_INHERITED_IMAGE_MODULE_COVERAGE_REQUIRED');
  const calls=image.functions.find(fn=>fn.functionName==='inheritedProductionLease415');
  assert.ok(calls,'ACTUAL_RESOLVER_COVERAGE_REQUIRED');
  assert.equal(calls.ranges[0].count,1);
  const session=scripts.find(script=>script.url.endsWith('/productionInspectionSession.node.ts'));
  assert.ok(session);
  const begin=session.functions.find(fn=>fn.functionName==='beginProductionInspectionSession');
  assert.ok(begin);assert.equal(begin.ranges[0].count,3);
  const continuity=session.functions.find(fn=>fn.functionName==='current');
  if(continuity)assert.equal(continuity.ranges[0].count,0);
  console.info('R4_EARLY_A22_COVERAGE '+JSON.stringify({iterations:3,
   inheritedImageResolutionsDuringEarlyRefusal:calls.ranges[0].count-1,
   directNegativeResolverWitnesses:1,totalResolverCalls:calls.ranges[0].count,
   beginCalls:begin.ranges[0].count,nativeContinuityChecks:continuity?.ranges[0].count??'NOT_INVOKED_OR_COMPILED',
   returnedTokens:0,
   positiveAuthenticatedSession:'NOT_RUN',canonicalAdmissionMocked:false}));
 }finally{
  try{await post('Profiler.stopPreciseCoverage');await post('Profiler.disable');}finally{profiler.disconnect();}
 }
 // The unmodified native helper checks active/lost/production reference before
 // this private-peer error. That error confirms no retained native acquisition.
 assert.throws(()=>native.productionAcquireR4('/not-selected',0),
  /A403_PRELEASE_PRIVATE_SUPERVISOR_UNBOUND/);
 console.info('R4_NO_NATIVE_RETAINED '+JSON.stringify({negativeProbe:'A403_PRELEASE_PRIVATE_SUPERVISOR_UNBOUND',
  guardPrecedesPeerCheck:'active/lost/production_reference_r4/production_issuing_r4',
  actorStarted:false,probePerformedAfterEarlyRefusals:true}));
});
test('R4 production: early error retains exact canonical class message and unresolved terms',async()=>{
 assert.throws(()=>requireWholeInspectionMaterialization29(memoryBudget),canonicalRefusal);
 assert.throws(()=>beginProductionInspectionSession('/not-selected',0,memoryBudget),canonicalRefusal);
 await assert.rejects(prepareProductionStoreInspection29('/not-selected',0,memoryBudget),canonicalRefusal);
 console.info('R4_EARLY_A22_ERROR '+JSON.stringify({constructor:'A22Refusal',
  message:'A22_MAXIMUM_LIVE_UNPROVED:'+A22_UNPROVED_TERMS.join(';'),unresolvedTerms:A22_UNPROVED_TERMS,
  leaseCreated:false,postAcquisitionCleanupPermission:false}));
});
test('R4 production: post-Guardian admission verification remains before any materialization',()=>{
 // Source-order proof, NOT positive authenticated execution.
 const source=prepareProductionInspection.toString();
 const guardian=source.indexOf('state.native.productionPreflightR4(state.handle)');
 const admission=source.indexOf('requireWholeInspectionMaterialization29(memoryBudget)');
 assert.ok(guardian>=0&&admission>guardian);
 assert.equal(source.match(/requireWholeInspectionMaterialization29\(/g)?.length,1);
 assert.ok(source.includes("state.phase='RETAINED_UNCERTAIN'"));
 assert.ok(source.includes("throw new AggregateError([error],'R4_INSPECTION_REFUSED_LEASE_RETAINED')"));
 assert.doesNotMatch(source,/\b(?:backup|scratchCreate30|openStoreConnection29)\s*\(/);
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
