/* A418 reference sideband, independent of the immutable A403 v2 layout.
 * These are recovery INVENTORY records, never restored FD/grant authority.
 * The bootstrap issuer reserves two real files before provisioning them.
 * A torn/absent half, stale source or pair mismatch is quarantine, not FREE.
 */
#ifndef RAHAL_REFERENCE_JOURNAL418
#define RAHAL_REFERENCE_JOURNAL418
#include <stdint.h>
#include <stddef.h>
#include <sqlite3.h>
#include "guardianWireA415.node.h"
#define R418_SESSIONS 8
#define R418_REFERENCES 16
enum {R418_REF_EMPTY,R418_REF_ISSUED,R418_REF_OPEN,R418_REF_CLOSED,
 R418_REF_TERMINAL,R418_REF_QUARANTINED};
enum {R418_OBS_EMPTY,R418_OBS_INTENT,R418_OBS_OBSERVED,
 R418_OBS_TERMINAL,R418_OBS_QUARANTINED};
enum {R420_OBSERVE_ACCESS=1,R420_OBSERVE_DELETE_PROBE=2};
typedef struct {
 uint64_t id,actor,actorStart,guardian,guardianStart,socketDev,socketIno,
  sequence,namespaceId,namespaceGeneration;
 /* v1 required zero; v2 records exact-child reap and descriptor custody.
  * This is not a storage/provider/resource-release acknowledgement. */
 uint32_t live,bound,quarantined,lifecycle;
} R418SessionRecord;
enum {R418_ACTOR_REAPED=1,R418_SOCKET_CLOSED=2,R418_PIDFD_CLOSED=4,
 R418_CLOSE_UNCERTAIN=8};
typedef struct {
 uint64_t session,connection,objectToken,reservation,generation,namespaceId,
  namespaceGeneration,ofdGeneration,fileDev,fileIno,fileMount,
  ticket,cleanup,admittedSequence,maximum;
 int64_t offset,length,progress,deadline,observed;
 uint32_t state,openFlags,lock,operation,operationFlags,operationState,
  result,dirty,category,afterVerified;
 /* Frozen legacy-prefix fields always remain zero. Sideband v4 carries
  * connected SHM authority in separate explicitly versioned records; never
  * reinterpret these historical zero-only fields. */
 uint64_t shmLease,shmPages,shmSharedMask,shmExclusiveMask;
} R418ReferenceRecord;
typedef struct {
 uint64_t session,connection,ticket,namespaceId,namespaceGeneration,
  rootDev,rootIno,rootMount,sourceToken,maximum,cleanup;
 uint32_t state,category,flags,result;
 int64_t observed;
 char leaf[80],siteHash[65];
 /* Forward-only sideband v3 uses one formerly-zero tail byte. v1/v2
  * retain their zero-tail interpretation and unchanged byte length. */
 unsigned char operation,reserved[6];
} R418ObservationRecord;
#define R420_REFERENCE_PREFIX \
 uint32_t magic,version,bytes,reserved; \
 uint64_t sequence,bootstrapSequence,epoch,namespaceId,namespaceGeneration, \
  guardian,guardianStart,stageDev,stageIno,stageMount; \
 uint64_t inodes[2],reservations[2]; \
 char sourceHash[65],bootstrapHash[65]; \
 unsigned char hashPadding[6]; \
 R418SessionRecord sessions[R418_SESSIONS]; \
 R418ReferenceRecord references[R418_SESSIONS][R418_REFERENCES]; \
 R418ObservationRecord observations[R418_SESSIONS];
