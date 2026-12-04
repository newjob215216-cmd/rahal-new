/* Private, same-engine production Backup body. Included only by the trusted
 * Reader image, never a path opener, N-API setter or qualification adapter.
 * Source is BORROWED from that Reader's actual engine connection. Scratch is
 * owned here and created only through the registered Guardian VFS.
 * This volatile state is not A403/A402/A418 or a provider receipt.
 */
#ifndef RAHAL_PRODUCTION_BACKUP426
#define RAHAL_PRODUCTION_BACKUP426
#include "nativeResourceBoundary.node.h"
enum {R426_ORIGINAL=1,R426_SCRATCH=2};
enum {R426_UNUSED,R426_BOUND,R426_OPEN,R426_COPYING,R426_COPIED,
 R426_READING,R426_CLOSING,R426_RETAINED,R426_CLOSED_LOCAL};
typedef struct {uint64_t device,inode,mount,bytes;unsigned present,known;} R426Part;
typedef struct {
 unsigned role;uint64_t epoch,namespaceId,namespaceGeneration,generation,reservation,object,sourceToken;
 const sqlite3_api_routines *engine;
 R426Part topology[3]; /* exact MAIN/WAL/SHM, including proved absence */
 unsigned char checkpoint[32];
} R426Authority;
typedef struct {
 R426Authority original,scratch;
 sqlite3 *source,*destination;sqlite3_backup *backup;sqlite3_stmt *statement;
 unsigned phase,sourceBorrowed,sourceCloseUnknown,statementUncertain;
 unsigned destinationCloseUnknown,backupFinished,copyDone,profileReadback,retiring,resourceRequired;
 unsigned preparing,stepping,finalizing;
 uint64_t steps,pageBound;int pageCount,remaining;
 int primary,finishResult,closeResult,statementResult,statementStepResult,statementFinalizeError;
} R426Backup;
static R426Backup backup426;
static int r426_nonzero426(const unsigned char *p,size_t n){
 unsigned v=0;for(size_t i=0;i<n;i++)v|=p[i];return v!=0;
}
static int r426_part426(const R426Part *p){
 return p->known==1&&p->present<=1&&(p->present?
   p->inode&&p->mount:!p->device&&!p->inode&&!p->mount&&!p->bytes);
}
/* Pure predicate, NOT an authority issuer. Only native verified bindings may
 * reach the production caller. Matching numbers/hashes are not authentication. */
static int r426_pair426(const R426Authority *a,const R426Authority *b,
 const sqlite3_api_routines *api){
 if(!a||!b||!api||a->role!=R426_ORIGINAL||b->role!=R426_SCRATCH||
  a->engine!=api||b->engine!=api||!a->epoch||a->epoch!=b->epoch||
  !a->namespaceId||!b->namespaceId||a->namespaceId==b->namespaceId||
  !a->namespaceGeneration||!b->namespaceGeneration||
  !a->generation||!b->generation||!a->sourceToken||!b->sourceToken||
  !a->reservation||!b->reservation||
  a->reservation==b->reservation||!a->object||!b->object||a->object==b->object||
  !r426_nonzero426(a->checkpoint,sizeof(a->checkpoint)))return 0;
 for(unsigned i=0;i<3;i++)if(!r426_part426(&a->topology[i]))return 0;
 return a->topology[0].present==1;
}
static int r426_source_same426(const R426Authority *a,const R426Authority *b){
 if(a->role!=R426_ORIGINAL||b->role!=R426_ORIGINAL||
  a->epoch!=b->epoch||a->namespaceId!=b->namespaceId||
  a->namespaceGeneration!=b->namespaceGeneration||
  a->generation!=b->generation||a->reservation!=b->reservation||
  a->object!=b->object||a->sourceToken!=b->sourceToken||a->engine!=b->engine||
  memcmp(a->checkpoint,b->checkpoint,sizeof(a->checkpoint)))return 0;
 for(unsigned i=0;i<3;i++){
  const R426Part *x=&a->topology[i],*y=&b->topology[i];
  if(!r426_part426(x)||!r426_part426(y)||x->present!=y->present||
   x->device!=y->device||x->inode!=y->inode||x->mount!=y->mount||
   x->bytes!=y->bytes)return 0;
 }
 return 1;
}
static int r426_target_same426(const R426Authority *a,const R426Authority *b){
 return a->role==R426_SCRATCH&&b->role==R426_SCRATCH&&
  a->epoch==b->epoch&&a->namespaceId==b->namespaceId&&
  a->namespaceGeneration==b->namespaceGeneration&&a->generation==b->generation&&
  a->reservation==b->reservation&&a->object==b->object&&
  a->sourceToken==b->sourceToken&&a->engine==b->engine;
}
static void r426_quarantine426(R426Backup *s,int rc){
 if(!s->primary)s->primary=rc==SQLITE_OK?SQLITE_ABORT:rc;
 s->phase=R426_RETAINED;
}
/* An idle slot is the ONLY reentry state. Local close, successful Backup,
 * process callback/destructor and labels supplied by callers never mint reuse. */
