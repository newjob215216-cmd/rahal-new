import { childEnvironment } from './childEnvironment.node.ts';
/** Focused lease/continuity primitives on factory-created synthetic stores.
 * These tests do NOT qualify the retained A24 end-to-end owner resource path. */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fork } from 'node:child_process';
import { constants,openSync,closeSync,fstatSync,readSync,writeSync,readFileSync,writeFileSync,
  renameSync,copyFileSync,mkdirSync,mkdtempSync,rmSync,readdirSync,readlinkSync,lstatSync,existsSync } from 'node:fs';
import { dirname,join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sqlite from 'node:sqlite';
import { withV2OwnershipFixture,startV2OwnershipFixtureWorker } from './storeOwnership.node.ts';
import { readV2InspectionFileIdentities,verifyV2InspectionFileContinuity } from './sqlite.node.ts';
import { loadPrivateA23Support } from './inspectionAddressSpace.node.ts';
import { A23_NATIVE_PINS } from './inspectionA23Pins.node.ts';
import { captureA25LiveFiles } from './inspectionInventoryA25.node.ts';
const root=dirname(fileURLToPath(import.meta.url)),out=join(root,'native-artifacts/a25');
const json=(v:unknown)=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?x.toString():x);
function hash(fd:number){
  const b=Buffer.alloc(65536),h=createHash('sha256');
  for(let at=0;;){const n=readSync(fd,b,0,b.length,at);if(!n)break;h.update(b.subarray(0,n));at+=n;}return h.digest('hex');
}
const membership=()=>readFileSync('/proc/self/cgroup','utf8');
async function leaseHolder(){
  assert.ok(process.argv[3].length<=8192);const c=JSON.parse(process.argv[3]),s=fstatSync(4);
  assert.equal(s.dev,c.device);assert.equal(s.ino,c.inode);
  process.send?.({phase:'lease-held',pid:process.pid,descriptor:4,device:s.dev,inode:s.ino,membership:membership(),maps:readFileSync('/proc/self/maps','utf8')});
  for(;;){
    const [request]=await once(process,'message');
    if(request!=='release-if-physically-safe'||existsSync(c.scratch)||existsSync(`/proc/${c.worker}`)){
      process.send?.({phase:'release-refused',pid:process.pid});continue;
    }
    const actual=c.files.map((path:string)=>{const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);try{return hash(fd);}finally{closeSync(fd);}});
    assert.deepEqual(actual,c.hashes);const lock=lstatSync(c.lock);
    assert.equal(lock.dev,c.device);assert.equal(lock.ino,c.inode);assert.equal(fstatSync(4).ino,c.inode);
    closeSync(4);process.send?.({phase:'released-after-native-checks',pid:process.pid});process.disconnect?.();return;
  }
}
async function scratchWorker(){
  const {Database}=sqlite as any;const db=new Database(process.argv[3],{allowExtension:false,defensive:true});
  db.exec('PRAGMA trusted_schema=OFF;PRAGMA query_only=ON;BEGIN');
  const stmt=db.prepare('SELECT version FROM meta'),v=stmt.get();
  assert.ok(v.version===2||v.version===2n);
  process.send?.({phase:'inspecting',pid:process.pid,membership:membership(),maps:readFileSync('/proc/self/maps','utf8')});
  assert.equal((await once(process,'message'))[0],'close-database');
  stmt.close();db.exec('ROLLBACK');db.close();process.send?.({phase:'database-closed',pid:process.pid});
  assert.equal((await once(process,'message'))[0],'exit');process.disconnect?.();
}
async function main(){
  assert.equal(process.version,'v26.13.0');const exe=openSync('/proc/self/exe','r');
  assert.equal(hash(exe),'0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b');closeSync(exe);
  if(process.argv[2]==='scratch-worker'){await scratchWorker();return;}
  if(process.argv[2]==='lease-holder'){await leaseHolder();return;}
  const helper=join(root,'native-artifacts/a24/build/lease.node'),hfd=openSync(helper,'r');
  assert.equal(hash(hfd),'a4c275f9b14a848f58be5b86dff6ba5a39c0fe1acd0e1bee4b2b6720dbd7ed9f');closeSync(hfd);
  const native=createRequire(import.meta.url)(helper);
  const support=loadPrivateA23Support(join(root,'native-artifacts/a23/inspectionAddressSpace.node'),A23_NATIVE_PINS.support);
  const address=support.install();assert.equal(address.soft,address.hard);
  const cases=['main-replacement','wal-replacement','journal-appearance','journal-removal','journal-identity-change',
    'source-path-substitution','lease-lifecycle','guardian-termination','owner-termination'];
  const results=[];
  for(const name of cases){
    results.push(await withV2OwnershipFixture(helper,async binding=>{
      const seed=startV2OwnershipFixtureWorker({mode:'seed',binding,timeout:100});
      const timer=setTimeout(()=>seed.kill('SIGKILL'),5000);
      const [ready]=await once(seed,'message');clearTimeout(timer);assert.equal((ready as any).held,'seed');
      const seedEvidence={pid:seed.pid,maps:readFileSync(`/proc/${seed.pid}/maps`,'utf8'),
        membership:readFileSync(`/proc/${seed.pid}/cgroup`,'utf8')};
      const gone=once(seed,'close');seed.kill('SIGKILL');await gone;
      const source=join(binding.root,'catalog.sqlite'),paths=['','-wal','-shm'].map(s=>source+s);
      const fds=paths.map(path=>openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW)),before=fds.map(hash);
      const baseline=readV2InspectionFileIdentities(source);
      const handle=native.acquire(binding.root,binding.rootDev,binding.rootIno,binding.lockDev,binding.lockIno,true,0);
      const blocked=()=>{
        assert.throws(()=>native.acquire(binding.root,binding.rootDev,binding.rootIno,binding.lockDev,binding.lockIno,true,0),/LEASE_TIMEOUT/);
        return true;
      };
      const evidence:any={name,scope:'LEASE_AND_CONTINUITY_PRIMITIVES_NOT_A24_OWNER_E2E',pid:process.pid,
        baseline,seed:seedEvidence,maps:readFileSync('/proc/self/maps','utf8'),membership:membership(),perRunResourcesQualified:false,address,
        activeDuringCopy:false,sourceOriginalInodes: fds.map((fd,index)=>{const s=fstatSync(fd);return{device:s.dev,inode:s.ino,
          bytes:s.size,rounded:Math.ceil(s.size/4096)*4096,sha256:before[index],canonical:paths[index],
          class:'DISPOSABLE_SYNTHETIC_SOURCE_DATA',firstCharge:'Synthetic seed process in recorded parent cgroup; no dedicated per-run resource qualification'};}),
        acceptedObservation:false};
      let restore=()=>{},worker:ReturnType<typeof fork>|undefined,primaryReleased=false;
      const holders:ReturnType<typeof fork>[]=[];
      const lifecycle=name==='lease-lifecycle'||name.endsWith('-termination');
      const scratch=mkdtempSync(join(out,`source-${name}-`)),stage=join(scratch,'catalog.sqlite');
      const buffer=Buffer.alloc(65536),outputs:number[]=[];let injected=false;
      try{
        const inject=()=>{
          if(injected||lifecycle)return;injected=true;evidence.activeDuringCopy=blocked();
          if(name==='main-replacement'||name==='wal-replacement'){
            const path=source+(name==='wal-replacement'?'-wal':''),saved=path+'.a25-original';
            renameSync(path,saved);copyFileSync(saved,path,constants.COPYFILE_EXCL);
            evidence.replacement={before:lstatSync(saved,{bigint:true}),after:lstatSync(path,{bigint:true})};
            restore=()=>{rmSync(path);renameSync(saved,path);};
          }else if(name.startsWith('journal-')){
            const j=source+'-journal',saved=j+'.a25-original';writeFileSync(j,'A25 synthetic journal A',{mode:0o600,flag:'wx'});
            evidence.firstJournal=lstatSync(j,{bigint:true});
            assert.throws(()=>readV2InspectionFileIdentities(source),/ROLLBACK_JOURNAL_PRESENT/);
            if(name==='journal-removal'){renameSync(j,saved);restore=()=>rmSync(saved);}
            else if(name==='journal-identity-change'){renameSync(j,saved);writeFileSync(j,'A25 synthetic journal B',{mode:0o600,flag:'wx'});
              evidence.secondJournal=lstatSync(j,{bigint:true});restore=()=>{rmSync(j);rmSync(saved);};}
            else restore=()=>rmSync(j);
          }else{
            const saved=binding.root+'.a25-original';renameSync(binding.root,saved);mkdirSync(binding.root,{mode:0o700});
            for(const file of readdirSync(saved))copyFileSync(join(saved,file),join(binding.root,file),constants.COPYFILE_EXCL);
            evidence.replacedRoot={before:lstatSync(saved,{bigint:true}),after:lstatSync(binding.root,{bigint:true})};
            assert.throws(()=>native.verify(handle),/LEASE_IDENTITY/);
            restore=()=>{rmSync(binding.root,{recursive:true});renameSync(saved,binding.root);};
          }
        };
        for(let index=0;index<2;index++){
          const length=BigInt(fstatSync(fds[index]).size),fd=openSync(stage+['','-wal'][index],'wx+',0o600);
          outputs.push(fd);support.reserve(fd,length);
          for(let at=0;at<Number(length);){
            const n=readSync(fds[index],buffer,0,Math.min(buffer.length,Number(length)-at),at);assert.ok(n>0);
            assert.equal(writeSync(fd,buffer,0,n,at),n);at+=n;
            if((name==='wal-replacement')===Boolean(index))inject();
            if(lifecycle)evidence.activeDuringCopy=blocked();
          }
        }
        for(const fd of outputs.splice(0))closeSync(fd);
        if(lifecycle){
          worker=fork(fileURLToPath(import.meta.url),['scratch-worker',stage],{
            execPath:'/proc/self/exe',execArgv:[],env:childEnvironment({LD_LIBRARY_PATH:process.env.LD_LIBRARY_PATH}),
            stdio:['ignore','ignore','inherit','ipc']});
          const timeout=setTimeout(()=>worker?.kill('SIGKILL'),5000);
          const [inspecting]=await once(worker,'message');assert.equal((inspecting as any).phase,'inspecting');
          assert.equal((inspecting as any).pid,worker.pid);evidence.worker=inspecting;
          evidence.inspectionLiveFileBindings=captureA25LiveFiles([(inspecting as any).maps]);
          evidence.heldWhileInspecting=blocked();
          if(name.endsWith('-termination')){
            const descriptor=native.duplicate(handle),lock=fstatSync(descriptor);
            for(const role of ['owner','guardian']){
              const actor:ReturnType<typeof fork>=fork(fileURLToPath(import.meta.url),['lease-holder',json({
                device:lock.dev,inode:lock.ino,scratch,worker:worker.pid,files:paths,hashes:before,lock:join(binding.root,'v2-store.lock'),
              })],{execPath:'/proc/self/exe',execArgv:[],env:childEnvironment({LD_LIBRARY_PATH:process.env.LD_LIBRARY_PATH}),
                stdio:['ignore','ignore','inherit','ipc',descriptor]});
              holders.push(actor);const [held]=await once(actor,'message');assert.equal((held as any).pid,actor.pid);
              assert.equal((held as any).phase,'lease-held');evidence[role]=held;
            }
            closeSync(descriptor);native.release(handle);primaryReleased=true;
            const index=name==='owner-termination'?0:1,victim=holders[index],dead=once(victim,'close');
            victim.kill('SIGKILL');const [code,signal]=await dead;assert.equal(signal,'SIGKILL');
            evidence.terminated={role:index===0?'owner':'guardian',pid:victim.pid,code,signal};
            const survivor=holders[1-index],refused=once(survivor,'message');survivor.send('caller-cleanup-true');
            assert.equal((await refused)[0].phase,'release-refused');evidence.callerBooleanRefused=true;
            evidence.survivingDuplicateRetainedLease=blocked();
          }
          const closed=once(worker,'message');worker.send('close-database');assert.equal((await closed)[0].phase,'database-closed');
          evidence.workerFdsAfterDatabaseClose=readdirSync(`/proc/${worker.pid}/fd`).map(fd=>{
            try{return{fd,target:readlinkSync(`/proc/${worker!.pid}/fd/${fd}`)};}catch{return{fd,target:'closed during observation'};}});
          assert.ok(!evidence.workerFdsAfterDatabaseClose.some((v:any)=>v.target.includes(stage)));
          evidence.heldAfterCloseBeforeAck=blocked();
          const exited=once(worker,'close');worker.send('exit');const [code,signal]=await exited;clearTimeout(timeout);
          assert.equal(code,0);assert.equal(signal,null);evidence.workerReaped={pid:worker.pid,code,signal};worker=undefined;
        }else if(name==='journal-removal'){
          // Retain this actual counterexample. Present-journal samples refuse,
          // but absence -> transient presence/removal -> absence is not history.
          verifyV2InspectionFileContinuity(baseline,readV2InspectionFileIdentities(source));
          evidence.outcome='OBSERVED_SAMPLED_ABSENCE_LIMITATION_NOT_A_SAFETY_PASS';
        }else{
          assert.throws(()=>verifyV2InspectionFileContinuity(baseline,readV2InspectionFileIdentities(source)),
            /FILE_CHANGED|ROLLBACK_JOURNAL_PRESENT/);
          evidence.outcome='EXPECTED_IDENTITY_OR_JOURNAL_REFUSAL';
        }
        restore();restore=()=>{};
        assert.deepEqual(fds.map(hash),before);evidence.originalBytesPreserved=true;
        for(const fd of fds.splice(0))closeSync(fd);
        rmSync(scratch,{recursive:true});assert.ok(!existsSync(scratch));evidence.scratchDeleted=true;
        evidence.heldUntilCleanup=blocked();
        if(!primaryReleased){native.verify(handle);native.release(handle);}
        else{
          const survivor=holders.find(v=>v.exitCode===null&&v.signalCode===null)!;
          const released=once(survivor,'message'),dead=once(survivor,'close');survivor.send('release-if-physically-safe');
          assert.equal((await released)[0].phase,'released-after-native-checks');const [code,signal]=await dead;
          assert.equal(code,0);assert.equal(signal,null);evidence.survivorReaped={pid:survivor.pid,code,signal};
        }
        const fresh=native.acquire(binding.root,binding.rootDev,binding.rootIno,binding.lockDev,binding.lockIno,true,0);
        native.verify(fresh);native.release(fresh);evidence.exclusiveReacquiredAfterCleanup=true;
        evidence.liveFileBindings=captureA25LiveFiles([evidence.maps,seedEvidence.maps,evidence.owner?.maps,evidence.guardian?.maps].filter(Boolean));
        evidence.outcome??='EXPECTED_LEASE_LIFECYCLE';return evidence;
      }finally{
        if(worker){const dead=once(worker,'close');worker.kill('SIGKILL');await dead;}
        for(const holder of holders)if(holder.exitCode===null&&holder.signalCode===null){const dead=once(holder,'close');holder.kill('SIGKILL');await dead;}
        for(const fd of outputs)closeSync(fd);for(const fd of fds)closeSync(fd);
        restore();rmSync(scratch,{recursive:true,force:true});
      }
    }));
  }
  const result={results,passedPrimitiveAssertions:results.length,
    limitation:'Focused primitive cases and sibling lease-holder termination models are not retained A24 owner/guardian end-to-end qualification',
    gates:{R4:'REFUSED',U2:'OPEN',applicationAdmission:'CLOSED'}};
  writeFileSync(join(out,'source-primitives.json'),json(result)+'\n');console.log(json({cases:results.map(v=>({name:v.name,outcome:v.outcome})),R4:'REFUSED'}));
}
main().catch(e=>{writeFileSync(join(out,'source-primitives-failure.json'),json({error:String(e),stack:e.stack})+'\n');console.error(e);process.exitCode=1;});
