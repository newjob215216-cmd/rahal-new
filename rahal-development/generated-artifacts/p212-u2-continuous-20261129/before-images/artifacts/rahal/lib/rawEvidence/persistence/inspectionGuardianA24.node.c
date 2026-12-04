/* Private fixture guardian. Never opens SQLite or the original database.
 * fd9 retains the A16 flock; fd10 pins Scratch directory. Node only runs under
 * supervisor/worker cgroups. The native guardian remains under the recorded,
 * independently finite parent boundary so it survives either inner OOM. */
#define _GNU_SOURCE
#include <sys/types.h>
#include <sys/stat.h>
#include <sys/statfs.h>
#include <sys/wait.h>
#include <sys/mman.h>
#include <sys/prctl.h>
#include <sys/resource.h>
#include <linux/magic.h>
#include <fcntl.h>
#include <unistd.h>
#include <signal.h>
#include <poll.h>
#include <stdio.h>
#include <stdlib.h>
#include <errno.h>
#include <time.h>
#include "inspectionSha256A24.node.h"
extern char **environ;
static volatile sig_atomic_t stopped=0;
static void stop(int s){(void)s;stopped=1;}
static int get(int dir,const char*name,char*b,size_t cap){
  int f=openat(dir,name,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);if(f<0)return -1;
  ssize_t n=read(f,b,cap-1);char extra;int rc=n<0||read(f,&extra,1)!=0;close(f);
  if(rc)return -1;
  b[n]=0;return 0;
}
static int put(int dir,const char*name,const char*value){
  int f=openat(dir,name,O_WRONLY|O_NOFOLLOW|O_CLOEXEC);if(f<0)return -1;
  size_t n=strlen(value);int ok=write(f,value,n)==(ssize_t)n;close(f);return ok?0:-1;
}
static int setting(int d,const char*n,const char*v){char b[128];return put(d,n,v)||get(d,n,b,sizeof(b))||strncmp(b,v,strlen(v))||b[strlen(v)]!='\n';}
static void quoted(int fd,const char*s){
  dprintf(fd,"\"");for(;*s;s++){unsigned char c=(unsigned char)*s;if(c=='"'||c=='\\')dprintf(fd,"\\%c",c);
    else if(c<32)dprintf(fd,"\\u%04x",c);else dprintf(fd,"%c",c);}dprintf(fd,"\"");
}
static int evidence(int output,int d){
  const char*names[]={"memory.current","memory.peak","memory.stat","memory.events","memory.events.local","cgroup.procs","cgroup.events","memory.max","memory.swap.max","pids.max"};
  char b[16384];dprintf(output,"{");
  for(unsigned n=0;n<sizeof(names)/sizeof(names[0]);n++){
    if(get(d,names[n],b,sizeof(b)))return -1;
    if(n)dprintf(output,",");
    quoted(output,names[n]);dprintf(output,":");quoted(output,b);
  }dprintf(output,"}");return 0;
}
static int seal_copy(int source,const char*expected){
  struct stat a,b;if(fstat(source,&a)||!S_ISREG(a.st_mode)||a.st_size<=0||a.st_size>268435456)return -1;
  int fd=memfd_create("rahal-a24-immutable",MFD_CLOEXEC|MFD_ALLOW_SEALING);if(fd<0)return -1;
  A24Sha hash;a24sha_init(&hash);unsigned char buf[65536];off_t at=0;
  while(at<a.st_size){
    ssize_t n=pread(source,buf,sizeof(buf),at);if(n<=0)goto refused;a24sha_update(&hash,buf,(size_t)n);
    for(ssize_t done=0;done<n;){ssize_t w=write(fd,buf+done,(size_t)(n-done));if(w<=0)goto refused;done+=w;}at+=n;
  }
  char digest[65];a24sha_final(&hash,digest);
  if(strcmp(digest,expected)||fstat(source,&b)||a.st_dev!=b.st_dev||a.st_ino!=b.st_ino||a.st_size!=b.st_size||
    a.st_mtim.tv_sec!=b.st_mtim.tv_sec||a.st_mtim.tv_nsec!=b.st_mtim.tv_nsec||
    a.st_ctim.tv_sec!=b.st_ctim.tv_sec||a.st_ctim.tv_nsec!=b.st_ctim.tv_nsec||fchmod(fd,0500))goto refused;
  int seals=F_SEAL_WRITE|F_SEAL_GROW|F_SEAL_SHRINK|F_SEAL_SEAL;
  if(fcntl(fd,F_ADD_SEALS,seals)||(fcntl(fd,F_GET_SEALS)&seals)!=seals)goto refused;
  return fd;
refused:close(fd);return -1;
}
static int enter(int d,const char*memory,const char*pids){
  char b[128];struct statfs fs;
  if(fstatfs(d,&fs)||fs.f_type!=CGROUP2_SUPER_MAGIC||get(d,"memory.max",b,sizeof(b))||strtoull(b,0,10)!=strtoull(memory,0,10)||
    get(d,"pids.max",b,sizeof(b))||strtoull(b,0,10)!=strtoull(pids,0,10)||
    get(d,"memory.swap.max",b,sizeof(b))||strcmp(b,"0\n")||get(d,"memory.oom.group",b,sizeof(b))||strcmp(b,"1\n")||
    put(d,"cgroup.procs","0")||get(d,"cgroup.procs",b,sizeof(b))||strtol(b,0,10)!=(long)getpid())return -1;
  return 0;
}
static int empty(int d){char b[1024];return !get(d,"cgroup.procs",b,sizeof(b))&&!b[0];}
static int zero_oom(int d){char b[4096];if(get(d,"memory.events",b,sizeof(b)))return 0;
  const char*n[]={"oom ","oom_kill ","oom_group_kill "};for(unsigned i=0;i<3;i++){char*p=strstr(b,n[i]);if(!p||strtoull(p+strlen(n[i]),0,10))return 0;}return 1;}
