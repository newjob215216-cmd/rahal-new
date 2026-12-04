/* New callback transitions only; accepted lifecycle cases are not invoked. */
#define main accepted_backup_cases_not_run441
#include "production-backup-lifecycle.test.c"
#undef main
#include <assert.h>
static R426Backup *retiring441;
static unsigned recurse441;
static int recursive_finalize441(sqlite3_stmt *p){
 (void)p;finalizes++;
 assert(r426_retire426(retiring441)==SQLITE_MISUSE);recurse441++;
 return SQLITE_OK;
}
int main(void){
 sqlite3_api=&inert_api;
 inert_api.close=inert_close;inert_api.finalize=recursive_finalize441;
 inert_api.backup_finish=inert_finish;
 R426Backup s={.statement=(sqlite3_stmt *)&statement_byte,
  .destination=(sqlite3 *)&destination_byte,.backup=(sqlite3_backup *)&backup_byte,
  .phase=R426_COPYING};
 retiring441=&s;
 assert(r426_retire426(&s)==SQLITE_MISUSE);
 assert(recurse441==1&&finalizes==1&&finishes==1&&closes==1);
 assert(!s.retiring&&!s.statement&&!s.destination&&!s.backup);
 assert(s.phase==R426_RETAINED&&s.primary==SQLITE_MISUSE);
 assert(r426_retire426(&s)==SQLITE_MISUSE);
 assert(finalizes==1&&finishes==1&&closes==1); /* never retry consumed handles */
 assert(r426_retire426(NULL)==SQLITE_MISUSE);
 puts("{\"newBackupRetirementControls\":4,\"acceptedCasesRun\":false,\"authorityIssued\":false}");
 return 0;
}
