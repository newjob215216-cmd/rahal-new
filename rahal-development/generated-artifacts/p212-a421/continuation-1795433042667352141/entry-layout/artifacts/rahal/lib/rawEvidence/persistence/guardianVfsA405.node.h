/* Same-engine SQLite VFS wrapper. Compiled into catalogReader, using ONLY the
 * sqlite3_api_routines supplied by that connection. No sqlite3.c/-lsqlite3,
 * bootstrap data connection, SQL authority function, or second byte issuer.
 * A413 permits one memory-only registration anchor, closed after loading.
 *
 * Registration is not admission. A private native Guardian transport must
 * install the host before this VFS can open anything. No host is fabricated.
 * NULL-name temp issuance and named sidecar DELETEONCLOSE use Guardian's
 * exact object lifecycle. Named temp aliases, multi-database super-journal
 * linkage and dynamic loading remain unadmitted.
 * Fixed arenas bound this wrapper, NOT the underlying SQLite/libc/kernel.
 *
 * API reference reviewed before the A409 callback changes:
 * sqlite/sqlite d14c3f15ff22ed0c7f7c70a9d6c6d99f131215f4,
 * ext/misc/cksumvfs.c (public-domain dedication at its beginning).
 * Adopted concepts: parent I/O version preservation, VFSNAME ownership,
 * same-engine API dispatch and permanent DSO lifetime.
 * Not adopted: checksum logic, default-VFS replacement, SQL registration,
 * unmediated metadata forwarding, dynamic loading or mmap passthrough.
 */
#ifndef RAHAL_GUARDIAN_VFS405
#define RAHAL_GUARDIAN_VFS405
#include <stddef.h>
#include <stdint.h>
#include <string.h>
#include <stdatomic.h>
#include "vfsAuthorityA408.node.h"
#define R405_VFS_FILES 16
#define R405_VFS_OS_BYTES 4096
#define R405_VFS_PATH 4096
#include "guardianOpsA415.node.h"
#include "sqliteFilePolicyA420.node.h"
#include "sharedMemoryA420.node.h"
/* Category values are the retained R39 ABI: MAIN=0,WAL=1,SHM=2,TEMP=3.
 * All ten categories remain Guardian-owned; non-SQLite categories do not
 * acquire an alternate creation path through this wrapper. */
typedef struct {
  R408StorageId reservation;
  uint64_t generation,epoch,namespaceId,maximum,token;
  unsigned category,operation;sqlite3_int64 offset,length;
  const char *canonicalPath;
  uint64_t connection;
  int flags,referenceDelta,mapped;
  /* Result observation, not a mutation of the admitted operation's extent.
   * Native after() must validate it; a local observation is not a receipt. */
  sqlite3_int64 observed;
} R405VfsRequest;
/* RESOURCE-U2-R5: a reservation is not an operation ticket. Only the native
 * Guardian transport may supply this independently checked object grant.
 * The callbacks below remain unusable until that real authority is installed;
 * a numeric ID here is not a provider receipt or metadata proof. */
typedef struct {
  R408StorageId reservation;
  R408ShmLeaseId shmLease;
  uint64_t generation,epoch,namespaceId,maximum,token;
  unsigned category;
} R407VfsGrant;
typedef struct {R420SharedDescriptor identity;int fd;} R420SharedTransfer;
typedef struct {
  /* These callbacks must independently bind actual native namespace/site,
   * provider/local holds, Source and actor epoch. Returning success without
   * that authority would be a defect, not a supported diagnostic mode. */
  /* 1=issued, 0=definitively refused without an unreported issue,
   * every other value=uncertain. Transport loss is NEVER a clean refusal. */
  int (*before)(const R405VfsRequest *,R408OperationTicket *);
  int (*after)(const R405VfsRequest *,R408OperationTicket,sqlite3_file *,int);
  /* Each settlement is idempotent over the complete request identity,
   * domain, ID and action. Denied/ambiguous settlement retains the slot.
   * A quarantine MUST return a durable, epoch-bound cleanup obligation.
   * No callback accepts an interchangeable integer identity. */
  int (*object_settle)(const R405VfsRequest *,R408StorageId,
    R408ObjectSettlement,R408CleanupObligation *);
  int (*ticket_settle)(const R405VfsRequest *,R408OperationTicket,
    R408TicketSettlement,R408CleanupObligation *);
  int (*shm_settle)(const R405VfsRequest *,R408ShmLeaseId,
    R408ShmSettlement,R408CleanupObligation *);
  char root[R405_VFS_PATH];
  uint64_t epoch,namespaceId,namespaceGeneration;
  int (*acquire)(const R405VfsRequest *,R407VfsGrant *);
  /* Protected I/O is a native Guardian RPC, never the OS/default file VFS.
   * Scalar out parameters are copied explicitly; no process pointer crosses
   * the channel. The real protected FD remains in Guardian. */
  int (*io)(const R405VfsRequest *,R408OperationTicket,
    const void *,unsigned,void *,unsigned,sqlite3_int64 *);
  /* A418: namespace-only read observation with its own durably settled
   * obligation. No fictional storage grant for a missing journal/WAL/SHM.
   * SQLITE_OK requires the Guardian's completed terminal acknowledgement. */
  int (*observe)(const R405VfsRequest *,int *);
  /* NULL-name SQLite opens: Guardian mints and durably owns the opaque name
   * and one-use object grant. The caller supplies no filesystem pathname. */
  int (*temporary)(const R405VfsRequest *,R407VfsGrant *,char *,unsigned);
  int (*shared)(const R405VfsRequest *,unsigned,R420SharedTransfer *);
} R405VfsHost;
typedef struct {
 R420SharedDescriptor identity;
 void *pages[R420_SHM_PAGES];
 int fd;unsigned uncertain,attached,unmapping;
} R420ProxyShared;
typedef struct {
  sqlite3_file base,*real; /* real now points ONLY to the native RPC facade */
  R408StorageId reservation;
  uint64_t generation,maximum;unsigned category,failed;
  uint64_t token,connection;
  R407VfsGrant shm;
  sqlite3_int64 shmExtent;
  unsigned shmAttached,shmDetached;
  R408ShmState shmState;
  R408CleanupObligation cleanup[4];
  unsigned cleanupCount,unsettled,objectLive,parentClosed;
  R408OperationTicket pendingTicket;
  int shmPageBytes,openFlags;
  R420ProxyShared shared;
  char shmPath[R405_VFS_PATH];
  char path[R405_VFS_PATH];
  _Alignas(max_align_t) unsigned char os[R405_VFS_OS_BYTES];
} R405VfsFile;
static sqlite3_vfs r405_vfs;
static R405VfsHost r405_vfs_host;
static atomic_flag r405_vfs_mutex=ATOMIC_FLAG_INIT;
static unsigned r405_vfs_registered,r405_vfs_live;
static uint64_t r407_vfs_connection;
static int r405_vfs_slot_used[R405_VFS_FILES];
static R405VfsFile r405_vfs_files[R405_VFS_FILES];
/* SQLite owns its wrapper; the finite slot contains only identity, obligations
 * and an RPC facade. No parent OS file payload or protected FD is installed. */
