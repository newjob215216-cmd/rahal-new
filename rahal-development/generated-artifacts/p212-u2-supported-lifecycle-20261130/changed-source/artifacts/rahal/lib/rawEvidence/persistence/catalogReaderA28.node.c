#ifndef _GNU_SOURCE
#define _GNU_SOURCE
#endif
/* SAME embedded SQLite API only. No sqlite3.c, -lsqlite3, DB open or .all().
 * Fixed row arena, exact U2 projections, incremental original RAHAL22 wire.
 * Engine/process maximum-live admission remains separate and UNPROVED.
 * Loading this extension never issues application admission. */
#include <sqlite3ext.h>
#ifndef RAHAL28_EXTENSION_COMBINED
SQLITE_EXTENSION_INIT1
#endif
#include <stdint.h>
#include <string.h>
#include <stdio.h>
#include <stdarg.h>
#include <stdatomic.h>
#include "catalogCapture.node.h"
#include "inspectionSha256A24.node.h"
#include "catalogLimitsA38.node.h"
#include "guardianVfsA405.node.h"
#include "sqliteEngineIdentityA407.node.h"
#include "guardianRegistrationA413.node.h"
#include "loadedImageA415.node.h"
#include "nativeResourceBoundary.node.h"
#include "productionBackupA426.node.h"
#define ROWMAX 65536
#define CELLMAX 32768
#define TOTALMAX (262144-32)
typedef struct {
  sqlite3 *db,*original426;sqlite3_stmt *stmt;unsigned p,width,expected,count;
  uint64_t bytes,rows,cells;int state,failed,refs,mainSchema;
  int stepResult,finalizeResult,finalizeError,finalizing,destroying; /* private volatile state */
  unsigned preparing,stepping,statementMetricsUnknown;
  uint64_t preparedStatements,finalizedStatements,statementBytes,statementPeakBytes;
  uint64_t observedVmSteps,observedSorts;
  uint64_t preflightBytes,preflightRows;
  sqlite3_int64 changes;A24Sha hash;
  unsigned char row[ROWMAX];
} Reader;
/* Exactly one reader workspace per loaded extension image. The production
 * Owner/Inspector profile already requires private sequential inspection.
 * Refuse competing connections/reloads BEFORE reader allocation; no guessed
 * sqlite allocator overhead for this payload. SQLite/Node/kernel costs remain
 * separate UNKNOWN R3 terms, not zero. */
static Reader reader_arena405;
static atomic_flag reader_claim405=ATOMIC_FLAG_INIT;
static void put(unsigned char *b,uint64_t v,unsigned n){while(n){b[--n]=(unsigned char)v;v>>=8;}}
static int utf8(const unsigned char *p,unsigned n){
  for(unsigned i=0;i<n;){
    uint32_t c=p[i++];unsigned k=0;uint32_t minimum=0;
    if(c<0x80){if(!c)return 0;continue;}
    if(c>=0xc2&&c<=0xdf){c&=31;k=1;minimum=0x80;}
    else if(c>=0xe0&&c<=0xef){c&=15;k=2;minimum=0x800;}
    else if(c>=0xf0&&c<=0xf4){c&=7;k=3;minimum=0x10000;}else return 0;
    if(k>n-i)return 0;
    while(k--){if((p[i]&0xc0)!=0x80)return 0;c=(c<<6)|(p[i++]&63);}
    if(c<minimum||c>0x10ffff||(c>=0xd800&&c<=0xdfff))return 0;
  }return 1;
}
static int query(unsigned id,char out[512],unsigned *width,unsigned *expected,int mainSchema){
  const char *schema=mainSchema?"main":"scratch"; /* no caller-selected SQL identifier */
  int n=-1;
  if(id==0){*width=1;*expected=1;n=snprintf(out,512,"PRAGMA trusted_schema");}
  else if(id==1){*width=4;*expected=63;n=snprintf(out,512,"SELECT type,name,tbl_name,sql FROM %s.sqlite_schema ORDER BY type COLLATE BINARY,name COLLATE BINARY",schema);}
  else if(id<29){
    unsigned t=(id-2)/3,k=(id-2)%3;*expected=a22_table_rows[t][k];
    if(k==0){*width=7;n=snprintf(out,512,"SELECT cid,name,type,\"notnull\",dflt_value,pk,hidden FROM pragma_table_xinfo('%s','%s') ORDER BY cid",a22_tables[t],schema);}
    if(k==1){*width=8;n=snprintf(out,512,"SELECT id,seq,\"table\",\"from\",\"to\",on_update,on_delete,match FROM pragma_foreign_key_list('%s','%s') ORDER BY id,seq",a22_tables[t],schema);}
    if(k==2){*width=5;n=snprintf(out,512,"SELECT seq,name,\"unique\",origin,partial FROM pragma_index_list('%s','%s') ORDER BY seq",a22_tables[t],schema);}
  }else if(id<83){
    *width=6;*expected=a22_indexes[id-29].rows;
    n=snprintf(out,512,"SELECT seqno,cid,name,\"desc\",coll,\"key\" FROM pragma_index_xinfo('%s','%s') ORDER BY seqno",a22_indexes[id-29].name,schema);
  }else{
    *expected=1;*width=id==83?7:1;
    if(id==83)n=snprintf(out,512,"SELECT id,version,schema_identity,incarnation,next_namespace,next_publication,policy FROM %s.meta ORDER BY id",schema);
    if(id==84)n=snprintf(out,512,"PRAGMA %s.application_id",schema);
    if(id==85)n=snprintf(out,512,"PRAGMA %s.user_version",schema);
  }return n>0&&n<512;
}
static int storage(unsigned p,unsigned c,int kind){
  if(p==0||p>=84)return kind==SQLITE_INTEGER;
  if(p==1)return kind==SQLITE_TEXT||(c==3&&kind==SQLITE_NULL);
  if(p==83)return c==0||c==1||c==4||c==5?kind==SQLITE_INTEGER:kind==SQLITE_TEXT;
  if(p>=29)return c==2||c==4?kind==SQLITE_TEXT||kind==SQLITE_NULL:kind==SQLITE_INTEGER;
  switch((p-2)%3){
    case 0:return c==1||c==2?kind==SQLITE_TEXT:c==4?kind==SQLITE_TEXT||kind==SQLITE_NULL:kind==SQLITE_INTEGER;
    case 1:return c<2?kind==SQLITE_INTEGER:kind==SQLITE_TEXT;
    default:return c==1||c==3?kind==SQLITE_TEXT:kind==SQLITE_INTEGER;
  }
}
/* Project-owned statement boundary in the SAME engine and existing Reader
 * arena. This is not a new issuer or an allocator hook. The existing whole
 * engine/R39 admission still precedes production entry; implicit allocations,
 * prepare-time peaks and native overhead remain UNKNOWN. All preflight and
 * cursor statements now have one owned slot, including partial prepares. */
