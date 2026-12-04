/** Drives the retained A24 source-copy/inspection implementation, unchanged.
 * Native A27 transport is selected as the fixture-issued lease helper. */
import assert from 'node:assert/strict';
import {inspectRetainedScratch28} from './scratchLifecycleA28.node.ts';
import {loadNativeHost29} from './privateConnectionA29.node.ts';
import {pinImage415,verifyPin415} from './pinnedImageA415.node.ts';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {bindInheritedLease415} from './pinnedImageA415.node.ts';
import {readFileSync,writeFileSync,lstatSync,openSync,readSync,closeSync,existsSync,fstatSync,unlinkSync,fsyncSync,constants} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {withV2OwnershipFixture,startV2OwnershipFixtureWorker,inspectV2A24OwnershipFixture,CATALOG_ADVERSARIES_A30} from './storeOwnership.node.ts';
import {A24_FIXTURE_POLICY} from './inspectionFixturePolicyA24.node.ts';
const p=dirname(fileURLToPath(import.meta.url)),out=process.env.RAHAL_A27_OUT??join(p,'native-artifacts/a27');
const json=(v:unknown)=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?x.toString():x);
function hash(path:string){const fd=openSync(path,'r'),b=Buffer.alloc(65536),h=createHash('sha256');
  try{for(let at=0;;){const n=readSync(fd,b,0,b.length,at);if(!n)break;h.update(b.subarray(0,n));at+=n;}return h.digest('hex');}finally{closeSync(fd);}}
function fileMetadata30(path:string){
  if(!existsSync(path))return null;
  const fd=openSync(path,'r');
  try{
    const s=fstatSync(fd,{bigint:true});
    return Object.fromEntries((['dev','ino','mode','nlink','uid','gid','rdev','size','blksize','blocks',
      'atimeNs','mtimeNs','ctimeNs','birthtimeNs'] as const).map(k=>[k,s[k]]));
  }finally{closeSync(fd);}
}
function group(root:string){return Object.fromEntries(['memory.current','memory.peak','memory.max','memory.events.local','memory.stat','cgroup.procs','pids.max','memory.swap.max']
  .map(n=>[n,readFileSync(join(root,n),'utf8')]));}
