/* Native policy/transport around the unchanged retained lease implementation.
 * Preloaded into the actual Owner, then loaded as its N-API lease helper.
 * The A24 copier and inspection implementation are not copied or replaced. */
#define _GNU_SOURCE
#include <node_api.h>
#include <dlfcn.h>
#include <stdarg.h>
#include "inspectionBrokerA27.node.h"
#include "namespaceOperationA403.node.h"
#include "preleaseWave4.node.h"
#include "productionInspectionProtocol.node.h"
#include "sourceCloseProtocolA434.node.h"
#include "originalBridgeA436.node.h"
static R436Grant source_grant436;
static unsigned source_grant_valid436;
static R436Disposition source_disposition436;
static unsigned production_cleanup_complete436;
static int source_closed_fd436[3]={-1,-1,-1};
static napi_status a27_properties(napi_env,napi_value,size_t,const napi_property_descriptor*);
static napi_value production_source_closed436(napi_env,napi_callback_info);
static napi_value production_finalize436(napi_env,napi_callback_info);
static napi_status a27_exclusive(napi_env,napi_value,bool*);
#define napi_define_properties a27_properties
#define napi_get_value_bool a27_exclusive
#define RAHAL_A24
#include "storeLease.node.c"
#undef napi_define_properties
#undef napi_get_value_bool
static lease *active=NULL;
/* Same retained lease, not a second issuer/lock/ledger. Only the production
 * entry can mark it; fixture acquire/flags cannot manufacture this binding.
 * Pin even a failed post-acquire handoff: GC is not terminal release proof. */
