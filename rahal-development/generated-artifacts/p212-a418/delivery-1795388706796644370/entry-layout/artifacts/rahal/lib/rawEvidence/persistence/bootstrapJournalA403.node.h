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
enum {R403_BOOT_EMPTY,R403_BOOT_RESERVED,R403_BOOT_JOURNALS,R403_BOOT_DIRECTORY_INTENT,R403_BOOT_ROOT,
  R403_BOOT_REGISTERED,R403_BOOT_BOUND,R403_BOOT_QUARANTINED};
typedef struct {uint64_t dev,ino,mount;int fd;} R403Directory;
typedef struct {
  uint64_t epoch,namespaceId,generation,dev,mount,stageIno,expires;
  R40ProviderQuantity categories[10];
  char sourceHash[65],receiptHash[65],providerVolume[96];
} R403LocalReceipt;
/* Native adapter boundary. There is no installed local metadata allocator
 * authority in this workspace. An absent verifier is UNKNOWN, never success.
 * Its implementation must independently authenticate the actual local lease;
 * a JS Boolean, filled struct, quantity, or plain hash is not a verifier. */
typedef struct {
  int (*reserve)(int,const R40ProviderQuantity[10],uint64_t,uint64_t,uint64_t,R403LocalReceipt *);
  int (*verify)(const R403LocalReceipt *,int,uint64_t,const char *);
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
} R403Bootstrap;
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
  return now>0&&p&&p->verify&&p->state==R40_PROVIDER_RESERVED&&r40_hash(p->signedHash)&&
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
  for(unsigned i=0;i<2;i++)if(b->slots[i].reservation)(void)r39_quarantine(b->issuer,b->slots[i].reservation);
  if(b->directoryReservation)(void)r39_quarantine(b->issuer,b->directoryReservation);
  return 0; /* no unlink/close/retry can silently return a byte charge */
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
  A24Sha h;a24sha_init(&h);a24sha_update(&h,(const unsigned char *)im,offsetof(R403NamespaceImage,sha));
  a24sha_final(&h,im->sha);unsigned slot=(unsigned)(im->sequence&1U);
  int ok=r39_io(b->slots[slot].fd,im,sizeof(*im),1)&&!fsync(b->slots[slot].fd)&&
    !fsync(b->storage.fd)&&(!l||!fsync(l->root));
  b->busy=0;if(!ok)return r403_quarantine(b);
  b->sequence=im->sequence;b->phase=phase;return 1;
}
/* Plan before effects. Native metadata authority and real provider proof are
 * independent prerequisites. No missing service is replaced by fixture data. */