async function main(){
  assert.equal(process.version,'v26.13.0');
  assert.equal(hash('/proc/self/exe'),'0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b');
  if(process.argv[2]==='--probe'){
    const source=process.argv[3],helper=process.argv[4],d=lstatSync(source,{bigint:true}),l=lstatSync(join(source,'v2-store.lock'),{bigint:true});
    const native=createRequire(import.meta.url)(helper);let handle;
      try{handle=native.acquire(source,d.dev,d.ino,l.dev,l.ino,process.argv[5]!=='shared',50);
      native.verify(handle);native.release(handle);console.log(json({probe:'ACQUIRED_AND_RELEASED'}));}
    catch(e){console.log(json({probe:'REFUSED',error:String(e)}));}
    return;
  }
  const run=process.argv[2],name=process.argv[3];
  const manifest=JSON.parse(readFileSync(join(out,'build/manifest.json'),'utf8'));
  for(const a of Object.values(manifest.artifacts) as {path:string;sha256:string}[])assert.equal(hash(a.path),a.sha256);
  const images=manifest.a415?.nativeImages;
  assert(images?.ownerSupport&&images.ownerSupport.path===manifest.a27.ownerSupport.path&&
    images.ownerSupport.sha256===manifest.a27.ownerSupport.sha256,
    'A416_OWNER_SUPPORT_IMAGE_CONTRACT_REQUIRED');
  const support=pinImage415('/proc/self/fd/23',images.ownerSupport.sha256);
  const supportModule={exports:{}} as NodeJS.Module;
  process.dlopen(supportModule,support.loaderPath);
  verifyPin415(support);
  const limiter=supportModule.exports as {
    bound(owner:string,root:string):{rootMax:number};exactAS():unknown;
  };
  assert.equal(typeof limiter.bound,'function');assert.equal(typeof limiter.exactAS,'function');
  const ownerLimits=limiter.bound(join(run,'owner'),run),ownerAS=limiter.exactAS();
   const tracePath=join(run,'trace/memory.max');
   const traceBytes=existsSync(tracePath)?BigInt(readFileSync(tracePath,'utf8').trim()):0n;
   assert.ok(traceBytes===0n||traceBytes===536870912n);
   const rootMax=BigInt(ownerLimits.rootMax)+2n*67108864n+134217728n+traceBytes;
  writeFileSync(join(run,'memory.max'),String(rootMax));
  assert.equal(readFileSync(join(run,'memory.max'),'utf8').trim(),String(rootMax));
  assert(images&&images.host.path===manifest.a29.host.path&&
    images.host.sha256===manifest.a29.host.sha256,'A415_NATIVE_IMAGE_PAIR_REQUIRED');
  loadNativeHost29(images.host.path,images.host.sha256,
    {path:images.extension.path,digest:images.extension.sha256});
  bindInheritedLease415(manifest.artifacts.lease.path,manifest.artifacts.lease.sha256);
  const result=await withV2OwnershipFixture(manifest.artifacts.lease.path,async binding=>{
    const seed=startV2OwnershipFixtureWorker({mode:'seed',binding,timeout:100}),dead=once(seed,'close');
    const [ready]=await once(seed,'message');assert.equal((ready as {held:string}).held,'seed');
    seed.kill('SIGKILL');await dead;
    // Exercise the actual retained checkpoint reader, but A27 upgrades the
    // native lease to EXCLUSIVE before its SQLite constructor.
    const check=startV2OwnershipFixtureWorker({mode:'shared',binding,timeout:100}),checkDead=once(check,'close');
    const [held]=await once(check,'message');assert.equal((held as {held:string}).held,'shared');
    if(name==='checkpoint'){
      console.log(json({event:'checkpoint-held',pid:process.pid,readerPid:check.pid,sourceRoot:binding.root}));
      await new Promise(resolve=>setTimeout(resolve,1000));
    }
    check.send('checkpoint');const [checkpoint]=await once(check,'message');
    assert.ok((checkpoint as {checkpoint?:unknown}).checkpoint);
    check.kill('SIGKILL');await checkDead;
    const catalogAdversary=name.startsWith('catalog-')?name.slice(8):undefined,
      fixtureMutation=['missing-sidecars','missing-sidecars-owner-loss'].includes(name)?'no-sidecars':catalogAdversary;
    if(fixtureMutation){
      assert.ok(CATALOG_ADVERSARIES_A30.includes(fixtureMutation as typeof CATALOG_ADVERSARIES_A30[number]));
      const mutation=startV2OwnershipFixtureWorker({mode:'mutate-catalog',binding,timeout:100,
        adversary:fixtureMutation as typeof CATALOG_ADVERSARIES_A30[number]}),mutationDead=once(mutation,'close');
      const [injected]=await once(mutation,'message');assert.equal((injected as {held:string}).held,'mutate-catalog');
      if(['missing-sidecars','missing-sidecars-owner-loss'].includes(name))mutation.send('close');else mutation.kill('SIGKILL');
      await mutationDead; // actual SQLite close removes absent-sidecar fixture WAL/SHM
      if(catalogAdversary)console.log(json({event:'catalog-adversary-installed',case:catalogAdversary,physicalSQLiteMutation:true}));
    }
    if(name==='missing-shm'){
      // No SQLite connection remains open. Hold the actual exclusive source
      // lease while constructing only this disposable absent-SHM input.
      const exclusive=startV2OwnershipFixtureWorker({mode:'exclusive',binding,timeout:100}),closed=once(exclusive,'close');
      const [held]=await once(exclusive,'message');assert.equal((held as {held:string}).held,'exclusive');
      const dir=openSync(binding.root,constants.O_RDONLY|constants.O_DIRECTORY|constants.O_NOFOLLOW);
      try{
        const s=fstatSync(dir,{bigint:true});assert.equal(s.dev,binding.rootDev);assert.equal(s.ino,binding.rootIno);
        unlinkSync(join(binding.root,'catalog.sqlite-shm'));fsyncSync(dir);
      }finally{closeSync(dir);}
      exclusive.send('close');const [code]=await closed;assert.equal(code,0);
    }
    const files=['','-wal','-shm'].map(s=>join(binding.root,'catalog.sqlite'+s)),
      fileHashes=()=>files.map(f=>existsSync(f)?hash(f):null),before=fileHashes(),
      metadataBefore=files.map(fileMetadata30);
    if(['missing-sidecars','missing-sidecars-owner-loss'].includes(name))assert.deepEqual(before.slice(1),[null,null]);
    if(name==='missing-shm'){assert.equal(before[2],null);assert.equal(typeof before[1],'string');}
    console.log(json({event:'fixture-ready',pid:process.pid,sourceRoot:binding.root,sourceBefore:before,checkpointLease:'EXCLUSIVE_NATIVE_UPGRADE_BEFORE_SQLITE_OPEN'}));
    const contending=name.startsWith('reader-')||name.startsWith('writer-');
    const contender=contending?startV2OwnershipFixtureWorker({mode:name.startsWith('reader-')?'shared':'seed',binding,timeout:0}):undefined;
    const contenderExit=contender&&once(contender,'close'),contenderMessage=contender&&once(contender,'message');
    process.env.RAHAL_A27_INSPECT='1';
    let inspection:unknown,refusal:unknown;
    try{
      inspection=await inspectRetainedScratch28(binding,A24_FIXTURE_POLICY,{
        manifest,parentCgroup:run,fault:name==='owner-worker'||name==='work-aggregate'?'hold-worker':['oom','supervisor-oom','nonzero','timeout'].includes(name)?name:'none'});
      assert.ok(['normal','checkpoint','missing-sidecars','missing-shm'].includes(name)||contending,'death/failure must never produce accepted inspection');
    }catch(e){
      if(['normal','checkpoint','missing-sidecars','missing-shm','missing-sidecars-owner-loss'].includes(name)||contending||name.startsWith('owner-')||name.startsWith('both-'))throw e;
      if(name.startsWith('guardian-'))throw e;
      if(name==='cleanup-refusal')throw e;
      const r=e as Error&{audit?:{stderr?:string;final:{workerMemory:Record<string,string>;supervisorMemory:Record<string,string>}};ownerCleanup?:{leaseReleased:boolean}};
      assert.ok(r.audit);assert.equal(r.ownerCleanup?.leaseReleased,true);
      if(catalogAdversary){
        // Must reach the actual bounded reader/comparator, not an unrelated
        // constructor, timeout, resource or ownership refusal.
        const schemaAdmission=['extra-trigger','unexpected-view','duplicate-object'].includes(catalogAdversary);
        if(catalogAdversary==='duplicate-object')assert.match(r.audit.stderr??'',/A30_SCRATCH_ATTACH_REFUSED:Error: malformed database schema[\s\S]*already exists/);
        else if(schemaAdmission)assert.match(r.audit.stderr??'',/A30_SCRATCH_ATTACH_REFUSED:Error: too many schema objects/);
        else if(catalogAdversary==='wrong-types')assert.match(r.audit.stderr??'',/A28_STORAGE_CLASS/);
        else assert.match(r.audit.stderr??'',/A28_(?:INCOMPLETE_PROJECTION|EXTRA_OR_INVALID_ROW|PHYSICAL_CATALOG_INCOMPATIBLE)/);
        console.log(json({event:'catalog-refusal-confirmed',case:catalogAdversary,
          reachedPhysicalSQLite:true,reachedNativeReader:!schemaAdmission,
          refusalBoundary:schemaAdmission?'SQLITE_SCHEMA_ADMISSION':'NATIVE_ROW_READER',leaseReleasedAfterCleanup:true}));
      }
      if(name==='oom')assert.match(r.audit.final.workerMemory['memory.events.local'],/oom [1-9]/);
      if(name==='supervisor-oom')assert.match(r.audit.final.supervisorMemory['memory.events.local'],/oom [1-9]/);
      if(name==='work-aggregate')assert.match((r.audit.final as unknown as {aggregateMemory:Record<string,string>}).aggregateMemory['memory.events.local'],/oom [1-9]/);
      refusal={error:String(e),audit:r.audit,ownerCleanup:r.ownerCleanup};
    }
    delete process.env.RAHAL_A27_INSPECT;
    let contention;
    if(contender&&contenderMessage&&contenderExit){
      const [message]=await contenderMessage;const [code]=await contenderExit;
      assert.match((message as {error:string}).error,/A27_QUARANTINED|LEASE_TIMEOUT/);assert.equal(code,1);
      contention={mode:name.startsWith('reader-')?'shared':'seed',message,code,beforeSQLiteOpen:true};
    }
    const after=fileHashes(),metadataAfter=files.map(fileMetadata30);
    assert.deepEqual(after,before);assert.deepEqual(metadataAfter,metadataBefore);
    return{inspection,refusal,contention,sourceBefore:before,sourceAfter:after,
      metadataBefore,metadataAfter,metadataUnchanged:true,sourceUnchanged:true,sourceRoot:binding.root};
  });
  const receipt={case:name,ownerPid:process.pid,ownerStart:readFileSync('/proc/self/stat','utf8'),
    ownerLimits,ownerAS,rootMax,ownerGroup:group(join(run,'owner')),...result,
    R4:'REFUSED',U2:'OPEN',applicationAdmission:'CLOSED',accounting:{complete:false}};
  writeFileSync(join(out,`${name}-owner.json`),json(receipt)+'\n');
  console.log(json({event:'owner-result',case:name,sourceUnchanged:true}));
}
main().catch(e=>{
  const name=process.argv[3]??'probe';
  const describe=(error:Error&{errors?:Error[]}):unknown=>({error:String(error),stack:error.stack,causes:error.errors?.map(describe)});
  writeFileSync(join(out,`${name}-owner-failure.json`),json(describe(e))+'\n');
  console.error(e);
  if(name.startsWith('guardian-')||name==='cleanup-refusal'){
    console.log(json({event:'owner-quarantine',pid:process.pid,error:String(e),leaseReleased:false}));
    setInterval(()=>{},1000); // explicit uncertainty retains the native lock
  }else process.exitCode=1;
});