static int r426_idle426(const R426Backup *s){
 return s->phase==R426_UNUSED&&!s->source&&!s->destination&&!s->backup&&
  !s->statement&&!s->sourceBorrowed&&!s->sourceCloseUnknown&&
   !s->destinationCloseUnknown&&!s->statementUncertain&&!s->preparing&&
   !s->stepping&&!s->finalizing&&!s->retiring;
}
static int r426_terminal426(R426Backup *s){
 /* The native service checks the EXISTING all-holder authority, provider
  * release and canonical destruction. Missing evidence stays UNKNOWN. */
  if(s&&(s->preparing||s->stepping||s->finalizing||s->retiring)){
   s->statementUncertain=1;if(!s->primary)s->primary=SQLITE_MISUSE;return 0;
  }
  int local=s&&!s->primary&&s->scratch.epoch&&s->scratch.namespaceId&&s->scratch.namespaceGeneration&&
   !s->sourceBorrowed&&!s->sourceCloseUnknown&&!s->source&&
  !s->destination&&!s->backup&&!s->statement&&!s->destinationCloseUnknown&&
   !s->statementUncertain&&!s->preparing&&!s->stepping&&!s->finalizing&&!s->retiring&&
   r436_bridge&&r436_bridge->terminal;
  if(!local)return 0;
  const R426Backup expected=*s;const R436Bridge *bridge=r436_bridge;
  int (*verify)(uint64_t,uint64_t,uint64_t)=bridge->terminal;
  s->finalizing=1;
  int result=verify(s->scratch.epoch,s->scratch.namespaceId,s->scratch.namespaceGeneration);
  s->finalizing=0;
  return result==1&&r436_bridge==bridge&&bridge->terminal==verify&&!memcmp(&expected,s,sizeof(expected));
}
/* Original authority originates in Guardian's baseline/custody reply and the
 * actual unix-VFS open handoff. Destination authority is the existing A413
 * host, then its actual acquired file slot. No pathname/test descriptor is an
 * issuer. Before destination opening only its NAMESPACE is populated. */
