/* Only newly changed production callback/profile paths. The included A408
 * helpers are synthetic fixtures; its old main is deliberately never run.
 * No service, production database, provider, UFFD or kernel-policy access. */
#define main retained_a408_main_not_executed
#include "vfs-lifecycle-a408.c"
#undef main
#include <limits.h>
#include "../../artifacts/rahal/lib/rawEvidence/persistence/catalogLimitsA38.node.h"
static unsigned reads409,sizes409,accesses409,controls409,sectors409,barriers409;
static int short409,controlMissing409,malformed409;
static sqlite3_int64 size409;
static unsigned observedControls409;
static sqlite3_io_methods methods409;
static int read409(sqlite3_file *p,void *buffer,int n,sqlite3_int64 at){
  (void)p;(void)at;effects++;reads409++;
  memset(buffer,short409?0:'R',(size_t)n);
  if(short409&&n)((char *)buffer)[0]='R';
  return short409?SQLITE_IOERR_SHORT_READ:SQLITE_OK;
}
static int size_fn409(sqlite3_file *p,sqlite3_int64 *out){
  (void)p;effects++;sizes409++;*out=size409;return SQLITE_OK;
}
static int reserved409(sqlite3_file *p,int *out){(void)p;effects++;*out=2;return SQLITE_OK;}
static int control409(sqlite3_file *p,int op,void *out){
  (void)p;effects++;controls409++;
  if(op==SQLITE_FCNTL_DATA_VERSION)*(unsigned *)out=UINT_MAX;else *(int *)out=77;
  return controlMissing409?SQLITE_NOTFOUND:SQLITE_OK;
}
static int sector409(sqlite3_file *p){(void)p;effects++;sectors409++;return 512;}
static void barrier409(sqlite3_file *p){(void)p;barriers409++;}
static int open409(sqlite3_vfs *v,const char *path,sqlite3_file *p,int flags,int *out){
  (void)v;(void)path;(void)flags;(void)out;effects++;
  p->pMethods=malformed409?NULL:&methods409;return SQLITE_OK;
}
static int access409(sqlite3_vfs *v,const char *path,int flags,int *out){
  (void)v;(void)path;(void)flags;effects++;accesses409++;*out=1;return SQLITE_OK;
}
static int verified409(const R405VfsRequest *q,R408OperationTicket t,sqlite3_file *p,int rc){
  (void)t;(void)p;
  if(failAfter)return 0;
  if(q->operation==R409_VFS_CONTROL&&q->flags==SQLITE_FCNTL_DATA_VERSION&&rc==SQLITE_OK){
    assert(q->observed==UINT_MAX);observedControls409++;
  }
  return rc==SQLITE_OK||(q->operation==R409_VFS_READ&&rc==SQLITE_IOERR_SHORT_READ)||
    (q->operation==R409_VFS_CONTROL&&rc==SQLITE_NOTFOUND);
}
static void setup409(void){
  reset();reads409=sizes409=accesses409=controls409=sectors409=barriers409=0;
  short409=controlMissing409=malformed409=0;observedControls409=0;size409=4096;
  methods409=methods;methods409.xRead=read409;methods409.xFileSize=size_fn409;
  methods409.xCheckReservedLock=reserved409;methods409.xFileControl=control409;
  methods409.xSectorSize=sector409;methods409.xShmBarrier=barrier409;
  parent.xOpen=open409;parent.xAccess=access409;r405_vfs_host.after=verified409;
}
static int limits409[128],ignore409=-1;
static int limit409(sqlite3 *db,int id,int value){
  (void)db;assert(id>=0&&id<128);int old=limits409[id];
  if(value>=0&&id!=ignore409)limits409[id]=value;
  return old;
}
static void default_limits409(void){
  for(unsigned i=0;i<128;i++)limits409[i]=500000;
  ignore409=-1;
}
int main(void){
  unsigned cases=0;R405VfsHandle h;unsigned prior;char bytes[8];sqlite3_int64 size;
  setup409();h=open408();prior=effects;denyBefore=1;memset(bytes,'X',sizeof(bytes));
  assert(h.base.pMethods->xRead(&h.base,bytes,sizeof(bytes),0)==SQLITE_IOERR_READ);
  assert(effects==prior&&!reads409&&!memcmp(bytes,(char[8]){0},8)&&ticketCancels==1);
  cases++;
  setup409();h=open408();
  assert(h.base.pMethods->xRead(&h.base,bytes,sizeof(bytes),0)==SQLITE_OK);
  assert(reads409==1&&!memcmp(bytes,"RRRRRRRR",8)&&!h.slot->pendingTicket.value);cases++;
  setup409();h=open408();short409=1;
  assert(h.base.pMethods->xRead(&h.base,bytes,sizeof(bytes),0)==SQLITE_IOERR_SHORT_READ);
  assert(bytes[0]=='R'&&!memcmp(bytes+1,(char[7]){0},7)&&!h.slot->failed&&
    !h.slot->pendingTicket.value);cases++;
  setup409();h=open408();short409=1;failAfter=1;
  assert(h.base.pMethods->xRead(&h.base,bytes,sizeof(bytes),0)==SQLITE_IOERR_READ);
  assert(!memcmp(bytes,(char[8]){0},8)&&h.slot->failed&&h.slot->cleanupCount>=2);cases++;
  setup409();h=open408();size=-1;denyBefore=1;prior=effects;
  assert(h.base.pMethods->xFileSize(&h.base,&size)==SQLITE_IOERR_FSTAT);
  assert(!size&&effects==prior&&!sizes409);cases++;
  setup409();h=open408();size=0;
  assert(h.base.pMethods->xFileSize(&h.base,&size)==SQLITE_OK&&size==4096);cases++;
  setup409();h=open408();size409=8193;size=-1;
  assert(h.base.pMethods->xFileSize(&h.base,&size)==SQLITE_IOERR_FSTAT);
  assert(!size&&h.slot->failed&&h.slot->objectLive);cases++;
  setup409();h=open408();int out=0;
  assert(h.base.pMethods->xCheckReservedLock(&h.base,&out)==SQLITE_OK&&out==2);cases++;
  setup409();h=open408();denyBefore=1;prior=effects;out=9;
  assert(h.base.pMethods->xCheckReservedLock(&h.base,&out)==SQLITE_IOERR_CHECKRESERVEDLOCK);
  assert(!out&&effects==prior);cases++;
  setup409();h=open408();unsigned version=0;
  assert(h.base.pMethods->xFileControl(&h.base,SQLITE_FCNTL_DATA_VERSION,&version)==SQLITE_OK);
  assert(version==UINT_MAX&&observedControls409==1);cases++;
  setup409();h=open408();failAfter=1;version=7;
  assert(h.base.pMethods->xFileControl(&h.base,SQLITE_FCNTL_DATA_VERSION,&version)==SQLITE_IOERR);
  assert(!version&&h.slot->failed);cases++;
  setup409();h=open408();controlMissing409=1;out=99;
  assert(h.base.pMethods->xFileControl(&h.base,SQLITE_FCNTL_LOCKSTATE,&out)==SQLITE_NOTFOUND);
  assert(!out&&!h.slot->failed&&!h.slot->pendingTicket.value);cases++;
  setup409();h=open408();denyBefore=1;char *name=(char *)1;prior=effects;
  assert(h.base.pMethods->xFileControl(&h.base,SQLITE_FCNTL_VFSNAME,&name)==SQLITE_IOERR);
  assert(!name&&effects==prior&&!controls409);cases++;
  setup409();out=0;
  assert(r405_vfs_access405(&vfs,"/fixture/catalog.sqlite",SQLITE_ACCESS_EXISTS,&out)==SQLITE_OK);
  assert(out==1&&accesses409==1&&!r405_vfs_live&&!refs);cases++;
  setup409();out=0;
  assert(r405_vfs_access405(&vfs,"/fixture/catalog.sqlite-shm",SQLITE_ACCESS_EXISTS,&out)==SQLITE_OK);
  assert(out==1&&!r405_vfs_live&&!refs&&!leaseCancels);cases++;
  setup409();denyBefore=1;out=9;prior=effects;
  assert(r405_vfs_access405(&vfs,"/fixture/catalog.sqlite-shm",SQLITE_ACCESS_EXISTS,&out)==SQLITE_IOERR_ACCESS);
  assert(!out&&effects==prior&&leaseCancels==1&&objectCancels==1&&!r405_vfs_live);cases++;
  setup409();failAfter=1;out=9;
  assert(r405_vfs_access405(&vfs,"/fixture/catalog.sqlite",SQLITE_ACCESS_EXISTS,&out)==SQLITE_IOERR);
  assert(!out&&r405_vfs_live==1&&objectQuarantines&&ticketQuarantines);cases++;
  setup409();h=open408();
  assert(h.base.pMethods->xSectorSize(&h.base)==512&&sectors409==1);cases++;
  setup409();h=open408();denyBefore=1;prior=effects;
  assert(h.base.pMethods->xSectorSize(&h.base)==0);
  assert(effects==prior&&!sectors409&&h.slot->failed&&h.slot->objectLive);
  assert(h.base.pMethods->xWrite(&h.base,"x",1,0)==SQLITE_FULL&&effects==prior);cases++;
  setup409();h=open408();void volatile *mapped=NULL;
  assert(h.base.pMethods->xShmMap(&h.base,0,4096,1,&mapped)==SQLITE_OK);
  R405VfsRequest shm=r407_vfs_shm_request405(h.slot,R405_VFS_SHM,0,4096);
  r408_vfs_quarantine405(h.slot,&shm);unsigned obligations=h.slot->cleanupCount;
  h.base.pMethods->xShmBarrier(&h.base);
  assert(barriers409==1&&h.slot->cleanupCount==obligations&&h.slot->shmAttached);cases++;
  setup409();methods409.iVersion=1;h=open408();
  assert(h.base.pMethods->iVersion==1&&!h.base.pMethods->xShmMap&&!h.base.pMethods->xFetch);cases++;
  setup409();methods409.iVersion=2;h=open408();
  assert(h.base.pMethods->iVersion==2&&h.base.pMethods->xShmMap&&!h.base.pMethods->xFetch);cases++;
  setup409();malformed409=1;h=(R405VfsHandle){0};
  assert(r405_vfs_open405(&vfs,"/fixture/catalog.sqlite",&h.base,
    SQLITE_OPEN_MAIN_DB|SQLITE_OPEN_READWRITE,NULL)==SQLITE_CANTOPEN);
  assert(!h.base.pMethods&&!h.slot&&r405_vfs_live==1&&!closes&&r405_vfs_files[0].unsettled);cases++;
  static const sqlite3_api_routines api={.limit=limit409};sqlite3_api=&api;
  default_limits409();limits409[SQLITE_LIMIT_SQL_LENGTH]=65535;
  assert(!catalog_limits38_check(NULL,1)&&limits409[SQLITE_LIMIT_LENGTH]==500000);cases++;
  default_limits409();ignore409=SQLITE_LIMIT_COLUMN;
  assert(!catalog_limits38_check(NULL,1));
  for(unsigned i=0;i<128;i++)assert(limits409[i]==500000);
  cases++;
  default_limits409();
  assert(!catalog_limits38_check(NULL,0)&&catalog_limits38_check(NULL,1)&&
    catalog_limits38_check(NULL,0));cases++;
  printf("{\"event\":\"a409-observation-paths\",\"cases\":%u,\"result\":\"CHECKED\","
    "\"authority\":\"SYNTHETIC_TEST_ONLY\",\"integratedAcceptance\":false}\n",cases);
  return 0;
}
