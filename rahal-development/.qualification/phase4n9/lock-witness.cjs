// Disposable PostgreSQL stderr adapter. The caller supplies the private server's
// live readable stream BEFORE any target operation; never replay a historical log.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const PREFIX = 'N14:%p ';
function lockWitness(stream, evidencePath, deadlineMs, clock = { set: setTimeout, clear: clearTimeout }) {
  assert(stream && stream.readable && !stream.readableEnded && !stream.destroyed);
  assert(Number.isInteger(deadlineMs) && deadlineMs > 0 && deadlineMs <= 60000);
  const fd = fs.openSync(evidencePath, 'wx');
  let buffer = '', target, resolve, reject, used = false, closed = false, failure, timer;
  const persist = row => { fs.writeSync(fd, JSON.stringify(row) + '\n'); fs.fsyncSync(fd); };
  const fail = reason => {
    failure ||= Error(`BLOCKED: ${reason}`);
    if (reject) reject(failure);
  };
  const line = raw => {
    persist({ event: 'native-diagnostic-raw', raw });
    if (!raw.includes('still waiting for') || !raw.includes('advisory lock')) return;
    const match = /^N14:(\d+) LOG:  process (\d+) still waiting for ExclusiveLock on advisory lock \[(\d+),(\d+),(\d+),(\d+)\] after \d+\.\d{3} ms$/.exec(raw);
    if (!match || match[1] !== match[2]) return fail('malformed lock-wait diagnostic');
    if (!target || used || failure) return;
    const [, pid, , database, classid, objid, objsubid] = match;
    if (+pid !== target.pid || +database !== target.databaseOid ||
        +classid !== 0 || +objid !== 4121001 || +objsubid !== 1) return;
    used = true;
    persist({ event: 'native-readiness', target, raw });
    resolve({ raw, target });
  };
  const data = chunk => {
    try {
      persist({ event: 'native-diagnostic-bytes', base64: Buffer.from(chunk).toString('base64') });
      buffer += chunk.toString('utf8');
      if (buffer.length > 1048576) throw Error('diagnostic buffer limit');
      let end;
      while ((end = buffer.indexOf('\n')) >= 0) {
        const raw = buffer.slice(0, end); buffer = buffer.slice(end + 1); line(raw);
      }
    } catch (error) { fail(`diagnostic persistence/parse failure: ${error.message}`); }
  };
  const broken = () => fail('diagnostic feed failed or ended');
  stream.on('data', data); stream.on('error', broken);
  stream.on('end', broken); stream.on('close', broken);
  return {
    arm(identity) {
      assert(!target && !closed, 'one readiness arm per fixture');
      target = Object.freeze({ ...identity });
      const ready = new Promise((yes, no) => { resolve = yes; reject = no; });
      ready.catch(() => {}); // The owner still receives the original rejection.
      timer = clock.set(() => fail('readiness deadline expired'), deadlineMs);
      if (failure) reject(failure);
      return ready;
    },
    assertHealthy() { if (failure) throw failure; assert(!closed); },
    persist(row) {
      try { persist(row); } catch (error) {
        fail(`diagnostic persistence failure: ${error.message}`); throw failure;
      }
    },
    finish() { clock.clear(timer); },
    closeAfterEvidence() {
      if (closed) return;
      fail('diagnostic feed closed'); clock.clear(timer); closed = true;
      stream.removeListener('data', data); stream.removeListener('error', broken);
      stream.removeListener('end', broken); stream.removeListener('close', broken);
      fs.closeSync(fd);
    },
  };
}
module.exports = { lockWitness, PREFIX };
