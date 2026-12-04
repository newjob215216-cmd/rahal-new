/* Same-engine, same private connection cleanup policy. No new opener.
 * In the retained SQLite sqlite3PagerClose, NO_CKPT_ON_CLOSE passes a NULL
 * buffer to sqlite3WalClose; its checkpoint/delete branch cannot execute.
 * Only the early Guardian may subsequently unlink registered sidecars. */
static void scratch_close_policy30(sqlite3_context *context,int argc,sqlite3_value **argv){
  (void)argc;(void)argv;
  sqlite3 *db=sqlite3_context_db_handle(context);int set=-1,readback=-1;
  if(sqlite3_db_config(db,SQLITE_DBCONFIG_NO_CKPT_ON_CLOSE,1,&set)!=SQLITE_OK||set!=1||
    sqlite3_db_config(db,SQLITE_DBCONFIG_NO_CKPT_ON_CLOSE,-1,&readback)!=SQLITE_OK||readback!=1){
    sqlite3_result_error(context,"A30_CLOSE_CHECKPOINT_POLICY_REFUSED",-1);return;
  }
  sqlite3_result_int(context,1);
}
