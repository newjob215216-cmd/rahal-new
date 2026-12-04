/* Same-engine SQLite extension. Build against pinned sqlite3ext.h; NEVER
 * compile sqlite3.c, link -lsqlite3, open a second connection or parse DB bytes.
 * Native enumeration is bounded; complete process/JS peak admission remains
 * a separate prerequisite. This extension cannot itself prove that bound. */
#include <sqlite3ext.h>
SQLITE_EXTENSION_INIT1
#include <stdint.h>
#include <string.h>
#include <stdio.h>
#include <limits.h>
#include "catalogCapture.node.h"
#include "sqliteEngineIdentityA407.node.h"

typedef struct {
  sqlite3 *db;
  uint64_t cap, cell, rowcap, cellcap;
  uint64_t bytes, rows, cells, logical, largest;
  int configured, measured, consumed,refs;
} A22;
/* RESOURCE-U2-R3 payload only: the private sequential Inspector uses one
 * process-image workspace. No sqlite3_malloc fallback. SQLite UDF/statement/
 * parser overhead is separate, not accepted as zero or a whole-engine bound. */
static A22 capture_workspace407;
static atomic_flag capture_claim407=ATOMIC_FLAG_INIT;
static void be(unsigned char *p, uint64_t n, unsigned size) {
  while (size) { p[--size]=(unsigned char)n; n>>=8; }
}
static int add(uint64_t *a, uint64_t n, uint64_t maximum) {
  if (*a>maximum || n>maximum-*a) return 0;
  *a+=n; return 1;
}
static int query(unsigned id, char *out, size_t n, unsigned *width, unsigned *rows) {
  int used=-1;
  if (id==0) { *width=1; *rows=1; used=snprintf(out,n,"PRAGMA trusted_schema"); }
  else if (id==1) {
    *width=4; *rows=63;
    used=snprintf(out,n,"SELECT type,name,tbl_name,sql FROM scratch.sqlite_schema ORDER BY type COLLATE BINARY,name COLLATE BINARY");
  } else if (id<29) {
    unsigned table=(id-2)/3, kind=(id-2)%3;
    *rows=a22_table_rows[table][kind];
    if (kind==0) { *width=7; used=snprintf(out,n,"SELECT cid,name,type,\"notnull\",dflt_value,pk,hidden FROM pragma_table_xinfo('%s','scratch') ORDER BY cid",a22_tables[table]); }
    if (kind==1) { *width=8; used=snprintf(out,n,"SELECT id,seq,\"table\",\"from\",\"to\",on_update,on_delete,match FROM pragma_foreign_key_list('%s','scratch') ORDER BY id,seq",a22_tables[table]); }
    if (kind==2) { *width=5; used=snprintf(out,n,"SELECT seq,name,\"unique\",origin,partial FROM pragma_index_list('%s','scratch') ORDER BY seq",a22_tables[table]); }
  } else if (id<83) {
    const A22Index *index=&a22_indexes[id-29]; *width=6; *rows=index->rows;
    used=snprintf(out,n,"SELECT seqno,cid,name,\"desc\",coll,\"key\" FROM pragma_index_xinfo('%s','scratch') ORDER BY seqno",index->name);
  } else {
    *rows=1;
    if (id==83) { *width=7; used=snprintf(out,n,"SELECT id,version,schema_identity,incarnation,next_namespace,next_publication,policy FROM scratch.meta ORDER BY id"); }
    if (id==84) { *width=1; used=snprintf(out,n,"PRAGMA scratch.application_id"); }
    if (id==85) { *width=1; used=snprintf(out,n,"PRAGMA scratch.user_version"); }
  }
  return used>=0 && (size_t)used<n;
}
typedef struct { uint64_t bytes,rows,cells,logical,largest; } Totals;
static int storage(unsigned id,unsigned column,int kind) {
  if (id==0 || id>=84) return kind==SQLITE_INTEGER;
  if (id==1) return kind==SQLITE_TEXT || (column==3 && kind==SQLITE_NULL);
  if (id==83) return (column==0 || column==1 || column==4 || column==5)
    ? kind==SQLITE_INTEGER : kind==SQLITE_TEXT;
  if (id>=29) return (column==2 || column==4) ? (kind==SQLITE_TEXT || kind==SQLITE_NULL) : kind==SQLITE_INTEGER;
  unsigned part=(id-2)%3;
  if (part==0) return column==1 || column==2 ? kind==SQLITE_TEXT :
    column==4 ? (kind==SQLITE_NULL || kind==SQLITE_TEXT) : kind==SQLITE_INTEGER;
  if (part==1) return column<2 ? kind==SQLITE_INTEGER : kind==SQLITE_TEXT;
  return column==1 || column==3 ? kind==SQLITE_TEXT : kind==SQLITE_INTEGER;
}
static int walk(A22 *s, unsigned char *output, uint64_t capacity, Totals *t) {
  memset(t,0,sizeof(*t)); t->bytes=A22_HEADER;
  if (sqlite3_get_autocommit(s->db)) return SQLITE_MISUSE;
  for (unsigned id=0;id<A22_PROJECTIONS;id++) {
    char sql[512]; unsigned width=0,expected=0,count=0;
    sqlite3_stmt *stmt=0; int rc;
    if (!query(id,sql,sizeof(sql),&width,&expected)) return SQLITE_MISUSE;
    uint64_t start=t->bytes;
    if (!add(&t->bytes,12,capacity)) return SQLITE_TOOBIG;
    rc=sqlite3_prepare_v2(s->db,sql,-1,&stmt,0);
    if (rc!=SQLITE_OK) { if (stmt) sqlite3_finalize(stmt); return rc; }
    if (sqlite3_column_count(stmt)!=(int)width) { sqlite3_finalize(stmt); return SQLITE_MISMATCH; }
    while ((rc=sqlite3_step(stmt))==SQLITE_ROW) {
      if (++count>expected || !add(&t->rows,1,s->rowcap)) { rc=SQLITE_TOOBIG; break; }
      for (unsigned column=0;column<width;column++) {
        int kind=sqlite3_column_type(stmt,(int)column), tag;
        uint64_t length=0; sqlite3_int64 integer=0; const unsigned char *text=0;
        if (!storage(id,column,kind)) { rc=SQLITE_MISMATCH; break; }
        if (kind==SQLITE_NULL) tag=0;
        else if (kind==SQLITE_INTEGER) {
          integer=sqlite3_column_int64(stmt,(int)column);
          if (integer < -A22_SAFE || integer > A22_SAFE) { rc=SQLITE_RANGE; break; }
          tag=1; length=8;
          if (id==0 && integer!=0) { rc=SQLITE_AUTH; break; }
        } else if (kind==SQLITE_TEXT) {
          text=sqlite3_column_text(stmt,(int)column);
          if (!text) { rc=SQLITE_NOMEM; break; }
          int size=sqlite3_column_bytes(stmt,(int)column);
          if (size<0) { rc=SQLITE_TOOBIG; break; }
          tag=2; length=(uint64_t)size;
        } else { rc=SQLITE_MISMATCH; break; } /* REAL/BLOB forbidden */
        if (length>s->cell || length>UINT32_MAX ||
            !add(&t->cells,1,s->cellcap) || !add(&t->logical,length,s->cap)) { rc=SQLITE_TOOBIG; break; }
        if (length>t->largest) t->largest=length;
        uint64_t offset=t->bytes;
        if (!add(&t->bytes,5,capacity) || !add(&t->bytes,length,capacity)) { rc=SQLITE_TOOBIG; break; }
        if (output) {
          output[offset]=(unsigned char)tag; be(output+offset+1,length,4);
          if (tag==1) be(output+offset+5,(uint64_t)integer,8);
          if (tag==2 && length) memcpy(output+offset+5,text,(size_t)length);
        }
      }
      if (rc!=SQLITE_ROW) break;
    }
    int closed=sqlite3_finalize(stmt);
    if (rc!=SQLITE_DONE) return rc;
    if (closed!=SQLITE_OK) return closed;
    if (count!=expected) return SQLITE_MISMATCH;
    if (output) { be(output+start,id,4); be(output+start+4,width,2); be(output+start+6,0,2); be(output+start+8,count,4); }
  }
  return SQLITE_OK;
}
static void failure(sqlite3_context *ctx,int rc) {
  sqlite3_result_error(ctx,"A22_NATIVE_CAPTURE_REFUSED",-1); sqlite3_result_error_code(ctx,rc);
}
/* Set/read on this connection before any Scratch attachment, including limits
 * missing from Node's property binding. Never raises a pre-existing limit. */
