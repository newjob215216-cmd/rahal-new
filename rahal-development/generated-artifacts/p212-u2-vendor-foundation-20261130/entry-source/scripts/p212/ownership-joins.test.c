/* NEW table-join/interruption component controls. Not authentication, provider
 * authority, production admission, a Guardian launch or unit qualification. */
#define main guardian_entry_not_launched439
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
static uint64_t reserve439(uint64_t object,unsigned category,uint64_t bytes){
 uint64_t id=0,request[R39_DOMAINS][R39_CATEGORIES]={{0}};
 request[R39_MEMORY][category]=request[R39_STORAGE][category]=bytes;
 assert(r39_reserve(&engine39,object,99,request,&id)==R39_OK);return id;
}
int main(void){
 R39Policy policy={0};
 for(unsigned d=0;d<R39_DOMAINS;d++){
  policy.aggregate[d]=(R39Maximum){.bytes=UINT64_C(1)<<34,.instances=256,.knowledge=R39_FINITE};
  for(unsigned c=0;c<R39_CATEGORIES;c++)policy.category[d][c]=policy.aggregate[d];
 }
 r39_init(&engine39,&policy);
 char path[]="/tmp/rahal-native-joins439-XXXXXX";int fd=mkstemp(path);
 assert(fd>=0&&write(fd,"unchanged",9)==9);
 local40.initialized=1;local40.issuer=&engine39;local40.namespaceEpoch=99;
 local40.namespaceId=7;local40.namespaceGeneration=13;
 const char *hash="1111111111111111111111111111111111111111111111111111111111111111";
 R40LocalObject *o=&local40.objects[0];unsigned category=R39_SCRATCH;
 local40.plans[category]=(R40FilePlan){.category=category,.sourceToken=25,
  .sourceHash=hash,.maximumBytes=4096};
 *o=(R40LocalObject){.reservation=reserve439(11,category,4096),.generation=11,.epoch=99,
  .sourceToken=25,.category=category,.maximum=4096,.rounded=4096,
  .fd=fd,.state=R39_HELD,.rpcConnection=1};
 R415Service *s=&r417_services[1];s->bound=1;
 s->identity=(R417SessionIdentity){.id=23,.actor=getpid(),.start=77,.guardianStart=66,.live=1};
 r420_launches[1]=(R420LaunchSlot){.used=1,.role=R420_ROLE_WORKER,.session=23,.actorStart=77,
  .custody={.pid=getpid(),.state=R418_LAUNCH_ACTOR_AUTHENTICATED}};
 R415Reference *r=&s->refs[0];*r=(R415Reference){.object=o,.connection=31,
  .fd=dup(fd),.ofdGeneration=41};
 assert(r->fd>=0);r415_active=s;
 R415Frame q={.owner=(uint32_t)getpid(),.ownerStart=77,.namespaceId=7,.namespaceGeneration=13,
  .connection=31,.reservation=o->reservation,.generation=11,.category=category,
  .sourceToken=25,.maximum=4096,.object=R405_VFS_WRITE,.length=1};
 assert(r438_effect_reference(s,r,&q));
 s->bound=0;assert(r438_session_role(s,0)&&!r438_effect_reference(s,r,&q));s->bound=1;
 puts("{\"case\":\"existing canonical object/session/launch join\",\"componentOnly\":true}");
 R415Frame reply={0};q.namespaceGeneration++;
 assert(!r438_effect_reference(s,r,&q)&&r415_physical(r,&q,&reply)==SQLITE_AUTH);
 q.namespaceGeneration--;r420_launches[1].role=0;
 assert(!r438_effect_reference(s,r,&q)&&r415_physical(r,&q,&reply)==SQLITE_AUTH);
 r420_launches[1].role=R420_ROLE_WORKER;
 R40LocalObject foreign=*o;r->object=&foreign;assert(!r438_effect_reference(s,r,&q));
 r->object=o;q.sourceToken++;assert(!r438_effect_reference(s,r,&q));q.sourceToken--;
 char bytes[9];assert(pread(fd,bytes,9,0)==9&&!memcmp(bytes,"unchanged",9));
 puts("{\"case\":\"wrong namespace/role/source/foreign parent refused before file effects\",\"componentOnly\":true}");
 unsigned unknown=0;assert(r438_object_references(o,&unknown)==1&&!unknown);
 o->rpcConnection=0;R428Holders view={0};
 r428_local_objects(&view,&local40);
 assert(view.unknown&R428_REFERENCE);o->rpcConnection=1;
 close(r->fd);r->fd=-1;r->closed=1;
 unknown=0;assert(r438_object_references(o,&unknown)==1&&!unknown); /* close != settle */
 r->terminal=1;r->dirty=1;unknown=0;
 assert(!r438_object_references(o,&unknown)&&unknown);
 r->dirty=0;r->terminal=0;
 puts("{\"case\":\"parent count/closed reference/partial terminal retained\",\"componentOnly\":true}");
 const R39Obligation *held=r39_find(&engine39,o->reservation);assert(held);
 uint64_t charged=engine39.charged[R39_STORAGE];
 assert(r39_quarantine(&engine39,o->reservation)==R39_OK);
 assert(!r438_effect_reference(s,r,&q));
 q.object=R405_VFS_CLOSE;assert(r438_effect_reference(s,r,&q));
 assert(engine39.charged[R39_STORAGE]==charged&&held->state==R39_QUARANTINED);
 puts("{\"case\":\"quarantine join rejects growth; close join does not release a charge\",\"componentOnly\":true}");
 R40LocalObject *mainObject=&local40.objects[1];
 local40.plans[R39_MAIN]=(R40FilePlan){.category=R39_MAIN,.sourceToken=29,
  .sourceHash=hash,.maximumBytes=4096};
 *mainObject=(R40LocalObject){.reservation=reserve439(43,R39_MAIN,4096),.generation=43,
  .epoch=99,.sourceToken=29,.category=R39_MAIN,.maximum=4096,.rounded=4096,.fd=-1,.state=R39_HELD};
 /* A real descriptor is consumed locally, then exact existing metadata and
  * the SAME canonical child hold are reconciled. No mapping is asserted. */
 R420NativeShared *b=&r420_shared_objects[0];
 int shared=(int)syscall(SYS_memfd_create,"rahal-shm-component439",MFD_CLOEXEC|MFD_ALLOW_SEALING);
 assert(shared>=0&&!ftruncate(shared,R420_SHM_CAPACITY));
 struct stat st;struct statx sx={0};assert(!fstat(shared,&st));
 assert(!syscall(SYS_statx,shared,"",AT_EMPTY_PATH,STATX_MNT_ID,&sx));
 uint64_t child=reserve439(51,R39_SHM,R420_SHM_CAPACITY);
 b->record=(R420SharedObjectRecord){.live=1,.reservation=child,.generation=51,.epoch=99,
  .namespaceId=7,.namespaceGeneration=13,.mainReservation=mainObject->reservation,.mainGeneration=43,
  .dev=st.st_dev,.ino=st.st_ino,.mount=sx.stx_mnt_id,.capacity=R420_SHM_CAPACITY,
  .descriptorClosed=1,.deleteRequested=1,.cleanup=71};
 assert(!close(shared));b->fd=-1;
 R422MetadataSlot *slot=&metadata_pool422.slots[0];
 *slot=(R422MetadataSlot){.reservation=child,.object=51,.epoch=99,.namespaceId=7,
  .generation=13,.state=R422_META_LOCAL_RETIRED,.fd=-1};
 fprintf(stderr,"Actual memfd retirement observation: reservation=%llu ino=%llu mount=%llu mask=%u graph=%d metadataRetired=%d\n",
  (unsigned long long)child,(unsigned long long)st.st_ino,(unsigned long long)sx.stx_mnt_id,
  sx.stx_mask,r421_shared_graph(b,1),r438_shared_locally_retired(b));
 if(!sx.stx_mnt_id){
  assert(!r438_shared_locally_retired(b));
  puts("{\"case\":\"actual anonymous mount identity unavailable; exact refusal preserved\",\"componentOnly\":true}");
  /* Separate regular-file-backed TUPLE control for the local graph predicate.
   * NOT a memfd producer control and NOT r420_shared_identity/admission. */
  char tuplePath[]="/tmp/rahal-shared-tuple439-XXXXXX";int tuple=mkstemp(tuplePath);
  assert(tuple>=0&&!unlink(tuplePath)&&!ftruncate(tuple,R420_SHM_CAPACITY));
  assert(!fstat(tuple,&st)&&!syscall(SYS_statx,tuple,"",AT_EMPTY_PATH,STATX_MNT_ID,&sx));
  assert((sx.stx_mask&STATX_MNT_ID)&&sx.stx_mnt_id);
  b->record.dev=st.st_dev;b->record.ino=st.st_ino;b->record.mount=sx.stx_mnt_id;
  assert(!close(tuple));
 }
 assert(r438_shared_locally_retired(b));slot->referenceUnknown=1;
 assert(!r438_shared_locally_retired(b));slot->referenceUnknown=0;slot->object++;
 assert(!r438_shared_locally_retired(b));slot->object--;
 assert(r438_shared_locally_retired(b));
 slot->state=R422_META_RELEASED;assert(!r438_shared_locally_retired(b));
 slot->state=R422_META_LOCAL_RETIRED;assert(r438_shared_locally_retired(b));
 assert(r39_find(&engine39,child)->state==R39_HELD);
 puts("{\"case\":\"SHM descriptor retirement requires exact metadata; canonical charge stays held\",\"componentOnly\":true}");
 assert(!close(fd)&&!unlink(path));
 puts("{\"productionAuthenticationProven\":false,\"physicalReleaseProven\":false,\"U2\":\"OPEN\"}");
 return 0;
}
