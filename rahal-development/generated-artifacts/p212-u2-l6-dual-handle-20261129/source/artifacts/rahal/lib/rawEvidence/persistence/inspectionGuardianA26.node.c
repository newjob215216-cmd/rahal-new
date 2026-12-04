/* Integrates finite guardian controls with the RETAINED A24 main, unchanged.
 * Fork-before-AS-clamp is required so Node children can establish their own
 * independently measured limits. This artifact is separately manifested. */
#define _GNU_SOURCE
#include <unistd.h>
#include <stdlib.h>
static pid_t a26_fork(void);
static int a26_setenv(const char*,const char*,int);
static ssize_t a26_read(int,void*,size_t);
static int a26_unlinkat(int,const char*,int);
#ifndef RAHAL_A30_REGISTERED_CLEANUP
static int a26_rmdir(const char*);
#endif
#define fork a26_fork
#define setenv a26_setenv
#define read a26_read
#define unlinkat a26_unlinkat
#define rmdir a26_rmdir
#define main retained_a24_main
#include "inspectionGuardianA24.node.c"
#undef main
#undef setenv
#undef fork
#undef read
#undef unlinkat
#undef rmdir
#include <dirent.h>
static int guard=-1;
static uint64_t cold_as=0,margin=0;
static pid_t guardian_pid=0;static int source_acknowledged=0;
static ssize_t a26_read(int fd,void *p,size_t n){
  ssize_t got=read(fd,p,n);
  if(getpid()==guardian_pid&&fd==0&&n==1&&got==1&&*(unsigned char*)p==1)source_acknowledged=1;
  return got;
}
static int a26_unlinkat(int dir,const char *path,int flags){
  if(getpid()==guardian_pid&&flags==0&&!source_acknowledged){errno=EPERM;return -1;}
  return unlinkat(dir,path,flags);
}
#ifndef RAHAL_A30_REGISTERED_CLEANUP
static int a26_rmdir(const char *path){
  if(getpid()==guardian_pid&&!source_acknowledged){errno=EPERM;return -1;}
  return rmdir(path);
}
#endif
static uint64_t current_as(void){
  FILE *f=fopen("/proc/self/statm","r");unsigned long n=0;if(!f||fscanf(f,"%lu",&n)!=1)_exit(111);fclose(f);
  return (uint64_t)n*(uint64_t)sysconf(_SC_PAGESIZE);
}
static void need26(int ok,const char *why){if(!ok){dprintf(2,"A26_GUARDIAN_REFUSED:%s:%d\n",why,errno);_exit(112);}}
static void clamp_and_probe(void){
  cold_as=current_as();struct rlimit lim={cold_as+margin,cold_as+margin},readback;
  need26(!setrlimit(RLIMIT_AS,&lim)&&!getrlimit(RLIMIT_AS,&readback)&&readback.rlim_cur==lim.rlim_cur&&readback.rlim_max==lim.rlim_max,"AS");
  uint64_t at=current_as(),remaining=(lim.rlim_cur-at)&~4095ULL;
  void *exact=mmap(NULL,(size_t)remaining,PROT_NONE,MAP_PRIVATE|MAP_ANONYMOUS,-1,0);need26(exact!=MAP_FAILED,"AS-exact");
  errno=0;void *over=mmap(NULL,4096,PROT_NONE,MAP_PRIVATE|MAP_ANONYMOUS,-1,0);
  int denied=over==MAP_FAILED&&errno==ENOMEM;if(over!=MAP_FAILED)munmap(over,4096);
  need26(!munmap(exact,(size_t)remaining)&&denied,"AS-over");
  dprintf(2,"{\"a26GuardianAS\":{\"pid\":%ld,\"baseline\":%llu,\"margin\":%llu,\"soft\":%llu,\"hard\":%llu,\"exactMmap\":true,\"onePageOverENOMEM\":true}}\n",
    (long)getpid(),(unsigned long long)cold_as,(unsigned long long)margin,(unsigned long long)lim.rlim_cur,(unsigned long long)lim.rlim_max);
}
static pid_t a26_fork(void){
  int gate[2];need26(!pipe2(gate,O_CLOEXEC),"AS-gate");
  pid_t p=fork();
  if(p>0){
    close(gate[0]);clamp_and_probe();
    need26(write(gate[1],"\1",1)==1,"AS-gate-release");close(gate[1]);
  }else if(p==0){
    close(gate[1]);unsigned char ready=0;
    need26(read(gate[0],&ready,1)==1&&ready==1,"AS-gate-read");close(gate[0]);
  }else{close(gate[0]);close(gate[1]);}
  return p;
}
static int preload(void){
  int source=open(A26_SHIM_PATH,O_RDONLY|O_CLOEXEC|O_NOFOLLOW);
  if(source<0)return -1;
  int sealed=seal_copy(source,A26_SHIM_SHA);close(source);return sealed;
}
static int a26_setenv(const char *key,const char *value,int overwrite){
  if(strcmp(key,"LD_PRELOAD"))return setenv(key,value,overwrite);
  int sealed=preload();if(sealed<0)return -1;
  if(fcntl(sealed,F_SETFD,0)){close(sealed);return -1;}
  char v[256];int n=snprintf(v,sizeof(v),"%s:/proc/self/fd/%d",value,sealed);
  if(n<=0||(size_t)n>=sizeof(v))return -1;
  return setenv(key,v,overwrite);
}
int main(int argc,char **argv){
  if(argc>1&&!strcmp(argv[1],"--worker")){
    need26(!a26_setenv("LD_PRELOAD","/proc/self/fd/11",1),"worker-preload");
    return retained_a24_main(argc,argv);
  }
  need26(argc==11,"arguments");
  guardian_pid=getpid();
  int parent=open(argv[1],O_RDONLY|O_CLOEXEC|O_DIRECTORY|O_NOFOLLOW);need26(parent>=0,"parent");
  guard=openat(parent,"guardian",O_RDONLY|O_CLOEXEC|O_DIRECTORY|O_NOFOLLOW);need26(guard>=0,"guardian");
  need26(!put(guard,"cgroup.procs","0"),"enter-before-measure");
  char used[128],value[64];need26(!get(guard,"memory.current",used,sizeof(used)),"cold-memory");
  margin=8388608ULL+6ULL*65536+96ULL*4096+1048576+1048576;
  uint64_t cap=(strtoull(used,NULL,10)+margin+4095)&~4095ULL;
  need26(cap<=33554432ULL,"bootstrap-ceiling");
  snprintf(value,sizeof(value),"%llu",(unsigned long long)cap);
  need26(!setting(guard,"memory.max",value)&&!setting(guard,"memory.swap.max","0")&&
    !setting(guard,"pids.max","4")&&!setting(guard,"memory.oom.group","0")&&!put(guard,"cgroup.procs","0"),"controls");
  char members[128];need26(!get(guard,"cgroup.procs",members,sizeof(members))&&strtol(members,NULL,10)==(long)getpid(),"membership-readback");
  struct rlimit stack={8388608,8388608},fds={96,96};
  need26(!setrlimit(RLIMIT_STACK,&stack)&&!setrlimit(RLIMIT_NOFILE,&fds),"stack-fds");
  dprintf(2,"{\"a26GuardianCold\":{\"pid\":%ld,\"memoryMax\":%llu,\"memoryMargin\":%llu,\"fdMax\":96,\"stackMax\":8388608,\"outsideWorkOOMGroup\":true}}\n",
    (long)getpid(),(unsigned long long)cap,(unsigned long long)margin);
  char procpath[128],membership[4096],start[4096];
  snprintf(procpath,sizeof(procpath),"/proc/%ld/cgroup",(long)getpid());
  need26(!get(AT_FDCWD,procpath,membership,sizeof(membership)),"membership");
  snprintf(procpath,sizeof(procpath),"/proc/%ld/stat",(long)getpid());
  need26(!get(AT_FDCWD,procpath,start,sizeof(start)),"start-identity");
  dprintf(2,"{\"a26GuardianIdentity\":{\"membership\":");quoted(2,membership);dprintf(2,",\"startIdentity\":");quoted(2,start);dprintf(2,"}}\n");
  close(parent);
  return retained_a24_main(argc,argv);
}
