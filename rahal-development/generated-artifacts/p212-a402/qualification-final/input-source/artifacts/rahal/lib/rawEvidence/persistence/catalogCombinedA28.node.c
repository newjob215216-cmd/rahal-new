/* Preserve the retained limit/preflight API while adding the bounded row
 * stream. Both use the SAME sqlite3_api_routines and SAME connection/engine. */
#include "catalogCapture.node.c"
#define RAHAL28_EXTENSION_COMBINED
#define query query28
#define storage storage28
#define destroy destroy28
#include "catalogReaderA28.node.c"
#undef query
#undef storage
#undef destroy
#ifdef RAHAL_A30_REGISTERED_CLEANUP
#include "scratchCloseA30.node.c"
#endif
__attribute__((visibility("default")))
int sqlite3_catalog28_init(sqlite3 *db,char **error,const sqlite3_api_routines *api){
  int rc=sqlite3_catalogcapture_init(db,error,api);
  if(rc!=SQLITE_OK)return rc;
  rc=sqlite3_catalogreader28_init(db,error,api);
#ifdef RAHAL_A30_REGISTERED_CLEANUP
  if(rc==SQLITE_OK)rc=sqlite3_create_function(db,"a30_scratch_close_policy",0,SQLITE_UTF8|SQLITE_DIRECTONLY,NULL,scratch_close_policy30,NULL,NULL);
#endif
  return rc;
}
