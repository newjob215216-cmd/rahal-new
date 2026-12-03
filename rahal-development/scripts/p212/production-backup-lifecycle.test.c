/* Actual private lifecycle code with inert SQLite API doubles. No DB, lease,
 * role capability, Guardian, Owner or worker is issued by this translation unit. */
#define _GNU_SOURCE
#include "../../artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c"
static unsigned checks,failed,closes,finalizes,finishes;
static int closeRC,finalizeRC,finishRC;
static int profileMismatch,limitMismatch,row,scalar;
static int firstStepRC=SQLITE_ROW,lastStepRC=SQLITE_DONE;
static unsigned copyCalls,interruptCopy,copyCase;
static int inert_close(sqlite3 *p){(void)p;closes++;return closeRC;}
static int inert_finalize(sqlite3_stmt *p){(void)p;finalizes++;return finalizeRC;}
static int inert_finish(sqlite3_backup *p){(void)p;finishes++;return finishRC;}
static sqlite3_api_routines inert_api;
static unsigned char source_byte,destination_byte,statement_byte,backup_byte;
static int inert_limit(sqlite3 *db,int id,int value){
 (void)db;(void)value;
 for(unsigned i=0;i<sizeof(catalog_limits38)/sizeof(catalog_limits38[0]);i++)
  if(catalog_limits38[i].id==id){
   int expected=id==SQLITE_LIMIT_ATTACHED?0:catalog_limits38[i].maximum;
   return expected-(limitMismatch?1:0);
  }
 return -1;
}
static int inert_readonly(sqlite3 *db,const char *schema){(void)db;(void)schema;return 1;}
static int inert_control(sqlite3 *db,const char *schema,int op,void *out){
 (void)db;(void)schema;
 if(op==SQLITE_FCNTL_VFS_POINTER){*(sqlite3_vfs **)out=&r405_vfs;return SQLITE_OK;}
 if(op==SQLITE_FCNTL_MMAP_SIZE){*(sqlite3_int64 *)out=0;return SQLITE_OK;}
 return SQLITE_NOTFOUND;
}
static int inert_config(sqlite3 *db,int op,...){
 (void)db;va_list a;va_start(a,op);(void)va_arg(a,int);int *out=va_arg(a,int *);va_end(a);
 *out=op==SQLITE_DBCONFIG_DEFENSIVE?1:0;return SQLITE_OK;
}
static int inert_prepare(sqlite3 *db,const char *sql,int bytes,unsigned flags,
 sqlite3_stmt **out,const char **tail){
 (void)db;(void)bytes;(void)flags;*out=(sqlite3_stmt *)&statement_byte;
 *tail=sql+strlen(sql);row=0;
 scalar=strstr(sql,"temp_store")?2:strstr(sql,"cache_size")?-32:0;
 if(profileMismatch)scalar++;
 return SQLITE_OK;
}
static int inert_step(sqlite3_stmt *p){(void)p;return row++?lastStepRC:firstStepRC;}
static int inert_interrupted(sqlite3 *p){(void)p;return interruptCopy!=0;}
static int inert_backup_step(sqlite3_backup *p,int pages){
 (void)p;if(pages!=32)abort();copyCalls++;
 if(copyCase==1)return SQLITE_BUSY;
 if(copyCase==2)return SQLITE_LOCKED;
 if(copyCase==3)interruptCopy=1;
 if(copyCase==4||copyCalls==1)return SQLITE_OK;
 return SQLITE_DONE;
}
static int inert_pages(sqlite3_backup *p){(void)p;return copyCase==5?-1:64;}
static int inert_remaining(sqlite3_backup *p){
 (void)p;return copyCase==4||copyCalls==1?32:0;
}
static int inert_columns(sqlite3_stmt *p){(void)p;return 1;}
static int inert_type(sqlite3_stmt *p,int col){(void)p;(void)col;return SQLITE_INTEGER;}
static sqlite3_int64 inert_column(sqlite3_stmt *p,int col){(void)p;(void)col;return scalar;}
#define CHECK(x) do{checks++;if(!(x)){failed++;fprintf(stderr,"line %d: %s\n",__LINE__,#x);}}while(0)
int main(void){
 inert_api.close=inert_close;inert_api.finalize=inert_finalize;inert_api.backup_finish=inert_finish;
 inert_api.limit=inert_limit;inert_api.db_readonly=inert_readonly;inert_api.file_control=inert_control;
 inert_api.db_config=inert_config;inert_api.prepare_v3=inert_prepare;inert_api.step=inert_step;
 inert_api.column_count=inert_columns;inert_api.column_type=inert_type;inert_api.column_int64=inert_column;
 sqlite3_api=&inert_api;
 R426Authority original={.role=R426_ORIGINAL,.epoch=8,.namespaceId=9,.namespaceGeneration=10,
  .generation=11,.reservation=12,.object=13,.sourceToken=14,.engine=&inert_api,.checkpoint={1},
  .topology={{.device=1,.inode=2,.mount=3,.bytes=4096,.present=1,.known=1},
   {.device=1,.inode=4,.mount=3,.bytes=4096,.present=1,.known=1},
   {.device=1,.inode=5,.mount=3,.bytes=4096,.present=1,.known=1}}};
 R426Authority scratch={.role=R426_SCRATCH,.epoch=8,.namespaceId=15,.namespaceGeneration=16,
  .generation=17,.reservation=18,.object=19,.sourceToken=20,.engine=&inert_api};
 CHECK(r426_pair426(&original,&scratch,&inert_api));
 CHECK(r426_source_same426(&original,&original));
 for(unsigned i=0;i<3;i++){
  R426Authority replaced=original;replaced.topology[i].inode++;
  CHECK(!r426_source_same426(&original,&replaced));
  replaced=original;replaced.topology[i].device++;
  CHECK(!r426_source_same426(&original,&replaced));
  replaced=original;replaced.topology[i].known=0;
  CHECK(!r426_source_same426(&original,&replaced));
 }
 R426Authority changed=scratch;
 changed.epoch++;CHECK(!r426_pair426(&original,&changed,&inert_api));
 changed=scratch;changed.role=R426_ORIGINAL;CHECK(!r426_pair426(&original,&changed,&inert_api));
 changed=scratch;changed.namespaceId=original.namespaceId;CHECK(!r426_pair426(&original,&changed,&inert_api));
 changed=scratch;changed.engine=NULL;CHECK(!r426_pair426(&original,&changed,&inert_api));
 changed=scratch;changed.reservation++;CHECK(!r426_target_same426(&scratch,&changed));
 changed=scratch;changed.sourceToken++;CHECK(!r426_target_same426(&scratch,&changed));
 changed=scratch;changed.namespaceGeneration++;CHECK(!r426_target_same426(&scratch,&changed));
 changed=original;changed.checkpoint[1]=1;CHECK(!r426_source_same426(&original,&changed));
 /* Explicit authenticated absence differs from unknown and from appearance. */
 changed=original;changed.topology[1]=(R426Part){.known=1};
 CHECK(r426_pair426(&changed,&scratch,&inert_api));
 CHECK(!r426_source_same426(&original,&changed));
 R426Backup state={0};CHECK(r426_idle426(&state));
 CHECK(r426_backup426((sqlite3 *)&source_byte)==SQLITE_AUTH);
 CHECK(!closes&&!finishes&&!finalizes&&r426_idle426(&backup426));
 CHECK(r426_profile426(&state,(sqlite3 *)&source_byte,0,1)==SQLITE_OK);
 profileMismatch=1;
 CHECK(r426_profile426(&state,(sqlite3 *)&source_byte,0,1)==SQLITE_MISMATCH);
 profileMismatch=0;limitMismatch=1;
 CHECK(r426_profile426(&state,(sqlite3 *)&source_byte,0,1)==SQLITE_MISMATCH);
 limitMismatch=0;closes=finalizes=finishes=0;
 /* Original/source capability refused before any SQLite allocation or open. */
 const int faults[]={SQLITE_ABORT,SQLITE_INTERRUPT,SQLITE_FULL,SQLITE_IOERR_WRITE,
  SQLITE_IOERR_SHORT_READ,SQLITE_CORRUPT,SQLITE_AUTH,SQLITE_MISMATCH,SQLITE_BUSY,SQLITE_LOCKED};
 for(unsigned i=0;i<sizeof(faults)/sizeof(faults[0]);i++){
  state=(R426Backup){.phase=R426_COPYING,.sourceBorrowed=1};
  r426_quarantine426(&state,faults[i]);
  CHECK(state.phase==R426_RETAINED&&state.primary==faults[i]);
  CHECK(!r426_idle426(&state)&&!r426_terminal426(&state));
 }
 /* Independent cleanup still runs after statement/finish/close failures. */
 state=(R426Backup){.phase=R426_COPYING,.sourceBorrowed=1,
  .destination=(sqlite3 *)&destination_byte,.statement=(sqlite3_stmt *)&statement_byte,
  .backup=(sqlite3_backup *)&backup_byte};
 finalizeRC=SQLITE_ERROR;finishRC=SQLITE_IOERR_WRITE;closeRC=SQLITE_BUSY;
 CHECK(r426_retire426(&state)==SQLITE_ERROR);
 CHECK(finalizes==1&&finishes==1&&closes==1);
 CHECK(!state.statement&&!state.backup&&state.destination==(sqlite3 *)&destination_byte);
 CHECK(state.statementUncertain&&state.destinationCloseUnknown&&state.sourceCloseUnknown);
 CHECK(state.phase==R426_RETAINED&&!r426_terminal426(&state));
 CHECK(r426_retire426(&state)==SQLITE_ERROR);
 CHECK(finalizes==1&&finishes==1&&closes==1); /* no ambiguous close retry */
 state=(R426Backup){.phase=R426_OPEN,.sourceBorrowed=1,.primary=SQLITE_FULL,
  .destination=(sqlite3 *)&destination_byte};
 closeRC=SQLITE_IOERR_CLOSE;
 CHECK(r426_retire426(&state)==SQLITE_FULL); /* preserve primary ENOSPC */
 CHECK(state.destinationCloseUnknown&&!r426_idle426(&state));
 /* Local clean close NEVER produces all-holder release/reuse. */
 state=(R426Backup){.phase=R426_READING,.sourceBorrowed=1,
  .destination=(sqlite3 *)&destination_byte,.copyDone=1,.backupFinished=1};
 closeRC=SQLITE_OK;finalizeRC=finishRC=SQLITE_OK;
 CHECK(r426_retire426(&state)==SQLITE_OK);
 CHECK(!state.destination&&state.sourceCloseUnknown&&state.phase==R426_RETAINED);
 CHECK(!r426_terminal426(&state)&&!r426_idle426(&state));
 /* Actual source-destructor path retains owner/worker-death ambiguity. */
 backup426=state;backup426.source=(sqlite3 *)&source_byte;
 r426_source_destructor426((sqlite3 *)&source_byte);
 CHECK(!backup426.source&&backup426.sourceCloseUnknown&&backup426.phase==R426_RETAINED);
 CHECK(!r426_idle426(&backup426));
 inert_api.is_interrupted=inert_interrupted;inert_api.backup_step=inert_backup_step;
 inert_api.backup_pagecount=inert_pages;inert_api.backup_remaining=inert_remaining;
 R426Backup copying={.phase=R426_COPYING,.source=(sqlite3 *)&source_byte,
  .destination=(sqlite3 *)&destination_byte,.backup=(sqlite3_backup *)&backup_byte};
 copying.original.topology[0].bytes=32768;
 state=copying;copyCalls=0;CHECK(r426_copy_steps426(&state)==SQLITE_DONE);
 CHECK(copyCalls==2&&state.steps==2&&state.remaining==0&&state.pageCount==64);
 for(unsigned fault=1;fault<=5;fault++){
  copyCase=fault;copyCalls=interruptCopy=0;state=copying;
  int rc=r426_copy_steps426(&state);
  CHECK(rc==(fault==1?SQLITE_BUSY:fault==2?SQLITE_LOCKED:
    fault==3?SQLITE_INTERRUPT:SQLITE_ABORT));
  CHECK(copyCalls==(fault==4?2:1));
  CHECK(state.backup==(sqlite3_backup *)&backup_byte);
 }
 copyCase=0;copyCalls=0;interruptCopy=1;state=copying;
 CHECK(r426_copy_steps426(&state)==SQLITE_INTERRUPT&&!copyCalls);
 interruptCopy=0;state=copying;
 state.original.topology[0].bytes=UINT64_MAX;
 state.original.topology[1].present=1;state.original.topology[1].bytes=1;
 CHECK(r426_copy_steps426(&state)==SQLITE_TOOBIG&&!copyCalls);
 state=copying;state.original.topology[0].bytes=512;
 CHECK(r426_copy_steps426(&state)==SQLITE_ABORT&&copyCalls==1);
 inert_api.is_interrupted=NULL;copyCalls=0;state=copying;
 CHECK(r426_copy_steps426(&state)==SQLITE_MISUSE&&!copyCalls);
 /* Preserve actual SQLite failure classes, not generic profile mismatch. */
 firstStepRC=SQLITE_BUSY;state=(R426Backup){0};finalizeRC=SQLITE_OK;
 CHECK(r426_scalar426(&state,(sqlite3 *)&source_byte,"PRAGMA trusted_schema",0)==SQLITE_BUSY);
 firstStepRC=SQLITE_ROW;lastStepRC=SQLITE_LOCKED;state=(R426Backup){0};
 CHECK(r426_scalar426(&state,(sqlite3 *)&source_byte,"PRAGMA trusted_schema",0)==SQLITE_LOCKED);
 lastStepRC=SQLITE_DONE;
 printf("{\"checks\":%u,\"failed\":%u,\"scope\":\"INERT_SQLITE_API_AND_NATIVE_PREDICATES\",\"sqliteOpens\":0,\"qualification\":false}\n",checks,failed);
 return failed?1:0;
}
