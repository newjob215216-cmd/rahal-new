/* Exercises the SAME static controller compiled into the early Guardian.
 * Real files, identities, leases and cgroups; not an Owner inspection receipt.
 * Test-only creation/copy below is fixture setup, never a supported copier. */
#define _GNU_SOURCE
#include <assert.h>
static void cleanup_test_point30(const char *);
#define A30_TEST_POINT(name) cleanup_test_point30(name)
#define main retained_guardian_main30
#include "inspectionGuardianA27.node.c"
#undef main
static const char *test_case30;
static int hook_used30;
static int loss_ready30=-1;
static void fixture_write30(int dir,const char *name,const void *data,size_t size){
  int fd=openat(dir,name,O_CREAT|O_EXCL|O_WRONLY|O_NOFOLLOW|O_CLOEXEC,0600);
  assert(fd>=0&&write(fd,data,size)==(ssize_t)size&&!fsync(fd)&&!close(fd));
}
static void cleanup_test_point30(const char *point){
  if(hook_used30)return;
  if((!strcmp(test_case30,"during-enumeration")&&!strcmp(point,"cleanup-enumeration-entry"))||
    (!strcmp(test_case30,"after-enumeration")&&!strcmp(point,"cleanup-enumerated"))||
    (!strcmp(test_case30,"final-not-empty")&&!strcmp(point,"cleanup-before-rmdir"))){
    fixture_write30(scratch,"unexpected", "untouched",9);hook_used30=1;
  }
  if((!strcmp(test_case30,"interrupted-unlink")||!strcmp(test_case30,"explicit-recovery"))&&
    !strcmp(point,"cleanup-after-unlink"))_exit(73);
  if(!strcmp(test_case30,"controller-loss-during")&&!strcmp(point,"cleanup-after-unlink")){
    assert(write(loss_ready30,"R",1)==1);for(;;)pause();
  }
}
static void fixture_copy30(int target,const char *template){
  int fd=open(template,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);assert(fd>=0);
  char bytes[4096];ssize_t n;while((n=read(fd,bytes,sizeof(bytes)))>0)assert(write(target,bytes,(size_t)n)==n);
  assert(n==0&&!fsync(target)&&!close(fd));
}
static void fixture_source30(const char *path,const char *template,int file_count){
  stage=open(path,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);assert(stage>=0);
  assert(!mkdirat(stage,"source",0700));
  root=openat(stage,"source",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);assert(root>=0);
  lock=openat(root,"v2-store.lock",O_CREAT|O_EXCL|O_RDWR|O_CLOEXEC|O_NOFOLLOW,0600);
  assert(lock>=0&&!flock(lock,LOCK_EX|LOCK_NB));
  for(unsigned n=0;n<(unsigned)file_count;n++){
    int fd=openat(root,a27_names[n],O_CREAT|O_EXCL|O_RDWR|O_NOFOLLOW|O_CLOEXEC,0600);assert(fd>=0);
    if(!n)fixture_copy30(fd,template);
    else assert(write(fd,"sidecar",7)==7&&!fsync(fd));
    source[n]=fd;assert(!a27_source(fd,root,n,&state.sources[n]));
  }
  struct stat st;assert(!fstat(root,&st));state.rootDev=st.st_dev;state.rootIno=st.st_ino;
  assert(!fstat(stage,&st));state.stageDev=st.st_dev;state.stageIno=st.st_ino;
  assert(!fstat(lock,&st));state.lockDev=st.st_dev;state.lockIno=st.st_ino;
  state.magic=A27_MAGIC;state.version=1;state.baseline=1;
  snprintf(state.stage,sizeof(state.stage),"%s",path);
  assert(snprintf(state.source,sizeof(state.source),"%s/source",path)<(int)sizeof(state.source));
  assert(!a27_marker(root,&state));
}
static void fixture_scratch30(int files){
  const char *name="rahal-v2-stage-native-test";
  assert(!mkdirat(stage,name,0700));
  int dir=openat(stage,name,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);assert(dir>=0);
  A27Message m={.type=A30_SCRATCH_CREATE,.owner=state.owner,.originalFd=(unsigned)dir,.index=(unsigned)stage};
  snprintf(m.path,sizeof(m.path),"%s",name);
  int fds[]={dup(stage),dir};assert(register_root30(&m,fds,2));
  for(int n=0;n<files;n++){
    int fd=openat(scratch,a27_names[n],O_CREAT|O_EXCL|O_RDWR|O_NOFOLLOW|O_CLOEXEC,0600);assert(fd>=0);
    m=(A27Message){.type=A30_SCRATCH_FILE,.owner=state.owner,.index=O_CREAT|O_EXCL,.originalFd=(unsigned)fd};
    snprintf(m.path,sizeof(m.path),"%s",a27_names[n]);int passed=dup(fd);assert(register_file30(&m,&passed,1));
    if(n<2){
      char bytes[4096];ssize_t size;off_t at=0;
      while((size=pread(source[n],bytes,sizeof(bytes),at))>0){assert(write(fd,bytes,(size_t)size)==size);at+=size;}
      assert(size==0);
    }else assert(!ftruncate(fd,32768));
    assert(!fsync(fd)&&!close(fd));
  }
  assert(copied_lifecycle30());
}
static void assert_source_bytes30(void){
  for(unsigned n=0;n<3;n++){
    if(source[n]<0){assert(source_absent30(n));continue;}
    A27Source current;assert(!a27_source(source[n],root,n,&current));
    assert(!memcmp(&current,&state.sources[n],sizeof(current)));
  }
}
int main(int argc,char **argv){
  assert(argc==6);test_case30=argv[1];run=argv[3];fault="none";
  int command[2],ack[2];assert(!pipe(command)&&!pipe(ack));
  pid_t owner=fork();assert(owner>=0);
  if(!owner){
    close(command[1]);close(ack[0]);char op;
    while(read(command[0],&op,1)==1){
      char path[4096];assert(snprintf(path,sizeof(path),"%s/rahal-v2-stage-native-test/catalog.sqlite",argv[2])<(int)sizeof(path));
      if(op=='O'){
        int fd=open(path,O_RDONLY|O_CLOEXEC);assert(fd>=0);assert(write(ack[1],"R",1)==1);
      }else if(op=='S'){
        assert(dup2(ack[1],1)==1);
        execl(argv[5],argv[5],"-e","const {Database}=require('node:sqlite');const db=new Database(process.argv[1]);const s=db.prepare('SELECT 1');s.get();process.stdout.write('R');setInterval(()=>{},1000);",path,(char*)NULL);
        _exit(98);
      }
    }_exit(0);
  }
  close(command[0]);close(ack[1]);
  char owner_group[4096],owner_pid[32];
  assert(snprintf(owner_group,sizeof(owner_group),"%s/owner",run)<(int)sizeof(owner_group));
  snprintf(owner_pid,sizeof(owner_pid),"%ld",(long)owner);
  assert(!a27_put(owner_group,"cgroup.procs",owner_pid));
  state.owner=owner;state.ownerStart=a27_start(owner);state.broker=getpid();state.brokerStart=a27_start(getpid());
  assert(state.ownerStart);
  int sidecars=strcmp(test_case30,"main-only")&&strcmp(test_case30,"open-sqlite")&&strcmp(test_case30,"main-wal");
  int files=!strcmp(test_case30,"main-wal")?2:sidecars?3:1;
  fixture_source30(argv[2],argv[4],files);
  fixture_scratch30(files);
  char expected[96]="",victim[32]="";char victim_digest[65]="";
  pid_t worker=0;int recovery=0,crashed=0;
  if(!strcmp(test_case30,"unknown-empty")||!strcmp(test_case30,"unknown-file")||!strcmp(test_case30,"before-cleanup")){
    fixture_write30(scratch,"unexpected","untouched",!strcmp(test_case30,"unknown-empty")?0:9);
    snprintf(expected,sizeof(expected),"A30_UNREGISTERED_ENTRY");snprintf(victim,sizeof(victim),"unexpected");
  }else if(!strcmp(test_case30,"nested-directory")){
    assert(!mkdirat(scratch,"unexpected",0700));snprintf(expected,sizeof(expected),"A30_UNREGISTERED_ENTRY");
  }else if(!strcmp(test_case30,"symlink")){
    assert(!symlinkat("catalog.sqlite",scratch,"unexpected"));snprintf(expected,sizeof(expected),"A30_UNREGISTERED_ENTRY");
  }else if(!strcmp(test_case30,"hardlink")){
    /* Isolate the single-link invariant. An alias INSIDE Scratch also
     * violates the unknown-entry invariant, and readdir order is unspecified:
     * either refusal may then occur first. Keep the alias in this disposable
     * fixture's parent, outside the cleanup directory and its deletion scope. */
    assert(!linkat(scratch,"catalog.sqlite",stage,"hardlink-alias",0));
    struct stat original,alias;
    assert(!fstatat(scratch,"catalog.sqlite",&original,AT_SYMLINK_NOFOLLOW)&&
      !fstatat(stage,"hardlink-alias",&alias,AT_SYMLINK_NOFOLLOW)&&
      original.st_ino==alias.st_ino&&original.st_dev==alias.st_dev&&original.st_nlink==2);
    snprintf(expected,sizeof(expected),"A30_REGISTERED_OBJECT_CHANGED");
  }else if(!strcmp(test_case30,"same-byte-replacement")||!strcmp(test_case30,"different-replacement")){
    assert(!unlinkat(scratch,"catalog.sqlite",0));
    int fd=openat(scratch,"catalog.sqlite",O_CREAT|O_EXCL|O_RDWR|O_CLOEXEC,0600);assert(fd>=0);
    if(!strcmp(test_case30,"same-byte-replacement"))fixture_copy30(fd,argv[4]);
    else assert(write(fd,"altered",7)==7);
    close(fd);snprintf(expected,sizeof(expected),"A30_REGISTERED_OBJECT_CHANGED");snprintf(victim,sizeof(victim),"catalog.sqlite");
  }else if(!strcmp(test_case30,"registered-missing")){
    assert(!unlinkat(scratch,"catalog.sqlite",0));snprintf(expected,sizeof(expected),"A30_REGISTERED_OBJECT_MISSING");
  }else if(!strcmp(test_case30,"root-replaced")){
    assert(!renameat(stage,registry30.name,stage,"retained-root"));
    assert(!mkdirat(stage,registry30.name,0700));snprintf(expected,sizeof(expected),"A30_ROOT_OR_PARENT_REPLACED");
  }else if(!strcmp(test_case30,"parent-replaced")){
    char moved[4096];assert(snprintf(moved,sizeof(moved),"%s-retained",argv[2])<(int)sizeof(moved));
    assert(!rename(argv[2],moved)&&!mkdir(argv[2],0700));snprintf(expected,sizeof(expected),"A30_SOURCE_NOT_INTACT");
  }else if(!strcmp(test_case30,"worker-alive")){
    worker=fork();assert(worker>=0);if(!worker){for(;;)pause();}
    char group[4096],pid[32];snprintf(group,sizeof(group),"%s/rahal-a24-cleanup/worker",run);snprintf(pid,sizeof(pid),"%ld",(long)worker);
    assert(!a27_put(group,"cgroup.procs",pid));snprintf(expected,sizeof(expected),"A30_WORK_NOT_REAPED");
  }else if(!strcmp(test_case30,"open-descriptor")||!strcmp(test_case30,"open-sqlite")){
    assert(write(command[1],!strcmp(test_case30,"open-sqlite")?"S":"O",1)==1);char ready;assert(read(ack[0],&ready,1)==1&&ready=='R');
    snprintf(expected,sizeof(expected),"A30_OPEN_SCRATCH_DESCRIPTOR");
  }else if(!strcmp(test_case30,"during-enumeration")||!strcmp(test_case30,"after-enumeration")||!strcmp(test_case30,"final-not-empty")){
    snprintf(expected,sizeof(expected),"A30_UNEXPECTED_ENTRY");
  }
  if(victim[0]){
    int fd=openat(scratch,victim,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);assert(fd>=0&&!a27_digest(fd,victim_digest));close(fd);
  }
  int accepted;
  if(!strncmp(test_case30,"controller-loss-",16)){
    int ready[2];assert(!pipe(ready));pid_t cleaner=fork();assert(cleaner>=0);
    if(!cleaner){
      close(ready[0]);loss_ready30=ready[1];
      if(!strcmp(test_case30,"controller-loss-before")){assert(write(ready[1],"R",1)==1);for(;;)pause();}
      (void)cleanup30(0);_exit(99);
    }
    close(ready[1]);char ready_byte;assert(read(ready[0],&ready_byte,1)==1&&ready_byte=='R');close(ready[0]);
    int status;assert(!kill(cleaner,SIGKILL)&&waitpid(cleaner,&status,0)==cleaner&&WIFSIGNALED(status)&&WTERMSIG(status)==SIGKILL);
    accepted=0;crashed=1;snprintf(expected,sizeof(expected),"ACTUAL_CONTROLLER_SIGKILL");
  }else if(!strcmp(test_case30,"interrupted-unlink")||!strcmp(test_case30,"explicit-recovery")){
    pid_t cleaner=fork();assert(cleaner>=0);
    if(!cleaner){(void)cleanup30(0);_exit(99);}
    int status;assert(waitpid(cleaner,&status,0)==cleaner&&WIFEXITED(status)&&WEXITSTATUS(status)==73);crashed=1;accepted=0;
    assert(!faccessat(root,A27_MARKER,F_OK,AT_SYMLINK_NOFOLLOW));
    snprintf(expected,sizeof(expected),"ACTUAL_PROCESS_EXIT_AFTER_REGISTERED_UNLINK");
    if(!strcmp(test_case30,"explicit-recovery")){
      kill(owner,SIGKILL);assert(waitpid(owner,&status,0)==owner);owner=0;
      close(scratch);scratch=-1;
      for(unsigned k=0;k<registry30.count;k++){close(object_fds30[k]);object_fds30[k]=-1;}
      memset(&registry30,0,sizeof(registry30));
      assert(registry_restore30());hook_used30=1;
      assert(cleanup30(1));recovery=1;
    }
  }else{
    accepted=cleanup30(0);
    fprintf(stderr,"controller result: accepted=%d reason=%s expected=%s\n",accepted,cleanup_reason30,expected);
    if(expected[0])assert(!accepted&&!strcmp(cleanup_reason30,expected));
    else assert(accepted);
  }
  assert_source_bytes30();
  if(!strcmp(test_case30,"hardlink")){
    struct stat original,alias;
    assert(!fstatat(scratch,"catalog.sqlite",&original,AT_SYMLINK_NOFOLLOW)&&
      !fstatat(stage,"hardlink-alias",&alias,AT_SYMLINK_NOFOLLOW)&&
      original.st_ino==alias.st_ino&&original.st_dev==alias.st_dev&&original.st_nlink==2);
  }
  if(victim[0]){
    char digest[65];int fd=openat(scratch,victim,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);
    assert(fd>=0&&!a27_digest(fd,digest)&&!strcmp(digest,victim_digest));close(fd);
  }
  if(!accepted&&!recovery){
    assert(!faccessat(root,A27_MARKER,F_OK,AT_SYMLINK_NOFOLLOW));
    struct stat remains;assert(!fstat(scratch,&remains)&&remains.st_nlink>=1);
  }else{
    assert(registry30.removed==1);struct stat gone;
    assert(fstatat(stage,registry30.name,&gone,AT_SYMLINK_NOFOLLOW)<0&&errno==ENOENT);
  }
  struct stat marker;assert(!fstatat(root,A27_MARKER,&marker,AT_SYMLINK_NOFOLLOW));
  if(worker){int status;kill(worker,SIGKILL);assert(waitpid(worker,&status,0)==worker);}
  if(owner){int status;kill(owner,SIGKILL);assert(waitpid(owner,&status,0)==owner);}
  printf("{\"event\":\"controller-test-result\",\"case\":\"%s\",\"cleanupAccepted\":%s,\"reason\":\"%s\",\"sourceUnchanged\":true,\"quarantineRetained\":true,\"leaseHeldAtResult\":true,\"ownerReaped\":true,\"workerReaped\":true,\"actualCleanupProcessInterrupted\":%s,\"explicitRecoveryAccepted\":%s,\"inspectionAccepted\":false}\n",
    test_case30,accepted?"true":"false",expected[0]?expected:"REGISTERED_NATIVE_CLEANUP",crashed?"true":"false",recovery?"true":"false");
  return 0;
}
