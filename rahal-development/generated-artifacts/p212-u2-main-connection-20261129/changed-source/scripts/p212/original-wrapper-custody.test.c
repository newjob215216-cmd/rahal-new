/* State-transition unit witness ONLY. Does not invoke Guardian's entry point,
 * launch actors, acquire a lease or turn synthetic state into authority. */
#define main guardian_entry_not_invoked436
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
static A27Message reset436(void){
 memset(original_custody431,0,sizeof(original_custody431));
 state.owner=getpid();state.ownerStart=33;state.rootDev=11;state.rootIno=22;
 root_reservation39=66;
 original_custody431[0]=(R431OriginalCustody){.phase=R431_PINNED,.owner=state.owner,
  .ownerStart=33,.reservation=66,.diagnosticOwnerFd=44,.ownerWrapperUnknown=1};
 A27Message m={.type=A27_PHASE,.owner=state.owner,.rootDev=11,.rootIno=22,
  .originalFd=44,.offset34=55,.bytes34=1};
 snprintf(m.phase,sizeof(m.phase),"%s",R436_BOUND);return m;
}
int main(void){
 unsigned cases=0;A27Message m=reset436();
 assert(r431_wrapper_event436(&m));
 assert(original_custody431[0].ownerWrapperUnknown==1);
 assert(!r431_wrapper_event436(&m));cases++; /* duplicate bind */
 snprintf(m.phase,sizeof(m.phase),"%s",R436_RETIRED);
 assert(r431_wrapper_event436(&m)); /* OK wrapper close is NOT fd retirement */
 assert(original_custody431[0].wrapperState==3&&original_custody431[0].ownerWrapperUnknown);cases++;
 m=reset436();assert(r431_wrapper_event436(&m));original_custody431[0].ownerFdState=2;
 snprintf(m.phase,sizeof(m.phase),"%s",R436_RETIRED);
 assert(r431_wrapper_event436(&m)&&!original_custody431[0].ownerWrapperUnknown);
 assert(!r431_wrapper_event436(&m));cases++; /* exact correlated close, once */
 m=reset436();m.owner++;assert(!r431_wrapper_event436(&m));cases++;
 m=reset436();m.originalFd++;assert(!r431_wrapper_event436(&m));cases++;
 m=reset436();m.rootIno++;assert(!r431_wrapper_event436(&m));cases++;
 m=reset436();original_custody431[0].phase=R431_TRANSFERRING;
 assert(!r431_wrapper_event436(&m));cases++;
 m=reset436();memset(m.phase,'x',sizeof(m.phase));
 assert(!r431_wrapper_event436(&m));cases++;
 m=reset436();assert(r431_wrapper_event436(&m));m.offset34++;
 snprintf(m.phase,sizeof(m.phase),"%s",R436_RETIRED);
 assert(!r431_wrapper_event436(&m));cases++;
 puts("{\"newCustodyCases\":9,\"classification\":\"COMPONENT_ONLY_NOT_PRODUCTION_AUTHORITY\"}");
 return cases==9?0:1;
}