static void a23limit(sqlite3_context *ctx,int argc,sqlite3_value **argv){
  (void)argc;A22 *s=sqlite3_user_data(ctx);
  if(s->measured||s->consumed||!sqlite3_get_autocommit(s->db)||sqlite3_db_name(s->db,2)!=0||
    sqlite3_value_type(argv[0])!=SQLITE_INTEGER||sqlite3_value_type(argv[1])!=SQLITE_INTEGER){
    failure(ctx,SQLITE_MISUSE);return;
  }
  sqlite3_int64 id=sqlite3_value_int64(argv[0]),value=sqlite3_value_int64(argv[1]);
  if(id>=SQLITE_LIMIT_LENGTH&&id<=SQLITE_LIMIT_TRIGGER_STEPS&&value==-1){
    sqlite3_result_int(ctx,sqlite3_limit(s->db,(int)id,-1));return;
  }
  if(id<SQLITE_LIMIT_LENGTH||id>SQLITE_LIMIT_TRIGGER_STEPS||value<0||value>INT_MAX||
    (id==SQLITE_LIMIT_SCHEMA&&value!=64)||value>sqlite3_limit(s->db,(int)id,-1)){
    failure(ctx,SQLITE_RANGE);return;
  }
  sqlite3_limit(s->db,(int)id,(int)value);int actual=sqlite3_limit(s->db,(int)id,-1);
  if(actual!=value){failure(ctx,SQLITE_RANGE);return;}sqlite3_result_int(ctx,actual);
}
static void configure(sqlite3_context *ctx,int argc,sqlite3_value **argv) {
  (void)argc; A22 *s=sqlite3_user_data(ctx);
  if (s->configured || !sqlite3_get_autocommit(s->db)) { failure(ctx,SQLITE_MISUSE); return; }
  for (int i=0;i<5;i++) if (sqlite3_value_type(argv[i])!=SQLITE_INTEGER || sqlite3_value_int64(argv[i])<=0 ||
    sqlite3_value_int64(argv[i])>A22_SAFE) { failure(ctx,SQLITE_RANGE); return; }
  sqlite3_int64 schema=sqlite3_value_int64(argv[0]);
  if (schema>INT_MAX || sqlite3_limit(s->db,SQLITE_LIMIT_SCHEMA,-1)<schema) { failure(ctx,SQLITE_RANGE); return; }
  sqlite3_limit(s->db,SQLITE_LIMIT_SCHEMA,(int)schema);
  int defensive=0,trusted=1;
  if (sqlite3_limit(s->db,SQLITE_LIMIT_SCHEMA,-1)!=schema ||
      sqlite3_db_config(s->db,SQLITE_DBCONFIG_DEFENSIVE,1,&defensive)!=SQLITE_OK || defensive!=1 ||
      sqlite3_db_config(s->db,SQLITE_DBCONFIG_TRUSTED_SCHEMA,0,&trusted)!=SQLITE_OK || trusted!=0) {
    failure(ctx,SQLITE_ERROR); return;
  }
  s->cell=(uint64_t)sqlite3_value_int64(argv[1]); s->cap=(uint64_t)sqlite3_value_int64(argv[2]);
  s->rowcap=(uint64_t)sqlite3_value_int64(argv[3]); s->cellcap=(uint64_t)sqlite3_value_int64(argv[4]);
  s->configured=1; sqlite3_result_int(ctx,(int)schema);
}
static void preflight(sqlite3_context *ctx,int argc,sqlite3_value **argv) {
  (void)argc;(void)argv; A22 *s=sqlite3_user_data(ctx); Totals t;
  if (!s->configured || s->measured || s->consumed) { failure(ctx,SQLITE_MISUSE); return; }
  int rc=walk(s,0,s->cap,&t);
  if (rc!=SQLITE_OK) { s->consumed=1; failure(ctx,rc); return; }
  s->bytes=t.bytes;s->rows=t.rows;s->cells=t.cells;s->logical=t.logical;s->largest=t.largest;s->measured=1;
  unsigned char receipt[48];
  be(receipt,t.bytes,8);be(receipt+8,t.rows,8);be(receipt+16,t.cells,8);
  be(receipt+24,t.logical,8);be(receipt+32,t.largest,8);be(receipt+40,A22_PROJECTIONS,8);
  sqlite3_result_blob(ctx,receipt,sizeof(receipt),SQLITE_TRANSIENT);
}
static void capture(sqlite3_context *ctx,int argc,sqlite3_value **argv) {
  (void)argc;(void)argv; A22 *s=sqlite3_user_data(ctx); Totals t;
  if (!s->measured || s->consumed || s->bytes>s->cap) { failure(ctx,SQLITE_MISUSE); return; }
  s->consumed=1;
  unsigned char *out=sqlite3_malloc64(s->bytes);
  if (!out) { failure(ctx,SQLITE_NOMEM); return; }
  int rc=walk(s,out,s->bytes,&t);
  if (rc!=SQLITE_OK || t.bytes!=s->bytes || t.rows!=s->rows || t.cells!=s->cells || t.logical!=s->logical || t.largest!=s->largest) {
    sqlite3_free(out); failure(ctx,rc==SQLITE_OK?SQLITE_MISMATCH:rc); return;
  }
  memcpy(out,"RAHAL22\0",8);be(out+8,1,4);be(out+12,A22_PROJECTIONS,4);be(out+16,t.bytes,8);be(out+24,t.rows,8);
  sqlite3_result_blob64(ctx,out,t.bytes,sqlite3_free);
}
static void destroy(void *p) {
  A22 *s=p;
  if(--s->refs)return;
  memset(s,0,sizeof(*s));
  atomic_flag_clear_explicit(&capture_claim407,memory_order_release);
}
#ifdef _WIN32
__declspec(dllexport)
#endif
int sqlite3_catalogcapture_init(sqlite3 *db,char **error,const sqlite3_api_routines *api) {
  int binding=r407_sqlite_bind_engine(api);if(binding!=SQLITE_OK)return binding;
  if (sqlite3_libversion_number()!=3054000 ||
      strcmp(sqlite3_sourceid(),"2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3")) {
    if(error)*error=sqlite3_mprintf("A22_EXACT_EMBEDDED_SQLITE_REQUIRED");
    return SQLITE_MISMATCH;
  }
  if(atomic_flag_test_and_set_explicit(&capture_claim407,memory_order_acquire))return SQLITE_BUSY;
  A22 *s=&capture_workspace407;memset(s,0,sizeof(*s));s->db=db;s->refs=1;
  /* ALL four functions retain state. A prepared configure/preflight/limit
   * statement may outlive replacement of capture; one sole destructor would
   * release its userdata too early. SQLite owns each v2-destructor reference,
   * including when registration fails. */
  const char *names[]={"a22_capture","a22_configure","a22_preflight","a23_limit"};
  const int argc[]={0,5,0,2};
  void (*fn[])(sqlite3_context*,int,sqlite3_value**)={capture,configure,preflight,a23limit};
  int flags=SQLITE_UTF8|SQLITE_DIRECTONLY,rc=SQLITE_OK;
  for(unsigned i=0;i<4;i++){
    s->refs++;
    rc=sqlite3_create_function_v2(db,names[i],argc[i],flags,s,fn[i],0,0,destroy);
    if(rc!=SQLITE_OK){
      for(unsigned j=0;j<i;j++)
        sqlite3_create_function_v2(db,names[j],argc[j],flags,0,0,0,0,0);
      break;
    }
  }
  destroy(s);
  return rc;
}