typedef struct {
 R420_REFERENCE_PREFIX
 char sha[65];
 unsigned char tailPadding[7];
} R420LegacyReferenceImage;
typedef struct {
 R420_REFERENCE_PREFIX
 R420SharedObjectRecord sharedObjects[R420_SHARED_OBJECTS];
 R420SharedReferenceRecord sharedReferences[R418_SESSIONS][R418_REFERENCES];
 char sha[65];
 unsigned char tailPadding[7];
} R418ReferenceImage;
#undef R420_REFERENCE_PREFIX
typedef struct {
 int fd;uint64_t reservation,object,dev,ino,mount,rounded;
 char leaf[80];
} R418ReferenceSlot;
typedef struct {
 R418ReferenceSlot slots[2];
 uint64_t sequence;unsigned ready,busy,uncertain;
 R418ReferenceImage work[2];
} R418ReferenceJournal;
/* Private Guardian compilation unit supplies the snapshot, not an RPC/JS
 * caller. Snapshot failure cannot be replaced with an empty authority table. */
static inline int r418_reference_shape(const R418ReferenceImage *im){
 if(!im||im->magic!=UINT32_C(0x41343138)||
   (im->version<1||im->version>4)||
   im->bytes!=(im->version<4?sizeof(R420LegacyReferenceImage):sizeof(*im))||
   im->reserved||!im->sequence||!im->bootstrapSequence||
   !im->epoch||!im->namespaceId||!im->namespaceGeneration||!im->guardian||
   !im->guardianStart||!r40_hash(im->sourceHash)||!r40_hash(im->bootstrapHash)||
   !im->inodes[0]||!im->inodes[1]||im->inodes[0]==im->inodes[1]||
   !im->reservations[0]||!im->reservations[1]||
   im->reservations[0]==im->reservations[1])return 0;
 for(unsigned i=0;i<sizeof(im->hashPadding);i++)if(im->hashPadding[i])return 0;
 for(unsigned i=0;i<sizeof(im->tailPadding);i++)if(im->tailPadding[i])return 0;
 for(unsigned s=0;s<R418_SESSIONS;s++){
  const R418SessionRecord *a=&im->sessions[s];
  if((im->version==1?a->lifecycle!=0:a->lifecycle>15)||
    a->live>1||a->bound>1||a->quarantined>1||
    ((a->lifecycle&~R418_ACTOR_REAPED)&&!(a->lifecycle&R418_ACTOR_REAPED)))return 0;
  if(a->live&&(!a->id||!a->actor||!a->actorStart||
    a->guardian!=im->guardian||a->guardianStart!=im->guardianStart||
    !a->socketIno||(a->bound&&(a->namespaceId!=im->namespaceId||
      a->namespaceGeneration!=im->namespaceGeneration))))return 0;
  for(unsigned prior=0;prior<s;prior++)
   if(a->live&&im->sessions[prior].live&&
     (a->id==im->sessions[prior].id||
      (a->actor==im->sessions[prior].actor&&a->actorStart==im->sessions[prior].actorStart)))
    return 0;
  for(unsigned n=0;n<R418_REFERENCES;n++){
   const R418ReferenceRecord *r=&im->references[s][n];
   const R420SharedReferenceRecord *m=&im->sharedReferences[s][n];
   if(m->state>R420_MAP_QUARANTINED||m->reserved||m->sharedLocks>255||
     m->exclusiveLocks>255||(m->sharedLocks&m->exclusiveLocks))return 0;
   if(m->state){
    if(im->version<4||!r->state||!a->live||!m->identity.lease||
      m->identity.session!=a->id||m->identity.epoch!=im->epoch||
      m->identity.namespaceId!=im->namespaceId||
      m->identity.namespaceGeneration!=im->namespaceGeneration||
      m->identity.mainReservation!=r->reservation||
      m->identity.mainGeneration!=r->generation||!m->identity.ino||
      !m->identity.mount||m->identity.capacity!=R420_SHM_CAPACITY||
      m->identity.pageBytes!=R420_SHM_PAGE_BYTES||
      m->pendingPage>=R420_SHM_PAGES)return 0;
    if(m->state==R420_MAP_TERMINAL&&(m->mapped[0]||m->mapped[1]||
      m->pendingSequence||m->sharedLocks||m->exclusiveLocks))return 0;
    if(m->state!=R420_MAP_QUARANTINED&&
      (m->deleteRequested>1||
       (m->state==R420_MAP_OFFERED&&!m->pendingSequence)||
       (m->state==R420_MAP_UNMAPPING&&!m->pendingSequence)))return 0;
    unsigned found=0;
    for(unsigned k=0;k<R420_SHARED_OBJECTS;k++){
     const R420SharedObjectRecord *b=&im->sharedObjects[k];
     if(!b->live||b->reservation!=m->identity.reservation)continue;
     if(b->generation!=m->identity.generation||
       b->mainReservation!=m->identity.mainReservation||
       b->mainGeneration!=m->identity.mainGeneration||b->dev!=m->identity.dev||
       b->ino!=m->identity.ino||b->mount!=m->identity.mount||
       b->capacity!=m->identity.capacity||
       (b->descriptorClosed&&m->state!=R420_MAP_TERMINAL))return 0;
     found++;
    }
    if(found!=1)return 0;
   }
   if(r->state>R418_REF_QUARANTINED||r->shmLease||r->shmPages||
     r->shmSharedMask||r->shmExclusiveMask)return 0;
   if(!r->state)continue;
   if(!a->live||r->session!=a->id||!r->connection||!r->objectToken||
     !r->reservation||!r->generation||r->category>=10||!r->maximum||
     r->namespaceId!=im->namespaceId||r->namespaceGeneration!=im->namespaceGeneration||
     r->offset<0||r->length<0||r->offset>INT64_MAX-r->length||
     r->progress<0||r->progress>r->length||
     ((r->state==R418_REF_OPEN||r->state==R418_REF_CLOSED)&&
      (!r->ofdGeneration||!r->fileIno||!r->fileMount)))return 0;
   for(unsigned prior=0;prior<n;prior++)
    if(im->references[s][prior].state&&
      im->references[s][prior].connection==r->connection)return 0;
  }
  const R418ObservationRecord *o=&im->observations[s];
  for(unsigned i=0;i<sizeof(o->reserved);i++)if(o->reserved[i])return 0;
  if(im->version<3?o->operation!=0:
    (o->state&&(o->operation!=R420_OBSERVE_ACCESS&&
      o->operation!=R420_OBSERVE_DELETE_PROBE)))return 0;
  if(o->state>R418_OBS_QUARANTINED)return 0;
  if(o->state&&(!a->live||o->session!=a->id||!o->connection||!o->ticket||
    o->namespaceId!=im->namespaceId||o->namespaceGeneration!=im->namespaceGeneration||
    !o->rootIno||!o->rootMount||!o->sourceToken||o->category>=10||
    !o->maximum||!r40_hash(o->siteHash)||!memchr(o->leaf,0,sizeof(o->leaf))||
    !o->leaf[0]||strchr(o->leaf,'/')||!strcmp(o->leaf,".")||!strcmp(o->leaf,"..")||
    (o->operation==R420_OBSERVE_DELETE_PROBE?o->flags>1:
     o->flags>SQLITE_ACCESS_READ)))return 0;
 }
 for(unsigned i=0;i<R420_SHARED_OBJECTS;i++){
  const R420SharedObjectRecord *o=&im->sharedObjects[i];
  if(!o->live)continue;
  if(im->version<4||o->live!=1||o->quarantined>1||o->descriptorClosed>1||
    o->deleteRequested>1||!o->reservation||!o->generation||
    !o->mainReservation||!o->mainGeneration||o->capacity!=R420_SHM_CAPACITY||
    o->presentPages>R420_SHM_PAGES||o->epoch!=im->epoch||
    o->namespaceId!=im->namespaceId||o->namespaceGeneration!=im->namespaceGeneration)
   return 0;
  if(o->descriptorClosed&&(!o->deleteRequested||!o->cleanup))return 0;
  for(unsigned prior=0;prior<i;prior++){
   const R420SharedObjectRecord *p=&im->sharedObjects[prior];
   if(!p->live)continue;
   if(p->reservation==o->reservation||p->generation==o->generation||
     (!p->descriptorClosed&&!o->descriptorClosed&&
      p->mainReservation==o->mainReservation&&p->mainGeneration==o->mainGeneration))
    return 0;
  }
 }
 return 1;
}
#endif
