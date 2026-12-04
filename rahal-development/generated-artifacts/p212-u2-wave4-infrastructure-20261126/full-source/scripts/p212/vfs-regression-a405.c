/* Component tests of the real wrapper using an explicitly synthetic parent
 * and local quota callbacks. No provider receipt, real disk qualification,
 * SQLite connection or acceptance claim. Real-engine loading is separate. */
#include <sqlite3ext.h>
SQLITE_EXTENSION_INIT1
#include "../../artifacts/rahal/lib/rawEvidence/persistence/guardianVfsA405.node.h"
#include <assert.h>
#include <stdio.h>
static int effects405,allowed405,after405,quarantined405;
static int before405(const R405VfsRequest *q,uint64_t *ticket){
  if(!allowed405||q->length>8192)return 0;
  *ticket=123;return 1;
}
static int after_local405(const R405VfsRequest *q,uint64_t ticket,sqlite3_file *f,int rc){
  (void)q;(void)f;assert(ticket==123);after405++;return rc==SQLITE_OK;
}
static void quarantine405(uint64_t ticket){(void)ticket;quarantined405++;}
static int write405(sqlite3_file *p,const void *b,int n,sqlite3_int64 at){
  (void)p;(void)b;(void)n;(void)at;effects405++;return SQLITE_OK;
}
static int truncate405(sqlite3_file *p,sqlite3_int64 size){
  (void)p;(void)size;effects405++;return SQLITE_OK;
}
static int shm405(sqlite3_file *p,int i,int bytes,int extend,void volatile **out){
  (void)p;(void)i;(void)bytes;(void)extend;effects405++;*out=(void *)4096;return SQLITE_OK;
}
static int lock405(sqlite3_file *p,int mode){(void)p;(void)mode;effects405++;return SQLITE_OK;}
static int close405(sqlite3_file *p){(void)p;effects405++;return SQLITE_OK;}
static const sqlite3_io_methods methods405={.iVersion=3,.xWrite=write405,
  .xTruncate=truncate405,.xShmMap=shm405,.xLock=lock405,.xUnlock=lock405,.xClose=close405};
static int open405(sqlite3_vfs *v,const char *path,sqlite3_file *p,int flags,int *out){
  (void)v;(void)path;effects405++;p->pMethods=&methods405;if(out)*out=flags;return SQLITE_OK;
}
int main(void){
  /* Reference registration here so strict compilation checks the whole VFS.
   * Deliberately do not install a fake sqlite3_api_routines table. */
  (void)r405_vfs_register405;
  sqlite3_file parent={.pMethods=&methods405};
  R405VfsFile file={.real=&parent,.category=0};strcpy(file.path,"/fixture/catalog.sqlite");
  R405VfsHandle wrapper={.base={.pMethods=&r405_vfs_methods},.slot=&file};
  assert(r405_vfs_write405(&wrapper.base,"x",1,0)==SQLITE_FULL&&effects405==0);
  r405_vfs_host=(R405VfsHost){.before=before405,.after=after_local405,.quarantine=quarantine405,
    .epoch=17,.namespaceId=19};strcpy(r405_vfs_host.root,"/fixture");
  assert(r405_vfs_category405("/fixture/../catalog.sqlite")==-1);
  assert(r405_vfs_category405("/fixture/catalog.sqlite-journal")==3);
  allowed405=1;
  assert(r405_vfs_write405(&wrapper.base,"x",1,INT64_MAX)==SQLITE_FULL&&effects405==0);
  assert(r405_vfs_write405(&wrapper.base,"x",1,0)==SQLITE_OK&&effects405==1&&after405==1);
  assert(r405_vfs_truncate405(&wrapper.base,8193)==SQLITE_FULL&&effects405==1);
  assert(r405_vfs_truncate405(&wrapper.base,4096)==SQLITE_OK&&effects405==2);
  void volatile *mapping=NULL;
  assert(r405_vfs_shm_map405(&wrapper.base,0,4096,1,&mapping)==SQLITE_OK&&mapping&&effects405==3);
  assert(r405_vfs_shm_map405(&wrapper.base,2,4096,1,&mapping)==SQLITE_FULL&&effects405==3&&!mapping);
  sqlite3_int64 cap=65536;
  assert(r405_vfs_control405(&wrapper.base,SQLITE_FCNTL_MMAP_SIZE,&cap)==SQLITE_OK&&cap==0);
  assert(r405_vfs_control405(&wrapper.base,SQLITE_FCNTL_FILE_POINTER,NULL)==SQLITE_NOTFOUND);
  assert(r405_vfs_control405(&wrapper.base,SQLITE_FCNTL_VFS_POINTER,NULL)==SQLITE_NOTFOUND);
  void *fetch=(void *)1;assert(r405_vfs_fetch405(&wrapper.base,0,4096,&fetch)==SQLITE_OK&&!fetch);
  assert(!quarantined405);
  allowed405=0;
  int before=effects405;
  assert(r405_vfs_lock_file405(&wrapper.base,SQLITE_LOCK_SHARED)==SQLITE_IOERR_LOCK);
  assert(r405_vfs_unlock_file405(&wrapper.base,SQLITE_LOCK_NONE)==SQLITE_IOERR_UNLOCK);
  assert(effects405==before);
  allowed405=1;
  assert(r405_vfs_lock_file405(&wrapper.base,SQLITE_LOCK_SHARED)==SQLITE_OK);
  assert(r405_vfs_unlock_file405(&wrapper.base,SQLITE_LOCK_NONE)==SQLITE_OK);
  sqlite3_vfs parent_vfs={.xOpen=open405};
  sqlite3_vfs wrapped_vfs={.pAppData=&parent_vfs};
  R405VfsHandle files[R405_VFS_FILES+1]={0};
  int flags=SQLITE_OPEN_READWRITE|SQLITE_OPEN_MAIN_DB;
  for(unsigned i=0;i<R405_VFS_FILES;i++)
    assert(r405_vfs_open405(&wrapped_vfs,file.path,&files[i].base,flags,NULL)==SQLITE_OK);
  before=effects405;
  assert(r405_vfs_open405(&wrapped_vfs,file.path,&files[R405_VFS_FILES].base,flags,NULL)==SQLITE_FULL);
  assert(effects405==before&&r405_vfs_live==R405_VFS_FILES);
  for(unsigned i=0;i<R405_VFS_FILES;i++)assert(r405_vfs_close405(&files[i].base)==SQLITE_OK);
  assert(!r405_vfs_live);
  puts("{\"event\":\"a405-vfs-component\",\"result\":\"TARGETED CHECKED\","
    "\"provider\":\"UNKNOWN\",\"productionTransport\":\"OPEN\"}");return 0;
}
