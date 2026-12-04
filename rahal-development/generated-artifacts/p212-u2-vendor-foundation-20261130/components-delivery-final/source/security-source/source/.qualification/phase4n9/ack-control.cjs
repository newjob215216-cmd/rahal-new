const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { gate } = require('./primitives.cjs');

// One command, one connection, one completion suffix, one decision. No timers.
class AckControl {
  constructor({ command, pid, record }) {
    assert(['BEGIN', 'COMMIT', 'ROLLBACK'].includes(command));
    assert(Number.isInteger(pid) && pid > 0);
    Object.assign(this, { command, pid, record, frames: [], state: 'ARMED' });
    this.held = gate();
  }
  frontend(pid, sql) {
    if (pid !== this.pid) return;
    if (this.state === 'ARMED' && sql.trim().toUpperCase() === this.command) {
      this.state = 'AWAITING_COMPLETION';
      this.record('target-command-forwarding', { pid, command: this.command });
    } else if (['AWAITING_COMPLETION', 'HOLDING', 'HELD'].includes(this.state)) {
      throw Error('unexpected command while target completion unresolved');
    }
  }
  backend(pid, frame) {
    if (pid !== this.pid) return false;
    const type = String.fromCharCode(frame[0]);
    if (this.state === 'AWAITING_COMPLETION' && ['C', 'E'].includes(type)) {
      this.state = 'HOLDING';
    }
    if (this.state !== 'HOLDING') return false;
    assert(this.frames.reduce((n, f) => n + f.length, frame.length) <= 65536,
      'completion suffix exceeds qualification buffer bound');
    this.frames.push(Buffer.from(frame));
    this.record('ack-withheld', { pid, type, bytes: frame.length,
      sha256: createHash('sha256').update(frame).digest('hex') });
    if (type === 'Z') {
      this.state = 'HELD'; this.held.open({ pid, command: this.command });
    }
    return true;
  }
  release(send) {
    assert.equal(this.state, 'HELD');
    this.state = 'DELIVERING';
    for (const frame of this.frames) send(frame);
    this.frames = []; this.state = 'DELIVERED';
    this.record('ack-forwarded-not-client-confirmed', { pid: this.pid, command: this.command });
  }
  dropAndDisconnect(disconnect) {
    assert.equal(this.state, 'HELD');
    this.frames = []; this.state = 'DROPPED';
    this.record('ack-dropped', { pid: this.pid, command: this.command });
    disconnect();
  }
}
module.exports = { AckControl };
