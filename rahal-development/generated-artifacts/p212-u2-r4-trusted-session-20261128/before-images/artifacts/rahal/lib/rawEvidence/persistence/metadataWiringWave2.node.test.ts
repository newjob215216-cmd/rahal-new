// Static production-wiring assertions, not runtime or native acceptance.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const load=(f:string)=>readFileSync(new URL(f,import.meta.url),'utf8');
const guardian=load('inspectionGuardianA27.node.c');
const ledger=load('resourceAdmissionA39.node.h');
const shm=load('guardianSharedA420.node.h');
const local=load('localStorageA40.node.h');
const metadata=load('metadataLifecycleWave2.node.h');
const envelope=load('resourceEnvelopeA40.node.h');
const accepted=load('journalCheckpointWave3.node.h');
const marker=load('markerLifecycleWave3.node.h');
const base=load('bootstrapJournalA403.node.h');
const broker=load('inspectionBrokerA27.node.h');
const controller=load('lifecycleControllerWave4.node.h');
const prelease=load('preleaseWave4.node.h');
const recoveryHandoff=load('recoveryHandoffWave4.node.h');
const lease=load('inspectionLeaseA27.node.c');
function order(text:string,...parts:string[]){
 let at=-1;
 for(const part of parts){const next=text.indexOf(part,at+1);
  assert.ok(next>at,`Missing or out-of-order production statement: ${part}`);at=next;}
}
test('actual Guardian arms metadata before both file creation producers',()=>{
 const file=guardian.slice(guardian.indexOf('static int engine_native_create402(const A27Message *m'));
 order(file,'r422_plan(&local40,m->index','r40_local_create(','r422_cancel_unissued()');
 const temp=guardian.slice(guardian.indexOf('static int engine_native_temp420(unsigned kind'));
 order(temp,'r422_plan(&local40,R39_SQLITE_TEMP','r420_local_create_kind(','r422_cancel_unissued()');
 order(local,'r39_reserve(l->issuer,object,epoch,request,&id)','l->durable(l,o,R402_INTENT)',
  'o->fd=openat(');
 order(ledger,'r39_lifecycle->reserve(l,index,&next)','l->obligations[index]=next');
});
test('same metadata authority wraps the real bound namespace journal',()=>{
 order(guardian,'r403_namespace_bind(&local40,&bootstrap403)','r422_bind(&local40)');
 order(metadata,'metadata_pool422.namespaceDurable=l->durable','l->durable=r422_checkpoint');
 order(metadata,'static int r422_checkpoint_with','if(!durable(l,o,phase)',
  '!r423_matches(','s->accepted=r423_accepted;s->checkpoint=r423_accepted.sequence');
 assert.ok(!metadata.includes('s->checkpoint=metadata_pool422.sequence'));
 order(base,'static inline int r403_namespace_commit','l->journalSequence=b->sequence',
  'r423_accept(l,o,requested,phase,b->sequence,b->references.sequence');
});
test('SHM reserves before memfd and settles only after identity and journal',()=>{
 order(shm,'r422_plan(&local40,R39_SHM','r39_reserve(&engine39,generation',
  'r415_journal(r->object,R402_SYNC_COMMITTED)','syscall(SYS_memfd_create');
 order(shm,'if(!r420_shared_identity(b)','!r415_journal(r->object,R402_SYNC_COMMITTED)',
  '!r422_anonymous_settled(');
 order(shm,'int fd=b->fd;b->fd=-1','if(close(fd))','b->record.descriptorClosed=1',
  'if(!r415_journal(r->object,R402_SYNC_COMMITTED)','!r422_anonymous_retired(');
 assert.equal((shm.match(/close\(fd\)/g)??[]).length,1);
});
test('recovery adds quarantined metadata inventory only after maintained decoding',()=>{
 order(base,'static inline int r403_recover_readonly','r403_recovery_observer(NULL,NULL)',
  'r403_recover_base_raw(b,&base)','r418_reference_recover(b,base)',
  'r403_recovery_observer(base,ref)','r416_inventory_quarantine(&base->ledger');
 assert.ok(!guardian.includes('r422_recover_inventory(inventory)')&&
  !guardian.includes('r422_recover_inventory(recovered)'));
 const recovery=metadata.slice(metadata.indexOf('static int r422_recover_inventory'));
 assert.ok(recovery.includes('.dimensionEvidence=0'));
 assert.ok(recovery.includes('p->state=R422_META_QUARANTINED'));
 assert.ok(!recovery.includes('r39_init(')&&!recovery.includes('r39_destroyed('));
});
test('runtime local retirement is distinct from startup cleanliness and terminal release',()=>{
 const runtime=guardian.slice(guardian.indexOf('static int release_proved'),
  guardian.indexOf('static void phase_event(const char *name){'));
 assert.ok(!runtime.includes('if(!engine_clear39())'));
 order(runtime,'source_proof()','r424_begin(','source[n]=-1','munmap(',
  'r423_control_retire(R40_LOCAL_SLOTS-2)','r424_local_done(',
  'r424_refusal_create()','r424_refusal_same()','r403_slot_same(&bootstrap403,0)',
  'r418_slot_same(&bootstrap403,0)','r424_marker_begin(',
  'r423_control_retire(R40_LOCAL_SLOTS-1)','r424_marker_done(',
  'r424_predestroy_allowed(','r424_destroy_one(','r424_final_allowed(','lock=-1');
 assert.ok(controller.includes('!terminal_authority424')&&
  controller.includes('!r424_provider_released(p)')&&
  controller.includes('l->obligations[i].state!=R39_DESTROYED'));
 order(controller,'static int r424_destroy_one','r424_predestroy_allowed(',
  's->state!=R422_META_LOCAL_RETIRED','r422_terminal_eligible(',
  's->accepted.index>=R40_LOCAL_SLOTS','strcmp(hash,s->accepted.objectHash)','return r39_destroyed(');
 assert.ok(guardian.includes('if(bootstrap403.phase)return 0;'));
});
test('prelease permission cannot authorize an Owner marker or invent capacity',()=>{
 order(lease,'SO_PEERCRED','peer.pid!=getppid()','A27Message preparation=',
  'exchange(&preparation,NULL,0)','napi_value value=acquire(e,i)','A27Message m={.type=A27_HELLO');
 assert.ok(!lease.includes('a27_marker(')&&!lease.includes('prelease_verifier403'));
 assert.ok(lease.includes('n||!r424_prelease_reply(message,&reply)'));
 assert.ok(prelease.includes('reply->error34==R424_PRELEASE_READ_ONLY'));
 order(guardian,'r424_prelease_shape(&m,owner','reply.error34=R424_PRELEASE_READ_ONLY',
  'a424-prelease-existing-lock-handoff','a424-correlated-source-handoff');
 const acquire=load('storeLease.node.c').split('static napi_value acquire')[1]
  .split('static lease *handle')[0];
 assert.ok(!acquire.includes('O_CREAT')&&!acquire.includes('write('));
});
test('raw recovery keeps pair hashes and dimensions before normalization, not live capabilities',()=>{
 order(recoveryHandoff,'r424_recovery_pair(im,ref)','r422_recover_inventory(im)',
  'recovery424=(R424RecoveryEvidence)','s->accepted.referenceSequence!=ref->sequence','s->fd=-1');
 assert.ok(recoveryHandoff.includes('a24sha_final(&h,hash)')&&
  recoveryHandoff.includes('r418_reference_matches_base(ref,im)'));
 assert.ok(!recoveryHandoff.includes('r39_init(')&&!recoveryHandoff.includes('r39_destroyed('));
 assert.ok(!recoveryHandoff.includes('open(')&&!recoveryHandoff.includes('close('));
});
test('resource requests independently evaluate complete source policy before issuer mutation',()=>{
 const request=envelope.slice(envelope.indexOf('static inline int r40_reserve_request'));
 order(request,'r40_evaluate(m,&evaluated)','l->byCategory[d][c]>maximum[d][c]-request[d][c]',
  'return r39_reserve(');
 const term=envelope.slice(envelope.indexOf('static inline int r40_reserve(R39Ledger'));
 order(term,'r40_evaluate(m,&evaluated)','int rc=r39_reserve(');
 assert.ok(metadata.includes('out->metadata')&&metadata.includes('out->inodes')&&metadata.includes('out->entries'));
});
test('terminal authority is private, reference-aware and cannot free quarantined charges',()=>{
 order(ledger,'if(!o||o->state!=R39_HELD)return R39_BAD_STATE;',
  'r39_lifecycle->terminal(l,o)','o->state=R39_DESTROYED');
 const terminal=metadata.slice(metadata.indexOf('static int r422_terminal_eligible'),
  metadata.indexOf('static const R39Lifecycle'));
 assert.ok(terminal.includes('R422_META_LOCAL_RETIRED')&&terminal.includes('R40_PROVIDER_RELEASED')&&
  terminal.includes('p->terminal(s)!=R40_REFS_NONE'));
 assert.ok(!metadata.includes('close(')&&!metadata.includes('unlink('));
});
test('durable Source refusal is independently charged before marker removal, never deleted here',()=>{
 order(marker,'static int r424_refusal_create','r423_control_reserve(R40_LOCAL_SLOTS-3',
  'o->fd=openat(','R402_OBJECT_CREATED','write(o->fd,&state','fsync(o->fd)','fsync(l->root)',
  'R402_MATERIALIZED','R402_SYNC_COMMITTED');
 assert.ok(lease.includes('fstatat(root,R424_REFUSAL'));
 assert.ok(guardian.includes('fstatat(root,R424_REFUSAL'));
 assert.ok(guardian.includes('fd=openat(root,R424_REFUSAL'));
 assert.ok(!guardian.includes('unlinkat(root,R424_REFUSAL')&&!marker.includes('unlinkat(l->root,R424_REFUSAL'));
 assert.ok(base.includes('for(unsigned i=R40_LOCAL_SLOTS-3;'));
});
test('authenticated release witness cannot be substituted by a state or verifier pointer',()=>{
 const provider=load('providerReservationA40.node.h');
 order(provider,'static inline int r40_provider_release','!p->verify(canonical,signature',
  'provider_release424=(R424ProviderRelease)','p->state=R40_PROVIDER_RELEASED');
 assert.ok(provider.includes('w->owner==p')&&provider.includes('p->verify==w->verifier'));
 assert.ok(provider.includes('memcmp(&w->reservation,&p->reservation'));
 assert.ok(metadata.includes('!r424_provider_released(&provider40)'));
 assert.ok(!guardian.includes('terminal_authority424=')&&!guardian.includes('provider40.verify='));
});
test('settlement refusal cannot enter ordinary cleanup, canonical destruction or slot reuse',()=>{
 const terminal=metadata.slice(metadata.indexOf('static int r422_terminal_eligible'),
  metadata.indexOf('static int r422_terminal_hook'));
 order(terminal,'r422_dynamic_slot(l,held->id)','if(r424_refusal_metadata(s))return R39_BAD_STATE');
 const checkpoints=metadata.slice(metadata.indexOf('static int r422_checkpoint_with'));
 order(checkpoints,'r424_refusal_metadata(s)&&phase>=R402_CLEANUP_INTENT',
  'if(!durable(l,o,phase)');
 order(marker,'static int r423_control_reserve','r424_refusal_unsettled()',
  'r422_plan(l,R39_RECOVERY');
 const physical=marker.slice(marker.indexOf('static int r424_refusal_same'));
 order(physical,'r424_refusal_bound(l,&bootstrap403)','fstat(o->fd','pread(o->fd',
  'r40_local_identity(l,o)','r424_refusal_bound(l,&bootstrap403)');
});
test('ordinary journals retain RESERVED admission and reject invented terminal phases',()=>{
 const provider=load('providerReservationA40.node.h');
 assert.ok(base.includes('p->state==R40_PROVIDER_RESERVED'));
 assert.ok(base.includes('!r403_metadata_valid(b)||!r403_provider_valid(b)'));
 assert.ok(base.includes('phase==R402_PROVIDER_RELEASED||phase==R402_FINAL_RELEASED'));
 const metadataAuthority=load('localMetadataA422.node.h');
 assert.ok(metadataAuthority.includes('provider40.state==R40_PROVIDER_RESERVED'));
 assert.ok(metadataAuthority.includes('!r422_metadata_verify(receipt'));
 assert.ok(provider.includes('static R424ProviderRelease provider_release424'));
});
test('RecoveryMetadata marker is admitted and journaled before its own physical effects',()=>{
 order(marker,'static int r423_control_reserve','r422_plan(l,R39_RECOVERY',
  'r39_reserve(&engine39','l->durable(l,o,R402_INTENT)');
 order(marker,'static int r423_marker_write','r423_control_reserve(R40_LOCAL_SLOTS-1',
  'o->fd=openat(','R402_OBJECT_CREATED','renameat(','R402_MATERIALIZED','R402_SYNC_COMMITTED');
 order(guardian,'state.baseline=1','engine_admit39()&&r423_control_bind()',
  'a27_marker_writer=r423_marker_write','a27_marker(root,&state)','r423_baseline_create(&state)');
 assert.ok(!broker.slice(broker.indexOf('static inline int a27_marker('),
  broker.indexOf('static inline int a27_journal_absent')).includes('openat('));
});
test('sealed baseline and retirement retain exact control reservations',()=>{
 order(marker,'static int r423_baseline_create','r423_control_reserve(R40_LOCAL_SLOTS-2',
  'o->fd=memfd_create','R402_OBJECT_CREATED','F_ADD_SEALS','R402_SYNC_COMMITTED');
 order(marker,'static int r423_control_retire','R402_CLEANUP_INTENT','o->fd=-1','if(close(fd))',
  'unlinkat(','R402_LOCAL_RELEASED');
 assert.ok(!marker.includes('r39_destroyed('));
});
test('SHM binds accepted reference content and independent sequences',()=>{
 order(shm,'static int r423_shared_checkpoint','r423_accepted.referenceSequence',
  'memcmp(record,&b->record','a24sha_final(&hash,out->objectHash)');
 assert.ok(shm.includes('r423_accepted.reservation!=record->mainReservation'));
 assert.ok(accepted.includes('a->requested!=requested')&&accepted.includes('strcmp(hash,a->objectHash)'));
});
test('recovery dimensions need exact accepted journal and object identity',()=>{
 const recovery=metadata.slice(metadata.indexOf('static int r422_recover_inventory'));
 order(recovery,'s->accepted.sequence==im->sequence','strcmp(s->accepted.baseHash,im->sha)',
  'r423_object_hash(object,hash)','s->knownDimensions=known');
 assert.ok(recovery.includes('if(known!=15)s->dimensionEvidence=0'));
 assert.ok(base.includes('im->objects[i]=*o;im->phases[i]=b->sourceControls->phases[i]'));
});
console.log('STATIC_WIRING_INPUT_SHA256',createHash('sha256')
 .update(guardian).update(ledger).update(shm).update(local).update(metadata).update(envelope)
 .update(accepted).update(marker).update(base).update(broker)
 .update(controller).update(prelease).update(recoveryHandoff).update(lease).digest('hex'));
