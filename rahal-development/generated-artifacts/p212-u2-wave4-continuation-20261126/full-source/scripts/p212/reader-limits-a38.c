/* Disposable diagnostic extension. Production reader compiled verbatim;
 * these two diagnostic SQL functions exist only in this test translation unit.
 * No DB open, second engine, heap-limit toggle or trusted authority issuer. */
#define sqlite3_catalogreader28_init sqlite3_readerlimits38_init
#include "../../artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c"
#undef sqlite3_catalogreader28_init
static void limit38(sqlite3_context *c,int n,sqlite3_value **v){
  (void)n;int id=sqlite3_value_int(v[0]);
  int cap=-1;
  for(unsigned i=0;i<sizeof(catalog_limits38)/sizeof(catalog_limits38[0]);i++)
    if(catalog_limits38[i].id==id)cap=catalog_limits38[i].maximum;
  if(cap<0){sqlite3_result_error(c,"A38_TEST_UNKNOWN_LIMIT",-1);return;}
  if(sqlite3_value_type(v[1])!=SQLITE_NULL){
    int lower=sqlite3_value_int(v[1]);
    if(lower<0||lower>cap+1){sqlite3_result_error(c,"A38_TEST_LIMIT_RANGE",-1);return;}
    sqlite3_limit(sqlite3_context_db_handle(c),id,lower);
  }
  sqlite3_result_int(c,sqlite3_limit(sqlite3_context_db_handle(c),id,-1));
}
__attribute__((visibility("default")))
int sqlite3_testlimits38_init(sqlite3 *db,char **error,const sqlite3_api_routines *api){
  int rc=sqlite3_readerlimits38_init(db,error,api);if(rc!=SQLITE_OK)return rc;
  return sqlite3_create_function_v2(db,"a38_test_limit",2,SQLITE_UTF8|SQLITE_DIRECTONLY,
    NULL,limit38,NULL,NULL,NULL);
}
