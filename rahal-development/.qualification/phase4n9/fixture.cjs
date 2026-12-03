// Composition API only. No native work on import and no campaign CLI.
const assert = require('node:assert/strict');
const { journal } = require('./primitives.cjs');
const { verifySession } = require('./observer.cjs');
const { openRelay } = require('./relay.cjs');
const { accounting } = require('./accounting.cjs');
const cases = require('./cases.cjs');

async function prepareTransport(admin, expectedPrivateIdentity, nativeWitness) {
  const log = journal();
  const observer = await verifySession(admin, expectedPrivateIdentity, nativeWitness);
  const relay = await openRelay(observer, log.record);
  let attached = false;
  return {
    relay, observer, log,
    // Future launcher loads the actual production binding only AFTER setting its
    // private whitelist child environment. No workspace variables are modified.
    attach(binding) {
      assert(!attached, 'one binding per private fixture'); attached = true;
      const expectedUrl = `postgresql://qualification@127.0.0.1:${relay.port}/phase4n_qualification`;
      assert.equal(binding.pool.options.connectionString, expectedUrl,
        'binding must use only this verified private relay');
      assert.equal(typeof binding.run, 'function'); assert.equal(typeof binding.sql, 'function');
      assert.equal(binding.pool.totalCount, 0, 'attach observers before first checkout');
      const account = accounting(binding.pool, log.record);
      const context = { ...binding, account, observer, relay, record: log.record };
      let started = false;
      const once = async (fn, options) => {
        assert(!started, 'one case per fixture; no retry'); started = true;
        try { return await fn(context, options); }
        catch (error) {
          log.record('fixture-case-stop', { message: error.message,
            snapshot: error.snapshot, ledger: account.snapshot() });
          throw error;
        }
      };
      return {
        f1: key => once(cases.f1, key),
        ack: options => once(cases.ackCase, options),
        releaseBeforeHandoff: options => once(cases.beforeRelease, options),
        capture: () => ({ events: [...log.entries], accounting: account.snapshot(),
          transactionCounts: relay.commandCounts() }),
      };
    },
  };
}
module.exports = { prepareTransport };
