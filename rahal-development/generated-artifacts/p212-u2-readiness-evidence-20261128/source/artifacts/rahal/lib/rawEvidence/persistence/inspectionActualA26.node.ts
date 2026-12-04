/** Actual retained A24 source-owner entry. No new source copier or inspector.
 * All databases below are factory-issued disposable synthetic stores. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,readdirSync,openSync,closeSync,readSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {withV2OwnershipFixture,startV2OwnershipFixtureWorker,inspectV2A24OwnershipFixture} from './storeOwnership.node.ts';
import {A24_FIXTURE_POLICY} from './inspectionFixturePolicyA24.node.ts';
import type {A24Manifest} from './inspectionSupervisorA24.node.ts';
const p=dirname(fileURLToPath(import.meta.url)),out=join(p,'native-artifacts/a26');
const json=(v:unknown)=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?x.toString():x);
function hash(path:string){
  const h=createHash('sha256'),b=Buffer.alloc(65536),fd=openSync(path,'r');
  try{for(let at=0;;){const n=readSync(fd,b,0,b.length,at);if(!n)break;h.update(b.subarray(0,n));at+=n;}return h.digest('hex');}
  finally{closeSync(fd);}
}
function group(path:string){
  return Object.fromEntries(['memory.max','memory.swap.max','memory.oom.group','pids.max','cgroup.procs',
    'memory.current','memory.peak','memory.events','memory.events.local','memory.stat'].map(n=>[n,readFileSync(join(path,n),'utf8')]));
}
function proc(){
  return{pid:process.pid,startIdentity:readFileSync('/proc/self/stat','utf8'),maps:readFileSync('/proc/self/maps','utf8'),
    status:readFileSync('/proc/self/status','utf8'),limits:readFileSync('/proc/self/limits','utf8'),
    cgroup:readFileSync('/proc/self/cgroup','utf8'),fds:readdirSync('/proc/self/fd')};
}
async function main(){
  const root=process.argv[2],name=process.argv[3]??'normal';
  assert.equal(process.version,'v26.13.0');
  assert.equal(hash('/proc/self/exe'),'adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0');
  const m=JSON.parse(readFileSync(join(out,'build/manifest.json'),'utf8'));
  for(const a of [...Object.values(m.artifacts),m.a26.owner,m.a26.shim] as {path:string;sha256:string}[])
    assert.equal(hash(a.path),a.sha256);
  const native=createRequire(import.meta.url)(m.a26.owner.path) as {bound(owner:string,root:string):unknown;exactAS():unknown};
  assert.equal(readFileSync(join(root,'owner/cgroup.procs'),'utf8').trim(),String(process.pid));
  const limits=native.bound(join(root,'owner'),root),addressProbe=native.exactAS(),ownerStart=proc();
  writeFileSync(join(out,`${name}-owner-bootstrap.json`),json({limits,addressProbe,ownerStart,group:group(join(root,'owner')),root:group(root)})+'\n');
  const evidence=await withV2OwnershipFixture(m.artifacts.lease.path,async binding=>{
    const seed=startV2OwnershipFixtureWorker({mode:'seed',binding,timeout:100});
    const seedExit=once(seed,'close');const [ready]=await once(seed,'message');
    assert.equal((ready as {held?:string}).held,'seed');seed.kill('SIGKILL');await seedExit;
    const files=['','-wal','-shm'].map(s=>join(binding.root,'catalog.sqlite'+s)),before=files.map(hash);
    let result:unknown,refusal:unknown,recovery:unknown,writerEvidence:unknown;
    if(name==='enospc')process.env.RAHAL_A26_RESERVATION_RACE='1';
    try{
      const pending=inspectV2A24OwnershipFixture(binding,A24_FIXTURE_POLICY,{
        manifest:m as A24Manifest,parentCgroup:root,fault:['normal','enospc','writer-contention'].includes(name)?'none':name});
      // Retain the real pending result while the supported fresh initializer
      // attempts the same repository lease. Never substitute another copier.
      void pending.catch(()=>{});
      if(name==='writer-contention'){
        const writer=startV2OwnershipFixtureWorker({mode:'seed',binding,timeout:0});
        const writerStart=readFileSync(`/proc/${writer.pid}/stat`,'utf8'),exit=once(writer,'close');
        const [message]=await once(writer,'message');
        assert.equal((message as {error?:string}).error,'LEASE_TIMEOUT','must stop before source open/SQLite');
        const [code]=await exit;assert.equal(code,1);
        assert.deepEqual(files.map(hash),before);
        writerEvidence={blocked:{pid:writer.pid,startIdentity:writerStart,message,code,sourceHashesUnchanged:true},
          scope:'actual retained fresh-initializer lease contention during pending inspection, not every supported writer'};
      }
      result=await pending;
      assert.ok(name==='normal'||name==='writer-contention','negative must refuse');
      const r=result as {preserved:boolean;scratchCleaned:boolean;report:{comparison:{status:string}}};
      assert.equal(r.report.comparison.status,'BASELINE_MATCH');assert.equal(r.preserved,true);assert.equal(r.scratchCleaned,true);
    }catch(e){
      if(name==='normal'||name==='writer-contention')throw e;
      const r=e as Error&{audit?:unknown;ownerCleanup?:{leaseReleased?:boolean}};
      if(name==='enospc'){
        assert.match(String(e),/A23_RESERVE_FAILED/,'must reach real retained NAPI reservation');
        assert.equal(r.audit,undefined,'no inspector or guardian before reservation completes');
        delete process.env.RAHAL_A26_RESERVATION_RACE;
      }else{
        assert.ok(r.audit,'actual native guardian cleanup required');
        assert.equal(r.ownerCleanup?.leaseReleased,true,'actual owner release proof required');
        const audit=r.audit as {stderr:string;final:{waitStatus:number;workerMemory:Record<string,string>;supervisorMemory:Record<string,string>}};
        const events=(which:'workerMemory'|'supervisorMemory')=>Object.fromEntries(
          audit.final[which]['memory.events.local'].trim().split('\n').map(l=>l.split(' ').map((v,i)=>i?Number(v):v)));
        if(name==='oom')assert.ok(Number(events('workerMemory').oom)>0,'must reach Worker cgroup OOM');
        if(name==='supervisor-oom')assert.ok(Number(events('supervisorMemory').oom)>0,'must reach Supervisor cgroup OOM');
        if(name==='timeout')assert.match(audit.stderr,/A24_WORKER_TIMEOUT/);
        if(name==='truncated')assert.match(audit.stderr,/A24_FRAME_TRUNCATED/);
        if(name==='trailing')assert.match(audit.stderr,/A24_RECEIVER_OVERRUN/);
        if(name==='lost-supervisor')assert.equal(audit.final.waitStatus,9);
      }
      refusal={message:String(e),audit:r.audit,ownerCleanup:r.ownerCleanup};
    }
    assert.deepEqual(files.map(hash),before);
    const exclusive=startV2OwnershipFixtureWorker({mode:'exclusive',binding,timeout:100});
    const exited=once(exclusive,'close');const [held]=await once(exclusive,'message');
    assert.equal((held as {held?:string}).held,'exclusive');exclusive.send('close');const [code]=await exited;assert.equal(code,0);
    if(name==='enospc'){
      recovery=await inspectV2A24OwnershipFixture(binding,A24_FIXTURE_POLICY,{manifest:m as A24Manifest,parentCgroup:root});
      const r=recovery as {report:{comparison:{status:string}}};
      assert.equal(r.report.comparison.status,'BASELINE_MATCH');
      assert.deepEqual(files.map(hash),before);
    }
    if(name==='writer-contention'){
      const writer=startV2OwnershipFixtureWorker({mode:'seed',binding,timeout:0}),exit=once(writer,'close');
      const [message]=await once(writer,'message'),[code]=await exit;
      assert.match((message as {error:string}).error,/EEXIST/,'after release must cross lease but refuse reinitialization');
      assert.equal(code,1);assert.deepEqual(files.map(hash),before);
      writerEvidence={...writerEvidence as object,afterRelease:{pid:writer.pid,message,code,
        crossedLeaseBeforeFreshOnlyRefusal:true,performedSqliteWrite:false}};
    }
    return{result,refusal,recovery,writerEvidence,sourceRoot:binding.root,sourceHashes:before,sourceUnchanged:true,exclusiveReacquired:true};
  });
  const receipt={case:name,scope:'ACTUAL_RETAINED_A24_OWNER_AND_BUNDLE_WITH_A26_NATIVE_GUARDIAN_WRAPPER',
    limits,addressProbe,ownerStart,ownerFinal:proc(),ownerGroup:group(join(root,'owner')),guardianGroup:group(join(root,'guardian')),rootGroup:group(root),
    code:{owner:m.inputs[join(p,'storeOwnership.node.ts')],bundle:m.artifacts.bundle,guardian:m.artifacts.guardian,retainedGuardian:m.a26.retainedA24Guardian},
    ...evidence,R4:'REFUSED',U2:'OPEN',applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',accounting:{complete:false}};
  writeFileSync(join(out,`${name}.json`),json(receipt)+'\n');
  console.log(json({case:name,actualPath:true,sourceUnchanged:true,exclusiveReacquired:true,R4:'REFUSED'}));
}
main().catch(e=>{
  writeFileSync(join(out,`failed-${process.argv[3]??'normal'}.json`),json({error:String(e),stack:e.stack,details:e})+'\n');
  console.error(e);process.exitCode=1;
});
