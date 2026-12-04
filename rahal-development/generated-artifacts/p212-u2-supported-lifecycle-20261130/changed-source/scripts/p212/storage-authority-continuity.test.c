/* Owned component controls over the ACTUAL MAIN producer/destructor.
 * Finite unit policy and journal callbacks are NOT production metadata,
 * provider capacity, remote receipts or a positive admission session. */
#define main never_launch_guardian_continuity
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
static unsigned continuityFault,foreignCalls;
static R39Ledger foreignIssuer;
static R40Local *activeLocal;
static int foreign_callback(R40Local *l,R40LocalObject *o,unsigned phase){
 (void)l;(void)o;(void)phase;foreignCalls++;return 1;
}
static int journal(R40Local *l,R40LocalObject *o,unsigned phase){
 l->phases[o-l->objects]=phase;
 if(phase==R402_INTENT){
  if(continuityFault==1)l->issuer=&foreignIssuer;
  if(continuityFault==2)l->namespaceGeneration++;
  if(continuityFault==3)l->journalContext=l;
  if(continuityFault==7)l->durable=foreign_callback;
 }
 if(phase==R402_IDENTITY_VERIFIED){
  if(continuityFault==4)l->durable=foreign_callback;
  if(continuityFault==10)l->metadataReserved=0;
 }
 if(continuityFault==9&&phase==R402_LOCAL_RESERVED)l->namespaceId=0;
 if(phase==R402_CLEANUP_INTENT){
  if(continuityFault==5)l->namespaceEpoch++;
  if(continuityFault==11)l->journalFds[0]=l->root;
  if(continuityFault==12)l->plans[o->category].maximumBytes++;
 }
 if(continuityFault==6&&phase==R402_LOCAL_RELEASED)l->namespaceGeneration++;
 return 1;
}
static int refs(const R40LocalObject *o){
 (void)o;if(continuityFault==8){activeLocal->issuer=&foreignIssuer;return R40_REFS_OPEN;}
 return R40_REFS_NONE;
}
int main(int argc,char **argv){
 assert(argc==2);char path[4096];
 assert(snprintf(path,sizeof(path),"%s/authority-continuity.XXXXXX",argv[1])<(int)sizeof(path));
 assert(mkdtemp(path));int dir=open(path,O_RDONLY|O_DIRECTORY|O_CLOEXEC);assert(dir>=0);
 for(unsigned scenario=1;scenario<=12;scenario++){
  R39Policy policy={0};R39Ledger issuer;
  for(unsigned d=0;d<2;d++){
   policy.aggregate[d]=(R39Maximum){1048576,64,R39_FINITE};
   for(unsigned c=0;c<10;c++)policy.category[d][c]=(R39Maximum){65536,8,R39_FINITE};
  }
  r39_init(&issuer,&policy);r39_init(&foreignIssuer,&policy);
  R40FilePlan plans[10]={0};for(unsigned c=0;c<10;c++)plans[c].category=c;
  const R403StorageSite *site=&r403_sites[R39_MAIN];
  plans[R39_MAIN]=(R40FilePlan){.category=R39_MAIN,.sourceToken=site->token,
   .sourceHash=r403_site_hash(site),.leaf=site->leaf,.maximumBytes=8192,.maximumObjects=1,
   .metadataBytes=4096,.inodes=1,.directoryEntries=1,.providerCow=1,
   .providerSnapshots=1,.providerReplication=1,.evidence=R40_ALL,.dimensionEvidence=R40_ALL};
  R40Local local={0};assert(r40_local_init(&local,&issuer,dir,plans)==R39_OK);
  local.metadataReserved=local.journalReady=1;local.journalEpoch=local.namespaceEpoch=1;
  local.namespaceId=2;local.namespaceGeneration=3;local.durable=journal;
  continuityFault=scenario==5||scenario==6||scenario==8||scenario==11||scenario==12?0:scenario;
  R40LocalObject *result=NULL;
  int rc=r40_local_create(&local,R39_MAIN,site->token,1,&result);
  R40LocalObject *o=&local.objects[0];
  if(!continuityFault){
   assert(rc==R39_OK&&result==o);unsigned char payload[512];memset(payload,0xa7,sizeof(payload));
   assert(pwrite(o->fd,payload,sizeof(payload),0)==sizeof(payload)&&!fsync(o->fd));
   continuityFault=scenario;activeLocal=&local;rc=r40_local_release(&local,o,refs);
   if(scenario!=6){
    unsigned char retained[512];assert(pread(o->fd,retained,sizeof(retained),0)==sizeof(retained));
    assert(!memcmp(payload,retained,sizeof(payload)));
    struct stat st;assert(!fstatat(local.root,o->name,&st,AT_SYMLINK_NOFOLLOW));
   }else assert(o->fd==-1); /* real destruction occurred; NEVER global release */
  }
  assert(rc==R39_BAD_STATE&&!foreignCalls);
  const R39Obligation *original=r39_find(&issuer,o->reservation);
  assert(original&&original->state==R39_QUARANTINED&&issuer.charged[R39_STORAGE]>0);
  assert(!foreignIssuer.charged[R39_STORAGE]);
  if(scenario!=12)assert(local.rootUncertain);
  if(o->fd>=0){assert(!close(o->fd));assert(!unlinkat(local.root,o->name,0));}
  assert(!close(local.root));
 }
 assert(!close(dir)&&!rmdir(path));
 puts("{\"authorityContinuityCases\":12,\"actualProducer\":\"MAIN\",\"ownedFiles\":true,\"productionAuthority\":false,\"remoteCapacity\":false,\"globalRelease\":false}");
 return 0;
}
