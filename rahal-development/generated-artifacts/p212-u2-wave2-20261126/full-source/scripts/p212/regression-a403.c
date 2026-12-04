/* Focused component regression. Not an Owner/Guardian production launch,
 * authenticated provider fixture, SQLite run, or integrated U2 acceptance. */
#define main retained_guardian_main403
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
static R403Bootstrap fixture403;
static R40Local fixture_local403;
static R39Ledger fixture_ledger403;
int main(int argc,char **argv){
  assert(argc==2);
  int storage=open(argv[1],O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);assert(storage>=0);
  struct stat initial;assert(!fstat(storage,&initial));
  R39Policy unknown={0};r39_init(&fixture_ledger403,&unknown);
  const char *source=R402_BUILD_SOURCE_SHA;
  assert(!r403_bootstrap_provision(&fixture403,&fixture_ledger403,storage,getpid(),
    a27_start(getpid()),1,1,source,NULL,&provider40,initial.st_dev,initial.st_ino));
  assert(fixture403.phase==R403_BOOT_EMPTY&&!fixture_ledger403.charged[R39_STORAGE]);
  puts("{\"event\":\"a403-no-authority-before-create\",\"scratchCreated\":false,\"journalCreated\":false,\"providerReceiptCreated\":false}");

  assert(r403_directory(storage,&fixture403.storage));
  snprintf(fixture403.scratchLeaf,sizeof(fixture403.scratchLeaf),"rahal-v2-stage-%ld-native",(long)getpid());
  assert(!mkdirat(storage,fixture403.scratchLeaf,0700));
  int child=openat(storage,fixture403.scratchLeaf,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);assert(child>=0);
  assert(r403_directory(child,&fixture403.payload));
  R40FilePlan plans[10]={0};for(unsigned i=0;i<10;i++)plans[i].category=i;
  assert(r40_local_init(&fixture_local403,&fixture_ledger403,child,plans)==R39_OK);
  assert(fixture403.storage.ino!=fixture403.payload.ino);
  assert(r403_namespace_edge(&fixture_local403,&fixture403));
  fixture403.phase=R403_BOOT_REGISTERED;
  assert(!r403_namespace_bind(&fixture_local403,&fixture403));
  assert(!fixture_local403.journalReady&&!fixture_local403.metadataReserved&&!fixture_local403.durable);
  uint64_t original=fixture_local403.ino;fixture_local403.ino=fixture403.storage.ino;
  assert(!r403_namespace_edge(&fixture_local403,&fixture403));fixture_local403.ino=original;
  assert(!mkdirat(storage,"wrong-child",0700));
  int wrong=openat(storage,"wrong-child",O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);assert(wrong>=0);
  R403Directory expected=fixture403.payload;assert(r403_directory(wrong,&fixture403.payload));
  assert(!r403_namespace_edge(&fixture_local403,&fixture403));fixture403.payload=expected;
  printf("{\"event\":\"a403-distinct-roots\",\"stageInode\":\"%llu\",\"scratchInode\":\"%llu\",\"mount\":\"%llu\",\"exactChildEdge\":true,\"namespaceAdmitted\":false}\n",
    (unsigned long long)fixture403.storage.ino,(unsigned long long)expected.ino,(unsigned long long)expected.mount);

  for(unsigned c=0;c<4;c++){
    const R403StorageSite *s=&r403_sites[c];
    assert(r403_site_request(c,s->token,s->leaf,strlen(s->leaf)+1,R403_SCOPE_SCRATCH,R403_CREATE,1)==s);
    assert(!r403_site_request(c,s->token,"../catalog.sqlite",18,R403_SCOPE_SCRATCH,R403_CREATE,1));
    assert(!r403_site_request(c,s->token,"alternate.sqlite",17,R403_SCOPE_SCRATCH,R403_CREATE,1));
    assert(!r403_site_request(c,s->token+1,s->leaf,strlen(s->leaf)+1,R403_SCOPE_SCRATCH,R403_CREATE,1));
  }
  for(unsigned c=4;c<10;c++)assert(!r403_site_request(c,r403_sites[c].token,"unapproved",11,
    R403_SCOPE_SCRATCH,R403_CREATE,1));
  puts("{\"event\":\"a403-canonical-sites\",\"canonicalRequestSelectors\":4,\"internalOrUnsupportedOwnerCategories\":6,\"alternateTraversalTokenRejected\":true,\"noObjectCreated\":true}");

  R403Operation op={.magic=0x41343033,.version=2,.category=0,.sourceToken=r403_sites[0].token,
    .epoch=1,.generation=1,.reservation=1,.dev=1,.ino=1,.mount=1,.maximum=1,
    .namespaceId=1,.namespaceGeneration=1,.metadataBytes=1,.inodes=1,.entries=1,
    .providerCow=1,.providerSnapshots=1,.providerReplication=1},decoded;
  memcpy(op.sourceHash,r403_site_hash(&r403_sites[0]),65);
  A27Message wire={.owner=getpid()};r403_operation_pack(&wire,&op);
  assert(r403_operation_read(&wire,&decoded));
  assert(!engine_operation402(&wire)); /* a selector is not a reservation */
  wire.stage[R403_OPERATION_BYTES]=1;assert(!r403_operation_read(&wire,&decoded));
  op.namespaceGeneration=0;r403_operation_pack(&wire,&op);
  assert(!r403_operation_read(&wire,&decoded));
  R402Operation legacy;assert(!r402_operation_read(&wire,&legacy));
  puts("{\"event\":\"a403-versioned-selector\",\"namespaceSourceDimensionsBound\":true,\"paddingRejected\":true,\"zeroGenerationRejected\":true,\"selectorGrantsCapacity\":false}");

  uint64_t args[6]={0};unsigned accepted=0;
  for(unsigned nr=0;nr<600;nr++)if(r402_route(nr,args)==R402_ROUTE_OK){
    assert(nr==SYS_exit||nr==SYS_exit_group);accepted++;
  }
  assert(accepted==2);
  assert(r402_route(SYS_memfd_create,args)==R403_SYSCALL_UNREVIEWED);
  assert(r402_route(SYS_open,args)==R403_RESOURCE_UNRESERVED);
  args[1]=4096;args[2]=PROT_READ;args[3]=MAP_PRIVATE;
  assert(r402_route(SYS_mmap,args)==R403_RESOURCE_UNRESERVED);
  memset(args,0,sizeof(args));args[0]=3;args[4]=AT_EMPTY_PATH;assert(r402_route(SYS_execveat,args)==R402_ROUTE_OK);
  args[0]=4;assert(r402_route(SYS_execveat,args)!=R402_ROUTE_OK);
  puts("{\"event\":\"a403-syscall-default-refusal\",\"evaluatedNumbers\":600,\"zeroArgumentAcceptedExitCalls\":2,\"unbudgetedReadOnlyMmapAndOpenRefused\":true,\"kernelProbePerformed\":false}");

  R403NamespaceImage *recovery=NULL;static R403Bootstrap recovery403;
  assert(r403_recovery_open(&recovery403,storage,getpid(),1,1,1,initial.st_dev,initial.st_ino,source,&recovery)==0);
  char partial[80];snprintf(partial,sizeof(partial),".a403-journal-%016llx-0",(unsigned long long)1);
  int incomplete=openat(storage,partial,O_WRONLY|O_CREAT|O_EXCL|O_CLOEXEC|O_NOFOLLOW,0600);
  assert(incomplete>=0&&!close(incomplete));
  memset(&recovery403,0,sizeof(recovery403));
  assert(r403_recovery_open(&recovery403,storage,getpid(),1,1,1,initial.st_dev,initial.st_ino,source,&recovery)==-1);
  assert(recovery403.phase==R403_BOOT_QUARANTINED&&!recovery);
  puts("{\"event\":\"a403-partial-recovery\",\"invalidEmptyFixtureOnly\":true,\"legacyFallbackAllowed\":false,\"issuerRestored\":false,\"providerReceiptCreated\":false}");

  R40Manifest m=production_manifest40();R40Evaluation e;
  assert(r40_evaluate(&m,&e)==R39_CAPACITY_UNKNOWN&&m.count==25&&!m.inventoryComplete);
  for(unsigned i=0;i<m.count;i++)printf("{\"event\":\"a403-term\",\"term\":\"%s\",\"source\":\"%s\",\"sha256\":\"%s\",\"payloadHint\":%llu,\"finite\":false}\n",
    m.terms[i].id,m.terms[i].source,m.terms[i].sourceHash,(unsigned long long)m.terms[i].payload);
  printf("{\"event\":\"a403-layout\",\"bootstrapWorkspaceBytes\":%zu,\"journalImageBytes\":%zu,\"registryBytes\":%zu,\"frameBytes\":%zu,\"phaseOffset\":%zu,\"magic\":%u,\"ackType\":%u,\"refusedType\":%u,\"preleaseType\":%u,\"operationBytes\":%u,\"wholeEngineBoundProved\":false}\n",
    sizeof(R403Bootstrap),sizeof(R403NamespaceImage),sizeof(A30Registry),sizeof(A27Message),
    offsetof(A27Message,phase),A27_MAGIC,A27_ACK,A39_ENGINE_REFUSED,A403_PRELEASE_SOURCE_CONTROL,R403_OPERATION_BYTES);
  assert(!close(wrong)&&!close(child)&&!close(storage));return 0;
}
