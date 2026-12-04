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
 order(guardian,'int decoded=r403_recover_readonly','if(decoded&&inventory)(void)r422_recover_inventory');
 order(guardian,'int journal=r403_recovery_open','if(journal>0&&recovered)(void)r422_recover_inventory');
 const recovery=metadata.slice(metadata.indexOf('static int r422_recover_inventory'));
 assert.ok(recovery.includes('.dimensionEvidence=0'));
 assert.ok(recovery.includes('p->state=R422_META_QUARANTINED'));
 assert.ok(!recovery.includes('r39_init(')&&!recovery.includes('r39_destroyed('));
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
 const terminal=metadata.slice(metadata.indexOf('static int r422_terminal_hook'),
  metadata.indexOf('static const R39Lifecycle'));
 assert.ok(terminal.includes('R422_META_LOCAL_RETIRED')&&terminal.includes('R40_PROVIDER_RELEASED')&&
  terminal.includes('p->terminal(s)!=R40_REFS_NONE'));
 assert.ok(!metadata.includes('close(')&&!metadata.includes('unlink('));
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
 .update(accepted).update(marker).update(base).update(broker).digest('hex'));
