/* Pure current-source checks. Never runs Guardian main or initializes SQLite.
 * Synthetic values exercise the planner, never create provider authority. */
#ifndef _GNU_SOURCE
#define _GNU_SOURCE
#endif
#include <assert.h>
#include <stdio.h>
#define main unused_guardian_entry422
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
int main(void){
 R40ProviderQuantity required[10]={{0}},out[10];
 R40ProviderBody limits={0};R403LocalReceipt receipt={0};
 required[R39_CLEANUP_JOURNAL]=(R40ProviderQuantity){.bytes=4096,.inodes=4,.entries=4};
 required[R39_REGISTRY].bytes=1024;
 required[R39_SCRATCH]=(R40ProviderQuantity){.inodes=1,.entries=1};
 limits.categories[R39_CLEANUP_JOURNAL]=(R40ProviderQuantity){
  .bytes=4096,.metadata=4096,.inodes=4,.entries=4};
 limits.categories[R39_REGISTRY].bytes=1024;
 limits.categories[R39_SCRATCH]=(R40ProviderQuantity){
  .bytes=4096,.metadata=4096,.inodes=1,.entries=1};
 assert(r422_metadata_quantities(required,&limits,out));
 assert(out[R39_REGISTRY].bytes==1024&&out[R39_REGISTRY].inodes==0);
 assert(out[R39_CLEANUP_JOURNAL].inodes==4&&out[R39_SCRATCH].entries==1);
 required[R39_OTHER].inodes=1;
 assert(!r422_metadata_quantities(required,&limits,out));required[R39_OTHER].inodes=0;
 limits.categories[R39_CLEANUP_JOURNAL].inodes=3;
 assert(!r422_metadata_quantities(required,&limits,out));
 limits.categories[R39_CLEANUP_JOURNAL].inodes=4;
 limits.categories[R39_SCRATCH].metadata=0;
 assert(!r422_metadata_quantities(required,&limits,out));
 assert(!r422_metadata_verify(NULL,-1,1,"untrusted"));
 assert(!r422_metadata_consume(NULL,0,NULL,NULL,NULL));
 assert(!r422_metadata_settle(NULL,1,NULL,R403_BOOT_DIRECTORY_INTENT));
 /* No issuer/provider installed: MUST refuse before stat/create/allocation. */
 assert(!r422_metadata_reserve(-1,required,1,2,3,&receipt));
 assert(metadata_pool422.state==R422_META_EMPTY);
 assert(provider40.state==R40_PROVIDER_UNKNOWN);
 puts("PURE_METADATA_PLAN_AND_PRE_EFFECT_REFUSAL_CHECKS_PASSED; NOT_PHYSICAL_QUALIFICATION");
 return 0;
}
