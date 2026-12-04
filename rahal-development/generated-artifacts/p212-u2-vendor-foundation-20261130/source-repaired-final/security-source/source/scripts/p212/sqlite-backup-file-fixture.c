/* Development-only entry. Exercises the ACTUAL production copy/finish code on
 * real file databases through the host's ONE SQLite API. It does not initialize
 * the production Reader, install a Guardian, issue authority, bypass its gates,
 * or qualify a different host as the frozen runtime. Never linked into app. */
#define _GNU_SOURCE
#include "../../artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c"
static const sqlite3_api_routines *fixture_api435;
static sqlite3_api_routines fixture_step_api435;
static sqlite3 *fixture_source435;
static unsigned fixture_steps435,fixture_cancel435;
static int fixture_rc435,fixture_finish435,fixture_close435;
static atomic_flag fixture_busy435=ATOMIC_FLAG_INIT;
static int fixture_real_step435(sqlite3_backup *b,int pages){
 int rc=fixture_api435->backup_step(b,pages);fixture_steps435++;
 /* Deterministic interruption at a real API boundary, AFTER real file-backed
  * progress. Every page is copied by the actual same SQLite engine. */
 if(fixture_cancel435&&fixture_steps435==1&&rc==SQLITE_OK)
  fixture_api435->interruptx(fixture_source435);
 return rc;
}
static void fixture_report435(sqlite3_context *c,int n,sqlite3_value **v){
 (void)n;(void)v;char json[240];
 snprintf(json,sizeof(json),"{\"result\":%d,\"finish\":%d,\"close\":%d,\"steps\":%u,\"engine\":%d}",
  fixture_rc435,fixture_finish435,fixture_close435,fixture_steps435,
  sqlite3_libversion_number());
 sqlite3_result_text(c,json,-1,SQLITE_TRANSIENT);
}
static void fixture_copy435(sqlite3_context *c,int argc,sqlite3_value **argv){
 if(argc!=2||atomic_flag_test_and_set(&fixture_busy435)){
  sqlite3_result_error(c,"FIXTURE_BUSY",-1);return;
 }
 sqlite3 *sourceDb=sqlite3_context_db_handle(c);
 const char *sourceName=sqlite3_db_filename(sourceDb,"main");
 const char *leaf=(const char *)sqlite3_value_text(argv[0]);
 char cwd[4096],prefix[4096],parent[4096],target[4096],wal[4096];
 sqlite3 *destinationDb=NULL;R426Backup copy={0};struct stat st,dir;
 fixture_rc435=SQLITE_AUTH;fixture_finish435=fixture_close435=SQLITE_OK;
 fixture_steps435=0;fixture_cancel435=sqlite3_value_int(argv[1])!=0;
 if(!sourceName||!leaf||!getcwd(cwd,sizeof(cwd))||
   strlen(sourceName)>=sizeof(parent)||!leaf[0]||strlen(leaf)>60||
   strspn(leaf,"abcdefghijklmnopqrstuvwxyz0123456789-._")!=strlen(leaf)||
   strstr(leaf,"..")||leaf[0]=='.'||sqlite3_db_readonly(sourceDb,"main")!=1||
   sqlite3_get_autocommit(sourceDb))goto done;
 int n=snprintf(prefix,sizeof(prefix),"%s/generated-artifacts/p212-u2-continuous-20261129/sqlite-fixture.",cwd);
 if(n<=0||n>=(int)sizeof(prefix)||strncmp(sourceName,prefix,(size_t)n))goto done;
 strcpy(parent,sourceName);char *end=strrchr(parent,'/');if(!end)goto done;*end=0;
 if(lstat(parent,&dir)||!S_ISDIR(dir.st_mode)||dir.st_uid!=geteuid()||
  (dir.st_mode&0777)!=0700||lstat(sourceName,&st)||!S_ISREG(st.st_mode)||
  st.st_uid!=geteuid()||st.st_nlink!=1)goto done;
 copy.original.topology[0].bytes=(uint64_t)st.st_size;
 n=snprintf(wal,sizeof(wal),"%s-wal",sourceName);
 if(n<=0||n>=(int)sizeof(wal))goto done;
 if(!lstat(wal,&st)){
  if(!S_ISREG(st.st_mode)||st.st_uid!=geteuid()||st.st_nlink!=1)goto done;
  copy.original.topology[1].present=1;
  copy.original.topology[1].bytes=(uint64_t)st.st_size;
 }else if(errno!=ENOENT)goto done;
 n=snprintf(target,sizeof(target),"%s/%s",parent,leaf);
 if(n<=0||n>=(int)sizeof(target))goto done;
 int fd=open(target,O_CREAT|O_EXCL|O_WRONLY|O_NOFOLLOW|O_CLOEXEC,0600);
 if(fd<0)goto done;
 if(close(fd)){fixture_rc435=SQLITE_IOERR_CLOSE;goto done;}
 fixture_rc435=sqlite3_open_v2(target,&destinationDb,
  SQLITE_OPEN_READWRITE|SQLITE_OPEN_NOMUTEX,NULL);
 if(fixture_rc435!=SQLITE_OK)goto done;
 copy.source=sourceDb;copy.destination=destinationDb;copy.phase=R426_COPYING;
 copy.backup=sqlite3_backup_init(destinationDb,"main",sourceDb,"main");
 if(!copy.backup){fixture_rc435=sqlite3_errcode(destinationDb);goto done;}
 /* Only these four public API fields are used by copy_steps. Never copy a
  * newer SDK's complete API table from an older development host. */
 fixture_source435=sourceDb;
 fixture_step_api435.backup_step=fixture_real_step435;
 fixture_step_api435.backup_pagecount=fixture_api435->backup_pagecount;
 fixture_step_api435.backup_remaining=fixture_api435->backup_remaining;
 fixture_step_api435.is_interrupted=fixture_api435->is_interrupted;
 sqlite3_api=&fixture_step_api435;
 fixture_rc435=r426_copy_steps426(&copy);
 sqlite3_api=fixture_api435;
 fixture_finish435=r426_finish426(&copy);
done:
 sqlite3_api=fixture_api435;
 if(destinationDb)fixture_close435=sqlite3_close(destinationDb);
 fixture_source435=NULL;
 atomic_flag_clear(&fixture_busy435);
 fixture_report435(c,0,NULL);
}
__attribute__((visibility("default")))
int sqlite3_fixture435_init(sqlite3 *db,char **error,const sqlite3_api_routines *api){
 (void)error;SQLITE_EXTENSION_INIT2(api);
 if(sqlite3_libversion_number()<3041000)return SQLITE_MISMATCH;
 fixture_api435=api;
 int rc=sqlite3_create_function(db,"fixture_copy435",2,SQLITE_UTF8|SQLITE_DIRECTONLY,
  NULL,fixture_copy435,NULL,NULL);
 if(rc==SQLITE_OK)rc=sqlite3_create_function(db,"fixture_report435",0,
  SQLITE_UTF8|SQLITE_DIRECTONLY,NULL,fixture_report435,NULL,NULL);
 return rc;
}
