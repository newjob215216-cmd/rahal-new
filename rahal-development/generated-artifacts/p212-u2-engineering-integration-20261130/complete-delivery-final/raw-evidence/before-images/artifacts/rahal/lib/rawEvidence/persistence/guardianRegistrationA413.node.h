/* Native integration ABI, NOT an authentication provider.
 * The linked native client below implements the hidden transport supplier.
 * There is no SQL/N-API setter, external-symbol lookup, boolean override,
 * null-host registration or fallback. Missing transport refuses before file
 * opening. The approved extension image must include the supplier itself.
 *
 * This boundary keeps real production authority explicit. Kernel
 * credentials and FD identity below supplement, never replace, the supplier's
 * real reservation/ticket/cleanup authentication.
 */
#ifndef RAHAL_GUARDIAN_REGISTRATION413
#define RAHAL_GUARDIAN_REGISTRATION413
#include <sys/types.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/syscall.h>
#include <fcntl.h>
#include <unistd.h>
#include <stdlib.h>
#include <stdio.h>
#include <errno.h>
#include <linux/stat.h>
#include <linux/openat2.h>
#include <dlfcn.h>
typedef struct {
  uint32_t abi,bytes;
  pid_t owner,guardian;
  uint64_t ownerStart,guardianStart,namespaceGeneration;
  int channel,namespaceFd;
  uint64_t rootDev,rootIno,rootMount;
  const sqlite3_api_routines *engine;
  R405VfsHost host;
} R413GuardianBinding;
/* Contract: authenticate actual Guardian; acquire and retain all native
 * lifetime/namespace/actor/storage/operation/cleanup obligations; return the
 * SAME engine pointer. Error/uncertainty retains obligations in that transport.
 * The linked supplier uses authenticated packets, never a fixture authority.
 * Missing/unbound transport remains AUTH failure before file opening. */
__attribute__((visibility("hidden"))) int rahal_guardian_transport_bind413(
  const sqlite3_api_routines *,R413GuardianBinding *);
