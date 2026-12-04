/** Static caller contract checks, not actor execution or lifecycle acceptance. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {allocationReachability} from './allocation-reachability.mjs';
const P='artifacts/rahal/lib/rawEvidence/persistence/';
const read=n=>fs.readFileSync(P+n,'utf8');
function order(text,...needles){
 let at=-1;
 for(const needle of needles){
  const next=text.indexOf(needle,at+1);assert.ok(next>at,'missing/out-of-order '+needle);at=next;
 }
}
test('named and temporary actual Guardian producers share finalization before output custody',()=>{
 const s=read('inspectionGuardianA27.node.c');
 const start=s.indexOf('static int engine_created402('),named=s.indexOf('static int engine_native_create402(',start);
 const temp=s.indexOf('static int engine_native_temp420(',named),end=s.indexOf('static R39Extent',temp);
 const finalize=s.slice(start,named);
 order(finalize,'R402_MATERIALIZED','fsync(o->fd)','r40_local_identity','R402_SYNC_COMMITTED','r405_pool_adopt_object413');
 order(finalize,'o->state=R39_QUARANTINED','r39_quarantine','R402_QUARANTINED');
 for(const section of [s.slice(named,temp),s.slice(temp,end)])
  order(section,'r422_plan(','&created','r422_cancel_unissued()','engine_created402(created)','*out=created');
});
test('actual DELETE integrates pool invalidation and exact metadata retirement without terminal release',()=>{
 const s=read('guardianServiceA415.node.h');
 const body=s.slice(s.indexOf('static int r420_delete_physical'),s.indexOf('static int r415_physical'));
 order(body,'r420_delete_references','r420_local_release_ticket','pool->fd=-1','r422_retired(&local40,o)','r->closed=1');
 assert.ok(!body.includes('r39_destroyed('));
 order(body,'if(!r422_retired','o->state=R39_QUARANTINED','r39_quarantine');
});
test('actual metadata checkpoint binds physical backing before the durable callback',()=>{
 const s=read('metadataLifecycleWave2.node.h');
 const body=s.slice(s.indexOf('static int r422_checkpoint_with'),s.indexOf('static int r422_checkpoint(R40Local *l'));
 order(body,'r422_object_matches','r422_physical_relation','if(!durable(l,o,phase)');
 assert.ok(body.includes('r39_quarantine'));
 const cold=s.slice(s.indexOf('static int r422_recover_inventory'));
 for(const term of ['s->accepted.reservation==s->reservation','s->accepted.object==s->object',
  'o->bytes[R39_MEMORY][c]','s->state=R422_META_QUARANTINED','s->referenceUnknown=1'])
  assert.ok(cold.includes(term),term);
});
test('actual copy and reused extent publication quarantine before reporting a checkpoint success',()=>{
 const s=read('inspectionGuardianA27.node.c');
 const copy=s.slice(s.indexOf('static int engine_copy_intent402'),s.indexOf('static int engine_file_reserve39'));
 order(copy,'!local40.durable','r405_storage_transition','R402_SYNC_COMMITTED',
  'o->state=R39_QUARANTINED','r39_quarantine');
 const start=s.indexOf('static int engine_file_reserve39');
 const extent=s.slice(start,s.indexOf('static int engine_clear39',start));
 order(extent,'if(native)return 0','!local40.durable','native->state=R39_QUARANTINED','dprintf');
});
test('trusted session consumes preflight before native verification, and retains the Store refusal',()=>{
 const s=read('productionInspectionSession.node.ts');
 const body=s.slice(s.indexOf('export function prepareProductionInspection'));
 order(body,"state.phase='PREFLIGHT_RUNNING'",'current(state)','productionPreflightR4',
  "state.phase='GUARDIAN_CONTROL_CHECKED'",'requireWholeInspectionMaterialization29');
 assert.ok(read('privateConnectionA29.node.ts').includes('V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED'));
 assert.ok(read('storeOwnership.node.ts').includes('Node-only V2 ownership qualification'));
});
test('N-API authorizer result checks status before returning a native value',()=>{
 const s=read('connectionHostA29.node.c');
 order(s,'if(napi_create_int32(env,yes?0:1,&result)!=napi_ok)',
  'return refusal(env,"AUTHORIZATION_RESULT_UNCERTAIN")','return result;');
 assert.ok(s.includes('TRUSTED_CORE_CAPABILITY_ISSUER_DISABLED'));
});
test('only the four exactly reviewed build expressions receive a non-admitting disposition',()=>{
 for(const file of ['buildA28.node.mjs','buildA29.node.mjs','inspectionBuildA24.node.mjs','inspectionMappingA25.node.ts']){
  const name=P+file,s=read(file),r=allocationReachability({[name]:'current-source-hash'},()=>s);
  const reviewed=r.unresolved.find(e=>e.semanticReview);
  assert.ok(reviewed,file);assert.equal(reviewed.semanticReview.admissible,false);
  assert.equal(reviewed.semanticReview.multiplicityMaximum,null);
  const changed=s.replaceAll('esbuild@0.27.3','unapproved@1.0.0');
  assert.ok(allocationReachability({[name]:'changed-source-hash'},()=>changed).unresolved.every(e=>!e.semanticReview));
 }
});
