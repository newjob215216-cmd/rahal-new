/* Real production copy-progress helper with disposable files. NOT a complete
 * Owner/Guardian actor test. Link-time close injection is test-only. */
#define main retained_guardian_main38
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
static int mode38,target38=-1,calls38;
int __real_close(int);
int __wrap_close(int fd){
  if(fd==target38&&mode38>=1&&mode38<=3){
    calls38++;
    /* Target this one transferred close, not a later journal open that
     * legitimately receives the same numeric FD after a consumed close. */
    target38=-1;
    if(mode38==1)assert(!__real_close(fd));
    errno=mode38==1?EINTR:mode38==2?EIO:EBADF;return -1;
  }
  return __real_close(fd);
}
int main(int argc,char **argv){
  assert(argc==2);mode38=atoi(argv[1]);assert(mode38>=0&&mode38<=5);
  char directory[]="/tmp/rahal-p212-a38-copy-XXXXXX";assert(mkdtemp(directory));
  root=open(directory,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);assert(root>=0);
  int fd=openat(root,a27_names[0],O_CREAT|O_EXCL|O_RDWR|O_CLOEXEC|O_NOFOLLOW,0600);assert(fd>=0);
  int transferred=dup(fd);assert(transferred>=0);target38=transferred;
  state.owner=getpid();state.sources[0].size=64;
  registry30=(A30Registry){.magic=0x41333052,.version=2,.count=1,.lifecycle34=A34_REGISTERED};
  A30Object *o=&registry30.objects[0];assert(identity30(fd,&o->identity));
  strcpy(o->name,a27_names[0]);o->openedFd=99;o->state=1;o->progress34.phase=A34_REGISTERED;
  object_fds30[0]=fd;registry_writable35=1;
  A27Message m={.owner=state.owner,.type=A34_RESERVE_IO,.originalFd=99,.bytes34=64};
  strcpy(m.phase,"allocation-entry");
  if(mode38==4)memset(m.phase,'x',sizeof(m.phase));
  if(mode38==5)registry30.count=A30_OBJECTS+1;
  int result=copy_progress34(&m,&transferred,1);
  if(!mode38)assert(result&&registry_published35&&!object_close_uncertain37[0]);
  else if(mode38<=3){
    assert(!result&&calls38==1&&object_close_uncertain37[0]&&registry_published35);
    assert(registry30.lifecycle34==A34_CLOSE_UNCERTAIN);
    assert(!strcmp(cleanup_reason30,"A38_PROGRESS_DESCRIPTOR_CLOSE_UNCERTAIN"));
    int journal=openat(root,A30_REGISTRY,O_RDONLY|O_CLOEXEC|O_NOFOLLOW);assert(journal>=0);
    A30Registry saved;assert(pread(journal,&saved,sizeof(saved),0)==sizeof(saved));assert(!__real_close(journal));
    assert(saved.lifecycle34==A34_CLOSE_UNCERTAIN&&saved.objects[0].progress34.allocationInFlight);
    assert(!copy_progress34(&m,&transferred,1)&&calls38==1);
    assert(!cleanup30(1)&&calls38==1);
  }else assert(!result&&!calls38&&!registry_published35&&!o->progress34.allocationInFlight);
  int initial=mode38;mode38=9;
  if(initial>=2)assert(!__real_close(transferred));
  assert(!__real_close(fd));
  if(registry_published35)assert(!unlinkat(root,A30_REGISTRY,0));
  assert(!unlinkat(root,a27_names[0],0)&&!fsync(root)&&!__real_close(root)&&!rmdir(directory));
  printf("{\"case\":%d,\"passed\":true,\"actualCopyProgressHelper\":true,\"allActorLifecycle\":false,\"closeAttempts\":%d,\"currentTestFilesRemoved\":true}\n",initial,calls38);
  return 0;
}
