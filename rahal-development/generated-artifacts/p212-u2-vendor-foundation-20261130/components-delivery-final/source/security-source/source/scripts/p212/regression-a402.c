/* NEW targeted regressions only. The journal ledger is a synthetic UNIT
 * ledger, never a provider receipt or production resource policy. */
#define main retained_guardian_main402
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include "../../artifacts/rahal/lib/rawEvidence/persistence/runtimeBootstrapA40.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/kernelMappingA402.node.h"
#include <assert.h>
#define require402(yes) do{if(!(yes)){fprintf(stderr,"A402_TARGETED_REGRESSION line %d: %s (errno=%d)\n",__LINE__,#yes,errno);abort();}}while(0)
int main(int argc,char **argv){
  require402(argc==3);
  uint64_t args[6]={0};
  require402(r402_route(SYS_fork,args)==R402_FORK_COW);
  require402(r402_route(SYS_clone3,args)==R402_FORK_COW);
  require402(r402_route(SYS_shmat,args)==R402_SHARED_MEMORY);
  args[2]=O_RDWR|O_CREAT;require402(r402_route(SYS_openat,args)==R402_MUTATION);
  require402(r402_route(SYS_pwrite64,args)==R402_MUTATION);
  args[1]=4096;args[2]=PROT_READ|PROT_WRITE;args[3]=MAP_PRIVATE|MAP_ANONYMOUS;
  require402(r402_route(SYS_mmap,args)==R402_PRIVATE_WRITE);
  args[2]=PROT_EXEC;require402(r402_route(SYS_mmap,args)==R402_EXEC_ANONYMOUS);
  args[2]=PROT_READ;require402(r402_route(SYS_mmap,args)==R402_ROUTE_OK);
  R40Manifest manifest=production_manifest40();R40Evaluation evaluated;
  require402(manifest.count==25&&!manifest.inventoryComplete&&r40_evaluate(&manifest,&evaluated)==R39_CAPACITY_UNKNOWN);
  for(unsigned i=0;i<manifest.count;i++)require402(r40_hash(manifest.terms[i].sourceHash));
  R40LocalObject *never=NULL;A27Message unknown={.type=A402_NATIVE_CREATE};
  require402(engine_native_create402(&unknown,&never)==R39_CAPACITY_UNKNOWN&&!never);
  R402Operation op={.magic=0x41343032,.version=1,.category=R39_MAIN,.sourceToken=1,
    .epoch=1,.generation=1,.reservation=1,.dev=1,.ino=1,.mount=1,.maximum=4096},roundtrip;
  r402_operation_pack(&unknown,&op);require402(r402_operation_read(&unknown,&roundtrip));
  require402(!memcmp(&op,&roundtrip,sizeof(op)));unknown.stage[sizeof(op)]=1;
  require402(!r402_operation_read(&unknown,&roundtrip));
  int fixture=open(argv[1],O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);require402(fixture>=0);
  R39Policy policy={0};for(unsigned d=0;d<2;d++){
    policy.aggregate[d]=(R39Maximum){16777216,32,R39_FINITE};
    for(unsigned c=0;c<10;c++)policy.category[d][c]=(R39Maximum){16777216,32,R39_FINITE};
  }
  R39Ledger ledger;r39_init(&ledger,&policy);R40Local local;R40FilePlan plans[10]={{0}};
  for(unsigned i=0;i<10;i++)plans[i]=(R40FilePlan){.category=i,.sourceToken=i+1};
  require402(r40_local_init(&local,&ledger,fixture,plans)==R39_OK);
  int journals[2];uint64_t ids[2],epoch=a27_start(getpid());
  for(unsigned i=0;i<2;i++){
    char name[32];snprintf(name,sizeof(name),"unit-journal-%u",i);
    journals[i]=openat(fixture,name,O_RDWR|O_CREAT|O_EXCL|O_CLOEXEC|O_NOFOLLOW,0600);require402(journals[i]>=0);
    require402(!ftruncate(journals[i],sizeof(R402NamespaceImage))&&
      !posix_fallocate(journals[i],0,sizeof(R402NamespaceImage))&&!fsync(journals[i]));
    struct stat st;require402(!fstat(journals[i],&st));
    uint64_t request[2][10]={{0}};request[R39_STORAGE][R39_CLEANUP_JOURNAL]=sizeof(R402NamespaceImage);
    require402(r39_reserve(&ledger,st.st_ino,epoch,request,&ids[i])==R39_OK);
  }
  require402(r402_namespace_bind(&local,journals,ids,epoch));
  R40LocalObject *not_created=NULL;
  require402(r40_local_create(&local,R39_MAIN,1,epoch,&not_created)==R39_CAPACITY_UNKNOWN&&!not_created);
  uint64_t request[2][10]={{0}},id;request[R39_STORAGE][R39_MAIN]=4096;
  require402(r39_reserve(&ledger,UINT64_C(0xa402),epoch,request,&id)==R39_OK);
  R40LocalObject *o=&local.objects[0];
  *o=(R40LocalObject){.reservation=id,.sourceToken=1,.generation=1,.epoch=epoch,
    .maximum=4096,.rounded=4096,.fd=-1,.category=R39_MAIN,.state=R39_HELD};
  snprintf(o->name,sizeof(o->name),"unit-object");
  require402(local.durable(&local,o,R402_INTENT));
  o->fd=openat(fixture,o->name,O_RDWR|O_CREAT|O_EXCL|O_CLOEXEC|O_NOFOLLOW,0600);require402(o->fd>=0);
  struct stat st;require402(!fstat(o->fd,&st));o->dev=st.st_dev;o->ino=st.st_ino;o->mount=local.mount;
  require402(local.durable(&local,o,R402_OBJECT_CREATED));
  require402(!fallocate(o->fd,FALLOC_FL_KEEP_SIZE,0,4096)&&!fsync(o->fd));
  require402(local.durable(&local,o,R402_LOCAL_RESERVED));
  require402(local.durable(&local,o,R402_IDENTITY_VERIFIED));
  require402(local.durable(&local,o,R402_MATERIALIZED));
  require402(local.durable(&local,o,R402_SYNC_COMMITTED));
  require402(!local.durable(&local,o,R402_FINAL_RELEASED));
  uint64_t charged=ledger.charged[R39_STORAGE];R402NamespaceImage recovered;
  require402(r402_namespace_recover(&local,&recovered)&&recovered.ledger.guardian==-1&&
    recovered.objects[0].state==R39_QUARANTINED&&recovered.objects[0].fd==-1&&
    recovered.ledger.charged[R39_STORAGE]==charged);
  require402(r40_local_release(&local,o,NULL)==R39_BAD_STATE&&o->state==R39_QUARANTINED&&
    ledger.charged[R39_STORAGE]==charged);
  unsigned char torn=0;require402(pwrite(journals[0],&torn,1,0)==1&&!fsync(journals[0]));
  require402(!r402_namespace_recover(&local,&recovered)&&ledger.charged[R39_STORAGE]==charged);
  int image=open(argv[2],O_RDONLY|O_CLOEXEC|O_NOFOLLOW);require402(image>=0&&r402_exec_image(image));
  int sealed=memfd_create("a402-test-image",MFD_ALLOW_SEALING|MFD_CLOEXEC);require402(sealed>=0);
  char bytes[4096];ssize_t n;while((n=read(image,bytes,sizeof(bytes)))>0)require402(write(sealed,bytes,(size_t)n)==n);
  require402(n==0&&!fcntl(sealed,F_ADD_SEALS,15));
  int output[2],errors[2],pair[2];require402(!pipe2(output,O_CLOEXEC)&&!pipe2(errors,O_CLOEXEC)&&
    !socketpair(AF_UNIX,SOCK_SEQPACKET|SOCK_CLOEXEC,0,pair));
  int one=1;require402(!setsockopt(pair[0],SOL_SOCKET,SO_PASSCRED,&one,sizeof(one)));
  int null=open("/dev/null",O_RDONLY|O_CLOEXEC);require402(null>=0);
  int raw[5]={null,output[1],errors[1],sealed,pair[1]};R40SourceFd pins[5];
  for(unsigned i=0;i<5;i++)require402(r40_source_pin(&pins[i],raw[i],i+1,i+101));
  require402(r402_whitelist(pins));R40SourceFd alias[5];memcpy(alias,pins,sizeof(alias));alias[2]=pins[1];
  require402(!r402_whitelist(alias)&&!r40_child_table(alias)); /* no FD mutation */
  pid_t child=fork();require402(child>=0);
  if(!child){if(!r40_child_table(pins))_exit(120);
    char *args402[]={"a402-exit",NULL},*env402[]={NULL};syscall(SYS_execveat,3,"",args402,env402,AT_EMPTY_PATH);_exit(121);}
  R40Bootstrap receipt;
  require402(r40_parent_receipt(pair[0],child,pins,&receipt));
  require402(send(pair[0],"G",1,MSG_NOSIGNAL)==1);
  close(pair[1]);close(output[1]);close(errors[1]);
  int status;require402(waitpid(child,&status,0)==child&&WIFEXITED(status)&&WEXITSTATUS(status)==0);
  n=read(output[0],bytes,sizeof(bytes));
  static const char after_exec[]="A402_AFTER_EXEC_FIVE_SLOT\n";
  require402(n==(ssize_t)sizeof(after_exec)-1&&!memcmp(bytes,after_exec,sizeof(after_exec)-1));
  int self=open("/proc/self/exe",O_RDONLY|O_CLOEXEC);R402KernelMapping mapping;
  (void)r402_kernel_mapping(getpid(),(uint64_t)(uintptr_t)&main,self,&mapping);close(self);
  printf("{\"event\":\"a402-targeted-regression\",\"productionNativeCreateRefused\":true,\"journalTearRetainedCharge\":true,\"afterExecFiveSlot\":true,\"syntheticUnitLedger\":true,\"providerReceiptFabricated\":false,\"kernelQueryErrno\":%d,\"kernelMetadataValid\":%s,\"kernelInodeDeviceMatched\":%s,\"fileMajor\":%u,\"fileMinor\":%u,\"vmaMajor\":%u,\"vmaMinor\":%u,\"fileInode\":\"%llu\",\"vmaInode\":\"%llu\",\"fileMount\":\"%llu\",\"exactKernelMountJoin\":false,\"productionAcceptance\":false}\n",
    mapping.queryErrno,mapping.metadataValid?"true":"false",mapping.inodeDeviceMatched?"true":"false",
    mapping.fileMajor,mapping.fileMinor,mapping.vma.major,mapping.vma.minor,
    (unsigned long long)mapping.fileInode,(unsigned long long)mapping.vma.inode,(unsigned long long)mapping.fileMount);
  for(unsigned i=0;i<25;i++)printf("{\"event\":\"a402-term-binding\",\"term\":\"%s\",\"source\":\"%s\",\"sourceSHA256\":\"%s\",\"payloadHint\":%llu,\"evidenceBits\":%u,\"finite\":false}\n",
    manifest.terms[i].id,manifest.terms[i].source,manifest.terms[i].sourceHash,
    (unsigned long long)manifest.terms[i].payload,manifest.terms[i].evidence);
  return 0;
}
