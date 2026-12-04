/* Guardian side of the EXISTING authenticated A27 SCM_RIGHTS handoff.
 * Not another source issuer, namespace registry, SQLite wrapper or release
 * authority. Captures exact custody before consuming either descriptor.
 * Caller/FD numbers are diagnostics, not OFD/mapping/SQLite engine proof. */
#ifndef RAHAL_ORIGINAL_SOURCE_CUSTODY431
#define RAHAL_ORIGINAL_SOURCE_CUSTODY431
#include "sourceCloseProtocolA434.node.h"
#include "originalBridgeA436.node.h"
enum {R431_EMPTY,R431_TRANSFERRING,R431_PINNED,R431_UNCERTAIN,R431_LOCAL_CLOSED};
typedef struct {
 unsigned phase,index,ownerWrapperUnknown;
 int previousFd,incomingFd;
 uint32_t diagnosticOwnerFd;
 unsigned ownerFdState; /* 0 outstanding, 1 closing, 2 observed close, 3 uncertain */
 uint64_t ownerCloseSerial;
 uint64_t wrapperSerial;
 unsigned wrapperState;
 uint64_t epoch,namespaceId,namespaceGeneration,reservation,ownerStart;
 pid_t owner;
 A27Source identity;
 R423Checkpoint baselineCheckpoint;
} R431OriginalCustody;
static R431OriginalCustody original_custody431[3];
#define R431_SOURCE_WORKSPACE_BYTES sizeof(original_custody431)
static int r431_source_same(const A27Source *a,const A27Source *b){
 /* All semantic fields, including the complete digest and precise times.
  * A27Source has tail padding: struct byte equality is not file identity. */
 return a&&b&&a->dev==b->dev&&a->ino==b->ino&&a->size==b->size&&
  a->mode==b->mode&&a->nlink==b->nlink&&a->uid==b->uid&&
  a->mtime==b->mtime&&a->mtimeNs==b->mtimeNs&&
  a->ctime==b->ctime&&a->ctimeNs==b->ctimeNs&&a->mount==b->mount&&
  !memcmp(a->sha,b->sha,sizeof(a->sha));
}
static int r431_prepare(unsigned index,int incoming,uint32_t ownerFd,
 const A27Source *observed){
 if(index>=3||incoming<0||source[index]<0||incoming==source[index]||
   original_custody431[index].phase||!observed||!observed->ino||
   !r431_source_same(observed,&state.sources[index])||
   !root_reservation39||!sealed_baseline||
   !r431_source_same(&sealed_baseline->sources[index],observed)||
   source_controls423.issuer!=&engine39||!source_controls423.initialized||
   source_controls423.namespaceEpoch!=state.ownerStart||
   !source_controls423.namespaceId||!source_controls423.namespaceGeneration||
   source_controls423.root!=root||!r403_metadata_valid(&bootstrap403)||
   !r403_provider_valid(&bootstrap403))return 0;
 const R39Obligation *hold=r39_find(&engine39,root_reservation39);
 const R40LocalObject *baseline=&source_controls423.objects[R40_LOCAL_SLOTS-2];
 R422MetadataSlot *slot=r422_dynamic_slot(&engine39,baseline->reservation);
 if(!hold||hold->state!=R39_HELD||hold->actorEpoch!=state.ownerStart||
   hold->object!=state.rootIno||baseline->fd!=baseline_fd||
   !slot||slot->state!=R422_META_SETTLED||
   slot->accepted.context!=&source_controls423||
   slot->accepted.index!=R40_LOCAL_SLOTS-2||
   slot->accepted.phase!=R402_SYNC_COMMITTED||
   slot->accepted.reservation!=baseline->reservation||
   slot->accepted.object!=baseline->generation||
   !slot->accepted.serial||!slot->accepted.sequence||
   !slot->accepted.referenceSequence||
   !r40_hash(slot->accepted.baseHash)||!r40_hash(slot->accepted.referenceHash))return 0;
 int flags=fcntl(incoming,F_GETFL);
 if(flags<0||(flags&O_ACCMODE)!=O_RDONLY)return 0;
 original_custody431[index]=(R431OriginalCustody){.phase=R431_TRANSFERRING,
  .index=index,.ownerWrapperUnknown=1,.previousFd=source[index],.incomingFd=incoming,
  .diagnosticOwnerFd=ownerFd,.epoch=state.ownerStart,.owner=state.owner,
  .ownerStart=state.ownerStart,.namespaceId=source_controls423.namespaceId,
  .namespaceGeneration=source_controls423.namespaceGeneration,.reservation=root_reservation39,
  .identity=*observed,.baselineCheckpoint=slot->accepted};
 return 1;
}
static int r431_complete(unsigned index,int closed){
 if(index>=3)return 0;
 R431OriginalCustody *s=&original_custody431[index];
 if(s->phase!=R431_TRANSFERRING||s->previousFd!=source[index]||
   s->epoch!=state.ownerStart||s->owner!=state.owner||
   s->reservation!=root_reservation39||!closed){
  s->phase=R431_UNCERTAIN;return 0;
 }
 /* Only the real syscall's unambiguous success permits publishing the new
  * pin. On EINTR/error neither FD is retried, forgotten, or used to ACK. */
 source[index]=s->incomingFd;s->previousFd=-1;s->phase=R431_PINNED;
 return 1;
}
static int r431_local_close(unsigned index,int fd,int closed){
 if(index>=3)return 0;
 R431OriginalCustody *s=&original_custody431[index];
 if(!s->phase)return 1; /* initial Guardian pin, before Owner handoff */
 if(s->phase!=R431_PINNED||fd!=s->incomingFd||!closed){
  s->phase=R431_UNCERTAIN;return 0;
 }
 s->incomingFd=-1;s->phase=R431_LOCAL_CLOSED;
 /* This acknowledges ONLY Guardian's one descriptor. Source wrapper,
  * inherited OFDs, engine and mappings remain independently unknown. */
 return 1;
}
static int r431_owner_close_event(const A27Message *m){
 int phase=r434_close_phase(m);
 if(!phase||m->index>=3||m->owner!=state.owner||!m->offset34||
  m->rootDev!=state.rootDev||m->rootIno!=state.rootIno)return 0;
 R431OriginalCustody *s=&original_custody431[m->index];
 if(s->phase!=R431_PINNED||s->owner!=state.owner||s->ownerStart!=state.ownerStart||
  s->epoch!=state.ownerStart||s->reservation!=root_reservation39||
  s->diagnosticOwnerFd!=m->originalFd)return 0;
 if(phase==1){
  if(s->ownerFdState||s->ownerCloseSerial||m->bytes34||m->error34)return 0;
  s->ownerCloseSerial=m->offset34;s->ownerFdState=1;return 1;
 }
 if(s->ownerFdState!=1||s->ownerCloseSerial!=m->offset34||
   m->bytes34>1||(m->bytes34==1?m->error34!=0:m->error34==0))return 0;
 s->ownerFdState=m->bytes34==1?2:3;
 /* ACK that this observation was retained, not that an OFD/SQLite wrapper,
  * mapping, duplicate or inherited actor released its obligations. */
 return 1;
}
static int r431_original_grant436(R436Grant *out){
 if(!out||!sealed_baseline||!intact()||!engine_root_held39()||
  !r403_metadata_valid(&bootstrap403)||!r403_provider_valid(&bootstrap403)||
  source_controls423.issuer!=&engine39||source_controls423.root!=root||
  !source_controls423.initialized||source_controls423.namespaceEpoch!=state.ownerStart||
  !source_controls423.namespaceId||!source_controls423.namespaceGeneration)return 0;
 struct stat journal;
 if(!fstatat(root,"catalog.sqlite-journal",&journal,AT_SYMLINK_NOFOLLOW)||errno!=ENOENT)return 0;
 const R40LocalObject *baseline=&source_controls423.objects[R40_LOCAL_SLOTS-2];
 R422MetadataSlot *slot=r422_dynamic_slot(&engine39,baseline->reservation);
 if(baseline->fd!=baseline_fd||!baseline->sourceToken||!slot||
  slot->state!=R422_META_SETTLED||slot->accepted.context!=&source_controls423||
  slot->accepted.index!=R40_LOCAL_SLOTS-2||
  slot->accepted.reservation!=baseline->reservation||
  slot->accepted.object!=baseline->generation||!slot->accepted.serial||
  slot->accepted.phase!=R402_SYNC_COMMITTED||!slot->accepted.sequence||
  !slot->accepted.referenceSequence||!r40_hash(slot->accepted.baseHash)||
  !r40_hash(slot->accepted.referenceHash))return 0;
 R436Grant grant={.abi=436,.bytes=sizeof(grant),.epoch=state.ownerStart,
  .namespaceId=source_controls423.namespaceId,
  .namespaceGeneration=source_controls423.namespaceGeneration,
  .reservation=root_reservation39,.object=sealed_baseline->sources[0].ino,.sourceToken=baseline->sourceToken,
  .journalAbsent=1};
 _Static_assert(sizeof(R436Identity)==sizeof(A27Source),"source identity native ABI");
 memcpy(grant.source,sealed_baseline->sources,sizeof(grant.source));
 for(unsigned i=0;i<32;i++){
  unsigned n=0;
  if(sscanf(slot->accepted.baseHash+2*i,"%2x",&n)!=1)return 0;
  grant.checkpoint[i]=(unsigned char)n;
 }
 *out=grant;return 1;
}
static int r431_wrapper_event436(const A27Message *m){
 if(!m||!memchr(m->phase,0,sizeof(m->phase))||m->index>=3||m->owner!=state.owner||!m->offset34||
  m->rootDev!=state.rootDev||m->rootIno!=state.rootIno)return 0;
 R431OriginalCustody *s=&original_custody431[m->index];
 if(s->phase!=R431_PINNED||s->owner!=state.owner||s->ownerStart!=state.ownerStart||
  s->reservation!=root_reservation39||s->diagnosticOwnerFd!=m->originalFd)return 0;
 if(!strcmp(m->phase,R436_BOUND)){
  if(s->wrapperState||s->wrapperSerial||s->ownerFdState||m->bytes34!=1)return 0;
  s->wrapperSerial=m->offset34;s->wrapperState=1;return 1;
 }
 if(strcmp(m->phase,R436_RETIRED)||s->wrapperState!=1||
  s->wrapperSerial!=m->offset34||m->bytes34>1)return 0;
 s->wrapperState=m->bytes34&&s->ownerFdState==2?2:3;
 if(s->wrapperState==2)s->ownerWrapperUnknown=0;
 return 1; /* local observation only: other holders still gate global release */
}
#endif