typedef struct {sqlite3_file base;R405VfsFile *slot;} R405VfsHandle;
static int r405_vfs_lock405(void){
  return !atomic_flag_test_and_set_explicit(&r405_vfs_mutex,memory_order_acquire);
}
static void r405_vfs_unlock405(void){
  atomic_flag_clear_explicit(&r405_vfs_mutex,memory_order_release);
}
static int r405_vfs_ready405(void){
  return r405_vfs_host.before&&r405_vfs_host.after&&
    r405_vfs_host.object_settle&&r405_vfs_host.ticket_settle&&r405_vfs_host.shm_settle&&
    r405_vfs_host.acquire&&r405_vfs_host.io&&r405_vfs_host.observe&&
    r405_vfs_host.temporary&&r405_vfs_host.shared&&
    r405_vfs_host.epoch&&r405_vfs_host.namespaceId&&r405_vfs_host.namespaceGeneration&&
    r405_vfs_host.root[0]=='/'&&
    memchr(r405_vfs_host.root,0,sizeof(r405_vfs_host.root));
}
static int r405_vfs_category405(const char *path){
  static const char *const leaves[]={"catalog.sqlite","catalog.sqlite-wal",
    "catalog.sqlite-shm","catalog.sqlite-journal"};
  if(!path||!r405_vfs_ready405())return -1;
  size_t n=strlen(r405_vfs_host.root),length=0;
  while(length<R405_VFS_PATH&&path[length])length++;
  if(length==R405_VFS_PATH||n+1>=R405_VFS_PATH||length<=n||
    memcmp(path,r405_vfs_host.root,n)||path[n]!='/')return -1;
  for(int i=0;i<4;i++)if(!strcmp(path+n+1,leaves[i]))return i;
  if(r420_temp_kind(path+n+1,r405_vfs_host.epoch,0,64))return 3;
  return -1;
}
static R405VfsRequest r405_vfs_request405(R405VfsFile *f,unsigned operation,
  sqlite3_int64 offset,sqlite3_int64 length){
  return (R405VfsRequest){.reservation=f->reservation,.generation=f->generation,
    .epoch=r405_vfs_host.epoch,.namespaceId=r405_vfs_host.namespaceId,
    .maximum=f->maximum,.category=f->category,.operation=operation,.offset=offset,
    .length=length,.canonicalPath=f->path,.token=f->token,.connection=f->connection};
}
static int r408_vfs_record405(R405VfsFile *f,const R405VfsRequest *q,
  R408CleanupObligation c,R408AuthorityDomain domain,int ok,int quarantine){
  if(c.value){
    if(c.epoch!=q->epoch||c.namespaceId!=q->namespaceId||
      c.generation!=q->generation||c.connection!=q->connection||c.domain!=domain){
      f->unsettled=1;return 0;
    }
    for(unsigned i=0;i<f->cleanupCount;i++)if(f->cleanup[i].value==c.value&&
      f->cleanup[i].domain==c.domain){
      if(f->cleanup[i].epoch!=c.epoch||f->cleanup[i].namespaceId!=c.namespaceId||
        f->cleanup[i].generation!=c.generation||f->cleanup[i].connection!=c.connection||
        f->cleanup[i].domain!=c.domain)f->unsettled=1;
      return 0; /* an idempotent receipt still means an outstanding obligation */
    }
    if(f->cleanupCount<4)f->cleanup[f->cleanupCount++]=c;
    else f->unsettled=1; /* no unbounded journal/heap fallback */
  }
  if(ok!=1||(quarantine&&!c.value))f->unsettled=1;
  return ok==1&&!c.value&&!quarantine;
}
static int r408_vfs_object405(R405VfsFile *f,const R405VfsRequest *q,
  R408ObjectSettlement action){
  if(!q->reservation.value)return 1;
  R408CleanupObligation c={0};
  int ok=r405_vfs_host.object_settle(q,q->reservation,action,&c);
  int settled=r408_vfs_record405(f,q,c,R408_OBJECT,ok,action==R408_OBJECT_QUARANTINE);
  if(settled&&q->reservation.value==f->reservation.value&&q->category==f->category)
    f->objectLive=0;
  return settled;
}
static int r408_vfs_shm405(R405VfsFile *f,const R405VfsRequest *q,
  R408ShmSettlement action){
  if(!f->shm.shmLease.value)return action==R408_SHM_CANCEL_BEFORE_EFFECT;
  R408CleanupObligation c={0};
  int ok=r405_vfs_host.shm_settle(q,f->shm.shmLease,action,&c);
  return r408_vfs_record405(f,q,c,R408_SHM_LEASE,ok,action==R408_SHM_QUARANTINE);
}
static int r408_vfs_ticket405(R405VfsFile *f,const R405VfsRequest *q,
  R408OperationTicket ticket,R408TicketSettlement action){
  if(!ticket.value){f->unsettled=1;return 0;}
  R408CleanupObligation c={0};
  int ok=r405_vfs_host.ticket_settle(q,ticket,action,&c);
  int settled=r408_vfs_record405(f,q,c,R408_OPERATION,ok,action==R408_TICKET_QUARANTINE);
  if(settled)f->pendingTicket=(R408OperationTicket){0};
  return settled;
}
static void r408_vfs_quarantine405(R405VfsFile *f,const R405VfsRequest *q){
  f->failed=1;
  (void)r408_vfs_object405(f,q,R408_OBJECT_QUARANTINE);
  if(q->category==2){
    f->shmState=R408_SHM_QUARANTINED;
    (void)r408_vfs_shm405(f,q,R408_SHM_QUARANTINE);
  }
}
static int r420_vfs_validate_grant(R405VfsFile *f,const R405VfsRequest *q,
 R407VfsGrant *grant,int outcome){
  int acquired=outcome==1;
  if(outcome!=0&&outcome!=1){f->unsettled=1;f->failed=1;}
  int valid=acquired&&
    grant->reservation.value&&grant->generation&&grant->token&&grant->maximum&&
    ((q->category==2)==(grant->shmLease.value!=0))&&
    grant->maximum<=INT64_MAX&&grant->epoch==q->epoch&&
    grant->namespaceId==q->namespaceId&&grant->category==q->category&&
    q->length>=0&&(uint64_t)q->length<=grant->maximum;
  if(!valid&&grant->reservation.value){
    /* Even a transport failure may return a partially issued object. Do not
     * discard it just because the transport did not return success. */
    R405VfsRequest bad=*q;bad.reservation=grant->reservation;
    bad.generation=grant->generation;
    if(q->category==2)f->shm=*grant;
    else{
      f->reservation=grant->reservation;f->generation=grant->generation;
      f->maximum=grant->maximum;f->token=grant->token;f->objectLive=1;
    }
    r408_vfs_quarantine405(f,&bad);
  }else if(!valid&&grant->shmLease.value){
    f->shm=*grant;f->unsettled=1;f->failed=1;f->shmState=R408_SHM_QUARANTINED;
    (void)r408_vfs_shm405(f,q,R408_SHM_QUARANTINE);
  }
  return valid;
}
static int r407_vfs_grant405(R405VfsFile *f,const R405VfsRequest *q,R407VfsGrant *grant){
  memset(grant,0,sizeof(*grant));
  int outcome=r405_vfs_ready405()?r405_vfs_host.acquire(q,grant):-1;
  return r420_vfs_validate_grant(f,q,grant,outcome);
}
static int r405_vfs_before405(R405VfsFile *f,R405VfsRequest *q,R408OperationTicket *ticket){
  *ticket=(R408OperationTicket){0};
  if(!r405_vfs_ready405()||f->failed||f->pendingTicket.value||q->offset<0||q->length<0||
    q->offset>INT64_MAX-q->length||
    r405_vfs_category405(q->canonicalPath)!=(int)q->category)return 0;
  if(q->operation!=R405_VFS_OPEN&&q->operation!=R405_VFS_DELETE&&
    (!q->reservation.value||!q->generation||!q->token||!q->maximum))return 0;
  if((q->operation==R405_VFS_WRITE||q->operation==R405_VFS_TRUNCATE||
      q->operation==R405_VFS_HINT||q->operation==R405_VFS_SHM)&&
     (uint64_t)(q->offset+q->length)>q->maximum)return 0;
  int admitted=r405_vfs_host.before(q,ticket);
  f->pendingTicket=*ticket;
  int valid=ticket->value&&ticket->epoch==q->epoch&&ticket->namespaceId==q->namespaceId&&
    ticket->generation==q->generation&&ticket->connection==q->connection;
  if(admitted==1&&valid)return 1;
  if(ticket->value){
    if(!valid){
      (void)r408_vfs_ticket405(f,q,*ticket,R408_TICKET_QUARANTINE);
      r408_vfs_quarantine405(f,q);
    }else if(!r408_vfs_ticket405(f,q,*ticket,R408_TICKET_CANCEL_BEFORE_EFFECT))
      r408_vfs_quarantine405(f,q);
  }else if(admitted!=0){
    f->unsettled=1;r408_vfs_quarantine405(f,q);
  }
  if(admitted!=0&&admitted!=1){
    f->unsettled=1;r408_vfs_quarantine405(f,q);return 0;
  }
  return 0;
}
static int r405_vfs_after405(R405VfsFile *f,R405VfsRequest *q,R408OperationTicket ticket,int rc){
  int verified=r405_vfs_host.after(q,ticket,f->real,rc);
  /* These are documented, non-success SQLite outcomes, not transport
   * acknowledgements. Only an independently verified result may settle the
   * issued ticket. SHORT_READ is normal at EOF (including a new MAIN file);
   * NOTFOUND is the parent's documented "unsupported file control" result. */
  if(verified==1&&
    ((q->operation==R409_VFS_READ&&rc==SQLITE_IOERR_SHORT_READ)||
     ((q->operation==R409_VFS_CONTROL||q->operation==R405_VFS_HINT)&&rc==SQLITE_NOTFOUND))){
    if(r408_vfs_ticket405(f,q,ticket,R408_TICKET_COMPLETE))return rc;
    r408_vfs_quarantine405(f,q);return SQLITE_IOERR;
  }
  /* A verified denied lock is ordinary SQLite contention, not an ambiguous
   * write/close or permission to release a reservation. Preserve its exact
   * return code so SQLite can retry. The host must verify the no-new-lock
   * outcome; a transport error or unverified BUSY still quarantines. */
  if(verified==1&&(q->operation==R405_VFS_LOCK||q->operation==R405_VFS_SHM_LOCK)&&
    ((rc&255)==SQLITE_BUSY||(rc&255)==SQLITE_LOCKED)){
    if(r408_vfs_ticket405(f,q,ticket,R408_TICKET_COMPLETE))return rc;
    r408_vfs_quarantine405(f,q);return SQLITE_IOERR;
  }
  if(rc!=SQLITE_OK||verified!=1){
    (void)r408_vfs_ticket405(f,q,ticket,R408_TICKET_QUARANTINE);
    r408_vfs_quarantine405(f,q);
    return rc==SQLITE_OK?SQLITE_IOERR:rc;
  }
  if(!r408_vfs_ticket405(f,q,ticket,R408_TICKET_COMPLETE)){
    r408_vfs_quarantine405(f,q);return SQLITE_IOERR;
  }
  return rc;
}
static R405VfsFile *r405_vfs_file405(sqlite3_file *p){
  return ((R405VfsHandle *)p)->slot;
}
static R405VfsFile *r408_vfs_allocate405(unsigned category,const char *path){
  if(!r405_vfs_lock405())return NULL;
  unsigned index;
  for(index=0;index<R405_VFS_FILES;index++)if(!r405_vfs_slot_used[index])break;
  if(index==R405_VFS_FILES||r407_vfs_connection==UINT64_MAX){
    r405_vfs_unlock405();return NULL;
  }
  r405_vfs_slot_used[index]=1;r405_vfs_live++;
  R405VfsFile *f=&r405_vfs_files[index];memset(f,0,sizeof(*f));
  f->shared.fd=-1;
  f->connection=++r407_vfs_connection;f->category=category;
  memcpy(f->path,path,strlen(path)+1);
  f->real=(sqlite3_file *)f->os;r405_vfs_unlock405();return f;
}
static int r408_vfs_recycle405(R405VfsFile *f){
  if(f->failed||f->objectLive||f->cleanupCount||f->unsettled||f->pendingTicket.value||
    f->shared.uncertain||f->shared.attached||f->shared.fd>=0||
    (f->shmState!=R408_SHM_NONE&&f->shmState!=R408_SHM_RELEASED))return 0;
  if(!r405_vfs_lock405()){f->unsettled=1;return 0;}
  size_t index=(size_t)(f-r405_vfs_files);memset(f,0,sizeof(*f));
  r405_vfs_slot_used[index]=0;r405_vfs_live--;r405_vfs_unlock405();return 1;
}
static int r405_vfs_shm_unmap405(sqlite3_file *,int);
static int r405_vfs_close405(sqlite3_file *p){
  R405VfsFile *f=r405_vfs_file405(p);
  if(!f||f->parentClosed)return SQLITE_IOERR_CLOSE;
  if(f->shared.attached&&r405_vfs_shm_unmap405(p,0)!=SQLITE_OK)
    return SQLITE_IOERR_CLOSE;
  R405VfsRequest q=r405_vfs_request405(f,R405_VFS_CLOSE,0,0);
  R408OperationTicket ticket={0};
  /* Even an uncertain object must be closed once; hold/quarantine survives.
   * No numeric FD retry, unlink or capacity recycling on close ambiguity. */
  /* SQLite normally calls xShmUnmap first. Never silently recycle the native
   * slot if a caller closes MAIN while its independent SHM reference survives. */
  int shmSettled=f->shmState==R408_SHM_NONE||f->shmState==R408_SHM_RELEASED;
  int admitted=shmSettled&&!f->shmAttached&&!f->cleanupCount&&!f->unsettled&&
    r405_vfs_before405(f,&q,&ticket);
  f->parentClosed=1;
  int rc=f->real->pMethods->xClose(f->real);
  if(!admitted||r405_vfs_after405(f,&q,ticket,rc)!=SQLITE_OK){
    r408_vfs_quarantine405(f,&q);
    f->failed=1;p->pMethods=NULL;return SQLITE_IOERR_CLOSE;
  }
  if(f->openFlags&SQLITE_OPEN_DELETEONCLOSE){
    /* Use the very same object/reference, after its fresh OFD is closed.
     * Guardian validates last-reference identity and records destruction.
     * No recursive xDelete/new grant and no double close/unlink. */
    q=r405_vfs_request405(f,R405_VFS_DELETE,0,0);q.flags=1;
    sqlite3_int64 observed=0;
    if(!r405_vfs_before405(f,&q,&ticket)){
      r408_vfs_quarantine405(f,&q);p->pMethods=NULL;return SQLITE_IOERR_DELETE;
    }
    rc=r405_vfs_host.io(&q,ticket,NULL,0,NULL,0,&observed);
    q.observed=observed;
    if(r405_vfs_after405(f,&q,ticket,rc)!=SQLITE_OK){
      p->pMethods=NULL;return SQLITE_IOERR_DELETE;
    }
  }
  if(!r408_vfs_object405(f,&q,R408_OBJECT_CLOSE_LOCAL_REFERENCE)){
    r408_vfs_quarantine405(f,&q);p->pMethods=NULL;return SQLITE_IOERR_CLOSE;
  }
  if(!r408_vfs_recycle405(f)){p->pMethods=NULL;return SQLITE_IOERR_CLOSE;}
  p->pMethods=NULL;((R405VfsHandle *)p)->slot=NULL;return SQLITE_OK;
}
static int r405_vfs_read405(sqlite3_file *p,void *b,int n,sqlite3_int64 at){
  R405VfsFile *f=r405_vfs_file405(p);
  if(!f||f->failed||!b||n<0||at<0||at>INT64_MAX-n||
    !f->real->pMethods->xRead)return SQLITE_IOERR_READ;
  R405VfsRequest q=r405_vfs_request405(f,R409_VFS_READ,at,n);R408OperationTicket ticket;
  if(!r405_vfs_before405(f,&q,&ticket)){
    memset(b,0,(size_t)n);return SQLITE_IOERR_READ;
  }
  /* Preserve the parent's valid prefix and guarantee that bytes it did not
   * write cannot retain an earlier pager buffer's contents on SHORT_READ. */
  memset(b,0,(size_t)n);
  int rc=f->real->pMethods->xRead(f->real,b,n,at);
  int result=r405_vfs_after405(f,&q,ticket,rc);
  /* SQLite owns the buffer, but unverified bytes must not reach its pager.
   * Retain the object/ticket obligations; clearing a buffer releases neither. */
  if(f->failed||result!=rc){
    memset(b,0,(size_t)n);return SQLITE_IOERR_READ;
  }
  return result;
}
static int r405_vfs_write405(sqlite3_file *p,const void *b,int n,sqlite3_int64 at){
  R405VfsFile *f=r405_vfs_file405(p);
  if(!f||n<0||(!b&&n))return SQLITE_IOERR_WRITE;
  R405VfsRequest q=r405_vfs_request405(f,R405_VFS_WRITE,at,n);R408OperationTicket ticket;
  if(!r405_vfs_before405(f,&q,&ticket))return SQLITE_FULL;
  return r405_vfs_after405(f,&q,ticket,f->real->pMethods->xWrite(f->real,b,n,at));
}
static int r405_vfs_truncate405(sqlite3_file *p,sqlite3_int64 size){
  R405VfsFile *f=r405_vfs_file405(p);
  if(!f)return SQLITE_IOERR_TRUNCATE;
  R405VfsRequest q=r405_vfs_request405(f,R405_VFS_TRUNCATE,0,size);R408OperationTicket ticket;
  if(!r405_vfs_before405(f,&q,&ticket))return SQLITE_FULL;
  return r405_vfs_after405(f,&q,ticket,f->real->pMethods->xTruncate(f->real,size));
}
static int r405_vfs_sync405(sqlite3_file *p,int flags){
  R405VfsFile *f=r405_vfs_file405(p);
  int mode=flags&~SQLITE_SYNC_DATAONLY;
  if(!f||(mode!=SQLITE_SYNC_NORMAL&&mode!=SQLITE_SYNC_FULL))return SQLITE_IOERR_FSYNC;
  R405VfsRequest q=r405_vfs_request405(f,R405_VFS_SYNC,0,0);R408OperationTicket ticket;
  q.flags=flags;
  if(!r405_vfs_before405(f,&q,&ticket))return SQLITE_IOERR_FSYNC;
  return r405_vfs_after405(f,&q,ticket,f->real->pMethods->xSync(f->real,flags));
}
static int r405_vfs_size405(sqlite3_file *p,sqlite3_int64 *size){
  R405VfsFile *f=r405_vfs_file405(p);
  if(!size)return SQLITE_MISUSE;
  *size=0;
  if(!f||f->failed||!f->real->pMethods->xFileSize)return SQLITE_IOERR_FSTAT;
  R405VfsRequest q=r405_vfs_request405(f,R409_VFS_SIZE,0,0);R408OperationTicket ticket;
  if(!r405_vfs_before405(f,&q,&ticket))return SQLITE_IOERR_FSTAT;
  sqlite3_int64 observed=0;
  int rc=f->real->pMethods->xFileSize(f->real,&observed);
  q.observed=observed;
  int result=r405_vfs_after405(f,&q,ticket,rc);
  if(result==SQLITE_OK){
    if(observed<0||(uint64_t)observed>f->maximum){
      r408_vfs_quarantine405(f,&q);return SQLITE_IOERR_FSTAT;
    }
    *size=observed;
  }
  return result;
}
static int r405_vfs_lock_file405(sqlite3_file *p,int lock){
  R405VfsFile *f=r405_vfs_file405(p);
  if(!f||lock<SQLITE_LOCK_SHARED||lock>SQLITE_LOCK_EXCLUSIVE)return SQLITE_IOERR_LOCK;
  R405VfsRequest q=r405_vfs_request405(f,R405_VFS_LOCK,0,0);R408OperationTicket ticket;q.flags=lock;
  if(!r405_vfs_before405(f,&q,&ticket))return SQLITE_IOERR_LOCK;
  return r405_vfs_after405(f,&q,ticket,f->real->pMethods->xLock(f->real,lock));
}
static int r405_vfs_unlock_file405(sqlite3_file *p,int lock){
  R405VfsFile *f=r405_vfs_file405(p);
  if(!f||(lock!=SQLITE_LOCK_NONE&&lock!=SQLITE_LOCK_SHARED))return SQLITE_IOERR_UNLOCK;
  R405VfsRequest q=r405_vfs_request405(f,R405_VFS_UNLOCK,0,0);R408OperationTicket ticket;q.flags=lock;
  if(!r405_vfs_before405(f,&q,&ticket))return SQLITE_IOERR_UNLOCK;
  return r405_vfs_after405(f,&q,ticket,f->real->pMethods->xUnlock(f->real,lock));
}
static int r405_vfs_reserved405(sqlite3_file *p,int *out){
  R405VfsFile *f=r405_vfs_file405(p);
  if(!out)return SQLITE_MISUSE;
  *out=0;
  if(!f||f->failed||!f->real->pMethods->xCheckReservedLock)return SQLITE_IOERR_CHECKRESERVEDLOCK;
  R405VfsRequest q=r405_vfs_request405(f,R409_VFS_RESERVED,0,0);R408OperationTicket ticket;
  if(!r405_vfs_before405(f,&q,&ticket))return SQLITE_IOERR_CHECKRESERVEDLOCK;
  int observed=0,rc=f->real->pMethods->xCheckReservedLock(f->real,&observed);
  q.observed=observed;
  int result=r405_vfs_after405(f,&q,ticket,rc);
  if(result==SQLITE_OK)*out=observed;
  return result;
}
static int r405_vfs_control405(sqlite3_file *p,int op,void *arg){
  R405VfsFile *f=r405_vfs_file405(p);
  if(!f||f->failed)return SQLITE_IOERR;
  if(op==SQLITE_FCNTL_SYNC||op==SQLITE_FCNTL_COMMIT_PHASETWO||op==SQLITE_FCNTL_OVERWRITE){
    /* SQLite permits NULL here. This is a notification, not a substitute
     * for xSync or an authorization to execute an unbounded super-journal
     * pathname. The RPC carries only the exact notification opcode. */
    R405VfsRequest q=r405_vfs_request405(f,R409_VFS_CONTROL,0,0);
    R408OperationTicket ticket;q.flags=op;
    if(!r405_vfs_before405(f,&q,&ticket))return SQLITE_IOERR;
    int rc=f->real->pMethods->xFileControl(f->real,op,NULL);
    return r405_vfs_after405(f,&q,ticket,rc);
  }
  if(op==SQLITE_FCNTL_MMAP_SIZE){
    if(!arg)return SQLITE_MISUSE;
    sqlite3_int64 requested=*(sqlite3_int64 *)arg;
    *(sqlite3_int64 *)arg=0;
    /* Negative means query the current ceiling; zero means disable. Positive
     * requests are refused explicitly, not silently accepted as a map grant. */
    return requested>0?SQLITE_IOERR_MMAP:SQLITE_OK;
  }
  if(op==SQLITE_FCNTL_SIZE_HINT){
    if(!arg)return SQLITE_MISUSE;
    if(!f->real->pMethods->xFileControl)return SQLITE_NOTFOUND;
    R405VfsRequest q=r405_vfs_request405(f,R405_VFS_HINT,0,*(sqlite3_int64 *)arg);R408OperationTicket ticket;
    if(!r405_vfs_before405(f,&q,&ticket))return SQLITE_FULL;
    return r405_vfs_after405(f,&q,ticket,f->real->pMethods->xFileControl(f->real,op,arg));
  }
  if(op==SQLITE_FCNTL_VFSNAME){
    if(!arg)return SQLITE_MISUSE;
    *(char **)arg=NULL;
    /* SQLite's caller owns/frees this string using the SAME engine allocator.
     * The finite requested payload is admitted before allocating it; this
     * does not pretend the engine allocator's overhead has been qualified. */
    static const char name[]=R405_VFS_NAME;
    if(!f->real->pMethods->xFileControl)return SQLITE_NOTFOUND;
    /* Ask the actual open parent file, not the default VFS registry. A parent
     * may itself be a shim. Returning only our name concealed that chain.
     * This payload ceiling is NOT a bound on the parent's internal allocator;
     * that remains an engine/parent admission obligation in RESOURCE-U2-R3. */
    R405VfsRequest q=r405_vfs_request405(f,R409_VFS_CONTROL,0,R405_VFS_PATH);
    R408OperationTicket ticket;q.flags=op;
    if(!r405_vfs_before405(f,&q,&ticket))return SQLITE_IOERR;
    char *parent=NULL,*value=NULL;
    int rc=f->real->pMethods->xFileControl(f->real,op,&parent);
    if(rc==SQLITE_OK){
      size_t length=0;
      if(parent)while(length<R405_VFS_PATH&&parent[length])length++;
      if(!parent||length!=sizeof(name)-1||memcmp(parent,name,sizeof(name)))
        rc=SQLITE_IOERR;
      else{
        /* The proxy is this VFS's transport, not a second VFS stack layer.
         * Transfer its same-engine allocation, rather than duplicating the
         * registered name or advertising a fictitious underlying VFS. */
        value=parent;parent=NULL;q.observed=(sqlite3_int64)(length+1);
      }
    }
    /* VFSNAME's documented output is SQLite-allocated and caller-owned.
     * Free the parent result on every outcome, using this exact API table. */
    sqlite3_free(parent);
    int result=r405_vfs_after405(f,&q,ticket,rc);
    if(result!=SQLITE_OK){sqlite3_free(value);return result;}
    *(char **)arg=value;return SQLITE_OK;
  }
  /* No raw parent file/VFS pointer, arbitrary PRAGMA, chunk-size, persist-WAL,
   * temporary-file or atomic-write escape. SQLite may use its safe fallback. */
  if(op!=SQLITE_FCNTL_LOCKSTATE&&op!=SQLITE_FCNTL_HAS_MOVED&&op!=SQLITE_FCNTL_DATA_VERSION)
    return SQLITE_NOTFOUND;
  if(!arg)return SQLITE_MISUSE;
  if(!f->real->pMethods->xFileControl)return SQLITE_NOTFOUND;
  union {int i;unsigned u;} value={0};
  if(op==SQLITE_FCNTL_DATA_VERSION)*(unsigned *)arg=0;else *(int *)arg=0;
  R405VfsRequest q=r405_vfs_request405(f,R409_VFS_CONTROL,0,0);R408OperationTicket ticket;
  q.flags=op;
  if(!r405_vfs_before405(f,&q,&ticket))return SQLITE_IOERR;
  int rc=f->real->pMethods->xFileControl(f->real,op,&value);
  q.observed=op==SQLITE_FCNTL_DATA_VERSION?(sqlite3_int64)value.u:(sqlite3_int64)value.i;
  int result=r405_vfs_after405(f,&q,ticket,rc);
  if(result==SQLITE_OK){
    if(op==SQLITE_FCNTL_DATA_VERSION)*(unsigned *)arg=value.u;else *(int *)arg=value.i;
  }
  return result;
}
static int r405_vfs_sector405(sqlite3_file *p){
  R405VfsFile *f=r405_vfs_file405(p);
  if(!f||f->failed)return 0;
  R405VfsRequest q=r405_vfs_request405(f,R409_VFS_SECTOR,0,0);R408OperationTicket ticket;
  if(!f->real->pMethods->xSectorSize||!r405_vfs_before405(f,&q,&ticket)){
    /* This callback cannot return an SQLite error. Poison the connection
     * rather than let a fallback sector size authorize subsequent writes. */
    if(!f->failed)r408_vfs_quarantine405(f,&q);
    return 0;
  }
  int sector=f->real->pMethods->xSectorSize(f->real);q.observed=sector;
  int rc=r405_vfs_after405(f,&q,ticket,SQLITE_OK);
  if(rc!=SQLITE_OK||sector<=0){
    if(!f->failed)r408_vfs_quarantine405(f,&q);
    return 0;
  }
  return sector;
}
static int r405_vfs_characteristics405(sqlite3_file *p){
  R405VfsFile *f=r405_vfs_file405(p);
  if(!f||f->failed||!f->real->pMethods->xDeviceCharacteristics)return 0;
  /* Query the actual parent under an operation ticket. Returning zero is a
   * deliberate conservative subset: the shim adds admission, journal and
   * verification steps, so a parent's atomicity is not automatically ours. */
  R405VfsRequest q=r405_vfs_request405(f,R411_VFS_CHARACTERISTICS,0,0);
  R408OperationTicket ticket;
  if(!r405_vfs_before405(f,&q,&ticket)){
    if(!f->failed)r408_vfs_quarantine405(f,&q);
    return 0;
  }
  q.observed=f->real->pMethods->xDeviceCharacteristics(f->real);
  (void)r405_vfs_after405(f,&q,ticket,SQLITE_OK);
  return 0;
}
static R405VfsRequest r407_vfs_shm_request405(R405VfsFile *f,unsigned op,
  sqlite3_int64 offset,sqlite3_int64 length){
  return (R405VfsRequest){.reservation=f->shm.reservation,
    .generation=f->shm.generation,.epoch=r405_vfs_host.epoch,
    .namespaceId=r405_vfs_host.namespaceId,.maximum=f->shm.maximum,
    .token=f->shm.token,.category=2,.operation=op,.offset=offset,.length=length,
    .canonicalPath=f->shmPath,.connection=f->connection};
}
static int r408_vfs_cancel_shm405(R405VfsFile *f,R405VfsRequest *q){
  if(f->shmState!=R408_SHM_RESERVED||f->shmAttached||f->failed)return 0;
  int lease=r408_vfs_shm405(f,q,R408_SHM_CANCEL_BEFORE_EFFECT);
  int object=r408_vfs_object405(f,q,R408_OBJECT_CANCEL_BEFORE_EFFECT);
  if(lease&&object&&!f->cleanupCount&&!f->unsettled&&!f->pendingTicket.value){
    f->shmState=R408_SHM_RELEASED;f->shmDetached=1;return 1;
  }
  r408_vfs_quarantine405(f,q);return 0;
}
static int r405_vfs_shm_map405(sqlite3_file *p,int page,int bytes,int extend,void volatile **out){
  R405VfsFile *f=r405_vfs_file405(p);if(out)*out=NULL;
  if(r405_vfs_host.shared){
    if(!f||f->failed||f->category!=0||!out||!f->real->pMethods||
      f->real->pMethods->iVersion<2||!f->real->pMethods->xShmMap)return SQLITE_IOERR_SHMMAP;
    return f->real->pMethods->xShmMap(f->real,page,bytes,extend,out);
  }
  if(!f||f->failed||!out||f->category!=0||page<0||bytes<=0||
    (f->shmPageBytes&&f->shmPageBytes!=bytes)||
    f->real->pMethods->iVersion<2||!f->real->pMethods->xShmMap)return SQLITE_IOERR_SHMMAP;
  /* Acquire once per MAIN handle. Every connection gets an independent
   * reference on the Guardian's shared SHM object. Global/process references
   * belong to Guardian, not to a per-DSO counter. Repeated maps cannot replace
   * the grant, shrink the retained extent, or reuse MAIN reservation fields. */
  if(f->shmState==R408_SHM_NONE||f->shmState==R408_SHM_RELEASED){
    size_t n=strlen(f->path);
    if(n>sizeof(f->shmPath)-5)return SQLITE_CANTOPEN;
    memcpy(f->shmPath,f->path,n);memcpy(f->shmPath+n,"-shm",5);
    R405VfsRequest acquire=r407_vfs_shm_request405(f,R407_VFS_SHM_ACQUIRE,0,0);
    R407VfsGrant grant;
    if(!r407_vfs_grant405(f,&acquire,&grant))return SQLITE_FULL;
    f->shm=grant;f->shmState=R408_SHM_RESERVED;
    if(grant.reservation.value==f->reservation.value){
      acquire.reservation=grant.reservation;acquire.generation=grant.generation;
      r408_vfs_quarantine405(f,&acquire);return SQLITE_IOERR_SHMMAP;
    }
    /* A successful prior unmap closed that logical reference in Guardian.
     * Reacquire instead of reusing its ticket; the durable obligation remains
     * Guardian-owned. Failed unmap never reaches this branch (f->failed). */
    f->shm=grant;f->shmDetached=0;
    f->shmExtent=0;f->shmPageBytes=0;
  }
  sqlite3_int64 extent=((sqlite3_int64)page+1)*bytes;
  if(extent<f->shmExtent)extent=f->shmExtent;
  R405VfsRequest q=r407_vfs_shm_request405(f,R405_VFS_SHM,0,extent);
  /* SQLite supplies a C truth value, not necessarily the integer 1. Quota
   * checks still cover the identical full extent before the parent effect. */
  q.flags=extend!=0;q.referenceDelta=f->shmAttached?0:1;
  R408OperationTicket ticket;
  if(!r405_vfs_before405(f,&q,&ticket)){
    if(f->shmState==R408_SHM_RESERVED)(void)r408_vfs_cancel_shm405(f,&q);
    return SQLITE_FULL;
  }
  unsigned newReference=!f->shmAttached;
  int rc=f->real->pMethods->xShmMap(f->real,page,bytes,extend,out);
  if(rc==SQLITE_OK){
    /* Record the local effect before any authority acknowledgement can fail.
     * OK/NULL is still a logical reference and must survive quarantine. */
    f->shmAttached=1;
    f->shmState=*out?R408_SHM_MAPPED:R408_SHM_ATTACHED;
  }
  q.mapped=*out!=NULL;
  int result=r405_vfs_after405(f,&q,ticket,rc);
  if(result!=SQLITE_OK)*out=NULL;
  else{
    /* SQLite may return OK/NULL when extend=0 and no SHM file exists.
     * The host sees pointer presence through q.mapped (not the address) and
     * must retain any uncertain object/reference. */
    if(newReference&&!r408_vfs_shm405(f,&q,R408_SHM_ATTACH_REFERENCE)){
      r408_vfs_quarantine405(f,&q);*out=NULL;return SQLITE_IOERR_SHMMAP;
    }
    f->shmAttached=1;f->shmState=*out?R408_SHM_MAPPED:R408_SHM_ATTACHED;
    f->shmPageBytes=bytes;
    if(*out&&extent>f->shmExtent)f->shmExtent=extent;
  }
  return result;
}
static int r405_vfs_shm_lock405(sqlite3_file *p,int offset,int n,int flags){
  R405VfsFile *f=r405_vfs_file405(p);
  if(r405_vfs_host.shared){
    if(!f||f->failed||!f->real->pMethods||f->real->pMethods->iVersion<2||
      !f->real->pMethods->xShmLock)return SQLITE_IOERR_SHMLOCK;
    return f->real->pMethods->xShmLock(f->real,offset,n,flags);
  }
  if(!f||f->failed||!f->shm.shmLease.value||f->real->pMethods->iVersion<2||
    !f->real->pMethods->xShmLock)return SQLITE_IOERR_SHMLOCK;
  if(offset<0||n<=0||offset>SQLITE_SHM_NLOCK-n||!f->shmAttached||
    (flags!=(SQLITE_SHM_LOCK|SQLITE_SHM_SHARED)&&
     flags!=(SQLITE_SHM_LOCK|SQLITE_SHM_EXCLUSIVE)&&
     flags!=(SQLITE_SHM_UNLOCK|SQLITE_SHM_SHARED)&&
     flags!=(SQLITE_SHM_UNLOCK|SQLITE_SHM_EXCLUSIVE)))return SQLITE_IOERR_SHMLOCK;
  R405VfsRequest q=r407_vfs_shm_request405(f,R405_VFS_SHM_LOCK,offset,n);
  R408OperationTicket ticket;q.flags=flags;
  if(!r405_vfs_before405(f,&q,&ticket))return SQLITE_IOERR_SHMLOCK;
  return r405_vfs_after405(f,&q,ticket,f->real->pMethods->xShmLock(f->real,offset,n,flags));
}
static void r405_vfs_barrier405(sqlite3_file *p){
  R405VfsFile *f=r405_vfs_file405(p);
  /* A quarantined mapping still needs ordering until it has been detached.
   * These fences are not fsync, a successful settlement or provider release. */
  atomic_thread_fence(memory_order_seq_cst);
  if(f&&!f->parentClosed&&(f->shmAttached||f->shared.attached)&&f->real->pMethods&&
    f->real->pMethods->iVersion>=2&&f->real->pMethods->xShmBarrier)
    f->real->pMethods->xShmBarrier(f->real);
  atomic_thread_fence(memory_order_seq_cst);
}
static int r405_vfs_shm_unmap405(sqlite3_file *p,int remove){
  R405VfsFile *f=r405_vfs_file405(p);
  if(!f)return SQLITE_IOERR_SHMMAP;
  if(r405_vfs_host.shared){
    if(!f->real->pMethods||f->real->pMethods->iVersion<2||
      !f->real->pMethods->xShmUnmap)return SQLITE_IOERR_SHMMAP;
    return f->real->pMethods->xShmUnmap(f->real,remove);
  }
  if(f->shmState==R408_SHM_NONE||f->shmState==R408_SHM_RELEASED)return SQLITE_OK;
  R405VfsRequest q=r407_vfs_shm_request405(f,R405_VFS_UNMAP,0,f->shmExtent);
  if(f->shmState==R408_SHM_RESERVED)
    return r408_vfs_cancel_shm405(f,&q)?SQLITE_OK:SQLITE_IOERR_SHMMAP;
  if(f->failed||!f->shmAttached||
    f->real->pMethods->iVersion<2||!f->real->pMethods->xShmUnmap)return SQLITE_IOERR_SHMMAP;
  R408OperationTicket ticket;q.flags=remove!=0;q.referenceDelta=-1;
  if(!r405_vfs_before405(f,&q,&ticket))return SQLITE_IOERR_SHMMAP;
  /* Guardian must verify cross-process/all-reference closure BEFORE allowing
   * remove=1. An unmap is never a local/provider release receipt. */
  f->shmState=R408_SHM_DETACHING;
  int rc=r405_vfs_after405(f,&q,ticket,f->real->pMethods->xShmUnmap(f->real,remove));
  if(rc==SQLITE_OK){
    f->shmState=R408_SHM_RELEASE_PENDING;
    if(!r408_vfs_shm405(f,&q,R408_SHM_DETACH_REFERENCE)){
      r408_vfs_quarantine405(f,&q);return SQLITE_IOERR_SHMMAP;
    }
    f->shmAttached=0;
    int lease=r408_vfs_shm405(f,&q,R408_SHM_RELEASE_LOCAL_REFERENCE);
    int object=r408_vfs_object405(f,&q,R408_OBJECT_CLOSE_LOCAL_REFERENCE);
    if(!lease||!object){r408_vfs_quarantine405(f,&q);return SQLITE_IOERR_SHMMAP;}
    f->shmDetached=1;f->shmState=R408_SHM_RELEASED;
  }
  return rc;
}
static int r405_vfs_fetch405(sqlite3_file *p,sqlite3_int64 at,int n,void **out){
  if(!out)return SQLITE_MISUSE;
  *out=NULL;
  R405VfsFile *f=r405_vfs_file405(p);
  if(!f||f->failed||at<0||n<=0||at>INT64_MAX-n)return SQLITE_IOERR_MMAP;
  /* The accepted connection profile disables mmap. SQLite documents OK/NULL
   * as its ordinary xRead fallback; do not delegate to an unaccounted mmap. */
  return SQLITE_OK;
}
static int r405_vfs_unfetch405(sqlite3_file *p,sqlite3_int64 at,void *address){
  R405VfsFile *f=r405_vfs_file405(p);
  if(!f||f->failed||at<0)return SQLITE_IOERR_MMAP;
  /* No xFetch above returns a mapped address. A non-null unrecognized pointer
   * must not be passed to the parent or treated as a successful unmap. */
  return address?SQLITE_IOERR_MMAP:SQLITE_OK;
}
static const sqlite3_io_methods r405_vfs_methods={
  3,r405_vfs_close405,r405_vfs_read405,r405_vfs_write405,r405_vfs_truncate405,
  r405_vfs_sync405,r405_vfs_size405,r405_vfs_lock_file405,r405_vfs_unlock_file405,
  r405_vfs_reserved405,r405_vfs_control405,r405_vfs_sector405,r405_vfs_characteristics405,
  r405_vfs_shm_map405,r405_vfs_shm_lock405,r405_vfs_barrier405,r405_vfs_shm_unmap405,
  r405_vfs_fetch405,r405_vfs_unfetch405};
