/* Private Linux worker support; no SQLite library. The 256 MiB headroom is the
 * A23 engineering ceiling, not a repository reservation. Never load in app. */
#define _GNU_SOURCE
#include <node_api.h>
#include <sys/resource.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <sys/statvfs.h>
#include <sys/vfs.h>
#include <fcntl.h>
#include <unistd.h>
#include <stdint.h>
#include <stdlib.h>
#include <stdio.h>
#include <string.h>
#include <errno.h>
#include <limits.h>
static uint64_t installed=0;
static void *oom_fixture=0;
static const uint64_t headroom=268435456;
static napi_value fail(napi_env e,const char *s){napi_throw_error(e,0,s);return 0;}
static int pages(uint64_t *bytes) {
  int fd=open("/proc/self/statm",O_RDONLY|O_CLOEXEC);char b[256];if(fd<0)return -1;
  ssize_t n=read(fd,b,sizeof(b)-1);close(fd);if(n<=0)return -1;b[n]=0;
  errno=0;unsigned long long p=strtoull(b,0,10);long z=sysconf(_SC_PAGESIZE);
  if(errno||z<=0||p>UINT64_MAX/(uint64_t)z)return -1;
  *bytes=p*(uint64_t)z;return 0;
}
static napi_value object(napi_env e){napi_value o;napi_create_object(e,&o);return o;}
static void num(napi_env e,napi_value o,const char*k,uint64_t n){napi_value v;napi_create_bigint_uint64(e,n,&v);napi_set_named_property(e,o,k,v);}
static void bit(napi_env e,napi_value o,const char*k,int b){napi_value v;napi_get_boolean(e,b!=0,&v);napi_set_named_property(e,o,k,v);}
static napi_value install(napi_env e,napi_callback_info info){
  (void)info;uint64_t baseline,after;struct rlimit old,got;
  if(installed||pages(&baseline)||getrlimit(RLIMIT_AS,&old)||baseline>UINT64_MAX-headroom)
    return fail(e,"A23_AS_BASELINE");
  uint64_t ceiling=baseline+headroom;
  if((old.rlim_max!=RLIM_INFINITY&&old.rlim_max<ceiling)||
     (old.rlim_cur!=RLIM_INFINITY&&old.rlim_cur<ceiling))return fail(e,"A23_AS_INHERITED_CEILING");
  struct rlimit next={(rlim_t)ceiling,(rlim_t)ceiling};
  if((uint64_t)next.rlim_max!=ceiling||setrlimit(RLIMIT_AS,&next)||getrlimit(RLIMIT_AS,&got)||
     got.rlim_cur!=next.rlim_cur||got.rlim_max!=next.rlim_max||pages(&after)||after>ceiling)
    return fail(e,"A23_AS_READBACK");
  installed=ceiling;
  napi_value o=object(e);num(e,o,"baseline",baseline);num(e,o,"headroom",headroom);
  num(e,o,"ceiling",ceiling);num(e,o,"soft",got.rlim_cur);num(e,o,"hard",got.rlim_max);num(e,o,"after",after);
  return o;
}
static napi_value probe(napi_env e,napi_callback_info info){
  (void)info;struct rlimit lim;uint64_t current;
  long page=sysconf(_SC_PAGESIZE);
  if(!installed||getrlimit(RLIMIT_AS,&lim)||lim.rlim_cur!=installed||lim.rlim_max!=installed||
    page<=0||pages(&current)||current>=installed)return fail(e,"A23_PROBE_NO_CEILING");
  /* No N-API/JS allocation while the exact mmap consumes all remaining VAS. */
  size_t remaining=(size_t)((installed-current)/(uint64_t)page)*(size_t)page;
  if(remaining<(size_t)page*8)return fail(e,"A23_PROBE_INSUFFICIENT_HEADROOM");
  void *within=mmap(0,(size_t)page,PROT_READ|PROT_WRITE,MAP_PRIVATE|MAP_ANONYMOUS,-1,0);
  if(within==MAP_FAILED)return fail(e,"A23_PROBE_WITHIN");
  ((volatile unsigned char*)within)[0]=1;munmap(within,(size_t)page);
  void *exact=mmap(0,remaining,PROT_READ|PROT_WRITE,MAP_PRIVATE|MAP_ANONYMOUS,-1,0);
  if(exact==MAP_FAILED)return fail(e,"A23_PROBE_EXACT");
  errno=0;void *over=mmap(0,(size_t)page,PROT_READ|PROT_WRITE,MAP_PRIVATE|MAP_ANONYMOUS,-1,0);
  int mmap_errno=errno,mmap_rejected=over==MAP_FAILED&&mmap_errno==ENOMEM;
  if(over!=MAP_FAILED)munmap(over,(size_t)page);
  munmap(exact,remaining);
  void *one=mmap(0,(size_t)page,PROT_READ|PROT_WRITE,MAP_PRIVATE|MAP_ANONYMOUS,-1,0);
  if(one==MAP_FAILED)return fail(e,"A23_PROBE_MREMAP_SETUP");
  uint64_t with_one;if(pages(&with_one)||with_one>=installed){munmap(one,(size_t)page);return fail(e,"A23_PROBE_STATM");}
  size_t growth=(size_t)((installed-with_one)/(uint64_t)page)*(size_t)page;
  size_t wanted=(size_t)page+growth+(size_t)page;
  errno=0;void *moved=mremap(one,(size_t)page,wanted,MREMAP_MAYMOVE);
  int remap_errno=errno,remap_rejected=moved==MAP_FAILED&&remap_errno==ENOMEM;
  if(moved==MAP_FAILED)munmap(one,(size_t)page);else munmap(moved,wanted);
  void *small=malloc((size_t)page);if(!small)return fail(e,"A23_PROBE_MALLOC_WITHIN");
  ((volatile unsigned char*)small)[0]=7;free(small);
  uint64_t malloc_current;if(pages(&malloc_current)||malloc_current>=installed)return fail(e,"A23_PROBE_MALLOC_STATM");
  size_t malloc_request=(size_t)(installed-malloc_current)+(size_t)page;
  errno=0;void *large=malloc(malloc_request);
  int malloc_errno=errno,malloc_rejected=large==0&&malloc_errno==ENOMEM;
  free(large);
  if(!mmap_rejected||!remap_rejected||!malloc_rejected)return fail(e,"A23_PROBE_BOUNDARY_NOT_PROVED");
  napi_value o=object(e);num(e,o,"exactRemainingBytes",remaining);num(e,o,"onePageOverBytes",(uint64_t)page);
  num(e,o,"mmapErrno",(uint64_t)mmap_errno);num(e,o,"mremapErrno",(uint64_t)remap_errno);
  num(e,o,"mallocRequest",malloc_request);num(e,o,"mallocErrno",(uint64_t)malloc_errno);
  bit(e,o,"exactMmap",1);bit(e,o,"withinMmap",1);bit(e,o,"withinMalloc",1);
  bit(e,o,"recoverableENOMEM",1);bit(e,o,"alive",1);return o;
}
static int descriptor(napi_env e,napi_callback_info i,int *fd,napi_value *arg,size_t count){
  size_t n=count;if(napi_get_cb_info(e,i,&n,arg,0,0)!=napi_ok||n!=count||
    napi_get_value_int32(e,arg[0],fd)!=napi_ok||*fd<0)return -1;
  return 0;
}
static napi_value seal(napi_env e,napi_callback_info i){
  napi_value a[1];int src;if(descriptor(e,i,&src,a,1))return fail(e,"A23_SEAL_FD");
  struct stat before,after;if(fstat(src,&before)||!S_ISREG(before.st_mode)||before.st_size<=0)return fail(e,"A23_SEAL_FILE");
  int fd=memfd_create("rahal-a23-sealed",MFD_ALLOW_SEALING|MFD_CLOEXEC);if(fd<0)return fail(e,"A23_MEMFD_UNAVAILABLE");
  char b[65536];off_t offset=0;
  while(offset<before.st_size){
    size_t count=(uint64_t)(before.st_size-offset)>sizeof(b)?sizeof(b):(size_t)(before.st_size-offset);
    ssize_t n=pread(src,b,count,offset);if(n<=0){close(fd);return fail(e,"A23_SEAL_READ");}
    ssize_t done=0;while(done<n){ssize_t w=write(fd,b+done,(size_t)(n-done));if(w<=0){close(fd);return fail(e,"A23_SEAL_WRITE");}done+=w;}offset+=n;
  }
  int seals=F_SEAL_WRITE|F_SEAL_GROW|F_SEAL_SHRINK|F_SEAL_SEAL;
  if(fstat(src,&after)||before.st_dev!=after.st_dev||before.st_ino!=after.st_ino||
    before.st_size!=after.st_size||before.st_mtim.tv_sec!=after.st_mtim.tv_sec||
    before.st_mtim.tv_nsec!=after.st_mtim.tv_nsec||before.st_ctim.tv_sec!=after.st_ctim.tv_sec||
    before.st_ctim.tv_nsec!=after.st_ctim.tv_nsec||fchmod(fd,0500)||fcntl(fd,F_ADD_SEALS,seals)||
    (fcntl(fd,F_GET_SEALS)&seals)!=seals){close(fd);return fail(e,"A23_SEAL_VERIFY");}
  napi_value result;napi_create_int32(e,fd,&result);return result;
}
static napi_value sealed(napi_env e,napi_callback_info i){
  napi_value a[1],v;int fd;if(descriptor(e,i,&fd,a,1))return fail(e,"A23_SEAL_FD");
  int all=F_SEAL_WRITE|F_SEAL_GROW|F_SEAL_SHRINK|F_SEAL_SEAL;
  int actual=fcntl(fd,F_GET_SEALS);napi_get_boolean(e,actual>=0&&(actual&all)==all,&v);return v;
}
static napi_value reserve(napi_env e,napi_callback_info i){
  napi_value a[2];int fd;uint64_t extent;bool lossless=0;
  if(descriptor(e,i,&fd,a,2)||napi_get_value_bigint_uint64(e,a[1],&extent,&lossless)!=napi_ok||!lossless||
    extent>INT64_MAX)return fail(e,"A23_RESERVE_ARGUMENT");
  struct stat st,before;struct statvfs fs;struct statfs backing,after_backing;
  if(fstat(fd,&st)||!S_ISREG(st.st_mode)||st.st_size!=0||st.st_nlink!=1||
    fstatvfs(fd,&fs)||fstatfs(fd,&backing)||!fs.f_frsize||(fs.f_flag&ST_RDONLY)||
    extent/(uint64_t)fs.f_frsize+(extent%(uint64_t)fs.f_frsize!=0)>fs.f_bavail)
    return fail(e,"A23_RESERVE_ENVELOPE");
  before=st;
  int rc=extent?posix_fallocate(fd,0,(off_t)extent):0;
  if(rc||fstat(fd,&st)||fstatfs(fd,&after_backing)||st.st_dev!=before.st_dev||
    st.st_ino!=before.st_ino||st.st_uid!=before.st_uid||st.st_gid!=before.st_gid||
    st.st_mode!=before.st_mode||st.st_nlink!=1||after_backing.f_type!=backing.f_type||
    (uint64_t)st.st_size!=extent||
    (extent&&((uint64_t)st.st_blocks>UINT64_MAX/512||(uint64_t)st.st_blocks*512<extent)))
    return fail(e,"A23_RESERVE_FAILED");
  napi_value o=object(e);num(e,o,"extent",extent);num(e,o,"blocks",st.st_blocks);
  num(e,o,"device",st.st_dev);num(e,o,"inode",st.st_ino);
  num(e,o,"fsMagic",(uint64_t)backing.f_type);num(e,o,"fragmentBytes",fs.f_frsize);
  /* Per-file allocated blocks do not establish quota/CoW/overlay reservation
   * semantics, filesystem metadata capacity or the whole-engine obligation. */
  napi_value status;napi_create_string_utf8(e,"NOT_RESERVED",NAPI_AUTO_LENGTH,&status);
  napi_set_named_property(e,o,"capacityStatus",status);return o;
}
/* Explicit disposable cgroup probe only: reserve VAS before AS installation,
 * then commit existing pages under both ceilings. Never used by inspection. */
