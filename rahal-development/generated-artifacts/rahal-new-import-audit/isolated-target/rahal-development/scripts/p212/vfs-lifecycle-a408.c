/* Changed-path state-machine regressions. Synthetic authority/parent only;
 * these checks cannot establish authenticated Guardian/provider integration. */
#include <sqlite3ext.h>
SQLITE_EXTENSION_INIT1
#include "../../artifacts/rahal/lib/rawEvidence/persistence/guardianVfsA405.node.h"
#include <assert.h>
#include <stdio.h>
static unsigned effects,closes,refs,ticketCancels,objectCancels,leaseCancels;
static unsigned ticketQuarantines,objectQuarantines,leaseQuarantines;
static uint64_t ticketSequence=900,cleanupSequence=6000;
static int denyBefore,failAfter,failMap,nullMap,failCancel,failRelease,staleTicket,partialAcquire;
static int ticketMayAliasObject,uncertainBefore,uncertainAcquire;
static int acquire408(const R405VfsRequest *q,R407VfsGrant *g){
  *g=(R407VfsGrant){.reservation={100+q->category},
    .shmLease={q->category==2?502:0},.generation=11,.epoch=q->epoch,
    .namespaceId=q->namespaceId,.maximum=8192,.token=200+q->category,.category=q->category};
  if(uncertainAcquire){memset(g,0,sizeof(*g));return -1;}
  return !partialAcquire;
}
static int before408(const R405VfsRequest *q,R408OperationTicket *t){
  assert(q->reservation.value==100+q->category&&q->generation==11);
  *t=(R408OperationTicket){.value=ticketMayAliasObject?q->reservation.value:++ticketSequence,
    .epoch=q->epoch,.namespaceId=q->namespaceId,.generation=q->generation,.connection=q->connection};
  if(staleTicket)t->epoch--;
  if(uncertainBefore){memset(t,0,sizeof(*t));return -1;}
  return !denyBefore;
}
static int after408(const R405VfsRequest *q,R408OperationTicket t,sqlite3_file *f,int rc){
  (void)q;(void)t;(void)f;
  return rc==SQLITE_OK&&!failAfter;
}
static void obligation408(const R405VfsRequest *q,R408AuthorityDomain d,R408CleanupObligation *c){
  *c=(R408CleanupObligation){.value=++cleanupSequence,.epoch=q->epoch,
    .namespaceId=q->namespaceId,.generation=q->generation,.connection=q->connection,.domain=d};
}
static int object408(const R405VfsRequest *q,R408StorageId id,
  R408ObjectSettlement action,R408CleanupObligation *c){
  assert(id.value==q->reservation.value);
  if(action==R408_OBJECT_CANCEL_BEFORE_EFFECT){objectCancels++;return !failCancel;}
  if(action==R408_OBJECT_QUARANTINE){
    objectQuarantines++;obligation408(q,R408_OBJECT,c);
  }
  return 1;
}
static int ticket408(const R405VfsRequest *q,R408OperationTicket id,
  R408TicketSettlement action,R408CleanupObligation *c){
  assert(id.value);
  if(action==R408_TICKET_CANCEL_BEFORE_EFFECT){ticketCancels++;return 1;}
  if(action==R408_TICKET_QUARANTINE){
    ticketQuarantines++;obligation408(q,R408_OPERATION,c);
  }
  return 1;
}
static int shm408(const R405VfsRequest *q,R408ShmLeaseId id,
  R408ShmSettlement action,R408CleanupObligation *c){
  assert(id.value==502&&q->category==2);
  if(action==R408_SHM_CANCEL_BEFORE_EFFECT){leaseCancels++;return !failCancel;}
  if(action==R408_SHM_ATTACH_REFERENCE)refs++;
  if(action==R408_SHM_DETACH_REFERENCE){assert(refs);refs--;}
  if(action==R408_SHM_RELEASE_LOCAL_REFERENCE)return !failRelease;
  if(action==R408_SHM_QUARANTINE){
    leaseQuarantines++;obligation408(q,R408_SHM_LEASE,c);
  }
  return 1;
}
static int parentClose(sqlite3_file *p){(void)p;effects++;closes++;return SQLITE_OK;}
static int parentMap(sqlite3_file *p,int n,int bytes,int extend,void volatile **out){
  (void)p;(void)n;(void)bytes;(void)extend;effects++;
  *out=nullMap?NULL:(void *)4096;return failMap?SQLITE_IOERR_SHMMAP:SQLITE_OK;
}
static int parentUnmap(sqlite3_file *p,int remove){(void)p;(void)remove;effects++;return SQLITE_OK;}
static const sqlite3_io_methods methods={.iVersion=3,.xClose=parentClose,
  .xShmMap=parentMap,.xShmUnmap=parentUnmap};
