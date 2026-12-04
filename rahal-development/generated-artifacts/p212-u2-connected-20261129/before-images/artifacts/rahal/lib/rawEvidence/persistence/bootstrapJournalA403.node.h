/* Two different pinned capabilities:
 *   storage: staging dir + reserved journal pair;
 *   payload: actual child Scratch dir, attached only after native registration.
 * A415 adds durable RPC fields in version 2. A416 decodes v1 inventory
 * read-only, never upgrades it or treats it as authority/free capacity. This is an A403
 * record. No provider implementation/key/receipt is fabricated here.
 */
#ifndef RAHAL_BOOTSTRAP_JOURNAL403
#define RAHAL_BOOTSTRAP_JOURNAL403
#include "namespaceJournalA402.node.h"
#include "providerReservationA40.node.h"
#include "storageSitesA403.node.h"
#include <time.h>
#include "referenceJournalA418.node.h"
static int r418_reference_snapshot(R418ReferenceImage *);
enum {R403_BOOT_EMPTY,R403_BOOT_RESERVED,R403_BOOT_JOURNALS,R403_BOOT_DIRECTORY_INTENT,R403_BOOT_ROOT,
  R403_BOOT_REGISTERED,R403_BOOT_BOUND,R403_BOOT_QUARANTINED};
typedef struct {uint64_t dev,ino,mount;int fd;} R403Directory;
typedef struct {
  uint64_t epoch,namespaceId,generation,dev,mount,stageIno,expires;
  R40ProviderQuantity categories[10];
  char sourceHash[65],receiptHash[65],providerVolume[96];
} R403LocalReceipt;
/* Native adapter boundary. The production Guardian installs a physical
 * bootstrap allocator; other object pools still need independent plans.
 * An absent verifier is UNKNOWN, never success.
 * Its implementation must independently authenticate the actual local lease;
 * a JS Boolean, filled struct, quantity, or plain hash is not a verifier. */
typedef struct {
  int (*reserve)(int,const R40ProviderQuantity[10],uint64_t,uint64_t,uint64_t,R403LocalReceipt *);
  int (*verify)(const R403LocalReceipt *,int,uint64_t,const char *);
  /* Private native physical leases, not Owner-provided descriptors. Slots
   * 0/1 are base journals, 2/3 reference journals, 4 the child Scratch. */
  int (*consume)(const R403LocalReceipt *,unsigned,uint64_t *,uint64_t *,int *);
  int (*settle)(const R403LocalReceipt *,uint64_t,const char *,unsigned);
} R403LocalAuthority;
typedef struct {
  uint64_t object,reservation,generation,dev,ino,mount,rounded;
  int fd;char name[80];
} R403JournalSlot;
typedef struct {
  uint32_t magic,version,phase,registryBytes,category,reserved;
  uint64_t sourceToken;
  uint64_t sequence,epoch,namespaceId,generation,stageDev,stageIno,stageMount;
  int64_t owner;char scratchLeaf[96];
  uint64_t scratchDev,scratchIno,scratchMount,sourceDev,sourceIno;
  uint64_t journalReservations[2],journalGenerations[2],providerCow,providerReplication;
  uint64_t objectTokens[2],journalInodes[2];
  char sourceHash[65],siteSourceHash[65],localReceiptHash[65],providerReceiptHash[65];
  R39Ledger ledger;R40LocalObject objects[R40_LOCAL_SLOTS];unsigned phases[R40_LOCAL_SLOTS];
  unsigned char registry[R403_REGISTRY_BYTES];
  char sha[65];
} R403NamespaceImage;
typedef struct {
 uint32_t magic,version,phase,registryBytes,category,reserved;
 uint64_t sourceToken;
 uint64_t sequence,epoch,namespaceId,generation,stageDev,stageIno,stageMount;
 int64_t owner;char scratchLeaf[96];
 uint64_t scratchDev,scratchIno,scratchMount,sourceDev,sourceIno;
 uint64_t journalReservations[2],journalGenerations[2],providerCow,providerReplication;
 uint64_t objectTokens[2],journalInodes[2];
 char sourceHash[65],siteSourceHash[65],localReceiptHash[65],providerReceiptHash[65];
 R39Ledger ledger;R416LegacyObject objects[R40_LOCAL_SLOTS];unsigned phases[R40_LOCAL_SLOTS];
 unsigned char registry[R403_REGISTRY_BYTES];char sha[65];
} R416LegacyBootstrap;
_Static_assert(offsetof(R416LegacyBootstrap,objects)==offsetof(R403NamespaceImage,objects),
 "v1 bootstrap prefix");
