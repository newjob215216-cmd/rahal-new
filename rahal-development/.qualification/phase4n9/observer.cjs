const assert = require('node:assert/strict');
const { PREFIX } = require('./lock-witness.cjs');

// Independent Client supplied by a future explicitly authorized private launcher.
// Never imports pg, reads application secrets or creates a cluster on import.
async function verifySession(admin, expected, witness) {
  assert.equal(expected.database, 'phase4n_qualification');
  assert(/^\/tmp\/phase4n[^/]*\/data$/.test(expected.dataDirectory));
  assert(Number.isInteger(expected.port) && expected.port > 0);
  const identity = (await admin.query(`SELECT current_database() AS database,
    current_user AS role, host(inet_server_addr()) AS address, inet_server_port() AS port,
    current_setting('data_directory') AS directory, pg_backend_pid() AS observer_pid`)).rows[0];
  assert.equal(identity.database, expected.database);
  assert.equal(identity.role, 'qualification');
  assert.equal(identity.address, '127.0.0.1');
  assert.equal(identity.port, expected.port);
  assert.equal(identity.directory, expected.dataDirectory);
  const query = (...args) => admin.query(...args);
  let armed, validationUsed = false;
  return {
    port: expected.port, identity,
    assertVerified() { assert(identity.observer_pid > 0); },
    async snapshot(pid) {
      assert(Number.isInteger(pid) && pid !== identity.observer_pid);
      const sessions = (await query(`SELECT pid,state,xact_start,backend_xid,
        wait_event_type,wait_event,query FROM pg_stat_activity
        WHERE datname=current_database() AND pid<>pg_backend_pid() ORDER BY pid`)).rows;
      const locks = (await query(`SELECT pid,locktype,mode,granted
        FROM pg_locks WHERE pid=$1 ORDER BY locktype,mode`, [pid])).rows;
      return { oldPid: pid, oldBackendAbsent: !sessions.some(s => s.pid === pid), sessions, locks };
    },
    async holdNativeLock(key) {
      assert.equal(key, 4121001);
      if (!witness) throw Error('BLOCKED: live native diagnostic feed required');
      await query('SELECT pg_advisory_lock($1::bigint)', [key]);
    },
    async armPending(pid, key) {
      assert.equal(key, 4121001);
      assert(!armed && Number.isInteger(pid) && pid > 0 && pid !== identity.observer_pid);
      const row = (await query(`SELECT a.backend_start::text AS backend_start,
        a.xact_start::text AS xact_start, d.oid::int AS database_oid,
        current_setting('log_lock_waits') AS waits,
        current_setting('log_line_prefix') AS prefix,
        current_setting('logging_collector') AS collector,
        current_setting('log_destination') AS destination,
        current_setting('lc_messages') AS language
        FROM pg_stat_activity a JOIN pg_database d ON d.oid=a.datid
        WHERE a.pid=$1 AND d.datname=current_database() AND a.usename=current_user
          AND a.xact_start IS NOT NULL`, [pid])).rows[0];
      if (!row || row.waits !== 'on' || row.prefix !== PREFIX || row.language !== 'C' ||
          row.collector !== 'off' || row.destination !== 'stderr' ||
          !row.backend_start || !row.xact_start || !Number.isInteger(row.database_oid) || row.database_oid <= 0)
        throw Error('BLOCKED: native diagnostic configuration/target not verified');
      armed = { pid, databaseOid: row.database_oid, backendStart: row.backend_start,
        transactionStart: row.xact_start, holder: identity.observer_pid };
      witness.persist({ event: 'native-readiness-arm', identity, target: armed, configuration: row });
      armed.ready = witness.arm(armed);
      return { ready: armed.ready };
    },
    async provePendingAndTerminate(pid) {
      assert(armed && pid === armed.pid && !validationUsed);
      validationUsed = true;
      // Native event is mandatory, including for callers bypassing cases.f1.
      await armed.ready;
      witness.assertHealthy();
      const snapshot = (await query(`SELECT a.pid, a.backend_start::text AS backend_start,
        a.xact_start::text AS xact_start,
        a.datid::int AS database_oid, a.state, a.wait_event_type, a.wait_event,
        l.classid::bigint AS classid, l.objid::bigint AS objid, l.objsubid,
        l.mode, l.granted, h.pid AS holder,
        ($3::int = ANY(pg_blocking_pids(a.pid))) AS blocked_by_holder
        FROM pg_stat_activity a
        JOIN pg_locks l ON l.pid=a.pid AND l.locktype='advisory'
        JOIN pg_locks h ON h.locktype=l.locktype AND h.database=l.database
          AND h.classid=l.classid AND h.objid=l.objid AND h.objsubid=l.objsubid
          AND h.pid=$3 AND h.granted AND h.mode='ExclusiveLock'
        WHERE a.pid=$1 AND a.backend_start=$2 AND a.datid=$4 AND a.xact_start=$5
          AND a.usename=current_user
          AND l.database=$4 AND l.classid=0 AND l.objid=4121001 AND l.objsubid=1
          AND l.mode='ExclusiveLock' AND NOT l.granted
          AND a.state='active' AND a.xact_start IS NOT NULL
          AND a.wait_event_type='Lock' AND a.wait_event='advisory'`,
      [pid, armed.backendStart, armed.holder, armed.databaseOid, armed.transactionStart])).rows;
      witness.persist({ event: 'native-validation', target: armed, rows: snapshot });
      witness.assertHealthy();
      const row = snapshot[0];
      if (snapshot.length !== 1 || row.pid !== pid || row.holder !== armed.holder ||
          row.database_oid !== armed.databaseOid ||
          String(row.backend_start) !== String(armed.backendStart) ||
          String(row.xact_start) !== String(armed.transactionStart) ||
          row.state !== 'active' || row.wait_event_type !== 'Lock' || row.wait_event !== 'advisory' ||
          Number(row.classid) !== 0 || Number(row.objid) !== 4121001 || row.objsubid !== 1 ||
          row.mode !== 'ExclusiveLock' || row.granted !== false || row.blocked_by_holder !== true)
        throw Object.assign(Error('BLOCKED: exact native lock validation failed; no retry'), { snapshot });
      witness.finish();
      const result = (await query('SELECT pg_terminate_backend($1) AS terminated', [pid])).rows[0];
      assert.equal(result.terminated, true);
      return { snapshot, result };
    },
    async unlockAfterEvidence(key) { await query('SELECT pg_advisory_unlock($1::bigint)', [key]); },
    async prepareMarkerTable() {
      // Private fixture table only; not an application schema/migration.
      await query('CREATE TABLE qualification_markers (marker text PRIMARY KEY)');
    },
    async marker(marker) {
      return (await query('SELECT marker FROM qualification_markers WHERE marker=$1', [marker])).rows;
    },
  };
}
module.exports = { verifySession };
