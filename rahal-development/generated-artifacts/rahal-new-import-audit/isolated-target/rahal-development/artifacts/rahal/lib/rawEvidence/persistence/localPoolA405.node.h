/* Native pre-existing object pool, NOT a filesystem metadata quota or an
 * external provider. It adopts no caller path/JS receipt and creates nothing.
 * Only the Guardian may transfer already-pinned exclusive descriptors here.
 * Physical inode/entry retention is real; future metadata-growth bounds are
 * UNKNOWN and cannot be manufactured from statfs/fallocate measurements. */
#ifndef RAHAL_LOCAL_POOL405
#define RAHAL_LOCAL_POOL405
#include "localStorageA40.node.h"
#define R405_POOL_SLOTS 64
enum {R405_POOL_EMPTY,R405_POOL_PINNED,R405_POOL_HELD,R405_POOL_QUARANTINED};
typedef struct {
  int fd;unsigned state,category,directory;
  uint64_t dev,ino,mount,bytes,blocks,epoch,namespaceId,generation,token,objectGeneration;
  char leaf[96],source[65];
} R405PoolSlot;
typedef struct {
  R405PoolSlot slots[R405_POOL_SLOTS];pid_t actor;
  uint64_t epoch,namespaceId,generation,dev,ino,mount;int root;
  unsigned initialized;
} R405LocalPool;
static inline int r405_pool_root(R405LocalPool *p){
  R403Directory now;
  return p&&p->initialized&&p->actor==getpid()&&r403_directory(p->root,&now)&&
    now.dev==p->dev&&now.ino==p->ino&&now.mount==p->mount;
}
static inline int r405_pool_init(R405LocalPool *p,int root,uint64_t epoch,
  uint64_t ns,uint64_t generation){
  R403Directory dir;
  if(!p||p->initialized||!epoch||!ns||!generation||!r403_directory(root,&dir))return 0;
  memset(p,0,sizeof(*p));p->root=root;p->actor=getpid();p->dev=dir.dev;
  p->ino=dir.ino;p->mount=dir.mount;p->epoch=epoch;p->namespaceId=ns;
  p->generation=generation;p->initialized=1;
  for(unsigned i=0;i<R405_POOL_SLOTS;i++)p->slots[i].fd=-1;
  return 1; /* root is borrowed from the Guardian, never closed here */
}
static inline int r405_pool_candidate413(const R405LocalPool *p,const R405PoolSlot *s){
  if(!p||!s||s->category>=10||s->fd<0||s->directory>1||
    (s->state!=R405_POOL_PINNED&&s->state!=R405_POOL_HELD)||
    !s->epoch||s->epoch!=p->epoch||!s->namespaceId||s->namespaceId!=p->namespaceId||
    !s->generation||s->generation!=p->generation||
    !memchr(s->leaf,0,sizeof(s->leaf))||!s->leaf[0]||
    strchr(s->leaf,'/')||!strcmp(s->leaf,".")||!strcmp(s->leaf,"..")||
    s->directory!=(s->category==R39_SCRATCH))return 0;
  const R403StorageSite *site=&r403_sites[s->category];
  const char *hash=r403_site_hash(site);
  return site->function&&strcmp(site->function,"<module>")&&
    site->scope!=R403_SCOPE_SOURCE&&s->token==site->token&&
    memchr(s->source,0,sizeof(s->source))&&r40_hash(hash)&&!strcmp(s->source,hash);
}
static inline int r405_pool_same(R405LocalPool *p,const R405PoolSlot *s){
  struct stat fd,named;struct statx x={0};
  if(!r405_pool_candidate413(p,s)||!r405_pool_root(p)||fstat(s->fd,&fd)||
    fstatat(p->root,s->leaf,&named,AT_SYMLINK_NOFOLLOW)||
    fd.st_dev!=s->dev||fd.st_ino!=s->ino||named.st_dev!=s->dev||named.st_ino!=s->ino||
    fd.st_uid!=geteuid()||fd.st_size<0||fd.st_blocks<0||
    (s->directory?(!S_ISDIR(fd.st_mode)||(fd.st_mode&0777)!=0700):
      (!S_ISREG(fd.st_mode)||(fd.st_mode&0777)!=0600||fd.st_nlink!=1))||
    (uint64_t)fd.st_size!=s->bytes||(uint64_t)fd.st_blocks!=s->blocks||
    syscall(SYS_statx,s->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
    !(x.stx_mask&STATX_MNT_ID)||x.stx_mnt_id!=s->mount||x.stx_mnt_id!=p->mount)return 0;
  return 1;
}
static inline int r405_pool_insert413(R405LocalPool *p,const R405PoolSlot *candidate){
  if(!r405_pool_same(p,candidate))return 0;
  unsigned freeSlot=R405_POOL_SLOTS;
  for(unsigned i=0;i<R405_POOL_SLOTS;i++){
    R405PoolSlot *s=&p->slots[i];
    if(s->state&&!memchr(s->leaf,0,sizeof(s->leaf)))return 0;
    if(s->state&&(s->fd==candidate->fd||(s->dev==candidate->dev&&s->ino==candidate->ino)||
      !strcmp(s->leaf,candidate->leaf)))return 0;
    if(!s->state&&freeSlot==R405_POOL_SLOTS)freeSlot=i;
  }
  if(freeSlot==R405_POOL_SLOTS)return 0;
  p->slots[freeSlot]=*candidate;return 1;
}
/* Only a source-derived canonical site may be adopted. Dynamic journal and
 * Scratch names are generated here, never accepted as arbitrary caller names.
 * The pinned FD is borrowed from the same native Guardian/bootstrap lifetime.
 * No duplicate, close or independently transferable ownership is introduced.
 * The pool is another retainer, NOT independent reference-closure proof. */
static inline int r405_pool_adopt(R405LocalPool *p,int fd,unsigned category,
  unsigned ordinal,pid_t owner){
  if(!r405_pool_root(p)||fd<0||category>=10||owner<=0)return 0;
  const R403StorageSite *site=&r403_sites[category];const char *hash=r403_site_hash(site);
  if(!r40_hash(hash)||category==R39_WORKER_FILES||category==R39_OTHER||
    site->scope==R403_SCOPE_SOURCE)return 0;
  R405PoolSlot candidate={.fd=fd,.category=category,.state=R405_POOL_PINNED,
    .epoch=p->epoch,.namespaceId=p->namespaceId,.generation=p->generation,
    .token=site->token,.directory=category==R39_SCRATCH};
  int n;
  if(category==R39_SCRATCH){
    if(ordinal)return 0;
    n=snprintf(candidate.leaf,sizeof(candidate.leaf),"rahal-v2-stage-%ld-native",(long)owner);
  }else if(category==R39_CLEANUP_JOURNAL){
    if(ordinal>1)return 0;
    n=snprintf(candidate.leaf,sizeof(candidate.leaf),".a403-journal-%016llx-%u",
      (unsigned long long)p->namespaceId,ordinal);
  }else{
    if(ordinal||!site->leaf)return 0;
    n=snprintf(candidate.leaf,sizeof(candidate.leaf),"%s",site->leaf);
  }
  if(n<0||n>=(int)sizeof(candidate.leaf))return 0;
  struct stat st;struct statx x={0};
  if(fstat(fd,&st)||st.st_size<0||st.st_blocks<0||
    syscall(SYS_statx,fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
    !(x.stx_mask&STATX_MNT_ID))return 0;
  candidate.dev=st.st_dev;candidate.ino=st.st_ino;candidate.mount=x.stx_mnt_id;
  candidate.bytes=(uint64_t)st.st_size;candidate.blocks=(uint64_t)st.st_blocks;
  memcpy(candidate.source,hash,65);
  return r405_pool_insert413(p,&candidate);
}
/* Adopt only an actual R40Local object from the Guardian's own finite array.
 * This is NOT an Owner path/category request. Static and dynamic names are
 * independently re-derived before any slot changes; dynamic Worker/Other
 * adoption does not relax their RPC ownerRequest=0 restriction.
 *
 * p must be the Scratch pool, NOT the bootstrap journal pool. A shared device
 * or common ancestor is insufficient: directory dev/ino/mount/namespace must
 * all match. The actual engine_native_create402 caller invokes this before
 * transferring its created descriptor to the Owner.
 */
static inline int r405_pool_adopt_object413(R405LocalPool *p,R40Local *local,
  R40LocalObject *object){
  if(!p||!local||!object||!r405_pool_root(p)||!local->initialized||
    !local->journalReady||!local->metadataReserved||!r39_owner(local->issuer)||
    p->dev!=local->dev||p->ino!=local->ino||p->mount!=local->mount||
    p->namespaceId!=local->namespaceId||p->generation!=local->namespaceGeneration||
    p->epoch!=local->namespaceEpoch)return 0;
  uintptr_t at=(uintptr_t)object,base=(uintptr_t)local->objects;
  if(at<base||at>=base+sizeof(local->objects)||(at-base)%sizeof(*object))return 0;
  size_t index=(at-base)/sizeof(*object);
  if(object->category>=10||object->state!=R39_HELD||object->fd<0||
    object->epoch!=p->epoch||!object->generation||
    local->phases[index]!=R402_SYNC_COMMITTED||
    !r40_local_identity(local,object))return 0;
  const R403StorageSite *site=&r403_sites[object->category];
  const char *hash=r403_site_hash(site);
  if(!hash||!r40_hash(hash)||site->scope!=R403_SCOPE_SCRATCH||
    object->sourceToken!=site->token)return 0;
  char leaf[96];
  if(object->category==R39_SQLITE_TEMP&&
    r420_temp_kind(object->name,object->epoch,object->generation,(unsigned)index)){
    if(!site->leaf||!r403_site_request(object->category,object->sourceToken,site->leaf,
      strlen(site->leaf)+1,R403_SCOPE_SCRATCH,R403_CREATE,0))return 0;
    memcpy(leaf,object->name,strlen(object->name)+1);
  }else if(site->leaf){
    if(!r403_site_request(object->category,object->sourceToken,object->name,
      sizeof(object->name),R403_SCOPE_SCRATCH,R403_CREATE,0))return 0;
    if(snprintf(leaf,sizeof(leaf),"%s",site->leaf)>=(int)sizeof(leaf))return 0;
  }else{
    if(!r408_dynamic_site(object->category,object->sourceToken,R403_SCOPE_SCRATCH,R403_CREATE)||
      !r408_dynamic_leaf(leaf,sizeof(leaf),site,object->epoch,object->generation,
        (unsigned)index,R40_LOCAL_SLOTS)||strcmp(leaf,object->name))return 0;
  }
  struct stat st;
  if(fstat(object->fd,&st)||st.st_size<0||st.st_blocks<0)return 0;
  R405PoolSlot candidate={.fd=object->fd,.category=object->category,.state=R405_POOL_PINNED,
    .epoch=p->epoch,.namespaceId=p->namespaceId,.generation=p->generation,
    .objectGeneration=object->generation,.token=object->sourceToken,
    .dev=object->dev,.ino=object->ino,.mount=object->mount,
    .bytes=(uint64_t)st.st_size,.blocks=(uint64_t)st.st_blocks};
  memcpy(candidate.source,hash,65);
  memcpy(candidate.leaf,leaf,strlen(leaf)+1);
  return r405_pool_insert413(p,&candidate);
}
/* Claim a real existing object; no creation, growth, rename, unlink or FREE
 * transition. An uncertain identity retains the slot and its descriptor. */
static inline R405PoolSlot *r405_pool_claim(R405LocalPool *p,unsigned category,
  uint64_t token,uint64_t epoch,uint64_t ns,uint64_t generation,const char *source){
  if(!r405_pool_root(p)||category>=10||!r40_hash(source)||
    epoch!=p->epoch||ns!=p->namespaceId||generation!=p->generation||
    token!=r403_sites[category].token||strcmp(source,r403_site_hash(&r403_sites[category])))return NULL;
  for(unsigned i=0;i<R405_POOL_SLOTS;i++){
    R405PoolSlot *s=&p->slots[i];
    if(s->state!=R405_POOL_PINNED||s->category!=category)continue;
    if(strcmp(s->source,source)||!r405_pool_same(p,s)){s->state=R405_POOL_QUARANTINED;return NULL;}
    s->state=R405_POOL_HELD;return s;
  }
  return NULL;
}
#endif
