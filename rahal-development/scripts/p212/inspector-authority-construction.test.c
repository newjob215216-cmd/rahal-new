/* Pure actual authorizer predicates; NO SQLite API, open, loader or lease. */
#define _GNU_SOURCE
#include "../../artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c"
#include <stdio.h>
static unsigned checks,failed;
#define CHECK(e) do{checks++;if(!(e)){failed++;fprintf(stderr,"line %d: %s\n",__LINE__,#e);}}while(0)
int main(void){
 CHECK(inspector_function421("count"));CHECK(inspector_function421("LENGTH"));
 CHECK(inspector_function421("a28_catalog_cleanup"));
 CHECK(!inspector_function421(NULL));CHECK(!inspector_function421("load_extension"));
 CHECK(!inspector_function421("randomblob"));CHECK(!inspector_function421("zeroblob"));
 CHECK(!inspector_function421("readfile"));CHECK(!inspector_function421("count_suffix"));
 CHECK(inspector_read421("meta","version","main"));
 CHECK(!inspector_read421("meta","version","scratch"));
 CHECK(!inspector_read421("invocations","payload","main"));
 CHECK(!inspector_read421("meta","private","main"));
 CHECK(inspector_read421("sqlite_schema","sql","main"));
 CHECK(!inspector_read421(NULL,"sql","main"));
 CHECK(inspector_authorizer421(NULL,SQLITE_SELECT,NULL,NULL,NULL,NULL)==SQLITE_DENY);
 /* Sentinel is never dereferenced or passed to SQLite; only local policy. */
 Reader *s=&reader_arena405;s->db=(sqlite3 *)(uintptr_t)1;s->refs=1;s->mainSchema=1;
 CHECK(inspector_authorizer421(s,SQLITE_SELECT,NULL,NULL,NULL,NULL)==SQLITE_OK);
 CHECK(inspector_authorizer421(s,SQLITE_FUNCTION,NULL,"randomblob",NULL,NULL)==SQLITE_DENY);
 CHECK(inspector_authorizer421(s,SQLITE_READ,"meta","version","scratch",NULL)==SQLITE_DENY);
 CHECK(inspector_authorizer421(s,SQLITE_RECURSIVE,NULL,NULL,NULL,NULL)==SQLITE_DENY);
 CHECK(inspector_authorizer421(s,SQLITE_ATTACH,"untrusted",NULL,NULL,NULL)==SQLITE_DENY);
 s->failed=1;
 CHECK(inspector_authorizer421(s,SQLITE_FUNCTION,NULL,"a28_catalog_cleanup",NULL,NULL)==SQLITE_OK);
 CHECK(inspector_authorizer421(s,SQLITE_TRANSACTION,"ROLLBACK",NULL,NULL,NULL)==SQLITE_OK);
 CHECK(inspector_authorizer421(s,SQLITE_TRANSACTION,"BEGIN",NULL,NULL,NULL)==SQLITE_DENY);
 CHECK(inspector_authorizer421(s,SQLITE_READ,"meta","version","main",NULL)==SQLITE_DENY);
 s->failed=0;s->finalizing=1;
 CHECK(inspector_authorizer421(s,SQLITE_SELECT,NULL,NULL,NULL,NULL)==SQLITE_DENY);
 printf("{\"checks\":%u,\"failed\":%u,\"scope\":\"PURE_AUTHORISER_NO_SQLITE_CALLS\"}\n",checks,failed);
 return failed?1:0;
}
