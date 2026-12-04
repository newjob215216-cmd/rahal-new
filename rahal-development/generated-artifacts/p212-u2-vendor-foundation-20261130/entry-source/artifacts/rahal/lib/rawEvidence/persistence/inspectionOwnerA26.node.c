/* Bounded ACTUAL Node owner support, not a replacement source copier. */
#define _GNU_SOURCE
#include <node_api.h>
#undef NAPI_MODULE
#define NAPI_MODULE(name,function)
#include "inspectionAddressSpace.node.c"
#undef NAPI_MODULE
#include "loadedImageA415.node.h"
static int control(const char *dir,const char *name,uint64_t value){
  char path[4096],b[64];int n=snprintf(path,sizeof(path),"%s/%s",dir,name);
  if(n<=0||(size_t)n>=sizeof(path))return -1;
  int fd=open(path,O_WRONLY|O_CLOEXEC|O_NOFOLLOW);if(fd<0)return -1;
  n=snprintf(b,sizeof(b),"%llu",(unsigned long long)value);
  int rc=write(fd,b,(size_t)n)!=n;close(fd);if(rc)return -1;
  fd=open(path,O_RDONLY|O_CLOEXEC|O_NOFOLLOW);if(fd<0)return -1;
  ssize_t got=read(fd,b,sizeof(b)-1);close(fd);if(got<0)return -1;b[got]=0;
  return strtoull(b,NULL,10)==value?0:-1;
}
static napi_value bound(napi_env env,napi_callback_info info){
  napi_value args[2];size_t count=2,n;char owner[4096],root[4096];
  if(napi_get_cb_info(env,info,&count,args,NULL,NULL)!=napi_ok||count!=2||
    napi_get_value_string_utf8(env,args[0],owner,sizeof(owner),&n)!=napi_ok||n>=sizeof(owner)-1||
    napi_get_value_string_utf8(env,args[1],root,sizeof(root),&n)!=napi_ok||n>=sizeof(root)-1)return fail(env,"A26_GROUP_ARGUMENT");
  char path[4096],b[128];if(snprintf(path,sizeof(path),"%s/memory.current",owner)>=(int)sizeof(path))return fail(env,"A26_PATH");
  int fd=open(path,O_RDONLY|O_CLOEXEC);if(fd<0)return fail(env,"A26_BASELINE");
  ssize_t got=read(fd,b,sizeof(b)-1);close(fd);if(got<=0)return fail(env,"A26_BASELINE");b[got]=0;
  uint64_t baseline=strtoull(b,NULL,10);
  /* Conservative finite envelopes, not a complete reservation certificate:
   * 16 possible thread stacks, 64M old + 16M young heap, 4M source + 8M
   * Scratch cache, 4M bounded IPC/copy/hash buffers, 16M kernel allowance. */
  uint64_t margin=16ULL*8388608+80ULL*1048576+12ULL*1048576+4ULL*1048576+16ULL*1048576;
  uint64_t memory=(baseline+margin+4095)&~4095ULL;
  if(control(owner,"memory.max",memory)||control(owner,"memory.swap.max",0)||
    control(owner,"pids.max",16)||control(root,"memory.max",805306368ULL+memory+33554432ULL+16777216ULL))return fail(env,"A26_GROUP_READBACK");
  struct rlimit fds={96,96},stack={8388608,8388608};
  if(setrlimit(RLIMIT_NOFILE,&fds)||setrlimit(RLIMIT_STACK,&stack))return fail(env,"A26_OWNER_LIMITS");
  napi_value address=install(env,info);if(!address)return 0;
  napi_value o=object(env);num(env,o,"coldChargedBytes",baseline);num(env,o,"memoryMargin",margin);num(env,o,"memoryMax",memory);
  num(env,o,"rootMax",805306368ULL+memory+33554432ULL+16777216ULL);
  num(env,o,"fdMax",96);num(env,o,"stackMax",8388608);napi_set_named_property(env,o,"address",address);
  return o;
}
static napi_value exact_as(napi_env env,napi_callback_info info){
  (void)info;struct rlimit lim;uint64_t at;
  if(!installed||getrlimit(RLIMIT_AS,&lim)||pages(&at)||at>=lim.rlim_cur)return fail(env,"A26_OWNER_AS_PROBE_BASELINE");
  size_t remaining=(size_t)((lim.rlim_cur-at)&~4095ULL);
  void *exact=mmap(NULL,remaining,PROT_NONE,MAP_PRIVATE|MAP_ANONYMOUS,-1,0);
  if(exact==MAP_FAILED)return fail(env,"A26_OWNER_AS_PROBE_EXACT");
  errno=0;void *over=mmap(NULL,4096,PROT_NONE,MAP_PRIVATE|MAP_ANONYMOUS,-1,0);
  int denied=over==MAP_FAILED&&errno==ENOMEM;
  if(over!=MAP_FAILED)munmap(over,4096);
  munmap(exact,remaining);
  napi_value o=object(env);num(env,o,"remaining",remaining);bit(env,o,"exactMmap",1);bit(env,o,"onePageOverENOMEM",denied);
  if(!denied)return fail(env,"A26_OWNER_AS_OVER_NOT_DENIED");
  return o;
}
NAPI_MODULE_INIT(){
  if(!r415_loaded_image((const void *)NAPI_MODULE_INITIALIZER))
    return fail(env,"A416_OWNER_SUPPORT_BACKING_NOT_PINNED");
  init(env,exports);
  napi_property_descriptor p[]={{"bound",0,bound,0,0,0,napi_default,0},{"exactAS",0,exact_as,0,0,0,napi_default,0}};
  return napi_define_properties(env,exports,2,p)==napi_ok?exports:0;
}