static void statement_observe438(Reader *s){
  if(!s->stmt)return;
  int bytes=sqlite3_stmt_status(s->stmt,SQLITE_STMTSTATUS_MEMUSED,0);
  int steps=sqlite3_stmt_status(s->stmt,SQLITE_STMTSTATUS_VM_STEP,1);
  int sorts=sqlite3_stmt_status(s->stmt,SQLITE_STMTSTATUS_SORT,1);
  if(bytes<0||steps<0||sorts<0||s->observedVmSteps>UINT64_MAX-(uint64_t)steps||
    s->observedSorts>UINT64_MAX-(uint64_t)sorts){
    s->statementMetricsUnknown=1;return;
  }
  s->statementBytes=(uint64_t)bytes;
  if(s->statementBytes>s->statementPeakBytes)s->statementPeakBytes=s->statementBytes;
  s->observedVmSteps+=(uint64_t)steps;s->observedSorts+=(uint64_t)sorts;
}
static int prepare_statement438(Reader *s,const char *sql,sqlite3_stmt **out,const char **tail){
  if(!s||!s->db||!out||*out||s->stmt||s->failed||s->preparing||s->stepping||
    s->finalizing||s->destroying||s->statementMetricsUnknown||s->preparedStatements==UINT64_MAX)
    return SQLITE_MISUSE;
  if(s->mainSchema&&r439_effect(R439_PREPARE,0,"catalogReaderA28.node.c","prepare_statement438")!=SQLITE_OK){
    s->failed=1;return SQLITE_AUTH;
  }
  s->preparing=1;s->stepResult=SQLITE_OK;
  int rc=sqlite3_prepare_v3(s->db,sql,-1,0,&s->stmt,tail);
  s->preparing=0;*out=s->stmt;
  if(s->stmt){s->preparedStatements++;statement_observe438(s);}
  return s->failed||s->statementMetricsUnknown?SQLITE_ABORT:rc;
}
static int step_statement438(Reader *s,sqlite3_stmt *statement){
  if(!s||!statement||statement!=s->stmt||s->preparing||s->stepping||
    s->finalizing||s->destroying||s->failed||s->statementMetricsUnknown)return SQLITE_MISUSE;
  if(s->mainSchema&&r439_effect(R439_STEP,0,"catalogReaderA28.node.c","step_statement438")!=SQLITE_OK){
    s->failed=1;return SQLITE_AUTH;
  }
  s->stepping=1;
  int rc=sqlite3_step(statement);
  s->stepping=0;s->stepResult=rc;statement_observe438(s);
  return s->failed||s->statementMetricsUnknown?SQLITE_ABORT:rc;
}
static int finalize_statement28(Reader *s){
  if(s->preparing||s->stepping||s->finalizing){
    s->failed=1;return SQLITE_MISUSE;
  }
  statement_observe438(s);
  sqlite3_stmt *owned=s->stmt;
  int evaluation=s->stepResult;
  s->stmt=NULL; /* Consume ownership BEFORE SQLite may invoke callbacks. */
  if(owned){
    s->finalizing=1;
    int rc=sqlite3_finalize(owned);
    s->finalizing=0;
    s->finalizeResult=rc;
    s->finalizedStatements++;
    s->statementBytes=0; /* API consumed this statement, NOT an R39 refund. */
    /* finalize destroys the statement even when it reports its last
     * evaluation error. Primary/extended forms of that error are not a
     * second cleanup failure. An unexpected return remains terminal, but
     * is NOT evidence that the detached statement is still allocated. */
    int evaluationFailed=evaluation!=SQLITE_OK&&evaluation!=SQLITE_ROW&&evaluation!=SQLITE_DONE;
    if(evaluationFailed)s->failed=1;
    int sameEvaluationError=rc==evaluation||rc==(evaluation&255)||evaluation==(rc&255);
    if(rc!=SQLITE_OK&&(!evaluationFailed||!sameEvaluationError)&&
      !s->finalizeError)s->finalizeError=rc;
    if(s->mainSchema&&r439_retire(R439_RETIRE_STATEMENT)!=SQLITE_OK){
      s->statementMetricsUnknown=1;
      if(!s->finalizeError)s->finalizeError=SQLITE_AUTH;
    }
  }
  if(s->finalizeError)s->failed=1;
  return s->finalizeError;
}
static void fail(sqlite3_context *c,Reader *s,const char *why){
  s->failed=1;
  (void)finalize_statement28(s);
  /* Preserve the operation error; cleanup reports only an unexpected
   * finalization result, never a duplicate of that evaluation error. */
  sqlite3_result_error(c,why,-1);
}
static int consistent(Reader *s){
  return s->db&&s->refs>0&&!s->statementMetricsUnknown&&
    !s->preparing&&!s->stepping&&!s->finalizing&&!s->destroying&&
    !s->failed&&!sqlite3_get_autocommit(s->db)&&sqlite3_total_changes64(s->db)==s->changes&&
    catalog_limits38_profile(s->db,0,s->mainSchema?0:1)&&
    (!s->mainSchema||r426_readonly426(s->original426,s->db));
}
/* LOCKSTEP-U2-R4: every projection is measured in this same private read
 * transaction BEFORE the caller allocates the observation arena or requests
 * a single row blob. SQLite LIMIT_LENGTH/SQL_LENGTH/SCHEMA still precede
 * this SQL. These scalar aggregates do NOT prove RESOURCE-U2-R3's internal
 * SQLite parser/pager/conversion allocation bounds. No engine-bound claim. */
