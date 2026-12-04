/* Test-only exact SAME engine API; one real statement at a time. Not a
 * production opener, policy, Guard override or native capacity supplier. */
#include <sqlite3ext.h>
SQLITE_EXTENSION_INIT1
static sqlite3_stmt *owned;static unsigned closes;
static void prepare_scope(sqlite3_context *c,int n,sqlite3_value **a){
 if(n!=1||owned){sqlite3_result_error(c,"fixture statement already owned",-1);return;}
 const char *s=(const char *)sqlite3_value_text(a[0]);
 int rc=s?sqlite3_prepare_v3(sqlite3_context_db_handle(c),s,-1,0,&owned,0):SQLITE_MISUSE;
 if(rc!=SQLITE_OK){sqlite3_result_error(c,"fixture prepare failed",-1);return;}
 sqlite3_result_int(c,owned!=0);
}
static void step_scope(sqlite3_context *c,int n,sqlite3_value **a){
 (void)n;(void)a;if(!owned){sqlite3_result_error(c,"no statement",-1);return;}
 int rc=sqlite3_step(owned);
 if(rc!=SQLITE_ROW&&rc!=SQLITE_DONE){sqlite3_result_error_code(c,rc);return;}
 sqlite3_result_int(c,rc);
}
static void close_scope(sqlite3_context *c,int n,sqlite3_value **a){
 (void)n;(void)a;sqlite3_stmt *s=owned;owned=0;
 if(!s){sqlite3_result_error(c,"duplicate close",-1);return;}
 closes++;int rc=sqlite3_finalize(s);
 if(rc!=SQLITE_OK){sqlite3_result_error_code(c,rc);return;}sqlite3_result_int(c,closes);
}
static void live_scope(sqlite3_context *c,int n,sqlite3_value **a){
 (void)n;(void)a;sqlite3_result_int(c,owned!=0);
}
__attribute__((visibility("default")))
int sqlite3_extension_init(sqlite3 *db,char **error,const sqlite3_api_routines *api){
 (void)error;SQLITE_EXTENSION_INIT2(api);
 int rc=sqlite3_create_function(db,"scope_prepare",1,SQLITE_UTF8,0,prepare_scope,0,0);
 if(rc==SQLITE_OK)rc=sqlite3_create_function(db,"scope_step",0,SQLITE_UTF8,0,step_scope,0,0);
 if(rc==SQLITE_OK)rc=sqlite3_create_function(db,"scope_close",0,SQLITE_UTF8,0,close_scope,0,0);
 if(rc==SQLITE_OK)rc=sqlite3_create_function(db,"scope_live",0,SQLITE_UTF8,0,live_scope,0,0);
 return rc;
}
