/* Protected sqlite3_file facade: only an opaque reference back to the finite
 * R405 slot, with all identity and tickets there. NOT an OS sqlite3_file.
 * Its method table contains no parent file method. No protected FD is held.
 * The existing before/after/settle state machine surrounds each RPC.
 * Version2 supplies actual Guardian SHM page/lock/map methods below.
 * Source implementation and registration are NOT WAL qualification. */
#ifndef RAHAL_GUARDIAN_IO415
#define RAHAL_GUARDIAN_IO415
static R405VfsFile *r415_proxy_owner(sqlite3_file *p){
 for(unsigned i=0;i<R405_VFS_FILES;i++)
  if(r405_vfs_slot_used[i]&&r405_vfs_files[i].real==p)return &r405_vfs_files[i];
 return NULL;
}
static int r415_proxy_call(sqlite3_file *p,unsigned op,sqlite3_int64 at,
 sqlite3_int64 length,int flags,const void *in,unsigned inBytes,
 void *out,unsigned outBytes,sqlite3_int64 *value){
 R405VfsFile *f=r415_proxy_owner(p);
 if(!f||!f->pendingTicket.value||!r405_vfs_host.io)return SQLITE_IOERR;
 R405VfsRequest q=r405_vfs_request405(f,op,at,length);q.flags=flags;
 sqlite3_int64 observed=0;
 int rc=r405_vfs_host.io(&q,f->pendingTicket,in,inBytes,out,outBytes,&observed);
 if(value)*value=observed;
 return rc;
}
static int r415_proxy_close(sqlite3_file *p){
 int rc=r415_proxy_call(p,R405_VFS_CLOSE,0,0,0,NULL,0,NULL,0,NULL);
 p->pMethods=NULL;return rc;
}
static int r415_proxy_read(sqlite3_file *p,void *b,int n,sqlite3_int64 at){
 if(n<0||!b)return SQLITE_IOERR_READ;
 memset(b,0,(size_t)n);
 return r415_proxy_call(p,R409_VFS_READ,at,n,0,NULL,0,b,(unsigned)n,NULL);
}
static int r415_proxy_write(sqlite3_file *p,const void *b,int n,sqlite3_int64 at){
 if(n<0||(!b&&n))return SQLITE_IOERR_WRITE;
 return r415_proxy_call(p,R405_VFS_WRITE,at,n,0,b,(unsigned)n,NULL,0,NULL);
}
static int r415_proxy_truncate(sqlite3_file *p,sqlite3_int64 n){
 return r415_proxy_call(p,R405_VFS_TRUNCATE,0,n,0,NULL,0,NULL,0,NULL);
}
static int r415_proxy_sync(sqlite3_file *p,int flags){
 return r415_proxy_call(p,R405_VFS_SYNC,0,0,flags,NULL,0,NULL,0,NULL);
}
static int r415_proxy_size(sqlite3_file *p,sqlite3_int64 *out){
 if(!out)return SQLITE_MISUSE;
 *out=0;return r415_proxy_call(p,R409_VFS_SIZE,0,0,0,NULL,0,NULL,0,out);
}
static int r415_proxy_lock(sqlite3_file *p,int lock){
 return r415_proxy_call(p,R405_VFS_LOCK,0,0,lock,NULL,0,NULL,0,NULL);
}
static int r415_proxy_unlock(sqlite3_file *p,int lock){
 return r415_proxy_call(p,R405_VFS_UNLOCK,0,0,lock,NULL,0,NULL,0,NULL);
}
static int r415_proxy_reserved(sqlite3_file *p,int *out){
 if(!out)return SQLITE_MISUSE;
 sqlite3_int64 n=0;*out=0;
 int rc=r415_proxy_call(p,R409_VFS_RESERVED,0,0,0,NULL,0,NULL,0,&n);
 if(rc==SQLITE_OK&&(n<0||n>1))return SQLITE_IOERR_CHECKRESERVEDLOCK;
 if(rc==SQLITE_OK)*out=(int)n;
 return rc;
}
static int r415_proxy_control(sqlite3_file *p,int op,void *arg){
 if(op==SQLITE_FCNTL_SYNC||op==SQLITE_FCNTL_COMMIT_PHASETWO||op==SQLITE_FCNTL_OVERWRITE)
  return r415_proxy_call(p,R409_VFS_CONTROL,0,0,op,NULL,0,NULL,0,NULL);
 if(!arg)return SQLITE_MISUSE;
 sqlite3_int64 out=0;
 if(op==SQLITE_FCNTL_VFSNAME){
  *(char **)arg=NULL;
  char name[64]={0};
  int rc=r415_proxy_call(p,R409_VFS_CONTROL,0,R405_VFS_PATH,op,NULL,0,name,sizeof(name),&out);
  if(rc!=SQLITE_OK)return rc;
  if(out<2||out>(sqlite3_int64)sizeof(name)||name[out-1]||
    strnlen(name,(size_t)out)!=(size_t)out-1||strcmp(name,R405_VFS_NAME))return SQLITE_IOERR;
  *(char **)arg=sqlite3_mprintf("%s",name);
  return *(char **)arg?SQLITE_OK:SQLITE_NOMEM;
 }
 if(op==SQLITE_FCNTL_SIZE_HINT)
  return r415_proxy_call(p,R405_VFS_HINT,0,*(sqlite3_int64 *)arg,0,NULL,0,NULL,0,&out);
 if(op!=SQLITE_FCNTL_LOCKSTATE&&op!=SQLITE_FCNTL_HAS_MOVED&&op!=SQLITE_FCNTL_DATA_VERSION)
  return SQLITE_NOTFOUND;
 int rc=r415_proxy_call(p,R409_VFS_CONTROL,0,0,op,NULL,0,NULL,0,&out);
 if(rc==SQLITE_OK){
  if(op==SQLITE_FCNTL_DATA_VERSION){
   if(out<0||(uint64_t)out>UINT32_MAX)return SQLITE_IOERR;
   *(unsigned *)arg=(unsigned)out;
  }else{
   if(out<0||out>INT32_MAX)return SQLITE_IOERR;
   *(int *)arg=(int)out;
  }
 }
 return rc;
}
static int r415_proxy_sector(sqlite3_file *p){
 sqlite3_int64 value=0;
 return r415_proxy_call(p,R409_VFS_SECTOR,0,0,0,NULL,0,NULL,0,&value)==SQLITE_OK?
  (int)value:0;
}
static int r415_proxy_characteristics(sqlite3_file *p){
 sqlite3_int64 value=0;
 return r415_proxy_call(p,R411_VFS_CHARACTERISTICS,0,0,0,NULL,0,NULL,0,&value)==SQLITE_OK?
  (int)value:0;
}
#include "proxySharedA420.node.h"
static const sqlite3_io_methods r415_proxy_methods={
 .iVersion=2,.xClose=r415_proxy_close,.xRead=r415_proxy_read,.xWrite=r415_proxy_write,
 .xTruncate=r415_proxy_truncate,.xSync=r415_proxy_sync,.xFileSize=r415_proxy_size,
 .xLock=r415_proxy_lock,.xUnlock=r415_proxy_unlock,.xCheckReservedLock=r415_proxy_reserved,
 .xFileControl=r415_proxy_control,.xSectorSize=r415_proxy_sector,
 .xDeviceCharacteristics=r415_proxy_characteristics,
 .xShmMap=r420_proxy_shm_map,.xShmLock=r420_proxy_shm_lock,
 .xShmBarrier=r420_proxy_shm_barrier,.xShmUnmap=r420_proxy_shm_unmap};
static int r415_proxy_open(R405VfsFile *f,int flags,int *out){
 R405VfsRequest q=r405_vfs_request405(f,R405_VFS_OPEN,0,0);q.flags=flags;
 sqlite3_int64 actualFlags=0;
 int rc=r405_vfs_host.io(&q,f->pendingTicket,NULL,0,NULL,0,&actualFlags);
 if(rc!=SQLITE_OK)return rc;
 int access=(int)actualFlags&(SQLITE_OPEN_READONLY|SQLITE_OPEN_READWRITE);
 if((actualFlags&~(sqlite3_int64)UINT32_MAX)||
   (access!=SQLITE_OPEN_READONLY&&access!=SQLITE_OPEN_READWRITE))return SQLITE_IOERR;
 f->real->pMethods=&r415_proxy_methods;
 if(out)*out=(int)actualFlags;
 return SQLITE_OK;
}
#endif