/* Do not advertise SHM or fetch methods that an older parent does not have.
 * A version-1 parent is not silently upgraded to a WAL-capable parent. */
static const sqlite3_io_methods r409_vfs_methods1={
  .iVersion=1,.xClose=r405_vfs_close405,.xRead=r405_vfs_read405,
  .xWrite=r405_vfs_write405,.xTruncate=r405_vfs_truncate405,.xSync=r405_vfs_sync405,
  .xFileSize=r405_vfs_size405,.xLock=r405_vfs_lock_file405,.xUnlock=r405_vfs_unlock_file405,
  .xCheckReservedLock=r405_vfs_reserved405,.xFileControl=r405_vfs_control405,
  .xSectorSize=r405_vfs_sector405,.xDeviceCharacteristics=r405_vfs_characteristics405};
static const sqlite3_io_methods r409_vfs_methods2={
  .iVersion=2,.xClose=r405_vfs_close405,.xRead=r405_vfs_read405,
  .xWrite=r405_vfs_write405,.xTruncate=r405_vfs_truncate405,.xSync=r405_vfs_sync405,
  .xFileSize=r405_vfs_size405,.xLock=r405_vfs_lock_file405,.xUnlock=r405_vfs_unlock_file405,
  .xCheckReservedLock=r405_vfs_reserved405,.xFileControl=r405_vfs_control405,
  .xSectorSize=r405_vfs_sector405,.xDeviceCharacteristics=r405_vfs_characteristics405,
  .xShmMap=r405_vfs_shm_map405,.xShmLock=r405_vfs_shm_lock405,
  .xShmBarrier=r405_vfs_barrier405,.xShmUnmap=r405_vfs_shm_unmap405};
