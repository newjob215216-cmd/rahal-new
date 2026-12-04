/* New A40 mechanism integration regressions. Synthetic finite policies exist
 * ONLY here. Not a whole-engine policy, provider receipt or actor acceptance. */
#define _GNU_SOURCE
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionBrokerA27.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/resourceEnvelopeA40.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/localStorageA40.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/providerReservationA40.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/runtimeBootstrapA40.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/cowObserverA40.node.h"
#include <assert.h>
#include <sys/mman.h>
extern char **environ;
static const char fixture_hash40[]="1111111111111111111111111111111111111111111111111111111111111111";
static int no_external_refs40(const R40LocalObject *o){(void)o;return R40_REFS_NONE;}
static void envelope40(void){
  R40Term terms[2]={
    {.id="fixture-a",.source="fixture",.function="envelope40",.allocator="fixture fixed arena",
     .admission="r40_reserve",.destructor="fixture destructor",.sourceHash=fixture_hash40,
     .payload=64,.metadata=16,.instances=2,.actors=1,.category=0,.domain=R39_MEMORY,.phases=3,.evidence=R40_ALL},
    {.id="fixture-b",.source="fixture",.function="envelope40",.allocator="fixture fixed arena",
     .admission="r40_reserve",.destructor="fixture destructor",.sourceHash=fixture_hash40,
     .payload=32,.metadata=8,.instances=1,.actors=1,.category=1,.domain=R39_MEMORY,.phases=6,.evidence=R40_ALL}};
  R40Manifest manifest={.terms=terms,.count=2,.fixedRuntime=20,.fixedMetadata=10,.headroom=10,
    .hardCeiling=240,.fixedEvidence=1,.inventoryComplete=1};R40Evaluation result;
  assert(r40_evaluate(&manifest,&result)==R39_OK&&result.maximum==240&&result.maximumDynamic==200);
  assert(result.peak[0]==200&&result.peak[1]==240&&result.peak[2]==80&&result.peak[7]==40);
  R39Ledger ledger;r39_init(&ledger,&result.policy);R40Phase phase;r40_phase_init(&phase);
  uint64_t a=0,b=0;
  assert(r40_reserve(&ledger,&manifest,&phase,0,1,1,64,&a)==R39_OK);
  assert(r40_advance(&ledger,&manifest,&phase,2)==R39_BAD_STATE);
  assert(r40_advance(&ledger,&manifest,&phase,1)==R39_OK);
  assert(r40_reserve(&ledger,&manifest,&phase,1,2,1,32,&b)==R39_OK);
  assert(r39_destroyed(&ledger,a)==R39_OK);
  assert(r40_advance(&ledger,&manifest,&phase,2)==R39_OK);
  assert(r39_quarantine(&ledger,b)==R39_OK&&r39_destroyed(&ledger,b)==R39_BAD_STATE);
  assert(r40_advance(&ledger,&manifest,&phase,3)==R39_BAD_STATE&&ledger.charged[0]==40);
  terms[0].phases=5;assert(r40_evaluate(&manifest,&result)==R39_OK);
  r39_init(&ledger,&result.policy);r40_phase_init(&phase);
  assert(r40_reserve(&ledger,&manifest,&phase,0,3,1,64,&a)==R39_OK);
  assert(r40_advance(&ledger,&manifest,&phase,2)==R39_BAD_STATE); /* no skipping a lifetime gap */
  terms[0].evidence&=~R40_METADATA;
  assert(r40_evaluate(&manifest,&result)==R39_CAPACITY_UNKNOWN&&(result.missingEvidence&R40_METADATA));
  terms[0].evidence=R40_ALL;terms[0].payload=UINT64_MAX;
  assert(r40_evaluate(&manifest,&result)==R39_OVER_LIMIT);
}
static void storage40(int root){
  R39Policy policy={0};
  for(unsigned d=0;d<2;d++){
    policy.aggregate[d]=(R39Maximum){.bytes=1048576,.instances=64,.knowledge=R39_FINITE};
    for(unsigned c=0;c<10;c++)policy.category[d][c]=(R39Maximum){.bytes=65536,.instances=4,.knowledge=R39_FINITE};
  }
  R39Ledger issuer;r39_init(&issuer,&policy);R40FilePlan plans[10]={0};
  for(unsigned c=0;c<10;c++)plans[c]=(R40FilePlan){.sourceToken=100+c,.maximumBytes=4096,
    .maximumObjects=1,.category=c,.evidence=R40_ALL,.sourceHash=fixture_hash40};
  R40Local local;assert(r40_local_init(&local,&issuer,root,plans)==R39_OK);
  R40LocalObject *objects[10]={0};
  for(unsigned c=0;c<10;c++){
    assert(r40_local_create(&local,c,100+c,1,&objects[c])==R39_OK&&objects[c]->category==c);
    assert(objects[c]->rounded>=4096&&r40_local_identity(&local,objects[c]));
    R40LocalObject *duplicate=NULL;
    assert(r40_local_create(&local,c,100+c,1,&duplicate)==R39_EXHAUSTED&&!duplicate);
  }
  assert(!local.metadataReserved&&issuer.charged[1]>=40960);
  for(unsigned c=0;c<9;c++)assert(r40_local_release(&local,objects[c],no_external_refs40)==R39_OK);
  assert(r40_local_release(&local,objects[9],NULL)==R39_BAD_STATE&&objects[9]->state==R39_QUARANTINED);
  assert(issuer.charged[1]>=40960); /* local unlink is not outer-provider release */
  R40Provider provider={0};R40ProviderBody body={0};R40ProviderQuantity required[10]={{0}};
  assert(!r40_provider_reserve(&provider,&body,required,0,0,1,(R40SignedBytes){0},(R40SignedBytes){0}));
  assert(provider.state==R40_PROVIDER_UNKNOWN&&!r40_provider_release(&provider,&body,1,
    (R40SignedBytes){0},(R40SignedBytes){0}));
  for(unsigned c=0;c<10;c++)dprintf(1,"{\"event\":\"a40-local-category-fixture\",\"category\":%u,\"dev\":\"%llu\",\"inode\":\"%llu\",\"mount\":\"%llu\",\"maximum\":%llu,\"rounded\":%llu,\"state\":%u,\"metadataReserved\":false,\"outerProvider\":\"UNKNOWN\",\"productionCallsiteCoverage\":false}\n",
    c,(unsigned long long)objects[c]->dev,(unsigned long long)objects[c]->ino,(unsigned long long)objects[c]->mount,
    (unsigned long long)objects[c]->maximum,(unsigned long long)objects[c]->rounded,objects[c]->state);
  if(objects[9]->fd>=0)assert(!close(objects[9]->fd)); /* retained namespace, not aggregate release */
  assert(!close(local.root));
}
static void bootstrap40(void){
  int controls[2],streams[2][2];
  assert(!socketpair(AF_UNIX,SOCK_SEQPACKET|SOCK_CLOEXEC,0,controls));
  int yes=1;assert(!setsockopt(controls[0],SOL_SOCKET,SO_PASSCRED,&yes,sizeof(yes)));
  int null=open("/dev/null",O_RDONLY|O_NOFOLLOW|O_CLOEXEC),image=open("/proc/self/exe",O_RDONLY|O_CLOEXEC);
  assert(null>=0&&image>=0&&!pipe2(streams[0],O_CLOEXEC)&&!pipe2(streams[1],O_CLOEXEC));
  int source[5]={null,streams[0][1],streams[1][1],image,controls[1]};
  R40SourceFd pins[5];for(unsigned i=0;i<5;i++)assert(r40_source_pin(&pins[i],source[i],i+1,i+1));
  pid_t child=fork();assert(child>=0);
  if(!child){
    if(!r40_child_table(pins))_exit(90);
    char *args[]={"a40-bootstrap","--bootstrap-child",NULL};
    syscall(SYS_execveat,3,"",args,environ,AT_EMPTY_PATH);_exit(91);
  }
  R40Bootstrap receipt;assert(r40_parent_receipt(controls[0],child,pins,&receipt));
  assert(send(controls[0],"G",1,MSG_NOSIGNAL)==1);
  int status=0;assert(waitpid(child,&status,0)==child&&WIFEXITED(status)&&!WEXITSTATUS(status));
  char out=0,err=0;assert(read(streams[0][0],&out,1)==1&&out=='O');
  assert(read(streams[1][0],&err,1)==1&&err=='E');
  for(unsigned i=0;i<5;i++)assert(!close(source[i]));
  assert(!close(controls[0])&&!close(streams[0][0])&&!close(streams[1][0]));
  dprintf(1,"{\"event\":\"a40-bootstrap-fixture\",\"receiptBytes\":96,\"credentialsVerified\":true,\"cleanTableAfterActualExec\":true,\"realActorPtraceAcceptance\":false}\n");
}
int main(int argc,char **argv){
  if(argc==2&&!strcmp(argv[1],"--bootstrap-child")){
    assert(fcntl(3,F_GETFD)<0&&errno==EBADF);
    DIR *dir=opendir("/proc/self/fd");assert(dir);struct dirent *entry;
    while((entry=readdir(dir)))if(entry->d_name[0]!='.'){
      int fd=atoi(entry->d_name);assert(fd==0||fd==1||fd==2||fd==4||fd==dirfd(dir));
    }assert(!closedir(dir));assert(write(1,"O",1)==1&&write(2,"E",1)==1);return 0;
  }
  assert(argc==2&&!strncmp(argv[1],"/tmp/rahal-p212-a40-",20));
  int root=open(argv[1],O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);assert(root>=0);
  struct stat st;assert(!fstat(root,&st)&&(st.st_mode&0777)==0700&&st.st_uid==geteuid());
  envelope40();storage40(root);bootstrap40();assert(!close(root));
  dprintf(1,"{\"event\":\"a40-mechanism-fixtures\",\"envelopeArithmetic\":true,\"phaseGapRefused\":true,\"tenLocalCategories\":true,\"providerVerifierAbsentRefused\":true,\"wholeEngineR3\":false,\"fullLocalR5\":false,\"U2Acceptance\":false}\n");
  return 0;
}
