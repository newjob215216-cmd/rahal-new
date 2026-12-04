/* Focused pure-source regressions, NOT SQLite/Guardian/runtime acceptance.
 * Never launch a service, open a database, allocate a SHM backing or install
 * any authority. Separate translation units exercise actual changed code. */
#ifndef _GNU_SOURCE
#define _GNU_SOURCE
#endif
#include <assert.h>
#include <stdio.h>
#if defined(R421_CHECK_GUARDIAN)
#define main retained_guardian_entry421
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
int main(void){
 R40LocalObject mainObject={.reservation=101,.generation=201};
 memset(r420_shared_objects,0,sizeof(r420_shared_objects));
 memset(r417_services,0,sizeof(r417_services));
 R420NativeShared *old=&r420_shared_objects[0];
 old->fd=-1;
 old->record=(R420SharedObjectRecord){.live=1,.reservation=301,.generation=401,
  .mainReservation=101,.mainGeneration=201,.descriptorClosed=1,
  .deleteRequested=1,.cleanup=501,.epoch=601,.namespaceId=701,.namespaceGeneration=801};
 assert(r421_shared_main_graph(&mainObject));
 assert(r420_shared_for(&mainObject)==NULL);
 assert(old->record.live==1); /* retained charge/tombstone, not reclaimed */
 R415Service *s=&r417_services[0];
 s->identity.id=901;s->identity.live=1;
 R415Reference *r=&s->refs[0];r->object=&mainObject;
 r->shared=(R420SharedReferenceRecord){.state=R420_MAP_TERMINAL,.identity={
  .reservation=301,.generation=401,.mainReservation=101,.mainGeneration=201,
  .epoch=601,.namespaceId=701,.namespaceGeneration=801,.session=901}};
 assert(r421_shared_main_graph(&mainObject));
 r->shared.pendingSequence=1;
 assert(!r421_shared_main_graph(&mainObject));r->shared.pendingSequence=0;
 r->shared.mapped[0]=1;
 assert(!r421_shared_main_graph(&mainObject));r->shared.mapped[0]=0;
 r->shared.sharedLocks=1;
 assert(!r421_shared_main_graph(&mainObject));r->shared.sharedLocks=0;
 r->shared.identity.generation++;
 assert(!r421_shared_main_graph(&mainObject));r->shared.identity.generation--;
 r->ticket=1;
 assert(!r421_shared_main_graph(&mainObject));r->ticket=0;
 mainObject.rpcTicket=1;
 assert(!r421_shared_main_graph(&mainObject));mainObject.rpcTicket=0;
 s->identity.poisoned=1;
 assert(!r421_shared_main_graph(&mainObject));s->identity.poisoned=0;
 R420NativeShared *now=&r420_shared_objects[1];
 now->record=(R420SharedObjectRecord){.live=1,.reservation=302,.generation=402,
  .mainReservation=101,.mainGeneration=201};
 assert(r421_shared_main_graph(&mainObject));
 assert(r420_shared_for(&mainObject)==now);
 r420_shared_objects[2].record=now->record;
 assert(!r421_shared_main_graph(&mainObject));
 puts("PURE_SOURCE_SHM_GRAPH_REGRESSIONS_PASSED; NO_RUNTIME_OR_RELEASE_PROOF");
 return 0;
}
#else
#include "../../artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c"
int main(void){
 R420FilePolicy policy;
 assert(!r420_file_policy(SQLITE_OPEN_SUPER_JOURNAL|SQLITE_OPEN_READWRITE|
  SQLITE_OPEN_CREATE|SQLITE_OPEN_DELETEONCLOSE,&policy));
 assert(!r420_file_policy(SQLITE_OPEN_MAIN_DB|SQLITE_OPEN_WAL|
  SQLITE_OPEN_READWRITE,&policy));
 assert(!r420_file_policy(SQLITE_OPEN_MAIN_DB|SQLITE_OPEN_READONLY|
  SQLITE_OPEN_CREATE,&policy));
 assert(r420_file_policy(SQLITE_OPEN_MAIN_DB|SQLITE_OPEN_READONLY,&policy)&&
  policy.category==0&&policy.readOnly);
 char name[80];assert(r420_temp_leaf(name,sizeof(name),1,2,3,SQLITE_OPEN_TEMP_DB));
 assert(r420_temp_kind(name,1,2,3)==SQLITE_OPEN_TEMP_DB);
 assert(!r420_temp_kind(name,2,2,3)); /* epoch substitution */
 assert(!r420_temp_kind(name,1,3,3)); /* generation substitution */
 assert(!r420_temp_kind(name,1,2,4)); /* physical slot substitution */
 assert(inspector_authorizer421(NULL,SQLITE_ATTACH,"x",NULL,NULL,NULL)==SQLITE_DENY);
 assert(inspector_authorizer421(NULL,SQLITE_DETACH,"x",NULL,NULL,NULL)==SQLITE_DENY);
 assert(inspector_authorizer421(NULL,SQLITE_INSERT,"meta",NULL,NULL,NULL)==SQLITE_DENY);
 assert(inspector_authorizer421(NULL,SQLITE_FUNCTION,NULL,"load_extension",NULL,NULL)==SQLITE_DENY);
 assert(inspector_authorizer421(NULL,SQLITE_PRAGMA,"mmap_size","1",NULL,NULL)==SQLITE_DENY);
 assert(inspector_authorizer421(NULL,SQLITE_PRAGMA,"writable_schema","ON",NULL,NULL)==SQLITE_DENY);
 assert(inspector_authorizer421(NULL,SQLITE_PRAGMA,"mmap_size","0",NULL,NULL)==SQLITE_OK);
 assert(inspector_authorizer421(NULL,SQLITE_PRAGMA,"table_xinfo",a22_tables[0],NULL,NULL)==SQLITE_OK);
 assert(inspector_authorizer421(NULL,SQLITE_PRAGMA,"table_xinfo","unknown",NULL,NULL)==SQLITE_DENY);
 assert(inspector_authorizer421(NULL,SQLITE_SELECT,NULL,NULL,NULL,"trigger")==SQLITE_DENY);
 char sql[512];unsigned width=0,expected=0;
 for(unsigned i=0;i<86;i++){
  assert(query(i,sql,&width,&expected,1));
  assert(!strstr(sql,"scratch"));
  assert(query(i,sql,&width,&expected,0));
  if(i)assert(strstr(sql,"scratch"));
 }
 puts("PURE_SOURCE_FILE_POLICY_INSPECTOR_QUERY_REGRESSIONS_PASSED; NO_SQLITE_OPEN");
 return 0;
}
#endif