#include "guardianIoA415.node.h"
static int r405_vfs_open405(sqlite3_vfs *v,const char *path,sqlite3_file *file,int flags,int *out){
  if(!file)return SQLITE_MISUSE;
  file->pMethods=NULL;
  ((R405VfsHandle *)file)->slot=NULL;
  if(out)*out=0;
  /* Defense in depth for the parent's final leaf. This is NOT a claim that
   * lexical forwarding proves the parent's actual FD or closes rename races. */
  flags|=SQLITE_OPEN_NOFOLLOW;
  R420FilePolicy policy={0};
  if(!r420_file_policy((unsigned)flags,&policy))return SQLITE_CANTOPEN;
  int temporary=path==NULL;
  int category=temporary?3:r405_vfs_category405(path);
  if(category<0||policy.category!=(unsigned)category||
    (temporary&&(!policy.ephemeral||!policy.create||policy.readOnly))||
    (!temporary&&policy.ephemeral)||
    (policy.deleteOnClose&&category==0))
    return SQLITE_CANTOPEN;
  R405VfsFile *f=r408_vfs_allocate405((unsigned)category,temporary?"":path);
  if(!f)return SQLITE_FULL;
  f->openFlags=flags;
  R405VfsRequest q=r405_vfs_request405(f,R405_VFS_OPEN,0,0);R408OperationTicket ticket={0};
  q.flags=flags;R407VfsGrant grant;
  int acquired;
  if(temporary){
    memset(&grant,0,sizeof(grant));
    int outcome=r405_vfs_ready405()?
      r405_vfs_host.temporary(&q,&grant,f->path,sizeof(f->path)):-1;
    acquired=r420_vfs_validate_grant(f,&q,&grant,outcome);
    if(acquired&&r405_vfs_category405(f->path)!=3){
      f->unsettled=1;r408_vfs_quarantine405(f,&q);acquired=0;
    }
  }else acquired=r407_vfs_grant405(f,&q,&grant);
  if(acquired){
    f->reservation=grant.reservation;f->generation=grant.generation;
    f->maximum=grant.maximum;f->token=grant.token;f->objectLive=1;
    q=r405_vfs_request405(f,R405_VFS_OPEN,0,0);q.flags=flags;
  }
  int admitted=acquired&&r405_vfs_before405(f,&q,&ticket),rc=SQLITE_CANTOPEN;
  if(acquired&&!admitted&&!f->failed){
    if(!r408_vfs_object405(f,&q,R408_OBJECT_CANCEL_BEFORE_EFFECT))
      r408_vfs_quarantine405(f,&q);
  }
  if(admitted){
    (void)v;
    rc=r415_proxy_open(f,flags,out);
    rc=r405_vfs_after405(f,&q,ticket,rc);
    const sqlite3_io_methods *m=f->real->pMethods;
    if(rc==SQLITE_OK&&(!m||m->iVersion<1||!m->xClose||!m->xRead||
      !m->xWrite||!m->xTruncate||!m->xSync||!m->xFileSize||!m->xLock||
      !m->xUnlock||!m->xCheckReservedLock||!m->xFileControl||
      !m->xSectorSize||!m->xDeviceCharacteristics)){
      /* The effect really returned OK; do not falsify that result to after().
       * The unusable handle is a separate retained cleanup obligation. */
      f->unsettled=1;r408_vfs_quarantine405(f,&q);rc=SQLITE_CANTOPEN;
    }
  }
  if(rc!=SQLITE_OK){
    if(out)*out=0;
    if(f->real->pMethods&&f->real->pMethods->xClose){
      f->parentClosed=1;
      int closed=f->real->pMethods->xClose(f->real);
      if(closed!=SQLITE_OK)f->unsettled=1;
      f->real->pMethods=NULL;
    }
    /* A failed effect or close is retained; only untouched slots recycle. */
    if(admitted)r408_vfs_quarantine405(f,&q);
    (void)r408_vfs_recycle405(f);
    return rc;
  }
  ((R405VfsHandle *)file)->slot=f;
  const sqlite3_io_methods *m=f->real->pMethods;
  /* SQLite permits optional SHM pointers to be absent. Do not advertise
   * wrapper SHM support when the actual parent cannot supply the full group. */
  int shm=m->iVersion>=2&&m->xShmMap&&m->xShmLock&&m->xShmBarrier&&m->xShmUnmap;
  file->pMethods=!shm?&r409_vfs_methods1:
    f->real->pMethods->iVersion==2?&r409_vfs_methods2:&r405_vfs_methods;
  return SQLITE_OK;
}
static int r405_vfs_delete405(sqlite3_vfs *v,const char *path,int sync){
  int category=r405_vfs_category405(path);if(category<0)return SQLITE_IOERR_DELETE;
  if(category==0||category==2)return SQLITE_IOERR_DELETE;
  /* Deletion can itself leave an unresolved ticket/object. It therefore owns
   * a persistent bounded slot, not a stack record lost on return. */
  R405VfsFile *f=r408_vfs_allocate405((unsigned)category,path);
  if(!f)return SQLITE_FULL;
  R405VfsRequest q=r405_vfs_request405(f,R405_VFS_DELETE,0,0);R408OperationTicket ticket;
  /* A missing file has no object grant to acquire or release. Obtain a
   * durably terminal namespace observation first, preserving SQLite's
   * extended no-entry result without inventing a zero-byte reservation. */
  q.flags=sync!=0;int exists=0;
  int probed=r405_vfs_host.observe(&q,&exists);
  if(probed!=SQLITE_OK||(exists!=0&&exists!=1)){
    f->failed=1;f->unsettled=1;return SQLITE_IOERR_DELETE;
  }
  if(!exists){
    return r408_vfs_recycle405(f)?SQLITE_IOERR_DELETE_NOENT:SQLITE_IOERR_DELETE;
  }
  q.flags=sync!=0;R407VfsGrant grant;
  if(!r407_vfs_grant405(f,&q,&grant)){
    (void)r408_vfs_recycle405(f);return SQLITE_IOERR_DELETE;
  }
  f->reservation=grant.reservation;f->generation=grant.generation;
  f->maximum=grant.maximum;f->token=grant.token;f->objectLive=1;
  if(category==2){f->shm=grant;f->shmState=R408_SHM_RESERVED;}
  q=r405_vfs_request405(f,R405_VFS_DELETE,0,0);q.flags=sync!=0;
  if(!r405_vfs_before405(f,&q,&ticket)){
    if(!f->failed){
      if(category==2)(void)r408_vfs_cancel_shm405(f,&q);
      else if(!r408_vfs_object405(f,&q,R408_OBJECT_CANCEL_BEFORE_EFFECT))
        r408_vfs_quarantine405(f,&q);
    }
    (void)r408_vfs_recycle405(f);return SQLITE_IOERR_DELETE;
  }
  (void)v;sqlite3_int64 observed=0;
  int rc=r405_vfs_host.io(&q,ticket,NULL,0,NULL,0,&observed);
  q.observed=observed;rc=r405_vfs_after405(f,&q,ticket,rc);
  if(rc==SQLITE_OK&&category==2){
    f->shmState=R408_SHM_RELEASE_PENDING;
    if(!r408_vfs_shm405(f,&q,R408_SHM_RELEASE_LOCAL_REFERENCE)){
      r408_vfs_quarantine405(f,&q);rc=SQLITE_IOERR_DELETE;
    }else f->shmState=R408_SHM_RELEASED;
  }
  if(rc==SQLITE_OK&&!r408_vfs_object405(f,&q,R408_OBJECT_CLOSE_LOCAL_REFERENCE)){
    r408_vfs_quarantine405(f,&q);rc=SQLITE_IOERR_DELETE;
  }
  if(rc==SQLITE_OK&&!r408_vfs_recycle405(f))rc=SQLITE_IOERR_DELETE;
  return rc;
}
static int r405_vfs_access405(sqlite3_vfs *v,const char *path,int flags,int *out){
  if(!out)return SQLITE_MISUSE;
  *out=0;int category=r405_vfs_category405(path);
  if(category<0||(flags!=SQLITE_ACCESS_EXISTS&&flags!=SQLITE_ACCESS_READWRITE&&
    flags!=SQLITE_ACCESS_READ))return SQLITE_CANTOPEN;
  /* A read-only namespace capability is separate from an object lease.
   * Its pre-effect intent, actual observation and terminal record live in
   * Guardian's reserved reference sideband, even when the leaf is absent. */
  R405VfsFile *f=r408_vfs_allocate405((unsigned)category,path);
  if(!f)return SQLITE_FULL;
  R405VfsRequest q=r405_vfs_request405(f,R409_VFS_ACCESS,0,0);
  q.flags=flags;(void)v;int observed=0;
  int rc=r405_vfs_host.observe(&q,&observed);
  if(rc==SQLITE_OK&&(observed==0||observed==1)){
    if(!r408_vfs_recycle405(f))return SQLITE_IOERR_ACCESS;
    *out=observed;return SQLITE_OK;
  }
  /* A missing acknowledgement may follow an issued intent/descriptor.
   * Retain this finite caller slot; do not claim a pre-effect cancellation. */
  f->failed=1;f->unsettled=1;
  return rc==SQLITE_OK?SQLITE_IOERR_ACCESS:rc;
}
static int r405_vfs_fullpath405(sqlite3_vfs *v,const char *path,int size,char *out){
  if(!out||size<1)return SQLITE_CANTOPEN;
  out[0]=0;
  if(r405_vfs_category405(path)<0||strlen(path)>=(size_t)size)return SQLITE_CANTOPEN;
  (void)v;memcpy(out,path,strlen(path)+1);return SQLITE_OK;
}
static void *r405_vfs_dlopen405(sqlite3_vfs *v,const char *path){(void)v;(void)path;return NULL;}
static void r405_vfs_dlerror405(sqlite3_vfs *v,int n,char *out){
  (void)v;if(n>0){const char *s="A405_DYNAMIC_LOAD_REFUSED";size_t bytes=strlen(s);
    if(bytes>=(size_t)n)bytes=(size_t)n-1;
    memcpy(out,s,bytes);out[bytes]=0;}
}
static void (*r405_vfs_dlsym405(sqlite3_vfs *v,void *h,const char *s))(void){
  (void)v;(void)h;(void)s;return NULL;
}
static void r405_vfs_dlclose405(sqlite3_vfs *v,void *h){(void)v;(void)h;}
static int r405_vfs_random405(sqlite3_vfs *v,int n,char *out){
  if(!out||n<0||n>4096)return 0;
  sqlite3_vfs *p=v->pAppData;return p->xRandomness(p,n,out);
}
static int r405_vfs_sleep405(sqlite3_vfs *v,int n){
  if(n<0||n>1000000)return 0;
  sqlite3_vfs *p=v->pAppData;return p->xSleep(p,n);
}
static int r405_vfs_time405(sqlite3_vfs *v,double *out){
  sqlite3_vfs *p=v->pAppData;return p->xCurrentTime(p,out);
}
static int r405_vfs_error405(sqlite3_vfs *v,int n,char *out){
  sqlite3_vfs *p=v->pAppData;return p->xGetLastError?p->xGetLastError(p,n,out):0;
}
/* Native-only, immutable after first registration; never a SQL/JS setter.
 * Absent real transport means all access through this VFS refuses. */