static int r426_native_binding426(sqlite3 *source,R426Authority *original,
 R426Authority *scratch){
 if(!source||!original||!scratch||!r413_registered||!r405_vfs_ready405()||
  r413_binding.engine!=sqlite3_api||sqlite3_db_readonly(source,"main")!=1||
  sqlite3_get_autocommit(source)||!catalog_limits38_profile(source,0,0))
  return SQLITE_AUTH;
 if(backup426.phase>=R426_OPEN&&(!sqlite3_api->txn_state||
   sqlite3_txn_state(source,"main")!=SQLITE_TXN_READ))return SQLITE_AUTH;
 R436Grant grant={0};
 if(!r436_association(source,&grant)||grant.epoch!=r413_binding.host.epoch||
  grant.namespaceId==r413_binding.host.namespaceId)return SQLITE_AUTH;
 *original=(R426Authority){.role=R426_ORIGINAL,.epoch=grant.epoch,
  .namespaceId=grant.namespaceId,.namespaceGeneration=grant.namespaceGeneration,
  .generation=grant.namespaceGeneration,.reservation=grant.reservation,
  .object=grant.object,.sourceToken=grant.sourceToken,.engine=sqlite3_api};
 memcpy(original->checkpoint,grant.checkpoint,32);
 for(unsigned i=0;i<3;i++){
  const R436Identity *s=&grant.source[i];
  original->topology[i]=(R426Part){.device=s->dev,.inode=s->ino,.mount=s->mount,
    .bytes=s->size,.present=s->ino!=0,.known=1};
 }
 *scratch=(R426Authority){.role=R426_SCRATCH,.epoch=r413_binding.host.epoch,
  .namespaceId=r413_binding.host.namespaceId,
  .namespaceGeneration=r413_binding.host.namespaceGeneration,.engine=sqlite3_api};
 if(!backup426.destination)return SQLITE_OK; /* not an issued file capability */
 sqlite3_file *file=NULL;
 if(sqlite3_file_control(backup426.destination,"main",SQLITE_FCNTL_FILE_POINTER,&file)!=SQLITE_OK||
  !file||(file->pMethods!=&r405_vfs_methods&&file->pMethods!=&r409_vfs_methods1&&
    file->pMethods!=&r409_vfs_methods2))return SQLITE_AUTH;
 R405VfsFile *slot=((R405VfsHandle *)file)->slot;int owned=0;
 for(unsigned i=0;i<R405_VFS_FILES;i++)if(slot==&r405_vfs_files[i]&&r405_vfs_slot_used[i])owned=1;
 if(!owned||slot->failed||slot->unsettled||!slot->objectLive||slot->category||
  !slot->connection||!slot->reservation.value||!slot->generation||!slot->token)return SQLITE_AUTH;
 scratch->reservation=slot->reservation.value;scratch->generation=slot->generation;
 scratch->sourceToken=slot->token;scratch->object=slot->connection;
 return SQLITE_OK;
}
static int r426_finalize426(R426Backup *s){
 if(!s)return SQLITE_MISUSE;
 if(s->preparing||s->stepping||s->finalizing){
  s->statementUncertain=1;r426_quarantine426(s,SQLITE_MISUSE);return SQLITE_MISUSE;
 }
 if(!s->statement)return SQLITE_OK;
 s->finalizing=1;const int evaluation=s->statementStepResult;
 sqlite3_stmt *owned=s->statement;s->statement=NULL;
 s->statementResult=sqlite3_finalize(owned); /* consume once, never retry */
 int failed=evaluation!=SQLITE_OK&&evaluation!=SQLITE_ROW&&evaluation!=SQLITE_DONE;
 int same=s->statementResult==evaluation||s->statementResult==(evaluation&255)||
   evaluation==(s->statementResult&255);
 s->statementFinalizeError=s->statementResult!=SQLITE_OK&&(!failed||!same)?
   s->statementResult:SQLITE_OK;
 if(s->resourceRequired&&r439_retire(R439_RETIRE_STATEMENT)!=SQLITE_OK){
  s->statementUncertain=1;r426_quarantine426(s,SQLITE_AUTH);
  if(s->statementFinalizeError==SQLITE_OK)s->statementFinalizeError=SQLITE_AUTH;
 }
 if(s->statementFinalizeError!=SQLITE_OK){
  s->statementUncertain=1;r426_quarantine426(s,s->statementFinalizeError);
 }
 s->finalizing=0;
 return s->statementFinalizeError;
}
static int r426_step426(R426Backup *s){
 if(!s||!s->statement)return SQLITE_MISUSE;
 if(s->preparing||s->stepping||s->finalizing||s->retiring){
  s->statementUncertain=1;r426_quarantine426(s,SQLITE_MISUSE);return SQLITE_MISUSE;
 }
 s->stepping=1;
 int rc=s->resourceRequired?r439_effect(R439_STEP,0,"productionBackupA426.node.h","r426_scalar426"):SQLITE_OK;
 if(rc==SQLITE_OK){
  if(s->primary||s->statementUncertain)rc=SQLITE_ABORT;
  else rc=sqlite3_step(s->statement);
 }
 s->statementStepResult=rc;s->stepping=0;
 return s->primary||s->statementUncertain?SQLITE_ABORT:rc;
}
static int r426_scalar426(R426Backup *s,sqlite3 *db,const char *sql,int expected){
 if(!s||!db||!sql)return SQLITE_MISUSE;
 if(s->preparing||s->stepping||s->finalizing||s->retiring){
  s->statementUncertain=1;r426_quarantine426(s,SQLITE_MISUSE);return SQLITE_MISUSE;
 }
 if(s->statement||s->statementUncertain)return SQLITE_MISUSE;
 s->preparing=1;
 int admitted=s->resourceRequired?r439_effect(R439_PREPARE,0,"productionBackupA426.node.h","r426_scalar426"):SQLITE_OK;
 if(admitted!=SQLITE_OK||s->primary||s->statementUncertain){
  s->preparing=0;return admitted!=SQLITE_OK?admitted:SQLITE_ABORT;
 }
 s->statementStepResult=SQLITE_OK;
 const char *tail=NULL;
 int rc=sqlite3_prepare_v3(db,sql,-1,0,&s->statement,&tail);
 s->preparing=0;
 if(s->primary||s->statementUncertain)rc=SQLITE_ABORT;
 if(rc==SQLITE_OK){
  if(!s->statement||!tail||*tail)rc=SQLITE_MISMATCH;
  else{
   rc=r426_step426(s);
   if(rc==SQLITE_ROW){
    if(sqlite3_column_count(s->statement)!=1||
     sqlite3_column_type(s->statement,0)!=SQLITE_INTEGER||
     sqlite3_column_int64(s->statement,0)!=expected)rc=SQLITE_MISMATCH;
    else{rc=r426_step426(s);
     if(rc==SQLITE_DONE)rc=SQLITE_OK;
     else if(rc==SQLITE_ROW)rc=SQLITE_MISMATCH;}
   }else if(rc==SQLITE_DONE)rc=SQLITE_MISMATCH;
  }
 }
 int closed=r426_finalize426(s);
 return rc!=SQLITE_OK?rc:closed;
}
static int r426_profile426(R426Backup *s,sqlite3 *db,int configure,int readonly){
 if(s->resourceRequired&&r439_effect(R439_PROFILE,0,"productionBackupA426.node.h","r426_profile426")!=SQLITE_OK)
  return SQLITE_AUTH;
 int trusted=-1,defensive=0,extensions=1;
 if(!db||!catalog_limits38_profile(db,configure,0)||
  sqlite3_db_readonly(db,"main")!=readonly)return SQLITE_MISMATCH;
 sqlite3_vfs *vfs=NULL;sqlite3_int64 mmap=-1;
 if(sqlite3_file_control(db,"main",SQLITE_FCNTL_VFS_POINTER,&vfs)!=SQLITE_OK||
  vfs!=&r405_vfs||
  sqlite3_file_control(db,"main",SQLITE_FCNTL_MMAP_SIZE,&mmap)!=SQLITE_OK||mmap)
  return SQLITE_AUTH;
 if(sqlite3_db_config(db,SQLITE_DBCONFIG_TRUSTED_SCHEMA,0,&trusted)!=SQLITE_OK||trusted||
  sqlite3_db_config(db,SQLITE_DBCONFIG_DEFENSIVE,1,&defensive)!=SQLITE_OK||!defensive||
  sqlite3_db_config(db,SQLITE_DBCONFIG_ENABLE_LOAD_EXTENSION,0,&extensions)!=SQLITE_OK||extensions)
  return SQLITE_AUTH;
 if(configure&&sqlite3_exec(db,
   "PRAGMA trusted_schema=OFF;PRAGMA temp_store=MEMORY;"
   "PRAGMA cache_size=-32;PRAGMA mmap_size=0",NULL,NULL,NULL)!=SQLITE_OK)
  return SQLITE_ERROR;
 const char *queries[]={"PRAGMA trusted_schema","PRAGMA temp_store",
  "PRAGMA cache_size","PRAGMA mmap_size"};
 const int expected[]={0,2,-32,0};
 for(unsigned i=0;i<4;i++){
  int rc=r426_scalar426(s,db,queries[i],expected[i]);if(rc!=SQLITE_OK)return rc;
 }
 return catalog_limits38_profile(db,0,0)?SQLITE_OK:SQLITE_MISMATCH;
}
static int r426_finish426(R426Backup *s){
 if(!s)return SQLITE_MISUSE;
 if(s->preparing||s->stepping||s->finalizing){
  r426_quarantine426(s,SQLITE_MISUSE);return SQLITE_MISUSE;
 }
 if(!s->backup)return SQLITE_OK;
 s->finalizing=1;
 sqlite3_backup *owned=s->backup;s->backup=NULL;
 s->finishResult=sqlite3_backup_finish(owned);s->backupFinished=1;
 if(s->resourceRequired&&r439_retire(R439_RETIRE_BACKUP)!=SQLITE_OK&&s->finishResult==SQLITE_OK)
  s->finishResult=SQLITE_AUTH;
 if(s->finishResult!=SQLITE_OK)r426_quarantine426(s,s->finishResult);
 s->finalizing=0;
 return s->finishResult;
}
static int r426_copy_steps426(R426Backup *s){
 if(!s||s->phase!=R426_COPYING||!s->backup||!s->source||!s->destination||
  !sqlite3_api->is_interrupted||!sqlite3_api->backup_remaining||
  !sqlite3_api->backup_pagecount||!sqlite3_api->backup_step)return SQLITE_MISUSE;
 if(s->preparing||s->stepping||s->finalizing||s->retiring){
  r426_quarantine426(s,SQLITE_MISUSE);return SQLITE_MISUSE;
 }
 /* Minimum actual SQLite page size is 512. MAIN plus WAL physical bytes
  * conservatively bounds the fixed read snapshot; never infer provider
  * capacity or source admission from this liveness bound. */
 uint64_t bytes=s->original.topology[0].bytes;
 if(s->original.topology[1].present){
  uint64_t wal=s->original.topology[1].bytes;
  if(bytes>UINT64_MAX-wal)return SQLITE_TOOBIG;
  bytes+=wal;
 }
 s->pageBound=bytes/512U+(bytes%512U!=0);
 if(!s->pageBound)s->pageBound=1; /* one completion call for an empty DB */
 if(s->pageBound>INT32_MAX)return SQLITE_TOOBIG;
 uint64_t attempts=s->pageBound/32U+(s->pageBound%32U!=0)+1;
 s->remaining=-1;s->pageCount=-1;
 while(s->steps<attempts){
  s->stepping=1;
  int admitted=s->resourceRequired?r439_effect(R439_BACKUP_STEP,0,"productionBackupA426.node.h","r426_copy_steps426"):SQLITE_OK;
  if(admitted!=SQLITE_OK||s->primary){
   s->stepping=0;return admitted!=SQLITE_OK?admitted:SQLITE_ABORT;
  }
  if(sqlite3_is_interrupted(s->source)||sqlite3_is_interrupted(s->destination)){
   s->stepping=0;return SQLITE_INTERRUPT;
  }
  /* One backup_init, finite positive progress only. BUSY/LOCKED and errors
   * are not retried. Source remains in its original fixed read transaction. */
  int rc=sqlite3_backup_step(s->backup,32);s->steps++;s->stepping=0;
  if(s->primary)return SQLITE_ABORT;
  if(rc!=SQLITE_OK&&rc!=SQLITE_DONE)return rc;
  int count=sqlite3_backup_pagecount(s->backup);
  int remaining=sqlite3_backup_remaining(s->backup);
  if(count<0||remaining<0||remaining>count||(uint64_t)count>s->pageBound||
   (s->pageCount>=0&&(count!=s->pageCount||remaining>=s->remaining)))return SQLITE_ABORT;
  s->pageCount=count;s->remaining=remaining;
  if(sqlite3_is_interrupted(s->source)||sqlite3_is_interrupted(s->destination))
   return SQLITE_INTERRUPT;
  if(rc==SQLITE_DONE)return remaining==0?SQLITE_DONE:SQLITE_CORRUPT;
  if(!remaining)return SQLITE_CORRUPT;
 }
 return SQLITE_ABORT;
}
static int r426_target_file426(R426Backup *s){
 sqlite3_file *file=NULL;
 if(!s->destination||sqlite3_file_control(s->destination,"main",
   SQLITE_FCNTL_FILE_POINTER,&file)!=SQLITE_OK||!file||
  (file->pMethods!=&r405_vfs_methods&&file->pMethods!=&r409_vfs_methods1&&
   file->pMethods!=&r409_vfs_methods2))return 0;
 R405VfsFile *slot=((R405VfsHandle *)file)->slot;
 int owned=0;
 for(unsigned i=0;i<R405_VFS_FILES;i++)
  if(slot==&r405_vfs_files[i]&&r405_vfs_slot_used[i])owned=1;
 if(!owned)return 0;
 return !slot->failed&&!slot->unsettled&&slot->objectLive&&
  slot->category==0&&slot->connection==s->scratch.object&&slot->reservation.value==s->scratch.reservation&&
  slot->generation==s->scratch.generation&&slot->token==s->scratch.sourceToken&&
  r413_binding.host.epoch==s->scratch.epoch&&
  r413_binding.host.namespaceId==s->scratch.namespaceId&&
  r413_binding.host.namespaceGeneration==s->scratch.namespaceGeneration;
}
static int r426_retire426(R426Backup *s){
 if(!s)return SQLITE_MISUSE;
 if(s->retiring||s->preparing||s->stepping||s->finalizing){
  r426_quarantine426(s,SQLITE_MISUSE);return SQLITE_MISUSE;
 }
 s->retiring=1;
 /* Always attempt independent statement, Backup and destination retirement;
  * a primary error must not strand the remaining known-owned handles. */
 int rc=r426_finalize426(s),finished=r426_finish426(s);
 if(rc==SQLITE_OK)rc=finished;
 if(s->destination&&!s->destinationCloseUnknown){
  sqlite3 *owned=s->destination;s->destination=NULL;
  s->closeResult=sqlite3_close(owned); /* NOT close_v2 deferred/zombie success */
  if(s->closeResult!=SQLITE_OK){
   /* SQLite close(BUSY) retains the connection. Never lose its address,
    * attempt another close, delete Scratch or admit a replacement. */
   s->destination=owned;s->destinationCloseUnknown=1;
   r426_quarantine426(s,s->closeResult);
   if(rc==SQLITE_OK)rc=s->closeResult;
  }else if(s->resourceRequired&&r439_retire(R439_RETIRE_CONNECTION)!=SQLITE_OK){
   s->destinationCloseUnknown=1;r426_quarantine426(s,SQLITE_AUTH);
   if(rc==SQLITE_OK)rc=SQLITE_AUTH;
  }
 }
 if(s->sourceBorrowed)s->sourceCloseUnknown=1;
 s->retiring=0;
 if(s->sourceBorrowed||s->destinationCloseUnknown||s->statementUncertain||
  s->primary||!r426_terminal426(s))s->phase=R426_RETAINED;
 else s->phase=R426_CLOSED_LOCAL;
 return s->primary?s->primary:rc;
}
static void r426_source_retired436(void *context,int known){
 R426Backup *s=context;
 if(s!=&backup426||!s->sourceBorrowed)return;
 /* Do not dereference the borrowed sqlite3* after real wrapper retirement.
  * Unknown fd/wrapper effects remain retained, including a close error. */
 s->source=NULL;s->sourceBorrowed=0;s->sourceCloseUnknown=known!=1;
 (void)r426_retire426(s);
}
static int r426_backup426(sqlite3 *source){
 R426Backup *s=&backup426;
 if(!r426_idle426(s))return SQLITE_BUSY;
 /* No effects precede the private source/whole-engine admission boundary. */
 R426Authority original={0},scratch={0};
 int rc=r426_native_binding426(source,&original,&scratch);
 if(rc!=SQLITE_OK)return rc;
 R436Grant resourceSource={0};
 if(r439_install()!=SQLITE_OK||!r436_association(source,&resourceSource)||
   !r436_grant_same(&resourceSource,&resource439.original))return SQLITE_AUTH;
 if(r439_effect(R439_BACKUP_INIT,sizeof(R426Backup),
   "productionBackupA426.node.h","r426_backup426")!=SQLITE_OK)return SQLITE_AUTH;
 if(original.role!=R426_ORIGINAL||scratch.role!=R426_SCRATCH||
  !original.topology[0].present||!r426_nonzero426(original.checkpoint,32)||
  !original.namespaceId||!scratch.namespaceId||original.namespaceId==scratch.namespaceId||
  original.epoch!=scratch.epoch||original.engine!=sqlite3_api||scratch.engine!=sqlite3_api)
  return SQLITE_AUTH;
 s->original=original;s->scratch=scratch;s->source=source;s->resourceRequired=1;
 s->sourceBorrowed=1;s->phase=R426_BOUND;
 if(!r436_track_close(source,r426_source_retired436,s)){
  r426_quarantine426(s,SQLITE_AUTH);return SQLITE_AUTH;
 }
 rc=r426_profile426(s,source,0,1);if(rc!=SQLITE_OK)goto failed;
 /* BEGIN alone is deferred: it does not pin a pager/WAL read snapshot.
  * Use the existing bounded scalar owner to establish the real read
  * transaction BEFORE destination effects and before Backup's first step. */
 rc=r426_scalar426(s,source,
  "SELECT EXISTS(SELECT rootpage FROM main.sqlite_schema LIMIT 1)",1);
 if(rc!=SQLITE_OK)goto failed;
 if(!sqlite3_api->txn_state||sqlite3_txn_state(source,"main")!=SQLITE_TXN_READ){
  rc=SQLITE_AUTH;goto failed;
 }
 char path[R405_VFS_PATH];
 int n=snprintf(path,sizeof(path),"%s/catalog.sqlite",r413_binding.host.root);
 if(n<=0||n>=(int)sizeof(path)){rc=SQLITE_CANTOPEN;goto failed;}
 /* No URI/ATTACH or OS copy. xOpen -> real Guardian acquire -> native producer
  * -> metadata reservation/checkpoint precedes the first physical effect.
  * Native binding must guarantee this exact leaf is fresh and cannot alias
  * original MAIN, a previous Scratch, or another actor's reservation. */
 rc=r439_effect(R439_BACKUP_OPEN,0,"productionBackupA426.node.h","sqlite3_open_v2");
 if(rc!=SQLITE_OK)goto failed;
 rc=sqlite3_open_v2(path,&s->destination,
  SQLITE_OPEN_READWRITE|SQLITE_OPEN_CREATE|SQLITE_OPEN_NOMUTEX,r405_vfs.zName);
 if(rc!=SQLITE_OK||!s->destination){if(rc==SQLITE_OK)rc=SQLITE_CANTOPEN;goto failed;}
 s->phase=R426_OPEN;
 R426Authority openedSource={0},openedTarget={0};
 rc=r426_native_binding426(source,&openedSource,&openedTarget);
 if(rc!=SQLITE_OK||!r426_source_same426(&s->original,&openedSource)||
  !r426_pair426(&openedSource,&openedTarget,sqlite3_api)){
  if(rc==SQLITE_OK)rc=SQLITE_AUTH;
  goto failed;
 }
 s->scratch=openedTarget;scratch=openedTarget;
 if(!r426_target_file426(s)){rc=SQLITE_AUTH;goto failed;}
 rc=r426_profile426(s,s->destination,1,0);if(rc!=SQLITE_OK)goto failed;
 rc=r439_effect(R439_BACKUP_INIT,0,"productionBackupA426.node.h","sqlite3_backup_init");
 if(rc!=SQLITE_OK)goto failed;
 s->backup=sqlite3_backup_init(s->destination,"main",source,"main");
 if(!s->backup){rc=sqlite3_errcode(s->destination);if(rc==SQLITE_OK)rc=SQLITE_ERROR;goto failed;}
 s->phase=R426_COPYING;
 /* One coherent SQLite Backup, no speculative busy loop/restart or partial
  * success. Source is in its existing fixed read transaction. All implicit
  * engine/allocator costs require admission at native_binding, not page guesses. */
 rc=r426_copy_steps426(s);
 s->copyDone=rc==SQLITE_DONE;
 int finished=r426_finish426(s);
 if(!s->copyDone){if(rc==SQLITE_OK)rc=SQLITE_ABORT;goto failed;}
 if(finished!=SQLITE_OK){rc=finished;goto failed;}
 s->phase=R426_COPIED;
 /* Re-read authenticated original topology/checkpoint AFTER copy. A native
  * transport ACK or filename/hash equality cannot replace source continuity. */
 R426Authority after={0},target={0};
 rc=r426_native_binding426(source,&after,&target);
 if(rc!=SQLITE_OK||!r426_source_same426(&original,&after)||
  !r426_pair426(&after,&target,sqlite3_api)||
  !r426_target_same426(&scratch,&target)||!r426_target_file426(s)){
  if(rc==SQLITE_OK)rc=SQLITE_AUTH;
  goto failed;
 }
 rc=r426_profile426(s,source,0,1);if(rc!=SQLITE_OK)goto failed;
 rc=r426_profile426(s,s->destination,0,0);if(rc!=SQLITE_OK)goto failed;
 /* After Backup, destination becomes query-only before catalog SQL. It stays
  * a separate natively owned connection, never attached to original MAIN. */
 rc=r439_effect(R439_PROFILE,0,"productionBackupA426.node.h","scratch_transaction");
 if(rc!=SQLITE_OK)goto failed;
 rc=sqlite3_exec(s->destination,"PRAGMA query_only=ON;BEGIN",NULL,NULL,NULL);
 if(rc!=SQLITE_OK)goto failed;
 rc=r426_scalar426(s,s->destination,"PRAGMA query_only",1);if(rc!=SQLITE_OK)goto failed;
 s->profileReadback=1;s->phase=R426_READING;return SQLITE_OK;
failed:
 r426_quarantine426(s,rc);
 (void)r426_retire426(s);return s->primary;
}
static sqlite3 *r426_catalog426(sqlite3 *original){
 return backup426.phase==R426_READING&&backup426.source==original&&
  backup426.profileReadback&&backup426.copyDone&&backup426.backupFinished?
  backup426.destination:original;
}
static int r426_readonly426(sqlite3 *original,sqlite3 *capture){
 if(!original||sqlite3_db_readonly(original,"main")!=1)return 0;
 return capture==original||(capture==r426_catalog426(original)&&capture&&
  backup426.phase==R426_READING&&backup426.profileReadback&&
  !sqlite3_get_autocommit(capture)&&catalog_limits38_profile(original,0,0));
}
static void r426_source_destructor426(sqlite3 *original){
 if(!backup426.sourceBorrowed||backup426.source!=original)return;
 /* A function destructor does not prove the SQLite wrapper close or all
  * source MAIN/WAL/SHM/OFD/VMA/actor references terminated. Never dereference
  * original after its owner's close attempt. Guardian remains authoritative. */
 (void)r426_retire426(&backup426);
 backup426.source=NULL;backup426.sourceCloseUnknown=1;
 backup426.phase=R426_RETAINED;
}
#endif
