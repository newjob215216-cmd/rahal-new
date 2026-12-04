/* Read-only native policy/source inventory; no application/service startup. */
#define main retained_guardian_main40
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
int main(int argc,char **argv){
  assert(argc==2&&!strncmp(argv[1],"/tmp/rahal-p212-a40-",20));
  root=open(argv[1],O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);assert(root>=0);
  struct stat st;assert(!fstat(root,&st)&&st.st_uid==geteuid()&&(st.st_mode&0777)==0700);
  state.rootIno=st.st_ino;state.owner=getpid();state.ownerStart=a27_start(getpid());
  assert(!engine_admit39()&&!root_reservation39&&engine_clear39());
  assert(faccessat(root,".a39-reservations",F_OK,AT_SYMLINK_NOFOLLOW)<0&&errno==ENOENT);
  R40Manifest manifest=production_manifest40();
  for(unsigned i=0;i<manifest.count;i++){
    const R40Term *t=&manifest.terms[i];
    printf("{\"event\":\"a40-production-term\",\"id\":\"%s\",\"source\":\"%s\",\"function\":\"%s\",\"allocator\":\"%s\",\"admission\":\"%s\",\"destructor\":\"%s\",\"knownPayloadOnly\":%llu,\"evidence\":%u,\"phases\":%u,\"wholeTermFinite\":false}\n",
      t->id,t->source,t->function,t->allocator,t->admission,t->destructor,
      (unsigned long long)t->payload,t->evidence,t->phases);
  }
  for(unsigned i=0;i<10;i++)printf("{\"event\":\"a40-production-file-plan\",\"category\":%u,\"sourceToken\":\"%llu\",\"knownPayloadOnly\":%llu,\"evidence\":%u,\"wholeCategoryFinite\":false}\n",
    i,(unsigned long long)file_plans40[i].sourceToken,(unsigned long long)file_plans40[i].maximumBytes,file_plans40[i].evidence);
  assert(!close(root));return 0;
}