static int append407(char *out,size_t cap,size_t *at,const char *format,...){
  if(*at>=cap)return 0;
  va_list args;va_start(args,format);
  int n=vsnprintf(out+*at,cap-*at,format,args);va_end(args);
  if(n<0||(size_t)n>=cap-*at)return 0;
  *at+=(size_t)n;return 1;
}
static int preflight407(Reader *s){
  uint64_t total=0,rows=0;
  for(unsigned p=0;p<86;p++){
    char base[512],sql[8192];unsigned width,expected;size_t at=0;
    if(!query(p,base,&width,&expected,s->mainSchema)||!width||width>8)return 0;
    if(p==0||p>=84){
      sqlite3_stmt *scalar=NULL;
      if(prepare_statement438(s,base,&scalar,NULL)!=SQLITE_OK||!scalar){
        if(scalar)(void)finalize_statement28(s);
        return 0;
      }
      int ok=step_statement438(s,scalar)==SQLITE_ROW&&
        sqlite3_column_type(scalar,0)==SQLITE_INTEGER;
      sqlite3_int64 value=ok?sqlite3_column_int64(scalar,0):0;
      ok=ok&&value>=-A22_SAFE&&value<=A22_SAFE&&(!p?value==0:1)&&
        step_statement438(s,scalar)==SQLITE_DONE;
      if(finalize_statement28(s)!=SQLITE_OK)ok=0;
      if(!ok||total>TOTALMAX-25)return 0;
      total+=25;rows++;continue;
    }
    if(!append407(sql,sizeof(sql),&at,"WITH p("))return 0;
    for(unsigned col=0;col<width;col++)
      if(!append407(sql,sizeof(sql),&at,"%sc%u",col?",":"",col))return 0;
    if(!append407(sql,sizeof(sql),&at,") AS (SELECT * FROM (%s) LIMIT %u) SELECT count(*),coalesce(max(",
      base,expected+1))return 0;
    /* Per-cell byte maximum, then total wire bytes, largest wire row, and
     * exact allowed storage classes/safe integers. Never return raw values. */
    if(width>1&&!append407(sql,sizeof(sql),&at,"max("))return 0;
    for(unsigned col=0;col<width;col++)
      if(!append407(sql,sizeof(sql),&at,"%sCASE typeof(c%u) WHEN 'text' THEN length(CAST(c%u AS BLOB)) WHEN 'integer' THEN 8 ELSE 0 END",
        col?",":"",col,col))return 0;
    if(width>1&&!append407(sql,sizeof(sql),&at,")"))return 0;
    if(!append407(sql,sizeof(sql),&at,"),0),coalesce(sum(%u",width*5))return 0;
    for(unsigned col=0;col<width;col++)
      if(!append407(sql,sizeof(sql),&at,"+CASE typeof(c%u) WHEN 'text' THEN length(CAST(c%u AS BLOB)) WHEN 'integer' THEN 8 ELSE 0 END",col,col))return 0;
    if(!append407(sql,sizeof(sql),&at,"),0),coalesce(max(%u",width*5))return 0;
    for(unsigned col=0;col<width;col++)
      if(!append407(sql,sizeof(sql),&at,"+CASE typeof(c%u) WHEN 'text' THEN length(CAST(c%u AS BLOB)) WHEN 'integer' THEN 8 ELSE 0 END",col,col))return 0;
    if(!append407(sql,sizeof(sql),&at,"),0),coalesce(max("))return 0;
    for(unsigned col=0;col<width;col++){
      if(!append407(sql,sizeof(sql),&at,"%s(typeof(c%u) NOT IN (",col?" OR ":"",col))return 0;
      int comma=0;
      const int kinds[]={SQLITE_NULL,SQLITE_INTEGER,SQLITE_TEXT};
      const char *names[]={"null","integer","text"};
      for(unsigned k=0;k<3;k++)if(storage(p,col,kinds[k])){
        if(!append407(sql,sizeof(sql),&at,"%s'%s'",comma?",":"",names[k]))return 0;
        comma=1;
      }
      if(!comma||!append407(sql,sizeof(sql),&at,") OR (typeof(c%u)='integer' AND c%u NOT BETWEEN -9007199254740991 AND 9007199254740991))",col,col))return 0;
    }
    if(!append407(sql,sizeof(sql),&at,"),0) FROM p"))return 0;
    sqlite3_stmt *stmt=NULL;const char *tail=NULL;
    if(prepare_statement438(s,sql,&stmt,&tail)!=SQLITE_OK||!stmt||!tail||*tail){
      if(stmt)(void)finalize_statement28(s);
      return 0;
    }
    int ok=step_statement438(s,stmt)==SQLITE_ROW;
    sqlite3_int64 v[5]={0};
    for(unsigned k=0;ok&&k<5;k++){
      ok=sqlite3_column_type(stmt,k)==SQLITE_INTEGER;
      v[k]=sqlite3_column_int64(stmt,k);if(v[k]<0)ok=0;
    }
    ok=ok&&v[0]==expected&&v[1]<=CELLMAX&&v[3]<=ROWMAX&&!v[4]&&
      step_statement438(s,stmt)==SQLITE_DONE;
    if(finalize_statement28(s)!=SQLITE_OK)ok=0;
    if(!ok||total>TOTALMAX-12||(uint64_t)v[2]>TOTALMAX-total-12||
      rows>8192-(uint64_t)expected)return 0;
    total+=12+(uint64_t)v[2];rows+=expected;
  }
  s->preflightBytes=total;s->preflightRows=rows;return 1;
}
static int inspector_authorizer421(void *,int,const char *,const char *,const char *,const char *);
static void begin(sqlite3_context *c,int argc,sqlite3_value **argv){
  (void)argc;(void)argv;Reader *s=sqlite3_user_data(c);
  if(!s->db||s->refs<=0||s->failed||s->state||sqlite3_get_autocommit(s->db)){fail(c,s,"A28_PRIVATE_READ_TRANSACTION_REQUIRED");return;}
  /* Bounds precede statement preparation/row stepping. These do not prove
   * complete SQLite heap admission; requireA22MemoryAdmission stays intact. */
  if(!catalog_limits38_profile(s->db,0,s->mainSchema?0:1)||
    (s->mainSchema&&sqlite3_db_readonly(s->db,"main")!=1)){
    fail(c,s,"A38_CATALOG_LIMIT_PROFILE_CHANGED");return;
  }
  int trusted=1,defensive=0;
  if(sqlite3_limit(s->db,SQLITE_LIMIT_LENGTH,-1)!=ROWMAX||
    sqlite3_limit(s->db,SQLITE_LIMIT_SQL_LENGTH,-1)!=ROWMAX||
    sqlite3_db_config(s->db,SQLITE_DBCONFIG_TRUSTED_SCHEMA,0,&trusted)!=SQLITE_OK||trusted||
    sqlite3_db_config(s->db,SQLITE_DBCONFIG_DEFENSIVE,1,&defensive)!=SQLITE_OK||!defensive){
    fail(c,s,"A28_ENGINE_LIMIT_READBACK");return;
  }
  /* Same private transaction, after limit readback. Exact names, definitions,
   * column ordering, actions and timing remain the comparator's responsibility. */
  if(s->mainSchema){
    /* Production direct-MAIN is distinct from qualification ATTACH. The
     * native source/whole-engine binding refuses BEFORE either allocation
     * or Scratch creation when original-role authority is unavailable. */
    int copied=r426_backup426(s->original426);
    if(copied!=SQLITE_OK){fail(c,s,"A426_ORIGINAL_AUTHORITY_OR_BACKUP_REFUSED");return;}
    s->db=r426_catalog426(s->original426);
    if(s->db==s->original426||
      sqlite3_set_authorizer(s->db,inspector_authorizer421,s)!=SQLITE_OK){
      r426_quarantine426(&backup426,SQLITE_AUTH);
      (void)r426_retire426(&backup426);
      s->db=s->original426;
      fail(c,s,"A426_SCRATCH_PROFILE_HANDOFF_REFUSED");return;
    }
  }
  sqlite3_stmt *inventory=NULL;
  const char *inventory_sql=s->mainSchema?
    "SELECT count(*),sum(type='table'),sum(type='index'),sum(type='trigger'),sum(type='view') FROM main.sqlite_schema":
    "SELECT count(*),sum(type='table'),sum(type='index'),sum(type='trigger'),sum(type='view') FROM scratch.sqlite_schema";
  if(prepare_statement438(s,inventory_sql,&inventory,NULL)!=SQLITE_OK||!inventory){
    if(inventory)(void)finalize_statement28(s);
    fail(c,s,"A34_CATALOG_INVENTORY_PREPARE");return;
  }
  int inventory_ok=step_statement438(s,inventory)==SQLITE_ROW&&sqlite3_column_int(inventory,0)==63&&
    sqlite3_column_int(inventory,1)==9&&sqlite3_column_int(inventory,2)==54&&
    sqlite3_column_int(inventory,3)==0&&sqlite3_column_int(inventory,4)==0&&step_statement438(s,inventory)==SQLITE_DONE;
  if(finalize_statement28(s)!=SQLITE_OK)inventory_ok=0;
  if(!inventory_ok){fail(c,s,"A34_EXACT_PHYSICAL_INVENTORY");return;}
  if(!preflight407(s)){fail(c,s,"A407_PREMATERIALIZATION_CATALOG_BOUND");return;}
  s->changes=sqlite3_total_changes64(s->db);s->state=1;a24sha_init(&s->hash);sqlite3_result_int(c,ROWMAX);
}
static void send_row28(sqlite3_context *c,Reader *s,unsigned length){
  if(length>ROWMAX||s->bytes>TOTALMAX-length){fail(c,s,"A28_TOTAL_OBSERVATION_BOUND");return;}
  if(s->mainSchema&&r439_effect(R439_RESULT,length,"catalogReaderA28.node.c","send_row28")!=SQLITE_OK){
    fail(c,s,"R439_ROW_RESOURCE_REFUSED");return;
  }
  s->bytes+=length;a24sha_update(&s->hash,s->row,length);
  sqlite3_result_blob(c,s->row,(int)length,SQLITE_TRANSIENT);
}
static void next(sqlite3_context *c,int argc,sqlite3_value **argv){
  (void)argc;(void)argv;Reader *s=sqlite3_user_data(c);
  if(!consistent(s)||s->state<1||s->state==4){fail(c,s,"A28_CURSOR_EXPIRED");return;}
  if(s->state==1){
    /* Frame prefix is supplied by finish() totals, not fabricated early.
     * This stream is PROJECTION+CELL body. Host prefixes exact totals only
     * after successful EOF and native digest verification. */
    s->state=2;
  }
  for(;;){
    if(s->p==86){s->state=3;sqlite3_result_null(c);return;}
    if(!s->stmt){
      s->stepResult=SQLITE_OK; /* New, unevaluated statement. */
      char sql[512];const char *tail=NULL;
      if(!query(s->p,sql,&s->width,&s->expected,s->mainSchema)||
        prepare_statement438(s,sql,&s->stmt,&tail)!=SQLITE_OK||!s->stmt||!tail||*tail||
        sqlite3_column_count(s->stmt)!=(int)s->width){fail(c,s,"A28_CATALOG_PREPARE");return;}
      s->count=0;put(s->row,s->p,4);put(s->row+4,s->width,2);put(s->row+6,0,2);put(s->row+8,s->expected,4);send_row28(c,s,12);return;
    }
    int rc=step_statement438(s,s->stmt);
    if(rc==SQLITE_DONE){
      if(s->count!=s->expected){fail(c,s,"A28_INCOMPLETE_PROJECTION");return;}
      if(finalize_statement28(s)!=SQLITE_OK||s->failed){
        fail(c,s,"A28_STATEMENT_FINALIZE");return;
      }
      s->p++;continue;
    }
    if(rc!=SQLITE_ROW||s->count>=s->expected||s->rows>=8192){fail(c,s,"A28_EXTRA_OR_INVALID_ROW");return;}
    unsigned at=0;
    for(unsigned col=0;col<s->width;col++){
      int kind=sqlite3_column_type(s->stmt,(int)col);unsigned n=0,tag=0;const unsigned char *text=NULL;sqlite3_int64 value=0;
      if(!storage(s->p,col,kind)){fail(c,s,"A28_STORAGE_CLASS");return;}
      if(kind==SQLITE_INTEGER){
        tag=1;n=8;value=sqlite3_column_int64(s->stmt,(int)col);
        if(value < -A22_SAFE||value>A22_SAFE||(s->p==0&&value!=0)){fail(c,s,"A28_UNSAFE_INTEGER_OR_TRUSTED_SCHEMA");return;}
      }else if(kind==SQLITE_TEXT){
        if(s->mainSchema&&r439_effect(R439_RESULT,0,"catalogReaderA28.node.c","column_bytes")!=SQLITE_OK){
          fail(c,s,"R439_CELL_RESOURCE_REFUSED");return;
        }
        /* No coercion from non-TEXT. Engine LENGTH and fixed native arena
         * apply before returning a value to JS. */
        int size=sqlite3_column_bytes(s->stmt,(int)col);
        if(size<0||size>CELLMAX){fail(c,s,"A28_CELL_BOUND");return;}
        n=(unsigned)size;tag=2;
      }
      if(at>ROWMAX-5||n>ROWMAX-at-5){fail(c,s,"A28_ROW_BOUND");return;}
      /* Refuse against the remaining raw-body budget before explicit
       * column_text, UTF-8 validation, native copy and result-blob creation.
       * column_bytes may itself convert/allocate inside SQLite; this is NOT
       * an engine-allocation preflight or preventive whole-engine R3 proof. */
      if(s->bytes>TOTALMAX||at>TOTALMAX-s->bytes||
        5u+n>TOTALMAX-s->bytes-at){fail(c,s,"A28_TOTAL_OBSERVATION_BOUND");return;}
      if(tag==2){
        if(s->mainSchema&&r439_effect(R439_RESULT,n,"catalogReaderA28.node.c","column_text")!=SQLITE_OK){
          fail(c,s,"R439_TEXT_RESOURCE_REFUSED");return;
        }
        text=sqlite3_column_text(s->stmt,(int)col);
        if(!text||!utf8(text,n)){fail(c,s,"A28_INVALID_UTF8");return;}
      }
      s->row[at++]=(unsigned char)tag;put(s->row+at,n,4);at+=4;
      if(tag==1)put(s->row+at,(uint64_t)value,8);else if(tag==2)memcpy(s->row+at,text,n);
      at+=n;s->cells++;
    }s->rows++;s->count++;send_row28(c,s,at);return;
  }
}
static void finish(sqlite3_context *c,int argc,sqlite3_value **argv){
  (void)argc;(void)argv;Reader *s=sqlite3_user_data(c);
  if(!consistent(s)||s->state!=3||s->stmt||s->p!=86||
    s->preparedStatements!=s->finalizedStatements||
    s->bytes!=s->preflightBytes||s->rows!=s->preflightRows){fail(c,s,"A28_INCOMPLETE_OBSERVATION");return;}
  char hash[65],receipt[256];a24sha_final(&s->hash,hash);s->state=4;
  int n=snprintf(receipt,sizeof(receipt),"{\"abi\":\"RAHAL28/ROW-BODY/1\",\"bodyBytes\":%llu,\"rows\":%llu,\"cells\":%llu,\"sha256\":\"%s\",\"projections\":86}",
    (unsigned long long)s->bytes,(unsigned long long)s->rows,(unsigned long long)s->cells,hash);
  if(n<0||n>=(int)sizeof(receipt)){fail(c,s,"A28_RECEIPT_BOUND");return;}
  if(s->mainSchema&&r439_effect(R439_RESULT,(uint64_t)n,
    "catalogReaderA28.node.c","finish_receipt")!=SQLITE_OK){fail(c,s,"R439_FINISH_RESOURCE_REFUSED");return;}
  sqlite3_result_text(c,receipt,n,SQLITE_TRANSIENT);
}
/* Only this Reader's internal statement is consumed. No transaction, VFS,
 * reservation, lease, descriptor or provider obligation is released here. */