static int configure(int d,const char*m,const char*p){
  return setting(d,"memory.max",m)||setting(d,"memory.swap.max","0")||setting(d,"memory.oom.group","1")||setting(d,"pids.max",p);
}
static int safe_headroom(int d){
  int current=dup(d);if(current<0)return -1;
  for(unsigned n=0;n<64;n++){
    char max[128],used[128];struct stat a,b;struct statfs fs;
    if(get(current,"memory.max",max,sizeof(max))||get(current,"memory.current",used,sizeof(used))){close(current);return -1;}
    if(strncmp(max,"max",3)){uint64_t m=strtoull(max,0,10),u=strtoull(used,0,10);
      if(u>m||805306368ULL>m-u){close(current);return -1;}}
    int parent=openat(current,"..",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
    if(parent<0||fstat(current,&a)||fstat(parent,&b)||fstatfs(parent,&fs)){if(parent>=0)close(parent);close(current);return -1;}
    close(current);if(fs.f_type!=CGROUP2_SUPER_MAGIC||(a.st_ino==b.st_ino&&a.st_dev==b.st_dev)){close(parent);return 0;}current=parent;
  }close(current);return -1;
}
int main(int argc,char**argv){
  if(argc>1&&!strcmp(argv[1],"--worker")){
    if(enter(8,"536870912","16"))return 121;
    char*args[]={"approved-node","--preserve-symlinks-main","/proc/self/fd/4","worker",argc>2?argv[2]:"",0};
    fexecve(3,args,environ);return 122;
  }
  /* parent-cgroup, scratch-directory, nonce, deadline-ms, six artifact hashes */
  if(argc!=11)return 120;
  char *end=0;long timeout=strtol(argv[4],&end,10);
  if(*end||timeout<100||timeout>30000||strlen(argv[3])!=64)return 120;
  int parent=open(argv[1],O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
  struct stat pinned,named;struct statfs fs;
  if(parent<0||fstatfs(parent,&fs)||fs.f_type!=CGROUP2_SUPER_MAGIC||safe_headroom(parent)||
    fstat(10,&pinned)||lstat(argv[2],&named)||!S_ISDIR(pinned.st_mode)||pinned.st_dev!=named.st_dev||pinned.st_ino!=named.st_ino||
    (pinned.st_mode&0777)!=0700)return 123;
  char name[96];snprintf(name,sizeof(name),"rahal-a24-%ld-%.*s",(long)getpid(),12,argv[3]);
  if(mkdirat(parent,name,0700))return 124;
  int run=openat(parent,name,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC),sup=-1,work=-1,status=0,success=0,clean=0;
  pid_t supervisor=-1;int reaped=0;
  if(run<0||configure(run,"805306368","48")||put(run,"cgroup.subtree_control","+memory +pids")||
    mkdirat(run,"supervisor",0700)||mkdirat(run,"worker",0700))goto finish;
  sup=openat(run,"supervisor",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
  work=openat(run,"worker",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
  if(sup<0||work<0||configure(sup,"268435456","24")||configure(work,"536870912","16"))goto finish;
  if(prctl(PR_SET_CHILD_SUBREAPER,1))goto finish;
  signal(SIGTERM,stop);signal(SIGINT,stop);
  supervisor=fork();if(supervisor<0)goto finish;
  if(supervisor==0){
    signal(SIGTERM,SIG_DFL);signal(SIGINT,SIG_DFL);
    if(enter(sup,"268435456","24"))_exit(125);
    int fds[]={3,4,5,6,7,11},copied[6];
    for(unsigned n=0;n<6;n++){copied[n]=seal_copy(fds[n],argv[5+n]);if(copied[n]<0)_exit(126);}
    for(unsigned n=0;n<6;n++)if(dup2(copied[n],fds[n])<0||fcntl(fds[n],F_SETFD,0))_exit(126);
    for(unsigned n=0;n<6;n++)close(copied[n]);
    if(dup2(sup,8)<0||dup2(work,10)<0||dup2(run,12)<0||
      fcntl(8,F_SETFD,0)||fcntl(10,F_SETFD,0)||fcntl(12,F_SETFD,0))_exit(126);
    close(9); /* only outer native guardian and original owner hold the lease */
    setenv("LD_PRELOAD","/proc/self/fd/11",1);unsetenv("LD_LIBRARY_PATH");unsetenv("NODE_OPTIONS");
    char config[8192];int n=snprintf(config,sizeof(config),"{\"scratch\":\"%s/catalog.sqlite\",\"nonce\":\"%s\"}",argv[2],argv[3]);
    if(n<=0||(size_t)n>=sizeof(config))_exit(126);
    char*args[]={"approved-node","--preserve-symlinks-main","/proc/self/fd/4","supervisor",config,0};
    fexecve(3,args,environ);_exit(126);
  }
  dprintf(8,"{\"event\":\"start\",\"guardian\":%ld,\"supervisor\":%ld,\"group\":",(long)getpid(),(long)supervisor);quoted(8,name);dprintf(8,"}\n");
  struct timespec begin;clock_gettime(CLOCK_MONOTONIC,&begin);
  while(!reaped){
    pid_t p=waitpid(supervisor,&status,WNOHANG);
    if(p==supervisor){reaped=1;break;}if(p<0&&errno!=EINTR)break;
    struct timespec now;clock_gettime(CLOCK_MONOTONIC,&now);
    long elapsed=(now.tv_sec-begin.tv_sec)*1000+(now.tv_nsec-begin.tv_nsec)/1000000;
    if(stopped||elapsed>timeout){put(work,"cgroup.kill","1");put(sup,"cgroup.kill","1");}
    struct timespec pause={0,5000000};nanosleep(&pause,0);
  }
  success=reaped&&!stopped&&WIFEXITED(status)&&WEXITSTATUS(status)==0&&empty(sup)&&empty(work)&&zero_oom(sup)&&zero_oom(work)&&zero_oom(run);
finish:
  if(work>=0)put(work,"cgroup.kill","1");
  if(sup>=0)put(sup,"cgroup.kill","1");
  int no_children=0;pid_t descendant_pid[48];int descendant_status[48];unsigned descendant_count=0;
  for(unsigned n=0;n<200;n++){
    int childStatus;pid_t child;
    while((child=waitpid(-1,&childStatus,WNOHANG))>0){
      if(descendant_count<48){descendant_pid[descendant_count]=child;descendant_status[descendant_count++]=childStatus;}
    }
    no_children=child<0&&errno==ECHILD;
    if(no_children&&(sup<0||empty(sup))&&(work<0||empty(work)))break;
    struct timespec pause={0,5000000};nanosleep(&pause,0);
  }
  int drained=no_children&&(sup<0||empty(sup))&&(work<0||empty(work));if(!drained)success=0;
  /* Original owner verifies source continuity/digests while retaining its
   * own flock reference. Never delete Scratch before this normal-path ACK. */
  dprintf(8,"{\"event\":\"drained\",\"guardian\":%ld,\"drained\":%d}\n",(long)getpid(),drained);
  struct pollfd ack={0,POLLIN,0};unsigned char source_ack=0;
  int acknowledged=poll(&ack,1,10000)==1&&read(0,&source_ack,1)==1&&source_ack==1;
  if(!acknowledged)success=0;
  dprintf(8,"{\"event\":\"final\",\"guardian\":%ld,\"supervisor\":%ld,\"waitStatus\":%d,\"drained\":%d,\"noChildren\":%d,\"sourceVerifiedAck\":%d,\"success\":%d,\"reapedDescendants\":[",
    (long)getpid(),(long)supervisor,status,drained,no_children,acknowledged,success);
  for(unsigned n=0;n<descendant_count;n++){
    if(n)dprintf(8,",");
    dprintf(8,"{\"pid\":%ld,\"waitStatus\":%d}",(long)descendant_pid[n],descendant_status[n]);
  }
  dprintf(8,"],\"supervisorMemory\":");
  if(sup>=0){if(evidence(8,sup))success=0;}else dprintf(8,"null");
  dprintf(8,",\"workerMemory\":");if(work>=0){if(evidence(8,work))success=0;}else dprintf(8,"null");
  dprintf(8,",\"aggregateMemory\":");if(run>=0){if(evidence(8,run))success=0;}else dprintf(8,"null");
#ifdef RAHAL_A30_REGISTERED_CLEANUP
  /* The A30 early Guardian owns the creation registry. This auxiliary
   * Guardian proves drain and source ACK only; it cannot delete Scratch.
   * Original copier, reader and kernel drain above are unchanged. */
  clean=drained&&acknowledged&&!fstat(10,&pinned)&&!lstat(argv[2],&named)&&
    pinned.st_dev==named.st_dev&&pinned.st_ino==named.st_ino;
#else
  if(drained&&!fstat(10,&pinned)&&!lstat(argv[2],&named)&&pinned.st_dev==named.st_dev&&pinned.st_ino==named.st_ino){
    const char*files[]={"catalog.sqlite","catalog.sqlite-wal","catalog.sqlite-shm","catalog.sqlite-journal"};clean=1;
    for(unsigned n=0;n<4;n++)if(unlinkat(10,files[n],0)&&errno!=ENOENT)clean=0;
    if(clean&&rmdir(argv[2]))clean=0;
  }
#endif
  if(sup>=0)close(sup);
  if(work>=0)close(work);
  int removed=run>=0&&!unlinkat(run,"supervisor",AT_REMOVEDIR)&&!unlinkat(run,"worker",AT_REMOVEDIR);
  if(run>=0)close(run);
  if(!removed||unlinkat(parent,name,AT_REMOVEDIR))removed=0;
  close(parent);close(10);
#ifdef RAHAL_A30_REGISTERED_CLEANUP
  dprintf(8,",\"scratchDeleted\":0,\"scratchCleanupDelegated\":%d,\"groupsRemoved\":%d}\n",clean,removed);
#else
  dprintf(8,",\"scratchDeleted\":%d,\"groupsRemoved\":%d}\n",clean,removed);
#endif
  /* Last guardian lease reference closes only after kernel drain and deletion.
   * Quarantine unresolved cleanup rather than permitting premature release. */
  if(!drained||!clean){for(;;)pause();}
  for(int fd=3;fd<=7;fd++)close(fd);
  close(11);close(0);close(1);close(2);close(8);
  close(9);
  return success&&removed?0:127;
}