test('F01 actual bootstrap consumer separates ceilings from physical authority',()=>{
 const provision=base.slice(base.indexOf('static inline int r403_bootstrap_provision('),
  base.indexOf('static inline int r403_namespace_commit('));
 order(provision,'authority->reserve(storage,required','!r403_metadata_valid(b)',
  '!r403_bootstrap_quantities(required,&b->metadata)','authority->consume(',
  '!r403_provider_valid(b)','p->bytes<q->bytes','fcntl(storage,F_DUPFD_CLOEXEC');
 const quantities=base.slice(base.indexOf('static inline int r403_bootstrap_quantities('),
  base.indexOf('/* Plan before effects.'));
 assert.ok(quantities.includes('c<10')&&quantities.includes('q->bytes<required[c].bytes')&&
  quantities.includes('q->inodes<required[c].inodes')&&quantities.includes('q->entries<required[c].entries'));
 assert.ok(!quantities.includes('r39_reserve(')&&!quantities.includes('openat('));
 assert.ok(!quantities.includes('c!=R39_CLEANUP_JOURNAL'));
 assert.ok(quantities.includes('R39_CLEANUP_JOURNAL].metadata')&&
  quantities.includes('R39_SCRATCH].metadata'));
});
test('F01 actual bootstrap objects and pre-effect reservation bounds are unchanged',()=>{
 const allocator=load('localMetadataA422.node.h');
 const reserve=allocator.slice(allocator.indexOf('static int r422_metadata_reserve('),
  allocator.indexOf('static int r422_metadata_consume('));
 order(reserve,'!r422_provider_ready(epoch)','r422_metadata_quantities(required',
  'for(unsigned i=0;i<5;i++)','s->inodes=1;s->entries=1',
  'r39_reserve(&engine39','p->state=R422_META_RESERVED','for(unsigned i=0;i<4;i++)',
  's->fd=openat(');
 assert.ok(reserve.includes('s->category=i==4?R39_SCRATCH:R39_CLEANUP_JOURNAL'));
 assert.ok(reserve.includes('request[R39_STORAGE][R39_REGISTRY]=R403_REGISTRY_BYTES'));
 assert.ok(reserve.includes('p->receipt.categories[R39_SCRATCH].metadata'));
 const plan=base.slice(base.indexOf('R40ProviderQuantity required[10]={{0}}'),
  base.indexOf('if(authority->reserve(storage,required'));
 const assignments=[...plan.slice(plan.indexOf(';')+1)
  .matchAll(/required\[([^\]]+)\](?:\.bytes)?=/g)].map(m=>m[1]);
 assert.deepEqual(assignments,['R39_CLEANUP_JOURNAL','R39_REGISTRY','R39_SCRATCH']);
 assert.ok(plan.includes('.inodes=4,.entries=4')&&plan.includes('.inodes=1,.entries=1'));
 assert.ok(plan.includes('2*(rounded-R403_REGISTRY_BYTES)+2*referenceRounded'));
 assert.ok(plan.includes('UINT64_MAX-2*referenceRounded'));
});