static napi_value prepare_oom(napi_env e,napi_callback_info i){
  (void)i;if(installed||oom_fixture)return fail(e,"A23_OOM_FIXTURE_ORDER");
  oom_fixture=mmap(0,1073741824,PROT_READ|PROT_WRITE,MAP_PRIVATE|MAP_ANONYMOUS|MAP_NORESERVE,-1,0);
  if(oom_fixture==MAP_FAILED){oom_fixture=0;return fail(e,"A23_OOM_FIXTURE_MAP");}
  napi_value v;napi_get_undefined(e,&v);return v;
}
static napi_value touch_oom(napi_env e,napi_callback_info i){
  (void)i;if(!installed||!oom_fixture)return fail(e,"A23_OOM_FIXTURE_ORDER");
  for(size_t n=0;n<1073741824;n+=4096)((volatile unsigned char*)oom_fixture)[n]=1;
  return fail(e,"A23_OOM_FIXTURE_NOT_CONTAINED");
}
static napi_value init(napi_env e,napi_value exports){
  napi_property_descriptor p[]={
    {"install",0,install,0,0,0,napi_default,0},{"probe",0,probe,0,0,0,napi_default,0},
    {"seal",0,seal,0,0,0,napi_default,0},{"reserve",0,reserve,0,0,0,napi_default,0},
    {"sealed",0,sealed,0,0,0,napi_default,0},
    {"prepareOomFixture",0,prepare_oom,0,0,0,napi_default,0},
    {"touchOomFixture",0,touch_oom,0,0,0,napi_default,0},
  };
  napi_define_properties(e,exports,7,p);return exports;
}
NAPI_MODULE(inspection_address_space,init)
