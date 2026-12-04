/* Native policy/transport around the unchanged retained lease implementation.
 * Preloaded into the actual Owner, then loaded as its N-API lease helper.
 * The A24 copier and inspection implementation are not copied or replaced. */
#define _GNU_SOURCE
#include <node_api.h>
#include <dlfcn.h>
#include <stdarg.h>
#include "inspectionBrokerA27.node.h"
#include "namespaceOperationA402.node.h"
static napi_status a27_properties(napi_env,napi_value,size_t,const napi_property_descriptor*);
static napi_status a27_exclusive(napi_env,napi_value,bool*);
#define napi_define_properties a27_properties
#define napi_get_value_bool a27_exclusive
#define RAHAL_A24
#include "storeLease.node.c"
#undef napi_define_properties
#undef napi_get_value_bool
static lease *active=NULL;
static int channel=-1,inside=0,lost=0,transferred[3]={0},scratch_sent=0,main_sent=0,wal_sent=0;
static char source_root[4096];
static int scratch_parent30=-1;
static char scratch_path30[4096];
static char cleanup_refusal30[64];
static _Thread_local int created_fd402=-1;
static _Thread_local R402Operation created_operation402;
static int exchange(A27Message *message,const int *fds,unsigned count){
  if(lost)return -1;
  A27Message reply;int received[3];unsigned n=0,interruptions=0;
  message->magic=A27_MAGIC;
  int64_t now=a27_now_ms(),deadline=now+15000;
  int sent=-1,got=-2,send_error=0,receive_error=0;
  if(now<0){lost=1;return -1;}
  for(;;){
    if(a27_ready_until(channel,POLLOUT,deadline,&interruptions)){send_error=errno;break;}
    sent=a27_send_mode(channel,message,fds,count,MSG_DONTWAIT);send_error=errno;
    if(!sent)break;
    if(errno!=EINTR&&errno!=EAGAIN&&errno!=EWOULDBLOCK)break;
    if(errno==EINTR)interruptions++;
  }
  if(!sent)for(;;){
    if(a27_ready_until(channel,POLLIN,deadline,&interruptions)){receive_error=errno;got=-1;break;}
    got=a27_recv_mode(channel,&reply,received,&n,MSG_DONTWAIT);receive_error=errno;
    if(got>=0)break;
    if(errno!=EINTR&&errno!=EAGAIN&&errno!=EWOULDBLOCK)break;
    if(errno==EINTR)interruptions++;
  }
   if(!sent&&!got&&(reply.type==A30_SCRATCH_CLEAN||reply.type==A39_ENGINE_REFUSED)&&
      !n&&memchr(reply.phase,0,sizeof(reply.phase))&&!cleanup_refusal30[0])
     snprintf(cleanup_refusal30,sizeof(cleanup_refusal30),"%s",reply.phase);
   if(!sent&&!got&&reply.type==A27_ACK&&message->type==A402_NATIVE_CREATE&&n==1&&
     created_fd402<0&&reply.index==message->index&&reply.offset34&&
     memchr(reply.path,0,sizeof(reply.path))&&!strcmp(reply.path,message->path)&&
     r402_operation_read(&reply,&created_operation402)&&created_operation402.epoch==message->rootIno&&
     created_operation402.category==message->index&&created_operation402.sourceToken==message->offset34){
     struct stat st;
     if(!fstat(received[0],&st)&&S_ISREG(st.st_mode)&&st.st_nlink==1&&st.st_uid==geteuid()&&
       st.st_size==0&&(uint64_t)st.st_dev==reply.rootDev&&(uint64_t)st.st_ino==reply.rootIno){
       created_fd402=received[0];return 0;
     }
   }
   if(sent||got||reply.type!=A27_ACK||n){
    if(!got)for(unsigned k=0;k<n;k++)if(received[k]>=0)(void)close(received[k]);
    struct stat fd;memset(&fd,0,sizeof(fd));int kind=0;socklen_t length=sizeof(kind);
    int type_result=getsockopt(channel,SOL_SOCKET,SO_TYPE,&kind,&length);fstat(channel,&fd);
    dprintf(2,"{\"event\":\"native-exchange-failed\",\"owner\":%ld,\"messageType\":%u,\"channel\":%d,\"sendResult\":%d,\"sendErrno\":%d,\"recvResult\":%d,\"recvErrno\":%d,\"socketTypeResult\":%d,\"socketType\":%d,\"fdFlags\":%d,\"device\":%llu,\"inode\":%llu}\n",
      (long)getpid(),message->type,channel,sent,send_error,got,receive_error,type_result,kind,fcntl(channel,F_GETFL),
      (unsigned long long)fd.st_dev,(unsigned long long)fd.st_ino);
    lost=1;return -1;
  }
  if(interruptions)dprintf(2,"{\"event\":\"native-exchange-retried\",\"owner\":%ld,\"messageType\":%u,\"interruptions\":%u,\"absoluteBudgetMs\":15000}\n",
    (long)getpid(),message->type,interruptions);
  return 0;
}
static int phase(const char *name){
  A27Message m={.type=A27_PHASE};snprintf(m.phase,sizeof(m.phase),"%s",name);return exchange(&m,NULL,0);
}
/* Only the active private inspection may create/clean its single Scratch.
 * No caller-supplied object inventory or arbitrary cleanup pathname. */
