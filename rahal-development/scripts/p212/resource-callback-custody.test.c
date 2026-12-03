/* Pure boundary controls. No engine initialization, SQLite open, actor,
 * production supplier, capacity or real grant. Never link into a candidate. */
#include <sqlite3ext.h>
SQLITE_EXTENSION_INIT1
#include "../../artifacts/rahal/lib/rawEvidence/persistence/nativeResourceBoundary.node.h"
#include <assert.h>
#include <stdio.h>
static unsigned mode,authCalls,effectCalls,quarantines,badCalls;
static void foreign_quarantine(const void *c){(void)c;badCalls++;}
static int auth(const void *c){
 (void)c;authCalls++;
 if(mode==1)assert(!r439_authenticate());
 if(mode==6)return SQLITE_AUTH;
 if(mode==7)resource439.reservation++;
 return SQLITE_OK;
}
static int effect(const void *c,unsigned k,uint64_t b,unsigned unknown,const char *s,const char *f){
 (void)c;(void)k;(void)b;(void)s;(void)f;assert(unknown==1);effectCalls++;
 if(mode==2)resource439.reservation++;
 if(mode==3){resource439.quarantine=foreign_quarantine;return SQLITE_ERROR;}
 if(mode==4)assert(r439_effect(R439_STEP,0,"fixture","nested")==SQLITE_AUTH);
 return SQLITE_OK;
}
static int retire(const void *c,unsigned k){
 (void)c;(void)k;if(mode==5)resource439.original.sourceToken++;return SQLITE_OK;
}
static void quarantine(const void *c){
 const R439ResourceBinding *original=c;
 /* The actual native callback must receive original ownership, not just the
  * right function pointer with a supplier-retargeted reservation argument. */
 assert(original->reservation==8&&original->original.sourceToken==13);
 quarantines++;
}
static void reset(void){
 mode=authCalls=effectCalls=quarantines=badCalls=0;
 resource_attempted439=resource_bound439=1;
 resource_busy439=resource_unknown439=resource_quarantined439=0;
 resource439=(R439ResourceBinding){.abi=439,.nativeOnly=1,.role=1,.actor=(uint64_t)getpid(),
  .actorStart=1,.guardian=2,.guardianStart=3,.session=4,.epoch=5,.namespaceId=6,
  .generation=7,.reservation=8,.object=9,.sourceToken=10,.engine=sqlite3_api,
  .authenticate=auth,.effect=effect,.retire=retire,.quarantine=quarantine};
 resource439.original=(R436Grant){.abi=436,.bytes=sizeof(R436Grant),.epoch=5,.namespaceId=6,
  .namespaceGeneration=7,.reservation=11,.object=12,.sourceToken=13,.journalAbsent=1};
 resource439.original.source[0].ino=12;
 memset(resource439.sourceHash,1,32);memset(resource439.runtimeHash,2,32);memset(resource439.engineHash,3,32);
 resource_contract439=resource439;
}
int main(void){
 /* Non-dereferenced engine identity sentinel, not a fabricated SQLite db*. */
 sqlite3_api=(const sqlite3_api_routines *)(uintptr_t)1;
 assert(!rahal439_resource_binding);
 assert(r439_effect(R439_STEP,0,"fixture","missing")==SQLITE_AUTH);
 for(unsigned n=1;n<=4;n++){
  reset();mode=n;
  int expected=n==3?SQLITE_ERROR:SQLITE_AUTH;
  int result=r439_effect(R439_STEP,0,"fixture","effect");
  assert(result==expected&&resource_unknown439); /* preserve the original error */
  if(n==1)assert(!effectCalls&&quarantines==1);
  if(n==2)assert(resource_contract439.reservation==8&&resource439.reservation==9);
  if(n==3)assert(quarantines==1&&!badCalls);
 }
 reset();mode=5;
 assert(r439_retire(R439_RETIRE_STATEMENT)==SQLITE_AUTH&&resource_unknown439);
 assert(resource_contract439.original.sourceToken==13&&resource439.original.sourceToken==14);
 reset();resource439.role=3;
 assert(r439_effect(R439_STEP,0,"fixture","role")==SQLITE_AUTH&&!authCalls);
 assert(quarantines==1);
 resource439.role=1;
 assert(r439_effect(R439_STEP,0,"fixture","not-repaired")==SQLITE_AUTH&&!effectCalls);
 assert(quarantines==1); /* no second quarantine for the same custody */
 for(unsigned n=6;n<=7;n++){
  reset();mode=n;
  assert(r439_effect(R439_STEP,0,"fixture","authentication")==SQLITE_AUTH);
  assert(resource_unknown439&&quarantines==1&&!effectCalls&&!badCalls);
  assert(r439_retire(R439_RETIRE_CONNECTION)==SQLITE_AUTH&&quarantines==1);
 }
 puts("{\"resourceCallbackControls\":11,\"supplierInstalled\":false,\"engineOpened\":false,\"capacityIssued\":false}");
 return 0;
}
