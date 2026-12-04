// QUALIFICATION ONLY. Explicitly labeled native primitive, never a D1 probe.
// Deferred methods only: caller must obtain separate native authorization.
const assert = require('node:assert/strict');
const { serializeResponse } = require('./response.cjs');
function preparePrimitiveHolder(client, verifiedIdentity, actor) {
  assert.equal(actor.kind, 'native-primitive');
  assert.equal(verifiedIdentity.database, 'phase4n_qualification');
  assert.equal(verifiedIdentity.role, 'qualification');
  assert(Number.isInteger(verifiedIdentity.port));
  assert.equal(verifiedIdentity.address, '127.0.0.1');
  assert(/^\/tmp\/phase4n[^/]*\/data$/.test(verifiedIdentity.directory));
  assert.equal(typeof client.getTransactionStatus, 'function');
  let state = 'PREPARED', fatal = false;
  const events = [];
  // Own only this observer; never alter a pool/driver listener or private flag.
  client.on('error', () => { fatal = true; state = 'UNKNOWN'; events.push({ type: 'fatal' }); });
  async function command(text, values, expectedTag, expectedStatus) {
    try {
      const result = await client.query(text, values);
      events.push({ type: 'command-result', command: result.command, rowCount: result.rowCount, rows: result.rows });
      assert(!fatal && !Array.isArray(result));
      if (expectedTag) assert.equal(result.command, expectedTag);
      if (expectedStatus) assert.equal(client.getTransactionStatus(), expectedStatus);
      return result;
    } catch (error) {
      state = 'UNKNOWN';
      events.push({ type: 'command-failed', code: error.code ?? null });
      throw error;
    }
  }
  return {
    async beginAndInsert() {
      assert.equal(state, 'PREPARED', 'one attempt only'); state = 'VERIFYING';
      const identity = (await command(`SELECT current_database() AS database,current_user AS role,
        host(inet_server_addr()) AS address,current_setting('data_directory') AS directory,
        inet_server_port() AS port,pg_backend_pid() AS pid`)).rows[0];
      assert.equal(identity.database, verifiedIdentity.database);
      assert.equal(identity.role, verifiedIdentity.role);
      assert.equal(identity.port, verifiedIdentity.port);
      assert.equal(identity.address, verifiedIdentity.address);
      assert.equal(identity.directory, verifiedIdentity.directory);
      events.push({ type: 'identity', ...identity });
      await command('BEGIN', undefined, 'BEGIN', 'T');
      state = 'INSERT_PENDING';
      const result = await command(`INSERT INTO sync_operations
        (owner_id,operation_id,request_hash,status,response) VALUES ($1,$2,$3,'applied',$4::jsonb)
        ON CONFLICT (owner_id,operation_id) DO NOTHING RETURNING operation_id`,
      [actor.ownerId, actor.receiptId, actor.requestHash, serializeResponse(actor)], 'INSERT');
      if (fatal || result.rows.length !== 1) { state = 'UNKNOWN'; throw Error('BLOCKED: holder insertion not independently confirmed'); }
      state = 'HOLDING';
      return structuredClone({ identity, insertion: result.rows, qualificationOnly: true, actorKind: 'native-primitive' });
    },
    async finish(terminal) {
      assert.equal(state, 'HOLDING');
      assert(['COMMIT', 'ROLLBACK'].includes(terminal));
      state = 'TERMINAL_PENDING';
      await command(terminal, undefined, terminal, 'I');
      state = terminal;
      // No client.end/release, retry, fault or pool surgery; launcher must
      // separately correlate native locks/disposition before teardown.
    },
    capture() { return structuredClone({ state, events, productionReachability: 'NOT_CLAIMED' }); },
  };
}
module.exports = { preparePrimitiveHolder };
