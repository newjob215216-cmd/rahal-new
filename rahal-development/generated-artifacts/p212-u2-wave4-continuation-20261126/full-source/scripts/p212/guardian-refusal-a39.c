/* New production admission/release functions; not a substitute actor suite. */
#define main retained_guardian_main39
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
int main(int argc,char **argv){
  assert(argc==2&&!strncmp(argv[1],"/tmp/rahal-p212-a39-",20));
  root=open(argv[1],O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);assert(root>=0);
  struct stat st;assert(!fstat(root,&st)&&st.st_uid==geteuid()&&(st.st_mode&0777)==0700);
  state.rootIno=st.st_ino;state.owner=getpid();state.ownerStart=a27_start(getpid());
  assert(!engine_admit39()&&!root_reservation39&&engine39.magic);
  assert(engine_clear39()); /* failed atomic reservation created no obligations */
  assert(faccessat(root,".a39-reservations",F_OK,AT_SYMLINK_NOFOLLOW)<0&&errno==ENOENT);
  int fd=openat(root,".a39-reservations.pending",O_CREAT|O_EXCL|O_WRONLY|O_NOFOLLOW,0600);
  assert(fd>=0&&write(fd,"torn",4)==4&&!close(fd));
  assert(!engine_clear39()&&!engine_admit39()); /* no rewrite/remove */
  assert(!fstatat(root,".a39-reservations.pending",&st,AT_SYMLINK_NOFOLLOW)&&st.st_size==4);
  printf("{\"event\":\"fixture-result\",\"unknownCapacityRefusedBeforeScratch\":true,\"pendingJournalRetained\":true,\"actualActorSuite\":false}\n");
  assert(!close(root));return 0;
}