static inline int r416_bootstrap_decode(int fd,R403NamespaceImage *out){
 static R416LegacyBootstrap legacy;
 struct stat st;if(!out||fstat(fd,&st))return R416_JOURNAL_INVALID;
 if(st.st_size==(off_t)sizeof(*out))
  return r416_journal_read(fd,out,sizeof(*out),offsetof(R403NamespaceImage,sha),
   0x41343033,2,0)?R416_JOURNAL_V2:R416_JOURNAL_INVALID;
 if(st.st_size!=(off_t)sizeof(legacy)||
   !r416_journal_read(fd,&legacy,sizeof(legacy),offsetof(R416LegacyBootstrap,sha),
    0x41343033,1,1))return R416_JOURNAL_INVALID;
 memset(out,0,sizeof(*out));
 memcpy(out,&legacy,offsetof(R416LegacyBootstrap,objects));
 for(unsigned i=0;i<R40_LOCAL_SLOTS;i++)r416_legacy_object(&legacy.objects[i],&out->objects[i]);
 memcpy(out->phases,legacy.phases,sizeof(out->phases));
 memcpy(out->registry,legacy.registry,sizeof(out->registry));memcpy(out->sha,legacy.sha,65);
 r416_inventory_quarantine(&out->ledger,out->objects,out->phases);
 return R416_JOURNAL_V1_INVENTORY;
}
typedef struct {
  R39Ledger *issuer;R40Provider *provider;const R403LocalAuthority *authority;
  R403Directory storage,payload;R403LocalReceipt metadata;
  R403JournalSlot slots[2];uint64_t epoch,namespaceId,generation,sequence,directoryReservation;
  uint64_t expectedSourceDev,expectedSourceIno;pid_t owner;
  unsigned phase,busy,registryBytes;char sourceHash[65],scratchLeaf[96];
  unsigned char registry[R403_REGISTRY_BYTES];
  /* Fixed native arena, one per Guardian. No per-transition malloc/stack
   * image pair. It is a known payload, NOT a proved whole-engine R3 bound. */
  R403NamespaceImage work[2];
  /* Separate explicitly versioned files; R403NamespaceImage v2 is unchanged. */
  R418ReferenceJournal references;
  /* Native views of SOURCE control objects and bound Scratch, not new issuers.
   * Both are represented in the existing objects/phases arrays below. */
  R40Local *sourceControls,*boundLocal;
} R403Bootstrap;
/* Volatile Guardian-private consumer. NULL means no retained dimensional
 * evidence, never permission to recover capacity. Called on raw, accepted
 * base/reference images BEFORE normalization, including reset on failure. */
