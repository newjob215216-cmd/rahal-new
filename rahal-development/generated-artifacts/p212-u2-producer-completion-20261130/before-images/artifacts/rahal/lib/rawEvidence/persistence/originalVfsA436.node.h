/* Original read-only role of the existing Guardian VFS. SQLite's public
 * unix-VFS interface is wrapped; no unixFile/Node/V8 private layout is read.
 * Actual OS descriptor association comes from the pinned lease interposer
 * around xOpen, not a pathname/stat/hash inference. Scratch stays RPC-only. */
#ifndef RAHAL_ORIGINAL_VFS436
#define RAHAL_ORIGINAL_VFS436
#include "originalBridgeA436.node.h"
#include "loadedImageA415.node.h"
#include <stdalign.h>
typedef struct {
 sqlite3_file base;
 union {sqlite3_int64 align;unsigned char bytes[R405_VFS_OS_BYTES];} os;
 R436Grant grant;
 const sqlite3_api_routines *engine;
 int fd,index,live,failed,shmFd,shmLive;
 void (*closed)(void *,int);
 void *closedContext;
} R436File;
static const R436Bridge *r436_bridge;
static sqlite3_vfs *r436_unix;
static char r436_root[R405_VFS_PATH];
static R436Grant r436_grant;
static int r436_grant_valid(const R436Grant *g){
 return g&&g->abi==436&&g->bytes==sizeof(*g)&&g->epoch&&g->namespaceId&&
  g->namespaceGeneration&&g->reservation&&g->object&&g->sourceToken&&
  g->source[0].ino==g->object&&g->journalAbsent==1;
}
static int r436_grant_same(const R436Grant *a,const R436Grant *b){
 if(a->epoch!=b->epoch||a->namespaceId!=b->namespaceId||
  a->namespaceGeneration!=b->namespaceGeneration||a->reservation!=b->reservation||
  a->object!=b->object||a->sourceToken!=b->sourceToken||
  a->journalAbsent!=b->journalAbsent||memcmp(a->checkpoint,b->checkpoint,32))return 0;
 for(unsigned i=0;i<3;i++){
  const R436Identity *x=&a->source[i],*y=&b->source[i];
  if(x->dev!=y->dev||x->ino!=y->ino||x->size!=y->size||x->mode!=y->mode||
   x->nlink!=y->nlink||x->uid!=y->uid||x->mtime!=y->mtime||x->mtimeNs!=y->mtimeNs||
   x->ctime!=y->ctime||x->ctimeNs!=y->ctimeNs||x->mount!=y->mount||
   memcmp(x->sha,y->sha,sizeof(x->sha)))return 0;
 }
 return 1;
}
static int r436_index(const char *path){
 if(!r436_bridge||!path||!r436_root[0])return -1;
 size_t n=strlen(r436_root);
 if(strncmp(path,r436_root,n)||path[n]!='/')return -1;
 const char *leaf=path+n+1;
 return !strcmp(leaf,"catalog.sqlite")?0:!strcmp(leaf,"catalog.sqlite-wal")?1:
  !strcmp(leaf,"catalog.sqlite-shm")?2:!strcmp(leaf,"catalog.sqlite-journal")?3:-1;
}
static int r436_refresh(void){
 char root[R405_VFS_PATH]={0};R436Grant grant={0};
 if(!r436_bridge||r436_bridge->info(root,sizeof(root),&grant)!=1||
  !memchr(root,0,sizeof(root))||strcmp(root,r436_root)||!r436_grant_valid(&grant)||
  !r436_grant_same(&grant,&r436_grant))return 0;
 return 1;
}
static int r436_prepare(void){
 /* Missing private producer never becomes authority. Scratch-only VFS use
  * remains possible; original selectors still refuse. A present wrong image
  * is an error, not a silent fallback. Existing device-mismatch refusal kept. */
 void *symbol=dlsym(RTLD_DEFAULT,"rahal_original_bridge436");
 if(!symbol)return SQLITE_OK;
 Dl_info image={0};
 if(!dladdr(symbol,&image)||!image.dli_fname||
  strcmp(image.dli_fname,"/proc/self/fd/24")||!r415_loaded_image(symbol))return SQLITE_AUTH;
 const R436Bridge *(*get)(void)=NULL;memcpy(&get,&symbol,sizeof(get));
 const R436Bridge *b=get();
 if(!b||b->abi!=436||b->bytes!=sizeof(*b)||!b->info||!b->begin||
  !b->finish||!b->validate||!b->retire||!b->terminal||!b->mapping)return SQLITE_AUTH;
 const void *callbacks[]={(const void *)b->info,(const void *)b->begin,
  (const void *)b->finish,(const void *)b->validate,(const void *)b->retire,
  (const void *)b->terminal,(const void *)b->mapping};
 for(unsigned i=0;i<7;i++){
  Dl_info callback={0};
  if(!dladdr(callbacks[i],&callback)||callback.dli_fbase!=image.dli_fbase)return SQLITE_AUTH;
 }
 sqlite3_vfs *parent=sqlite3_vfs_find("unix");
 Dl_info engineImage={0},parentImage={0};
 if(!parent||parent->szOsFile<=0||parent->szOsFile>R405_VFS_OS_BYTES||
  !parent->xOpen||!parent->xAccess||
  !dladdr((const void *)sqlite3_api->open_v2,&engineImage)||
  !dladdr((const void *)parent->xOpen,&parentImage)||
  engineImage.dli_fbase!=parentImage.dli_fbase)return SQLITE_AUTH;
 R436Grant grant={0};char root[R405_VFS_PATH]={0};
 int original=b->info(root,sizeof(root),&grant);
 if(original==0)return SQLITE_OK; /* Scratch-only actor, NOT original authority */
 if(original!=1||!r436_grant_valid(&grant)||root[0]!='/'||
  !memchr(root,0,sizeof(root))||strlen(root)>=sizeof(r436_root)||
  !strcmp(root,r405_vfs_host.root)||
  grant.namespaceId==r405_vfs_host.namespaceId||grant.epoch!=r405_vfs_host.epoch)
  return SQLITE_AUTH;
 r436_bridge=b;r436_unix=parent;strcpy(r436_root,root);r436_grant=grant;
 return SQLITE_OK;
}
static sqlite3_file *r436_inner(R436File *f){return (sqlite3_file *)f->os.bytes;}
static int r436_valid(R436File *f){
 return f&&f->live&&!f->failed&&f->index<2&&r436_bridge&&
  r436_bridge->validate(f,(unsigned)f->index,f->fd);
}
static int r436_shm_unmap(sqlite3_file *,int);
static int r436_close(sqlite3_file *file){
 R436File *f=(R436File *)file;
 if(!f->live)return SQLITE_IOERR_CLOSE;
 int shared=f->shmLive?r436_shm_unmap(file,0):SQLITE_OK;
 f->live=0;sqlite3_file *inner=r436_inner(f);
 int rc=inner->pMethods->xClose(inner); /* exactly one public VFS close */
 int retired=r436_bridge->retire(f,(unsigned)f->index,rc)&&shared==SQLITE_OK;
 if(f->closed){void (*closed)(void *,int)=f->closed;f->closed=NULL;
  closed(f->closedContext,retired);}
 if(!retired){f->failed=1;return SQLITE_IOERR_CLOSE;}
 return shared!=SQLITE_OK?shared:rc;
}
static int r436_read(sqlite3_file *p,void *b,int n,sqlite3_int64 at){
 R436File *f=(R436File *)p;
 return r436_valid(f)?r436_inner(f)->pMethods->xRead(r436_inner(f),b,n,at):SQLITE_IOERR_READ;
}
static int r436_write(sqlite3_file *p,const void *b,int n,sqlite3_int64 at){
 (void)p;(void)b;(void)n;(void)at;return SQLITE_READONLY;
}
static int r436_truncate(sqlite3_file *p,sqlite3_int64 n){(void)p;(void)n;return SQLITE_READONLY;}
static int r436_sync(sqlite3_file *p,int flags){(void)flags;return r436_valid((R436File *)p)?SQLITE_OK:SQLITE_IOERR_FSYNC;}
static int r436_size(sqlite3_file *p,sqlite3_int64 *n){
 R436File *f=(R436File *)p;return r436_valid(f)?r436_inner(f)->pMethods->xFileSize(r436_inner(f),n):SQLITE_IOERR_FSTAT;
}
static int r436_lock(sqlite3_file *p,int level){
 R436File *f=(R436File *)p;
 if(!r436_valid(f))return SQLITE_IOERR_LOCK;
 if(level>SQLITE_LOCK_SHARED)return SQLITE_READONLY;
 return r436_inner(f)->pMethods->xLock(r436_inner(f),level);
}
static int r436_unlock(sqlite3_file *p,int level){
 R436File *f=(R436File *)p;return r436_valid(f)?r436_inner(f)->pMethods->xUnlock(r436_inner(f),level):SQLITE_IOERR_UNLOCK;
}
static int r436_reserved(sqlite3_file *p,int *held){
 R436File *f=(R436File *)p;return r436_valid(f)?r436_inner(f)->pMethods->xCheckReservedLock(r436_inner(f),held):SQLITE_IOERR_CHECKRESERVEDLOCK;
}
static int r436_control(sqlite3_file *p,int op,void *arg){
 R436File *f=(R436File *)p;if(!r436_valid(f))return SQLITE_AUTH;
 if(op==SQLITE_FCNTL_MMAP_SIZE){*(sqlite3_int64 *)arg=0;return SQLITE_OK;}
 if(op==SQLITE_FCNTL_VFS_POINTER){*(sqlite3_vfs **)arg=&r405_vfs;return SQLITE_OK;}
 if(op==SQLITE_FCNTL_FILE_POINTER){*(sqlite3_file **)arg=p;return SQLITE_OK;}
 if(op==SQLITE_FCNTL_LOCKSTATE||op==SQLITE_FCNTL_HAS_MOVED)
  return r436_inner(f)->pMethods->xFileControl(r436_inner(f),op,arg);
 return SQLITE_NOTFOUND;
}
static int r436_sector(sqlite3_file *p){R436File *f=(R436File *)p;return r436_inner(f)->pMethods->xSectorSize(r436_inner(f));}
static int r436_characteristics(sqlite3_file *p){R436File *f=(R436File *)p;return r436_inner(f)->pMethods->xDeviceCharacteristics(r436_inner(f));}
static int r436_shm_map(sqlite3_file *p,int page,int size,int extend,void volatile **out){
 R436File *f=(R436File *)p;sqlite3_file *inner=r436_inner(f);
 if(!out||page<0||size<=0)return SQLITE_MISUSE;
 *out=NULL;
 if(!r436_valid(f)||inner->pMethods->iVersion<2||!inner->pMethods->xShmMap)return SQLITE_READONLY;
 (void)extend;
 int first=!f->shmLive;
 if(first&&!r436_bridge->begin(f,2))return SQLITE_AUTH;
 int rc=inner->pMethods->xShmMap(inner,page,size,0,out);
 if(first){
  int mapped=*out&&(rc==SQLITE_OK||rc==SQLITE_READONLY);
  if(!r436_bridge->finish(f,2,mapped,&f->shmFd)){f->failed=1;return SQLITE_IOERR_SHMOPEN;}
  f->shmLive=1;
 }
 if(*out&&(!r436_bridge->mapping||
   !r436_bridge->mapping(f,f->shmFd,(const void *)*out,(uint64_t)size,
     (uint64_t)(unsigned)page*(unsigned)size))){
  (void)r436_shm_unmap(p,0);*out=NULL;f->failed=1;return SQLITE_IOERR_SHMMAP;
 }
 return rc;
}
static int r436_shm_lock(sqlite3_file *p,int at,int n,int flags){
 R436File *f=(R436File *)p;sqlite3_file *inner=r436_inner(f);
 if(!r436_valid(f)||inner->pMethods->iVersion<2||!inner->pMethods->xShmLock)return SQLITE_IOERR_SHMLOCK;
 return inner->pMethods->xShmLock(inner,at,n,flags);
}
static void r436_shm_barrier(sqlite3_file *p){
 R436File *f=(R436File *)p;sqlite3_file *inner=r436_inner(f);
 if(r436_valid(f)&&inner->pMethods->iVersion>=2&&inner->pMethods->xShmBarrier)
  inner->pMethods->xShmBarrier(inner);
}
static int r436_shm_unmap(sqlite3_file *p,int remove){
 (void)remove;R436File *f=(R436File *)p;sqlite3_file *inner=r436_inner(f);
 if(!f->live||inner->pMethods->iVersion<2||!inner->pMethods->xShmUnmap)return SQLITE_IOERR_SHMOPEN;
 int rc=inner->pMethods->xShmUnmap(inner,0); /* never unlink original SHM */
 if(f->shmLive){
  f->shmLive=0;
  if(!r436_bridge->retire(f,2,rc)){f->failed=1;return SQLITE_IOERR_SHMOPEN;}
 }
 return rc;
}
static int r436_fetch(sqlite3_file *p,sqlite3_int64 at,int n,void **out){
 (void)p;(void)at;(void)n;if(!out)return SQLITE_MISUSE;*out=NULL;return SQLITE_OK;
}
static int r436_unfetch(sqlite3_file *p,sqlite3_int64 at,void *view){
 (void)p;(void)at;return view?SQLITE_MISUSE:SQLITE_OK;
}
static const sqlite3_io_methods r436_methods={3,r436_close,r436_read,r436_write,
 r436_truncate,r436_sync,r436_size,r436_lock,r436_unlock,r436_reserved,
 r436_control,r436_sector,r436_characteristics,r436_shm_map,r436_shm_lock,
 r436_shm_barrier,r436_shm_unmap,r436_fetch,r436_unfetch};
