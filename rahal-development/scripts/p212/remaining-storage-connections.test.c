/* Real owned files + ACTUAL category producer/destructor. Contract callbacks
 * and finite policy below are component controls, NOT production authority. */
#define main guardian_never_launched441
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
static unsigned fault441;
static int durable441(R40Local *l,R40LocalObject *o,unsigned phase){
 l->phases[o-l->objects]=phase;
 if((fault441==1&&phase==R402_OBJECT_CREATED)||
   (fault441==2&&phase==R402_CLEANUP_INTENT))o->rounded+=4096;
 return 1;
}
static int references441(const R40LocalObject *o){(void)o;return R40_REFS_NONE;}
int main(int argc,char **argv){
 if(argc!=2)return 2;
 char path[4096];assert(snprintf(path,sizeof(path),"%s/storage-new.XXXXXX",argv[1])<(int)sizeof(path));
 assert(mkdtemp(path));int dir=open(path,O_RDONLY|O_DIRECTORY|O_CLOEXEC);assert(dir>=0);
 for(unsigned test=0;test<3;test++){
  R39Policy policy={0};R39Ledger issuer;
  for(unsigned d=0;d<2;d++){
   policy.aggregate[d]=(R39Maximum){1048576,64,R39_FINITE};
   for(unsigned c=0;c<10;c++)policy.category[d][c]=(R39Maximum){65536,8,R39_FINITE};
  }
  r39_init(&issuer,&policy);R40FilePlan plans[10]={0};
  for(unsigned c=0;c<10;c++)plans[c].category=c;
  const R403StorageSite *site=&r403_sites[R39_MAIN];
  plans[R39_MAIN]=(R40FilePlan){.category=R39_MAIN,.sourceToken=site->token,
   .sourceHash=r403_site_hash(site),.leaf=site->leaf,.maximumBytes=8192,.maximumObjects=1,
   .metadataBytes=4096,.inodes=1,.directoryEntries=1,.providerCow=1,
   .providerSnapshots=1,.providerReplication=1,.evidence=R40_ALL,.dimensionEvidence=R40_ALL};
  R40Local local={0};assert(r40_local_init(&local,&issuer,dir,plans)==R39_OK);
  local.metadataReserved=local.journalReady=1;local.journalEpoch=local.namespaceEpoch=1;
  local.namespaceId=2;local.namespaceGeneration=3;local.durable=durable441;
  fault441=test==0?1:0;R40LocalObject *o=NULL;
  int rc=r40_local_create(&local,R39_MAIN,site->token,1,&o);
  if(test==0){
   assert(rc==R39_BAD_STATE&&!o);o=&local.objects[0];
   struct stat st;assert(!fstat(o->fd,&st)&&st.st_blocks==0);
   assert(o->state==R39_QUARANTINED);
  }else{
   assert(rc==R39_OK&&o);
   unsigned char input[512],output[512];memset(input,0xa7,sizeof(input));
   assert(pwrite(o->fd,input,sizeof(input),0)==sizeof(input)&&!fsync(o->fd));
   fault441=test==1?2:0;
   rc=r40_local_release(&local,o,references441);
   if(test==1){
    assert(rc==R39_BAD_STATE&&o->state==R39_QUARANTINED);
    assert(pread(o->fd,output,sizeof(output),0)==sizeof(output));
    assert(!memcmp(input,output,sizeof(input)));
    struct stat st;assert(!fstatat(local.root,o->name,&st,AT_SYMLINK_NOFOLLOW));
   }else{
    assert(rc==R39_OK&&o->fd==-1&&local.phases[0]==R402_LOCAL_RELEASED);
    assert(issuer.charged[R39_STORAGE]>0); /* NOT provider/global release */
   }
  }
  if(o->fd>=0){assert(!close(o->fd));assert(!unlinkat(local.root,o->name,0));}
  assert(!close(local.root));
 }
 assert(!close(dir)&&!rmdir(path));
 puts("{\"newStorageLifecycleCases\":3,\"realOwnedFiles\":true,\"productionAuthority\":false,\"globalReleaseClaimed\":false}");
 return 0;
}
