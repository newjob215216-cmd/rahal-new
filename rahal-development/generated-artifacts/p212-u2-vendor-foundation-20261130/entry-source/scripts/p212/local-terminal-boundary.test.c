#define main guardian_not_launched442
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
static unsigned mode442,calls442;
static int verify442(const R439TerminalQuery *q){
 calls442++;
 assert(q->epoch==1&&q->namespaceId==2&&q->generation==3);
 assert(q->abi==R439_TERMINAL_ABI&&q->bytesInQuery==sizeof(*q));
 assert(strlen(q->controlGraphHash)==64);
 if(mode442==2)bootstrap403.sequence++;
 if(mode442==3)((R439TerminalQuery *)q)->namespaceId++;
 if(mode442==4){
  assert(r439_terminal(1,2,3)==R40_REFS_UNKNOWN);
  return R40_REFS_NONE; /* swallowed recursion must poison the OUTER query */
 }
 if(mode442==6)source_controls423.root++; /* equal holder counts, changed custody */
 if(mode442==7)metadata_pool422.checkpointPhase++; /* equal sequence/counts */
 if(mode442==8)((R439TerminalQuery *)q)->directories[0].mount++;
 if(mode442==9)recovery424.baseHash[0]='a'; /* retained recovery image, same counts */
 if(mode442==11)provider40.state++; /* a pre-query release observation changed */
 if(mode442==12)provider40.reservation.epoch++;
 return R40_REFS_NONE;
}
const R439TerminalSupplier *rahal439_terminal_supplier(void){
 static const R439TerminalSupplier native={R439_TERMINAL_ABI,1,0,verify442},
  testOnly={R439_TERMINAL_ABI,1,1,verify442},obsolete={439,1,0,verify442};
 return mode442==0?NULL:mode442==5?&testOnly:mode442==10?&obsolete:&native;
}
static void reset442(void){
 terminal_busy439=terminal_unknown439=0;calls442=0;
 memset(r417_services,0,sizeof(r417_services));
 R39Policy policy={0};
 for(unsigned d=0;d<2;d++){
  policy.aggregate[d]=(R39Maximum){1048576,64,R39_FINITE};
  for(unsigned c=0;c<10;c++)policy.category[d][c]=(R39Maximum){65536,8,R39_FINITE};
 }
 r39_init(&engine39,&policy);
 bootstrap403.references.ready=1;
 bootstrap403.epoch=metadata_pool422.receipt.epoch=1;
 bootstrap403.namespaceId=metadata_pool422.receipt.namespaceId=2;
 bootstrap403.generation=metadata_pool422.receipt.generation=3;
}
int main(void){
 reset442();mode442=0;assert(terminal_authority424(1,2,3)==R40_REFS_UNKNOWN&&!calls442);
 mode442=5;assert(r439_terminal(1,2,3)==R40_REFS_UNKNOWN&&!calls442);
 mode442=1;assert(r439_terminal(1,2,4)==R40_REFS_UNKNOWN&&!calls442);
 reset442();mode442=1;source[0]=123;
 assert(r439_terminal(1,2,3)==R40_REFS_UNKNOWN&&!calls442);source[0]=-1;
 reset442();mode442=2;assert(r439_terminal(1,2,3)==R40_REFS_UNKNOWN&&terminal_unknown439);
 reset442();mode442=3;assert(r439_terminal(1,2,3)==R40_REFS_UNKNOWN&&terminal_unknown439);
 reset442();mode442=4;assert(r439_terminal(1,2,3)==R40_REFS_UNKNOWN&&calls442==1);
 for(unsigned mode=6;mode<=9;mode++){
  reset442();mode442=mode;assert(r439_terminal(1,2,3)==R40_REFS_UNKNOWN&&terminal_unknown439);
 }
 reset442();mode442=10;assert(r439_terminal(1,2,3)==R40_REFS_UNKNOWN&&!calls442);
 for(unsigned mode=11;mode<=12;mode++){
  reset442();mode442=mode;
  assert(r439_terminal(1,2,3)==R40_REFS_UNKNOWN&&terminal_unknown439);
 }
 reset442();const R439TerminalQuery q=r439_terminal_query(1,2,3);
 R439TerminalQuery again=r439_terminal_query(1,2,3);
 assert(r439_terminal_equal(&q,&again)); /* preparation has no physical effects */
 assert(metadata_pool422.terminal==r439_metadata_terminal);
 assert(metadata_pool422.terminal(NULL)==R40_REFS_UNKNOWN);
 assert(metadata_pool422.terminal(&metadata_pool422.slots[0])==R40_REFS_UNKNOWN);
 assert(!provider40.verify);
 puts("{\"terminalBoundaryControls\":17,\"globalRelease\":false,\"actorsLaunched\":0,\"providerAuthority\":false}");
 return 0;
}
