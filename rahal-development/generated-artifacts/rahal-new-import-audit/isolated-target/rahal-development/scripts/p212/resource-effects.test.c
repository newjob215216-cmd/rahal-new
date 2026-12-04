/* Component witness, never production capacity/authority or an actor launch. */
#define main guardian_entry_not_invoked437
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
int main(void){
 R39Ledger ledger;R39Policy p={0};unsigned checks=0;
 for(unsigned d=0;d<R39_DOMAINS;d++){
  p.aggregate[d]=(R39Maximum){.knowledge=R39_FINITE,.bytes=8192,.instances=32};
  for(unsigned c=0;c<R39_CATEGORIES;c++)
   p.category[d][c]=(R39Maximum){.knowledge=R39_FINITE,.bytes=4096,.instances=32};
 }
 r39_init(&ledger,&p);
 for(unsigned c=0;c<R39_CATEGORIES;c++){
  uint64_t req[R39_DOMAINS][R39_CATEGORIES]={{0}},id=0;
  req[R39_MEMORY][c]=64;req[R39_STORAGE][c]=128;
  assert(r39_reserve(&ledger,100+c,1,req,&id)==R39_OK);
  assert(r39_authorize_effect(&ledger,id,100+c,1,c,64,128)==R39_OK);checks++;
  assert(r39_authorize_effect(&ledger,id,100+c,1,c,65,128)==R39_OVER_LIMIT);checks++;
  assert(r39_authorize_effect(&ledger,id,100+c,1,c,64,129)==R39_OVER_LIMIT);checks++;
  assert(r39_authorize_effect(&ledger,id,100+c,2,c,0,0)==R39_BAD_STATE);checks++;
  assert(r39_authorize_effect(&ledger,id,101+c,1,c,0,0)==R39_BAD_STATE);checks++;
  assert(r39_authorize_effect(&ledger,id,100+c,1,(c+1)%10,0,0)==R39_BAD_STATE);checks++;
  uint64_t memory=ledger.charged[R39_MEMORY],storage=ledger.charged[R39_STORAGE];
  assert(r39_quarantine(&ledger,id)==R39_OK);
  assert(r39_authorize_effect(&ledger,id,100+c,1,c,0,0)==R39_BAD_STATE);checks++;
  assert(ledger.charged[R39_MEMORY]==memory&&ledger.charged[R39_STORAGE]==storage);checks++;
 }
 ledger.policy.category[R39_MEMORY][0].knowledge=R39_UNKNOWN;
 assert(r39_authorize_effect(&ledger,1,100,1,0,0,0)==R39_CAPACITY_UNKNOWN);checks++;
 R40LocalObject object={.fd=-1,.state=R39_HELD,.generation=1,.epoch=1,.reservation=1};
 R415Reference ref={.object=&object,.fd=-1};
 R415Frame request={.object=R405_VFS_OPEN,.flags=SQLITE_OPEN_READWRITE},reply={0};
 uint64_t before=r418_ofd_sequence;
 assert(r415_physical(&ref,&request,&reply)==SQLITE_AUTH);
 assert(ref.fd==-1&&r418_ofd_sequence==before);checks++;
 request.object=R405_VFS_CLOSE;
 assert(r415_physical(&ref,&request,&reply)==SQLITE_IOERR_CLOSE);
 assert(ref.fd==-1);checks++; /* existing identity checks, not new growth */
 printf("{\"checks\":%u,\"productionIORefusedBeforeOpen\":true,\"authority\":\"COMPONENT_ONLY\"}\n",checks);
 return 0;
}
