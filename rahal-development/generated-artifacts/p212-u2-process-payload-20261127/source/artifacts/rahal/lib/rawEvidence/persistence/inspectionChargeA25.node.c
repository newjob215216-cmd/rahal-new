/* Focused native model experiment, not an application inspector. A24 unchanged.
 * Reuse its byte-hash/cgroup helpers; the legacy entry is never dispatched. */
#define main retained_a24_guardian_entry
#include "inspectionGuardianA24.node.c"
#undef main
#include <sys/socket.h>
#include <sys/file.h>
#include <sys/mount.h>
#include <sys/statvfs.h>
#include <sched.h>
enum { EXTENT=16*1024*1024, CHUNK=65536 };
typedef struct {pid_t pid;uint64_t dev,ino,size;int flags;char hash[65];} Message;
static void require(int ok,const char*s){if(!ok){dprintf(2,"A25_REFUSED:%s:%d\n",s,errno);_exit(91);}}
static void proc_text(const char*path,char*b,size_t cap){
  int fd=open(path,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);require(fd>=0,"proc-open");size_t used=0;
  for(;;){require(used<cap-1,"proc-bound");ssize_t n=read(fd,b+used,cap-1-used);require(n>=0,"proc-read");
    if(!n)break;
    used+=(size_t)n;}b[used]=0;close(fd);
}
static void transfer(int fd,void*b,size_t n,int sending){
  struct pollfd p={fd,sending?POLLOUT:POLLIN,0};
  while(n){require(poll(&p,1,10000)==1,"channel-timeout");
    ssize_t k=sending?write(fd,b,n):read(fd,b,n);require(k>0,"channel-eof");b=(char*)b+k;n-=(size_t)k;}
}
static void command(int fd,char c){transfer(fd,&c,1,1);}
static char receive(int fd){char c;transfer(fd,&c,1,0);return c;}
static uint64_t vas(void){
  char b[256];require(!get(AT_FDCWD,"/proc/self/statm",b,sizeof(b)),"statm");
  return strtoull(b,0,10)*(uint64_t)sysconf(_SC_PAGESIZE);
}
static uint64_t round_page(uint64_t n){return(n+4095)&~4095ULL;}
static void parent_headroom(int fd,uint64_t required){
  int current=dup(fd);require(current>=0,"ancestor-start");
  for(unsigned n=0;n<64;n++){
    char max[128],used[128];struct stat a,b;struct statfs fs;
    require(!get(current,"memory.max",max,sizeof(max))&&!get(current,"memory.current",used,sizeof(used)),"ancestor-counters");
    if(strncmp(max,"max",3)){uint64_t m=strtoull(max,0,10),u=strtoull(used,0,10);require(u<=m&&required<=m-u,"complete-ancestor-headroom");}
    int parent=openat(current,"..",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
    require(parent>=0&&!fstat(current,&a)&&!fstat(parent,&b)&&!fstatfs(parent,&fs),"ancestor-identity");
    close(current);if(fs.f_type!=CGROUP2_SUPER_MAGIC||(a.st_dev==b.st_dev&&a.st_ino==b.st_ino)){close(parent);return;}current=parent;
  }require(0,"ancestor-depth");
}
static void owner_memory(uint64_t cap){
  parent_headroom(4,805306368+cap);
  char value[64];snprintf(value,sizeof(value),"%llu",(unsigned long long)(805306368+cap));
  require(!setting(5,"memory.max",value),"complete-cap-readback");
  snprintf(value,sizeof(value),"%llu",(unsigned long long)cap);require(!setting(7,"memory.max",value),"owner-cap-readback");
}
static uint64_t address_limit(uint64_t margin){
  uint64_t before=vas();struct rlimit old,now;
  require(!getrlimit(RLIMIT_AS,&old)&&before<=UINT64_MAX-margin,"as-baseline");
  struct rlimit next={before+margin,before+margin};
  require(!setrlimit(RLIMIT_AS,&next)&&!getrlimit(RLIMIT_AS,&now)
    &&now.rlim_cur==next.rlim_cur&&now.rlim_max==next.rlim_max,"as-readback");
  return before;
}
static void joined(int fd){require(!put(fd,"cgroup.procs","0"),"join");
  char b[256];require(!get(fd,"cgroup.procs",b,sizeof(b)),"membership");
  int found=0;char*save=0;for(char*line=strtok_r(b,"\n",&save);line;line=strtok_r(NULL,"\n",&save))if(strtol(line,0,10)==getpid())found=1;
  require(found,"exact-membership");}
static int no_local_limit_oom(int fd){
  char b[4096];if(get(fd,"memory.events.local",b,sizeof(b)))return 0;
  char*line=strstr(b,"oom ");return line&&strtoull(line+4,0,10)==0;
}
static void configured(int fd,uint64_t memory,int pids){
  char m[64],p[32];snprintf(m,sizeof(m),"%llu",(unsigned long long)memory);snprintf(p,sizeof(p),"%d",pids);
  require(!configure(fd,m,p),"effective-controls");
}
static void hash_fd(int fd,uint64_t size,char out[65]){
  unsigned char b[CHUNK];A24Sha s;a24sha_init(&s);
  for(uint64_t at=0;at<size;){size_t n=size-at>sizeof(b)?sizeof(b):(size_t)(size-at);
    require(pread(fd,b,n,(off_t)at)==(ssize_t)n,"hash-read");a24sha_update(&s,b,n);at+=n;}a24sha_final(&s,out);
}
static void touch(void*p,size_t n){volatile unsigned char sum=0;for(size_t at=0;at<n;at+=4096)sum^=((volatile unsigned char*)p)[at];(void)sum;}
static void check_map(void*p,size_t n,const char*expected){
  require(p!=MAP_FAILED,"readonly-map");touch(p,n);A24Sha s;char h[65];a24sha_init(&s);a24sha_update(&s,p,n);a24sha_final(&s,h);
  require(!strcmp(h,expected),"mapped-hash");
}
static void proc_record(pid_t pid){
  char path[96],b[65536];dprintf(1,"{\"pid\":%ld",(long)pid);
  const char*names[]={"status","smaps_rollup","maps"};
  for(unsigned i=0;i<3;i++){snprintf(path,sizeof(path),"/proc/%ld/%s",(long)pid,names[i]);
    proc_text(path,b,sizeof(b));dprintf(1,",");quoted(1,names[i]);dprintf(1,":");quoted(1,b);}
  snprintf(path,sizeof(path),"/proc/%ld/smaps",(long)pid);proc_text(path,b,sizeof(b));
  char relevant[32768];size_t used=0;int include=0;char*save=0;
  for(char*line=strtok_r(b,"\n",&save);line;line=strtok_r(NULL,"\n",&save)){
    unsigned long start,end;if(sscanf(line,"%lx-%lx",&start,&end)==2)include=strstr(line,"rahal-a25-shared")!=NULL;
    if(include){size_t n=strlen(line);require(used+n+2<sizeof(relevant),"smaps-bound");memcpy(relevant+used,line,n);used+=n;relevant[used++]='\n';}
  }relevant[used]=0;dprintf(1,",\"sharedMappings\":");quoted(1,relevant);
  dprintf(1,"}");
}
static void phase(const char*name,pid_t supervisor,pid_t worker){
  dprintf(1,"{\"phase\":");quoted(1,name);dprintf(1,",\"owner\":");proc_record(getpid());
  if(supervisor>0){dprintf(1,",\"supervisor\":");proc_record(supervisor);}
  if(worker>0){dprintf(1,",\"worker\":");proc_record(worker);}
  dprintf(1,",\"ownerGroup\":");require(!evidence(1,7),"owner-evidence");
  dprintf(1,",\"supervisorGroup\":");require(!evidence(1,8),"sup-evidence");
  dprintf(1,",\"workerGroup\":");require(!evidence(1,9),"worker-evidence");
  dprintf(1,",\"workAggregate\":");require(!evidence(1,6),"work-evidence");
  dprintf(1,",\"completeAggregate\":");require(!evidence(1,5),"total-evidence");dprintf(1,"}\n");
}
static void worker_role(int socket,int memfd,int aggregate){
  joined(9);void*pressure=0;
  if(aggregate){pressure=mmap(0,512ULL*1024*1024,PROT_READ|PROT_WRITE,MAP_PRIVATE|MAP_ANONYMOUS|MAP_NORESERVE,-1,0);require(pressure!=MAP_FAILED,"worker-pressure-reserve");}
  uint64_t baseline=address_limit(268435456);struct stat st;require(!fstat(memfd,&st),"worker-fstat");
  Message m={.pid=getpid(),.dev=st.st_dev,.ino=st.st_ino,.size=st.st_size};hash_fd(memfd,st.st_size,m.hash);
  m.flags=(int)(baseline/4096);transfer(socket,&m,sizeof(m),1);
  void*map=MAP_FAILED,*cow=MAP_FAILED;
  for(;;){char c=receive(socket);
    if(c=='m'){map=mmap(0,EXTENT,PROT_READ,MAP_SHARED,memfd,0);check_map(map,EXTENT,m.hash);}
    else if(c=='r'){for(int i=0;i<8;i++){void*v=mmap(0,EXTENT,PROT_READ,MAP_SHARED,memfd,0);check_map(v,EXTENT,m.hash);require(!munmap(v,EXTENT),"remap-unmap");}}
    else if(c=='p'){
      cow=mmap(0,EXTENT,PROT_READ|PROT_WRITE,MAP_PRIVATE,memfd,0);require(cow!=MAP_FAILED,"private-cow-control");
      ((unsigned char*)cow)[0]^=1;char h[65];hash_fd(memfd,EXTENT,h);require(!strcmp(h,m.hash),"cow-cannot-change-file");
    }else if(c=='d'){require(cow!=MAP_FAILED&&!munmap(cow,EXTENT),"drop-cow");cow=MAP_FAILED;}
    else if(c=='v'){
      unsigned char x=0;errno=0;require(pwrite(memfd,&x,1,0)<0&&errno==EPERM,"sealed-write");
      errno=0;require(ftruncate(memfd,EXTENT+4096)<0&&errno==EPERM,"sealed-grow");
      errno=0;require(ftruncate(memfd,EXTENT-4096)<0&&errno==EPERM,"sealed-shrink");
      void*v=mmap(0,EXTENT,PROT_READ|PROT_WRITE,MAP_SHARED,memfd,0);require(v==MAP_FAILED,"sealed-shared-write");
      require(mprotect(map,EXTENT,PROT_READ|PROT_WRITE)<0,"shared-protection-upgrade");
      int wrong=memfd_create("a25-unsealed-negative",MFD_ALLOW_SEALING|MFD_CLOEXEC);require(wrong>=0&&!ftruncate(wrong,4096),"negative-create");
      struct stat other;require(!fstat(wrong,&other)&&(other.st_dev!=st.st_dev||other.st_ino!=st.st_ino),"unexpected-inode");
      require(fcntl(wrong,F_GET_SEALS)==0,"missing-seals-detected");
      v=mmap(0,4096,PROT_READ|PROT_WRITE,MAP_SHARED,wrong,0);require(v!=MAP_FAILED,"negative-writable-map");
      errno=0;require(fcntl(wrong,F_ADD_SEALS,F_SEAL_WRITE)<0&&errno==EBUSY,"writable-map-prevents-seal");
      require(!munmap(v,4096)&&!close(wrong),"negative-close");
    }else if(c=='h'){check_map(map,EXTENT,m.hash);}
    else if(c=='P'){
      require(aggregate&&pressure,"worker-pressure");
      for(size_t n=0;n<502ULL*1024*1024;n+=4096)((volatile unsigned char*)pressure)[n]=1;
    }else if(c=='x'){if(map!=MAP_FAILED)require(!munmap(map,EXTENT),"worker-unmap");close(memfd);command(socket,'x');_exit(0);}
    else require(0,"worker-command");
    command(socket,c);
  }
}
static void supervisor_role(int control,int worker_socket,int lockfd,int aggregate){
  close(lockfd);joined(8);
  int fd=memfd_create("rahal-a25-shared",MFD_ALLOW_SEALING|MFD_CLOEXEC);require(fd>=0&&!ftruncate(fd,EXTENT),"memfd-extent");
  unsigned char pattern[CHUNK];for(size_t n=0;n<sizeof(pattern);n++)pattern[n]=(unsigned char)(n*131+17);
  for(size_t n=0;n<EXTENT;n+=sizeof(pattern))require(pwrite(fd,pattern,sizeof(pattern),n)==sizeof(pattern),"first-write");
  int seals=F_SEAL_WRITE|F_SEAL_GROW|F_SEAL_SHRINK|F_SEAL_SEAL;
  require(!fcntl(fd,F_ADD_SEALS,seals)&&fcntl(fd,F_GET_SEALS)==seals,"seals-readback");
  struct stat st;require(!fstat(fd,&st),"sup-fstat");Message m={.pid=getpid(),.dev=st.st_dev,.ino=st.st_ino,.size=st.st_size,.flags=fcntl(fd,F_GET_SEALS)};
  hash_fd(fd,EXTENT,m.hash);transfer(control,&m,sizeof(m),1);
  if(aggregate){require(receive(control)=='t',"retire-command");joined(9);close(8);command(control,'t');
    require(receive(control)=='g',"new-group-command");int fresh=openat(6,"supervisor",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
    require(fresh>=0&&dup2(fresh,8)==8,"new-supervisor-fd");if(fresh!=8)close(fresh);joined(8);
  }else require(receive(control)=='g',"start-command");
  void*pressure=0;if(aggregate){pressure=mmap(0,256ULL*1024*1024,PROT_READ|PROT_WRITE,MAP_PRIVATE|MAP_ANONYMOUS|MAP_NORESERVE,-1,0);require(pressure!=MAP_FAILED,"supervisor-pressure-reserve");}
  pid_t w=fork();require(w>=0,"worker-fork");
  if(!w){close(control);worker_role(worker_socket,fd,aggregate);}
  close(worker_socket);uint64_t baseline=address_limit(268435456);m.pid=w;m.flags=(int)(baseline/4096);transfer(control,&m,sizeof(m),1);
  void*one=MAP_FAILED,*two=MAP_FAILED;
  for(;;){char c=receive(control);
    if(c=='m'){one=mmap(0,EXTENT,PROT_READ,MAP_SHARED,fd,0);check_map(one,EXTENT,m.hash);}
    else if(c=='n'){two=mmap(0,EXTENT,PROT_READ,MAP_SHARED,fd,0);check_map(two,EXTENT,m.hash);}
    else if(c=='P'){require(aggregate&&pressure,"supervisor-pressure");
      for(size_t n=0;n<250ULL*1024*1024;n+=4096)((volatile unsigned char*)pressure)[n]=1;
    }else if(c=='x'){
      if(one!=MAP_FAILED)munmap(one,EXTENT);
      if(two!=MAP_FAILED)munmap(two,EXTENT);
      close(fd);command(control,'x');_exit(0);
    }else require(0,"supervisor-command");
    command(control,c);
  }
}
static void sync_command(int socket,char c){command(socket,c);require(receive(socket)==c,"command-ack");}
static void raw_copy(const char*dir,char original[65]){
  int d=open(dir,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);require(d>=0,"copy-dir");
  int source=openat(d,"source.bin",O_CREAT|O_EXCL|O_RDWR|O_NOFOLLOW|O_CLOEXEC,0600);
  int target=openat(d,"scratch.bin",O_CREAT|O_EXCL|O_RDWR|O_NOFOLLOW|O_CLOEXEC,0600);
  require(source>=0&&target>=0,"copy-files");unsigned char b[CHUNK];memset(b,37,sizeof(b));
  for(int i=0;i<16;i++)require(write(source,b,sizeof(b))==sizeof(b),"source-write");
  require(!posix_fallocate(target,0,1048576),"scratch-reservation");
  for(off_t at=0;at<1048576;at+=CHUNK){require(pread(source,b,sizeof(b),at)==sizeof(b),"copy-read");require(pwrite(target,b,sizeof(b),at)==sizeof(b),"copy-write");}
  char h[65];hash_fd(source,1048576,original);hash_fd(target,1048576,h);require(!strcmp(h,original),"copy-digest");
  close(source);close(target);close(d);
}
static int contention(const char*path,int held){
  int fd=open(path,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);require(fd>=0,"contention-open");
  errno=0;int rc=flock(fd,LOCK_EX|LOCK_NB),ok=held?(rc<0&&errno==EWOULDBLOCK):rc==0;close(fd);return ok;
}
static void confined_enospc(const char*dir){
  uid_t uid=getuid();gid_t gid=getgid();
  require(!unshare(CLONE_NEWUSER|CLONE_NEWNS),"private-enospc-namespace");
  char map[128];require(!put(AT_FDCWD,"/proc/self/setgroups","deny"),"namespace-setgroups");
  snprintf(map,sizeof(map),"0 %u 1\n",(unsigned)uid);require(!put(AT_FDCWD,"/proc/self/uid_map",map),"namespace-uid");
  snprintf(map,sizeof(map),"0 %u 1\n",(unsigned)gid);require(!put(AT_FDCWD,"/proc/self/gid_map",map),"namespace-gid");
  require(!mount(NULL,"/",NULL,MS_REC|MS_PRIVATE,NULL),"private-mount-propagation");
  char target[256];snprintf(target,sizeof(target),"%s/reservation-only",dir);require(!mkdir(target,0700),"reservation-directory");
  require(!mount("tmpfs",target,"tmpfs",MS_NOSUID|MS_NODEV|MS_NOEXEC,"size=1048576,nr_inodes=64,mode=0700"),"bounded-tmpfs");
  int d=open(target,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
  int file=openat(d,"target",O_CREAT|O_EXCL|O_RDWR|O_NOFOLLOW|O_CLOEXEC,0600);
  int other=openat(d,"competing-reservation",O_CREAT|O_EXCL|O_RDWR|O_NOFOLLOW|O_CLOEXEC,0600);
  struct statvfs before,after;require(d>=0&&file>=0&&other>=0&&!fstatvfs(file,&before),"reservation-preflight");
  require(786432ULL<=before.f_bavail*before.f_frsize,"preflight-space");
  /* Real confined space race, not an injected errno, FSIZE limit or a fill of
   * a shared host filesystem. The exact old reserve syscall is exercised. */
  require(!posix_fallocate(other,0,524288),"competing-real-allocation");
  int rc=posix_fallocate(file,0,786432);struct stat st;require(!fstat(file,&st)&&!fstatvfs(file,&after),"reservation-postflight");
  require(rc==ENOSPC,"kernel-enospc-required");
  dprintf(1,"{\"enospc\":{\"errno\":%d,\"privateTmpfsBytes\":1048576,\"preflightAvailable\":%llu,\"afterAvailable\":%llu,\"requested\":786432,\"competing\":524288,\"partialSize\":%lld,\"partialBlocks\":%lld,\"accepted\":false,\"oldNapiRaceNotExecuted\":true}}\n",
    rc,(unsigned long long)(before.f_bavail*before.f_frsize),(unsigned long long)(after.f_bavail*after.f_frsize),(long long)st.st_size,(long long)st.st_blocks);
  close(file);close(other);require(!unlinkat(d,"target",0)&&!unlinkat(d,"competing-reservation",0),"partial-reservation-discard");
  close(d);require(!umount2(target,0)&&!rmdir(target),"private-tmpfs-cleanup");
}
static void finish_files(const char*dir,const char*lockpath,int lock,const char*source_hash){
  require(contention(lockpath,1),"held-before-owner-ack");
  int d=open(dir,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC),source=openat(d,"source.bin",O_RDONLY|O_NOFOLLOW|O_CLOEXEC);
  char final_hash[65];hash_fd(source,1048576,final_hash);require(!strcmp(source_hash,final_hash),"source-unchanged");
  close(source);require(!unlinkat(d,"scratch.bin",0)&&!unlinkat(d,"source.bin",0),"scratch-cleanup");
  close(d);close(lock);require(contention(lockpath,0),"exclusive-reacquisition");
  require(!unlink(lockpath)&&!rmdir(dir),"fixture-cleanup");
}
int main(int argc,char**argv){
  require(argc>=2,"arguments");
  if(!strcmp(argv[1],"--start")){
    require(argc==4&&(!strcmp(argv[3],"aggregate")||!strcmp(argv[3],"sharing")||!strcmp(argv[3],"enospc")),"start-arguments");
    int parent=open(argv[2],O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
    require(parent>=0&&!safe_headroom(parent),"parent-boundary");
    char name[80];snprintf(name,sizeof(name),"rahal-a25-%ld",(long)getpid());
    require(!mkdirat(parent,name,0700),"run-create");
    int run=openat(parent,name,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
    struct rlimit stack;require(!getrlimit(RLIMIT_STACK,&stack)&&stack.rlim_cur!=RLIM_INFINITY,"finite-stack");
    uint64_t margin=stack.rlim_cur+3*1048576+6*CHUNK+64*4096,owner_cap=round_page(vas()+margin);
    parent_headroom(parent,805306368+owner_cap);
    configured(run,805306368+owner_cap,52);require(!put(run,"memory.oom.group","0")&&!put(run,"cgroup.subtree_control","+memory +pids"),"run-domain");
    require(!mkdirat(run,"owner",0700)&&!mkdirat(run,"work",0700),"domains");
    int owner=openat(run,"owner",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC),work=openat(run,"work",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
    configured(owner,owner_cap,4);configured(work,805306368,48);
    require(!put(work,"cgroup.subtree_control","+memory +pids")&&!mkdirat(work,"supervisor",0700)&&!mkdirat(work,"worker",0700),"leaves");
    int sup=openat(work,"supervisor",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC),worker=openat(work,"worker",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
    configured(sup,268435456,24);configured(worker,536870912,16);
    int src[]={parent,run,work,owner,sup,worker},copies[6];
    for(int i=0;i<6;i++){copies[i]=fcntl(src[i],F_DUPFD_CLOEXEC,30);require(copies[i]>=0,"pin-group");}
    for(int i=0;i<6;i++){require(dup2(copies[i],4+i)==4+i&&!fcntl(4+i,F_SETFD,0),"inherit-group");close(copies[i]);}
    joined(7);char m[64],cap[64];snprintf(m,sizeof(m),"%llu",(unsigned long long)margin);snprintf(cap,sizeof(cap),"%llu",(unsigned long long)owner_cap);
    char*args[]={"a25-native","--owner",name,m,cap,argv[3],0};
    fexecve(3,args,environ);require(0,"cold-owner-exec");
  }
  require(!strcmp(argv[1],"--owner")&&argc==6,"owner-arguments");int aggregate=!strcmp(argv[5],"aggregate");
  require(!prctl(PR_SET_CHILD_SUBREAPER,1),"subreaper");
  uint64_t margin=strtoull(argv[3],0,10),cap=strtoull(argv[4],0,10);
  struct rlimit fd_limit={64,64},fd_readback;require(!setrlimit(RLIMIT_NOFILE,&fd_limit)&&!getrlimit(RLIMIT_NOFILE,&fd_readback)
    &&fd_readback.rlim_cur==64&&fd_readback.rlim_max==64,"fd-ceiling");
  char dir[]="/tmp/rahal-a25-model-XXXXXX";require(mkdtemp(dir)!=NULL,"fixture-directory");
  dprintf(1,"{\"fixtureDirectory\":");quoted(1,dir);dprintf(1,"}\n");
  char lockpath[256];snprintf(lockpath,sizeof(lockpath),"%s/lease.lock",dir);
  int lock=open(lockpath,O_CREAT|O_EXCL|O_RDWR|O_NOFOLLOW|O_CLOEXEC,0600);
  require(lock>=0&&!flock(lock,LOCK_EX|LOCK_NB),"native-lease");
  if(!strcmp(argv[5],"enospc")){
    uint64_t baseline=address_limit(margin);cap=baseline+margin;owner_memory(cap);
    dprintf(1,"{\"ownerLimits\":{\"baseline\":%llu,\"margin\":%llu,\"soft\":%llu,\"hard\":%llu,\"memoryMax\":%llu,\"swap\":0,\"pids\":4,\"fds\":64}}\n",
      (unsigned long long)baseline,(unsigned long long)margin,(unsigned long long)cap,(unsigned long long)cap,(unsigned long long)cap);
    char h[65];raw_copy(dir,h);phase("before-confined-enospc",0,0);confined_enospc(dir);phase("after-confined-enospc",0,0);
    finish_files(dir,lockpath,lock,h);phase("source-and-scratch-deleted",0,0);
    dprintf(1,"{\"final\":{\"modelOnly\":true,\"sourceUnchanged\":true,\"scratchDeleted\":true,\"noChildren\":true,\"exclusiveReacquired\":true,\"acceptedObservation\":false}}\n");
    return 0;
  }
  int sc[2],wc[2];require(!socketpair(AF_UNIX,SOCK_STREAM|SOCK_CLOEXEC,0,sc)&&!socketpair(AF_UNIX,SOCK_STREAM|SOCK_CLOEXEC,0,wc),"channels");
  phase("owner-bootstrap",0,0);
  pid_t s=fork();require(s>=0,"supervisor-fork");
  if(!s){close(sc[0]);close(wc[0]);supervisor_role(sc[1],wc[1],lock,aggregate);}
  close(sc[1]);close(wc[1]);uint64_t baseline=address_limit(margin);cap=baseline+margin;owner_memory(cap);
  dprintf(1,"{\"ownerLimits\":{\"baseline\":%llu,\"margin\":%llu,\"soft\":%llu,\"hard\":%llu,\"memoryMax\":%llu,\"swap\":0,\"pids\":4}}\n",
    (unsigned long long)baseline,(unsigned long long)margin,(unsigned long long)(baseline+margin),(unsigned long long)(baseline+margin),(unsigned long long)cap);
  char source_hash[65];raw_copy(dir,source_hash);phase("after-bounded-raw-copy",0,0);
  Message sm,wm;transfer(sc[0],&sm,sizeof(sm),0);require(sm.size==EXTENT,"extent");
  phase("memfd-created-first-written-sealed",s,0);
  if(aggregate){
    sync_command(sc[0],'t');close(8);require(!unlinkat(6,"supervisor",AT_REMOVEDIR)&&!mkdirat(6,"supervisor",0700),"retire-charged-group");
    int fresh=openat(6,"supervisor",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);require(fresh>=0&&dup2(fresh,8)==8,"new-leaf");if(fresh!=8)close(fresh);configured(8,268435456,24);
  }
  command(sc[0],'g');Message ready;transfer(sc[0],&ready,sizeof(ready),0);pid_t w=ready.pid;
  transfer(wc[0],&wm,sizeof(wm),0);require(wm.pid==w&&sm.dev==wm.dev&&sm.ino==wm.ino&&sm.size==wm.size&&!strcmp(sm.hash,wm.hash),"same-inode-hash");
  dprintf(1,"{\"sharedIdentity\":{\"device\":%llu,\"inode\":%llu,\"bytes\":%llu,\"rounded\":%llu,\"seals\":%d,\"sha256\":\"%s\",\"workerPid\":%ld,\"supervisorPid\":%ld,\"supervisorAsBaseline\":%llu,\"workerAsBaseline\":%llu}}\n",
    (unsigned long long)sm.dev,(unsigned long long)sm.ino,(unsigned long long)sm.size,(unsigned long long)round_page(sm.size),sm.flags,sm.hash,(long)w,(long)s,
    (unsigned long long)(unsigned)ready.flags*4096,(unsigned long long)(unsigned)wm.flags*4096);
  require(contention(lockpath,1),"held-copy-contention");
  int ss=0,ws=0;
  if(!aggregate){
    sync_command(sc[0],'m');phase("one-supervisor-mapping",s,w);
    sync_command(sc[0],'n');phase("two-supervisor-mappings",s,w);
    sync_command(wc[0],'m');phase("shared-two-processes",s,w);require(contention(lockpath,1),"held-worker-contention");
    sync_command(wc[0],'r');phase("repeated-remapping",s,w);
    sync_command(wc[0],'v');sync_command(wc[0],'p');phase("bounded-private-cow-control",s,w);sync_command(wc[0],'d');
    sync_command(sc[0],'x');require(waitpid(s,&ss,0)==s&&WIFEXITED(ss)&&!WEXITSTATUS(ss),"supervisor-reap");
    sync_command(wc[0],'h');phase("supervisor-exited-worker-retains",0,w);
    sync_command(wc[0],'x');require(waitpid(w,&ws,0)==w&&WIFEXITED(ws)&&!WEXITSTATUS(ws),"worker-reap");
  }else{
    phase("aggregate-pressure-ready",s,w);
    command(wc[0],'P');command(sc[0],'P');
    require(waitpid(s,&ss,0)==s&&waitpid(w,&ws,0)==w,"oom-reap");
    require(WIFSIGNALED(ss)&&WIFSIGNALED(ws),"aggregate-refusal-no-success");
    char ev[2048];require(!get(6,"memory.events.local",ev,sizeof(ev)),"aggregate-events");
    char*q=strstr(ev,"oom ");require(q&&strtoull(q+4,0,10)>0,"aggregate-only-oom");
    /* oom_kill is also charged to a victim's leaf when the ancestor initiated
     * the kill. Only local oom distinguishes the enforcing domain here. */
    require(no_local_limit_oom(8)&&no_local_limit_oom(9),"no-leaf-oom");
  }
  close(sc[0]);close(wc[0]);
  for(int i=0;i<100;i++){char stat[16384];require(!get(6,"memory.stat",stat,sizeof(stat)),"release-stat");
    char*sh=strstr(stat,"shmem ");if(sh&&strtoull(sh+6,0,10)==0)break;usleep(10000);}
  phase("all-shared-descriptors-released",0,0);
  finish_files(dir,lockpath,lock,source_hash);phase("source-and-scratch-deleted",0,0);
  int status;require(waitpid(-1,&status,WNOHANG)<0&&errno==ECHILD,"no-orphans");
  dprintf(1,"{\"final\":{\"modelOnly\":true,\"aggregateOnlyOOM\":%s,\"sourceUnchanged\":true,\"scratchDeleted\":true,\"noChildren\":true,\"exclusiveReacquired\":true,\"cowCreatesPrivatePageNotSharedMutation\":true,\"workerWait\":%d,\"supervisorWait\":%d,\"acceptedObservation\":false}}\n",aggregate?"true":"false",ws,ss);
  /* Remain bounded until exit. The external test runner removes only empty
   * cgroups after observing actual child exit/reap, never by moving us out. */
  for(int fd=3;fd<=9;fd++)close(fd);
  return 0;
}
