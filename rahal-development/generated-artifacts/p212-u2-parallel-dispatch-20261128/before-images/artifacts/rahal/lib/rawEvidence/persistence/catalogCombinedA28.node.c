#ifndef _GNU_SOURCE
#define _GNU_SOURCE
#endif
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
  /* Authenticate/register before publishing any callbacks. On the memory
   * anchor there is no capture workspace/UDF or scratch cleanup function.
   * This also avoids leaving capture callbacks into an unloadable image
   * when the later Guardian registration correctly fails. */
  int rc=sqlite3_catalogreader28_init(db,error,api);
  if(rc!=SQLITE_OK&&rc!=SQLITE_OK_LOAD_PERMANENTLY)return rc;
  const char *filename=sqlite3_db_filename(db,"main");
  if(!filename||!filename[0])return rc;
  /* Direct read-only production inspection must not also publish legacy
   * capture/limit setters that could relax its exact single-DB profile. */
  if(reader_arena405.db==db&&reader_arena405.mainSchema)return rc;
  int capture=sqlite3_catalogcapture_init(db,error,api);
  if(capture!=SQLITE_OK)return capture;
#ifdef RAHAL_A30_REGISTERED_CLEANUP
  /* Reader's process-resident VFS code requires permanent DSO retention.
   * SQLITE_OK_LOAD_PERMANENTLY is success, not a reason to skip cleanup UDFs
   * or downgrade the final return code to an unloadable SQLITE_OK. */
  if(rc==SQLITE_OK||rc==SQLITE_OK_LOAD_PERMANENTLY){
    int cleanup=sqlite3_create_function(db,"a30_scratch_close_policy",0,SQLITE_UTF8|SQLITE_DIRECTONLY,NULL,scratch_close_policy30,NULL,NULL);
    if(cleanup!=SQLITE_OK)return cleanup;
  }
#endif
  return rc;
}
