// Disposable fixture only. Importing this module performs no native work.
const assert = require('node:assert/strict');
function gate() {
  let resolve, settled = false;
  const promise = new Promise(r => { resolve = r; });
  return { promise, get settled() { return settled; }, open(value) {
    assert(!settled, 'fixture gate already opened'); settled = true; resolve(value);
  }};
}
function journal() {
  const entries = [];
  return { entries, record(event, data = {}) {
    const row = { ...data, event, sequence: entries.length + 1,
      monotonicNs: process.hrtime.bigint().toString() };
    entries.push(row); return row;
  }};
}
// Framing self-checks may feed in-memory bytes; this never opens a connection.
function frameParser(consume) {
  let pending = Buffer.alloc(0);
  return bytes => {
    pending = Buffer.concat([pending, bytes]);
    while (pending.length >= 5) {
      const size = pending.readUInt32BE(1);
      assert(size >= 4 && size <= 16 * 1024 * 1024, 'invalid/oversized frame');
      if (pending.length < size + 1) return;
      const frame = Buffer.from(pending.subarray(0, size + 1));
      pending = pending.subarray(size + 1); consume(frame);
    }
  };
}
module.exports = { gate, journal, frameParser };
