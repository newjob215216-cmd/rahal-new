/* Linux cgroup v2 containment launcher. Supervisor/this parent stay OUTSIDE;
 * only child writes its PID before fexecve of inherited verified runtime fd 3.
 * fd 4 is a bounded final receipt channel, never inherited by worker.
 * argv: parent-cgroup, memory.max, pids.max, pinned-node [node arguments...].
 * Node path is diagnostic only: execution uses fd 3, opened/hashed by supervisor.
 * No policy defaults and no post-exec migration. No SQLite dependency. */
#define _GNU_SOURCE
#include <sys/types.h>
#include <sys/stat.h>
#include <sys/wait.h>
#include <sys/random.h>
#include <sys/prctl.h>
#include <sys/vfs.h>
#include <linux/magic.h>
#include <fcntl.h>
#include <unistd.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>
#include <time.h>
extern char **environ;
static volatile sig_atomic_t interrupted=0;
static void stop(int sig) { (void)sig;interrupted=1; }
static int put(int dir,const char *file,const char *value) {
  int fd=openat(dir,file,O_WRONLY|O_CLOEXEC|O_NOFOLLOW);if(fd<0)return -1;
  size_t n=strlen(value);ssize_t wrote=write(fd,value,n);int saved=errno;
  int rc=close(fd);errno=saved;return wrote==(ssize_t)n && rc==0?0:-1;
}
static int get(int dir,const char *file,char *out,size_t cap) {
  int fd=openat(dir,file,O_RDONLY|O_CLOEXEC|O_NOFOLLOW);if(fd<0)return -1;
  ssize_t n=read(fd,out,cap-1);char extra;int excess= n<0?1:read(fd,&extra,1)!=0;
  int rc=close(fd);if(n<0 || excess || rc)return -1;out[n]=0;return 0;
}
static int exact(int dir,const char *file,const char *value) {
  char out[128];if(get(dir,file,out,sizeof(out)))return -1;
  out[strcspn(out,"\n")]=0;return strcmp(out,value)?-1:0;
}
static int number(const char *s) {
  if(!*s)return 0;
  for(const char *p=s;*p;p++)if(*p<'0'||*p>'9')return 0;
  errno=0;unsigned long long n=strtoull(s,0,10);
  return !errno && n>0 && n<=9007199254740991ULL;
}
static int word(const char *s,const char *w) {
  size_t n=strlen(w);
  for(const char *p=s;*p;p++)if((p==s||p[-1]==' '||p[-1]=='\n')&&!strncmp(p,w,n)&&
    (p[n]==0||p[n]==' '||p[n]=='\n'))return 1;
  return 0;
}
static int zero_oom(const char *s) {
  const char *names[]={"oom ","oom_kill ","oom_group_kill "};
  for(unsigned i=0;i<3;i++) {
    const char *p=strstr(s,names[i]);
    if(p && strtoull(p+strlen(names[i]),0,10)!=0)return 0;
  }
  return strstr(s,"oom ") && strstr(s,"oom_kill ");
}
static int headroom_ok(int start,uint64_t needed){
  int dir=dup(start);if(dir<0)return 0;
  for(unsigned depth=0;depth<64;depth++){
    char cap[128],used[128];struct stat here,above;struct statfs fs;
    if(get(dir,"memory.max",cap,sizeof(cap))||get(dir,"memory.current",used,sizeof(used))){close(dir);return 0;}
    if(strncmp(cap,"max",3)){
      errno=0;uint64_t maximum=strtoull(cap,0,10),current=strtoull(used,0,10);
      if(errno||current>maximum||needed>maximum-current){close(dir);return 0;}
    }
    int parent=openat(dir,"..",O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);
    if(parent<0||fstat(dir,&here)||fstat(parent,&above)||fstatfs(parent,&fs)){if(parent>=0)close(parent);close(dir);return 0;}
    close(dir);
    if(fs.f_type!=CGROUP2_SUPER_MAGIC||(here.st_dev==above.st_dev&&here.st_ino==above.st_ino)){close(parent);return 1;}
    dir=parent;
  }close(dir);return 0;
}
int main(int argc,char **argv) {
  close(5); /* verified launcher inode no longer needs to escape to Node */
  if(argc<6 || !number(argv[2]) || !number(argv[3]) || argv[4][0]!='/')return 120;
  struct stat executable;
  if(fstat(3,&executable)||!S_ISREG(executable.st_mode))return 121;
  int parent=open(argv[1],O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);
  struct statfs filesystem;
  char controllers[512],enabled[512],name[80],events[2048],peak[128],procs[1024];
  if(parent<0 || fstatfs(parent,&filesystem) || filesystem.f_type!=CGROUP2_SUPER_MAGIC ||
    get(parent,"cgroup.controllers",controllers,sizeof(controllers)) ||
    get(parent,"cgroup.subtree_control",enabled,sizeof(enabled)) ||
    !word(controllers,"memory") || !word(controllers,"pids") ||
    !word(enabled,"memory") || !word(enabled,"pids"))return 122;
  /* Explicit conservative focused-supervisor reserve. This is a pre-launch
   * headroom check, not an atomic reservation or a repository capacity grant. */
  uint64_t ceiling=strtoull(argv[2],0,10);
  if(ceiling>UINT64_MAX-268435456ULL||!headroom_ok(parent,ceiling+268435456ULL)){close(parent);return 128;}
  unsigned long nonce;if(getrandom(&nonce,sizeof(nonce),0)!=(ssize_t)sizeof(nonce))return 123;
  snprintf(name,sizeof(name),"rahal-a22-%ld-%lx",(long)getpid(),nonce);
  if(mkdirat(parent,name,0700))return 124; /* exclusive child, never adopt */
  int group=openat(parent,name,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);
  int status=0,ok=0,swap=0,oomgroup=0;pid_t child=-1,worker=-1;
  if(group<0)goto cleanup;
  if(put(group,"memory.max",argv[2])||exact(group,"memory.max",argv[2])||
    put(group,"pids.max",argv[3])||exact(group,"pids.max",argv[3]))goto cleanup;
  if(put(group,"memory.swap.max","0")||exact(group,"memory.swap.max","0"))goto cleanup;
  swap=1;
  if(put(group,"memory.oom.group","1")||exact(group,"memory.oom.group","1"))goto cleanup;
  oomgroup=1;
  if(get(group,"memory.events",events,sizeof(events))||!zero_oom(events)||
    get(group,"cgroup.procs",procs,sizeof(procs))||procs[0])goto cleanup;
  signal(SIGTERM,stop);signal(SIGINT,stop);
  child=fork();if(child<0)goto cleanup;
  if(child==0) {
    signal(SIGTERM,SIG_DFL);signal(SIGINT,SIG_DFL);
    close(4); /* no worker may fabricate the launcher's final receipt */
    pid_t original=getppid();
    if(prctl(PR_SET_PDEATHSIG,SIGKILL)||getppid()!=original||put(group,"cgroup.procs","0"))_exit(125);
    char members[128];if(get(group,"cgroup.procs",members,sizeof(members))||
      strtol(members,0,10)!=(long)getpid())_exit(125);
    if(dup2(group,8)<0||fcntl(8,F_SETFD,0))_exit(125);
    if(group!=8)close(group);
    close(parent);
    if(fcntl(3,F_SETFD,FD_CLOEXEC))_exit(126);
    /* fexecve uses the same inode whose bytes the supervisor hashed. */
    fexecve(3,&argv[4],environ);_exit(126);
  }
  worker=child;
  if(dprintf(4,"A23_START worker=%ld group=%s memory=%s pids=%s swap=%d oomgroup=%d\n",
    (long)worker,name,argv[2],argv[3],swap,oomgroup)<0){put(group,"cgroup.kill","1");}
  for(;;) {
    pid_t result=waitpid(child,&status,0);
    if(result==child)break;
    if(result<0&&errno==EINTR) { if(interrupted) { put(group,"cgroup.kill","1");kill(child,SIGKILL); }continue; }
    goto cleanup;
  }
  child=-1;
  /* Node threads must all have exited. Descendants are killed and never accepted. */
  if(get(group,"cgroup.procs",procs,sizeof(procs))||procs[0])goto cleanup;
  if(get(group,"memory.events",events,sizeof(events))||!zero_oom(events)||
    get(group,"memory.peak",peak,sizeof(peak)))goto cleanup;
  ok=!interrupted&&WIFEXITED(status)&&WEXITSTATUS(status)==0;
cleanup:
  if(group>=0) {
    if(!ok)put(group,"cgroup.kill","1");
    if(child>0) { kill(child,SIGKILL);while(waitpid(child,&status,0)<0&&errno==EINTR){} }
    int empty=0;
    for(unsigned i=0;i<100;i++) {
      if(!get(group,"cgroup.procs",procs,sizeof(procs))&&!procs[0]) { empty=1;break; }
      struct timespec pause={0,10000000};nanosleep(&pause,0);
    }
    if(!empty)ok=0;
    /* Capture final kernel evidence on refusal as well. A worker death alone
     * never constitutes the expected negative-test receipt. */
    char final_events[2048]="",final_peak[128]="";
    int final_ok=!get(group,"memory.events",final_events,sizeof(final_events))&&
      !get(group,"memory.peak",final_peak,sizeof(final_peak));
    close(group);
    int removed=unlinkat(parent,name,AT_REMOVEDIR)==0;
    if(!removed)ok=0;
    if(final_ok){
      final_peak[strcspn(final_peak,"\n")]=0;
      dprintf(4,"A23_FINAL worker=%ld status=%d empty=%d removed=%d peak=%s events=",
        (long)worker,status,empty,removed,final_peak);
      for(size_t i=0;final_events[i];i++)dprintf(4,"%02x",(unsigned char)final_events[i]);
      dprintf(4,"\n");
    }else ok=0;
  }
  close(parent);
  /* Native fixed-size receipt; kernel event evidence serialized without an
   * unbounded log. Missing receipt always means refusal/lease uncertainty. */
  if(ok) {
    peak[strcspn(peak,"\n")]=0;
    if(dprintf(4,"A22_EXIT_V1 code=0 worker=%ld group=%s placed=1 oom=0 oom_kill=0 peak=%s swap=%d oomgroup=%d empty=1 removed=1\n",
      (long)worker,name,peak,swap,oomgroup)<0)return 127;
  }
  return ok?0:127;
}
