/** Executes only the separate immutable mapping probe, never a catalog claim. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync,writeFileSync,statSync,mkdirSync,openSync,closeSync,readSync,fstatSync } from 'node:fs';
import { dirname,join,resolve } from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import { withV2OwnershipFixture,startV2OwnershipFixtureWorker,inspectV2A24OwnershipFixture } from './storeOwnership.node.ts';
import { A24_FIXTURE_POLICY } from './inspectionFixturePolicyA24.node.ts';
import type { A24Manifest } from './inspectionSupervisorA24.node.ts';
import { captureA25LiveFiles } from './inspectionInventoryA25.node.ts';
const p=dirname(fileURLToPath(import.meta.url)),out=join(p,'native-artifacts/a25/mapping-build');
const json=(v:unknown)=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?x.toString():x);
function hash(path:string){const fd=openSync(path,'r'),h=createHash('sha256'),b=Buffer.alloc(65536);
  try{for(let at=0;;){const n=readSync(fd,b,0,b.length,at);if(!n)break;h.update(b.subarray(0,n));at+=n;}return h.digest('hex');}finally{closeSync(fd);}}
async function main(){
  assert.equal(process.version,'v26.13.0');assert.equal(hash('/proc/self/exe'),'0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b');
  mkdirSync(out,{recursive:true,mode:0o700});
  const m=JSON.parse(readFileSync(join(p,'native-artifacts/a24/build/manifest.json'),'utf8'))as any;
  for(const file of [...Object.values(m.artifacts),...m.resolvedDependencyFiles] as any[])assert.equal(hash(file.path),file.sha256);
  const {build}=await import(pathToFileURL(resolve('node_modules/.pnpm/esbuild@0.27.3/node_modules/esbuild/lib/main.js')).href);
  const bundle=join(out,'mapping-probe.cjs');
  const built=await build({entryPoints:[join(p,'inspectionMappingProbeA25.node.ts')],bundle:true,platform:'node',format:'cjs',
    target:'node26',outfile:bundle,metafile:true,
    define:{A25_LEASE_PATH:JSON.stringify(m.artifacts.lease.path),A25_LEASE_SHA:JSON.stringify(m.artifacts.lease.sha256)}});
  m.artifacts.bundle={path:bundle,bytes:statSync(bundle).size,sha256:hash(bundle)};
  for(const path of [fileURLToPath(import.meta.url),...Object.keys(built.metafile.inputs).map(path=>resolve(path))]){
    m.inputs[path]={bytes:statSync(path).size,sha256:hash(path)};
  }
  m.stage='RUNTIME_MAPPING_PROBE_A25';m.acceptedObservation=false;
  writeFileSync(join(out,'manifest.json'),json(m)+'\n');
  const result=await withV2OwnershipFixture(m.artifacts.lease.path,async binding=>{
    const seed=startV2OwnershipFixtureWorker({mode:'seed',binding,timeout:100});
    const [ready]=await once(seed,'message');assert.equal((ready as any).held,'seed');
    const seedMaps=readFileSync(`/proc/${seed.pid}/maps`,'utf8');
    const sourceMetadata=['catalog.sqlite','catalog.sqlite-wal','catalog.sqlite-shm'].map(name=>{
      const canonical=join(binding.root,name),fd=openSync(canonical,'r'),s=fstatSync(fd);closeSync(fd);
      return{canonical,device:s.dev,inode:s.ino,bytes:s.size,rounded:Math.ceil(s.size/4096)*4096,sha256:hash(canonical),
        class:'DISPOSABLE_SYNTHETIC_SOURCE_DATA',firstCharge:'Seed in recorded source-owner parent cgroup; not dedicated per-run qualified'};
    });
    const dead=once(seed,'close');seed.kill('SIGKILL');await dead;
    const files=['catalog.sqlite','catalog.sqlite-wal','catalog.sqlite-shm'].map(n=>join(binding.root,n)),before=files.map(hash);
    const measured=await inspectV2A24OwnershipFixture(binding,A24_FIXTURE_POLICY,{manifest:m as A24Manifest});
    const r=measured.report as any;assert.equal(r.stage,'RUNTIME_MAPPING_PROBE_A25');assert.equal(r.acceptedObservation,false);
    assert.equal(r.worker.acceptedObservation,false);assert.deepEqual(files.map(hash),before);
    for(const [role,value]of Object.entries(r.artifacts)as [string,any][]){
      assert.equal(value.sha256,m.artifacts[role].sha256);assert.equal(value.bytes,m.artifacts[role].bytes);
      assert.deepEqual(value,r.worker.artifacts[role]);
    }
    const receipt={stage:'RUNTIME_MAPPING_PROBE_A25',measured,sourceMetadata,seed:{pid:seed.pid,maps:seedMaps},
      liveFileBindings:captureA25LiveFiles([seedMaps,r.process.maps,r.worker.process.maps,r.guardian.maps,readFileSync('/proc/self/maps','utf8')]),
      sourceOwner:{pid:process.pid,maps:readFileSync('/proc/self/maps','utf8'),
        status:readFileSync('/proc/self/status','utf8'),membership:readFileSync('/proc/self/cgroup','utf8'),
        finiteDedicatedOwnerDomain:false},
      completeNewSharedExtent:Object.values(r.artifacts).reduce((n:number,v:any)=>n+v.rounded,0),
      sourceUnchanged:true,scratchDeleted:measured.scratchCleaned,acceptedObservation:false,
      caveat:'Probe is not U2 catalog inspection; original Node owner/native guardian resource integration remains unqualified'};
    return receipt;
  });
  writeFileSync(join(p,'native-artifacts/a25/mapping-probe.json'),json(result)+'\n');
  console.log(json({mappingProbe:'PASSED',acceptedObservation:false,newSealedExtent:result.completeNewSharedExtent,R4:'REFUSED'}));
}
main().catch(e=>{writeFileSync(join(p,'native-artifacts/a25/mapping-probe-failure.json'),json({error:String(e),stack:e.stack,details:e})+'\n');console.error(e);process.exitCode=1;});
