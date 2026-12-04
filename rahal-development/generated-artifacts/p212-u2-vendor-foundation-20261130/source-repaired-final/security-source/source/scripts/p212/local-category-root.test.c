/* Real owned regular files; canonical MAIN/WAL plans and existing R39 issuer.
 * Component finite policy/journal callback only, no production actor/grant. */
#define _GNU_SOURCE
#include <unistd.h>
static int fixture_close443(int);
#define close fixture_close443
#define main guardian_not_started443
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#undef close
#include <assert.h>
static unsigned mode443;
static int other443=-1;
static int refusedClose443=-1;
static unsigned closeCalls443;
static int fixture_close443(int fd){
 if(fd==refusedClose443){closeCalls443++;errno=EIO;return -1;}
 return close(fd);
}
static int durable443(R40Local *l,R40LocalObject *o,unsigned phase){
 l->phases[o-l->objects]=phase;
 if(phase==R402_INTENT){
  if(mode443==1)o->maximum++;
  if(mode443==2)l->root=other443;
  if(mode443==3)l->rootOwned=0;
 }
 return 1;
}
static int none443(const R40LocalObject *o){(void)o;return R40_REFS_NONE;}
int main(int argc,char **argv){
 assert(argc==2);char root443[4096],alternate443[4096];
 assert(snprintf(root443,sizeof(root443),"%s/category-root.XXXXXX",argv[1])<(int)sizeof(root443));
 assert(snprintf(alternate443,sizeof(alternate443),"%s/category-other.XXXXXX",argv[1])<(int)sizeof(alternate443));
 assert(mkdtemp(root443)&&mkdtemp(alternate443));
 int rootFd=open(root443,O_RDONLY|O_DIRECTORY|O_CLOEXEC);
 other443=open(alternate443,O_RDONLY|O_DIRECTORY|O_CLOEXEC);assert(rootFd>=0&&other443>=0);
 unsigned cases=0;
 for(unsigned category=0;category<2;category++)for(mode443=0;mode443<4;mode443++){
  R39Policy policy={0};R39Ledger issuer={0};
  for(unsigned d=0;d<2;d++){policy.aggregate[d]=(R39Maximum){1048576,64,R39_FINITE};
   for(unsigned c=0;c<10;c++)policy.category[d][c]=(R39Maximum){65536,8,R39_FINITE};}
  r39_init(&issuer,&policy);
  R40FilePlan plans[10]={0};for(unsigned c=0;c<10;c++)plans[c].category=c;
  const R403StorageSite *site=&r403_sites[category];
  plans[category]=(R40FilePlan){.category=category,.sourceToken=site->token,.sourceHash=r403_site_hash(site),
   .leaf=site->leaf,.maximumBytes=4096,.maximumObjects=1,.metadataBytes=4096,.inodes=1,.directoryEntries=1,
   .providerCow=1,.providerSnapshots=1,.providerReplication=1,.evidence=R40_ALL,.dimensionEvidence=R40_ALL};
  R40Local local={0};assert(r40_local_init(&local,&issuer,rootFd,plans)==R39_OK);
  int owned=local.root;local.durable=durable443;local.metadataReserved=local.journalReady=1;
  local.journalEpoch=local.namespaceEpoch=1;local.namespaceId=2;local.namespaceGeneration=3;
  R40LocalObject *o=NULL;
  int rc=r40_local_create(&local,category,site->token,1,&o);
  if(!mode443){
   assert(rc==R39_OK&&o&&local.rootOwned);
   assert(r40_local_retire_root(&local)==R39_BAD_STATE); /* live child */
   assert(r40_local_release(&local,o,none443)==R39_OK);
   uint64_t charged=issuer.charged[R39_STORAGE];assert(charged);
   assert(r40_local_retire_root(&local)==R39_OK&&local.root==-1);
   assert(fcntl(owned,F_GETFD)==-1&&errno==EBADF);
   assert(r40_local_retire_root(&local)==R39_OK&&issuer.charged[R39_STORAGE]==charged);
   local.rootOwned=0;local.root=rootFd;
   assert(r40_local_retire_root(&local)==R39_OK&&fcntl(rootFd,F_GETFD)>=0); /* borrowed */
  }else{
   assert(rc==R39_BAD_STATE&&!o&&local.objects[0].fd==-1);
   struct stat st;
   assert(fstatat(rootFd,site->leaf,&st,AT_SYMLINK_NOFOLLOW)&&errno==ENOENT);
   assert(fstatat(other443,site->leaf,&st,AT_SYMLINK_NOFOLLOW)&&errno==ENOENT);
   if(mode443==2||mode443==3){
    assert(local.rootUncertain&&local.previousRoot==owned&&local.previousRootIno);
    assert(r40_local_retire_root(&local)==R39_BAD_STATE);
   }
   assert(!close(owned)); /* fixture-only owned FD, never retry a close */
  }
  cases++;
 }
 R39Policy empty={0};R39Ledger identity;r39_init(&identity,&empty);
 struct stat st;struct statx sx={0};assert(!fstat(rootFd,&st));
 assert(!syscall(SYS_statx,rootFd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&sx));
 R40Local uncertain={.issuer=&identity,.root=rootFd,.initialized=1,.rootOwned=1,
  .dev=st.st_dev,.ino=st.st_ino,.mount=sx.stx_mnt_id,.previousRoot=-1};
 refusedClose443=rootFd;
 assert(r40_local_retire_root(&uncertain)==R39_BAD_STATE&&uncertain.rootUncertain&&
   uncertain.root==-1&&uncertain.previousRoot==rootFd&&closeCalls443==1);
 assert(r40_local_retire_root(&uncertain)==R39_BAD_STATE&&closeCalls443==1);
 refusedClose443=-1; /* controlled failure did not consume this fixture FD */
 cases++;
 assert(!close(rootFd)&&!close(other443)&&!rmdir(root443)&&!rmdir(alternate443));
 printf("{\"categoryRootCases\":%u,\"categories\":[\"MAIN\",\"WAL\"],\"globalRelease\":false,\"authority\":\"COMPONENT_ONLY\"}\n",cases);
 return 0;
}
