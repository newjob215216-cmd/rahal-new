/* Compile actual retained definitions; do not execute the actor entry point.
 * Only static payload sizes, never whole-process capacity or admission. */
#define main retained_tracer_main361
#include "../../artifacts/rahal/lib/rawEvidence/persistence/runtimeTraceA28.node.c"
#undef main
int main(void){
  printf("{\"taskBytes\":%zu,\"taskSlots\":%d,\"taskTableBytes\":%zu,"
    "\"descriptorSlotBytes\":%zu,\"slotsPerDescriptorTable\":%d,\"descriptorTableBytes\":%zu,"
    "\"descriptorTableSlots\":%d,\"allDescriptorTablesBytes\":%zu,\"scopePointersBytes\":%zu,"
    "\"logStackArenaBytes\":4096,\"snapshotBound\":%d,\"outputFileByteBound\":%d,"
    "\"wholeProcessMaximum\":null,\"allocatorOverhead\":null,\"globalActorInstances\":null}\n",
    sizeof(Task),TASKS,sizeof(tasks),sizeof(Slot29),FDS29,sizeof(Table29),TASKS,
    sizeof(tables29),sizeof(active_scopes30),SNAPSHOT,LOGMAX);
  return 0;
}