static lease *production_active_r4=NULL;
static napi_ref production_reference_r4=NULL;
static int production_issuing_r4=0;
static int channel=-1,lost=0,transferred[3]={0},scratch_sent=0,main_sent=0,wal_sent=0;
static int source_owner_fd434[3]={-1,-1,-1};
static unsigned source_owner_close434[3];
static uint64_t source_close_serial434;
static _Thread_local int inside=0;
static char source_root[4096];
static int scratch_parent30=-1;
static char scratch_path30[4096];
static char cleanup_refusal30[64];
static _Thread_local int created_fd402=-1;
static _Thread_local R403Operation created_operation402;
static int created_root403=-1;
static uint64_t namespace_id403,namespace_generation403;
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
   if(!sent&&!got&&message->type==A403_PRELEASE_SOURCE_CONTROL&&reply.type==A27_ACK&&
     (n||!r424_prelease_reply(message,&reply))){
     for(unsigned k=0;k<n;k++)if(received[k]>=0)(void)close(received[k]);
     lost=1;return -1;
   }
   if(!sent&&!got&&message->type==A27_PHASE&&
     !strcmp(message->phase,R4_PREFLIGHT_PHASE)&&!r4_preflight_ack(message,&reply,n)){
     for(unsigned k=0;k<n;k++)if(received[k]>=0)(void)close(received[k]);
     lost=1;return -1; /* Old generic ACK is not trusted quiescence control. */
   }
   if(!sent&&!got&&reply.type==A27_ACK&&message->type==A403_NAMESPACE_CREATE&&n==1&&
     created_root403<0&&reply.owner==getpid()&&reply.offset34==message->rootIno&&
     reply.bytes34==message->rootIno&&memchr(reply.path,0,sizeof(reply.path))){
     struct stat st;struct statx sx={0};char expected[4096];const char *stage=getenv("TMPDIR");
     int length=stage?snprintf(expected,sizeof(expected),"%s/rahal-v2-stage-%ld-native",stage,(long)getpid()):-1;
     if(length>0&&length<(int)sizeof(expected)&&!strcmp(reply.path,expected)&&
       !fstat(received[0],&st)&&S_ISDIR(st.st_mode)&&st.st_uid==geteuid()&&(st.st_mode&0777)==0700&&
       (uint64_t)st.st_dev==reply.rootDev&&(uint64_t)st.st_ino==reply.rootIno&&
       !syscall(SYS_statx,received[0],"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&sx)&&
       (sx.stx_mask&STATX_MNT_ID)){
       created_root403=received[0];namespace_id403=reply.offset34;namespace_generation403=reply.bytes34;
       snprintf(scratch_path30,sizeof(scratch_path30),"%s",reply.path);return 0;
     }
   }
   if(!sent&&!got&&reply.type==A27_ACK&&message->type==A402_NATIVE_CREATE&&n==1&&
     created_fd402<0&&reply.index==message->index&&reply.offset34&&
     memchr(reply.path,0,sizeof(reply.path))&&!strcmp(reply.path,message->path)&&
     r403_operation_read(&reply,&created_operation402)&&created_operation402.epoch==message->rootIno&&
     created_operation402.namespaceId==namespace_id403&&created_operation402.namespaceGeneration==namespace_generation403&&
     created_operation402.category==message->index&&created_operation402.sourceToken==message->offset34){
     struct stat st;
     if(!fstat(received[0],&st)&&S_ISREG(st.st_mode)&&st.st_nlink==1&&st.st_uid==geteuid()&&
       st.st_size==0&&(uint64_t)st.st_dev==reply.rootDev&&(uint64_t)st.st_ino==reply.rootIno){
       created_fd402=received[0];return 0;
     }
   }
   if(sent||got||reply.type!=A27_ACK||n||
     (r434_close_phase(message)&&!r434_close_ack(message,&reply,n))){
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
  if(message->type==A27_PHASE&&!strcmp(message->phase,R436_DISPOSITION)){
    R436Disposition wanted={0},received={0};
    memcpy(&wanted,message->stage,sizeof(wanted));memcpy(&received,reply.stage,sizeof(received));
    if(reply.owner!=getpid()||n||received.epoch!=wanted.epoch||
      received.namespaceId!=wanted.namespaceId||received.generation!=wanted.generation||
      received.noReferences>1){lost=1;return -1;}
    source_disposition436=received;
  }
  if(message->type==A27_PHASE&&!strcmp(message->phase,R436_INFO)){
    R436Grant grant;memcpy(&grant,reply.stage,sizeof(grant));
    if(n||reply.owner!=getpid()||grant.abi!=436||grant.bytes!=sizeof(grant)||
      grant.epoch!=a27_start(getpid())||!grant.namespaceId||
      !grant.namespaceGeneration||!grant.reservation||!grant.object||
      !grant.sourceToken||!memchr(reply.path,0,sizeof(reply.path))||
      strcmp(reply.path,source_root)){lost=1;return -1;}
    source_grant436=grant;source_grant_valid436=1;
  }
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
  A27Message m={.type=A403_NAMESPACE_CREATE,.owner=getpid(),.rootIno=a27_start(getpid())};
  if(exchange(&m,NULL,0)||created_root403<0)return fail(e,"A403_NATIVE_NAMESPACE_REFUSED");
  scratch_sent=1;
  napi_value v;if(napi_create_string_utf8(e,scratch_path30,NAPI_AUTO_LENGTH,&v)!=napi_ok)return NULL;
  return v;
}
static napi_value scratch_clean30(napi_env e,napi_callback_info i){
  (void)i;
  if(!active||lost||!scratch_sent)return fail(e,"A30_CLEANUP_STATE");
  if(created_root403>=0){
    int fd=created_root403;created_root403=-1;
    if(close(fd)){lost=1;return fail(e,"A403_OWNER_ROOT_CLOSE_UNCERTAIN");}
  }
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
  struct stat s;int result=!fstatat(root,A27_MARKER,&s,AT_SYMLINK_NOFOLLOW)||errno!=ENOENT;
  if(!result)result=!fstatat(root,R424_REFUSAL,&s,AT_SYMLINK_NOFOLLOW)||errno!=ENOENT;
  close(root);return result;
}
static int private_supervisor27(int *descriptor){
  const char *text=getenv("RAHAL_A27_SOCKET");char *end=NULL;
  long number=text?strtol(text,&end,10):-1;
  struct ucred peer={0};socklen_t peer_size=sizeof(peer);
  int kind=0;socklen_t kind_size=sizeof(kind);
  if(!text||!end||*end||number<0||number>INT32_MAX||
    getsockopt((int)number,SOL_SOCKET,SO_TYPE,&kind,&kind_size)||kind!=SOCK_SEQPACKET||
    getsockopt((int)number,SOL_SOCKET,SO_PEERCRED,&peer,&peer_size)||
    peer.pid!=getppid()||peer.uid!=geteuid()||peer.gid!=getegid())return 0;
  *descriptor=(int)number;return 1;
}
static napi_value guarded_acquire(napi_env e,napi_callback_info i){
  if(production_reference_r4&&!production_issuing_r4)
    return fail(e,"R4_PRODUCTION_LEASE_RETAINED");
  napi_value args[7];size_t n=7,length;char path[4096];
  if(napi_get_cb_info(e,i,&n,args,NULL,NULL)!=napi_ok||n!=7||
    napi_get_value_string_utf8(e,args[0],path,sizeof(path),&length)!=napi_ok||length>=sizeof(path)-1)return fail(e,"LEASE_ARGUMENT");
  /* The retained acquire() opens an EXISTING lock read-only, never O_CREAT.
   * Only the authenticated Guardian may subsequently create Source controls.
   * A caller-controlled inspection switch cannot enable an Owner writer. */
  int socket_number=-1;
  if(!private_supervisor27(&socket_number))
    return fail(e,"A403_PRELEASE_PRIVATE_SUPERVISOR_UNBOUND");
  channel=socket_number;
  uint64_t ids[4];bool lossless;
  for(unsigned k=0;k<4;k++)
    if(napi_get_value_bigint_uint64(e,args[k+1],&ids[k],&lossless)!=napi_ok||!lossless)
      return fail(e,"LEASE_ARGUMENT");
  A27Message preparation={.type=A403_PRELEASE_SOURCE_CONTROL,.owner=getpid(),.index=8,
    .rootDev=ids[0],.rootIno=ids[1],.offset34=a27_start(getpid()),.bytes34=sizeof(A27Marker)};
  snprintf(preparation.path,sizeof(preparation.path),"%s",path);
  if(exchange(&preparation,NULL,0))return fail(e,"A403_PRELEASE_SOURCE_CONTROL_UNRESERVED");
  if(marker_present(path))return fail(e,"A27_QUARANTINED");
  napi_value value=acquire(e,i);if(!value)return NULL;
  if(production_issuing_r4){
    napi_value pin;
    /* Object reference supports the pinned Node N-API contract; do not
     * assume napi_create_reference accepts a bare napi_external value. */
    if(napi_create_object(e,&pin)!=napi_ok||
      napi_set_named_property(e,pin,"retainedLease",value)!=napi_ok||
      napi_create_reference(e,pin,1,&production_reference_r4)!=napi_ok){
      lost=1;return fail(e,"R4_LEASE_REFERENCE_UNCERTAIN");
    }
  }
  lease *l=NULL;if(napi_get_value_external(e,value,(void**)&l)!=napi_ok||!l)return fail(e,"A27_HANDLE");
  if(marker_present(path))return fail(e,"A27_QUARANTINED"); /* retained lock intentionally stays held */
  if(active)return fail(e,"A27_SESSION_ALREADY_ACTIVE");
  const char *stage=getenv("TMPDIR"),*run=getenv("RAHAL_A27_ROOT");
  if(!stage||!run)return fail(e,"A27_BROKER_REQUIRED");
  active=l;snprintf(source_root,sizeof(source_root),"%s",l->path);
  struct timeval timeout={15,0};setsockopt(channel,SOL_SOCKET,SO_RCVTIMEO,&timeout,sizeof(timeout));
  struct stat root;if(fstat(l->root,&root))return fail(e,"A27_ROOT");
  /* No Owner marker write. HELLO transfers the exact retained lock/root.
   * Guardian writes the admitted baseline before returning its ready ACK. */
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
  if(production_active_r4&&handle(e,i)==production_active_r4)
    return fail(e,"R4_FIXTURE_WORKER_HANDOFF_DENIED");
  if(active&&handle(e,i)==active&&phase("after-copy"))return fail(e,"A27_GUARDIAN_AUTHORITY_LOST");
  return duplicate(e,i);
}
static napi_value guarded_release(napi_env e,napi_callback_info i){
  if(production_active_r4&&handle(e,i)==production_active_r4)
    return fail(e,"R4_PRODUCTION_TERMINAL_PROOF_REQUIRED");
  if(active&&handle(e,i)==active){
    A27Message m={.type=A27_FINAL};
    if(exchange(&m,NULL,0))return fail(e,"A27_INDEPENDENT_CLEANUP_UNPROVED");
    active=NULL;
  }return release(e,i);
}
/* Root/timeout are selectors only. The unchanged retained acquire performs
 * prelease correlation, existing-lock EXCLUSIVE acquisition and HELLO/ACK.
 * No MAIN/WAL/SHM inspection or creation happens in this wrapper. */
static napi_value production_acquire_r4(napi_env e,napi_callback_info i){
  napi_value input[3],args[7],function,receiver,value;size_t n=3,length=0;
  char path[4096],canonical[4096],lock_path[8192];double wait;int peer=-1;
  if(napi_get_cb_info(e,i,&n,input,NULL,NULL)!=napi_ok||n!=2||
    napi_get_value_string_utf8(e,input[0],path,sizeof(path),&length)!=napi_ok||
    !length||length>=sizeof(path)-1||strlen(path)!=length||
    napi_get_value_double(e,input[1],&wait)!=napi_ok||
    !(wait>=0&&wait<=INT32_MAX)||(int32_t)wait!=wait)
    return fail(e,"R4_PRODUCTION_SELECTOR_ARGUMENT");
  if(active||lost||production_reference_r4||production_issuing_r4)
    return fail(e,"R4_PRODUCTION_LEASE_RETAINED");
  if(!private_supervisor27(&peer))return fail(e,"A403_PRELEASE_PRIVATE_SUPERVISOR_UNBOUND");
  /* Only existing root/lock CONTROL identities, before retained acquisition.
   * Path equality is not a lease, source baseline or mapping proof. */
  struct stat root_id,lock_id;
  if(path[0]!='/'||!realpath(path,canonical)||strcmp(path,canonical)||
    lstat(path,&root_id)||!S_ISDIR(root_id.st_mode)||root_id.st_uid!=geteuid()||
    (root_id.st_mode&0777)!=0700||
    snprintf(lock_path,sizeof(lock_path),"%s/%s",path,lock_name)>=(int)sizeof(lock_path)||
    lstat(lock_path,&lock_id)||!S_ISREG(lock_id.st_mode)||lock_id.st_uid!=geteuid()||
    lock_id.st_nlink!=1||lock_id.st_size||(lock_id.st_mode&0777)!=0600)
    return fail(e,"R4_PRODUCTION_CONTROL_IDENTITY");
  args[0]=input[0];args[6]=input[1];
  uint64_t ids[4]={(uint64_t)root_id.st_dev,(uint64_t)root_id.st_ino,
    (uint64_t)lock_id.st_dev,(uint64_t)lock_id.st_ino};
  for(unsigned k=0;k<4;k++)
    if(napi_create_bigint_uint64(e,ids[k],&args[k+1])!=napi_ok)return NULL;
  if(napi_get_boolean(e,true,&args[5])!=napi_ok||napi_get_global(e,&receiver)!=napi_ok||
    napi_create_function(e,"retainedAcquire",NAPI_AUTO_LENGTH,guarded_acquire,NULL,&function)!=napi_ok)
    return NULL;
  production_issuing_r4=1;
  napi_status status=napi_call_function(e,receiver,function,7,args,&value);
  production_issuing_r4=0;
  if(status!=napi_ok)return NULL; /* Preserve the original pending exception. */
  if(!active||lost||!production_reference_r4)return fail(e,"R4_PRODUCTION_ACQUIRE_UNCERTAIN");
  production_active_r4=active;
  return value;
}
static napi_value production_verify_r4(napi_env e,napi_callback_info i){
  lease *l=handle(e,i);int peer=-1;
  if(lost||!l||l!=active||l!=production_active_r4||!production_reference_r4)
    return fail(e,"R4_AUTHENTIC_PRODUCTION_LEASE_REQUIRED");
  if(!private_supervisor27(&peer)||peer!=channel){
    lost=1;return fail(e,"R4_PRIVATE_CHANNEL_CHANGED_LEASE_RETAINED");
  }
  char canonical[4096];
  if(!realpath(l->path,canonical)||strcmp(canonical,l->path)||!valid(l)){
    lost=1;return fail(e,"R4_SOURCE_CONTROL_CHANGED_LEASE_RETAINED");
  }
  return guarded_verify(e,i);
}
static napi_value production_root_r4(napi_env e,napi_callback_info i){
  if(!production_verify_r4(e,i))return NULL;
  napi_value value;
  return napi_create_string_utf8(e,production_active_r4->path,NAPI_AUTO_LENGTH,&value)==napi_ok?value:NULL;
}
static napi_value production_preflight_r4(napi_env e,napi_callback_info i){
  if(!production_verify_r4(e,i))return NULL;
  struct stat root_id;if(fstat(production_active_r4->root,&root_id))return fail(e,"R4_SOURCE_ROOT_UNCERTAIN");
  A27Message m={.type=A27_PHASE,.owner=getpid(),.rootDev=root_id.st_dev,
    .rootIno=root_id.st_ino,.offset34=a27_start(getpid())};
  snprintf(m.phase,sizeof(m.phase),"%s",R4_PREFLIGHT_PHASE);
  if(exchange(&m,NULL,0))return fail(e,"R4_GUARDIAN_PREFLIGHT_REFUSED_LEASE_RETAINED");
  napi_value value;napi_get_undefined(e,&value);return value;
}
static napi_value production_scratch_r4(napi_env e,napi_callback_info i){
  if(!production_verify_r4(e,i))return NULL;
  production_cleanup_complete436=0;
  return scratch_create30(e,i); /* SAME issuer, admission and journal paths */
}
static napi_value production_cleanup_r4(napi_env e,napi_callback_info i){
  if(!production_verify_r4(e,i))return NULL;
  napi_value result=scratch_clean30(e,i);
  if(result)production_cleanup_complete436=1;
  return result; /* never lease/provider release from local cleanup */
}
static napi_status a27_properties(napi_env e,napi_value exports,size_t n,const napi_property_descriptor *in){
  if(n>8)return napi_invalid_arg;
  napi_property_descriptor p[18];memcpy(p,in,n*sizeof(*p));
  for(size_t k=0;k<n;k++){
    if(!strcmp(p[k].utf8name,"acquire"))p[k].method=guarded_acquire;
    if(!strcmp(p[k].utf8name,"verify"))p[k].method=guarded_verify;
    if(!strcmp(p[k].utf8name,"release"))p[k].method=guarded_release;
    if(!strcmp(p[k].utf8name,"duplicate"))p[k].method=guarded_duplicate;
  }
  p[n++]=(napi_property_descriptor){.utf8name="scratchCreate30",.method=scratch_create30};
  p[n++]=(napi_property_descriptor){.utf8name="scratchClean30",.method=scratch_clean30};
  p[n++]=(napi_property_descriptor){.utf8name="productionAcquireR4",.method=production_acquire_r4};
  p[n++]=(napi_property_descriptor){.utf8name="productionVerifyR4",.method=production_verify_r4};
  p[n++]=(napi_property_descriptor){.utf8name="productionRootR4",.method=production_root_r4};
  p[n++]=(napi_property_descriptor){.utf8name="productionPreflightR4",.method=production_preflight_r4};
  p[n++]=(napi_property_descriptor){.utf8name="productionScratchR4",.method=production_scratch_r4};
  p[n++]=(napi_property_descriptor){.utf8name="productionCleanupR4",.method=production_cleanup_r4};
  p[n++]=(napi_property_descriptor){.utf8name="productionLocalSourceClosedR4",.method=production_source_closed436};
  p[n++]=(napi_property_descriptor){.utf8name="productionFinalizeR4",.method=production_finalize436};
  return napi_define_properties(e,exports,n,p);
}
static struct {dev_t dev;ino_t ino;R403Operation operation;} copy_objects35[4];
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
      source_owner_fd434[n]=fd;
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
  if(active&&path&&(flags&(O_CREAT|O_TRUNC|O_RDWR|O_WRONLY))){
    for(unsigned i=0;i<3;i++){
      char original[8192];
      snprintf(original,sizeof(original),"%s/%s",source_root,a27_names[i]);
      if(!strcmp(path,original)){errno=EACCES;return -1;}
    }
  }
  if(inside||!active)return -2;
  if(!(flags&(O_CREAT|O_TRUNC))&&((flags&O_TMPFILE)!=O_TMPFILE))return -2;
  if(lost||syscall(SYS_gettid)!=getpid()||(flags&O_TRUNC)||((flags&O_TMPFILE)==O_TMPFILE)){
    errno=ENOTSUP;return -1;
  }
  size_t prefix=strlen(scratch_path30);
  if(!scratch_sent||!prefix||strncmp(path,scratch_path30,prefix)||path[prefix]!='/'){
    errno=ENOTSUP;return -1;
  }
  if(lost){errno=EIO;return -1;}
  int category=-1;
  for(unsigned i=0;i<3;i++)if(!strcmp(path+prefix+1,a27_names[i]))category=(int)i;
  if(!strcmp(path+prefix+1,"catalog.sqlite-journal"))category=3;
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
  if((flags&O_CREAT)||((flags&O_TMPFILE)==O_TMPFILE)){va_list a;va_start(a,flags);mode=va_arg(a,int);va_end(a);} \
   if(!real){errno=ENOSYS;return -1;}int native_fd=create_preflight40(path,flags); \
   if(native_fd==-1){return -1;}int fd=native_fd>=0?native_fd:real(path,flags,mode); \
   opened(fd,path,flags);return fd; \
}
A27_OPEN(open)
A27_OPEN(open64)
/* Observe actual libc source closes before descriptor-number reuse. This
 * supplements the existing Guardian SCM pin; it is not complete syscall,
 * duplicate/OFD/mapping or SQLite-wrapper mediation. Those proofs stay OPEN. */
