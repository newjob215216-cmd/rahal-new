/* Development-only same-API entry. Invokes actual owned prepare/step/finalize
 * functions and retained query builder, never the production initializer,
 * native host, Guardian, admission or provider. Not linked into application. */
#include "../../artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c"
static atomic_flag fixture438=ATOMIC_FLAG_INIT;
static int poison438(void *reader){
 ((Reader*)reader)->failed=1;return 0;
}
static void execution438(sqlite3_context *c,int n,sqlite3_value **v){
 if(n!=1||atomic_flag_test_and_set(&fixture438)){
  sqlite3_result_error(c,"FIXTURE_BUSY",-1);return;
 }
 Reader s={.db=sqlite3_context_db_handle(c),.refs=1,.mainSchema=1};
 int mode=sqlite3_value_int(v[0]),rc=SQLITE_OK,denied=0;unsigned rows=0,projections=0;
 sqlite3_stmt *statement=NULL;char sql[512];unsigned width,expected;
 if(mode<0||mode>6||sqlite3_db_readonly(s.db,"main")!=1||
   !query(1,sql,&width,&expected,1)){rc=SQLITE_AUTH;goto done;}
 if(mode==6){
  for(unsigned p=0;p<86;p++){
   if(!query(p,sql,&width,&expected,1)){rc=SQLITE_ERROR;goto done;}
   statement=NULL;rc=prepare_statement438(&s,sql,&statement,NULL);
   if(rc!=SQLITE_OK)goto done;
   if((unsigned)sqlite3_column_count(statement)!=width){rc=SQLITE_MISMATCH;goto done;}
   unsigned count=0;
   while((rc=step_statement438(&s,statement))==SQLITE_ROW){count++;rows++;}
   int final=finalize_statement28(&s);
   if(rc!=SQLITE_DONE||final!=SQLITE_OK||count!=expected){
    if(rc==SQLITE_DONE)rc=SQLITE_MISMATCH;
    goto done;
   }
   projections++;
  }
  goto done;
 }
 rc=prepare_statement438(&s,mode==3?"SELECT nonexistent438 FROM sqlite_schema":sql,&statement,NULL);
 if(rc!=SQLITE_OK)goto done;
 if(mode==5)sqlite3_progress_handler(s.db,1,poison438,&s);
 if(mode==1){
  sqlite3_stmt *second=NULL;
  denied=prepare_statement438(&s,sql,&second,NULL)==SQLITE_MISUSE&&!second&&s.stmt==statement;
 }
 if(mode==4){
  s.stepping=1;denied=finalize_statement28(&s)==SQLITE_MISUSE&&s.stmt==statement;
  s.stepping=0;goto done;
 }
 for(;;){
  rc=step_statement438(&s,statement);
  if(rc!=SQLITE_ROW)break;
  rows++;
  if(mode==2&&rows==1){sqlite3_interrupt(s.db);continue;}
 }
done:
 if(mode==5)sqlite3_progress_handler(s.db,0,NULL,NULL);
 if(s.stmt)(void)finalize_statement28(&s);
 char result[640];
 snprintf(result,sizeof(result),
  "{\"rc\":%d,\"finalize\":%d,\"rows\":%u,\"denied\":%d,\"prepared\":%llu,\"finalized\":%llu,"
  "\"bytes\":%llu,\"peak\":%llu,\"vmSteps\":%llu,\"sorts\":%llu,\"unknown\":%u,"
  "\"owned\":%d,\"engine\":%d,\"projections\":%u,\"readerPayloadBytes\":%zu,\"qualification\":false,\"capacity\":\"NOT_RESERVED\"}",
  rc,s.finalizeResult,rows,denied,(unsigned long long)s.preparedStatements,
  (unsigned long long)s.finalizedStatements,(unsigned long long)s.statementBytes,
  (unsigned long long)s.statementPeakBytes,(unsigned long long)s.observedVmSteps,
  (unsigned long long)s.observedSorts,s.statementMetricsUnknown,s.stmt!=NULL,sqlite3_libversion_number(),projections,sizeof(Reader));
 sqlite3_result_text(c,result,-1,SQLITE_TRANSIENT);atomic_flag_clear(&fixture438);
}
#ifdef _WIN32
__declspec(dllexport)
#endif
int sqlite3_executionfixture438_init(sqlite3 *db,char **error,const sqlite3_api_routines *api){
 (void)error;SQLITE_EXTENSION_INIT2(api);
 return sqlite3_create_function(db,"fixture_execution438",1,SQLITE_UTF8,NULL,execution438,NULL,NULL);
}
