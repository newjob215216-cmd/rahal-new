/* Regression: retrying an ambiguous own-FD close cannot publish completion.
 * Production helper on actual unlinked file; not all-holder release proof. */
#define main retained_guardian_main37
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
static int target37=-1;
int __real_close(int);
int __wrap_close(int fd){
  if(fd==target37){errno=EINTR;return -1;}
  return __real_close(fd);
}
int main(void){
  char dir[]="/tmp/rahal-p212-a37-close-XXXXXX";assert(mkdtemp(dir));
  root=open(dir,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);assert(root>=0);
  assert(!mkdirat(root,"scratch",0700));
  scratch=openat(root,"scratch",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);assert(scratch>=0);
  target37=openat(scratch,"catalog.sqlite",O_CREAT|O_EXCL|O_RDWR|O_NOFOLLOW|O_CLOEXEC,0600);assert(target37>=0);
  registry30=(A30Registry){.magic=0x41333052,.version=2,.count=1};registry_writable35=1;
  A30Object *o=&registry30.objects[0];o->state=2;strcpy(o->name,"catalog.sqlite");
  assert(identity30(target37,&o->identity));object_fds30[0]=target37;
  assert(registry_save30()&&!unlinkat(scratch,o->name,0));
  assert(!complete_unlink36(0)&&object_close_uncertain37[0]&&o->state==2);
  assert(!complete_unlink36(0)&&!strcmp(cleanup_reason30,"A37_PRIOR_OBJECT_CLOSE_UNCERTAIN")&&o->state==2);
  assert(!cleanup30(1)&&!strcmp(cleanup_reason30,"A37_PRIOR_OBJECT_CLOSE_UNCERTAIN"));
  int fd=openat(root,A30_REGISTRY,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);A30Registry retained;
  assert(fd>=0&&read(fd,&retained,sizeof(retained))==sizeof(retained)&&retained.objects[0].state==2);
  assert(!__real_close(fd)&&!__real_close(target37));
  assert(!fsync(scratch)&&!__real_close(scratch)&&!unlinkat(root,"scratch",AT_REMOVEDIR));
  assert(!unlinkat(root,A30_REGISTRY,0)&&!fsync(root)&&!__real_close(root)&&!rmdir(dir));
  puts("{\"case\":\"repeated-ambiguous-close\",\"passed\":true,\"durableState\":2,\"allActorLifecycle\":false}");
  return 0;
}
