/* Reuse the reviewed limiter/sealer/reserver unchanged; add bounded IPC wait. */
#define _GNU_SOURCE
#include <node_api.h>
#undef NAPI_MODULE
#define NAPI_MODULE(name, function)
#include "inspectionAddressSpace.node.c"
#undef NAPI_MODULE
#include <poll.h>
static napi_value wait_byte(napi_env env,napi_callback_info info){
  napi_value args[1];int fd;
  if(descriptor(env,info,&fd,args,1))return fail(env,"A24_WAIT_ARGUMENT");
  struct pollfd p={fd,POLLIN,0};int rc;
  do{rc=poll(&p,1,10000);}while(rc<0&&errno==EINTR);
  unsigned char c=0;
  if(rc!=1||read(fd,&c,1)!=1||c!=1)return fail(env,"A24_WAIT_REFUSED");
  napi_value v;napi_get_undefined(env,&v);return v;
}
static napi_value blocking(napi_env env,napi_callback_info info){
  napi_value args[1];int fd;if(descriptor(env,info,&fd,args,1))return fail(env,"A24_BLOCKING_ARGUMENT");
  int flags=fcntl(fd,F_GETFL);if(flags<0||fcntl(fd,F_SETFL,flags&~O_NONBLOCK))return fail(env,"A24_BLOCKING_REFUSED");
  napi_value v;napi_get_undefined(env,&v);return v;
}
NAPI_MODULE_INIT(){
  init(env,exports);
  napi_property_descriptor p[]={{"waitByte",0,wait_byte,0,0,0,napi_default,0},{"blocking",0,blocking,0,0,0,napi_default,0}};
  return napi_define_properties(env,exports,2,p)==napi_ok?exports:0;
}
