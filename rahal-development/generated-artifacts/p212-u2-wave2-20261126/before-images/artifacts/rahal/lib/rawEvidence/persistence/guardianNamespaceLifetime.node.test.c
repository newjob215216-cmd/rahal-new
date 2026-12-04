/* Include actual production definitions, but never launch the Guardian main,
 * initialize a provider, open SQLite, fork, or touch a filesystem. */
#define main rahal_guardian_entry_not_executed
#include "inspectionGuardianA27.node.c"
#undef main
int main(void){
 R40Local local={.initialized=1,.root=812,.sequence=29,.namespaceId=37,
  .namespaceGeneration=7,.namespaceEpoch=5,.journalReady=1};
 local.objects[2]=(R40LocalObject){.fd=813,.reservation=31,.generation=19,
   .state=R39_QUARANTINED};
 R40Local before=local;R40FilePlan plans[10]={{0}};
 unsigned selected=0,passed=0;
 selected++;
 if(r40_local_init(&local,NULL,-1,plans)==R39_BAD_STATE&&
   !memcmp(&local,&before,sizeof(local)))passed++;
 selected++;
 if(r40_local_init(NULL,NULL,-1,plans)==R39_BAD_STATE)passed++;
 selected++;
 if(r40_local_init(&local,NULL,-1,NULL)==R39_BAD_STATE&&
   !memcmp(&local,&before,sizeof(local)))passed++;
 printf("selected=%u passed=%u failed=%u skipped=0 cancelled=0\n",
  selected,passed,selected-passed);
 return passed!=selected;
}