int close(int fd){
 if(inside)return (int)syscall(SYS_close,fd);
 int prior=inside;inside=1;
 int (*real)(int)=dlsym(RTLD_NEXT,"close");
 inside=prior;
 if(!real){errno=ENOSYS;return -1;}
 int index=-1;
 if(active)for(unsigned i=0;i<3;i++)if(fd==source_owner_fd434[i])index=(int)i;
 if(index<0)return real(fd);
 if(lost||source_owner_close434[index]||source_close_serial434==UINT64_MAX||
   syscall(SYS_gettid)!=getpid()){
  lost=1;errno=EIO;return -1;
 }
 struct stat rootStat;
 if(fstat(active->root,&rootStat)){lost=1;return -1;}
 A27Message m={.type=A27_PHASE,.owner=getpid(),.index=(unsigned)index,
  .originalFd=(unsigned)fd,.rootDev=(uint64_t)rootStat.st_dev,
  .rootIno=(uint64_t)rootStat.st_ino,.offset34=++source_close_serial434};
 snprintf(m.phase,sizeof(m.phase),"%s",R434_CLOSE_BEFORE);
 source_owner_close434[index]=1;inside=1;
 if(exchange(&m,NULL,0)){inside=prior;lost=1;errno=EIO;return -1;}
 /* Exactly one close attempt, including EINTR: a retry can close a different
  * file at the reused integer. Retain uncertainty rather than retry it. */
 int result=real(fd),savedError=result<0?errno:0;
 snprintf(m.phase,sizeof(m.phase),"%s",R434_CLOSE_AFTER);
 m.bytes34=result==0;m.error34=(unsigned)savedError;
 int failed=exchange(&m,NULL,0);inside=prior;
 if(failed){lost=1;source_owner_close434[index]=3;errno=EIO;return -1;}
 source_owner_close434[index]=result==0?2:3;
 if(result==0){source_closed_fd436[index]=fd;source_owner_fd434[index]=-1;}
 errno=savedError;return result;
}
/* Unsupported actual mutation APIs are refused BEFORE their libc/syscall
 * effect in an active inspection Owner (including inherited worker state).
 * This is deliberately refusal coverage, not a claim to be a SQLite VFS,
 * complete syscall mediation, or a grant to unreviewed creators. Guardian
 * journal writes use their separate reserved capability, not these wrappers. */