static int (*r403_recovery_observer)(const R403NamespaceImage *,const R418ReferenceImage *);
static inline int r403_directory(int fd,R403Directory *out){
  struct stat s;struct statx x={0};
  if(fd<0||fstat(fd,&s)||!S_ISDIR(s.st_mode)||s.st_uid!=geteuid()||
    (s.st_mode&0777)!=0700||syscall(SYS_statx,fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,
      STATX_MNT_ID,&x)||!(x.stx_mask&STATX_MNT_ID))return 0;
  *out=(R403Directory){s.st_dev,s.st_ino,x.stx_mnt_id,fd};return 1;
}
static inline int r403_directory_same(const R403Directory *p){
  R403Directory now;return r403_directory(p->fd,&now)&&now.dev==p->dev&&now.ino==p->ino&&now.mount==p->mount;
}
static inline int r403_metadata_valid(R403Bootstrap *b){
  time_t now=time(NULL);
  return now>0&&b->authority&&b->authority->verify&&b->issuer&&r39_complete_policy(b->issuer)&&
    b->metadata.epoch==b->epoch&&b->metadata.namespaceId==b->namespaceId&&
    b->metadata.generation==b->generation&&b->metadata.dev==b->storage.dev&&
    b->metadata.mount==b->storage.mount&&b->metadata.stageIno==b->storage.ino&&
    b->metadata.expires>(uint64_t)now&&r40_hash(b->metadata.receiptHash)&&
    !strcmp(b->sourceHash,b->metadata.sourceHash)&&
    b->authority->verify(&b->metadata,b->storage.fd,b->epoch,b->sourceHash)==1;
}
static inline int r403_provider_valid(R403Bootstrap *b){
  time_t now=time(NULL);R40Provider *p=b->provider;
  return now>0&&r40_provider_reserved(p,(uint64_t)now)&&
    p->reservation.epoch==b->epoch&&p->reservation.namespaceId==b->namespaceId&&
    p->reservation.generation==b->generation&&p->reservation.object==b->storage.ino&&
    p->reservation.expires>(uint64_t)now&&r40_provider_shape(&p->reservation)&&
    r40_provider_string(b->metadata.providerVolume,sizeof(b->metadata.providerVolume))&&
    p->reservation.cowSnapshot&&p->reservation.replicationSnapshot&&
    !strcmp(p->reservation.volume,b->metadata.providerVolume);
}
static inline int r403_slot_same(R403Bootstrap *b,unsigned i){
  R403JournalSlot *p=&b->slots[i];struct stat s,n;struct statx x={0};
  R39Obligation *o=r39_find(b->issuer,p->reservation);
  return o&&o->state==R39_HELD&&o->actorEpoch==b->epoch&&o->object==p->object&&p->generation==o->id&&
    o->bytes[R39_STORAGE][R39_CLEANUP_JOURNAL]+o->bytes[R39_STORAGE][R39_REGISTRY]>=p->rounded&&
    !fstat(p->fd,&s)&&S_ISREG(s.st_mode)&&s.st_uid==geteuid()&&(s.st_mode&0777)==0600&&s.st_nlink==1&&
    s.st_size==(off_t)sizeof(R403NamespaceImage)&&s.st_blocks>=0&&
    (uint64_t)s.st_blocks>=p->rounded/512+(p->rounded%512!=0)&&s.st_dev==p->dev&&s.st_ino==p->ino&&
    !fstatat(b->storage.fd,p->name,&n,AT_SYMLINK_NOFOLLOW)&&n.st_dev==s.st_dev&&n.st_ino==s.st_ino&&
    !syscall(SYS_statx,p->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)&&
    (x.stx_mask&STATX_MNT_ID)&&x.stx_mnt_id==p->mount&&p->mount==b->storage.mount;
}
static inline int r403_quarantine(R403Bootstrap *b){
  b->phase=R403_BOOT_QUARANTINED;
  b->references.uncertain=1;
  for(unsigned i=0;i<2;i++)if(b->references.slots[i].reservation)
    (void)r39_quarantine(b->issuer,b->references.slots[i].reservation);
  for(unsigned i=0;i<2;i++)if(b->slots[i].reservation)(void)r39_quarantine(b->issuer,b->slots[i].reservation);
  if(b->directoryReservation)(void)r39_quarantine(b->issuer,b->directoryReservation);
  return 0; /* no unlink/close/retry can silently return a byte charge */
}
static inline int r418_slot_same(R403Bootstrap *b,unsigned i){
  R418ReferenceSlot *p=&b->references.slots[i];struct stat s,n;struct statx x={0};
  R39Obligation *hold=r39_find(b->issuer,p->reservation);
  return hold&&hold->state==R39_HELD&&hold->actorEpoch==b->epoch&&
    hold->object==p->object&&hold->bytes[R39_STORAGE][R39_CLEANUP_JOURNAL]>=p->rounded&&
    !fstat(p->fd,&s)&&S_ISREG(s.st_mode)&&s.st_uid==geteuid()&&s.st_nlink==1&&
    (s.st_mode&0777)==0600&&s.st_size==(off_t)sizeof(R418ReferenceImage)&&
    s.st_blocks>=0&&(uint64_t)s.st_blocks>=p->rounded/512+(p->rounded%512!=0)&&
    (uint64_t)s.st_dev==p->dev&&(uint64_t)s.st_ino==p->ino&&
    !fstatat(b->storage.fd,p->leaf,&n,AT_SYMLINK_NOFOLLOW)&&
    n.st_dev==s.st_dev&&n.st_ino==s.st_ino&&
    !syscall(SYS_statx,p->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)&&
    (x.stx_mask&STATX_MNT_ID)&&x.stx_mnt_id==p->mount&&p->mount==b->storage.mount;
}
static inline int r418_reference_matches_base(const R418ReferenceImage *im,
 const R403NamespaceImage *base){
 if(!im||!base)return 0;
 for(unsigned i=0;i<R40_LOCAL_SLOTS;i++){
  const R40LocalObject *o=&base->objects[i];uint64_t count=0,tickets=0,active=0;
  for(unsigned s=0;s<R418_SESSIONS;s++)
   for(unsigned n=0;n<R418_REFERENCES;n++){
    const R418ReferenceRecord *r=&im->references[s][n];
    if(!r->state||r->state==R418_REF_TERMINAL||r->reservation!=o->reservation)continue;
    if(r->objectToken!=o->sourceToken||r->generation!=o->generation||
      r->category!=o->category||r->maximum!=o->maximum||
      r->fileDev!=o->dev||r->fileIno!=o->ino||r->fileMount!=o->mount)return 0;
    count++;
    if(r->ticket){tickets++;active=r->ticket;}
   }
  /* The current dispatcher deliberately serializes in-flight operations on
   * one physical object. Sideband stores exact references, while the frozen
   * v2 compatibility fields retain their original single-ticket meaning. */
  if(count!=o->rpcConnection||tickets>1||
    (tickets?active!=o->rpcTicket:o->rpcTicket!=0))return 0;
 }
 /* Also refuse orphan sideband references not represented by the snapshot. */
 for(unsigned s=0;s<R418_SESSIONS;s++)
  for(unsigned n=0;n<R418_REFERENCES;n++){
   const R418ReferenceRecord *r=&im->references[s][n];int found=0;
   if(!r->state||r->state==R418_REF_TERMINAL)continue;
   for(unsigned i=0;i<R40_LOCAL_SLOTS;i++)
    if(base->objects[i].reservation==r->reservation&&r->reservation){found=1;break;}
   if(!found)return 0;
  }
 return 1;
}
static inline int r418_reference_commit(R403Bootstrap *b){
  R418ReferenceJournal *j=&b->references;
  if(!j->ready||j->busy||j->uncertain||j->sequence==UINT64_MAX||
    !b->sequence||!r403_directory_same(&b->storage)||
    !r403_metadata_valid(b)||!r403_provider_valid(b)||
    !r418_slot_same(b,0)||!r418_slot_same(b,1))return r403_quarantine(b);
  const R403NamespaceImage *base=&b->work[0];
  if(base->sequence!=b->sequence||!r40_hash(base->sha))return r403_quarantine(b);
  j->busy=1;R418ReferenceImage *im=&j->work[0];memset(im,0,sizeof(*im));
  im->magic=UINT32_C(0x41343138);im->version=4;im->bytes=sizeof(*im);
  im->sequence=j->sequence+1;im->bootstrapSequence=b->sequence;
  im->epoch=b->epoch;im->namespaceId=b->namespaceId;im->namespaceGeneration=b->generation;
  im->guardian=(uint64_t)getpid();im->guardianStart=r415_start(getpid());
  im->stageDev=b->storage.dev;im->stageIno=b->storage.ino;im->stageMount=b->storage.mount;
  for(unsigned i=0;i<2;i++){
    im->inodes[i]=j->slots[i].ino;im->reservations[i]=j->slots[i].reservation;
  }
  memcpy(im->sourceHash,b->sourceHash,65);memcpy(im->bootstrapHash,base->sha,65);
  int ok=r418_reference_snapshot(im)&&r418_reference_shape(im)&&r418_reference_matches_base(im,base);
  if(ok){
    A24Sha h;a24sha_init(&h);
    a24sha_update(&h,(const unsigned char *)im,offsetof(R418ReferenceImage,sha));
    a24sha_final(&h,im->sha);unsigned slot=(unsigned)(im->sequence&1U);
    ok=r39_io(j->slots[slot].fd,im,sizeof(*im),1)&&
      !fsync(j->slots[slot].fd)&&!fsync(b->storage.fd);
  }
  j->busy=0;
  if(!ok)return r403_quarantine(b);
  j->sequence=im->sequence;return 1;
}
static inline int r403_record_for(R403Bootstrap *b,R40Local *l,unsigned phase,unsigned category){
  if(category>=10)return r403_quarantine(b);
  const char *siteHash=r403_site_hash(&r403_sites[category]);
  if(!siteHash||!r40_hash(siteHash))return r403_quarantine(b);
  int transition=(b->phase==R403_BOOT_RESERVED&&phase==R403_BOOT_JOURNALS)||
    (b->phase==R403_BOOT_JOURNALS&&(phase==R403_BOOT_JOURNALS||phase==R403_BOOT_DIRECTORY_INTENT))||
    (b->phase==R403_BOOT_ROOT&&phase==R403_BOOT_REGISTERED)||
    (b->phase==R403_BOOT_REGISTERED&&(phase==R403_BOOT_REGISTERED||phase==R403_BOOT_BOUND))||
    (b->phase==R403_BOOT_BOUND&&phase==R403_BOOT_BOUND);
  if(!transition)return r403_quarantine(b);
  if(b->busy||b->phase==R403_BOOT_QUARANTINED||b->sequence==UINT64_MAX||
    !r403_directory_same(&b->storage)||!r403_metadata_valid(b)||!r403_provider_valid(b)||
    !r403_slot_same(b,0)||!r403_slot_same(b,1))return r403_quarantine(b);
  if(b->payload.fd>=0&&!r403_directory_same(&b->payload))return r403_quarantine(b);
  if(l&&(!r403_directory_same(&b->payload)||l->dev!=b->payload.dev||
    l->ino!=b->payload.ino||l->mount!=b->payload.mount))return r403_quarantine(b);
  b->busy=1;R403NamespaceImage *im=&b->work[0];memset(im,0,sizeof(*im));
  im->magic=0x41343033;im->version=2;im->phase=phase;im->sequence=b->sequence+1;
  im->category=category;im->sourceToken=r403_sites[category].token;
  memcpy(im->siteSourceHash,siteHash,65);
  im->epoch=b->epoch;im->namespaceId=b->namespaceId;im->generation=b->generation;
  im->owner=b->owner;memcpy(im->scratchLeaf,b->scratchLeaf,sizeof(im->scratchLeaf));
  im->stageDev=b->storage.dev;im->stageIno=b->storage.ino;im->stageMount=b->storage.mount;
  im->scratchDev=b->payload.dev;im->scratchIno=b->payload.ino;im->scratchMount=b->payload.mount;
  im->sourceDev=b->expectedSourceDev;im->sourceIno=b->expectedSourceIno;
  im->providerCow=b->provider->reservation.cowSnapshot;
  im->providerReplication=b->provider->reservation.replicationSnapshot;
  for(unsigned i=0;i<2;i++){
    im->journalReservations[i]=b->slots[i].reservation;im->journalGenerations[i]=b->slots[i].generation;
    im->objectTokens[i]=b->slots[i].object;im->journalInodes[i]=b->slots[i].ino;
  }
  memcpy(im->sourceHash,b->sourceHash,65);memcpy(im->localReceiptHash,b->metadata.receiptHash,65);
  memcpy(im->providerReceiptHash,b->provider->signedHash,65);im->ledger=*b->issuer;
  im->registryBytes=b->registryBytes;memcpy(im->registry,b->registry,b->registryBytes);
  if(l){memcpy(im->objects,l->objects,sizeof(im->objects));memcpy(im->phases,l->phases,sizeof(im->phases));}
  if(b->sourceControls){
    for(unsigned i=R40_LOCAL_SLOTS-3;i<R40_LOCAL_SLOTS;i++){
      const R40LocalObject *o=&b->sourceControls->objects[i];
      if(!o->reservation)continue;
      if(im->objects[i].reservation&&im->objects[i].reservation!=o->reservation)
        return r403_quarantine(b);
      im->objects[i]=*o;im->phases[i]=b->sourceControls->phases[i];
    }
  }
  A24Sha h;a24sha_init(&h);a24sha_update(&h,(const unsigned char *)im,offsetof(R403NamespaceImage,sha));
  a24sha_final(&h,im->sha);unsigned slot=(unsigned)(im->sequence&1U);
  int ok=r39_io(b->slots[slot].fd,im,sizeof(*im),1)&&!fsync(b->slots[slot].fd)&&
    !fsync(b->storage.fd)&&(!l||!fsync(l->root));
  b->busy=0;if(!ok)return r403_quarantine(b);
  b->sequence=im->sequence;b->phase=phase;
  /* A failed second write is an uncertain two-file transaction. Never ACK
   * a v2 checkpoint without its exact reference inventory; recovery refuses
   * a torn/mismatched pair rather than falling back to old free state. */
  return r418_reference_commit(b)&&b->authority->settle&&
    b->authority->settle(&b->metadata,b->sequence,im->sha,phase)==1;
}
/* Receipt categories retain external ceilings, not local reservation claims.
 * Validate bootstrap needs without discarding future-category capacity.
 * This pure predicate grants no hold: reserve/verify/consume and the separate
 * authenticated provider and physical checks remain mandatory below. */
