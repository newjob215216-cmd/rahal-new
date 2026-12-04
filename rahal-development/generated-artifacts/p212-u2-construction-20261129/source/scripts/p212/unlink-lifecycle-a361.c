/* Real disposable files, production Guardian unlink completion helper, and
 * deterministic syscall fault injection. NOT all-actor lifecycle acceptance. */
#define main retained_guardian_main36
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
static int fail_sync36,fail_close36,sync_count36,close_count36;
int __real_fsync(int);
int __real_close(int);
int __wrap_fsync(int fd){
  if(fd==scratch){sync_count36++;if(fail_sync36){errno=EINTR;return -1;}}
  return __real_fsync(fd);
}
int __wrap_close(int fd){
  if(fd==object_fds30[0])close_count36++;
  /* Helper clears its slot before calling close: explicit injection retains
   * the numeric FD in this test only, never asserts whether EINTR closes it. */
  if(fail_close36&&fd!=root&&fd!=scratch){
    fail_close36=0;errno=EINTR;return -1;
  }
  return __real_close(fd);
}
int main(int argc,char **argv){
  assert(argc==2);int mode=atoi(argv[1]);assert(mode>=0&&mode<=4);
  char parent[]="/tmp/rahal-p212-a361-unlink-XXXXXX";assert(mkdtemp(parent));
  root=open(parent,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);assert(root>=0);
  assert(!mkdirat(root,"scratch",0700));
  scratch=openat(root,"scratch",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);assert(scratch>=0);
  int object=openat(scratch,"catalog.sqlite",O_CREAT|O_EXCL|O_RDWR|O_NOFOLLOW|O_CLOEXEC,0600);
  assert(object>=0&&write(object,"private",7)==7&&!fsync(object));
  registry30.magic=0x41333052;registry30.version=2;registry30.count=1;
  registry_writable35=1;
  A30Object *o=&registry30.objects[0];o->state=2;strcpy(o->name,"catalog.sqlite");
  assert(identity30(object,&o->identity));object_fds30[0]=object;
  assert(registry_save30()); /* actual durable intent before any unlink */
  if(mode!=1)assert(!unlinkat(scratch,o->name,0));
  if(mode==2)fail_sync36=1;
  if(mode==3)fail_close36=1;
  if(mode==4){assert(!close(object));object_fds30[0]=-1;} /* reaped prior Guardian recovery */
  int result=complete_unlink36(0);
  if(mode==0||mode==4){assert(result&&o->state==3&&object_fds30[0]==-1&&sync_count36==1);}
  else {
    assert(!result&&o->state==2);
    if(mode==1)assert(!strcmp(cleanup_reason30,"A361_UNLINK_ABSENCE_UNPROVED")&&!sync_count36);
    if(mode==2)assert(!strcmp(cleanup_reason30,"A361_UNLINK_DIRECTORY_SYNC")&&object_fds30[0]==object);
    if(mode==3)assert(!strcmp(cleanup_reason30,"A361_OBJECT_CLOSE_UNCERTAIN")&&object_fds30[0]==-1);
    int journal=openat(root,A30_REGISTRY,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);
    A30Registry retained;assert(journal>=0&&read(journal,&retained,sizeof(retained))==sizeof(retained));
    assert(retained.objects[0].state==2);assert(!close(journal));
  }
  /* Exact current-test cleanup, after the assertions; no recursive deletion. */
  fail_sync36=0;fail_close36=0;
  if(mode==1)assert(!unlinkat(scratch,o->name,0));
  if(mode!=0&&mode!=4)assert(!__real_close(object));
  assert(!fsync(scratch)&&!close(scratch));scratch=-1;
  assert(!unlinkat(root,"scratch",AT_REMOVEDIR)&&!unlinkat(root,A30_REGISTRY,0)&&!fsync(root)&&!close(root)&&!rmdir(parent));
  printf("{\"case\":%d,\"verified\":true,\"actualUnlinkHelper\":true,\"allActorLifecycle\":false,\"scope\":\"absence-sync-close-journal-order\"}\n",mode);
  return 0;
}
