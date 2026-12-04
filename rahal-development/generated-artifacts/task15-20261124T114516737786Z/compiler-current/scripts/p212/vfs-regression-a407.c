/* New changed-path component checks. The parent and quota callbacks are
 * deliberately synthetic. They cannot qualify Guardian/provider authority. */
#include <sqlite3ext.h>
SQLITE_EXTENSION_INIT1
#include "../../artifacts/rahal/lib/rawEvidence/persistence/guardianVfsA405.node.h"
#include <assert.h>
#include <stdio.h>
static unsigned effects,quarantines,maps,refs,acquisitions;
static uint64_t next_ticket=900;
static int permit=1,fail_after,fail_map;
static R405VfsRequest last;
static int acquire(const R405VfsRequest *q,R407VfsGrant *grant){
  acquisitions++;
  if(!permit)return 0;
  *grant=(R407VfsGrant){.reservation={100+q->category},.generation=11,
    .shmLease={q->category==2?502:0},
    .epoch=q->epoch,.namespaceId=q->namespaceId,.maximum=8192,
    .token=200+q->category,.category=q->category};
  return 1;
}
static int before(const R405VfsRequest *q,R408OperationTicket *ticket){
  if(!permit)return 0;
  assert(q->reservation.value==100+q->category&&q->generation==11);
  assert(q->token==200+q->category&&q->maximum==8192);
  assert(q->epoch==17&&q->namespaceId==19&&q->connection);
  if(q->category==2)assert(!strcmp(q->canonicalPath,"/fixture/catalog.sqlite-shm"));
  else assert(q->category==0&&!strcmp(q->canonicalPath,"/fixture/catalog.sqlite"));
  last=*q;*ticket=(R408OperationTicket){.value=++next_ticket,.epoch=q->epoch,
    .namespaceId=q->namespaceId,.generation=q->generation,.connection=q->connection};
  return 1;
}
static int after(const R405VfsRequest *q,R408OperationTicket ticket,sqlite3_file *p,int rc){
  (void)p;assert(ticket.value>=901);
  if(rc!=SQLITE_OK||fail_after)return 0;
  last=*q;return 1;
}
static void obligation(const R405VfsRequest *q,R408AuthorityDomain domain,
  uint64_t id,R408CleanupObligation *c){
  quarantines++;*c=(R408CleanupObligation){.value=id,.epoch=q->epoch,
    .namespaceId=q->namespaceId,.generation=q->generation,.connection=q->connection,.domain=domain};
}
static int object_settle(const R405VfsRequest *q,R408StorageId id,
  R408ObjectSettlement action,R408CleanupObligation *c){
  assert(id.value==q->reservation.value);
  if(action==R408_OBJECT_QUARANTINE)obligation(q,R408_OBJECT,id.value,c);
  return 1;
}
static int ticket_settle(const R405VfsRequest *q,R408OperationTicket id,
  R408TicketSettlement action,R408CleanupObligation *c){
  assert(id.value&&id.epoch==q->epoch&&id.namespaceId==q->namespaceId&&
    id.generation==q->generation&&id.connection==q->connection);
  if(action==R408_TICKET_QUARANTINE)obligation(q,R408_OPERATION,id.value,c);
  return 1;
}
static int shm_settle(const R405VfsRequest *q,R408ShmLeaseId id,
  R408ShmSettlement action,R408CleanupObligation *c){
  assert(id.value==502&&q->category==2);
  if(action==R408_SHM_ATTACH_REFERENCE){assert(q->referenceDelta==1);refs++;}
  if(action==R408_SHM_DETACH_REFERENCE){assert(q->referenceDelta==-1&&refs);refs--;}
  if(action==R408_SHM_QUARANTINE)obligation(q,R408_SHM_LEASE,id.value,c);
  return 1;
}
static int close_file(sqlite3_file *p){(void)p;effects++;return SQLITE_OK;}
static int shm_map(sqlite3_file *p,int page,int bytes,int extend,void volatile **out){
  (void)p;(void)page;(void)bytes;(void)extend;effects++;maps++;
  *out=(void *)4096;return fail_map?SQLITE_IOERR_SHMMAP:SQLITE_OK;
}
static int shm_lock(sqlite3_file *p,int at,int n,int flags){
  (void)p;(void)at;(void)n;(void)flags;effects++;return SQLITE_OK;
}
static int shm_unmap(sqlite3_file *p,int remove){(void)p;(void)remove;effects++;return SQLITE_OK;}
static void barrier(sqlite3_file *p){(void)p;effects++;}
static const sqlite3_io_methods methods={.iVersion=3,.xClose=close_file,
  .xShmMap=shm_map,.xShmLock=shm_lock,.xShmBarrier=barrier,.xShmUnmap=shm_unmap};