static void cleanup28(sqlite3_context *c,int argc,sqlite3_value **argv){
  Reader *s=sqlite3_user_data(c);
  if(!s->db||s->refs<=0||s->destroying||s->finalizing){
    s->failed=1;sqlite3_result_error(c,"A28_READER_CLEANUP_UNAVAILABLE",-1);return;
  }
  if(argc!=1||sqlite3_value_type(argv[0])!=SQLITE_INTEGER||
    (sqlite3_value_int(argv[0])!=0&&sqlite3_value_int(argv[0])!=1)){
    fail(c,s,"A28_READER_CLEANUP_ARGUMENT");return;
  }
  int aborting=sqlite3_value_int(argv[0]);
  if(aborting)s->failed=1; /* Irreversible; next/finish/begin cannot resume. */
  else if(!consistent(s)||s->state!=4||s->stmt){
    fail(c,s,"A28_READER_NOT_COMPLETED");return;
  }
  if(finalize_statement28(s)!=SQLITE_OK){
    sqlite3_result_error(c,"A28_STATEMENT_FINALIZE",-1);return;
  }
  /* SQLite/profile callbacks may re-enter after the entry check. Abort
   * consumes ownership, not failure state; normal completion must still
   * satisfy the completed Reader invariant after all cleanup callbacks. */
  if(!aborting&&(!consistent(s)||s->failed||s->state!=4||s->stmt)){
    fail(c,s,"A28_READER_NOT_COMPLETED");return;
  }
  sqlite3_result_int(c,1);
}
static void destroy(void *value){
  Reader *s=value;
  if(s->refs<=0||s->destroying)return;
  if(--s->refs)return;
  s->destroying=1;s->failed=1;
  (void)finalize_statement28(s);
  if(s->stmt||s->preparing||s->stepping||s->finalizing||
    s->preparedStatements!=s->finalizedStatements)return; /* Never recycle an unretired payload. */
  r426_source_destructor426(s->original426);
  memset(s,0,sizeof(*s));atomic_flag_clear_explicit(&reader_claim405,memory_order_release);
}
/* This is a profile/readback observation, not an admission credential. */
static void profile421(sqlite3_context *c,int argc,sqlite3_value **argv){
  (void)argc;(void)argv;Reader *s=sqlite3_user_data(c);
  if(!s->mainSchema||!r426_readonly426(s->original426,s->db)||
    !catalog_limits38_profile(s->db,0,0)){
    sqlite3_result_error(c,"A421_DIRECT_READONLY_PROFILE_REQUIRED",-1);return;
  }
  sqlite3_result_int(c,1);
}
/* Do not look for a fictional catalog.sqlite-shm pathname: the production
 * backing is the Guardian's typed sealed object. Observe the actual VFS
 * handle inside this same engine/image; no pointer/FD crosses into JS. */