static int unsupported_mutation403(void){
  if(!active||inside)return 0;
  errno=ENOTSUP;return 1;
}
FILE *fopen(const char *path,const char *mode){
  if((strchr(mode,'w')||strchr(mode,'a')||strchr(mode,'+'))&&unsupported_mutation403())return NULL;
  FILE *(*real)(const char*,const char*)=dlsym(RTLD_NEXT,"fopen");
  if(!real){errno=ENOSYS;return NULL;}return real(path,mode);
}
FILE *fopen64(const char *path,const char *mode){
  if((strchr(mode,'w')||strchr(mode,'a')||strchr(mode,'+'))&&unsupported_mutation403())return NULL;
  FILE *(*real)(const char*,const char*)=dlsym(RTLD_NEXT,"fopen64");
  if(!real){errno=ENOSYS;return NULL;}return real(path,mode);
}
int creat(const char *path,mode_t mode){
  if(unsupported_mutation403())return -1;
  int(*real)(const char*,mode_t)=dlsym(RTLD_NEXT,"creat");
  if(!real){errno=ENOSYS;return -1;}return real(path,mode);
}
int creat64(const char *path,mode_t mode){
  if(unsupported_mutation403())return -1;
  int(*real)(const char*,mode_t)=dlsym(RTLD_NEXT,"creat64");
  if(!real){errno=ENOSYS;return -1;}return real(path,mode);
}
#define A403_OPENAT(name) \
int name(int dir,const char *path,int flags,...){ \
  mode_t mode=0; \
  if((flags&O_CREAT)||((flags&O_TMPFILE)==O_TMPFILE)){va_list a;va_start(a,flags);mode=va_arg(a,int);va_end(a);} \
  if(((flags&(O_CREAT|O_TRUNC))||((flags&O_TMPFILE)==O_TMPFILE))&&unsupported_mutation403())return -1; \
  int(*real)(int,const char*,int,...)=dlsym(RTLD_NEXT,#name); \
  if(!real){errno=ENOSYS;return -1;}return real(dir,path,flags,mode); \
}
A403_OPENAT(openat)
A403_OPENAT(openat64)
static int fortified_flags403(int flags){
  if((flags&O_CREAT)||((flags&O_TMPFILE)==O_TMPFILE)){errno=EINVAL;return 0;}return 1;
}
int __open_2(const char *p,int flags){return fortified_flags403(flags)?open(p,flags):-1;}
int __open64_2(const char *p,int flags){return fortified_flags403(flags)?open64(p,flags):-1;}
int __openat_2(int dir,const char *p,int flags){return fortified_flags403(flags)?openat(dir,p,flags):-1;}
int __openat64_2(int dir,const char *p,int flags){return fortified_flags403(flags)?openat64(dir,p,flags):-1;}
#define A403_MUTATOR(name,signature,arguments) \
int name signature { \
  if(unsupported_mutation403())return -1; \
  int(*real) signature=dlsym(RTLD_NEXT,#name); \
  if(!real){errno=ENOSYS;return -1;}return real arguments; \
}
A403_MUTATOR(mkdir,(const char *p,mode_t m),(p,m))
A403_MUTATOR(mkdirat,(int d,const char *p,mode_t m),(d,p,m))
A403_MUTATOR(rename,(const char *a,const char *b),(a,b))
A403_MUTATOR(renameat,(int a,const char *b,int c,const char *d),(a,b,c,d))
A403_MUTATOR(renameat2,(int a,const char *b,int c,const char *d,unsigned f),(a,b,c,d,f))
A403_MUTATOR(unlink,(const char *p),(p))
A403_MUTATOR(unlinkat,(int d,const char *p,int f),(d,p,f))
A403_MUTATOR(rmdir,(const char *p),(p))
A403_MUTATOR(truncate,(const char *p,off_t n),(p,n))
A403_MUTATOR(truncate64,(const char *p,off64_t n),(p,n))
A403_MUTATOR(ftruncate,(int fd,off_t n),(fd,n))
A403_MUTATOR(ftruncate64,(int fd,off64_t n),(fd,n))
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
    R403Operation *o=&copy_objects35[i].operation;
    if(o->epoch!=a27_start(getpid())||!o->generation||!o->reservation)return 0;
    if(o->namespaceId!=namespace_id403||o->namespaceGeneration!=namespace_generation403)return 0;
    if(o->category>=4)return 0;
    const char *leaf=o->category<3?a27_names[o->category]:"catalog.sqlite-journal";
    m->index=o->category;
    if(snprintf(m->path,sizeof(m->path),"%s",leaf)>=(int)sizeof(m->path))return 0;
    r403_operation_pack(m,o);return 1;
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
    A27Message m={.type=A34_RESERVE_IO,.owner=getpid(),.originalFd=(unsigned)fd,
      .offset34=(uint64_t)at,.bytes34=(uint64_t)length,.error34=(unsigned)error};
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
  if(active&&!inside){
    struct stat kind;
    if(syscall(SYS_gettid)!=getpid()||(!tracked&&!fstat(fd,&kind)&&S_ISREG(kind.st_mode))){
      errno=ENOTSUP;return -1;
    }
  }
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
      .offset34=(uint64_t)at,.bytes34=wrote<0?0:(uint64_t)wrote,.error34=wrote<0?(unsigned)write_error:0};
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
#include "originalOwnerBridgeA436.node.h"
