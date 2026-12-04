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
 /* SHM authority is deliberately absent until the page-capability path is
  * connected. Nonzero values must be rejected by this format's reader. */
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
typedef struct {
 uint32_t magic,version,bytes,reserved;
 uint64_t sequence,bootstrapSequence,epoch,namespaceId,namespaceGeneration,
  guardian,guardianStart,stageDev,stageIno,stageMount;
 uint64_t inodes[2],reservations[2];
 char sourceHash[65],bootstrapHash[65];
 unsigned char hashPadding[6];
 R418SessionRecord sessions[R418_SESSIONS];
 R418ReferenceRecord references[R418_SESSIONS][R418_REFERENCES];
 R418ObservationRecord observations[R418_SESSIONS];
 char sha[65];
 unsigned char tailPadding[7];
} R418ReferenceImage;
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
   (im->version!=1&&im->version!=2&&im->version!=3)||
   im->bytes!=sizeof(*im)||im->reserved||!im->sequence||!im->bootstrapSequence||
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
 return 1;
}
#endif
