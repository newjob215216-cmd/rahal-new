/* File-backed WAL exercise of the PRODUCTION wrapper and real Node SQLite
 * VFS. Only this test DSO supplies synthetic quota callbacks. They are NOT
 * compiled into production, installed by JS, or claimed as Guardian authority.
 * Root is a compiler-pinned new disposable directory, not an SQL argument. */
#include <sqlite3ext.h>
SQLITE_EXTENSION_INIT1
#include "../../artifacts/rahal/lib/rawEvidence/persistence/guardianVfsA405.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/sqliteEngineIdentityA407.node.h"
#include <stdio.h>
#ifndef RAHAL_A407_TEST_ROOT
#error Test root must be supplied by the isolated runner
#endif
static unsigned opens407,writes407,maps407,locks407,unmaps407,refs407,quarantines407;
static uint64_t tickets407=900;
static int acquire407(const R405VfsRequest *q,R407VfsGrant *grant){
  if(q->category>3||r405_vfs_category405(q->canonicalPath)!=(int)q->category)return 0;
  *grant=(R407VfsGrant){.reservation={100+q->category},.generation=11,
    .shmLease={q->category==2?502:0},
    .epoch=q->epoch,.namespaceId=q->namespaceId,.maximum=4194304,
    .token=200+q->category,.category=q->category};
  return 1;
}
static int before407(const R405VfsRequest *q,R408OperationTicket *ticket){
  fprintf(stderr,"a407-vfs-before op=%u category=%u reservation=%llu delta=%d flags=%d length=%lld\n",
    q->operation,q->category,(unsigned long long)q->reservation.value,q->referenceDelta,q->flags,(long long)q->length);
  if(q->reservation.value!=100+q->category||q->generation!=11||
    q->epoch!=17||q->namespaceId!=19||q->token!=200+q->category||
    q->maximum!=4194304)return 0;
  if(q->category==2&&q->operation==R405_VFS_UNMAP&&q->flags&&refs407>1)return 0;
  *ticket=(R408OperationTicket){.value=++tickets407,.epoch=q->epoch,
    .namespaceId=q->namespaceId,.generation=q->generation,.connection=q->connection};
  return 1;
}
static int after407(const R405VfsRequest *q,R408OperationTicket ticket,sqlite3_file *p,int rc){
  (void)p;
  fprintf(stderr,"a407-vfs-after op=%u category=%u rc=%d mapped=%d\n",q->operation,q->category,rc,q->mapped);
  if(ticket.value<=900)return 0;
  if(rc!=SQLITE_OK)return
    (q->operation==R405_VFS_LOCK||q->operation==R405_VFS_SHM_LOCK)&&
    ((rc&255)==SQLITE_BUSY||(rc&255)==SQLITE_LOCKED);
  if(q->operation==R405_VFS_OPEN)opens407++;
  if(q->operation==R405_VFS_WRITE)writes407++;
  if(q->operation==R405_VFS_SHM)maps407++;
  if(q->operation==R405_VFS_SHM_LOCK)locks407++;
  if(q->operation==R405_VFS_UNMAP)unmaps407++;
  return 1;
}
static int object407(const R405VfsRequest *q,R408StorageId id,
  R408ObjectSettlement action,R408CleanupObligation *c){
  if(id.value!=q->reservation.value)return 0;
  if(action==R408_OBJECT_QUARANTINE){
    quarantines407++;*c=(R408CleanupObligation){.value=id.value,.epoch=q->epoch,
      .namespaceId=q->namespaceId,.generation=q->generation,
      .connection=q->connection,.domain=R408_OBJECT};
  }
  return 1;
}
static int ticket407(const R405VfsRequest *q,R408OperationTicket id,
  R408TicketSettlement action,R408CleanupObligation *c){
  if(!id.value||id.epoch!=q->epoch||id.namespaceId!=q->namespaceId||
    id.generation!=q->generation||id.connection!=q->connection)return 0;
  if(action==R408_TICKET_QUARANTINE){
    quarantines407++;*c=(R408CleanupObligation){.value=id.value,.epoch=q->epoch,
      .namespaceId=q->namespaceId,.generation=q->generation,
      .connection=q->connection,.domain=R408_OPERATION};
  }
  return 1;
}
static int shm407(const R405VfsRequest *q,R408ShmLeaseId id,
  R408ShmSettlement action,R408CleanupObligation *c){
  if(id.value!=502||q->category!=2)return 0;
  if(action==R408_SHM_ATTACH_REFERENCE)refs407++;
  if(action==R408_SHM_DETACH_REFERENCE){if(!refs407)return 0;refs407--;}
  if(action==R408_SHM_QUARANTINE){
    quarantines407++;*c=(R408CleanupObligation){.value=id.value,.epoch=q->epoch,
      .namespaceId=q->namespaceId,.generation=q->generation,
      .connection=q->connection,.domain=R408_SHM_LEASE};
  }
  return 1;
}
static int count407(sqlite3 *db,int expected){
  sqlite3_stmt *s=NULL;int rc=sqlite3_prepare_v2(db,"SELECT count(*) FROM sample",-1,&s,NULL);
  int ok=rc==SQLITE_OK&&s&&sqlite3_step(s)==SQLITE_ROW&&
    sqlite3_column_int(s,0)==expected&&sqlite3_step(s)==SQLITE_DONE;
  if(s&&sqlite3_finalize(s)!=SQLITE_OK)ok=0;
  return ok;
}
__attribute__((visibility("default")))
int sqlite3_testvfs407_init(sqlite3 *bootstrap,char **error,const sqlite3_api_routines *api){
  int rc=r407_sqlite_bind_engine(api);if(rc!=SQLITE_OK)return rc;
  (void)bootstrap;
  sqlite3 *a=NULL,*b=NULL;
  R405VfsHost host={.before=before407,.after=after407,.object_settle=object407,
    .ticket_settle=ticket407,.shm_settle=shm407,
    .acquire=acquire407,.epoch=17,.namespaceId=19};
  const char *root=RAHAL_A407_TEST_ROOT;
  if(strlen(root)>=sizeof(host.root))return SQLITE_CANTOPEN;
  memcpy(host.root,root,strlen(root)+1);
  if(r405_vfs_register405(NULL)!=SQLITE_AUTH||r405_vfs_registered)return SQLITE_MISUSE;
  rc=r405_vfs_register405(&host);if(rc!=SQLITE_OK)return rc;
  char file[R405_VFS_PATH];
  int n=snprintf(file,sizeof(file),"%s/catalog.sqlite",root);
  if(n<0||n>=(int)sizeof(file))return SQLITE_CANTOPEN;
  rc=sqlite3_open_v2(file,&a,SQLITE_OPEN_READWRITE|SQLITE_OPEN_CREATE,"rahal-guardian-a405");
  if(rc!=SQLITE_OK)goto failed;
  rc=sqlite3_exec(a,"PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL;PRAGMA wal_autocheckpoint=0;"
    "CREATE TABLE sample(id INTEGER PRIMARY KEY, value TEXT);INSERT INTO sample VALUES(1,'a407');",NULL,NULL,NULL);
  if(rc!=SQLITE_OK)goto failed;
  rc=sqlite3_open_v2(file,&b,SQLITE_OPEN_READWRITE,"rahal-guardian-a405");
  if(rc!=SQLITE_OK)goto failed;
  if(!count407(b,1)){rc=SQLITE_MISMATCH;goto failed;}
  rc=sqlite3_exec(a,"INSERT INTO sample VALUES(2,'wal-visible');",NULL,NULL,NULL);
  if(rc!=SQLITE_OK)goto failed;
  if(!count407(b,2)||refs407!=2||!maps407||!locks407||!writes407||opens407<3){
    rc=SQLITE_MISMATCH;goto failed;
  }
  rc=sqlite3_close(b);if(rc!=SQLITE_OK)goto failed;b=NULL;
  if(refs407!=1){rc=SQLITE_MISMATCH;goto failed;}
  rc=sqlite3_close(a);if(rc!=SQLITE_OK)goto failed;a=NULL;
  if(refs407||r405_vfs_live||quarantines407||unmaps407!=2){rc=SQLITE_MISMATCH;goto failed;}
  printf("{\"event\":\"a407-real-wal-wrapper\",\"opens\":%u,\"writes\":%u,\"shmMaps\":%u,"
    "\"shmLocks\":%u,\"shmUnmaps\":%u,\"localReferences\":%u,\"quarantines\":%u,"
    "\"sameEngine\":true,\"fileBacked\":true,\"targetVfsExplicit\":true,"
    "\"host\":\"SYNTHETIC_TEST_ONLY\",\"provider\":\"UNKNOWN\"}\n",
    opens407,writes407,maps407,locks407,unmaps407,refs407,quarantines407);
  return SQLITE_OK_LOAD_PERMANENTLY;
failed:
  fprintf(stderr,"a407-vfs-database-error extended=%d message=%s\n",
    a?sqlite3_extended_errcode(a):rc,a?sqlite3_errmsg(a):"no target");
  if(error)*error=sqlite3_mprintf("A407_REAL_VFS rc=%d opens=%u writes=%u maps=%u locks=%u refs=%u quarantine=%u",
    rc,opens407,writes407,maps407,locks407,refs407,quarantines407);
  if(b)(void)sqlite3_close(b);
  if(a)(void)sqlite3_close(a);
  /* Retain the test DSO if the VFS was registered, even on a failed exercise.
   * An SQL error still reaches the Node checker through the missing success
   * marker in the log; no failed exercise is promoted to successful evidence.
   * Returning an error here could unload registered VFS function pointers. */
  if(r405_vfs_registered){
    fprintf(stderr,"A407_REAL_VFS_EXERCISE_FAILED rc=%d opens=%u writes=%u maps=%u locks=%u refs=%u quarantine=%u\n",
      rc,opens407,writes407,maps407,locks407,refs407,quarantines407);
    return SQLITE_OK_LOAD_PERMANENTLY;
  }
  return rc;
}
