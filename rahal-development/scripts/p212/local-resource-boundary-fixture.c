/* Public test extension, ONLY explicit owned fixture connections. No native
 * supplier and no production entry/init/admission is invoked. */
#include "../../artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c"
static int no_auth442(const void *p){(void)p;return SQLITE_AUTH;}
static int no_effect442(const void *p,unsigned k,uint64_t b,unsigned u,const char *s,const char *f){
 (void)p;(void)k;(void)b;(void)u;(void)s;(void)f;return SQLITE_AUTH;
}
static int no_retire442(const void *p,unsigned k){(void)p;(void)k;return SQLITE_AUTH;}
static void no_quarantine442(const void *p){(void)p;}
static void boundary442(sqlite3_context *context,int argc,sqlite3_value **argv){
 (void)argc;int mode=sqlite3_value_int(argv[0]);
 if(mode==2){
  /* Stack shape only. NEVER installed, callbacks cannot authorize anything. */
  R439ResourceBinding b={.abi=439,.nativeOnly=1,.role=1,.actor=(uint64_t)getpid(),
   .actorStart=1,.guardian=2,.guardianStart=3,.session=4,.epoch=5,.namespaceId=6,
   .generation=7,.reservation=8,.object=9,.sourceToken=10,.engine=sqlite3_api,
   .authenticate=no_auth442,.effect=no_effect442,.retire=no_retire442,.quarantine=no_quarantine442};
  b.original=(R436Grant){.abi=436,.bytes=sizeof(R436Grant),.epoch=5,.namespaceId=6,
   .namespaceGeneration=7,.reservation=11,.object=12,.sourceToken=13,.journalAbsent=1};
  b.original.source[0].ino=12;memset(b.sourceHash,1,32);
  memset(b.runtimeHash,2,32);memset(b.engineHash,3,32);
  int checked=r439_valid(&b),rejected=0;
  for(unsigned i=0;i<8;i++){
   R439ResourceBinding bad=b;
   if(i==0)bad.testOnly=1;
   if(i==1)bad.role=3;
   if(i==2)bad.original.namespaceId++;
   if(i==3)bad.original.namespaceGeneration++;
   if(i==4)bad.engine=NULL;
   if(i==5)memset(bad.runtimeHash,0,32);
   if(i==6)bad.session=0;
   if(i==7)bad.original.object++;
   rejected+=!r439_valid(&bad);
  }
  char result[200];snprintf(result,sizeof(result),
   "{\"shapeOnly\":%d,\"rejected\":%d,\"nativeIssuerInstalled\":false,\"install\":%d}",
   checked,rejected,r439_install());
  sqlite3_result_text(context,result,-1,SQLITE_TRANSIENT);return;
 }
 Reader r={.db=sqlite3_context_db_handle(context),.refs=1,.mainSchema=mode==0};
 sqlite3_stmt *statement=NULL;
 int prepared=prepare_statement438(&r,"SELECT count(*) FROM main.rides",&statement,NULL);
 int stepped=-1;
 if(mode==1&&prepared==SQLITE_OK){
  /* The exact prepared native statement exists, but native R39 authority
   * does not. Refuse BEFORE its first engine step, then finalize it once. */
  r.mainSchema=1;stepped=step_statement438(&r,statement);
 }
 int finalized=finalize_statement28(&r);
 char result[512];snprintf(result,sizeof(result),
  "{\"prepare\":%d,\"step\":%d,\"finalize\":%d,\"owned\":%d,\"prepared\":%llu,\"finalized\":%llu,\"unknown\":%u}",
  prepared,stepped,finalized,r.stmt!=NULL,(unsigned long long)r.preparedStatements,
  (unsigned long long)r.finalizedStatements,r.statementMetricsUnknown);
 sqlite3_result_text(context,result,-1,SQLITE_TRANSIENT);
}
__attribute__((visibility("default")))
int sqlite3_localboundary442_init(sqlite3 *db,char **error,const sqlite3_api_routines *api){
 (void)error;SQLITE_EXTENSION_INIT2(api);
 return sqlite3_create_function(db,"fixture_boundary442",1,SQLITE_UTF8|SQLITE_DIRECTONLY,NULL,boundary442,NULL,NULL);
}
