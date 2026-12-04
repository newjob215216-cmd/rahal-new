/* Production Guardian helpers, real private files, test-link-only injection.
 * No hook is built into the production Guardian. NOT all-actor acceptance. */
#define main retained_guardian_main37
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
static int test_mode37,calls37,write_fd37=-1,close_failed37,parent_synced37,journal_synced37;
ssize_t __real_pwrite(int,const void*,size_t,off_t);
ssize_t __real_pread(int,void*,size_t,off_t);
int __real_fsync(int);
int __real_close(int);
ssize_t __wrap_pwrite(int fd,const void *p,size_t n,off_t at){
  write_fd37=fd;calls37++;
  if(test_mode37==0){if(calls37==1){errno=EINTR;return -1;}if(n>17)n=17;}
  if(test_mode37==1)return 0;
  if(test_mode37==2){if(calls37>1){errno=EIO;return -1;}if(n>17)n=17;}
  if(test_mode37==3){errno=EINTR;return -1;}
  ssize_t result=__real_pwrite(fd,p,n,at);
  if(test_mode37==7)assert(!mkdirat(root,A30_REGISTRY,0700));
  return result;
}
ssize_t __wrap_pread(int fd,void *p,size_t n,off_t at){
  if(test_mode37==11){
    calls37++;
    if(calls37==1){errno=EINTR;return -1;}
    if(n>13)n=13;
  }
  return __real_pread(fd,p,n,at);
}
int __wrap_fsync(int fd){
  if(test_mode37>=15&&test_mode37<=16){
    if(fd==root)journal_synced37=1;
    if(fd==stage){
      assert(journal_synced37);parent_synced37++;
      if(test_mode37==16){errno=EIO;return -1;}
    }
  }
  if((test_mode37==4&&fd==write_fd37)||(test_mode37==6&&fd==root)){
    errno=EIO;return -1;
  }
  return __real_fsync(fd);
}
int __wrap_close(int fd){
  if(test_mode37==5&&fd==write_fd37&&!close_failed37){
    close_failed37=1;errno=EINTR;return -1;
  }
  return __real_close(fd);
}
int main(int argc,char **argv){
  assert(argc==2);test_mode37=atoi(argv[1]);assert(test_mode37>=0&&test_mode37<=17);
  char directory[]="/tmp/rahal-p212-a37-registry-XXXXXX";assert(mkdtemp(directory));
  root=open(directory,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);assert(root>=0);
  if(test_mode37>=15){
    assert(!mkdirat(root,"stage",0700));
    stage=openat(root,"stage",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);assert(stage>=0);
    state.owner=getpid();struct stat parent;assert(!fstat(stage,&parent));
    state.stageDev=parent.st_dev;state.stageIno=parent.st_ino;
    assert(!mkdirat(stage,"rahal-v2-stage-test",0700));
    int fds[2]={dup(stage),openat(stage,"rahal-v2-stage-test",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC)};
    assert(fds[0]>=0&&fds[1]>=0);
    A27Message message={.owner=state.owner};strcpy(message.path,"rahal-v2-stage-test");
    if(test_mode37==17)memset(message.path,'x',sizeof(message.path));
    int result=register_root30(&message,fds,2),initial=test_mode37;
    if(initial==15)assert(result&&parent_synced37==1&&registry_published35);
    if(initial==16)assert(!result&&parent_synced37==1&&registry_published35&&
      !strcmp(cleanup_reason30,"A37_ROOT_CREATION_PARENT_SYNC_UNCERTAIN"));
    if(initial==17)assert(!result&&!registry30.magic&&!parent_synced37);
    test_mode37=20;
    if(initial!=17){assert(!__real_close(scratch)&&!unlinkat(root,A30_REGISTRY,0));}
    else assert(!__real_close(fds[0])&&!__real_close(fds[1]));
    assert(!unlinkat(stage,"rahal-v2-stage-test",AT_REMOVEDIR)&&!__real_fsync(stage)&&!__real_close(stage));
    assert(!unlinkat(root,"stage",AT_REMOVEDIR)&&!__real_fsync(root)&&!__real_close(root)&&!rmdir(directory));
    printf("{\"case\":%d,\"passed\":true,\"actualRootRegistrationHelper\":true,\"allActorLifecycle\":false}\n",initial);
    return 0;
  }
  stage=dup(root);assert(stage>=0);
  registry30=(A30Registry){.magic=0x41333052,.version=2,.removed=1,.lifecycle34=A34_RELEASED};
  assert(identity30(stage,&registry30.parent));strcpy(registry30.name,"rahal-v2-stage-test");
  registry_writable35=1;
  int initial_mode=test_mode37;
  if(test_mode37>=8){
    test_mode37=20;assert(registry_save30());test_mode37=initial_mode;
    int fd=openat(root,A30_REGISTRY,O_RDWR|O_NOFOLLOW|O_CLOEXEC);assert(fd>=0);
    A30Registry bytes=registry30;
    if(test_mode37==8)bytes.version=1;
    if(test_mode37==10)bytes.version=99;
    if(test_mode37==12){assert(!mkdirat(stage,registry30.name,0700));}
    if(test_mode37==13)bytes.parent.ino++;
    if(test_mode37==14)bytes.lifecycle34=A34_CLEANING;
    assert(__real_pwrite(fd,&bytes,sizeof(bytes),0)==sizeof(bytes));
    if(test_mode37==9)assert(!ftruncate(fd,12));
    assert(!__real_fsync(fd)&&!__real_close(fd));
    struct stat before,after;assert(!fstatat(root,A30_REGISTRY,&before,AT_SYMLINK_NOFOLLOW));
    unsigned char original[sizeof(bytes)],current[sizeof(bytes)];
    fd=openat(root,A30_REGISTRY,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);assert(fd>=0);
    ssize_t size=__real_pread(fd,original,sizeof(original),0);assert(size>0);assert(!__real_close(fd));
    int result;
    if(test_mode37==11){
      /* Exact-I/O helper only: header parser's separate refusal isn't hidden. */
      fd=openat(root,A30_REGISTRY,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);assert(fd>=0);
      result=registry_io37(fd,current,(size_t)size,0);assert(!__real_close(fd));
      assert(result&&!memcmp(original,current,(size_t)size));
    }else{
      memset(&registry30,0,sizeof(registry30));result=registry_restore30();
      assert(!result&&!registry_writable35&&registry_recovery_blocked35);
    }
    fd=openat(root,A30_REGISTRY,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);assert(fd>=0);
    assert(__real_pread(fd,current,sizeof(current),0)==size&&!memcmp(original,current,(size_t)size));
    assert(!__real_close(fd)&&!fstatat(root,A30_REGISTRY,&after,AT_SYMLINK_NOFOLLOW));
    assert(before.st_dev==after.st_dev&&before.st_ino==after.st_ino&&before.st_size==after.st_size);
    if(initial_mode==12)assert(!unlinkat(stage,"rahal-v2-stage-test",AT_REMOVEDIR));
  }else{
    int result=registry_save30();
    if(!test_mode37){
      assert(result&&registry_published35&&!registry_recovery_blocked35);
      int fd=openat(root,A30_REGISTRY,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);A30Registry readback;
      assert(fd>=0&&registry_io37(fd,&readback,sizeof(readback),0)&&!memcmp(&readback,&registry30,sizeof(readback)));
      assert(!__real_close(fd));
    }else{
      assert(!result&&registry_recovery_blocked35&&!registry_published35);
      if(test_mode37==3)assert(calls37==9);
      if(test_mode37==5)assert(close_failed37&&!__real_close(write_fd37));
    }
  }
  /* Delete only exact registered files in this case's fresh directory. */
  test_mode37=20;
  struct stat s;
  if(!fstatat(root,A30_REGISTRY_TMP,&s,AT_SYMLINK_NOFOLLOW))assert(!unlinkat(root,A30_REGISTRY_TMP,0));
  if(!fstatat(root,A30_REGISTRY,&s,AT_SYMLINK_NOFOLLOW))
    assert(!unlinkat(root,A30_REGISTRY,S_ISDIR(s.st_mode)?AT_REMOVEDIR:0));
  assert(!__real_fsync(root)&&!__real_close(stage)&&!__real_close(root)&&!rmdir(directory));
  printf("{\"case\":%d,\"passed\":true,\"productionRegistryHelper\":true,\"actualFiles\":true,\"allActorLifecycle\":false}\n",initial_mode);
  return 0;
}