static int r436_open(sqlite3_vfs *v,const char *path,sqlite3_file *p,int flags,int *out){
 (void)v;int index=r436_index(path);p->pMethods=NULL;
 if(index<0||index>1||!r436_refresh()||!r436_grant.source[index].ino||
  (index==0&&(!(flags&SQLITE_OPEN_READONLY)||(flags&(SQLITE_OPEN_READWRITE|SQLITE_OPEN_CREATE))))||
  (flags&SQLITE_OPEN_DELETEONCLOSE))return SQLITE_AUTH;
 R436File *f=(R436File *)p;memset(f,0,sizeof(*f));f->fd=-1;f->index=index;
 if(!r436_bridge->begin(f,(unsigned)index))return SQLITE_AUTH;
 int readonly=(flags&~(SQLITE_OPEN_CREATE|SQLITE_OPEN_READWRITE))|SQLITE_OPEN_READONLY;
 int rc=r436_unix->xOpen(r436_unix,path,r436_inner(f),readonly,out);
 int associated=r436_bridge->finish(f,(unsigned)index,rc==SQLITE_OK,&f->fd);
 const sqlite3_io_methods *methods=r436_inner(f)->pMethods;
 int usable=methods&&methods->xClose&&methods->xRead&&methods->xFileSize&&
  methods->xLock&&methods->xUnlock&&methods->xCheckReservedLock&&
  methods->xFileControl&&methods->xSectorSize&&methods->xDeviceCharacteristics;
 if(rc!=SQLITE_OK||!associated||!usable){
  if(methods&&methods->xClose)(void)methods->xClose(r436_inner(f));
  f->failed=1;return rc==SQLITE_OK?SQLITE_AUTH:rc;
 }
 f->grant=r436_grant;f->engine=sqlite3_api;f->live=1;p->pMethods=&r436_methods;
 if(out)*out=readonly;
 return SQLITE_OK;
}
static inline int r436_association(sqlite3 *db,R436Grant *grant){
 sqlite3_file *file=NULL;
 if(!db||!grant||!r436_refresh()||
  sqlite3_file_control(db,"main",SQLITE_FCNTL_FILE_POINTER,&file)!=SQLITE_OK||
  !file||file->pMethods!=&r436_methods)return 0;
 R436File *f=(R436File *)file;
 if(f->index||f->engine!=sqlite3_api||!r436_valid(f)||
  !r436_grant_same(&f->grant,&r436_grant))return 0;
 *grant=r436_grant;return 1;
}
static inline int r436_track_close(sqlite3 *db,void (*closed)(void *,int),void *context){
 R436Grant grant={0};sqlite3_file *file=NULL;
 if(!closed||!context||!r436_association(db,&grant)||
  sqlite3_file_control(db,"main",SQLITE_FCNTL_FILE_POINTER,&file)!=SQLITE_OK||
  !file||file->pMethods!=&r436_methods)return 0;
 R436File *f=(R436File *)file;
 if(f->closed&&(f->closed!=closed||f->closedContext!=context))return 0;
 f->closed=closed;f->closedContext=context;return 1;
}
#endif
