// In-memory fixture checks only: no pg import, sockets, subprocess or production.
const assert = require('node:assert/strict');
const { EventEmitter, errorMonitor } = require('node:events');
const { frameParser, journal, gate } = require('./primitives.cjs');
const { AckControl } = require('./ack-control.cjs');
const { accounting, releaseFault } = require('./accounting.cjs');
function frame(type, body) {
  const data = Buffer.from(body), result = Buffer.alloc(5 + data.length);
  result[0] = type.charCodeAt(0); result.writeUInt32BE(4 + data.length, 1);
  data.copy(result, 5); return result;
}
const c = frame('C', 'COMMIT\0'), z = frame('Z', 'I');
const seen = [], parse = frameParser(f => seen.push(f));
const joined = Buffer.concat([c, z]);
for (const b of joined) parse(Buffer.from([b]));
assert.deepEqual(seen, [c, z]);
const log = journal(), ack = new AckControl({ command: 'COMMIT', pid: 7, record: log.record });
ack.frontend(7, 'COMMIT'); assert(ack.backend(7, c)); assert(ack.backend(7, z));
assert.equal(ack.state, 'HELD'); const sent = [];
ack.release(f => sent.push(f)); assert.deepEqual(sent, [c, z]);
assert.throws(() => ack.release(() => {}));
const dropped = new AckControl({ command: 'ROLLBACK', pid: 8, record: log.record });
dropped.frontend(8, 'ROLLBACK'); dropped.backend(8, frame('C', 'ROLLBACK\0')); dropped.backend(8, z);
let cuts = 0; dropped.dropAndDisconnect(() => cuts++); assert.equal(cuts, 1);
assert.throws(() => dropped.dropAndDisconnect(() => cuts++));
const g = gate(); g.open(); assert.throws(() => g.open());
const pool = new EventEmitter(); Object.assign(pool, { totalCount: 1, idleCount: 0, waitingCount: 0 });
const client = new EventEmitter(); client.processID = 9;
const ledger = accounting(pool, log.record); pool.emit('acquire', client);
assert.equal(client.listenerCount('error'), 0); assert.equal(client.listenerCount(errorMonitor), 1);
const fault = releaseFault(pool, 9, log.record);
assert.throws(() => pool.emit('release', true, client), /subscriber/);
assert.deepEqual(fault.snapshot(), { throws: 1, entries: 1 });
assert.equal(ledger.snapshot().publicLedger[0].membership, 'RELEASE_EVENT_NOT_HANDOFF_PROOF');
assert(log.entries.find(e => e.event === 'release-event').sequence <
  log.entries.find(e => e.event === 'release-listener-throw-before-handoff').sequence);
console.log('Fixture self-check PASS: framing, ACK byte identity/one-shot controls, gates, public ledger and subscriber injection. No native evidence.');
