/* Development ONLY. Public unix-VFS system-call instrumentation observes the
 * actual xOpen fd. This does NOT install an authenticated A413 host, provider,
 * production lease or runtime. Production Backup binding MUST still refuse. */
#define _GNU_SOURCE
#include "../../artifacts/rahal/lib/rawEvidence/persistence/catalogCombinedA28.node.c"
static char fixture_path436[R405_VFS_PATH];
static R436Grant fixture_grant436;
static int fixture_fd436=-1,fixture_scope436,fixture_retire_fail436;
static int fixture_retire_seen436;
static int fixture_close_seen436,fixture_close_known436;
static void fixture_closed436(void *context,int known){
 if(context==&fixture_close_seen436){fixture_close_seen436++;fixture_close_known436=known;}
}
static void *fixture_wrapper436;
static int (*fixture_os_open436)(const char *,int,int);
static int fixture_open436(const char *name,int flags,int mode){
 int fd=fixture_os_open436(name,flags,mode);
 if(fixture_scope436&&!strcmp(name,fixture_path436))fixture_fd436=fd;
 return fd;
}
static int fixture_info436(char *path,unsigned size,R436Grant *out){
 if(size<=strlen(r436_root))return 0;
 strcpy(path,r436_root);*out=fixture_grant436;return 1;
}
static int fixture_begin436(void *wrapper,unsigned index){
 if(index||fixture_scope436||fixture_wrapper436)return 0;
 fixture_scope436=1;fixture_fd436=-1;fixture_wrapper436=wrapper;return 1;
}
static int fixture_finish436(void *wrapper,unsigned index,int success,int *fd){
 struct stat s;fixture_scope436=0;
 if(index||wrapper!=fixture_wrapper436||!success||fixture_fd436<0||
  fstat(fixture_fd436,&s)||(uint64_t)s.st_ino!=fixture_grant436.object)return 0;
 *fd=fixture_fd436;return 1;
}
static int fixture_validate436(void *wrapper,unsigned index,int fd){
 return !index&&wrapper==fixture_wrapper436&&fd==fixture_fd436&&fd>=0&&fcntl(fd,F_GETFD)>=0;
}
static int fixture_retire436(void *wrapper,unsigned index,int rc){
 int valid=!index&&wrapper==fixture_wrapper436&&rc==SQLITE_OK&&
  fcntl(fixture_fd436,F_GETFD)<0&&errno==EBADF;
 fixture_wrapper436=NULL;fixture_fd436=-1;
 fixture_retire_seen436=1;
 return valid&&!fixture_retire_fail436;
}
static const R436Bridge fixture_bridge436={436,sizeof(R436Bridge),
 fixture_info436,fixture_begin436,fixture_finish436,fixture_validate436,fixture_retire436,NULL,NULL};
