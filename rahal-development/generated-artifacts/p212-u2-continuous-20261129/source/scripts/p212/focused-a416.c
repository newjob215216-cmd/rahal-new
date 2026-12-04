#define _GNU_SOURCE
/* Changed-behavior component checks only. No fake Guardian, issuer/provider,
 * production callback installation, SQLite connection or application open. */
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/stat.h>
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionBrokerA27.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/scratchRegistryLayoutA416.node.h"
#define R403_REGISTRY_BYTES sizeof(A30Registry)
#include "../../artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/guardianRangeA416.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/guardianLocksA416.node.h"
static unsigned cases;
#define CHECK(x) do{if(!(x)){fprintf(stderr,"line %d: %s\n",__LINE__,#x);exit(1);}cases++;}while(0)
static void checksum(void *bytes,size_t offset,char out[65]){
 A24Sha s;a24sha_init(&s);a24sha_update(&s,bytes,offset);a24sha_final(&s,out);
}
static void rewrite(int root,const char *name,const void *data,size_t n){
 int f=openat(root,name,O_WRONLY|O_CREAT|O_TRUNC|O_NOFOLLOW|O_CLOEXEC,0600);
 assert(f>=0);assert(write(f,data,n)==(ssize_t)n);assert(!fsync(f));assert(!close(f));
}
static int readonly(int root,const char *name){
 int f=openat(root,name,O_RDONLY|O_NOFOLLOW|O_CLOEXEC|O_NOATIME);assert(f>=0);return f;
}
static void resource(void){
 static const char hash[]="1111111111111111111111111111111111111111111111111111111111111111";
 R40Term t={.id="pure-evaluator-test",.source="test",.function="test",.allocator="none",
  .admission="none",.destructor="none",.sourceHash=hash,.payload=4,.metadata=2,
  .instances=2,.actors=2,.domain=R39_MEMORY,.category=0,.phases=255,.evidence=R40_ALL};
 R40Manifest m={.terms=&t,.count=1,.fixedRuntime=100,.fixedMetadata=20,
  .headroom=10,.hardCeiling=154,.fixedEvidence=R40_ALL,.inventoryComplete=1};
 R40Evaluation e;
 CHECK(r40_evaluate(&m,&e)==R39_OK&&e.maximum==154);
 for(unsigned bit=1;bit<=128;bit<<=1){
  m.fixedEvidence=R40_ALL^bit;CHECK(r40_evaluate(&m,&e)==R39_CAPACITY_UNKNOWN);
 }
 m.fixedEvidence=256|R40_ALL;CHECK(r40_evaluate(&m,&e)==R39_CAPACITY_UNKNOWN);
 m.fixedEvidence=R40_ALL;
 uint64_t *fixed[]={&m.fixedRuntime,&m.fixedMetadata,&m.headroom,&m.hardCeiling};
 for(unsigned i=0;i<4;i++){
  uint64_t old=*fixed[i];*fixed[i]=0;CHECK(r40_evaluate(&m,&e)==R39_CAPACITY_UNKNOWN);*fixed[i]=old;
 }
 t.instances=0;CHECK(r40_evaluate(&m,&e)==R39_CAPACITY_UNKNOWN);t.instances=2;
 t.actors=0;CHECK(r40_evaluate(&m,&e)==R39_CAPACITY_UNKNOWN);t.actors=2;
 t.instances=UINT64_MAX;CHECK(r40_evaluate(&m,&e)==R39_OVER_LIMIT);t.instances=2;
 m.headroom=UINT64_MAX;CHECK(r40_evaluate(&m,&e)==R39_OVER_LIMIT);
 CHECK(r40_evaluate(&m,NULL)==R39_BAD_STATE);
 /* Pure arithmetic success is not an installed production resource policy. */
}
static void ranges(void){
 CHECK(r416_transfer(7,65536));CHECK(!r416_transfer(INT64_MAX,1));
 CHECK(!r416_transfer(0,R416_TRANSFER_MAX+1));CHECK(!r416_transfer(-1,4));
 int64_t done=0;
 while(done<65536){
  CHECK(r416_chunk(7,65536,done,7+done,4096));done+=4096;
 }
 CHECK(r416_chunk(0,4097,4096,4096,1));
 CHECK(!r416_chunk(0,8192,0,4096,4096)); /* skipped chunk */
 CHECK(!r416_chunk(0,8192,4096,0,4096)); /* replay */
 CHECK(!r416_chunk(0,8192,0,0,1)); /* shortened intermediate */
 CHECK(!r416_chunk(0,8192,0,0,0));
 CHECK(r416_chunk(12,0,0,12,0));
}
static void journals(int root){
 static R416LegacyNamespace old;
 static R402NamespaceImage out,now;
 old.magic=0x41343032;old.version=1;old.sequence=1;old.epoch=9;
 old.rootDev=3;old.rootIno=4;old.rootMount=5;
 old.ledger.guardian=getpid();old.ledger.obligations[0].state=R39_HELD;
 old.objects[0].state=R39_HELD;old.objects[0].fd=88;old.objects[0].reservation=123;
 old.objects[0].category=R39_MAIN;strcpy(old.objects[0].name,"catalog.sqlite");
 checksum(&old,offsetof(R416LegacyNamespace,sha),old.sha);
 rewrite(root,"legacy",&old,sizeof(old));int f=readonly(root,"legacy");
 struct stat before,after;CHECK(!fstat(f,&before));
 CHECK(r416_namespace_decode(f,&out)==R416_JOURNAL_V1_INVENTORY);
 CHECK(out.version==1&&out.ledger.guardian==-1&&out.objects[0].fd==-1&&
  out.objects[0].reservation==123&&out.objects[0].state==R39_QUARANTINED&&
  out.ledger.obligations[0].state==R39_QUARANTINED&&!out.objects[0].rpcTicket);
 CHECK(!fstat(f,&after)&&before.st_size==after.st_size&&
  before.st_mtim.tv_sec==after.st_mtim.tv_sec&&before.st_mtim.tv_nsec==after.st_mtim.tv_nsec);
 close(f);f=openat(root,"legacy",O_RDWR|O_CLOEXEC|O_NOFOLLOW);
 CHECK(!r416_namespace_decode(f,&out));close(f);
 old.sha[0]^=1;rewrite(root,"legacy",&old,sizeof(old));f=readonly(root,"legacy");
 CHECK(!r416_namespace_decode(f,&out));close(f);old.sha[0]^=1;
 rewrite(root,"legacy",&old,sizeof(old)-1);f=readonly(root,"legacy");
 CHECK(!r416_namespace_decode(f,&out));close(f);
 rewrite(root,"legacy",&old,sizeof(old));f=readonly(root,"legacy");
 now.magic=0x41343032;now.version=2;now.sequence=2;now.epoch=9;
 now.rootDev=3;now.rootIno=4;now.rootMount=5;
 now.objects[0].state=R39_HELD;now.objects[0].rpcConnection=2;now.objects[0].fd=99;
 checksum(&now,offsetof(R402NamespaceImage,sha),now.sha);
 rewrite(root,"current",&now,sizeof(now));int g=readonly(root,"current");
 CHECK(r416_namespace_decode(g,&out)==R416_JOURNAL_V2);
 R40Local local={.initialized=1,.journalEpoch=9,.dev=3,.ino=4,.mount=5,
  .journalFds={f,g}};
 CHECK(r402_namespace_recover(&local,&out)&&out.version==2&&
  out.objects[0].rpcConnection==2&&out.objects[0].fd==-1&&out.ledger.guardian==-1);
 close(f);old.sequence=3;checksum(&old,offsetof(R416LegacyNamespace,sha),old.sha);
 rewrite(root,"legacy",&old,sizeof(old));f=readonly(root,"legacy");local.journalFds[0]=f;
 CHECK(!r402_namespace_recover(&local,&out)); /* v2 -> v1 rollback */
 close(f);close(g);
 static R416LegacyBootstrap boot;
 static R403NamespaceImage decoded;
 boot.magic=0x41343033;boot.version=1;boot.sequence=7;
 boot.registryBytes=3;memcpy(boot.registry,"abc",3);boot.objects[0]=old.objects[0];
 checksum(&boot,offsetof(R416LegacyBootstrap,sha),boot.sha);
 rewrite(root,"bootstrap",&boot,sizeof(boot));f=readonly(root,"bootstrap");
 CHECK(r416_bootstrap_decode(f,&decoded)==R416_JOURNAL_V1_INVENTORY&&
  decoded.registryBytes==3&&!memcmp(decoded.registry,"abc",3)&&decoded.objects[0].fd==-1);
 close(f);boot.sha[2]^=1;rewrite(root,"bootstrap",&boot,sizeof(boot));f=readonly(root,"bootstrap");
 CHECK(!r416_bootstrap_decode(f,&decoded));close(f);
 CHECK(!unlinkat(root,"legacy",0)&&!unlinkat(root,"current",0)&&!unlinkat(root,"bootstrap",0));
}
static void locks(int root){
 int a=openat(root,"ofd",O_RDWR|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);
 int b=openat(root,"ofd",O_RDWR|O_NOFOLLOW|O_CLOEXEC);
 CHECK(a>=0&&b>=0);int al=0,bl=0;
 CHECK(r416_change_lock(a,&al,SQLITE_LOCK_SHARED,0)==SQLITE_OK);
 CHECK(r416_change_lock(b,&bl,SQLITE_LOCK_SHARED,0)==SQLITE_OK);
 CHECK(r416_change_lock(a,&al,SQLITE_LOCK_RESERVED,0)==SQLITE_OK);
 CHECK(r416_change_lock(b,&bl,SQLITE_LOCK_RESERVED,0)==SQLITE_BUSY);
 CHECK(r416_change_lock(a,&al,SQLITE_LOCK_EXCLUSIVE,0)==SQLITE_BUSY);
 CHECK(r416_change_lock(b,&bl,SQLITE_LOCK_NONE,1)==SQLITE_OK);
 CHECK(r416_change_lock(a,&al,SQLITE_LOCK_EXCLUSIVE,0)==SQLITE_OK);
 CHECK(r416_change_lock(b,&bl,SQLITE_LOCK_SHARED,0)==SQLITE_BUSY);
 CHECK(r416_change_lock(a,&al,SQLITE_LOCK_NONE,1)==SQLITE_OK);
 CHECK(r416_change_lock(b,&bl,SQLITE_LOCK_SHARED,0)==SQLITE_OK);
 CHECK(r416_change_lock(b,&bl,SQLITE_LOCK_NONE,1)==SQLITE_OK);
 CHECK(!close(a)&&!close(b)&&!unlinkat(root,"ofd",0));
}
int main(int argc,char **argv){
 if(argc!=2)return 64;
 char resolved[4096];if(!realpath(argv[1],resolved)||
  !strstr(resolved,"/generated-artifacts/p212-a416/delivery-"))return 65;
 int root=open(resolved,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
 if(root<0)return 66;
 resource();unsigned r=cases;ranges();unsigned c=cases-r;
 journals(root);unsigned j=cases-r-c;locks(root);unsigned l=cases-r-c-j;
 close(root);
 printf("{\"resource\":%u,\"ranges\":%u,\"journals\":%u,\"independentOFDLocks\":%u,"
  "\"cases\":%u,\"authorityIssued\":false,\"sqliteConnectionsOpened\":0,"
  "\"scope\":\"CHANGED_COMPONENTS_NOT_INTEGRATED_ACCEPTANCE\"}\n",r,c,j,l,cases);
 return 0;
}
