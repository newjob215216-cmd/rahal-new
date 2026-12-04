/* Test-only producer. Supplies synthetic host callbacks to exercise newly
 * mediated metadata/read callbacks through Node's real public URI opener.
 * No production authority producer, SQL setter or private Node layout.
 * The historical A407 exercise is compiled for helper reuse, NEVER run. */
#define sqlite3_testvfs407_init retained_a407_exercise_not_executed
#include "vfs-engine-a407.c"
#undef sqlite3_testvfs407_init
#include "../../artifacts/rahal/lib/rawEvidence/persistence/catalogLimitsA38.node.h"
static unsigned reads409,shorts409,stats409,access409,controls409,sectors409,targets409;
static int after409(const R405VfsRequest *q,R408OperationTicket ticket,sqlite3_file *p,int rc){
  if(ticket.value<=900)return 0;
  if(q->operation==R409_VFS_READ){
    reads409++;if(rc==SQLITE_IOERR_SHORT_READ){shorts409++;return 1;}
  }
  if(q->operation==R409_VFS_SIZE)stats409++;
  if(q->operation==R409_VFS_ACCESS)access409++;
  if(q->operation==R409_VFS_CONTROL){
    controls409++;if(rc==SQLITE_NOTFOUND)return 1;
  }
  if(q->operation==R409_VFS_SECTOR)sectors409++;
  if(q->operation==R405_VFS_HINT&&rc==SQLITE_NOTFOUND)return 1;
  return after407(q,ticket,p,rc);
}
static int target_identity409(sqlite3 *db){
  sqlite3_vfs *vfs=NULL;sqlite3_file *file=NULL;char *name=NULL;
  if(sqlite3_file_control(db,"main",SQLITE_FCNTL_VFS_POINTER,&vfs)!=SQLITE_OK||
    vfs!=&r405_vfs||
    sqlite3_file_control(db,"main",SQLITE_FCNTL_FILE_POINTER,&file)!=SQLITE_OK||
    !file||file->pMethods!=&r405_vfs_methods)return 0;
  R405VfsFile *slot=r405_vfs_file405(file);
  /* Select membership before dereferencing an untrusted pointer. */
  unsigned i;
  for(i=0;i<R405_VFS_FILES;i++)if(slot==&r405_vfs_files[i])break;
  if(i==R405_VFS_FILES||!r405_vfs_slot_used[i]||!slot->objectLive||
    slot->failed||slot->category||!slot->connection||slot->generation!=11)return 0;
  int rc=sqlite3_file_control(db,"main",SQLITE_FCNTL_VFSNAME,&name);
  int correct=rc==SQLITE_OK&&name&&!strcmp(name,"rahal-guardian-a405");
  sqlite3_free(name);return correct;
}
static void proof409(sqlite3_context *ctx,int argc,sqlite3_value **argv){
  (void)argc;(void)argv;sqlite3 *db=sqlite3_context_db_handle(ctx);
  if(!target_identity409(db)||!catalog_limits38_check(db,0)){
    sqlite3_result_error(ctx,"A409_ACTUAL_TARGET_NOT_VERIFIED",-1);return;
  }
  sqlite3_result_int(ctx,1);
}
static int capture409(sqlite3 *db,char **error,const sqlite3_api_routines *api){
  (void)error;
  if(api!=sqlite3_api)return SQLITE_MISUSE;
  const char *path=sqlite3_db_filename(db,"main");
  if(r405_vfs_category405(path)!=0)return SQLITE_OK;
  if(!target_identity409(db)||!catalog_limits38_check(db,1))return SQLITE_AUTH;
  targets409++;
  return sqlite3_create_function_v2(db,"a409_test_target",0,SQLITE_UTF8|SQLITE_DIRECTONLY,
    NULL,proof409,NULL,NULL,NULL);
}
static void totals409(sqlite3_context *ctx,int argc,sqlite3_value **argv){
  (void)argc;(void)argv;
  if(targets409!=1||!reads409||!shorts409||!stats409||!access409||!controls409||
    !sectors409||r405_vfs_live||quarantines407||refs407){
    sqlite3_result_error(ctx,"A409_NEW_URI_PATHS_NOT_VERIFIED",-1);return;
  }
  printf("{\"event\":\"a409-public-uri-callbacks\",\"targets\":%u,\"reads\":%u,"
    "\"shortReads\":%u,\"sizeQueries\":%u,\"accessQueries\":%u,\"controls\":%u,"
    "\"sectorQueries\":%u,\"retainedSlots\":%u,\"quarantines\":%u,"
    "\"host\":\"SYNTHETIC_TEST_ONLY\",\"provider\":\"UNKNOWN\","
    "\"productionOwnerWired\":false,\"integratedAcceptance\":false}\n",
    targets409,reads409,shorts409,stats409,access409,controls409,sectors409,
    r405_vfs_live,quarantines407);
  sqlite3_result_int(ctx,1);
}
__attribute__((visibility("default")))
int sqlite3_urivfs409_init(sqlite3 *bootstrap,char **error,const sqlite3_api_routines *api){
  (void)error;int rc=r407_sqlite_bind_engine(api);if(rc!=SQLITE_OK)return rc;
  R405VfsHost host={.before=before407,.after=after409,.object_settle=object407,
    .ticket_settle=ticket407,.shm_settle=shm407,.acquire=acquire407,.epoch=17,.namespaceId=19};
  const char *root=RAHAL_A407_TEST_ROOT;
  if(strlen(root)>=sizeof(host.root))return SQLITE_CANTOPEN;
  memcpy(host.root,root,strlen(root)+1);
  rc=sqlite3_create_function_v2(bootstrap,"a409_test_totals",0,SQLITE_UTF8|SQLITE_DIRECTONLY,
    NULL,totals409,NULL,NULL,NULL);
  if(rc!=SQLITE_OK)return rc;
  rc=sqlite3_auto_extension((void (*)(void))capture409);if(rc!=SQLITE_OK)return rc;
  rc=r405_vfs_register405(&host);
  if(rc!=SQLITE_OK){
    sqlite3_cancel_auto_extension((void (*)(void))capture409);return rc;
  }
  return SQLITE_OK_LOAD_PERMANENTLY;
}
