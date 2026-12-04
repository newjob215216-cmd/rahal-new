/* Real inner SQLite SHM methods. All page/FD offers and transitions are
 * Guardian-issued and durably acknowledged. No parent/default VFS, raw
 * MAIN/WAL FD, private copy or MAP_PRIVATE fallback exists. */
#ifndef RAHAL_PROXY_SHARED420
#define RAHAL_PROXY_SHARED420
#include <sys/mman.h>
#include <sys/stat.h>
#include <sys/syscall.h>
#include <sys/sysmacros.h>
#include <fcntl.h>
#include <unistd.h>
#include <errno.h>
static char r420_mapping_inventory[65536];
static atomic_flag r420_mapping_busy=ATOMIC_FLAG_INIT;
static int r420_shared_fd(int fd,const R420SharedDescriptor *d){
 struct stat s;struct statx x={0};
 return fd>=0&&d->lease&&d->reservation&&d->generation&&d->session&&
  d->capacity==R420_SHM_CAPACITY&&d->pageBytes==R420_SHM_PAGE_BYTES&&
  !fstat(fd,&s)&&S_ISREG(s.st_mode)&&s.st_uid==geteuid()&&!s.st_nlink&&
  (s.st_mode&0777)==0600&&(uint64_t)s.st_dev==d->dev&&(uint64_t)s.st_ino==d->ino&&
  s.st_size==(off_t)d->capacity&&
  fcntl(fd,F_GET_SEALS)==(F_SEAL_GROW|F_SEAL_SHRINK|F_SEAL_SEAL)&&
  !syscall(SYS_statx,fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)&&
  (x.stx_mask&STATX_MNT_ID)&&x.stx_mnt_id==d->mount;
}
/* /proc maps display paths/devices are not backing-object proof. Select the
 * kernel VMA by range/offset, then open its actual map_files backing and
 * compare that FD's dev/inode/mount/seals/size to the received held object.
 * If permissions or races prevent that exact proof, REFUSE the mapping.
 * Never waive the historical mapping-device discrepancy by string/hash. */
