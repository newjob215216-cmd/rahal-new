// QUALIFICATION ONLY. Reuses public passive accounting, never releaseFault.
const assert = require('node:assert/strict');
const { accounting } = require('../phase4n9/accounting.cjs');
function attachPoolAccounting(pool, verifiedRelayPort, record) {
  assert(Number.isInteger(verifiedRelayPort) && verifiedRelayPort > 0);
  assert(pool.options.connectionString ===
    `postgresql://qualification@127.0.0.1:${verifiedRelayPort}/phase4n_qualification`,
  'pool must use verified private relay');
  assert.equal(pool.totalCount, 0, 'observers must attach before first checkout');
  assert.equal(typeof record, 'function');
  return accounting(pool, record);
}
module.exports = { attachPoolAccounting };
