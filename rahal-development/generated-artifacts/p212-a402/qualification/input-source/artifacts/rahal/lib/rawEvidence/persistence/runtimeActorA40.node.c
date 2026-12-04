/* Server-side Linux addon; public N-API only. Pinned source reader and self-mm
 * observer primitives. Neither API grants R3/R5 admission or runtime closure.
 * No environment secrets, SQLite engine or process-wide configuration. */
#define _GNU_SOURCE
#include <node_api.h>
#include <pthread.h>
#include "inspectionBrokerA27.node.h"
#include "cowObserverA40.node.h"
#define SOURCE40_BYTES 1048576
#define SOURCE40_SLOTS 256
static pthread_mutex_t source_mutex40=PTHREAD_MUTEX_INITIALIZER;
static unsigned char source_bytes40[SOURCE40_BYTES];
static struct {int fd;uint64_t generation;} source_pins40[SOURCE40_SLOTS];
static unsigned source_count40;static uint64_t source_generation40;
static napi_env source_env40;
/* One native-owned root per N-API environment. A caller can request a root
 * pin, not replace it or manufacture a capability by reusing its FD number.
 * This closes root-FD reuse; it is NOT a frozen-manifest authority. */
static struct {int fd;uint64_t dev,ino,mount,generation;char path[4096];} root402={.fd=-1};
static R40Cow actor_cow40;static int cow_attempted40;
static napi_value error40(napi_env e,const char *message){
  napi_throw_error(e,NULL,message);return NULL;
}
static napi_value bind_root402(napi_env e,napi_callback_info info){
  napi_value args[1],out,value,capability;size_t count=1;int32_t fd;int owned=-1;
  if(napi_get_cb_info(e,info,&count,args,NULL,NULL)!=napi_ok||count!=1||
    napi_get_value_int32(e,args[0],&fd)!=napi_ok||fd<0)return error40(e,"A402_ROOT_ARGUMENT");
  pthread_mutex_lock(&source_mutex40);
  struct stat st;struct statx x={0};char path[80],canonical[4096];
  if(source_env40!=e||fstat(fd,&st)||!S_ISDIR(st.st_mode)||
    syscall(SYS_statx,fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
    !(x.stx_mask&STATX_MNT_ID))goto refused;
  snprintf(path,sizeof(path),"/proc/self/fd/%d",fd);
  ssize_t n=readlink(path,canonical,sizeof(canonical)-1);
  if(n<=0||n>=(ssize_t)sizeof(canonical)-1)goto refused;
  canonical[n]=0;
  if(canonical[0]!='/'||strstr(canonical," (deleted)"))goto refused;
  if(root402.fd>=0){
    if(root402.dev!=(uint64_t)st.st_dev||root402.ino!=(uint64_t)st.st_ino||
      root402.mount!=x.stx_mnt_id||strcmp(root402.path,canonical))goto refused;
  }else{
    if(source_generation40==UINT64_MAX||(owned=fcntl(fd,F_DUPFD_CLOEXEC,3))<0)goto refused;
    root402.fd=owned;owned=-1;root402.dev=st.st_dev;root402.ino=st.st_ino;
    root402.mount=x.stx_mnt_id;root402.generation=++source_generation40;
    memcpy(root402.path,canonical,(size_t)n+1);
  }
  if(napi_create_object(e,&out)!=napi_ok||
    napi_create_external(e,&root402,NULL,NULL,&capability)!=napi_ok||
    napi_create_string_utf8(e,root402.path,NAPI_AUTO_LENGTH,&value)!=napi_ok)goto refused;
  napi_property_descriptor props[]={
    {.utf8name="capability",.value=capability},
    {.utf8name="canonicalRoot",.value=value},
  };
  if(napi_define_properties(e,out,2,props)!=napi_ok)goto refused;
  pthread_mutex_unlock(&source_mutex40);return out;
refused:
  if(owned>=0)(void)close(owned);
  pthread_mutex_unlock(&source_mutex40);return error40(e,"A402_ROOT_IDENTITY_OR_ENV");
}
static int source_open40(int root,const char *relative){
  char path[4096];size_t n=strlen(relative);
  if(!n||n>=sizeof(path)||relative[0]=='/'||relative[n-1]=='/')return -1;
  memcpy(path,relative,n+1);
  int dir=fcntl(root,F_DUPFD_CLOEXEC,3);if(dir<0)return -1;
  char *part=path;
  for(unsigned depth=0;depth<64;depth++){
    char *slash=strchr(part,'/');if(slash)*slash=0;
    if(!*part||!strcmp(part,".")||!strcmp(part,"..")){close(dir);return -1;}
    int next=openat(dir,part,O_RDONLY|O_CLOEXEC|O_NOFOLLOW|O_NONBLOCK|(slash?O_DIRECTORY:0));
    if(close(dir)||next<0){if(next>=0)close(next);return -1;}
    if(!slash)return next;
    dir=next;part=slash+1;
  }close(dir);return -1;
}
static void cleanup40(void *unused){
  /* Environment cleanup is not a physical-release receipt. A failed close
   * is never retried on a possibly reused descriptor number. */
  pthread_mutex_lock(&source_mutex40);
  if(source_env40!=(napi_env)unused){pthread_mutex_unlock(&source_mutex40);return;}
  for(unsigned i=0;i<source_count40;i++)if(source_pins40[i].fd>=0){
    int fd=source_pins40[i].fd;source_pins40[i].fd=-1;(void)close(fd);
  }
  source_count40=0;source_env40=NULL;
  if(root402.fd>=0){int fd=root402.fd;root402.fd=-1;(void)close(fd);}
  memset(&root402,0,sizeof(root402));root402.fd=-1;
  if(cow_attempted40){
    int uffd=actor_cow40.uffd,pagemap=actor_cow40.pagemap;
    actor_cow40.uffd=actor_cow40.pagemap=-1;
    if(uffd>=0)(void)close(uffd);
    if(pagemap>=0)(void)close(pagemap);
    cow_attempted40=0;
  }
  pthread_mutex_unlock(&source_mutex40);
}
static napi_value read_source40(napi_env e,napi_callback_info info){
  napi_value args[3],out,bytes;size_t argc=3,n=0;void *capability=NULL;
  char path[4096],expected[65];
  if(napi_get_cb_info(e,info,&argc,args,NULL,NULL)!=napi_ok||argc!=3||
    napi_get_value_external(e,args[0],&capability)!=napi_ok||capability!=&root402||
    napi_get_value_string_utf8(e,args[1],path,sizeof(path),&n)!=napi_ok||!n||n>=sizeof(path)-1||strlen(path)!=n||
    napi_get_value_string_utf8(e,args[2],expected,sizeof(expected),&n)!=napi_ok||n!=64)
    return error40(e,"A40_SOURCE_ARGUMENT");
  pthread_mutex_lock(&source_mutex40);
  int fd=-1;const char *failure="A40_SOURCE_PIN_OR_BOUND";
  struct stat st,after;struct statx sx={0};char actual[65];
  struct stat root_stat;struct statx root_x={0};
  if(source_env40!=e||root402.fd<0||source_count40>=SOURCE40_SLOTS||source_generation40==UINT64_MAX||
    fstat(root402.fd,&root_stat)||(uint64_t)root_stat.st_dev!=root402.dev||
    (uint64_t)root_stat.st_ino!=root402.ino||
    syscall(SYS_statx,root402.fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&root_x)||
    !(root_x.stx_mask&STATX_MNT_ID)||root_x.stx_mnt_id!=root402.mount)goto refused;
  fd=source_open40(root402.fd,path);
  if(fd<0||fstat(fd,&st)||!S_ISREG(st.st_mode)||st.st_size<0||st.st_size>SOURCE40_BYTES||
    syscall(SYS_statx,fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_BASIC_STATS|STATX_MNT_ID,&sx)||
    !(sx.stx_mask&STATX_MNT_ID))goto refused;
  size_t at=0;unsigned retries=0;
  while(at<(size_t)st.st_size){
    ssize_t got=pread(fd,source_bytes40+at,(size_t)st.st_size-at,(off_t)at);
    if(got<0&&errno==EINTR&&retries++<8)continue;
    if(got<=0||(size_t)got>(size_t)st.st_size-at)goto refused;
    at+=(size_t)got;
  }
  A24Sha hash;a24sha_init(&hash);a24sha_update(&hash,source_bytes40,at);a24sha_final(&hash,actual);
  if(strcmp(actual,expected)||fstat(fd,&after)||after.st_dev!=st.st_dev||after.st_ino!=st.st_ino||
    after.st_size!=st.st_size||after.st_mtim.tv_sec!=st.st_mtim.tv_sec||after.st_mtim.tv_nsec!=st.st_mtim.tv_nsec||
    after.st_ctim.tv_sec!=st.st_ctim.tv_sec||after.st_ctim.tv_nsec!=st.st_ctim.tv_nsec)goto refused;
  /* The Buffer is copied from EXACTLY the bytes hashed, never a reopened
   * pathname. This copy is count/byte bounded, not a whole-engine heap cap. */
  if(napi_create_object(e,&out)!=napi_ok||
    napi_create_buffer_copy(e,at,source_bytes40,NULL,&bytes)!=napi_ok||
    napi_set_named_property(e,out,"bytes",bytes)!=napi_ok)goto refused;
  uint64_t generation=++source_generation40;
  struct {const char *name;uint64_t value;} fields[]={
    {"generation",generation},{"dev",st.st_dev},{"inode",st.st_ino},{"mount",sx.stx_mnt_id},{"size",at}};
  for(unsigned i=0;i<sizeof(fields)/sizeof(fields[0]);i++){
    napi_value value;
    if(napi_create_bigint_uint64(e,fields[i].value,&value)!=napi_ok||
      napi_set_named_property(e,out,fields[i].name,value)!=napi_ok)goto refused;
  }
  source_pins40[source_count40].fd=fd;source_pins40[source_count40++].generation=generation;
  pthread_mutex_unlock(&source_mutex40);return out;
refused:
  if(fd>=0)(void)close(fd);
  pthread_mutex_unlock(&source_mutex40);return error40(e,failure);
}
static napi_value prepare_cow40(napi_env e,napi_callback_info info){
  size_t argc=0;napi_value out,value;(void)info;
  (void)argc;
  pthread_mutex_lock(&source_mutex40);
  if(source_env40!=e||cow_attempted40){
    pthread_mutex_unlock(&source_mutex40);return error40(e,"A40_COW_ACTOR_OR_RETRY_REFUSED");
  }
  cow_attempted40=1;
  int ready=r40_cow_open(&actor_cow40,a27_start(getpid())),saved=errno;
  if(napi_create_object(e,&out)!=napi_ok)goto failed;
  if(napi_create_string_utf8(e,ready?"SELF_MM_FDS_READY":"UNSUPPORTED",NAPI_AUTO_LENGTH,&value)!=napi_ok||
    napi_set_named_property(e,out,"status",value)!=napi_ok)goto failed;
  struct {const char *name;int32_t value;} fields[]={
    {"actor",getpid()},{"uffd",actor_cow40.uffd},{"pagemap",actor_cow40.pagemap},{"errno",ready?0:saved}};
  for(unsigned i=0;i<sizeof(fields)/sizeof(fields[0]);i++)if(
    napi_create_int32(e,fields[i].value,&value)!=napi_ok||
    napi_set_named_property(e,out,fields[i].name,value)!=napi_ok)goto failed;
  /* Raw descriptors are for the existing private supervisor transport ONLY.
   * This is not a receiver pin, mapping range authorization or ready ACK. */
  pthread_mutex_unlock(&source_mutex40);return out;
failed:
  pthread_mutex_unlock(&source_mutex40);return error40(e,"A40_COW_RECEIPT_ALLOCATION");
}
NAPI_MODULE_INIT(){
  pthread_mutex_lock(&source_mutex40);
  if(source_env40){pthread_mutex_unlock(&source_mutex40);return error40(env,"A40_MULTIPLE_NATIVE_LOADER_ENVS_REFUSED");}
  source_env40=env;pthread_mutex_unlock(&source_mutex40);
  napi_property_descriptor props[]={{.utf8name="readPinnedSource40",.method=read_source40},
    {.utf8name="prepareCowObserver40",.method=prepare_cow40},
    {.utf8name="bindSourceRoot402",.method=bind_root402}};
  if(napi_define_properties(env,exports,3,props)!=napi_ok||
    napi_add_env_cleanup_hook(env,cleanup40,env)!=napi_ok){cleanup40(env);return NULL;}
  return exports;
}
