/* Explicit owned DEVELOPMENT databases only. Reuses actual production
 * statement/Backup helpers, NEVER their native authorization/Store entry.
 * No fake supplier, R39 grant, provider receipt or admission is installed. */
#include "../../artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c"
#include <sys/stat.h>
static R426Backup *active_lifecycle;
static char last_lifecycle[1536];
static unsigned close_calls;
static const sqlite3_api_routines *actual_api;
static unsigned terminal_calls;
static int recursive_terminal(uint64_t epoch,uint64_t ns,uint64_t gen){
 (void)epoch;(void)ns;(void)gen;terminal_calls++;
 if(terminal_calls==1)(void)r426_terminal426(active_lifecycle);
 return 1; /* untrusted control swallows nested rejection; OUTER must refuse */
}
static int counted_close(sqlite3 *db){close_calls++;return actual_api->close(db);}
static void fail_lifecycle(sqlite3_context *c,int n,sqlite3_value **v){
 (void)n;(void)v;sqlite3_result_error_code(c,SQLITE_CONSTRAINT);
}
static void reenter_lifecycle(sqlite3_context *c,int n,sqlite3_value **v){
 (void)n;(void)v;
 if(!active_lifecycle){sqlite3_result_error(c,"fixture not active",-1);return;}
 int rc=r426_scalar426(active_lifecycle,sqlite3_context_db_handle(c),"SELECT 1",1);
 if(rc!=SQLITE_MISUSE){sqlite3_result_error(c,"nested scalar not refused",-1);return;}
 sqlite3_result_int(c,1); /* Swallow nested rejection; OUTER must still fail. */
}
static void result_lifecycle(sqlite3_context *c,int n,sqlite3_value **v){
 (void)n;(void)v;sqlite3_result_text(c,last_lifecycle,-1,SQLITE_TRANSIENT);
}
static void run_lifecycle(sqlite3_context *c,int n,sqlite3_value **v){
 if(n!=2){sqlite3_result_error(c,"fixture mode/path required",-1);return;}
 sqlite3 *db=sqlite3_context_db_handle(c);int mode=sqlite3_value_int(v[0]);
 R426Backup s={0};int rc=SQLITE_MISUSE,finished=SQLITE_OK,retired=SQLITE_OK;
 unsigned readerPrepared=0,readerFinalized=0,readerRows=0;
 close_calls=0;
 if(mode==8){
  R436Bridge control={.abi=436,.bytes=sizeof(R436Bridge),.terminal=recursive_terminal};
  const R436Bridge *original=r436_bridge;
  s.scratch.epoch=1;s.scratch.namespaceId=2;s.scratch.namespaceGeneration=3;
  terminal_calls=0;active_lifecycle=&s;r436_bridge=&control;
  rc=r426_terminal426(&s);r436_bridge=original;active_lifecycle=NULL;
  if(terminal_calls!=1){sqlite3_result_error(c,"recursive terminal invoked twice",-1);return;}
 }else if(mode==7){
  Reader r={.db=db,.refs=1};sqlite3_stmt *statement=NULL;
  char sql[512];unsigned width,expected;
  if(!query(1,sql,&width,&expected,1)){
   sqlite3_result_error(c,"actual catalog query unavailable",-1);return;
  }
  rc=prepare_statement438(&r,sql,&statement,NULL);
  if(rc==SQLITE_OK)for(unsigned i=0;i<3;i++){
   rc=step_statement438(&r,statement);if(rc!=SQLITE_ROW)break;readerRows++;
  }
  finished=finalize_statement28(&r);
  readerPrepared=(unsigned)r.preparedStatements;readerFinalized=(unsigned)r.finalizedStatements;
 }else if(mode<=2){
  active_lifecycle=&s;
  rc=r426_scalar426(&s,db,mode==0?"SELECT lifecycle_fail()":
    mode==1?"SELECT lifecycle_reenter()":"SELECT no_such_column FROM main.rides",1);
  active_lifecycle=NULL;
 }else{
  const char *path=(const char *)sqlite3_value_text(v[1]);
  if(!path||!path[0]){sqlite3_result_error(c,"owned destination required",-1);return;}
  s.source=db;s.sourceBorrowed=1;
  rc=sqlite3_open_v2(path,&s.destination,SQLITE_OPEN_READWRITE|SQLITE_OPEN_CREATE,NULL);
  if(rc!=SQLITE_OK){sqlite3_result_error(c,"owned destination open failed",-1);return;}
  const char *sourcePath=sqlite3_db_filename(db,"main");struct stat st;char wal[4096];
  if(!sourcePath||stat(sourcePath,&st)){
   sqlite3_close(s.destination);sqlite3_result_error(c,"owned source stat failed",-1);return;
  }
  s.original.topology[0].bytes=(uint64_t)st.st_size;
  int written=snprintf(wal,sizeof(wal),"%s-wal",sourcePath);
  if(written>0&&written<(int)sizeof(wal)&&!stat(wal,&st)){
   s.original.topology[1].present=1;s.original.topology[1].bytes=(uint64_t)st.st_size;
  }
  s.backup=sqlite3_backup_init(s.destination,"main",db,"main");s.phase=R426_COPYING;
  if(!s.backup){
   sqlite3_close(s.destination);sqlite3_result_error(c,"owned backup init failed",-1);return;
  }
  if(mode==3)sqlite3_interrupt(db); /* actual active outer VDBE, not a fake flag */
  rc=r426_copy_steps426(&s);finished=r426_finish426(&s);
  sqlite3_stmt *alias=NULL;sqlite3 *destination=s.destination;
  if(mode==6){
   if(sqlite3_prepare_v3(destination,"SELECT 1",-1,0,&alias,NULL)!=SQLITE_OK){
    sqlite3_close(destination);sqlite3_result_error(c,"owned alias prepare failed",-1);return;
   }
  }
  actual_api=sqlite3_api;sqlite3_api_routines counted=*sqlite3_api;counted.close=counted_close;
  sqlite3_api=&counted;retired=r426_retire426(&s);
  if(mode==6)(void)r426_retire426(&s); /* MUST NOT retry ambiguous close */
  sqlite3_api=actual_api;
  if(alias){
   sqlite3_finalize(alias);
   /* Fixture owner teardown, NOT a production retry/ack or R39 refund. The
    * actual helper's UNKNOWN state and original address remain retained. */
   actual_api->close(destination);
  }
 }
 snprintf(last_lifecycle,sizeof(last_lifecycle),
  "{\"mode\":%d,\"rc\":%d,\"finalizeRaw\":%d,\"finalizeError\":%d,"
  "\"statementOwned\":%d,\"statementUncertain\":%u,\"primary\":%d,"
  "\"prepareBusy\":%u,\"stepBusy\":%u,\"finalizeBusy\":%u,"
  "\"backupFinished\":%u,\"backupOwned\":%d,\"finish\":%d,"
  "\"steps\":%llu,\"retire\":%d,\"closeCalls\":%u,"
  "\"destinationUnknown\":%u,\"destinationRetained\":%d,"
  "\"sourceBorrowed\":%u,\"readerPrepared\":%u,\"readerFinalized\":%u,\"readerRows\":%u,"
  "\"productionAuthority\":false,\"physicalRelease\":false}",
  mode,rc,s.statementResult,s.statementFinalizeError,s.statement!=NULL,s.statementUncertain,s.primary,
  s.preparing,s.stepping,s.finalizing,s.backupFinished,s.backup!=NULL,finished,
  (unsigned long long)s.steps,retired,close_calls,s.destinationCloseUnknown,
  s.destination!=NULL,s.sourceBorrowed,readerPrepared,readerFinalized,readerRows);
 sqlite3_result_text(c,last_lifecycle,-1,SQLITE_TRANSIENT);
}
__attribute__((visibility("default")))
int sqlite3_supportedlifecycle_init(sqlite3 *db,char **error,const sqlite3_api_routines *api){
 (void)error;SQLITE_EXTENSION_INIT2(api);
 int rc=sqlite3_create_function_v2(db,"lifecycle_fail",0,SQLITE_UTF8,NULL,fail_lifecycle,NULL,NULL,NULL);
 if(rc==SQLITE_OK)rc=sqlite3_create_function_v2(db,"lifecycle_reenter",0,SQLITE_UTF8,NULL,reenter_lifecycle,NULL,NULL,NULL);
 if(rc==SQLITE_OK)rc=sqlite3_create_function_v2(db,"lifecycle_result",0,SQLITE_UTF8,NULL,result_lifecycle,NULL,NULL,NULL);
 if(rc==SQLITE_OK)rc=sqlite3_create_function_v2(db,"lifecycle_run",2,SQLITE_UTF8,NULL,run_lifecycle,NULL,NULL,NULL);
 return rc;
}