static int open_file(sqlite3_vfs *v,const char *path,sqlite3_file *p,int flags,int *out){
  (void)v;(void)path;if(out)*out=flags;p->pMethods=&methods;effects++;return SQLITE_OK;
}
int main(void){
  assert(r405_vfs_register405(NULL)==SQLITE_AUTH&&!r405_vfs_registered);
  R405VfsHost partial={0};assert(r405_vfs_register405(&partial)==SQLITE_AUTH);
  assert(!r405_vfs_registered&&!r405_vfs_ready405());
  r405_vfs_host=(R405VfsHost){.before=before,.after=after,.object_settle=object_settle,
    .ticket_settle=ticket_settle,.shm_settle=shm_settle,
    .acquire=acquire,.epoch=17,.namespaceId=19};
  strcpy(r405_vfs_host.root,"/fixture");
  sqlite3_vfs parent={.xOpen=open_file},vfs={.pAppData=&parent};
  R405VfsHandle a={0},b={0};
  int flags=SQLITE_OPEN_READWRITE|SQLITE_OPEN_MAIN_DB;
  assert(r405_vfs_open405(&vfs,"/fixture/catalog.sqlite",&a.base,flags,NULL)==SQLITE_OK);
  assert(r405_vfs_open405(&vfs,"/fixture/catalog.sqlite",&b.base,flags,NULL)==SQLITE_OK);
  assert(a.slot->reservation.value==100&&b.slot->reservation.value==100);
  assert(a.slot->connection&&a.slot->connection!=b.slot->connection);
  void volatile *p=NULL;
  assert(r405_vfs_shm_map405(&a.base,0,4096,1,&p)==SQLITE_OK&&p);
  assert(refs==1&&a.slot->shm.reservation.value==102&&last.referenceDelta==1&&last.mapped);
  R408StorageId reservation=a.slot->shm.reservation;
  unsigned acquired=acquisitions;
  assert(r405_vfs_shm_map405(&a.base,1,4096,2,&p)==SQLITE_OK);
  assert(last.flags==1);
  assert(a.slot->shmExtent==8192&&refs==1&&last.referenceDelta==0);
  assert(a.slot->shm.reservation.value==reservation.value&&acquisitions==acquired);
  assert(r405_vfs_shm_map405(&a.base,0,4096,1,&p)==SQLITE_OK);
  assert(a.slot->shmExtent==8192&&last.length==8192);
  unsigned old=effects;
  assert(r405_vfs_shm_map405(&a.base,2,4096,1,&p)==SQLITE_FULL&&!p&&effects==old);
  assert(r405_vfs_shm_map405(&b.base,0,4096,1,&p)==SQLITE_OK&&refs==2);
  assert(r405_vfs_shm_lock405(&a.base,0,1,SQLITE_SHM_LOCK|SQLITE_SHM_SHARED)==SQLITE_OK);
  assert(last.category==2&&last.reservation.value==102&&last.flags==(SQLITE_SHM_LOCK|SQLITE_SHM_SHARED));
  old=effects;
  assert(r405_vfs_shm_lock405(&a.base,SQLITE_SHM_NLOCK,1,SQLITE_SHM_LOCK|SQLITE_SHM_SHARED)==SQLITE_IOERR_SHMLOCK);
  assert(r405_vfs_shm_lock405(&a.base,0,1,0)==SQLITE_IOERR_SHMLOCK&&effects==old);
  r405_vfs_barrier405(&a.base);assert(effects==old+1);
  assert(r405_vfs_shm_unmap405(&a.base,0)==SQLITE_OK&&refs==1);
  assert(last.category==2&&last.referenceDelta==-1&&last.reservation.value==102);
  old=effects;assert(r405_vfs_shm_unmap405(&a.base,0)==SQLITE_OK&&effects==old);
  acquired=acquisitions;
  assert(r405_vfs_shm_map405(&a.base,0,4096,1,&p)==SQLITE_OK&&refs==2);
  assert(acquisitions==acquired+1);
  assert(r405_vfs_shm_unmap405(&a.base,0)==SQLITE_OK&&refs==1);
  assert(r405_vfs_close405(&a.base)==SQLITE_OK);
  assert(r405_vfs_shm_unmap405(&b.base,0)==SQLITE_OK&&!refs);
  assert(r405_vfs_close405(&b.base)==SQLITE_OK&&!r405_vfs_live&&!quarantines);
  /* A failed verification retains the native slot and independent SHM grant.
   * Close consumes the parent exactly once; it cannot imply reference release. */
  R405VfsHandle bad={0};
  assert(r405_vfs_open405(&vfs,"/fixture/catalog.sqlite",&bad.base,flags,NULL)==SQLITE_OK);
  fail_after=1;
  assert(r405_vfs_shm_map405(&bad.base,0,4096,1,&p)==SQLITE_IOERR&&!p);
  assert(bad.slot->failed&&bad.slot->shm.reservation.value==102&&quarantines==3);
  assert(r405_vfs_close405(&bad.base)==SQLITE_IOERR_CLOSE&&r405_vfs_live==1);
  puts("{\"event\":\"a407-vfs-shm\",\"result\":\"CHECKED\",\"host\":\"SYNTHETIC_COMPONENT_ONLY\",\"provider\":\"UNKNOWN\"}");
}
