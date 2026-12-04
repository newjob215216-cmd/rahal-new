/* Actual maintained C callbacks with a controlled SQLite API table.
 * No SQLite engine/library, database open, Guardian, provider, or actor launch.
 * This is a stub-API unit witness, NOT native SQLite runtime qualification. */
#define _GNU_SOURCE
#include <assert.h>
#include <sqlite3ext.h>
SQLITE_EXTENSION_INIT1
#define RAHAL28_EXTENSION_COMBINED
#ifndef ROW_READER_SOURCE
#define ROW_READER_SOURCE "catalogReaderA28.node.c"
#endif
#include ROW_READER_SOURCE

struct sqlite3_context { void *owner; int kind,value; const char *error; };
struct sqlite3_value { int value; };
static int live,finalized,finalize_rc,step_rc,blobs,texts,nulls,reenter;
static int inventory_steps,last_step,reenter_profile;
static Reader *active_reader;
static sqlite3_stmt *const statement=(sqlite3_stmt *)(uintptr_t)1;
static sqlite3 *const database=(sqlite3 *)(uintptr_t)2;
static void *api_user(sqlite3_context *c){return c->owner;}
static void api_error(sqlite3_context *c,const char *s,int n){(void)n;c->kind=-1;c->error=s;}
static void api_int(sqlite3_context *c,int value){c->kind=1;c->value=value;}
static int api_type(sqlite3_value *v){(void)v;return SQLITE_INTEGER;}
static int api_value(sqlite3_value *v){return v->value;}
static int api_auto(sqlite3 *db){assert(db==database);return 0;}
static sqlite3_int64 api_changes(sqlite3 *db){assert(db==database);return 0;}
static int api_limit(sqlite3 *db,int id,int value){
  assert(db==database&&value==-1);
  if(reenter_profile){
    reenter_profile=0;
    sqlite3_context nested={.owner=active_reader};
    sqlite3_value aborting={.value=1};sqlite3_value *args[]={&aborting};
    cleanup28(&nested,1,args);
    assert(nested.kind==1&&active_reader->failed);
  }
  for(unsigned i=0;i<sizeof(catalog_limits38)/sizeof(catalog_limits38[0]);i++)
    if(catalog_limits38[i].id==id)return catalog_limits38[i].maximum;
  assert(0);return -1;
}
static int api_step(sqlite3_stmt *s){
  assert(s==statement&&live);
  last_step=inventory_steps>=0?(inventory_steps++?SQLITE_DONE:SQLITE_ROW):step_rc;
  return last_step;
}
static int api_config(sqlite3 *db,int option,...){
  (void)option;assert(db==database);
  va_list args;va_start(args,option);int value=va_arg(args,int);
  int *readback=va_arg(args,int *);*readback=value;va_end(args);return SQLITE_OK;
}
static int api_prepare(sqlite3 *db,const char *sql,int n,unsigned flags,
 sqlite3_stmt **out,const char **tail){
  (void)n;(void)flags;assert(db==database&&strstr(sql,"SELECT count(*)"));
  assert(!live);live=1;last_step=SQLITE_OK;*out=statement;if(tail)*tail="";return SQLITE_OK;
}
static int api_column_small(sqlite3_stmt *s,int col){
  const int values[]={63,9,54,0,0};assert(s==statement&&col>=0&&col<5);return values[col];
}
static int api_column_type(sqlite3_stmt *s,int col){assert(s==statement&&col==0);return SQLITE_INTEGER;}
static sqlite3_int64 api_column_int(sqlite3_stmt *s,int col){assert(s==statement&&col==0);return 0;}
static void api_blob(sqlite3_context *c,const void *p,int n,void (*d)(void *)){
  (void)d;assert(p&&n>0);blobs++;c->kind=2;
}
static void api_text(sqlite3_context *c,const char *p,int n,void (*d)(void *)){
  (void)d;assert(p&&n>0);texts++;c->kind=3;
}
static void api_null(sqlite3_context *c){nulls++;c->kind=4;}
static int api_finalize(sqlite3_stmt *s){
  assert(s==statement&&live);assert(active_reader->stmt==NULL);
  /* Documented default: destruction returns the last evaluation error,
   * including an extended code. Overrides below are explicit fault injection,
   * NOT an assumption that failed step normally finalizes with SQLITE_OK. */
  int evaluated_error=last_step!=SQLITE_OK&&last_step!=SQLITE_ROW&&last_step!=SQLITE_DONE;
  int result=finalize_rc<0?(evaluated_error?last_step:SQLITE_OK):finalize_rc;
  live=0;finalized++;
  if(reenter==1){reenter=0;destroy(active_reader);}
  else if(reenter==2){
    reenter=0;
    sqlite3_context nested={.owner=active_reader};
    sqlite3_value value={.value=1};sqlite3_value *args[]={&value};
    cleanup28(&nested,1,args);
    assert(nested.kind==-1); /* no successful reentrant completion */
    assert(active_reader->failed&&active_reader->refs==1&&active_reader->stmt==NULL);
    finish(&nested,0,NULL);assert(nested.kind==-1);
    next(&nested,0,NULL);assert(nested.kind==-1);
  }
  return result;
}
static sqlite3_api_routines api;
static sqlite3_context setup(int has_statement){
  memset(&reader_arena405,0,sizeof(reader_arena405));
  active_reader=&reader_arena405;
  active_reader->db=database;active_reader->refs=1;
  active_reader->state=2;active_reader->width=1;active_reader->expected=1;
  a24sha_init(&active_reader->hash);
  active_reader->stmt=has_statement?statement:NULL;
  live=has_statement;finalized=0;finalize_rc=-1;step_rc=SQLITE_ROW;
  last_step=SQLITE_OK;reenter_profile=0;
  inventory_steps=-1;
  blobs=texts=nulls=reenter=0;
  return (sqlite3_context){.owner=active_reader};
}
static void cleanup(sqlite3_context *c,int aborting){
  sqlite3_value value={.value=aborting};sqlite3_value *args[]={&value};
  c->kind=0;c->error=NULL;cleanup28(c,1,args);
}
int main(void){
  api.user_data=api_user;api.result_error=api_error;api.result_int=api_int;
  api.value_type=api_type;api.value_int=api_value;api.get_autocommit=api_auto;
  api.total_changes64=api_changes;api.limit=api_limit;api.step=api_step;
  api.column_type=api_column_type;api.column_int64=api_column_int;
  api.db_config=api_config;api.prepare_v3=api_prepare;api.column_int=api_column_small;
  api.result_blob=api_blob;api.result_text=api_text;api.result_null=api_null;
  api.finalize=api_finalize;sqlite3_api=&api;
  unsigned cases=0;

  sqlite3_context c=setup(1);
  next(&c,0,NULL);assert(blobs==1&&live); /* real partial native capture */
  cleanup(&c,1);assert(c.kind==1&&finalized==1&&!live);
  cleanup(&c,1);assert(c.kind==1&&finalized==1);
  finish(&c,0,NULL);assert(c.kind==-1&&texts==0);
  next(&c,0,NULL);assert(c.kind==-1&&blobs==1);
  destroy(active_reader);destroy(active_reader);assert(finalized==1);cases++;

  c=setup(1);step_rc=SQLITE_ERROR;
  next(&c,0,NULL);assert(c.kind==-1&&!live&&finalized==1);
  assert(!strcmp(c.error,"A28_EXTRA_OR_INVALID_ROW"));
  const char *operation_error=c.error;
  assert(active_reader->stepResult==SQLITE_ERROR&&active_reader->finalizeResult==SQLITE_ERROR);
  assert(active_reader->failed&&active_reader->finalizeError==SQLITE_OK);
  cleanup(&c,1);assert(c.kind==1&&finalized==1&&!live);
  cleanup(&c,1);assert(c.kind==1&&finalized==1);
  assert(!strcmp(operation_error,"A28_EXTRA_OR_INVALID_ROW"));
  finish(&c,0,NULL);assert(c.kind==-1&&texts==0);
  destroy(active_reader);destroy(active_reader);assert(finalized==1);cases++;

  c=setup(1);step_rc=SQLITE_IOERR_READ;
  next(&c,0,NULL);assert(c.kind==-1&&finalized==1&&!live);
  assert(active_reader->stepResult==SQLITE_IOERR_READ&&active_reader->finalizeResult==SQLITE_IOERR_READ);
  cleanup(&c,1);assert(c.kind==1&&active_reader->failed&&finalized==1);cases++;

  c=setup(1);step_rc=SQLITE_IOERR;finalize_rc=SQLITE_IOERR_READ;
  next(&c,0,NULL);assert(c.kind==-1&&finalized==1);
  cleanup(&c,1);assert(c.kind==1&&active_reader->finalizeError==0);cases++;

  c=setup(1);step_rc=SQLITE_IOERR_READ;finalize_rc=SQLITE_IOERR;
  next(&c,0,NULL);assert(c.kind==-1&&finalized==1);
  cleanup(&c,1);assert(c.kind==1&&active_reader->failed);cases++;

  /* Controlled mismatch classification, NOT evidence that SQLite naturally
   * produces these different extended errors for one statement. */
  c=setup(1);step_rc=SQLITE_IOERR_READ;finalize_rc=SQLITE_IOERR_WRITE;
  assert(step_rc!=finalize_rc&&(step_rc&255)==(finalize_rc&255));
  next(&c,0,NULL);assert(c.kind==-1&&!live&&finalized==1);
  const char *io_mismatch_error=c.error;
  assert(!strcmp(io_mismatch_error,"A28_EXTRA_OR_INVALID_ROW"));
  assert(active_reader->stepResult==SQLITE_IOERR_READ&&active_reader->finalizeResult==SQLITE_IOERR_WRITE);
  assert(active_reader->failed&&active_reader->finalizeError==SQLITE_IOERR_WRITE);
  cleanup(&c,1);assert(c.kind==-1&&!strcmp(c.error,"A28_STATEMENT_FINALIZE")&&finalized==1);
  cleanup(&c,1);assert(c.kind==-1&&finalized==1);
  finish(&c,0,NULL);assert(c.kind==-1&&texts==0&&blobs==0&&nulls==0);
  assert(!strcmp(io_mismatch_error,"A28_EXTRA_OR_INVALID_ROW"));
  destroy(active_reader);destroy(active_reader);assert(finalized==1);cases++;

  /* Same controlled mismatch under a second SDK-defined primary family. */
  c=setup(1);step_rc=SQLITE_CONSTRAINT_CHECK;finalize_rc=SQLITE_CONSTRAINT_UNIQUE;
  assert(step_rc!=finalize_rc&&(step_rc&255)==(finalize_rc&255));
  next(&c,0,NULL);assert(c.kind==-1&&!live&&finalized==1);
  const char *constraint_mismatch_error=c.error;
  assert(!strcmp(constraint_mismatch_error,"A28_EXTRA_OR_INVALID_ROW"));
  assert(active_reader->stepResult==SQLITE_CONSTRAINT_CHECK&&active_reader->finalizeResult==SQLITE_CONSTRAINT_UNIQUE);
  assert(active_reader->failed&&active_reader->finalizeError==SQLITE_CONSTRAINT_UNIQUE);
  cleanup(&c,1);assert(c.kind==-1&&!strcmp(c.error,"A28_STATEMENT_FINALIZE")&&finalized==1);
  cleanup(&c,1);assert(c.kind==-1&&finalized==1);
  finish(&c,0,NULL);assert(c.kind==-1&&texts==0&&blobs==0&&nulls==0);
  assert(!strcmp(constraint_mismatch_error,"A28_EXTRA_OR_INVALID_ROW"));
  destroy(active_reader);destroy(active_reader);assert(finalized==1);cases++;

  c=setup(1);step_rc=SQLITE_DONE;active_reader->count=1;active_reader->p=85;
  next(&c,0,NULL);assert(nulls==1&&finalized==1&&!live);
  active_reader->bytes=active_reader->preflightBytes=0;
  active_reader->rows=active_reader->preflightRows=0;
  a24sha_init(&active_reader->hash);
  finish(&c,0,NULL);assert(texts==1&&c.kind==3);
  cleanup(&c,0);cleanup(&c,0);assert(c.kind==1&&finalized==1);
  finish(&c,0,NULL);assert(c.kind==-1&&texts==1);
  destroy(active_reader);assert(finalized==1);cases++;

  c=setup(1);step_rc=SQLITE_DONE;active_reader->count=1;
  finalize_rc=SQLITE_IOERR;
  next(&c,0,NULL);assert(c.kind==-1&&nulls==0&&texts==0&&blobs==0);
  assert(!strcmp(c.error,"A28_STATEMENT_FINALIZE"));
  cleanup(&c,1);assert(c.kind==-1&&finalized==1);
  finish(&c,0,NULL);assert(c.kind==-1&&texts==0);cases++;

  c=setup(1);step_rc=SQLITE_ERROR;finalize_rc=SQLITE_IOERR;
  next(&c,0,NULL);assert(!strcmp(c.error,"A28_EXTRA_OR_INVALID_ROW"));
  cleanup(&c,1);assert(!strcmp(c.error,"A28_STATEMENT_FINALIZE")&&finalized==1);cases++;

  c=setup(1);finalize_rc=SQLITE_IOERR;
  cleanup(&c,1);assert(c.kind==-1&&finalized==1&&!live);
  cleanup(&c,1);assert(c.kind==-1&&finalized==1);cases++;

  c=setup(1);cleanup(&c,0);assert(c.kind==-1&&finalized==1&&!live);
  finish(&c,0,NULL);assert(c.kind==-1&&texts==0);cases++;

  c=setup(1);reenter=2;cleanup(&c,1);
  assert(finalized==1&&!live&&texts==0);cases++;

  c=setup(1);step_rc=SQLITE_DONE;active_reader->count=1;reenter=2;
  next(&c,0,NULL);assert(c.kind==-1&&nulls==0&&finalized==1);cases++;

  /* A completed production Reader has no statement. Injecting a stale owned
   * statement violates that invariant: normal cleanup must reject it, even
   * when teardown invokes the reentrant callback. This is NOT a reachable
   * valid-completion/finalize witness; the pre-existing guard prevents that. */
  c=setup(1);active_reader->state=4;reenter=2;
  cleanup(&c,0);
  assert(c.kind==-1&&active_reader->failed&&!live&&finalized==1);
  assert(texts==0&&blobs==0&&nulls==0&&active_reader->refs==1);
  cleanup(&c,1);destroy(active_reader);destroy(active_reader);
  assert(finalized==1);cases++;

  /* Valid completed state, with an actual nested callback during profile
   * readback. Entry validation began before the callback set failed. The
   * new post-finalization check must not report successful normal cleanup. */
  c=setup(0);active_reader->state=4;reenter_profile=1;
  cleanup(&c,0);
  assert(c.kind==-1&&active_reader->failed&&finalized==0);
  assert(texts==0&&blobs==0&&nulls==0&&active_reader->refs==1);cases++;

  c=setup(0);active_reader->state=4;
  cleanup(&c,0);assert(c.kind==1&&!active_reader->failed&&finalized==0);
  assert(texts==0&&blobs==0&&nulls==0);cases++;

  c=setup(1);reenter=1;destroy(active_reader);
  destroy(active_reader);assert(finalized==1&&!live&&active_reader->refs==0);cases++;

  c=setup(1);finalize_rc=SQLITE_IOERR;destroy(active_reader);
  assert(finalized==1&&!live&&texts==0);destroy(active_reader);assert(finalized==1);cases++;

  c=setup(0);cleanup(&c,1);finish(&c,0,NULL);destroy(active_reader);
  assert(finalized==0&&texts==0&&c.kind==-1);cases++;

  c=setup(1);finish(&c,0,NULL);assert(c.kind==-1&&!live&&finalized==1);
  cleanup(&c,1);finish(&c,0,NULL);assert(c.kind==-1&&texts==0&&finalized==1);cases++;

  c=setup(1);destroy(active_reader);finish(&c,0,NULL);
  cleanup(&c,1);assert(c.kind==-1&&texts==0&&finalized==1);cases++;

  c=setup(1);cleanup(&c,2);assert(c.kind==-1&&!live&&finalized==1);cases++;

  c=setup(0);active_reader->state=0;inventory_steps=0;finalize_rc=SQLITE_IOERR;
  begin(&c,0,NULL);assert(c.kind==-1&&!live&&finalized==1);
  assert(!strcmp(c.error,"A34_EXACT_PHYSICAL_INVENTORY")&&active_reader->state==0);cases++;

  printf("PASS %u maintained-C stub-API lifecycle cases; zero SQLite opens\n",cases);
  return 0;
}
