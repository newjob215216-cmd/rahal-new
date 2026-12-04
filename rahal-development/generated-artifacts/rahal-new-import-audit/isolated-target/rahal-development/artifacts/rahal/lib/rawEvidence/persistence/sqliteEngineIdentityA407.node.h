/* Same-image, exact SQLite API-table binding. Not a loader trust oracle.
 * Shared by standalone/combined catalog entrypoints; no second engine.
 * A later entry must never rewrite sqlite3_api, even with an equal pointer:
 * concurrent ordinary-pointer stores would still be a C data race. */
#ifndef RAHAL_SQLITE_ENGINE_IDENTITY407
#define RAHAL_SQLITE_ENGINE_IDENTITY407
#include <stdatomic.h>
#include <string.h>
static atomic_flag r407_sqlite_binding_mutex=ATOMIC_FLAG_INIT;
static const sqlite3_api_routines *r407_sqlite_bound_api;
static int r407_sqlite_bind_engine(const sqlite3_api_routines *api){
  if(!api||!api->libversion_number||!api->sourceid)return SQLITE_MISMATCH;
  if(atomic_flag_test_and_set_explicit(&r407_sqlite_binding_mutex,memory_order_acquire))
    return SQLITE_BUSY;
  int rc=SQLITE_OK;
  if(r407_sqlite_bound_api){
    if(r407_sqlite_bound_api!=api)rc=SQLITE_MISMATCH;
  }else if(api->libversion_number()!=3054000||
    strcmp(api->sourceid(),"2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3"))
    rc=SQLITE_MISMATCH;
  else{
    SQLITE_EXTENSION_INIT2(api);
    r407_sqlite_bound_api=api;
  }
  atomic_flag_clear_explicit(&r407_sqlite_binding_mutex,memory_order_release);
  return rc;
}
#endif
