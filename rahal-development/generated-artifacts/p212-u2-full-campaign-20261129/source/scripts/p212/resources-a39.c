#define _GNU_SOURCE
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionBrokerA27.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/scratchReservationA39.node.h"
#include <assert.h>
static R39Policy finite(void){
  R39Policy p={0};
  for(unsigned d=0;d<R39_DOMAINS;d++){
    p.aggregate[d]=(R39Maximum){4096,512,R39_FINITE};p.headroom[d]=128;
    for(unsigned c=0;c<R39_CATEGORIES;c++)p.category[d][c]=(R39Maximum){4096,512,R39_FINITE};
  }return p;
}
int main(int argc,char **argv){
  assert(argc==2&&!strncmp(argv[1],"/tmp/rahal-p212-a39-",20));
  char resolved[4096];assert(realpath(argv[1],resolved)&&!strcmp(resolved,argv[1]));
  int dir=open(resolved,O_DIRECTORY|O_RDONLY|O_NOFOLLOW|O_CLOEXEC);
  struct stat ds;assert(dir>=0&&!fstat(dir,&ds)&&ds.st_uid==geteuid()&&(ds.st_mode&0777)==0700);
  R39Ledger l,before,observed;R39Policy unknown={0},p=finite();
  uint64_t request[R39_DOMAINS][R39_CATEGORIES]={{0}},id=0,other=0;
  r39_init(&l,&unknown);before=l;request[0][0]=1;
  assert(r39_reserve(&l,1,1,request,&id)==R39_CAPACITY_UNKNOWN&&!memcmp(&l,&before,sizeof(l)));
  r39_init(&l,&p);request[0][0]=3968;request[1][0]=8192;before=l;
  assert(r39_reserve(&l,1,1,request,&id)==R39_OVER_LIMIT&&!memcmp(&l,&before,sizeof(l)));
  request[1][0]=3968;assert(r39_reserve(&l,1,1,request,&id)==R39_OK);
  assert(l.charged[0]==3968&&l.charged[1]==3968&&l.live[0]==1&&l.live[1]==1);
  memset(request,0,sizeof(request));request[0][0]=1;before=l;
  assert(r39_reserve(&l,2,1,request,&other)==R39_OVER_LIMIT&&!memcmp(&l,&before,sizeof(l)));
  assert(r39_destroyed(&l,id)==R39_OK&&l.charged[0]==0&&l.charged[1]==0);
  assert(r39_destroyed(&l,id)==R39_BAD_STATE);
  assert(r39_reserve(&l,2,1,request,&id)==R39_OK&&id==2);
  assert(r39_quarantine(&l,id)==R39_OK&&r39_destroyed(&l,id)==R39_BAD_STATE&&l.charged[0]==1);
  assert(r39_journal(dir,&l));before=l;
  assert(r39_restore(dir,&observed)&&observed.guardian==-1&&!r39_owner(&observed));
  assert(observed.obligations[0].state==R39_QUARANTINED&&observed.charged[0]==1);
  assert(r39_reserve(&observed,3,1,request,&other)==R39_BAD_STATE);
  assert(!memcmp(&l,&before,sizeof(l)));
  int journal=openat(dir,".a39-reservations",O_WRONLY|O_CLOEXEC|O_NOFOLLOW);
  assert(journal>=0&&pwrite(journal,"?",1,0)==1&&!close(journal));
  assert(!r39_restore(dir,&observed)); /* corrupt historical image never repaired */
  r39_init(&l,&p);l.sequence=UINT64_MAX;before=l;
  assert(r39_reserve(&l,2,1,request,&id)==R39_EXHAUSTED&&!memcmp(&l,&before,sizeof(l)));
  r39_init(&l,&p);
  for(unsigned i=0;i<R39_SLOTS;i++)assert(r39_reserve(&l,i+1,1,request,&id)==R39_OK);
  before=l;assert(r39_reserve(&l,1000,1,request,&id)==R39_EXHAUSTED&&!memcmp(&l,&before,sizeof(l)));
  uint64_t rounded=0;assert(r39_round(4097,4096,&rounded)&&rounded==8192);
  assert(!r39_round(UINT64_MAX,4096,&rounded)&&!r39_round(1,0,&rounded));
  p.aggregate[1].bytes=UINT64_MAX;p.headroom[1]=0;p.category[1][0].bytes=UINT64_MAX;
  p.category[1][1].bytes=UINT64_MAX;r39_init(&l,&p);memset(request,0,sizeof(request));
  request[1][0]=UINT64_MAX;request[1][1]=1;before=l;
  assert(r39_reserve(&l,1,1,request,&id)==R39_OVER_LIMIT&&!memcmp(&l,&before,sizeof(l)));
  pid_t child=fork();assert(child>=0);
  if(!child)_exit(r39_reserve(&l,1,1,request,&id)==R39_BAD_STATE?0:1);
  int status;assert(waitpid(child,&status,0)==child&&WIFEXITED(status)&&!WEXITSTATUS(status));
  p=finite();p.aggregate[1].bytes=65536;p.headroom[1]=0;p.category[1][0].bytes=65536;
  r39_init(&l,&p);
  int fd=openat(dir,"extent",O_CREAT|O_EXCL|O_RDWR|O_NOFOLLOW|O_CLOEXEC,0600);assert(fd>=0);
  R39Extent extent;
  int rc=r39_extent(&l,fd,R39_MAIN,4096,77,1,&extent);
  /* Local filesystem refusal is evidence, not outer provider PASS. */
  if(rc==R39_OK)assert(extent.rangeAllocated&&extent.reservation&&extent.bytes==4096&&extent.rounded>=4096);
  struct stat st;assert(!fstat(fd,&st)&&st.st_size==0&&!close(fd));
  printf("{\"ledgerBytes\":%zu,\"obligationBytes\":%zu,\"journalBytes\":%zu,\"extentBytes\":%zu,"
    "\"slotCapacity\":%u,\"categoryCapacity\":%u,\"localExtentResult\":%d,"
    "\"atomicBatchAndOverflow\":true,\"quarantineRetainsCharge\":true,\"recoveryCannotIssue\":true,"
    "\"finitePolicyWasFixtureOnly\":true,\"wholeEngineR3\":false,\"outerStorageReservation\":\"UNKNOWN\"}\n",
    sizeof(l),sizeof(R39Obligation),sizeof(R39Journal),sizeof(R39Extent),R39_SLOTS,R39_CATEGORIES,rc);
  assert(!close(dir));return 0;
}
