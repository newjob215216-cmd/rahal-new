/* Component check of API-table identity, not a second SQLite implementation.
 * No engine is linked, opened or executed here. Real-engine loads are separate. */
#include <sqlite3ext.h>
SQLITE_EXTENSION_INIT1
#include "../../artifacts/rahal/lib/rawEvidence/persistence/sqliteEngineIdentityA407.node.h"
#include <assert.h>
#include <stdio.h>
static int version(void){return 3054000;}
static const char *source(void){
  return "2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3";
}
int main(void){
  sqlite3_api_routines first={.libversion_number=version,.sourceid=source};
  sqlite3_api_routines equal_strings={.libversion_number=version,.sourceid=source};
  sqlite3_api_routines empty={0};
  assert(r407_sqlite_bind_engine(NULL)==SQLITE_MISMATCH);
  assert(r407_sqlite_bind_engine(&empty)==SQLITE_MISMATCH&&!r407_sqlite_bound_api);
  assert(r407_sqlite_bind_engine(&first)==SQLITE_OK&&sqlite3_api==&first);
  assert(r407_sqlite_bind_engine(&equal_strings)==SQLITE_MISMATCH&&sqlite3_api==&first);
  assert(r407_sqlite_bind_engine(&first)==SQLITE_OK&&sqlite3_api==&first);
  puts("{\"event\":\"a407-api-identity-component\",\"equalStringsDoNotReplaceTable\":true,\"realEngineProof\":false}");
}
