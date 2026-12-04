/* Isolated component model ONLY. Finite ledger, metadata flag, journal and
 * reference callbacks below are SYNTHETIC. They never enter Guardian's real
 * admission path or prove real metadata/provider reservation or release. */
#define _GNU_SOURCE
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionBrokerA27.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/localStorageA40.node.h"
#include <assert.h>
#ifndef RAHAL_A408_TEST_ROOT
#error Compiler-pinned disposable fixture required
#endif
static int journal(R40Local *l,R40LocalObject *o,unsigned phase){
  assert(o>=l->objects&&o<l->objects+R40_LOCAL_SLOTS);
  l->phases[o-l->objects]=phase;return 1;
}
static int no_refs(const R40LocalObject *o){(void)o;return R40_REFS_NONE;}
int main(void){
  int root=open(RAHAL_A408_TEST_ROOT,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);
  assert(root>=0);struct stat st;assert(!fstat(root,&st)&&(st.st_mode&0777)==0700);
  R39Policy policy={0};
  for(unsigned d=0;d<R39_DOMAINS;d++){
    policy.aggregate[d]=(R39Maximum){.bytes=1048576,.instances=64,.knowledge=R39_FINITE};
    for(unsigned c=0;c<10;c++)
      policy.category[d][c]=(R39Maximum){.bytes=65536,.instances=4,.knowledge=R39_FINITE};
  }
  R39Ledger issuer;r39_init(&issuer,&policy);R40FilePlan plans[10]={0};
  for(unsigned c=0;c<10;c++)plans[c]=(R40FilePlan){
    .sourceToken=r403_sites[c].token,.maximumBytes=4096,.maximumObjects=r403_sites[c].leaf?1:2,
    .metadataBytes=4096,.inodes=1,.directoryEntries=1,.providerCow=1,.providerSnapshots=1,
    .providerReplication=1,.dimensionEvidence=R40_ALL,.category=c,.evidence=R40_ALL,
    .sourceHash=r403_site_hash(&r403_sites[c]),.leaf=r403_sites[c].leaf};
  R40Local local;assert(r40_local_init(&local,&issuer,root,plans)==R39_OK);
  local.journalReady=1;local.journalEpoch=1;local.durable=journal;
  local.namespaceId=31;local.namespaceGeneration=1;local.namespaceEpoch=1;
  R40LocalObject *o=NULL;
  assert(r40_local_create(&local,R39_WORKER_FILES,r403_sites[R39_WORKER_FILES].token,1,&o)==
    R39_CAPACITY_UNKNOWN&&!o&&!local.sequence); /* production's unknown metadata remains closed */
  /* This assignment exists in this component fixture only, not production. */
  local.metadataReserved=1;
  local.plans[R39_MAIN].maximumObjects=2;
  assert(r40_local_create(&local,R39_MAIN,r403_sites[R39_MAIN].token,1,&o)==R39_BAD_STATE&&
    !o&&!local.sequence&&!issuer.charged[R39_STORAGE]);
  assert(!r408_dynamic_site(R39_WORKER_FILES,r403_sites[R39_OTHER].token,
    R403_SCOPE_SCRATCH,R403_CREATE));
  assert(!r408_dynamic_site(R39_SCRATCH,r403_sites[R39_SCRATCH].token,
    R403_SCOPE_SCRATCH,R403_CREATE));
  assert(!r403_site_request(R39_WORKER_FILES,r403_sites[R39_WORKER_FILES].token,"anything",9,
    R403_SCOPE_SCRATCH,R403_CREATE,1));
  R40LocalObject *a=NULL,*b=NULL,*other=NULL;
  assert(r40_local_create(&local,R39_WORKER_FILES,r403_sites[R39_WORKER_FILES].token,1,&a)==R39_OK);
  assert(r40_local_create(&local,R39_WORKER_FILES,r403_sites[R39_WORKER_FILES].token,1,&b)==R39_OK);
  assert(a!=b&&strcmp(a->name,b->name)&&r40_local_identity(&local,a)&&r40_local_identity(&local,b));
  uint64_t sequence=local.sequence,charged=issuer.charged[R39_STORAGE];
  assert(r40_local_create(&local,R39_WORKER_FILES,r403_sites[R39_WORKER_FILES].token,1,&o)==R39_EXHAUSTED&&
    !o&&local.sequence==sequence&&issuer.charged[R39_STORAGE]==charged);
  assert(r40_local_create(&local,R39_OTHER,r403_sites[R39_OTHER].token,1,&other)==R39_OK);
  char name[sizeof(a->name)];memcpy(name,a->name,sizeof(name));
  strcpy(a->name,"wrong-canonical-slot");
  assert(r40_local_release(&local,a,no_refs)==R39_BAD_STATE&&a->fd>=0);
  memcpy(a->name,name,sizeof(name));
  assert(!renameat(local.root,a->name,local.root,"moved"));
  assert(!r40_local_identity(&local,a)); /* FD/name physical identity, not a prefix match */
  assert(!renameat(local.root,"moved",local.root,a->name));
  charged=issuer.charged[R39_STORAGE];
  assert(r40_local_release(&local,a,no_refs)==R39_OK&&a->fd==-1);
  assert(r40_local_release(&local,a,no_refs)==R39_OK&&issuer.charged[R39_STORAGE]==charged);
  assert(r40_local_release(&local,b,no_refs)==R39_OK);
  assert(r40_local_release(&local,other,no_refs)==R39_OK);
  assert(issuer.charged[R39_STORAGE]==charged); /* no aggregate/provider release */
  assert(r40_local_create(&local,R39_WORKER_FILES,r403_sites[R39_WORKER_FILES].token,1,&o)==R39_EXHAUSTED);
  assert(!close(local.root)&&!close(root));
  puts("{\"event\":\"a408-native-dynamic-slots\",\"created\":3,\"localOnlyRelease\":true,"
    "\"unreleasedChargesRetained\":true,\"rpcUpgradeRefused\":true,"
    "\"metadataAndReferences\":\"SYNTHETIC_COMPONENT_ONLY\",\"provider\":\"UNKNOWN\","
    "\"productionCallerCoverage\":false}");
}