static inline int r403_bootstrap_quantities(const R40ProviderQuantity required[10],
  const R403LocalReceipt *metadata){
  if(!required||!metadata)return 0;
  for(unsigned c=0;c<10;c++){
    const R40ProviderQuantity *q=&metadata->categories[c];
    if(q->bytes<required[c].bytes||q->inodes<required[c].inodes||q->entries<required[c].entries)
      return 0;
  }
  return metadata->categories[R39_CLEANUP_JOURNAL].metadata&&
    metadata->categories[R39_SCRATCH].metadata;
}
/* Plan before effects. Native metadata authority and real provider proof are
 * independent prerequisites. No missing service is replaced by fixture data. */
static inline int r403_bootstrap_provision(R403Bootstrap *b,R39Ledger *issuer,int storage,
  pid_t owner,uint64_t epoch,uint64_t namespaceId,uint64_t generation,const char *sourceHash,
  const R403LocalAuthority *authority,R40Provider *provider,uint64_t sourceDev,uint64_t sourceIno){
  if(b->phase||!r39_owner(issuer)||!r39_complete_policy(issuer)||owner<=0||!epoch||!namespaceId||
    !generation||!sourceIno||!r40_hash(sourceHash)||!authority||!authority->reserve||!authority->verify||
    !authority->consume||!authority->settle||
    !provider)return 0;
  memset(b,0,sizeof(*b));b->storage.fd=b->payload.fd=-1;
  for(unsigned i=0;i<2;i++)b->slots[i].fd=-1;
  for(unsigned i=0;i<2;i++)b->references.slots[i].fd=-1;
  if(!r403_directory(storage,&b->storage))return 0;
  b->issuer=issuer;b->authority=authority;b->provider=provider;b->owner=owner;b->epoch=epoch;
  b->namespaceId=namespaceId;b->generation=generation;memcpy(b->sourceHash,sourceHash,65);
  b->expectedSourceDev=sourceDev;b->expectedSourceIno=sourceIno;
  if(snprintf(b->scratchLeaf,sizeof(b->scratchLeaf),"rahal-v2-stage-%ld-native",(long)owner)>=(int)sizeof(b->scratchLeaf))return 0;
  struct statvfs fs;uint64_t rounded,referenceRounded;
  if(fstatvfs(storage,&fs)||!r39_round(sizeof(R403NamespaceImage),fs.f_frsize,&rounded)||rounded>INT64_MAX||
    rounded<R403_REGISTRY_BYTES||
    !r39_round(sizeof(R418ReferenceImage),fs.f_frsize,&referenceRounded)||
    referenceRounded>INT64_MAX)return 0;
  R40ProviderQuantity required[10]={{0}};
  if(rounded-R403_REGISTRY_BYTES>UINT64_MAX/2||referenceRounded>UINT64_MAX/2||
    2*(rounded-R403_REGISTRY_BYTES)>UINT64_MAX-2*referenceRounded)return 0;
  required[R39_CLEANUP_JOURNAL]=(R40ProviderQuantity){
    .bytes=2*(rounded-R403_REGISTRY_BYTES)+2*referenceRounded,.inodes=4,.entries=4};
  required[R39_REGISTRY].bytes=2*R403_REGISTRY_BYTES;
  required[R39_SCRATCH]=(R40ProviderQuantity){.inodes=1,.entries=1};
  /* Actual metadata maxima must be provided by the authenticated local
   * allocator. Quantities above derive only payload/objects, not FS metadata. */
  if(authority->reserve(storage,required,epoch,namespaceId,generation,&b->metadata)!=1||
    !r403_metadata_valid(b))return r403_quarantine(b);
  if(!r403_bootstrap_quantities(required,&b->metadata))return r403_quarantine(b);
  /* Reserve all bytes in R39 before the first O_CREAT/mkdirat. The registry
   * occupies an independently bounded region inside each native journal
   * image; its bytes are subtracted from the cleanup-journal data charge. */
  for(unsigned i=0;i<2;i++){
    R403JournalSlot *s=&b->slots[i];s->generation=generation;s->rounded=rounded;
    s->object=UINT64_C(0xa403000000000000)^namespaceId^(uint64_t)(i+1);
    if(!s->object)return r403_quarantine(b);
    uint64_t object=0;
    if(authority->consume(&b->metadata,i,&object,&s->reservation,&s->fd)!=1||
      object!=s->object)return r403_quarantine(b);
    s->generation=s->reservation;
    if(snprintf(s->name,sizeof(s->name),".a403-journal-%016llx-%u",
      (unsigned long long)namespaceId,i)>=(int)sizeof(s->name))return r403_quarantine(b);
  }
  for(unsigned i=0;i<2;i++){
    R418ReferenceSlot *s=&b->references.slots[i];s->rounded=referenceRounded;
    s->object=UINT64_C(0xa418000000000000)^namespaceId^(uint64_t)(i+1);
    uint64_t object=0;
    if(!s->object||authority->consume(&b->metadata,i+2,&object,&s->reservation,&s->fd)!=1||
      object!=s->object||
      snprintf(s->leaf,sizeof(s->leaf),".a418-references-%016llx-%u",
        (unsigned long long)namespaceId,i)>=(int)sizeof(s->leaf))return r403_quarantine(b);
  }
  b->phase=R403_BOOT_RESERVED;
  /* Local/native holds precede provider validation. No journal O_CREAT or
   * Scratch mkdir is allowed until independent provider authority is real. */
  if(!r403_provider_valid(b))return r403_quarantine(b);
  for(unsigned c=0;c<10;c++){
    const R40ProviderQuantity *q=&b->metadata.categories[c],*p=&provider->reservation.categories[c];
    if(p->bytes<q->bytes||p->metadata<q->metadata||p->inodes<q->inodes||p->entries<q->entries)
      return r403_quarantine(b);
  }
  int held=fcntl(storage,F_DUPFD_CLOEXEC,3);if(held<0)return r403_quarantine(b);
  b->storage.fd=held;
  for(unsigned i=0;i<2;i++){
    R403JournalSlot *s=&b->slots[i];
    struct stat st;struct statx x={0};
    if(s->fd<0||fstat(s->fd,&st)||!S_ISREG(st.st_mode)||st.st_nlink!=1||st.st_uid!=geteuid()||
      st.st_size!=(off_t)sizeof(R403NamespaceImage)||st.st_dev!=b->storage.dev||(st.st_mode&0777)!=0600||
      syscall(SYS_statx,s->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
      !(x.stx_mask&STATX_MNT_ID)||x.stx_mnt_id!=b->storage.mount)return r403_quarantine(b);
    s->dev=st.st_dev;s->ino=st.st_ino;s->mount=x.stx_mnt_id;
    if(!r403_slot_same(b,i))return r403_quarantine(b);
  }
  for(unsigned i=0;i<2;i++){
    R418ReferenceSlot *s=&b->references.slots[i];struct stat st;struct statx x={0};
    if(s->fd<0||fstat(s->fd,&st)||!S_ISREG(st.st_mode)||st.st_nlink!=1||
      st.st_uid!=geteuid()||st.st_size!=(off_t)sizeof(R418ReferenceImage)||(st.st_mode&0777)!=0600||
      (uint64_t)st.st_dev!=b->storage.dev||
      syscall(SYS_statx,s->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
      !(x.stx_mask&STATX_MNT_ID)||x.stx_mnt_id!=b->storage.mount)return r403_quarantine(b);
    s->dev=st.st_dev;s->ino=st.st_ino;s->mount=x.stx_mnt_id;
    if(!r418_slot_same(b,i))return r403_quarantine(b);
  }
  b->references.ready=1;
  if(fsync(held)||!r403_record_for(b,NULL,R403_BOOT_JOURNALS,R39_CLEANUP_JOURNAL)||
    !r403_record_for(b,NULL,R403_BOOT_JOURNALS,R39_CLEANUP_JOURNAL))
    return r403_quarantine(b);
  return 1;
}
static inline int r403_namespace_commit(R40Local *l,R40LocalObject *o,unsigned phase){
  unsigned requested=phase;
  R403Bootstrap *b=l->journalContext;
  uintptr_t at=(uintptr_t)o,start=(uintptr_t)l->objects;
  if(!b||!l->journalReady||b->phase!=R403_BOOT_BOUND||l->namespaceId!=b->namespaceId||
    l->namespaceGeneration!=b->generation||l->namespaceEpoch!=b->epoch||
    at<start||at>=start+sizeof(l->objects)||(at-start)%sizeof(*o))return 0;
  size_t index=(at-start)/sizeof(*o);unsigned previous=l->phases[index];
  int checkpoint=phase==R402_RPC_CHECKPOINT;
  if(checkpoint){
    /* A completed local DELETE still owns its ticket/reference/aggregate
     * charge until the acknowledgements settle. Snapshot those exact
     * compatibility fields without regressing the lifecycle to SYNC or
     * claiming provider release. This changes no A403 v2 field/layout. */
    if(previous<R402_IDENTITY_VERIFIED||previous>R402_LOCAL_RELEASED||
      o->state!=R39_HELD||(previous==R402_LOCAL_RELEASED&&o->fd>=0))return 0;
    phase=previous; /* not a new materialization/data-durability assertion */
  }
  if(phase==R402_PROVIDER_RELEASED||phase==R402_FINAL_RELEASED||phase>R402_QUARANTINED||
    (!checkpoint&&
    (phase!=R402_QUARANTINED&&(previous==R402_QUARANTINED||
      (phase!=previous+1&&!(phase==previous&&phase==R402_SYNC_COMMITTED))))))return 0;
  l->phases[index]=phase;
  if(!r403_record_for(b,l,R403_BOOT_BOUND,o->category)){l->journalReady=0;return 0;}
  l->journalSequence=b->sequence;
  return r423_accept(l,o,requested,phase,b->sequence,b->references.sequence,
    b->work[0].sha,b->references.work[0].sha);
}
/* Production equivalent of r402_namespace_bind: journal storage and Scratch
 * stay distinct. The exact child-directory edge is checked, not waived. */
static inline int r403_namespace_edge(R40Local *l,R403Bootstrap *b){
  struct stat named;
  if(!l->initialized||!r403_directory_same(&b->storage)||
    !r403_directory_same(&b->payload)||l->ino==b->storage.ino||
    l->dev!=b->payload.dev||l->ino!=b->payload.ino||l->mount!=b->payload.mount||
    l->dev!=b->storage.dev||l->mount!=b->storage.mount||
    fstatat(b->storage.fd,b->scratchLeaf,&named,AT_SYMLINK_NOFOLLOW)||
    !S_ISDIR(named.st_mode)||named.st_dev!=l->dev||named.st_ino!=l->ino)return 0;
  return 1;
}
static inline int r403_namespace_bind(R40Local *l,R403Bootstrap *b){
  if(l->journalReady||b->phase!=R403_BOOT_REGISTERED||!r403_metadata_valid(b)||
    !r403_provider_valid(b)||!r403_namespace_edge(l,b))return 0;
  l->namespaceId=b->namespaceId;l->namespaceGeneration=b->generation;l->namespaceEpoch=b->epoch;
  l->journalContext=b;l->journalEpoch=b->epoch;l->durable=r403_namespace_commit;
  if(b->sourceControls){
    if(l->sequence<b->sourceControls->sequence)l->sequence=b->sourceControls->sequence;
    for(unsigned i=R40_LOCAL_SLOTS-3;i<R40_LOCAL_SLOTS;i++){
      if(l->objects[i].reservation)return 0;
      l->objects[i]=b->sourceControls->objects[i];
      l->phases[i]=b->sourceControls->phases[i];
    }
  }
  /* Only completed authenticated reservations and a durable bind set ready.
   * Initialization, caller flags, and inode equality cannot set these bits. */
  if(!r403_record_for(b,l,R403_BOOT_BOUND,R39_SCRATCH)){l->durable=NULL;l->journalContext=NULL;return 0;}
  l->journalSequence=b->sequence;l->metadataReserved=1;l->journalReady=1;
  b->boundLocal=l;return 1;
}
/* Reads are inventory-only. A valid image never restores a live issuer, FD,
 * provider reservation, metadata lease, or reusable slot. Both slots must
 * validate; a torn newer slot is not permission to fall back to older FREE. */
static inline int r403_recover_base_raw(R403Bootstrap *b,R403NamespaceImage **out){
  if(!b||!out||!r403_directory_same(&b->storage)||b->busy)return 0;
  for(unsigned i=0;i<2;i++){
    R403NamespaceImage *im=&b->work[i];struct stat st,n;
    R403JournalSlot *p=&b->slots[i];
    if(p->fd<0||fstat(p->fd,&st)||!S_ISREG(st.st_mode)||(st.st_mode&0777)!=0600||
      st.st_uid!=geteuid()||st.st_nlink!=1||
      fstatat(b->storage.fd,p->name,&n,AT_SYMLINK_NOFOLLOW)||n.st_dev!=st.st_dev||n.st_ino!=st.st_ino||
      st.st_dev!=b->storage.dev||!r416_bootstrap_decode(p->fd,im))return 0;
    if(im->magic!=0x41343033||im->reserved||im->category>=10||
      im->sourceToken!=r403_sites[im->category].token||!r40_hash(im->siteSourceHash)||
      !r403_site_hash(&r403_sites[im->category])||
      memcmp(im->siteSourceHash,r403_site_hash(&r403_sites[im->category]),65)||
      !im->sequence||
      im->phase<R403_BOOT_JOURNALS||im->phase>R403_BOOT_BOUND||im->registryBytes>R403_REGISTRY_BYTES||
      im->epoch!=b->epoch||im->namespaceId!=b->namespaceId||im->generation!=b->generation||
      im->owner!=b->owner||memcmp(im->scratchLeaf,b->scratchLeaf,sizeof(im->scratchLeaf))||
      im->stageDev!=b->storage.dev||im->stageIno!=b->storage.ino||im->stageMount!=b->storage.mount||
      im->sourceDev!=b->expectedSourceDev||im->sourceIno!=b->expectedSourceIno||
      memcmp(im->sourceHash,b->sourceHash,65)||!r40_hash(im->localReceiptHash)||
      !r40_hash(im->providerReceiptHash)||im->journalInodes[i]!=(uint64_t)st.st_ino||
      !im->journalReservations[i]||!im->objectTokens[i]||
      im->journalGenerations[i]!=im->journalReservations[i])return 0;
  }
  R403NamespaceImage *a=&b->work[0],*c=&b->work[1];
  if(a->sequence==c->sequence||(a->sequence>c->sequence?a->sequence-c->sequence:c->sequence-a->sequence)!=1||
    memcmp(a->journalReservations,c->journalReservations,sizeof(a->journalReservations))||
    memcmp(a->objectTokens,c->objectTokens,sizeof(a->objectTokens))||
    memcmp(a->journalInodes,c->journalInodes,sizeof(a->journalInodes)))return 0;
  R403NamespaceImage *latest=a->sequence>c->sequence?a:c;
  R403NamespaceImage *older=latest==a?c:a;
  if(latest->version<older->version)return 0;
  *out=latest;return 1;
}
/* Explicit new-format sideband inventory. Old v1/v2 journals with no A418
 * files stay readable as legacy inventory only. A partial sideband is never
 * treated as legacy absence. Nothing here restores an FD, session or lease. */
static inline int r420_reference_decode(int fd,R418ReferenceImage *im){
 uint32_t version=0;
 if(pread(fd,&version,sizeof(version),offsetof(R418ReferenceImage,version))!=sizeof(version))
  return 0;
 if(version==4)
  return r416_journal_read(fd,im,sizeof(*im),offsetof(R418ReferenceImage,sha),
   UINT32_C(0x41343138),4,1)&&r418_reference_shape(im);
 if(version<1||version>3)return 0;
 static R420LegacyReferenceImage legacy;
 if(!r416_journal_read(fd,&legacy,sizeof(legacy),offsetof(R420LegacyReferenceImage,sha),
   UINT32_C(0x41343138),version,1))return 0;
 memset(im,0,sizeof(*im));
 memcpy(im,&legacy,offsetof(R420LegacyReferenceImage,sha));
 memcpy(im->sha,legacy.sha,sizeof(im->sha));
 return r418_reference_shape(im); /* inventory only, old hash not relabelled */
}
static inline int r418_reference_recover(R403Bootstrap *b,const R403NamespaceImage *base){
 R418ReferenceJournal *j=&b->references;unsigned missing=0;int bad=0;
 for(unsigned i=0;i<2;i++){
  R418ReferenceSlot *s=&j->slots[i];
  int n=snprintf(s->leaf,sizeof(s->leaf),".a418-references-%016llx-%u",
   (unsigned long long)b->namespaceId,i);
  if(n<0||n>=(int)sizeof(s->leaf))return -1;
  /* Owner-loss inspection retains existing journal FDs. Never overwrite a
   * live descriptor with another open and lose custody of the original. */
  if(s->fd<0)
   s->fd=openat(b->storage.fd,s->leaf,O_RDONLY|O_NONBLOCK|O_CLOEXEC|O_NOFOLLOW|O_NOATIME);
  if(s->fd<0){if(errno==ENOENT)missing++;else bad=1;continue;}
  struct stat st,named;struct statx x={0};
  if(fstat(s->fd,&st)||!S_ISREG(st.st_mode)||st.st_uid!=geteuid()||st.st_nlink!=1||
    (st.st_mode&0777)!=0600||(uint64_t)st.st_dev!=b->storage.dev||
    fstatat(b->storage.fd,s->leaf,&named,AT_SYMLINK_NOFOLLOW)||
    named.st_dev!=st.st_dev||named.st_ino!=st.st_ino||
    syscall(SYS_statx,s->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
    !(x.stx_mask&STATX_MNT_ID)||x.stx_mnt_id!=b->storage.mount){bad=1;continue;}
  s->dev=st.st_dev;s->ino=st.st_ino;s->mount=x.stx_mnt_id;
  R418ReferenceImage *im=&j->work[i];
  if(!r420_reference_decode(s->fd,im)||
    (im->sequence&1U)!=i||im->epoch!=b->epoch||im->namespaceId!=b->namespaceId||
    im->namespaceGeneration!=b->generation||im->stageDev!=b->storage.dev||
    im->stageIno!=b->storage.ino||im->stageMount!=b->storage.mount||
    memcmp(im->sourceHash,b->sourceHash,65)||im->inodes[i]!=(uint64_t)st.st_ino)bad=1;
 }
 j->uncertain=1; /* quarantine inventory even when fully decoded */
 if(missing==2&&!bad)return 0;
 if(missing||bad)return -1;
 R418ReferenceImage *a=&j->work[0],*c=&j->work[1];
 R418ReferenceImage *latest=a->sequence>c->sequence?a:c,*older=latest==a?c:a;
 if(latest->sequence-older->sequence!=1||
   latest->bootstrapSequence!=base->sequence||memcmp(latest->bootstrapHash,base->sha,65)||
   older->bootstrapSequence>latest->bootstrapSequence||
   latest->bootstrapSequence-older->bootstrapSequence>1||
   memcmp(a->inodes,c->inodes,sizeof(a->inodes))||
   memcmp(a->reservations,c->reservations,sizeof(a->reservations))||
   a->guardian!=c->guardian||a->guardianStart!=c->guardianStart||
   !r418_reference_matches_base(latest,base))return -1;
 for(unsigned i=0;i<2;i++)
  if(latest->inodes[i]!=j->slots[i].ino)return -1;
 return 1;
}
static inline void r424_reference_quarantine(R418ReferenceImage *latest){
 /* Keep all original reference/observation identities in work[] for the
  * recovery reader, but explicitly quarantine every nonempty live record.
  * sha remains the historical bytes' hash; this is decoded inventory. */
 for(unsigned s=0;s<R418_SESSIONS;s++){
  if(latest->sessions[s].live)latest->sessions[s].quarantined=1;
  for(unsigned n=0;n<R418_REFERENCES;n++)
   if(latest->references[s][n].state&&latest->references[s][n].state!=R418_REF_TERMINAL)
    latest->references[s][n].state=R418_REF_QUARANTINED;
  if(latest->observations[s].state&&latest->observations[s].state!=R418_OBS_TERMINAL)
   latest->observations[s].state=R418_OBS_QUARANTINED;
 }
}
static inline int r403_recover_readonly(R403Bootstrap *b,R403NamespaceImage **out){
 if(!out)return 0;
 *out=NULL;
 if(r403_recovery_observer)(void)r403_recovery_observer(NULL,NULL);
 R403NamespaceImage *base=NULL;
 if(!r403_recover_base_raw(b,&base))return 0;
 int references=r418_reference_recover(b,base);
 R418ReferenceImage *ref=NULL;
 if(references>0)ref=b->references.work[0].sequence>b->references.work[1].sequence?
   &b->references.work[0]:&b->references.work[1];
 /* Only accepted pairs reach the observer. Legacy absence is explicit NULL;
  * a torn/mismatched sideband never produces dimensional facts. */
 int accepted=references>=0;
 if(accepted&&r403_recovery_observer)
  accepted=r403_recovery_observer(base,ref)==1;
 /* Even failure returns no raw/live inventory to a caller. Both levels are
  * normalized AFTER handoff. Hashes continue to identify historical bytes. */
 r416_inventory_quarantine(&base->ledger,base->objects,base->phases);
 if(ref)r424_reference_quarantine(ref);
 if(!accepted)return 0;
 *out=base;return 1;
}
/* 0 = no new-format pair exists, 1 = decoded quarantine inventory,
 * -1 = any partial/malformed/replayed pair. A -1 MUST NOT fall back to legacy
 * FREE state. No fd, reservation, provider lease or byte issuer is restored. */
static inline int r403_recovery_open(R403Bootstrap *b,int storage,pid_t owner,uint64_t epoch,
  uint64_t namespaceId,uint64_t generation,uint64_t sourceDev,uint64_t sourceIno,
  const char *sourceHash,R403NamespaceImage **out){
  if(!b||b->phase||!out||!epoch||!namespaceId||!generation||!sourceIno||!r40_hash(sourceHash))return -1;
  memset(b,0,sizeof(*b));b->storage.fd=b->payload.fd=-1;
  for(unsigned i=0;i<2;i++)b->slots[i].fd=-1;
  for(unsigned i=0;i<2;i++)b->references.slots[i].fd=-1;
  if(!r403_directory(storage,&b->storage))return -1;
  b->owner=owner;b->epoch=epoch;b->namespaceId=namespaceId;b->generation=generation;
  b->expectedSourceDev=sourceDev;b->expectedSourceIno=sourceIno;memcpy(b->sourceHash,sourceHash,65);
  snprintf(b->scratchLeaf,sizeof(b->scratchLeaf),"rahal-v2-stage-%ld-native",(long)owner);
  unsigned missing=0;int bad=0;
  for(unsigned i=0;i<2;i++){
    R403JournalSlot *s=&b->slots[i];struct stat st;struct statx x={0};
    snprintf(s->name,sizeof(s->name),".a403-journal-%016llx-%u",(unsigned long long)namespaceId,i);
    s->fd=openat(storage,s->name,O_RDONLY|O_NONBLOCK|O_CLOEXEC|O_NOFOLLOW|O_NOATIME);
    if(s->fd<0){if(errno==ENOENT)missing++;else bad=1;continue;}
    if(fstat(s->fd,&st)||!S_ISREG(st.st_mode)||st.st_uid!=geteuid()||st.st_nlink!=1||
      (st.st_mode&0777)!=0600||st.st_dev!=b->storage.dev||
      syscall(SYS_statx,s->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
      !(x.stx_mask&STATX_MNT_ID)||x.stx_mnt_id!=b->storage.mount)bad=1;
  }
  if(missing==2&&!bad){
    /* An orphan new sideband is evidence, not permission to create over it. */
    for(unsigned i=0;i<2;i++){
      char name[80];struct stat st;
      snprintf(name,sizeof(name),".a418-references-%016llx-%u",
        (unsigned long long)namespaceId,i);
      if(!fstatat(storage,name,&st,AT_SYMLINK_NOFOLLOW)||errno!=ENOENT)return -1;
    }
    return 0;
  }
  b->phase=R403_BOOT_QUARANTINED;
  if(bad||missing||!r403_recover_readonly(b,out))return -1;
  return 1;
}
#endif