static int r420_shared_mapping_inner(void *address,unsigned page,const R420SharedDescriptor *d){
 int fd=open("/proc/self/maps",O_RDONLY|O_CLOEXEC|O_NOFOLLOW);
 if(fd<0)return 0;
 size_t used=0;int sound=1;
 while(used<sizeof(r420_mapping_inventory)-1){
  ssize_t n=read(fd,r420_mapping_inventory+used,sizeof(r420_mapping_inventory)-1-used);
  if(n<0){if(errno==EINTR)continue;sound=0;break;}
  if(!n)break;
  used+=(size_t)n;
 }
 char extra=0;
 if(used==sizeof(r420_mapping_inventory)-1&&read(fd,&extra,1)!=0)sound=0;
 if(close(fd))sound=0;
 if(!sound)return 0;
 r420_mapping_inventory[used]=0;
 uintptr_t target=(uintptr_t)address;
 for(char *line=r420_mapping_inventory;line&&*line;){
  char *next=strchr(line,'\n');if(next)*next++=0;
  unsigned long start=0,end=0;unsigned long long offset=0,ino=0;
  unsigned maj=0,min=0;char permissions[5]={0};
  if(sscanf(line,"%lx-%lx %4s %llx %x:%x %llu",&start,&end,permissions,
      &offset,&maj,&min,&ino)==7&&target>=start&&target<end){
   if(target>UINTPTR_MAX-R420_SHM_PAGE_BYTES||target+R420_SHM_PAGE_BYTES>end||
     strcmp(permissions,"rw-s")||ino!=d->ino||
     offset>UINT64_MAX-(target-start)||
     offset+(target-start)!=(uint64_t)page*R420_SHM_PAGE_BYTES)return 0;
   char path[128];
   int n=snprintf(path,sizeof(path),"/proc/self/map_files/%lx-%lx",start,end);
   if(n<=0||n>=(int)sizeof(path))return 0;
   int backing=open(path,O_RDONLY|O_CLOEXEC);
   if(backing<0)return 0;
   int same=r420_shared_fd(backing,d);
   if(close(backing))same=0;
   return same;
  }
  line=next;
 }
 return 0;
}
static int r420_shared_mapping(void *address,unsigned page,const R420SharedDescriptor *d){
 if(atomic_flag_test_and_set_explicit(&r420_mapping_busy,memory_order_acquire))return 0;
 int same=r420_shared_mapping_inner(address,page,d);
 atomic_flag_clear_explicit(&r420_mapping_busy,memory_order_release);
 return same;
}
static R405VfsRequest r420_proxy_shared_request(R405VfsFile *f,
 sqlite3_int64 offset,sqlite3_int64 length,int flags){
 R405VfsRequest q=r405_vfs_request405(f,R405_VFS_SHM,offset,length);
 q.flags=flags;q.observed=(sqlite3_int64)f->shared.identity.lease;return q;
}
static int r420_proxy_shared_poison(R405VfsFile *f){
 f->failed=1;f->unsettled=1;f->shared.uncertain=1;
 R405VfsRequest q=r420_proxy_shared_request(f,0,0,0);
 R420SharedTransfer ignored={.fd=-1};
 (void)r405_vfs_host.shared(&q,R420_SHARED_QUARANTINE,&ignored);
 return SQLITE_IOERR_SHMMAP;
}
static int r420_proxy_shm_map(sqlite3_file *p,int page,int bytes,int extend,
 void volatile **out){
 R405VfsFile *f=r415_proxy_owner(p);
 if(out)*out=NULL;
 if(!out||!f||f->failed||f->category!=0||page<0||page>=R420_SHM_PAGES||
   bytes!=R420_SHM_PAGE_BYTES||f->shared.uncertain||f->shared.unmapping)
  return SQLITE_IOERR_SHMMAP;
 R420ProxyShared *m=&f->shared;
 if(m->pages[page]){*out=m->pages[page];return SQLITE_OK;}
 R405VfsRequest q=r420_proxy_shared_request(f,page,bytes,extend!=0);
 q.observed=0;R420SharedTransfer offered={.fd=-1},ack={.fd=-1};
 int rc=r405_vfs_host.shared(&q,R420_SHARED_MAP,&offered);
 if(rc!=SQLITE_OK)return rc;
 if(offered.fd<0)return SQLITE_OK; /* Guardian verified absent/no-extend */
 R420SharedDescriptor *d=&offered.identity;
 int valid=d->mainReservation==f->reservation.value&&d->mainGeneration==f->generation&&
  d->epoch==r405_vfs_host.epoch&&d->namespaceId==r405_vfs_host.namespaceId&&
  d->namespaceGeneration==r405_vfs_host.namespaceGeneration&&
  r420_shared_fd(offered.fd,d)&&
  (!m->attached||!memcmp(&m->identity,d,sizeof(*d)));
 if(!valid){
  int consumed=offered.fd;offered.fd=-1;(void)close(consumed);
  return r420_proxy_shared_poison(f);
 }
 if(!m->attached){m->fd=offered.fd;offered.fd=-1;m->identity=*d;m->attached=1;}
 else{
  int consumed=offered.fd;offered.fd=-1;
  if(close(consumed))return r420_proxy_shared_poison(f);
 }
 void *address=mmap(NULL,bytes,PROT_READ|PROT_WRITE,MAP_SHARED,m->fd,
  (off_t)page*bytes);
 q=r420_proxy_shared_request(f,page,bytes,0);
 if(address==MAP_FAILED){
  rc=r405_vfs_host.shared(&q,R420_SHARED_CANCEL,&ack);
  return rc==SQLITE_OK?SQLITE_IOERR_SHMMAP:r420_proxy_shared_poison(f);
 }
 /* Record exact local effect BEFORE identity or acknowledgement can fail.
  * An uncertain mapping stays retained and never reaches SQLite's pager. */
 m->pages[page]=address;
 if(!r420_shared_mapping(address,(unsigned)page,&m->identity))
  return r420_proxy_shared_poison(f);
 if(r405_vfs_host.shared(&q,R420_SHARED_CONFIRM,&ack)!=SQLITE_OK)
  return r420_proxy_shared_poison(f);
 *out=address;return SQLITE_OK;
}
static int r420_proxy_shm_lock(sqlite3_file *p,int offset,int n,int flags){
 R405VfsFile *f=r415_proxy_owner(p);
 if(!f||f->failed||!f->shared.attached||f->shared.uncertain||
   f->shared.unmapping)return SQLITE_IOERR_SHMLOCK;
 R405VfsRequest q=r420_proxy_shared_request(f,offset,n,flags);
 R420SharedTransfer ignored={.fd=-1};
 return r405_vfs_host.shared(&q,R420_SHARED_LOCK,&ignored);
}
static void r420_proxy_shm_barrier(sqlite3_file *p){
 (void)p;
 atomic_thread_fence(memory_order_seq_cst); /* real CPU/process-shared fence */
}
/* Consume each actually owned local mapping/FD once, including after an
 * identity/transport failure. Success here is NOT Guardian unmap settlement.
 * A failed munmap keeps its exact address; never retry an uncertain address
 * or FD on a later SQLite close. Continue independent cleanup after failure. */
static int r420_proxy_retire_local(R420ProxyShared *m){
 int sound=1;
 for(unsigned i=0;i<R420_SHM_PAGES;i++)if(m->pages[i]){
  if(munmap(m->pages[i],R420_SHM_PAGE_BYTES))sound=0;
  else m->pages[i]=NULL;
 }
 int fd=m->fd;m->fd=-1;
 if(fd>=0&&close(fd))sound=0;
 return sound;
}
static int r420_proxy_shm_unmap(sqlite3_file *p,int remove){
 R405VfsFile *f=r415_proxy_owner(p);
 if(!f)return SQLITE_IOERR_SHMMAP;
 R420ProxyShared *m=&f->shared;
 if(!m->attached)return m->uncertain?SQLITE_IOERR_SHMMAP:SQLITE_OK;
  if(m->unmapping)return SQLITE_IOERR_SHMMAP;
  if(m->uncertain){
   m->unmapping=1;(void)r420_proxy_retire_local(m);
   return r420_proxy_shared_poison(f); /* no terminal ACK or parent release */
  }
 R405VfsRequest q=r420_proxy_shared_request(f,0,0,remove!=0);
 R420SharedTransfer ignored={.fd=-1};
 m->unmapping=1;
  int admitted=r405_vfs_host.shared(&q,R420_SHARED_UNMAP_BEGIN,&ignored)==SQLITE_OK;
  int retired=r420_proxy_retire_local(m);
  if(!admitted||!retired)return r420_proxy_shared_poison(f);
 q=r420_proxy_shared_request(f,0,0,0);
 if(r405_vfs_host.shared(&q,R420_SHARED_UNMAP_END,&ignored)!=SQLITE_OK)
  return r420_proxy_shared_poison(f);
 memset(m,0,sizeof(*m));m->fd=-1;return SQLITE_OK;
}
#endif
