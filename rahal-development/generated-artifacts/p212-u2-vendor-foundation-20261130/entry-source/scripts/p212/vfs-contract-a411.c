/* Changed callback contract only. No authenticated host/capacity is simulated
 * as production authority. Historical helper main is compiled, never run. */
#define main historical_a408_main_not_executed
#include "vfs-lifecycle-a408.c"
#undef main
#include <stdarg.h>
#include <stdlib.h>
#include <limits.h>
static sqlite3_io_methods methods411;
static unsigned allocations411,frees411,controlCalls411,deviceCalls411;
static int controlResult411,oversized411,failAllocation411,missingMethod411,version411=3;
static sqlite3_int64 observed411;
static char *format411(const char *format,...){
  va_list a,b;va_start(a,format);va_copy(b,a);
  int n=vsnprintf(NULL,0,format,a);va_end(a);
  if(failAllocation411&&allocations411){va_end(b);return NULL;}
  assert(n>=0&&n<16384);
  char *p=malloc((size_t)n+1);assert(p);allocations411++;
  vsnprintf(p,(size_t)n+1,format,b);va_end(b);return p;
}
static void free411(void *p){if(p)frees411++;free(p);}
static int read411(sqlite3_file *p,void *out,int n,sqlite3_int64 at){
  (void)p;(void)at;effects++;if(n>=2)memcpy(out,"OK",2);return SQLITE_IOERR_SHORT_READ;
}
static int write411(sqlite3_file *p,const void *in,int n,sqlite3_int64 at){
  (void)p;(void)in;(void)n;(void)at;effects++;return SQLITE_OK;
}
static int truncate411(sqlite3_file *p,sqlite3_int64 n){(void)p;(void)n;effects++;return SQLITE_OK;}
static int sync411(sqlite3_file *p,int flags){(void)p;(void)flags;effects++;return SQLITE_OK;}
static int size411(sqlite3_file *p,sqlite3_int64 *n){(void)p;*n=0;effects++;return SQLITE_OK;}
static int lock411(sqlite3_file *p,int flags){(void)p;(void)flags;effects++;return SQLITE_OK;}
static int reserved411(sqlite3_file *p,int *out){(void)p;*out=0;effects++;return SQLITE_OK;}
static int control411(sqlite3_file *p,int op,void *out){
  (void)p;effects++;controlCalls411++;
  if(op!=SQLITE_FCNTL_VFSNAME)return SQLITE_NOTFOUND;
  if(oversized411){
    char name[5000];memset(name,'x',sizeof(name)-1);name[sizeof(name)-1]=0;
    *(char **)out=format411("%s",name);
  }else *(char **)out=format411("%s","unix/inner");
  return controlResult411;
}
static int sector411(sqlite3_file *p){(void)p;return 512;}
static int device411(sqlite3_file *p){(void)p;deviceCalls411++;return SQLITE_IOCAP_ATOMIC|SQLITE_IOCAP_IMMUTABLE;}
static int shmLock411(sqlite3_file *p,int at,int n,int flags){
  (void)p;(void)at;(void)n;(void)flags;return SQLITE_OK;
}
static void barrier411(sqlite3_file *p){(void)p;}
static int parentOpen411(sqlite3_vfs *v,const char *path,sqlite3_file *p,int flags,int *out){
  (void)v;(void)path;effects++;
  p->pMethods=&methods411;if(out)*out=flags;return SQLITE_OK;
}
static int after411(const R405VfsRequest *q,R408OperationTicket t,sqlite3_file *p,int rc){
  (void)t;(void)p;
  if(q->operation==R411_VFS_CHARACTERISTICS)observed411=q->observed;
  return !failAfter&&(rc==SQLITE_OK||rc==SQLITE_NOTFOUND||
    (q->operation==R409_VFS_READ&&rc==SQLITE_IOERR_SHORT_READ));
}
static void setup411(void){
  reset();r405_vfs_host.after=after411;parent.xOpen=parentOpen411;
  methods411=(sqlite3_io_methods){.iVersion=version411,.xClose=parentClose,
    .xRead=read411,.xWrite=write411,.xTruncate=truncate411,.xSync=sync411,
    .xFileSize=size411,.xLock=lock411,.xUnlock=lock411,.xCheckReservedLock=reserved411,
    .xFileControl=control411,.xSectorSize=sector411,.xDeviceCharacteristics=device411,
    .xShmMap=parentMap,.xShmLock=shmLock411,.xShmBarrier=barrier411,.xShmUnmap=parentUnmap};
  if(missingMethod411)methods411.xRead=NULL;
  allocations411=frees411=controlCalls411=deviceCalls411=0;observed411=0;
  controlResult411=oversized411=failAllocation411=0;
}
int main(void){
  static const sqlite3_api_routines api={.mprintf=format411,.free=free411};
  sqlite3_api=&api;unsigned cases=0;
  setup411();R405VfsHandle h=open408();char *name=(char *)1;
  assert(h.base.pMethods->xFileControl(&h.base,SQLITE_FCNTL_VFSNAME,&name)==SQLITE_OK);
  assert(name&&!strcmp(name,"rahal-guardian-a405/unix/inner")&&allocations411==2&&frees411==1);
  free411(name);assert(frees411==2);cases++;
  setup411();h=open408();controlResult411=SQLITE_NOTFOUND;name=(char *)1;
  assert(h.base.pMethods->xFileControl(&h.base,SQLITE_FCNTL_VFSNAME,&name)==SQLITE_NOTFOUND);
  assert(!name&&allocations411==1&&frees411==1&&!h.slot->failed&&!h.slot->pendingTicket.value);cases++;
  setup411();h=open408();failAllocation411=1;name=(char *)1;
  assert(h.base.pMethods->xFileControl(&h.base,SQLITE_FCNTL_VFSNAME,&name)==SQLITE_NOMEM);
  assert(!name&&frees411==1&&h.slot->failed);cases++;
  setup411();h=open408();oversized411=1;name=(char *)1;
  assert(h.base.pMethods->xFileControl(&h.base,SQLITE_FCNTL_VFSNAME,&name)==SQLITE_IOERR);
  assert(!name&&frees411==1&&h.slot->failed);cases++;
  setup411();h=open408();denyBefore=1;name=(char *)1;
  assert(h.base.pMethods->xFileControl(&h.base,SQLITE_FCNTL_VFSNAME,&name)==SQLITE_IOERR);
  assert(!name&&!controlCalls411&&!allocations411);cases++;
  setup411();h=open408();char bytes[8];memset(bytes,0x7f,sizeof(bytes));
  assert(h.base.pMethods->xRead(&h.base,bytes,sizeof(bytes),0)==SQLITE_IOERR_SHORT_READ);
  assert(!memcmp(bytes,"OK",2));for(unsigned i=2;i<sizeof(bytes);i++)assert(!bytes[i]);cases++;
  setup411();h=open408();assert(h.base.pMethods->xDeviceCharacteristics(&h.base)==0);
  assert(deviceCalls411==1&&observed411==(SQLITE_IOCAP_ATOMIC|SQLITE_IOCAP_IMMUTABLE)&&!h.slot->failed);cases++;
  setup411();h=open408();denyBefore=1;assert(!h.base.pMethods->xDeviceCharacteristics(&h.base));
  assert(!deviceCalls411&&h.slot->failed);void *mapped=(void *)1;
  assert(h.base.pMethods->xFetch(&h.base,0,1,&mapped)==SQLITE_IOERR_MMAP&&!mapped);cases++;
  setup411();h=open408();unsigned before=effects;
  assert(h.base.pMethods->xLock(&h.base,SQLITE_LOCK_NONE)==SQLITE_IOERR_LOCK&&effects==before);
  assert(h.base.pMethods->xUnlock(&h.base,SQLITE_LOCK_EXCLUSIVE)==SQLITE_IOERR_UNLOCK&&effects==before);cases++;
  assert(h.base.pMethods->xSync(&h.base,0)==SQLITE_IOERR_FSYNC&&effects==before);
  assert(h.base.pMethods->xWrite(&h.base,NULL,1,0)==SQLITE_IOERR_WRITE&&effects==before);cases++;
  assert(h.base.pMethods->xSync(&h.base,SQLITE_SYNC_FULL|SQLITE_SYNC_DATAONLY)==SQLITE_OK);cases++;
  setup411();h=open408();mapped=(void *)1;before=effects;
  assert(h.base.pMethods->xFetch(&h.base,0,4096,&mapped)==SQLITE_OK&&!mapped&&effects==before);
  assert(h.base.pMethods->xUnfetch(&h.base,0,(void *)1)==SQLITE_IOERR_MMAP);
  assert(h.base.pMethods->xUnfetch(&h.base,0,NULL)==SQLITE_OK);cases++;
  setup411();h=open408();mapped=(void *)1;
  assert(h.base.pMethods->xFetch(&h.base,INT64_MAX,2,&mapped)==SQLITE_IOERR_MMAP&&!mapped);cases++;
  setup411();methods411.xShmBarrier=NULL;h=open408();
  assert(h.base.pMethods->iVersion==1&&!h.base.pMethods->xShmMap);cases++;
  version411=2;setup411();h=open408();assert(h.base.pMethods->iVersion==2&&!h.base.pMethods->xFetch);cases++;
  version411=1;setup411();h=open408();assert(h.base.pMethods->iVersion==1&&!h.base.pMethods->xShmMap);cases++;
  version411=3;missingMethod411=1;setup411();h=(R405VfsHandle){0};int flags=123;
  assert(r405_vfs_open405(&vfs,"/fixture/catalog.sqlite",&h.base,
    SQLITE_OPEN_MAIN_DB|SQLITE_OPEN_READWRITE,&flags)==SQLITE_CANTOPEN);
  assert(!flags&&!h.base.pMethods&&!h.slot&&closes==1&&r405_vfs_live==1);cases++;
  missingMethod411=0;setup411();h=(R405VfsHandle){0};flags=123;before=effects;
  assert(r405_vfs_open405(&vfs,"/fixture/catalog.sqlite",&h.base,
    SQLITE_OPEN_MAIN_DB|SQLITE_OPEN_READONLY|SQLITE_OPEN_READWRITE,&flags)==SQLITE_CANTOPEN);
  assert(!flags&&!h.base.pMethods&&effects==before);cases++;
  flags=123;
  assert(r405_vfs_open405(&vfs,"/fixture/catalog.sqlite",&h.base,
    SQLITE_OPEN_MAIN_DB|SQLITE_OPEN_READONLY|SQLITE_OPEN_CREATE,&flags)==SQLITE_CANTOPEN);
  assert(!flags&&effects==before);cases++;
  char path[64];memset(path,'x',sizeof(path));
  assert(r405_vfs_fullpath405(&vfs,"/outside/catalog.sqlite",sizeof(path),path)==SQLITE_CANTOPEN&&!path[0]);cases++;
  assert(r405_vfs_fullpath405(&vfs,"/fixture/catalog.sqlite",sizeof(path),path)==SQLITE_OK&&
    !strcmp(path,"/fixture/catalog.sqlite"));cases++;
  printf("{\"event\":\"a411-changed-vfs-contract\",\"cases\":%u,\"authority\":\"SYNTHETIC_TEST_ONLY\","
    "\"productionOwnerWired\":false,\"integratedAcceptance\":false}\n",cases);
  return 0;
}