static void fixture_run436(sqlite3_context *context,int argc,sqlite3_value **argv){
 if(argc!=2||r413_registered){sqlite3_result_error(context,"DEVELOPMENT_ONLY",-1);return;}
 const char *action=(const char *)sqlite3_value_text(argv[0]);
 const char *path=(const char *)sqlite3_value_text(argv[1]);
 if(!action||!path||!strstr(path,"/rahal436-fixture-")||strlen(path)>=sizeof(fixture_path436)){
  sqlite3_result_error(context,"FRESH_FIXTURE_REQUIRED",-1);return;
 }
 strcpy(fixture_path436,path);strcpy(r436_root,path);
 char *leaf=strrchr(r436_root,'/');
 if(!leaf||strcmp(leaf+1,"catalog.sqlite")){sqlite3_result_error(context,"FIXTURE_LEAF",-1);return;}
 *leaf=0;
 struct stat stat;
 if(lstat(path,&stat)||!S_ISREG(stat.st_mode)){sqlite3_result_error(context,"FIXTURE_STAT",-1);return;}
 fixture_grant436=(R436Grant){.abi=436,.bytes=sizeof(R436Grant),.epoch=1,
  .namespaceId=2,.namespaceGeneration=1,.reservation=3,.object=(uint64_t)stat.st_ino,
  .sourceToken=4,.journalAbsent=1};
 fixture_grant436.source[0]=(R436Identity){.dev=stat.st_dev,.ino=stat.st_ino,
  .size=stat.st_size,.mode=stat.st_mode,.nlink=stat.st_nlink,.uid=stat.st_uid};
 fixture_grant436.checkpoint[0]=1;r436_grant=fixture_grant436;
 r436_bridge=&fixture_bridge436;r436_unix=sqlite3_vfs_find("unix");
 if(!r436_unix||r436_unix->iVersion<3||!r436_unix->xGetSystemCall||
  !r436_unix->xSetSystemCall){sqlite3_result_error(context,"UNIX_SYSCALL_INTERFACE",-1);return;}
 sqlite3_syscall_ptr open=r436_unix->xGetSystemCall(r436_unix,"open");
 memcpy(&fixture_os_open436,&open,sizeof(open));
 r405_vfs=*r436_unix;r405_vfs.pNext=NULL;r405_vfs.zName="rahal436-development-only";
 r405_vfs.szOsFile=sizeof(R436File);r405_vfs.xOpen=r405_vfs_open405;
 r405_vfs.xAccess=r405_vfs_access405;r405_vfs.xFullPathname=r405_vfs_fullpath405;
 r405_vfs.xDelete=r405_vfs_delete405;
 sqlite3 *db=NULL;int result=-1,rc=SQLITE_ERROR;
 fixture_retire_fail436=!strcmp(action,"retire-uncertain")||!strcmp(action,"observe-uncertain");
 fixture_retire_seen436=0;
 fixture_close_seen436=0;fixture_close_known436=0;
 if(!fixture_os_open436||sqlite3_vfs_register(&r405_vfs,0)!=SQLITE_OK||
  r436_unix->xSetSystemCall(r436_unix,"open",(sqlite3_syscall_ptr)fixture_open436)!=SQLITE_OK)
  goto done;
 rc=sqlite3_open_v2(path,&db,SQLITE_OPEN_READONLY,r405_vfs.zName);
 if(rc!=SQLITE_OK)goto done;
 if(!strcmp(action,"read")){
  sqlite3_stmt *s=NULL;
  rc=sqlite3_prepare_v2(db,"SELECT count(*) FROM sqlite_schema WHERE type='table'",-1,&s,NULL);
  if(rc==SQLITE_OK&&sqlite3_step(s)==SQLITE_ROW)result=sqlite3_column_int(s,0);
  if(s)sqlite3_finalize(s);
 }else if(!strcmp(action,"readonly"))
  result=sqlite3_exec(db,"CREATE TABLE forbidden_fixture_write(x)",NULL,NULL,NULL)==SQLITE_READONLY;
 else if(!strcmp(action,"association")){
  R436Grant actual={0};result=r436_association(db,&actual)&&actual.object==(uint64_t)stat.st_ino;
 }else if(!strcmp(action,"changed-grant")){
  R436Grant actual={0};fixture_grant436.namespaceGeneration++;
  result=!r436_association(db,&actual);fixture_grant436.namespaceGeneration--;
 }else if(!strcmp(action,"production-refused")){
  R426Authority a={0},b={0};
  result=r426_native_binding426(db,&a,&b)==SQLITE_AUTH&&backup426.destination==NULL;
 }else if(!strcmp(action,"deferred-begin")||!strcmp(action,"pin-snapshot")){
  if(sqlite3_exec(db,"BEGIN",NULL,NULL,NULL)!=SQLITE_OK)goto done;
  result=sqlite3_txn_state(db,"main")==SQLITE_TXN_NONE;
  if(!strcmp(action,"pin-snapshot")){
   R426Backup local={0};
   result=result&&r426_scalar426(&local,db,
    "SELECT EXISTS(SELECT rootpage FROM main.sqlite_schema LIMIT 1)",1)==SQLITE_OK&&
    sqlite3_txn_state(db,"main")==SQLITE_TXN_READ&&!local.statement;
  }
  if(sqlite3_exec(db,"ROLLBACK",NULL,NULL,NULL)!=SQLITE_OK)result=0;
 }else if(!strcmp(action,"journal")){
  int exists=99;
  char journal[R405_VFS_PATH];int n=snprintf(journal,sizeof(journal),"%s-journal",path);
  if(n<0||n>=(int)sizeof(journal))goto done;
  result=r405_vfs.xAccess(&r405_vfs,journal,
   SQLITE_ACCESS_EXISTS,&exists)==SQLITE_OK&&!exists;
 }else if(!strcmp(action,"delete-refused"))
  result=r405_vfs.xDelete(&r405_vfs,path,0)==SQLITE_READONLY;
 else if(!strcmp(action,"retire-uncertain"))result=1;
 else if(!strcmp(action,"observe-close")||!strcmp(action,"observe-uncertain"))
  result=r436_track_close(db,fixture_closed436,&fixture_close_seen436);
done:
 if(db){int closed=sqlite3_close(db);db=NULL;
  if(fixture_retire_fail436)result=fixture_retire_seen436; /* not a claim that sqlite3_close propagates IOERR */
  else if(closed!=SQLITE_OK)result=-closed;
  if(!strcmp(action,"observe-close")||!strcmp(action,"observe-uncertain")){
   result=result==1&&fixture_close_seen436==1&&
    fixture_close_known436==(!strcmp(action,"observe-close"));
   fprintf(stderr,"NEW_CLOSE_OBSERVATION sqlite_close_rc=%d native_known=%d callback_count=%d\n",
    closed,fixture_close_known436,fixture_close_seen436);
  }
 }
 if(open)r436_unix->xSetSystemCall(r436_unix,"open",open);
 sqlite3_vfs_unregister(&r405_vfs);
 r436_bridge=NULL;fixture_wrapper436=NULL;fixture_scope436=0;
 if(result<0){sqlite3_result_error(context,"FILE_VFS_FIXTURE_FAILED",-1);return;}
 sqlite3_result_int(context,result);
}
__attribute__((visibility("default")))
int sqlite3_fixture436_init(sqlite3 *db,char **error,const sqlite3_api_routines *api){
 (void)error;SQLITE_EXTENSION_INIT2(api);
 int rc=sqlite3_create_function_v2(db,"a436_development",2,SQLITE_UTF8|SQLITE_DIRECTONLY,
  NULL,fixture_run436,NULL,NULL,NULL);
 return rc==SQLITE_OK?SQLITE_OK_LOAD_PERMANENTLY:rc;
}