static inline int r405_vfs_register405(const R405VfsHost *host){
  /* Null/partial authority must not poison a later legitimate installation.
   * Registration never upgrades a SQL/JS caller or accepts an ACK as host. */
  if(!host||!host->before||!host->after||!host->object_settle||
    !host->ticket_settle||!host->shm_settle||!host->acquire||!host->io||!host->observe||
    !host->temporary||!host->shared||!host->epoch||!host->namespaceId||
    !host->namespaceGeneration||host->root[0]!='/'||
    !memchr(host->root,0,sizeof(host->root)))return SQLITE_AUTH;
  if(!r405_vfs_lock405())return SQLITE_BUSY;
  if(r405_vfs_registered){r405_vfs_unlock405();return SQLITE_MISUSE;}
  sqlite3_vfs *parent=sqlite3_vfs_find(NULL);
  if(!parent||parent->iVersion<1||!parent->xRandomness||
    !parent->xSleep||!parent->xCurrentTime){
    r405_vfs_unlock405();return SQLITE_CANTOPEN;
  }
  r405_vfs_host=*host;
  r405_vfs=(sqlite3_vfs){.iVersion=1,.szOsFile=sizeof(R405VfsHandle),
    .mxPathname=R405_VFS_PATH-1,.zName=R405_VFS_NAME,.pAppData=parent,
    .xOpen=r405_vfs_open405,.xDelete=r405_vfs_delete405,.xAccess=r405_vfs_access405,
    .xFullPathname=r405_vfs_fullpath405,.xDlOpen=r405_vfs_dlopen405,
    .xDlError=r405_vfs_dlerror405,.xDlSym=r405_vfs_dlsym405,.xDlClose=r405_vfs_dlclose405,
    .xRandomness=r405_vfs_random405,.xSleep=r405_vfs_sleep405,
    .xCurrentTime=r405_vfs_time405,.xGetLastError=r405_vfs_error405};
  int rc=sqlite3_vfs_register(&r405_vfs,0);
  if(rc==SQLITE_OK)r405_vfs_registered=1;
  else memset(&r405_vfs_host,0,sizeof(r405_vfs_host));
  r405_vfs_unlock405();return rc;
}
#endif