static inline int r403_bootstrap_provision(R403Bootstrap *b,R39Ledger *issuer,int storage,
  pid_t owner,uint64_t epoch,uint64_t namespaceId,uint64_t generation,const char *sourceHash,
  const R403LocalAuthority *authority,R40Provider *provider,uint64_t sourceDev,uint64_t sourceIno){
  if(b->phase||!r39_owner(issuer)||!r39_complete_policy(issuer)||owner<=0||!epoch||!namespaceId||
    !generation||!sourceIno||!r40_hash(sourceHash)||!authority||!authority->reserve||!authority->verify||
    !provider)return 0;
  memset(b,0,sizeof(*b));b->storage.fd=b->payload.fd=-1;
  for(unsigned i=0;i<2;i++)b->slots[i].fd=-1;
  if(!r403_directory(storage,&b->storage))return 0;
  b->issuer=issuer;b->authority=authority;b->provider=provider;b->owner=owner;b->epoch=epoch;
  b->namespaceId=namespaceId;b->generation=generation;memcpy(b->sourceHash,sourceHash,65);
  b->expectedSourceDev=sourceDev;b->expectedSourceIno=sourceIno;
  if(snprintf(b->scratchLeaf,sizeof(b->scratchLeaf),"rahal-v2-stage-%ld-native",(long)owner)>=(int)sizeof(b->scratchLeaf))return 0;
  struct statvfs fs;uint64_t rounded;
  if(fstatvfs(storage,&fs)||!r39_round(sizeof(R403NamespaceImage),fs.f_frsize,&rounded)||rounded>INT64_MAX||
    rounded<R403_REGISTRY_BYTES)return 0;
  R40ProviderQuantity required[10]={{0}};
  required[R39_CLEANUP_JOURNAL]=(R40ProviderQuantity){.bytes=2*(rounded-R403_REGISTRY_BYTES),.inodes=2,.entries=2};
  required[R39_REGISTRY].bytes=2*R403_REGISTRY_BYTES;
  required[R39_SCRATCH]=(R40ProviderQuantity){.inodes=1,.entries=1};
  /* Actual metadata maxima must be provided by the authenticated local
   * allocator. Quantities above derive only payload/objects, not FS metadata. */
  if(authority->reserve(storage,required,epoch,namespaceId,generation,&b->metadata)!=1||
    !r403_metadata_valid(b))return r403_quarantine(b);
  for(unsigned c=0;c<10;c++){
    const R40ProviderQuantity *q=&b->metadata.categories[c];
    if(q->bytes<required[c].bytes||q->inodes<required[c].inodes||q->entries<required[c].entries)
      return r403_quarantine(b);
    if(c!=R39_CLEANUP_JOURNAL&&c!=R39_REGISTRY&&c!=R39_SCRATCH&&
      (q->bytes||q->metadata||q->inodes||q->entries))return r403_quarantine(b);
  }
  if(!b->metadata.categories[R39_CLEANUP_JOURNAL].metadata||
    !b->metadata.categories[R39_SCRATCH].metadata)return r403_quarantine(b);
  /* Reserve all bytes in R39 before the first O_CREAT/mkdirat. The registry
   * occupies an independently bounded region inside each native journal
   * image; its bytes are subtracted from the cleanup-journal data charge. */
  for(unsigned i=0;i<2;i++){
    R403JournalSlot *s=&b->slots[i];s->generation=generation;s->rounded=rounded;
    s->object=UINT64_C(0xa403000000000000)^namespaceId^(uint64_t)(i+1);
    if(!s->object)return r403_quarantine(b);
    uint64_t request[2][10]={{0}};
    uint64_t cleanup=rounded-R403_REGISTRY_BYTES,registry=R403_REGISTRY_BYTES;
    if(!i){
      const R40ProviderQuantity *j=&b->metadata.categories[R39_CLEANUP_JOURNAL],*r=&b->metadata.categories[R39_REGISTRY];
      if(!r40_add(cleanup,j->bytes-required[R39_CLEANUP_JOURNAL].bytes,&cleanup)||
        !r40_add(cleanup,j->metadata,&cleanup)||
        !r40_add(registry,r->bytes-required[R39_REGISTRY].bytes,&registry)||
        !r40_add(registry,r->metadata,&registry))return r403_quarantine(b);
    }
    request[R39_STORAGE][R39_CLEANUP_JOURNAL]=cleanup;
    request[R39_STORAGE][R39_REGISTRY]=registry;
    if(r39_reserve(issuer,s->object,epoch,request,&s->reservation)!=R39_OK)return r403_quarantine(b);
    s->generation=s->reservation;
    if(snprintf(s->name,sizeof(s->name),".a403-journal-%016llx-%u",
      (unsigned long long)namespaceId,i)>=(int)sizeof(s->name))return r403_quarantine(b);
  }
  uint64_t directory[2][10]={{0}};
  if(!r40_add(b->metadata.categories[R39_SCRATCH].bytes,b->metadata.categories[R39_SCRATCH].metadata,
    &directory[R39_STORAGE][R39_SCRATCH]))return r403_quarantine(b);
  if(r39_reserve(issuer,UINT64_C(0xa403100000000000)^namespaceId,epoch,directory,&b->directoryReservation)!=R39_OK)
    return r403_quarantine(b);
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
    s->fd=openat(held,s->name,O_RDWR|O_CREAT|O_EXCL|O_CLOEXEC|O_NOFOLLOW,0600);
    struct stat st;struct statx x={0};
    if(s->fd<0||fstat(s->fd,&st)||!S_ISREG(st.st_mode)||st.st_nlink!=1||st.st_uid!=geteuid()||
      st.st_size||st.st_dev!=b->storage.dev||(st.st_mode&0777)!=0600||
      syscall(SYS_statx,s->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
      !(x.stx_mask&STATX_MNT_ID)||x.stx_mnt_id!=b->storage.mount)return r403_quarantine(b);
    s->dev=st.st_dev;s->ino=st.st_ino;s->mount=x.stx_mnt_id;
    if(fallocate(s->fd,FALLOC_FL_KEEP_SIZE,0,(off_t)rounded)||
      ftruncate(s->fd,sizeof(R403NamespaceImage))||fsync(s->fd))return r403_quarantine(b);
  }
  if(fsync(held)||!r403_record_for(b,NULL,R403_BOOT_JOURNALS,R39_CLEANUP_JOURNAL)||
    !r403_record_for(b,NULL,R403_BOOT_JOURNALS,R39_CLEANUP_JOURNAL))
    return r403_quarantine(b);
  return 1;
}
static inline int r403_namespace_commit(R40Local *l,R40LocalObject *o,unsigned phase){
  R403Bootstrap *b=l->journalContext;
  uintptr_t at=(uintptr_t)o,start=(uintptr_t)l->objects;
  if(!b||!l->journalReady||b->phase!=R403_BOOT_BOUND||l->namespaceId!=b->namespaceId||
    l->namespaceGeneration!=b->generation||l->namespaceEpoch!=b->epoch||
    at<start||at>=start+sizeof(l->objects)||(at-start)%sizeof(*o))return 0;
  size_t index=(at-start)/sizeof(*o);unsigned previous=l->phases[index];
  int checkpoint=phase==R402_RPC_CHECKPOINT;
  if(checkpoint){
    if(previous<R402_IDENTITY_VERIFIED||previous>R402_SYNC_COMMITTED||o->state!=R39_HELD)return 0;
    phase=previous; /* not a new materialization/data-durability assertion */
  }
  if(phase==R402_PROVIDER_RELEASED||phase==R402_FINAL_RELEASED||phase>R402_QUARANTINED||
    (!checkpoint&&
    (phase!=R402_QUARANTINED&&(previous==R402_QUARANTINED||
      (phase!=previous+1&&!(phase==previous&&phase==R402_SYNC_COMMITTED))))))return 0;
  l->phases[index]=phase;
  if(!r403_record_for(b,l,R403_BOOT_BOUND,o->category)){l->journalReady=0;return 0;}
  l->journalSequence=b->sequence;
  return 1;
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
  /* Only completed authenticated reservations and a durable bind set ready.
   * Initialization, caller flags, and inode equality cannot set these bits. */
  if(!r403_record_for(b,l,R403_BOOT_BOUND,R39_SCRATCH)){l->durable=NULL;l->journalContext=NULL;return 0;}
  l->journalSequence=b->sequence;l->metadataReserved=1;l->journalReady=1;return 1;
}
/* Reads are inventory-only. A valid image never restores a live issuer, FD,
 * provider reservation, metadata lease, or reusable slot. Both slots must
 * validate; a torn newer slot is not permission to fall back to older FREE. */
static inline int r403_recover_readonly(R403Bootstrap *b,R403NamespaceImage **out){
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
  r416_inventory_quarantine(&latest->ledger,latest->objects,latest->phases);
  *out=latest;return 1;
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
  if(missing==2&&!bad)return 0;
  b->phase=R403_BOOT_QUARANTINED;
  if(bad||missing||!r403_recover_readonly(b,out))return -1;
  return 1;
}
#endif