static void shared421(sqlite3_context *c,int argc,sqlite3_value **argv){
  (void)argc;(void)argv;Reader *s=sqlite3_user_data(c);
  sqlite3_vfs *vfs=NULL;sqlite3_file *file=NULL;
  if(!s->mainSchema||!consistent(s)||
    sqlite3_file_control(s->db,"main",SQLITE_FCNTL_VFS_POINTER,&vfs)!=SQLITE_OK||
    vfs!=&r405_vfs||
    sqlite3_file_control(s->db,"main",SQLITE_FCNTL_FILE_POINTER,&file)!=SQLITE_OK||
    !file||(file->pMethods!=&r409_vfs_methods1&&file->pMethods!=&r409_vfs_methods2&&
      file->pMethods!=&r405_vfs_methods)){
    sqlite3_result_error(c,"A421_ACTUAL_GUARDIAN_HANDLE_REQUIRED",-1);return;
  }
  R405VfsFile *f=r405_vfs_file405(file);
  if(!f||f->category||f->failed||f->shared.uncertain||f->shared.unmapping||
    (f->shared.attached&&!r420_shared_fd(f->shared.fd,&f->shared.identity))){
    sqlite3_result_error(c,"A421_SHARED_IDENTITY_UNPROVED",-1);return;
  }
  unsigned pages=0;
  for(unsigned i=0;i<R420_SHM_PAGES;i++)if(f->shared.pages[i])pages++;
  if(!f->shared.attached&&(pages||f->shared.fd>=0)){
    sqlite3_result_error(c,"A421_UNSETTLED_SHARED_CUSTODY",-1);return;
  }
  char text[512];
  const R420SharedDescriptor *d=&f->shared.identity;
  int n=snprintf(text,sizeof(text),
    "{\"kind\":\"GUARDIAN_SHM_V4\",\"attached\":%s,\"mappedPages\":%u,"
    "\"reservation\":\"%llu\",\"generation\":\"%llu\",\"inode\":\"%llu\","
    "\"mount\":\"%llu\",\"capacity\":\"%llu\",\"qualification\":false}",
    f->shared.attached?"true":"false",pages,
    (unsigned long long)d->reservation,(unsigned long long)d->generation,
    (unsigned long long)d->ino,(unsigned long long)d->mount,
    (unsigned long long)d->capacity);
  if(n<0||n>=(int)sizeof(text)){
    sqlite3_result_error(c,"A421_SHARED_RECEIPT_BOUND",-1);return;
  }
  if(s->mainSchema&&r439_effect(R439_RESULT,(uint64_t)n,
    "catalogReaderA28.node.c","shared_receipt")!=SQLITE_OK){fail(c,s,"R439_SHARED_RESOURCE_REFUSED");return;}
  sqlite3_result_text(c,text,n,SQLITE_TRANSIENT);
}
static int inspector_function421(const char *name){
  static const char *const allowed[]={"count","coalesce","max","sum","typeof","length",
    "a28_catalog_begin","a28_catalog_next","a28_catalog_finish","a28_catalog_cleanup",
    "a421_catalog_profile","a421_catalog_shared"};
  if(!name)return 0;
  for(unsigned i=0;i<sizeof(allowed)/sizeof(allowed[0]);i++){
    const unsigned char *a=(const unsigned char *)name,*b=(const unsigned char *)allowed[i];
    while(*a&&*b){
      unsigned char lower=(*a>='A'&&*a<='Z')?(unsigned char)(*a+'a'-'A'):*a;
      if(lower!=*b)break;
      a++;b++;
    }
    if(!*a&&!*b)return 1;
  }
  return 0;
}
static int inspector_read421(const char *table,const char *column,const char *database){
  if(!table||!column)return 0;
  if(database&&strcmp(database,"main"))return 0;
  if(!strcmp(table,"sqlite_master")||!strcmp(table,"sqlite_schema"))
    return !strcmp(column,"type")||!strcmp(column,"name")||!strcmp(column,"tbl_name")||
      !strcmp(column,"sql")||!strcmp(column,"rootpage");
  if(!strcmp(table,"meta")){
    static const char *const fields[]={"id","version","schema_identity","incarnation",
      "next_namespace","next_publication","policy"};
    for(unsigned i=0;i<sizeof(fields)/sizeof(fields[0]);i++)
      if(!strcmp(column,fields[i]))return 1;
    return 0;
  }
  /* Fixed metadata virtual tables, never arbitrary application payloads. */
  return !strcmp(table,"pragma_table_xinfo")||!strcmp(table,"pragma_foreign_key_list")||
    !strcmp(table,"pragma_index_list")||!strcmp(table,"pragma_index_xinfo");
}
static int inspector_authorizer421(void *context,int action,const char *a,
 const char *b,const char *database,const char *trigger){
  Reader *s=context;
  if(!s||s!=&reader_arena405||!s->db||s->destroying||s->finalizing||
    !s->mainSchema||s->refs<=0||trigger)return SQLITE_DENY;
  if(action==SQLITE_SELECT)return SQLITE_OK;
  /* A failed read must still be able to consume its retained statement and
   * roll back. It cannot resume metadata reads or begin a fresh snapshot. */
  if(s->failed)return (action==SQLITE_FUNCTION&&b&&!strcmp(b,"a28_catalog_cleanup"))||
    (action==SQLITE_TRANSACTION&&a&&!strcmp(a,"ROLLBACK"))?SQLITE_OK:SQLITE_DENY;
  if(action==SQLITE_READ)return inspector_read421(a,b,database)?SQLITE_OK:SQLITE_DENY;
  if(action==SQLITE_TRANSACTION)
    return a&&(!strcmp(a,"BEGIN")||!strcmp(a,"ROLLBACK"))?SQLITE_OK:SQLITE_DENY;
  if(action==SQLITE_FUNCTION)
    return inspector_function421(b)?SQLITE_OK:SQLITE_DENY;
  if(action==SQLITE_PRAGMA&&a){
    if(database&&strcmp(database,"main"))return SQLITE_DENY;
    if(b&&(!strcmp(a,"table_xinfo")||!strcmp(a,"foreign_key_list")||
      !strcmp(a,"index_list"))){
      for(unsigned i=0;i<sizeof(a22_tables)/sizeof(a22_tables[0]);i++)
        if(!strcmp(b,a22_tables[i]))return SQLITE_OK;
      return SQLITE_DENY;
    }
    if(b&&!strcmp(a,"index_xinfo")){
      for(unsigned i=0;i<sizeof(a22_indexes)/sizeof(a22_indexes[0]);i++)
        if(!strcmp(b,a22_indexes[i].name))return SQLITE_OK;
      return SQLITE_DENY;
    }
    if(!b)return !strcmp(a,"trusted_schema")||!strcmp(a,"mmap_size")||
      !strcmp(a,"temp_store")||!strcmp(a,"cache_size")||!strcmp(a,"query_only")||
      !strcmp(a,"application_id")||!strcmp(a,"user_version")||
      !strcmp(a,"page_size")||!strcmp(a,"page_count")?SQLITE_OK:SQLITE_DENY;
    return ((!strcmp(a,"trusted_schema")&&!strcmp(b,"OFF"))||
      (!strcmp(a,"query_only")&&!strcmp(b,"ON"))||
      (!strcmp(a,"temp_store")&&!strcmp(b,"MEMORY"))||
      (!strcmp(a,"cache_size")&&!strcmp(b,"-32"))||
      (!strcmp(a,"mmap_size")&&!strcmp(b,"0")))?SQLITE_OK:SQLITE_DENY;
  }
  /* ATTACH, DETACH, schema/data mutation, extension load and unknown routes
   * are refused at preparation, before their first SQLite effect. */
  return SQLITE_DENY;
}
__attribute__((visibility("default")))
int sqlite3_catalogreader28_init(sqlite3 *db,char **error,const sqlite3_api_routines *api){
  /* A process-resident VFS must not subsequently be rebound to another
   * SQLite API table, even one reporting equal version/source strings. */
  int bound=r407_sqlite_bind_engine(api);if(bound!=SQLITE_OK)return bound;
  if(!r415_loaded_image((const void *)sqlite3_catalogreader28_init)){
    if(error)*error=sqlite3_mprintf("A415_PINNED_LOADED_IMAGE_BACKING_UNPROVED");
    return SQLITE_AUTH;
  }
  if(sqlite3_libversion_number()!=3054000||strcmp(sqlite3_sourceid(),"2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3")){
    *error=sqlite3_mprintf("A28_EXACT_RETAINED_ENGINE_REQUIRED");return SQLITE_MISMATCH;
  }
  /* A413's memory-only anchor reaches this exact engine entry BEFORE target
   * opening. A Reader load no longer impersonates permanent VFS installation.
   * No supplier exists in the current tree: that genuine missing native
   * authentication dependency is AUTH failure, not a fabricated host. */
  const char *mainFile=sqlite3_db_filename(db,"main");
  int memoryAnchor=!mainFile||!mainFile[0];
  if(!r413_registered){
    if(!memoryAnchor){
      if(error)*error=sqlite3_mprintf("A413_MEMORY_REGISTRATION_ANCHOR_REQUIRED");
      return SQLITE_AUTH;
    }
    int installed=r413_register_guardian413(api);
    if(installed!=SQLITE_OK){
      if(error)*error=sqlite3_mprintf("A413_AUTHENTICATED_GUARDIAN_TRANSPORT_NOT_INSTALLED:%d",installed);
      return installed;
    }
    /* Registration anchor: no catalog SQL, Reader allocation, application
     * schema or connection authority. No fallible work is permitted between
     * successful registration and permanent retention of the VFS code. */
    return SQLITE_OK_LOAD_PERMANENTLY;
  }
  if(memoryAnchor)return SQLITE_MISUSE;
  sqlite3_vfs *selected=NULL;
  sqlite3_int64 mmapCeiling=0;
  if(sqlite3_file_control(db,"main",SQLITE_FCNTL_VFS_POINTER,&selected)!=SQLITE_OK||
    selected!=&r405_vfs||
    sqlite3_file_control(db,"main",SQLITE_FCNTL_MMAP_SIZE,&mmapCeiling)!=SQLITE_OK||
    mmapCeiling!=0){
    if(error)*error=sqlite3_mprintf("A413_GUARDIAN_VFS_AND_NO_MMAP_REQUIRED");
    return SQLITE_AUTH;
  }
  /* Node v26.13.0's DatabaseLimits JS mapping does NOT expose SCHEMA.
   * Assigning db.limits.schema merely creates an ordinary JS property.
   * Configure the frozen native limit on this exact engine connection before
   * preparing catalog SQL; begin() independently verifies it again. */
  /* A real read-only MAIN with the constructor's ATTACH=0 is inspected
   * directly, not by relaxing the profile and attaching a second database.
   * Legacy scratch-attachment fixtures retain their separate old profile. */
  int mainSchema=sqlite3_limit(db,SQLITE_LIMIT_ATTACHED,-1)==0;
  if(mainSchema){
    R436Grant original={0};
    if(!r436_association(db,&original)||r439_install()!=SQLITE_OK){
      if(error)*error=NULL;
      return SQLITE_AUTH;
    }
    if(!r436_grant_same(&original,&resource439.original)||
      resource439.actorStart!=r413_binding.ownerStart||
      resource439.guardian!=(uint64_t)r413_binding.guardian||
      resource439.guardianStart!=r413_binding.guardianStart){
      r439_quarantine();if(error)*error=NULL;return SQLITE_AUTH;
    }
  }
  if(mainSchema&&r439_effect(R439_READER,sizeof(Reader)+sizeof(resource439)+sizeof(resource_contract439)+
    sizeof(resource_attempted439)+sizeof(resource_busy439)+sizeof(resource_unknown439),
    "catalogReaderA28.node.c","sqlite3_catalogreader28_init")!=SQLITE_OK){
    if(error)*error=NULL;
    return SQLITE_AUTH;
  }
  if((mainSchema&&sqlite3_db_readonly(db,"main")!=1)||
    !catalog_limits38_profile(db,1,mainSchema?0:1)){
    *error=sqlite3_mprintf("A38_NATIVE_LIMIT_PROFILE_READBACK");return SQLITE_MISMATCH;
  }
  if(atomic_flag_test_and_set_explicit(&reader_claim405,memory_order_acquire))
    return SQLITE_BUSY;
  if(!r426_idle426(&backup426)){
    atomic_flag_clear_explicit(&reader_claim405,memory_order_release);
    return SQLITE_BUSY;
  }
  Reader *s=&reader_arena405;memset(s,0,sizeof(*s));s->db=db;s->original426=db;
  s->refs=1;s->mainSchema=mainSchema;
  const char *names[]={"a28_catalog_begin","a28_catalog_next","a28_catalog_finish",
    "a421_catalog_profile","a421_catalog_shared","a28_catalog_cleanup"};
  void (*functions[])(sqlite3_context*,int,sqlite3_value**)={begin,next,finish,profile421,shared421,cleanup28};
  for(unsigned i=0;i<sizeof(names)/sizeof(names[0]);i++){
    int arity=functions[i]==cleanup28?1:0;
    if(mainSchema&&r439_effect(R439_READER,0,"catalogReaderA28.node.c","sqlite3_create_function_v2")!=SQLITE_OK){
      s->failed=1;
      for(unsigned j=0;j<i;j++)
        sqlite3_create_function_v2(db,names[j],functions[j]==cleanup28?1:0,SQLITE_UTF8,0,0,0,0,0);
      destroy(s);return SQLITE_AUTH;
    }
    s->refs++;int rc=sqlite3_create_function_v2(db,names[i],arity,SQLITE_UTF8|SQLITE_DIRECTONLY,s,functions[i],0,0,destroy);
    if(rc!=SQLITE_OK){for(unsigned j=0;j<i;j++)sqlite3_create_function_v2(db,names[j],functions[j]==cleanup28?1:0,SQLITE_UTF8,0,0,0,0,0);destroy(s);return rc;}
  }
  if(mainSchema){
    int trusted=1,defensive=0,extensionEnabled=1;
    if(r439_effect(R439_PROFILE,0,"catalogReaderA28.node.c","inspector_native_profile")!=SQLITE_OK||
      sqlite3_db_config(db,SQLITE_DBCONFIG_TRUSTED_SCHEMA,0,&trusted)!=SQLITE_OK||
      trusted||sqlite3_db_config(db,SQLITE_DBCONFIG_DEFENSIVE,1,&defensive)!=SQLITE_OK||
      !defensive||
      sqlite3_db_config(db,SQLITE_DBCONFIG_ENABLE_LOAD_EXTENSION,0,&extensionEnabled)!=SQLITE_OK||
      extensionEnabled||
      sqlite3_set_authorizer(db,inspector_authorizer421,s)!=SQLITE_OK){
      /* Remove installed UDF retainers, then retire the arena. No successful
       * initializer/Reader receipt is returned after a partial installation. */
      for(unsigned i=0;i<sizeof(names)/sizeof(names[0]);i++)
        sqlite3_create_function_v2(db,names[i],functions[i]==cleanup28?1:0,SQLITE_UTF8,0,0,0,0,0);
      destroy(s);return SQLITE_AUTH;
    }
  }
  /* A VFS outlives a Database
   * connection: returning ordinary SQLITE_OK would let connection-close
   * unload the DSO while SQLite still retained pointers into it. SQLite's
   * documented permanent-load result retains this exact image for the
   * process lifetime (an R3 obligation, not free memory on Reader close).
   * No default replacement, bootstrap connection or host authority is issued.
   * No null-host registration: it poisoned future authenticated registration.
   * Reader loading is not a VFS authority handshake. Until the real native
   * host installs this non-default VFS BEFORE the target database opens,
   * SQLite cannot select it. There is no JS/SQL host setter or default fallback.
   */
  destroy(s);return SQLITE_OK_LOAD_PERMANENTLY;
}
