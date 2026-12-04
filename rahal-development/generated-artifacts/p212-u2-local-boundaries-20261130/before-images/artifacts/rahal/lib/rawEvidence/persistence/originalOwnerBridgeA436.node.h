/* Included after the real libc open/close interposers. No JS setter or fake
 * descriptor. Ownership association is created around the actual unix VFS
 * xOpen and the already authenticated SCM_RIGHTS-before-open-return handoff. */
#ifndef RAHAL_ORIGINAL_OWNER_BRIDGE436
#define RAHAL_ORIGINAL_OWNER_BRIDGE436
#include "kernelMappingA402.node.h"
static void *source_wrapper436[3];
static uint64_t source_wrapper_serial436[3],source_next_serial436;
static unsigned source_wrapper_retired436[3];
static _Thread_local void *source_open_wrapper436;
static _Thread_local unsigned source_open_index436;
static int original_info436(char *path,unsigned cap,R436Grant *grant){
 if(!active||active!=production_active_r4)return 0; /* authenticated module, no original role */
 if(!path||!grant||cap<=strlen(source_root)||!active||
  active!=production_active_r4||lost||channel<0||syscall(SYS_gettid)!=getpid())return -1;
 A27Message m={.type=A27_PHASE,.owner=getpid()};
 snprintf(m.phase,sizeof(m.phase),"%s",R436_INFO);
 if(exchange(&m,NULL,0)||!source_grant_valid436||
  source_grant436.abi!=436||source_grant436.bytes!=sizeof(*grant))return -1;
 memcpy(path,source_root,strlen(source_root)+1);*grant=source_grant436;return 1;
}
static int original_begin436(void *wrapper,unsigned index){
 if(!wrapper||index>2||source_open_wrapper436||source_wrapper436[index]||
  transferred[index]||!source_grant_valid436||!active||
  active!=production_active_r4||lost||syscall(SYS_gettid)!=getpid())return 0;
 source_open_wrapper436=wrapper;source_open_index436=index;return 1;
}
static int original_event436(unsigned index,const char *phaseName,int success){
 struct stat rootStat;
 if(index>=3||!source_wrapper_serial436[index]||!active||
  fstat(active->root,&rootStat))return 0;
 A27Message m={.type=A27_PHASE,.owner=getpid(),.index=index,
  .originalFd=(uint32_t)(source_owner_fd434[index]>=0?
    source_owner_fd434[index]:source_closed_fd436[index]),
  .rootDev=(uint64_t)rootStat.st_dev,.rootIno=(uint64_t)rootStat.st_ino,
  .offset34=source_wrapper_serial436[index],.bytes34=success!=0};
 snprintf(m.phase,sizeof(m.phase),"%s",phaseName);
 return exchange(&m,NULL,0)==0;
}
static int original_finish436(void *wrapper,unsigned index,int success,int *fd){
 if(!wrapper||index>2||!fd||source_open_wrapper436!=wrapper||
  source_open_index436!=index)return 0;
 source_open_wrapper436=NULL;
 if(!success||lost||source_owner_fd434[index]<0||!transferred[index]||
  source_owner_close434[index]||source_next_serial436==UINT64_MAX)return 0;
 source_wrapper436[index]=wrapper;
 source_wrapper_serial436[index]=++source_next_serial436;
 *fd=source_owner_fd434[index];
 if(!original_event436(index,R436_BOUND,1)){lost=1;return 0;}
 return 1;
}
static int original_validate436(void *wrapper,unsigned index,int fd){
 return wrapper&&index<3&&source_wrapper436[index]==wrapper&&
  source_wrapper_serial436[index]&&source_owner_fd434[index]==fd&&fd>=0&&
  !source_owner_close434[index]&&!lost&&active&&active==production_active_r4&&
  syscall(SYS_gettid)==getpid()&&fcntl(fd,F_GETFD)>=0;
}
static int original_retire436(void *wrapper,unsigned index,int result){
 if(!wrapper||index>2||source_wrapper436[index]!=wrapper||!active||lost)return 0;
 /* unix xClose may defer an OS close. Do not turn its OK into FD retirement. */
 int known=result==0&&source_owner_close434[index]==2&&source_owner_fd434[index]<0;
 if(!original_event436(index,R436_RETIRED,known)){lost=1;return 0;}
 source_wrapper_retired436[index]=known!=0;
 return known;
}
static napi_value production_source_closed436(napi_env e,napi_callback_info i){
 if(!production_verify_r4(e,i))return NULL;
 if(!transferred[0]||!source_wrapper_retired436[0])
  return fail(e,"A436_ORIGINAL_SOURCE_CLOSE_UNCERTAIN_LEASE_RETAINED");
 for(unsigned k=0;k<3;k++)if(transferred[k]&&
  (!source_wrapper_retired436[k]||source_owner_close434[k]!=2||source_owner_fd434[k]>=0))
  return fail(e,"A436_SOURCE_CHILD_CLOSE_UNCERTAIN_LEASE_RETAINED");
 /* Only local wrappers/fds. Not kernel-wide/all-actor/provider retirement. */
 napi_value value;napi_get_undefined(e,&value);return value;
}
static napi_value production_finalize436(napi_env e,napi_callback_info i){
 if(!production_source_closed436(e,i))return NULL;
 if(!production_cleanup_complete436)return fail(e,"A436_SCRATCH_CLEANUP_NOT_CONFIRMED");
 /* Public release remains blocked for production handles. This connected
  * finalizer instead requests the EXISTING Guardian independent-release
  * controller. Its authenticated FINAL ACK is issued only after real
  * all-holder authority, provider release and canonical destruction. Missing
  * evidence refuses here and retains the Owner lease; no JS flag can skip it. */
 A27Message final={.type=A27_FINAL,.owner=getpid()};
 if(exchange(&final,NULL,0))return fail(e,"A436_TERMINAL_PROOF_UNAVAILABLE_LEASE_RETAINED");
 napi_value result=release(e,i);
 if(result){active=NULL;production_active_r4=NULL;}
 return result;
}
static int original_terminal436(uint64_t epoch,uint64_t namespaceId,uint64_t generation){
 if(!epoch||!namespaceId||!generation||!active||active!=production_active_r4||lost||
  syscall(SYS_gettid)!=getpid())return 0;
 A27Message m={.type=A27_PHASE,.owner=getpid()};
 R436Disposition request={epoch,namespaceId,generation,0};
 snprintf(m.phase,sizeof(m.phase),"%s",R436_DISPOSITION);
 memcpy(m.stage,&request,sizeof(request));
 if(exchange(&m,NULL,0))return 0;
 return source_disposition436.noReferences==1;
}
static int original_mapping436(void *wrapper,int fd,const void *address,uint64_t bytes,uint64_t offset){
 if(!original_validate436(wrapper,2,fd)||!address||!bytes||
  (uintptr_t)address>UINTPTR_MAX-bytes)return 0;
 R402KernelMapping mapping;
 /* Keep the accepted raw device-mismatch refusal. No pathname, digest,
  * device-number translation or guessed mount repairs a failed query. */
 if(!r402_kernel_mapping(getpid(),(uintptr_t)address,fd,&mapping))return 0;
 const R402Procmap *v=&mapping.vma;
 uint64_t delta=(uintptr_t)address-v->start;
 if((uintptr_t)address+bytes>v->end||v->permissions!=9||
  v->offset>UINT64_MAX-delta||v->offset+delta!=offset)return 0;
 char path[128];
 int n=snprintf(path,sizeof(path),"/proc/self/map_files/%llx-%llx",
  (unsigned long long)v->start,(unsigned long long)v->end);
 if(n<0||n>=(int)sizeof(path))return 0;
 int backing=open(path,O_RDONLY|O_CLOEXEC);if(backing<0)return 0;
 struct stat held,actual;struct statx sx={0};
 int known=!fstat(fd,&held)&&!fstat(backing,&actual)&&S_ISREG(actual.st_mode)&&
  held.st_dev==actual.st_dev&&held.st_ino==actual.st_ino&&held.st_size==actual.st_size&&
  !syscall(SYS_statx,backing,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&sx)&&
  (sx.stx_mask&STATX_MNT_ID)&&sx.stx_mnt_id==mapping.fileMount;
 if(close(backing))known=0;
 /* Backing association only. Whole-mm mutation scope, COW and global
  * terminal proof remain separate mandatory runtime admission conditions. */
 return known;
}
__attribute__((visibility("default")))
const R436Bridge *rahal_original_bridge436(void){
 static const R436Bridge bridge={436,sizeof(R436Bridge),original_info436,
  original_begin436,original_finish436,original_validate436,original_retire436,
  original_terminal436,original_mapping436};
 return &bridge;
}
#endif