static R413GuardianBinding r413_binding;
static atomic_uint r413_registered;
static atomic_flag r413_install_attempted413=ATOMIC_FLAG_INIT;
static uint64_t r413_process_start413(pid_t pid){
  char path[64],bytes[4096],extra;
  int n=snprintf(path,sizeof(path),"/proc/%ld/stat",(long)pid);
  if(n<=0||n>=(int)sizeof(path))return 0;
  int fd=open(path,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);if(fd<0)return 0;
  ssize_t got=read(fd,bytes,sizeof(bytes)-1),tail=got>0?read(fd,&extra,1):-1;
  int closed=close(fd)==0;
  if(got<=0||tail!=0||!closed)return 0;
  bytes[got]=0;char *p=strrchr(bytes,')');if(!p||p[1]!=' ')return 0;
  p+=2;
  for(unsigned field=3;field<22;field++){p=strchr(p,' ');if(!p)return 0;p++;}
  errno=0;char *end=NULL;unsigned long long start=strtoull(p,&end,10);
  if(errno||end==p||!end||*end!=' '||!start)return 0;
  return (uint64_t)start;
}
static int r413_same_image413(const void *symbol){
  Dl_info self={0},other={0};
  return symbol&&dladdr((void *)r405_vfs_register405,&self)&&
    dladdr(symbol,&other)&&self.dli_fbase==other.dli_fbase;
}
static int r413_canonical_root413(const char *path,size_t cap){
  const char *end=memchr(path,0,cap);
  if(!end||path[0]!='/'||end==path+1||end[-1]=='/'||strstr(path,"//")||
    strstr(path,"/./")||strstr(path,"/../")||strchr(path,'\\'))return 0;
  size_t n=(size_t)(end-path);
  return !(n>=2&&!strcmp(end-2,"/."))&&!(n>=3&&!strcmp(end-3,"/.."));
}
static int r413_binding_valid413(const R413GuardianBinding *b,
  const sqlite3_api_routines *api){
  struct ucred peer={0};socklen_t peerSize=sizeof(peer);
  int type=0;socklen_t typeSize=sizeof(type);
  struct stat pinned,named;struct statx px={0},nx={0};
  if(b->abi!=413||b->bytes!=sizeof(*b)||b->engine!=api||
    b->owner!=getpid()||b->guardian!=getppid()||
    !b->ownerStart||!b->guardianStart||!b->namespaceGeneration||
    r413_process_start413(b->owner)!=b->ownerStart||
    r413_process_start413(b->guardian)!=b->guardianStart||
    b->host.epoch!=b->ownerStart||!b->host.namespaceId||
    b->host.namespaceGeneration!=b->namespaceGeneration||
    b->channel<0||b->namespaceFd<0||
    getsockopt(b->channel,SOL_SOCKET,SO_TYPE,&type,&typeSize)||type!=SOCK_SEQPACKET||
    getsockopt(b->channel,SOL_SOCKET,SO_PEERCRED,&peer,&peerSize)||
    peerSize!=sizeof(peer)||peer.pid!=b->guardian||
    peer.uid!=geteuid()||peer.gid!=getegid()||
    !r413_canonical_root413(b->host.root,sizeof(b->host.root))||
    !r413_same_image413((const void *)rahal_guardian_transport_bind413)||
    !r413_same_image413((const void *)b->host.before)||
    !r413_same_image413((const void *)b->host.after)||
    !r413_same_image413((const void *)b->host.acquire)||
    !r413_same_image413((const void *)b->host.object_settle)||
    !r413_same_image413((const void *)b->host.ticket_settle)||
    !r413_same_image413((const void *)b->host.shm_settle)||
    !r413_same_image413((const void *)b->host.io)||
    !r413_same_image413((const void *)b->host.observe)||
    !r413_same_image413((const void *)b->host.temporary)||
    !r413_same_image413((const void *)b->host.shared)||
    fstat(b->namespaceFd,&pinned)||!S_ISDIR(pinned.st_mode)||
    pinned.st_uid!=geteuid()||(pinned.st_mode&0777)!=0700||
    (uint64_t)pinned.st_dev!=b->rootDev||(uint64_t)pinned.st_ino!=b->rootIno||
    syscall(SYS_statx,b->namespaceFd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&px)||
    !(px.stx_mask&STATX_MNT_ID)||px.stx_mnt_id!=b->rootMount)return 0;
  struct open_how how={.flags=O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC,
    .resolve=RESOLVE_NO_SYMLINKS|RESOLVE_NO_MAGICLINKS};
  int fd=(int)syscall(SYS_openat2,AT_FDCWD,b->host.root,&how,sizeof(how));
  if(fd<0)return 0;
  int same=!fstat(fd,&named)&&named.st_dev==pinned.st_dev&&named.st_ino==pinned.st_ino&&
    !syscall(SYS_statx,fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&nx)&&
    (nx.stx_mask&STATX_MNT_ID)&&nx.stx_mnt_id==px.stx_mnt_id;
  if(close(fd))same=0;
  return same; /* Root FD proof is NOT proof of a parent's database file FD. */
}
#include "guardianClientA415.node.h"
static int r413_register_guardian413(const sqlite3_api_routines *api){
  /* One installation attempt per loaded image. A concurrent environment or
   * failed/uncertain supplier call must not overwrite retained binding state. */
  if(atomic_flag_test_and_set_explicit(&r413_install_attempted413,memory_order_acquire))
    return SQLITE_MISUSE;
  memset(&r413_binding,0,sizeof(r413_binding));
  int rc=rahal_guardian_transport_bind413(api,&r413_binding);
  if(rc!=SQLITE_OK)return rc;
  if(!r413_binding_valid413(&r413_binding,api))return SQLITE_AUTH;
  rc=r405_vfs_register405(&r413_binding.host);
  if(rc==SQLITE_OK)atomic_store_explicit(&r413_registered,1,memory_order_release);
  /* Native supplier keeps charge/ownership on every failed installation.
   * Clearing this structure would not prove transport cleanup. */
  return rc;
}
#endif
