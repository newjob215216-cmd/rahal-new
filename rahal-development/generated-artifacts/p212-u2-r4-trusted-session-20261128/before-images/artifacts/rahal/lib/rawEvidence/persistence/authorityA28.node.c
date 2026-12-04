/* Same-engine private native context. No SQL/N-API grant-issuing function.
 * Production registration/trigger installation and trusted host are absent.
 * Missing host/catalog/accounting therefore cannot authorize any mutation. */
#include <sqlite3ext.h>
SQLITE_EXTENSION_INIT1
#include <string.h>
#include "authorityA28.node.h"
enum Phase {EMPTY,LOADING,ARMED,EXECUTING,CONSUMED,COMMITTING,COMMITTED,ROLLED_BACK,UNKNOWN,DEAD};
struct Rahal28Owner {
  sqlite3 *db;const Rahal28TrustedHost *host;enum Phase phase;
  uint64_t transaction;Rahal28BoundPlan plan;unsigned next,statement;
  char images[8][2][65536],guards[8][128],tables[8][64],events[8][16];
  struct Rahal28Owner *next_owner;
};
/* Registry is lookup only; authority is connection-specific and never a
 * process-global enabled flag. Serialized SQLite owner-thread use required. */
static _Thread_local Rahal28Owner *owners;
static Rahal28Owner *find(sqlite3 *db){for(Rahal28Owner *p=owners;p;p=p->next_owner)if(p->db==db)return p;return NULL;}
static void invalidate(Rahal28Owner *p,enum Phase phase){
  p->phase=phase;p->transaction=0;p->next=0;p->statement=0;
  memset(&p->plan,0,sizeof(p->plan));memset(p->images,0,sizeof(p->images));
}
static int bounded(const char *s,unsigned maximum){return s&&memchr(s,0,maximum)!=NULL;}
static int digest_present(const unsigned char value[32]){
  unsigned any=0;for(unsigned i=0;i<32;i++)any|=value[i];return any!=0;
}
static int copy(char *to,unsigned cap,const char *from){
  if(!bounded(from,cap))return 0;
  memcpy(to,from,strlen(from)+1);return 1;
}
int rahal28_bind_trusted_host(sqlite3 *db,const Rahal28TrustedHost *host){
  Rahal28Owner *p=find(db);
  if(!p||p->host||p->phase!=EMPTY||!host||host->abi!=28||!host->validate_and_load||
    !host->verify_post_state||!host->quarantine)return SQLITE_AUTH;
  p->host=host;return SQLITE_OK;
}
int rahal28_begin_operation(sqlite3 *db,uint64_t transaction){
  Rahal28Owner *p=find(db);
  if(!p||!p->host||!transaction||p->phase!=EMPTY||sqlite3_get_autocommit(db))return SQLITE_AUTH;
  p->phase=LOADING;p->transaction=transaction;
  /* No caller rows/projection/epoch enter this native loader boundary. */
  if(p->host->validate_and_load(db,transaction,&p->plan)!=SQLITE_OK||p->plan.transaction!=transaction||
    !p->plan.writer_epoch||!bounded(p->plan.namespace_id,sizeof(p->plan.namespace_id))||
     !p->plan.one_use_grant||p->plan.accounting_complete!=1||p->plan.final_catalog_bound!=1||
     !digest_present(p->plan.plan_digest)||!digest_present(p->plan.resource_digest)||
    !bounded(p->plan.operation,sizeof(p->plan.operation))||!bounded(p->plan.event_id,sizeof(p->plan.event_id))||
    !bounded(p->plan.invocation_id,sizeof(p->plan.invocation_id))||p->plan.transitions==0||p->plan.transitions>8){
    invalidate(p,DEAD);return SQLITE_AUTH;
  }
  for(unsigned i=0;i<p->plan.transitions;i++){
    Rahal28Transition *r=&p->plan.rows[i];
    if(!copy(p->guards[i],sizeof(p->guards[i]),r->guard)||!copy(p->tables[i],sizeof(p->tables[i]),r->table)||
      !copy(p->events[i],sizeof(p->events[i]),r->event)||
      (r->before&&!copy(p->images[i][0],65536,r->before))||(r->after&&!copy(p->images[i][1],65536,r->after))){
      invalidate(p,DEAD);return SQLITE_TOOBIG;
    }
    r->guard=p->guards[i];r->table=p->tables[i];r->event=p->events[i];
    if(r->before)r->before=p->images[i][0];
    if(r->after)r->after=p->images[i][1];
  }p->phase=ARMED;return SQLITE_OK;
}
int rahal28_enter_statement(sqlite3 *db,unsigned ordinal,const unsigned char digest[32]){
  Rahal28Owner *p=find(db);
  if(!p||!digest||sqlite3_get_autocommit(db)||p->phase!=ARMED||ordinal!=p->statement||
    memcmp(digest,p->plan.plan_digest,32))return SQLITE_AUTH;
  p->phase=EXECUTING;return SQLITE_OK;
}
static int image(sqlite3_value *v,const char *expected){
  if(!expected)return sqlite3_value_type(v)==SQLITE_NULL;
  if(sqlite3_value_type(v)!=SQLITE_TEXT)return 0;
  int n=sqlite3_value_bytes(v);if(n<0||n>=65536||(size_t)n!=strlen(expected))return 0;
  const unsigned char *p=sqlite3_value_text(v);return p&&!memcmp(p,expected,(size_t)n);
}
static void authorize_row(sqlite3_context *c,int argc,sqlite3_value **argv){
  Rahal28Owner *p=sqlite3_user_data(c);int yes=0;
  if(argc==3&&p->phase==EXECUTING&&p->transaction&&!sqlite3_get_autocommit(p->db)&&p->next<p->plan.transitions){
    Rahal28Transition *r=&p->plan.rows[p->next];
    yes=image(argv[0],r->guard)&&image(argv[1],r->before)&&image(argv[2],r->after);
    if(yes){p->next++;if(p->next==p->plan.transitions)p->phase=CONSUMED;}
  }
  if(!yes){invalidate(p,DEAD);sqlite3_result_error(c,"A28_NATIVE_ROW_AUTHORITY_REFUSED",-1);return;}
  sqlite3_result_int(c,1);
}
static int authorizer(void *value,int action,const char *one,const char *two,const char *db,const char *trigger){
  (void)trigger;Rahal28Owner *p=value;
  if(action==SQLITE_SELECT||action==SQLITE_READ)return SQLITE_OK;
  if(action==SQLITE_FUNCTION){
    static const char *names[]={"rahal_v2_authorize_row","json_array","json_extract","json_valid","json_type","length","typeof","coalesce"};
    for(unsigned i=0;i<sizeof(names)/sizeof(names[0]);i++)if(two&&!strcmp(two,names[i]))return SQLITE_OK;
    return SQLITE_DENY;
  }
  if(action==SQLITE_TRANSACTION)return p->phase==COMMITTING||p->phase==EMPTY?SQLITE_OK:SQLITE_DENY;
  if((action==SQLITE_INSERT||action==SQLITE_UPDATE||action==SQLITE_DELETE)&&p->phase==EXECUTING&&
    p->next<p->plan.transitions&&db&&!strcmp(db,"main")&&one&&!strcmp(one,p->plan.rows[p->next].table)){
    const char *kind=action==SQLITE_INSERT?"INSERT":action==SQLITE_UPDATE?"UPDATE":"DELETE";
    return !strcmp(kind,p->plan.rows[p->next].event)?SQLITE_OK:SQLITE_DENY;
  }return SQLITE_DENY; /* DDL, ATTACH, unsafe PRAGMA, savepoint, bypass */
}
static int commit_hook(void *value){
  Rahal28Owner *p=value;
  if(p->phase!=COMMITTING||!p->host||p->next!=p->plan.transitions)return 1;
  /* Cannot call reentrant SQL from SQLite's commit hook. Post-state has
   * already been verified synchronously by prepare_commit before COMMIT. */
  return 0;
}
static void rollback_hook(void *value){invalidate(value,ROLLED_BACK);}
int rahal28_prepare_commit(sqlite3 *db){
  Rahal28Owner *p=find(db);
  if(!p||!p->host||p->phase!=CONSUMED||p->next!=p->plan.transitions||sqlite3_get_autocommit(db))return SQLITE_AUTH;
  if(p->host->verify_post_state(db,&p->plan)!=SQLITE_OK){invalidate(p,DEAD);return SQLITE_CONSTRAINT;}
  p->phase=COMMITTING;return SQLITE_OK;
}
int rahal28_finish_commit(sqlite3 *db,int result){
  Rahal28Owner *p=find(db);if(!p)return SQLITE_AUTH;
  if(result==SQLITE_OK&&p->phase==COMMITTING&&sqlite3_get_autocommit(db)){invalidate(p,COMMITTED);return SQLITE_OK;}
  /* Never infer rollback from error/timeout/autocommit; preserve resource
   * obligations externally and require a fresh authoritative inspection. */
  invalidate(p,UNKNOWN);if(p->host)p->host->quarantine(db);return SQLITE_ABORT;
}
void rahal28_expire(sqlite3 *db){Rahal28Owner *p=find(db);if(p)invalidate(p,DEAD);}
static void destroy(void *value){
  Rahal28Owner *p=value;Rahal28Owner **link=&owners;while(*link&&*link!=p)link=&(*link)->next_owner;
  if(*link)*link=p->next_owner;
  sqlite3_set_authorizer(p->db,NULL,NULL);sqlite3_commit_hook(p->db,NULL,NULL);sqlite3_rollback_hook(p->db,NULL,NULL);
  invalidate(p,DEAD);memset(p,0,sizeof(*p));sqlite3_free(p);
}
__attribute__((visibility("default")))
int sqlite3_authority28_init(sqlite3 *db,char **error,const sqlite3_api_routines *api){
  SQLITE_EXTENSION_INIT2(api);
  if(sqlite3_libversion_number()!=3054000||strcmp(sqlite3_sourceid(),"2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3")||find(db)){
    *error=sqlite3_mprintf("A28_AUTHORITY_ENGINE_OR_CONNECTION_REFUSED");return SQLITE_MISMATCH;
  }
  Rahal28Owner *p=sqlite3_malloc64(sizeof(*p));if(!p)return SQLITE_NOMEM;memset(p,0,sizeof(*p));p->db=db;
  int rc=sqlite3_create_function_v2(db,"rahal_v2_authorize_row",3,SQLITE_UTF8|SQLITE_INNOCUOUS,p,authorize_row,0,0,destroy);
  if(rc!=SQLITE_OK)return rc;
  p->next_owner=owners;owners=p;
  sqlite3_set_authorizer(db,authorizer,p);sqlite3_commit_hook(db,commit_hook,p);sqlite3_rollback_hook(db,rollback_hook,p);
  return SQLITE_OK;
}