static int parentOpen(sqlite3_vfs *v,const char *path,sqlite3_file *p,int flags,int *out){
  (void)v;(void)path;(void)flags;(void)out;p->pMethods=&methods;effects++;return SQLITE_OK;
}
static int parentDelete(sqlite3_vfs *v,const char *path,int sync){
  (void)v;(void)path;(void)sync;effects++;return SQLITE_OK;
}
static sqlite3_vfs parent={.xOpen=parentOpen,.xDelete=parentDelete};
static sqlite3_vfs vfs={.pAppData=&parent};
static void reset(void){
  /* Test process only. Production has no reset/recycle override. */
  memset(r405_vfs_files,0,sizeof(r405_vfs_files));
  memset(r405_vfs_slot_used,0,sizeof(r405_vfs_slot_used));
  r405_vfs_live=0;effects=closes=refs=0;
  ticketCancels=objectCancels=leaseCancels=0;
  ticketQuarantines=objectQuarantines=leaseQuarantines=0;
  denyBefore=failAfter=failMap=nullMap=failCancel=failRelease=staleTicket=partialAcquire=0;
  ticketMayAliasObject=uncertainBefore=uncertainAcquire=0;
  r405_vfs_host=(R405VfsHost){.before=before408,.after=after408,.object_settle=object408,
    .ticket_settle=ticket408,.shm_settle=shm408,.acquire=acquire408,.epoch=17,.namespaceId=19};
  strcpy(r405_vfs_host.root,"/fixture");
}
static R405VfsHandle open408(void){
  R405VfsHandle h={0};
  assert(r405_vfs_open405(&vfs,"/fixture/catalog.sqlite",&h.base,
    SQLITE_OPEN_MAIN_DB|SQLITE_OPEN_READWRITE,NULL)==SQLITE_OK);
  return h;
}
int main(void){
  assert(r405_vfs_register405(NULL)==SQLITE_AUTH&&!r405_vfs_registered);
  reset();R405VfsHandle a=open408();void volatile *out=NULL;
  denyBefore=1;unsigned before=effects;
  assert(r405_vfs_shm_map405(&a.base,0,4096,1,&out)==SQLITE_FULL&&!out&&effects==before);
  assert(a.slot->shmState==R408_SHM_RELEASED&&ticketCancels==1&&objectCancels==1&&leaseCancels==1);
  denyBefore=0;assert(r405_vfs_close405(&a.base)==SQLITE_OK&&!r405_vfs_live);
  /* OK/NULL creates a logical reference, not an already released lease. */
  reset();a=open408();nullMap=1;
  assert(r405_vfs_shm_map405(&a.base,0,4096,0,&out)==SQLITE_OK&&!out);
  assert(a.slot->shmState==R408_SHM_ATTACHED&&a.slot->shmAttached&&refs==1);
  assert(r405_vfs_shm_unmap405(&a.base,0)==SQLITE_OK&&!refs&&a.slot->shmState==R408_SHM_RELEASED);
  assert(r405_vfs_shm_unmap405(&a.base,0)==SQLITE_OK); /* idempotent local no-op */
  assert(r405_vfs_close405(&a.base)==SQLITE_OK&&!r405_vfs_live);
  /* Operation and object numeric values may coincide: typed dispatch, never
   * numeric inequality, separates their authority/settlement domains. */
  reset();ticketMayAliasObject=1;a=open408();
  assert(r405_vfs_shm_map405(&a.base,0,4096,2,&out)==SQLITE_OK&&out&&refs==1);
  assert(r405_vfs_shm_unmap405(&a.base,0)==SQLITE_OK&&!refs);
  assert(r405_vfs_close405(&a.base)==SQLITE_OK&&!r405_vfs_live&&!objectQuarantines);
  /* Failed after-verification retains BOTH the real local effect and every
   * typed obligation; close consumes the parent only once. */
  reset();a=open408();failAfter=1;
  assert(r405_vfs_shm_map405(&a.base,0,4096,1,&out)==SQLITE_IOERR&&!out);
  assert(a.slot->shmState==R408_SHM_QUARANTINED&&a.slot->shmAttached);
  assert(ticketQuarantines==1&&objectQuarantines==1&&leaseQuarantines==1);
  assert(a.slot->cleanupCount==3&&a.slot->pendingTicket.value);
  assert(r405_vfs_close405(&a.base)==SQLITE_IOERR_CLOSE&&r405_vfs_live==1&&closes==1);
  assert(r405_vfs_close405(&a.base)==SQLITE_IOERR_CLOSE&&closes==1);
  reset();a=open408();denyBefore=failCancel=1;before=effects;
  assert(r405_vfs_shm_map405(&a.base,0,4096,1,&out)==SQLITE_FULL&&!out&&effects==before);
  assert(a.slot->shmState==R408_SHM_QUARANTINED&&a.slot->unsettled&&r405_vfs_live==1);
  /* A denied SHM release cannot become an ordinary recyclable close. */
  reset();a=open408();
  assert(r405_vfs_shm_map405(&a.base,0,4096,1,&out)==SQLITE_OK);
  failRelease=1;assert(r405_vfs_shm_unmap405(&a.base,0)==SQLITE_IOERR_SHMMAP);
  assert(a.slot->shmState==R408_SHM_QUARANTINED&&a.slot->unsettled&&r405_vfs_live==1);
  /* Stale-ticket denial precedes parent map; the returned ID is retained. */
  reset();a=open408();staleTicket=1;before=effects;
  assert(r405_vfs_shm_map405(&a.base,0,4096,1,&out)==SQLITE_FULL&&effects==before);
  assert(ticketQuarantines==1&&a.slot->pendingTicket.epoch==16&&r405_vfs_live==1);
  /* A partial acquire cannot discard an issued storage identity. */
  reset();partialAcquire=1;R405VfsHandle bad={0};
  assert(r405_vfs_open405(&vfs,"/fixture/catalog.sqlite",&bad.base,
    SQLITE_OPEN_MAIN_DB|SQLITE_OPEN_READWRITE,NULL)==SQLITE_CANTOPEN&&!effects);
  assert(r405_vfs_live==1&&r405_vfs_files[0].reservation.value==100&&objectQuarantines==1);
  /* Deletion failure owns a persistent slot, not a disappearing stack frame. */
  reset();failAfter=1;
  assert(r405_vfs_delete405(&vfs,"/fixture/catalog.sqlite-wal",1)==SQLITE_IOERR);
  assert(r405_vfs_live==1&&r405_vfs_files[0].reservation.value==101&&
    r405_vfs_files[0].cleanupCount==2&&r405_vfs_files[0].pendingTicket.value);
  reset();uncertainAcquire=1;bad=(R405VfsHandle){0};
  assert(r405_vfs_open405(&vfs,"/fixture/catalog.sqlite",&bad.base,
    SQLITE_OPEN_MAIN_DB|SQLITE_OPEN_READWRITE,NULL)==SQLITE_CANTOPEN&&!effects);
  assert(r405_vfs_live==1&&r405_vfs_files[0].unsettled);
  reset();a=open408();uncertainBefore=1;before=effects;
  assert(r405_vfs_shm_map405(&a.base,0,4096,1,&out)==SQLITE_FULL&&effects==before);
  assert(a.slot->unsettled&&a.slot->shmState==R408_SHM_QUARANTINED);
  reset();assert(r405_vfs_delete405(&vfs,"/fixture/catalog.sqlite-shm",1)==SQLITE_OK);
  assert(!r405_vfs_live&&!refs); /* never acquired a logical mapping reference */
  puts("{\"event\":\"a408-typed-lifecycle\",\"cases\":12,\"authority\":\"SYNTHETIC_COMPONENT_ONLY\",\"provider\":\"UNKNOWN\"}");
  return 0;
}
