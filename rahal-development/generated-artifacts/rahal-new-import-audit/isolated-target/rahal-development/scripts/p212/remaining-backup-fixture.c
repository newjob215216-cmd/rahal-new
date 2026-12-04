/* Test-only public same-engine entry to ACTUAL production copy/retire helpers.
 * No production opener, source-role/Guardian binding or admission is issued. */
#define _GNU_SOURCE
#include "../../artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c"
static void fixture_copy441(sqlite3_context *c,int argc,sqlite3_value **argv){
 if(argc!=3){sqlite3_result_error(c,"arguments",-1);return;}
 const char *source=(const char *)sqlite3_value_text(argv[0]);
 const char *target=(const char *)sqlite3_value_text(argv[1]);
 int busy=sqlite3_value_int(argv[2]),rc=SQLITE_ERROR;sqlite3_stmt *blocker=NULL;
 R426Backup s={0};struct stat st;
 if(!source||!target||stat(source,&st)||st.st_size<0)goto failed;
 rc=sqlite3_open_v2(source,&s.source,SQLITE_OPEN_READONLY|SQLITE_OPEN_NOMUTEX,NULL);
 if(rc!=SQLITE_OK)goto failed;
 s.sourceBorrowed=1;
 rc=sqlite3_exec(s.source,"BEGIN",NULL,NULL,NULL);if(rc!=SQLITE_OK)goto failed;
 rc=sqlite3_open_v2(target,&s.destination,SQLITE_OPEN_READWRITE|SQLITE_OPEN_CREATE|SQLITE_OPEN_NOMUTEX,NULL);
 if(rc!=SQLITE_OK)goto failed;
 s.original.topology[0].bytes=(uint64_t)st.st_size;
 s.backup=sqlite3_backup_init(s.destination,"main",s.source,"main");
 if(!s.backup){rc=sqlite3_errcode(s.destination);goto failed;}
 s.phase=R426_COPYING;
 rc=r426_copy_steps426(&s);
 if(r426_finish426(&s)!=SQLITE_OK||rc!=SQLITE_DONE)goto failed;
 if(busy){
  rc=sqlite3_prepare_v2(s.destination,"SELECT * FROM sqlite_schema",-1,&blocker,NULL);
  if(rc!=SQLITE_OK)goto failed;
 }
 (void)r426_retire426(&s);
 char report[256];
 snprintf(report,sizeof(report),"{\"copy\":101,\"close\":%d,\"sourceRetained\":%s,"
  "\"destinationRetained\":%s,\"phase\":\"%s\"}",s.closeResult,
  s.sourceBorrowed&&s.source?"true":"false",s.destination?"true":"false",
  s.phase==R426_RETAINED?"RETAINED":"OTHER");
 /* Fixture alone owns and cleans its explicit failure-control blocker.
  * Production never retries an uncertain integer/address or gains authority. */
 if(blocker){sqlite3_finalize(blocker);blocker=NULL;}
 if(s.destination)sqlite3_close(s.destination);
 if(s.source)sqlite3_close(s.source);
 sqlite3_result_text(c,report,-1,SQLITE_TRANSIENT);return;
failed:
 if(blocker)sqlite3_finalize(blocker);
 (void)r426_retire426(&s);
 if(s.destination)sqlite3_close(s.destination);
 if(s.source)sqlite3_close(s.source);
 sqlite3_result_error_code(c,rc);
}
int sqlite3_extension_init(sqlite3 *db,char **error,const sqlite3_api_routines *api){
 (void)error;SQLITE_EXTENSION_INIT2(api);
 return sqlite3_create_function_v2(db,"local_retire_copy",3,SQLITE_UTF8,NULL,
  fixture_copy441,NULL,NULL,NULL);
}
