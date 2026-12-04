#ifndef RAHAL_AUTHORITY_28
#define RAHAL_AUTHORITY_28
#include <sqlite3.h>
#include <stdint.h>
/* Native embedding ABI, deliberately NOT an SQL or JavaScript issuer API. */
typedef struct Rahal28Owner Rahal28Owner;
typedef struct Rahal28TrustedHost Rahal28TrustedHost;
typedef struct {
  const char *guard,*table,*event,*before,*after;
} Rahal28Transition;
typedef struct {
  uint64_t transaction,writer_epoch;
  char namespace_id[1024],operation[128],event_id[1024],invocation_id[1024];
  unsigned char plan_digest[32],resource_digest[32];
  uint64_t one_use_grant;
  unsigned accounting_complete,final_catalog_bound;
  unsigned transitions;
  Rahal28Transition rows[8];
} Rahal28BoundPlan;
/* The embedding must load/derive the plan itself under actual capabilities.
 * This callback is native trusted code, not a callback provided by JS/SQL. */
struct Rahal28TrustedHost {
  unsigned abi;
  int (*validate_and_load)(sqlite3*,uint64_t,Rahal28BoundPlan*);
  int (*verify_post_state)(sqlite3*,const Rahal28BoundPlan*);
  void (*quarantine)(sqlite3*);
};
int rahal28_bind_trusted_host(sqlite3*,const Rahal28TrustedHost*);
int rahal28_begin_operation(sqlite3*,uint64_t);
int rahal28_enter_statement(sqlite3*,unsigned,const unsigned char[32]);
int rahal28_prepare_commit(sqlite3*);
int rahal28_finish_commit(sqlite3*,int);
void rahal28_expire(sqlite3*);
#endif
