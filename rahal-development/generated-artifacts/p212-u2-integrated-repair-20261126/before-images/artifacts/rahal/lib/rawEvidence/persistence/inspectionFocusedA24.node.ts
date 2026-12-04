/** Explicit one-case driver; never launches comprehensive qualification. */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
import { readFileSync,writeFileSync } from 'node:fs';
import { dirname,join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { withV2OwnershipFixture,startV2OwnershipFixtureWorker,inspectV2A24OwnershipFixture } from './storeOwnership.node.ts';
import { A24_FIXTURE_POLICY } from './inspectionFixturePolicyA24.node.ts';
import type { A24Manifest } from './inspectionSupervisorA24.node.ts';
const root=dirname(fileURLToPath(import.meta.url)),artifacts=join(root,'native-artifacts/a24');
const json=(v:unknown)=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?x.toString():x);
const sha=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex');
async function main(){
  assert.equal(process.version,'v26.13.0');
  assert.equal(sha('/proc/self/exe'),'adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0');
  const name=process.argv[2]??'normal';
  assert.ok(['normal','probes','nonzero','timeout','truncated','trailing','oom','supervisor-oom','lost-supervisor',
    'artifact-mutation','artifact-replacement'].includes(name));
  const manifest=JSON.parse(readFileSync(join(artifacts,'build/manifest.json'),'utf8'))as A24Manifest;
  const result=await withV2OwnershipFixture(manifest.artifacts.lease.path,async binding=>{
    const start=async(mode:'seed'|'exclusive')=>{
      const child=startV2OwnershipFixtureWorker({mode,binding,timeout:100});
      const timeout=setTimeout(()=>child.kill('SIGKILL'),5000);
      const [message]=await once(child,'message');clearTimeout(timeout);
      assert.equal((message as{held?:string}).held,mode);return child;
    };
    const seed=await start('seed'),closed=once(seed,'close');seed.kill('SIGKILL');await closed;
    const files=['catalog.sqlite','catalog.sqlite-wal','catalog.sqlite-shm'].map(n=>join(binding.root,n));
    const before=files.map(sha);let outcome:unknown;
    try{
      const inspected=await inspectV2A24OwnershipFixture(binding,A24_FIXTURE_POLICY,{manifest,fault:name==='normal'?'none':name});
      assert.ok(name==='normal'||name==='probes','NEGATIVE_MUST_REFUSE');
      assert.equal(inspected.preserved,true);assert.equal(inspected.scratchCleaned,true);
      outcome={case:name,kind:'SYNTHETIC_BASELINE_MATCH',inspection:inspected};
    }catch(error){
      if(name==='normal'||name==='probes')throw error;
      const e=error as Error&{audit?:unknown;ownerCleanup?:Record<string,unknown>};
      assert.ok(e.audit,'actual guardian receipt required');
      assert.equal(e.ownerCleanup?.sourceVerified,true);assert.equal(e.ownerCleanup?.leaseReleased,true);
      outcome={case:name,kind:'EXPECTED_REFUSAL',error:String(error),guardian:e.audit,ownerCleanup:e.ownerCleanup};
    }
    assert.deepEqual(files.map(sha),before);
    const recovery=name==='nonzero'?await inspectV2A24OwnershipFixture(binding,A24_FIXTURE_POLICY,{manifest}):undefined;
    if(recovery){assert.equal(recovery.report.comparison&&
      (recovery.report.comparison as Record<string,unknown>).status,'BASELINE_MATCH');assert.deepEqual(files.map(sha),before);}
    const exclusive=await start('exclusive'),done=once(exclusive,'close');exclusive.send('close');
    const [code]=await done;assert.equal(code,0);
    return {outcome,recovery,sourceUnchanged:true,exclusiveReacquired:true,nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',accounting:{complete:false}};
  });
  writeFileSync(join(artifacts,`receipts/${name}.json`),json(result)+'\n',{mode:0o600});
  console.log(json({case:name,commandExit:0,receipt:join(artifacts,`receipts/${name}.json`),nativeMaterialization:'REFUSED'}));
}
main().catch(e=>{writeFileSync(join(artifacts,`receipts/failed-${process.argv[2]??'normal'}.json`),json({error:String(e),stack:(e as Error).stack,details:e})+'\n');console.error(e);process.exitCode=1;});