static napi_value scratch_create30(napi_env e,napi_callback_info i){
  (void)i;
  if(!active||lost||scratch_sent||scratch_parent30>=0)return fail(e,"A30_SCRATCH_CREATE_STATE");
  /* Native Guardian aggregate reservation precedes directory/file creation.
   * No JS-provided capacity, plan or Boolean is accepted by this request. */
  A27Message admission={.type=A39_ENGINE_ADMIT,.owner=getpid()};
  if(exchange(&admission,NULL,0))
    return fail(e,cleanup_refusal30[0]?cleanup_refusal30:"A39_ENGINE_RESERVATION_REFUSED");
  const char *stage=getenv("TMPDIR");
  if(!stage)return fail(e,"A30_SCRATCH_PARENT");
  scratch_parent30=open(stage,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);
  char name[96];snprintf(name,sizeof(name),"rahal-v2-stage-%ld-native",(long)getpid());
  if(scratch_parent30<0||mkdirat(scratch_parent30,name,0700)||
    snprintf(scratch_path30,sizeof(scratch_path30),"%s/%s",stage,name)>=(int)sizeof(scratch_path30))
    return fail(e,"A30_SCRATCH_CREATE");
  int fd=openat(scratch_parent30,name,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
  A27Message m={.type=A30_SCRATCH_CREATE,.owner=getpid(),.originalFd=(unsigned)fd,.index=(unsigned)scratch_parent30};
  snprintf(m.path,sizeof(m.path),"%s",name);
  int fds[]={scratch_parent30,fd};
  int bad=fd<0||exchange(&m,fds,2);if(fd>=0)close(fd);
  if(bad)return fail(e,"A30_SCRATCH_REGISTRY_REFUSED");
  scratch_sent=1;
  napi_value v;if(napi_create_string_utf8(e,scratch_path30,NAPI_AUTO_LENGTH,&v)!=napi_ok)return NULL;
  return v;
}
static napi_value scratch_clean30(napi_env e,napi_callback_info i){
  (void)i;
  if(!active||lost||!scratch_sent)return fail(e,"A30_CLEANUP_STATE");
  A27Message m={.type=A30_SCRATCH_CLEAN};
  if(exchange(&m,NULL,0))return fail(e,cleanup_refusal30[0]?cleanup_refusal30:"A30_CLEANUP_REFUSED");
  if(scratch_parent30>=0){close(scratch_parent30);scratch_parent30=-1;}
  napi_value v;napi_get_undefined(e,&v);return v;
}
static napi_status a27_exclusive(napi_env e,napi_value v,bool *b){
  napi_status s=napi_get_value_bool(e,v,b);
  if(s==napi_ok)*b=true; /* write-capable retained reader/checkpoint must be EXCLUSIVE before SQLite open */
  return s;
}
static int marker_present(const char *path){
  int root=open(path,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);if(root<0)return 1;
  struct stat s;int result=!fstatat(root,A27_MARKER,&s,AT_SYMLINK_NOFOLLOW)||errno!=ENOENT;close(root);return result;
}
static napi_value guarded_acquire(napi_env e,napi_callback_info i){
  napi_value args[7];size_t n=7,length;char path[4096];
  if(napi_get_cb_info(e,i,&n,args,NULL,NULL)!=napi_ok||n!=7||
    napi_get_value_string_utf8(e,args[0],path,sizeof(path),&length)!=napi_ok||length>=sizeof(path)-1)return fail(e,"LEASE_ARGUMENT");
  if(marker_present(path))return fail(e,"A27_QUARANTINED");
  napi_value value=acquire(e,i);if(!value)return NULL;
  lease *l=NULL;if(napi_get_value_external(e,value,(void**)&l)!=napi_ok||!l)return fail(e,"A27_HANDLE");
  if(marker_present(path))return fail(e,"A27_QUARANTINED"); /* retained lock intentionally stays held */
  const char *enabled=getenv("RAHAL_A27_INSPECT");
  if(!enabled||strcmp(enabled,"1"))return value;
  if(active)return fail(e,"A27_SESSION_ALREADY_ACTIVE");
  const char *socket=getenv("RAHAL_A27_SOCKET"),*stage=getenv("TMPDIR"),*run=getenv("RAHAL_A27_ROOT");
  if(!socket||!stage||!run)return fail(e,"A27_BROKER_REQUIRED");
  channel=atoi(socket);active=l;snprintf(source_root,sizeof(source_root),"%s",l->path);
  struct timeval timeout={15,0};setsockopt(channel,SOL_SOCKET,SO_RCVTIMEO,&timeout,sizeof(timeout));
  A27Marker marker={.magic=A27_MAGIC,.version=1,.owner=getpid(),.broker=getppid(),
    .ownerStart=a27_start(getpid()),.brokerStart=a27_start(getppid())};
  struct stat root;if(fstat(l->root,&root))return fail(e,"A27_ROOT");
  marker.rootDev=root.st_dev;marker.rootIno=root.st_ino;
  struct stat locked;if(fstat(l->lock,&locked))return fail(e,"A27_LOCK");
  marker.lockDev=locked.st_dev;marker.lockIno=locked.st_ino;
  snprintf(marker.source,sizeof(marker.source),"%s",path);snprintf(marker.stage,sizeof(marker.stage),"%s",stage);snprintf(marker.run,sizeof(marker.run),"%s",run);
  int marked=a27_marker(l->root,&marker);
  if(marked)return fail(e,"A27_DURABLE_MARKER");
  A27Message m={.type=A27_HELLO,.originalFd=(unsigned)l->lock,.owner=getpid(),.rootDev=root.st_dev,.rootIno=root.st_ino};
  snprintf(m.path,sizeof(m.path),"%s",path);snprintf(m.stage,sizeof(m.stage),"%s",stage);
  int fds[]={l->lock,l->root};
  if(exchange(&m,fds,2))return fail(e,"A27_COLD_BROKER_REFUSED");
  return value;
}
static napi_value guarded_verify(napi_env e,napi_callback_info i){
  napi_value value=verify(e,i);if(!value)return NULL;
  if(active&&handle(e,i)==active){A27Message m={.type=A27_VERIFY};if(exchange(&m,NULL,0))return fail(e,"A27_GUARDIAN_AUTHORITY_LOST");}
  return value;
}
static napi_value guarded_duplicate(napi_env e,napi_callback_info i){
  if(active&&handle(e,i)==active&&phase("after-copy"))return fail(e,"A27_GUARDIAN_AUTHORITY_LOST");
  return duplicate(e,i);
}
static napi_value guarded_release(napi_env e,napi_callback_info i){
  if(active&&handle(e,i)==active){
    A27Message m={.type=A27_FINAL};
    if(exchange(&m,NULL,0))return fail(e,"A27_INDEPENDENT_CLEANUP_UNPROVED");
    active=NULL;
  }return release(e,i);
}
static napi_status a27_properties(napi_env e,napi_value exports,size_t n,const napi_property_descriptor *in){
  if(n>8)return napi_invalid_arg;
  napi_property_descriptor p[10];memcpy(p,in,n*sizeof(*p));
  for(size_t k=0;k<n;k++){
    if(!strcmp(p[k].utf8name,"acquire"))p[k].method=guarded_acquire;
    if(!strcmp(p[k].utf8name,"verify"))p[k].method=guarded_verify;
    if(!strcmp(p[k].utf8name,"release"))p[k].method=guarded_release;
    if(!strcmp(p[k].utf8name,"duplicate"))p[k].method=guarded_duplicate;
  }
  p[n++]=(napi_property_descriptor){.utf8name="scratchCreate30",.method=scratch_create30};
  p[n++]=(napi_property_descriptor){.utf8name="scratchClean30",.method=scratch_clean30};
  return napi_define_properties(e,exports,n,p);
}
static struct {dev_t dev;ino_t ino;R402Operation operation;} copy_objects35[4];
static char copy_root35[4096];
static void remember_copy35(int fd){
  if(strcmp(copy_root35,scratch_path30)){
    memset(copy_objects35,0,sizeof(copy_objects35));
    snprintf(copy_root35,sizeof(copy_root35),"%s",scratch_path30);
  }
  struct stat st;if(fstat(fd,&st)){lost=1;return;}
  for(unsigned k=0;k<4;k++){
    if(copy_objects35[k].ino==st.st_ino&&copy_objects35[k].dev==st.st_dev)return;
    if(!copy_objects35[k].ino){
      if(created_operation402.dev!=(uint64_t)st.st_dev||created_operation402.ino!=(uint64_t)st.st_ino||
        created_operation402.epoch!=a27_start(getpid())){lost=1;return;}
      copy_objects35[k].dev=st.st_dev;copy_objects35[k].ino=st.st_ino;
      copy_objects35[k].operation=created_operation402;memset(&created_operation402,0,sizeof(created_operation402));return;
    }
  }
  lost=1;
}
static void opened(int fd,const char *path,int flags){
  if(inside||lost||!active||fd<0)return;
  inside=1;
  for(unsigned n=0;n<3;n++){
    char wanted[8192];snprintf(wanted,sizeof(wanted),"%s/%s",source_root,a27_names[n]);
    if(!strcmp(path,wanted)&&!transferred[n]){
      A27Message m={.type=A27_SOURCE,.index=n,.originalFd=(unsigned)fd};
      if(exchange(&m,&fd,1)){inside=0;return;}
      transferred[n]=1;
    }
  }
  size_t prefix=strlen(scratch_path30);
  if(scratch_sent&&prefix&&!strncmp(path,scratch_path30,prefix)&&path[prefix]=='/'&&(flags&O_CREAT)){
    A27Message m={.type=A30_SCRATCH_FILE,.owner=getpid(),.originalFd=(unsigned)fd,.index=(unsigned)flags};
    snprintf(m.path,sizeof(m.path),"%s",path+prefix+1);
    if((flags&(O_CREAT|O_EXCL))!=(O_CREAT|O_EXCL)||exchange(&m,&fd,1))lost=1;
    else remember_copy35(fd);
  }
  inside=0;
}
/* Path inspection only SELECTS a request/refusal. It never issues capacity.
 * This closes the previous post-open-only creation window for this retained
 * copier path. Direct syscalls and other actors still require the tracer/VFS
 * authority; this interposer is not advertised as their accounting boundary. */
static int create_preflight40(const char *path,int flags){
  if(inside||!active||!(flags&O_CREAT))return -2;
  size_t prefix=strlen(scratch_path30);
  if(!scratch_sent||!prefix||strncmp(path,scratch_path30,prefix)||path[prefix]!='/')return -2;
  if(lost){errno=EIO;return -1;}
  int category=-1;
  for(unsigned i=0;i<3;i++)if(!strcmp(path+prefix+1,a27_names[i]))category=(int)i;
  if(category<0||(flags&(O_ACCMODE|O_CREAT|O_EXCL))!=(O_RDWR|O_CREAT|O_EXCL)||
    ((unsigned)flags&~(unsigned)(O_RDWR|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC|O_LARGEFILE))){
    errno=ENOTSUP;return -1;
  }
  A27Message m={.type=A402_NATIVE_CREATE,.owner=getpid(),.index=(unsigned)category,
    .originalFd=(unsigned)flags,.rootIno=a27_start(getpid()),
    .offset34=UINT64_C(0x4134300000000000)+(unsigned)category+1};
  if(snprintf(m.path,sizeof(m.path),"%s",path+prefix+1)>=(int)sizeof(m.path)){errno=ENAMETOOLONG;return -1;}
  int prior=inside;inside=1;int failed=exchange(&m,NULL,0);inside=prior;
  if(failed){lost=1;errno=ENOSPC;return -1;}
  int fd=created_fd402;created_fd402=-1;
  if(fd<0){lost=1;errno=EIO;return -1;}
  return fd;
}
#define A27_OPEN(name) \
int name(const char *path,int flags,...){ \
  int(*real)(const char*,int,...)=dlsym(RTLD_NEXT,#name);mode_t mode=0; \
  if(flags&O_CREAT){va_list a;va_start(a,flags);mode=va_arg(a,int);va_end(a);} \
   if(!real){errno=ENOSYS;return -1;}int native_fd=create_preflight40(path,flags); \
   if(native_fd==-1){return -1;}int fd=native_fd>=0?native_fd:real(path,flags,mode); \
   opened(fd,path,flags);return fd; \
}
A27_OPEN(open)
A27_OPEN(open64)
/* Selection is path-based; authority is NOT. Guardian accepts only the
 * transferred fd matching a registered object before allowing allocation. */
static int allocation_candidate34(int fd){
  if(!active||!scratch_sent||inside)return 0;
  struct stat st;
  if(!fstat(fd,&st))for(unsigned k=0;k<4;k++)
    if(copy_objects35[k].ino==st.st_ino&&copy_objects35[k].dev==st.st_dev)return 1;
  char path[128],name[4096];snprintf(path,sizeof(path),"/proc/self/fd/%d",fd);
  ssize_t n=readlink(path,name,sizeof(name)-1);if(n<=0)return 0;name[n]=0;
  size_t prefix=strlen(scratch_path30);
  if(strncmp(name,scratch_path30,prefix)||name[prefix]!='/')return 0;
  /* Select even unknown names for refusal; selection never grants authority. */
  return 1;
}
static int operation_for_fd402(int fd,A27Message *m){
  struct stat st;if(fstat(fd,&st))return 0;
  for(unsigned i=0;i<4;i++)if(copy_objects35[i].dev==st.st_dev&&copy_objects35[i].ino==st.st_ino){
    R402Operation *o=&copy_objects35[i].operation;
    if(o->epoch!=a27_start(getpid())||!o->generation||!o->reservation)return 0;
    r402_operation_pack(m,o);return 1;
  }return 0;
}
static int fallocate_guard34(const char *symbol,int fd,off64_t at,off64_t length){
  int(*real)(int,off64_t,off64_t)=dlsym(RTLD_NEXT,symbol);
  if(!real)return ENOSYS;
  int prior_errno=errno,prior_inside=inside;
  int tracked=allocation_candidate34(fd);
  if(tracked){
    if(lost)return EIO;
    if(at||length<0)return EINVAL;
    A27Message m={.type=A34_RESERVE_IO,.owner=getpid(),.originalFd=(unsigned)fd,.bytes34=(uint64_t)length};
    if(!operation_for_fd402(fd,&m)){lost=1;return EIO;}
    snprintf(m.phase,sizeof(m.phase),"allocation-entry");inside=1;int failed=exchange(&m,&fd,1);inside=prior_inside;
    if(failed){lost=1;errno=prior_errno;return EIO;}
  }
  inside=1;int error=real(fd,at,length);inside=prior_inside;
  if(tracked){
    A27Message m={.type=A34_RESERVE_IO,.owner=getpid(),.originalFd=(unsigned)fd,.error34=(unsigned)error};
    if(!operation_for_fd402(fd,&m)){lost=1;return EIO;}
    snprintf(m.phase,sizeof(m.phase),"allocation-exit");inside=1;int failed=exchange(&m,&fd,1);inside=prior_inside;
    if(failed){lost=1;errno=prior_errno;return EIO;}
  }
  errno=prior_errno;return error;
}
int posix_fallocate(int fd,off_t at,off_t length){return fallocate_guard34("posix_fallocate",fd,at,length);}
int posix_fallocate64(int fd,off64_t at,off64_t length){return fallocate_guard34("posix_fallocate64",fd,at,length);}
static ssize_t copy_write35(const char *symbol,int fd,const void *bytes,size_t n,off64_t at,int positioned){
  void *real=dlsym(RTLD_NEXT,symbol);if(!real){errno=ENOSYS;return -1;}
  int tracked=allocation_candidate34(fd),prior_inside=inside;
  if(tracked){
    if(lost){errno=EIO;return -1;}
    if(!positioned)at=lseek(fd,0,SEEK_CUR);
    if(at<0){errno=EINVAL;return -1;}
    A27Message m={.type=A34_COPY_IO,.owner=getpid(),.originalFd=(unsigned)fd,.offset34=(uint64_t)at,.bytes34=n};
    if(!operation_for_fd402(fd,&m)){lost=1;errno=EIO;return -1;}
    snprintf(m.phase,sizeof(m.phase),"copy-entry");inside=1;int failed=exchange(&m,&fd,1);inside=prior_inside;
    if(failed){lost=1;errno=EIO;return -1;}
  }
  inside=1;
  ssize_t wrote=positioned?((ssize_t(*)(int,const void*,size_t,off64_t))real)(fd,bytes,n,at):
    ((ssize_t(*)(int,const void*,size_t))real)(fd,bytes,n);
  int write_error=errno;
  inside=prior_inside;
  if(tracked){
    A27Message m={.type=A34_COPY_IO,.owner=getpid(),.originalFd=(unsigned)fd,
      .bytes34=wrote<0?0:(uint64_t)wrote,.error34=wrote<0?(unsigned)write_error:0};
    if(!operation_for_fd402(fd,&m)){lost=1;errno=EIO;return -1;}
    snprintf(m.phase,sizeof(m.phase),"copy-exit");inside=1;int failed=exchange(&m,&fd,1);inside=prior_inside;
    if(failed){lost=1;errno=EIO;return -1;}
  }
  if(wrote>0&&active&&!lost&&scratch_sent&&!inside){
    char path[128],name[4096];snprintf(path,sizeof(path),"/proc/self/fd/%d",fd);ssize_t k=readlink(path,name,sizeof(name)-1);
    if(k>0){name[k]=0;
      if(strstr(name,"/catalog.sqlite")&&strncmp(name,source_root,strlen(source_root))){
        inside=1;
        if(strstr(name,"-wal")&&!wal_sent){wal_sent=1;(void)phase("wal-copy");}
        else if(!strstr(name,"-wal")&&!main_sent){main_sent=1;(void)phase("main-copy");}
        inside=0;
      }
    }
  }errno=write_error;return wrote;
}
ssize_t write(int fd,const void *bytes,size_t n){return copy_write35("write",fd,bytes,n,0,0);}
ssize_t pwrite(int fd,const void *bytes,size_t n,off_t at){return copy_write35("pwrite",fd,bytes,n,at,1);}
ssize_t pwrite64(int fd,const void *bytes,size_t n,off64_t at){return copy_write35("pwrite64",fd,bytes,n,at,1);}

/* The pinned Node/libuv single-Buffer synchronous call graph never selects
 * these alternatives. Refuse selected objects BEFORE use, not after effects.
 * Direct syscall/mmap writers still require the separate native trace proof. */
#include <sys/uio.h>
#include <sys/sendfile.h>
static int unsupported_copy35(int fd,const char *operation){
  if(!allocation_candidate34(fd))return 0;
  lost=1;inside=1;
  dprintf(2,"{\"event\":\"A35-unsupported-copy-refused\",\"fd\":%d,\"operation\":\"%s\",\"performed\":false,\"obligationRetained\":true}\n",fd,operation);
  inside=0;errno=ENOTSUP;return 1;
}
ssize_t writev(int fd,const struct iovec *v,int count){
  if(unsupported_copy35(fd,"writev"))return -1;
  ssize_t(*real)(int,const struct iovec*,int)=dlsym(RTLD_NEXT,"writev");
  if(!real){errno=ENOSYS;return -1;}return real(fd,v,count);
}
ssize_t pwritev(int fd,const struct iovec *v,int count,off_t at){
  if(unsupported_copy35(fd,"pwritev"))return -1;
  ssize_t(*real)(int,const struct iovec*,int,off_t)=dlsym(RTLD_NEXT,"pwritev");
  if(!real){errno=ENOSYS;return -1;}return real(fd,v,count,at);
}
ssize_t pwritev64(int fd,const struct iovec *v,int count,off64_t at){
  if(unsupported_copy35(fd,"pwritev64"))return -1;
  ssize_t(*real)(int,const struct iovec*,int,off64_t)=dlsym(RTLD_NEXT,"pwritev64");
  if(!real){errno=ENOSYS;return -1;}return real(fd,v,count,at);
}
ssize_t pwritev2(int fd,const struct iovec *v,int count,off_t at,int flags){
  if(unsupported_copy35(fd,"pwritev2"))return -1;
  ssize_t(*real)(int,const struct iovec*,int,off_t,int)=dlsym(RTLD_NEXT,"pwritev2");
  if(!real){errno=ENOSYS;return -1;}return real(fd,v,count,at,flags);
}
ssize_t pwritev64v2(int fd,const struct iovec *v,int count,off64_t at,int flags){
  if(unsupported_copy35(fd,"pwritev64v2"))return -1;
  ssize_t(*real)(int,const struct iovec*,int,off64_t,int)=dlsym(RTLD_NEXT,"pwritev64v2");
  if(!real){errno=ENOSYS;return -1;}return real(fd,v,count,at,flags);
}
int fallocate(int fd,int mode,off_t at,off_t length){
  if(unsupported_copy35(fd,"direct-fallocate"))return -1;
  int(*real)(int,int,off_t,off_t)=dlsym(RTLD_NEXT,"fallocate");
  if(!real){errno=ENOSYS;return -1;}return real(fd,mode,at,length);
}
int fallocate64(int fd,int mode,off64_t at,off64_t length){
  if(unsupported_copy35(fd,"direct-fallocate64"))return -1;
  int(*real)(int,int,off64_t,off64_t)=dlsym(RTLD_NEXT,"fallocate64");
  if(!real){errno=ENOSYS;return -1;}return real(fd,mode,at,length);
}
#include <sys/mman.h>
void *mmap(void *address,size_t n,int prot,int flags,int fd,off_t at){
  /* captureBytes uses read/write, never mmap. Refuse readonly selected-file
   * mappings too: otherwise a later mprotect could bypass the copy protocol.
   * Direct syscalls/pre-existing aliases still require runtime closure. */
  if(!(flags&MAP_ANONYMOUS)&&unsupported_copy35(fd,"scratch-file-mmap"))return MAP_FAILED;
  /* Linux x86-64 ABI is pinned by this native boundary. Avoid allocation or
   * recursive symbol resolution while the dynamic loader itself maps ELF. */
  return (void*)syscall(SYS_mmap,address,n,prot,flags,fd,at);
}
void *mmap64(void *address,size_t n,int prot,int flags,int fd,off64_t at){
  if(!(flags&MAP_ANONYMOUS)&&unsupported_copy35(fd,"scratch-file-mmap64"))return MAP_FAILED;
  return (void*)syscall(SYS_mmap,address,n,prot,flags,fd,at);
}
ssize_t copy_file_range(int in,off64_t *at,int out,off64_t *to,size_t n,unsigned flags){
  if(unsupported_copy35(out,"copy_file_range")||unsupported_copy35(in,"copy_file_range"))return -1;
  ssize_t(*real)(int,off64_t*,int,off64_t*,size_t,unsigned)=dlsym(RTLD_NEXT,"copy_file_range");
  if(!real){errno=ENOSYS;return -1;}return real(in,at,out,to,n,flags);
}
ssize_t sendfile(int out,int in,off_t *at,size_t n){
  if(unsupported_copy35(out,"sendfile")||unsupported_copy35(in,"sendfile"))return -1;
  ssize_t(*real)(int,int,off_t*,size_t)=dlsym(RTLD_NEXT,"sendfile");
  if(!real){errno=ENOSYS;return -1;}return real(out,in,at,n);
}
ssize_t sendfile64(int out,int in,off64_t *at,size_t n){
  if(unsupported_copy35(out,"sendfile64")||unsupported_copy35(in,"sendfile64"))return -1;
  ssize_t(*real)(int,int,off64_t*,size_t)=dlsym(RTLD_NEXT,"sendfile64");
  if(!real){errno=ENOSYS;return -1;}return real(out,in,at,n);
}
ssize_t splice(int in,off64_t *at,int out,off64_t *to,size_t n,unsigned flags){
  if(unsupported_copy35(out,"splice")||unsupported_copy35(in,"splice"))return -1;
  ssize_t(*real)(int,off64_t*,int,off64_t*,size_t,unsigned)=dlsym(RTLD_NEXT,"splice");
  if(!real){errno=ENOSYS;return -1;}return real(in,at,out,to,n,flags);
}
