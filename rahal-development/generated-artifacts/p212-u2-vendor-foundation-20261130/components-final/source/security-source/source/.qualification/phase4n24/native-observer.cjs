// QUALIFICATION ONLY. Deferred read-only methods; no connection/runtime import.
const assert = require('node:assert/strict');
const { verifySession } = require('../phase4n9/observer.cjs');
async function attachObserver(admin, expected) {
  // Existing exact loopback/private database/data_directory verification first.
  const verified = await verifySession(admin, expected);
  verified.assertVerified();
  const query = (text, values) => admin.query(text, values);
  return {
    identity: verified.identity,
    async runtime() {
      return (await query(`SELECT version(), current_setting('server_version_num') AS version_number,
        current_setting('transaction_isolation') AS isolation, current_database() AS database,
        current_user AS role, pg_backend_pid() AS observer_pid`)).rows;
    },
    async constraints() {
      const constraints = (await query(`SELECT c.conname, c.contype,
        c.conrelid::regclass::text AS relation, c.confrelid::regclass::text AS parent,
        pg_get_constraintdef(c.oid) AS definition, c.convalidated
        FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace
        WHERE n.nspname='public' ORDER BY relation,c.conname`)).rows;
      const indexes = (await query(`SELECT tablename,indexname,indexdef FROM pg_indexes
        WHERE schemaname='public' ORDER BY tablename,indexname`)).rows;
      const columns = (await query(`SELECT table_name,column_name,data_type,is_nullable
        FROM information_schema.columns WHERE table_schema='public'
        ORDER BY table_name,ordinal_position`)).rows;
      return { constraints, indexes, columns, interpretation: 'runtime metadata, not behavioral qualification' };
    },
    async waitGraph(pids) {
      assert(Array.isArray(pids) && pids.length > 0 && pids.every(p => Number.isInteger(p) && p > 0));
      const sessions = (await query(`SELECT pid,backend_start::text,xact_start::text,state,
        backend_xid::text,wait_event_type,wait_event,pg_blocking_pids(pid) AS blockers
        FROM pg_stat_activity WHERE datname=current_database() AND pid=ANY($1::int[])`, [pids])).rows;
      const locks = (await query(`SELECT pid,locktype,mode,granted,database,relation,
        page,tuple,virtualxid,transactionid::text,classid,objid,objsubid
        FROM pg_locks WHERE pid=ANY($1::int[]) ORDER BY pid,locktype,mode`, [pids])).rows;
      return { sessions, locks, provesExecutorAdmission: false };
    },
    async ownerAccounting(ownerId) {
      assert(typeof ownerId === 'string' && ownerId.startsWith('qualification-'));
      const receipts = (await query(`SELECT to_jsonb(s) AS row FROM sync_operations s
        WHERE owner_id=$1 ORDER BY operation_id`, [ownerId])).rows;
      const owners = (await query(`SELECT to_jsonb(s) AS row FROM sync_owner_state s WHERE owner_id=$1`, [ownerId])).rows;
      const motorcycles = (await query(`SELECT to_jsonb(m) AS row FROM motorcycles m WHERE owner_id=$1 ORDER BY id`, [ownerId])).rows;
      return { receipts, owners, motorcycles };
    },
    snapshot: verified.snapshot,
  };
}
module.exports = { attachObserver };
