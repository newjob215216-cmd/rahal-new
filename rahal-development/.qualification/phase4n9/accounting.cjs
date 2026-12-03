const assert = require('node:assert/strict');
const { errorMonitor } = require('node:events');
const { gate } = require('./primitives.cjs');

function accounting(pool, record) {
  const ids = new WeakMap(), clients = new Map(), fatal = new Map(), removed = new Map();
  let serial = 0, leaseSerial = 0;
  const counts = () => ({ total: pool.totalCount, idle: pool.idleCount, waiting: pool.waitingCount });
  const acquire = client => {
    if (!ids.has(client)) {
      ids.set(client, ++serial); fatal.set(serial, gate()); removed.set(serial, gate());
      client.on(errorMonitor, error => {
        const id = ids.get(client);
        record('native-client-error-monitor', { id, pid: client.processID, code: error.code });
        if (!fatal.get(id).settled) fatal.get(id).open();
      });
    }
    const id = ids.get(client);
    clients.set(id, { id, pid: client.processID, lease: ++leaseSerial,
      membership: 'LEASED', releaseEvents: 0 });
    record('acquire', { ...clients.get(id), counts: counts() });
  };
  const release = (error, client) => {
    const entry = clients.get(ids.get(client)); assert(entry, 'unobserved release');
    entry.releaseEvents++;
    entry.membership = 'RELEASE_EVENT_NOT_HANDOFF_PROOF';
    record('release-event', { ...entry, destructive: !!error, counts: counts() });
  };
  const remove = client => {
    const entry = clients.get(ids.get(client)); assert(entry);
    entry.membership = 'REMOVED';
    record('remove-event', { ...entry, counts: counts() });
    if (!removed.get(entry.id).settled) removed.get(entry.id).open();
  };
  pool.on('acquire', acquire); pool.on('release', release); pool.on('remove', remove);
  return {
    counts,
    snapshot: () => ({ counts: counts(), publicLedger: [...clients.values()].map(e => ({ ...e })) }),
    current: () => {
      const leases = [...clients.values()].filter(e => e.membership === 'LEASED');
      assert.equal(leases.length, 1, 'single-case fixture requires one active lease');
      return { ...leases[0] };
    },
    fatal: id => { assert(fatal.has(id)); return fatal.get(id).promise; },
    removed: id => { assert(removed.has(id)); return removed.get(id).promise; },
    async borrower() {
      const client = await pool.connect();
      const result = { id: ids.get(client), pid: client.processID, before: counts() };
      try {
        result.rows = (await client.query('SELECT 42 AS fixture_borrower_probe')).rows;
        record('next-borrower-result', result);
      } catch (error) {
        record('next-borrower-failed', { ...result, code: error.code }); throw error;
      } finally { client.release(); }
      return result;
    },
  };
}
// Public subscriber fault only. Recorder above must be installed first.
function releaseFault(pool, pid, record) {
  let throws = 0, entries = 0;
  const listener = (error, client) => {
    if (client.processID !== pid) return;
    entries++;
    record('release-fault-entry', { pid, entries, destructive: !!error });
    if (throws === 0) {
      throws++;
      record('release-listener-throw-before-handoff', { pid });
      throw Error('qualification public release subscriber failure');
    }
    record('unexpected-subsequent-release-event', { pid });
  };
  pool.on('release', listener);
  return { snapshot: () => ({ throws, entries }), detachAfterEvidence() { pool.removeListener('release', listener); } };
}
module.exports = { accounting, releaseFault };
