const assert = require('node:assert/strict');
const net = require('node:net');
const { frameParser } = require('./primitives.cjs');
const { AckControl } = require('./ack-control.cjs');

// Caller must supply a verified disposable-session capability; never auto-start.
async function openRelay(session, record) {
  session.assertVerified();
  const peers = new Map(), identities = new Map(), counts = new Map();
  let serial = 0, active;
  const server = net.createServer(front => {
    const id = ++serial;
    const back = net.connect({ host: '127.0.0.1', port: session.port });
    const peer = { id, front, back, pid: null, lastSql: null };
    peers.set(id, peer);
    const fail = error => {
      record('relay-failure', { id, message: error.message });
      front.destroy(); back.destroy();
    };
    front.on('error', fail); back.on('error', fail);
    front.on('end', () => back.end()); back.on('end', () => front.end());
    front.on('close', () => {
      record('native-socket-close', { id, pid: peer.pid, side: 'front' });
      back.destroy(); peers.delete(id);
    });
    back.on('close', () => {
      record('native-socket-close', { id, pid: peer.pid, side: 'back' });
      front.destroy();
    });
    const incoming = frameParser(frame => {
      const type = String.fromCharCode(frame[0]);
      if (type === 'Q' || type === 'P') {
        const offset = type === 'Q' ? 5 : frame.indexOf(0, 5) + 1;
        assert(offset >= 5);
        peer.lastSql = frame.toString('utf8', offset, frame.indexOf(0, offset));
        const totals = counts.get(peer.pid) || { statements: 0, BEGIN: 0, COMMIT: 0, ROLLBACK: 0 };
        totals.statements++;
        const command = peer.lastSql.trim().toUpperCase();
        if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(command)) totals[command]++;
        counts.set(peer.pid, totals);
        record('frontend-command', { id, pid: peer.pid, type, sql: peer.lastSql });
        active?.frontend(peer.pid, peer.lastSql);
      }
      back.write(frame);
    });
    let startup = Buffer.alloc(0), ready = false;
    front.on('data', bytes => {
      try {
        if (ready) return incoming(bytes);
        startup = Buffer.concat([startup, bytes]);
        if (startup.length < 4) return;
        const size = startup.readUInt32BE(0);
        assert(size >= 8 && size <= 65536, 'invalid startup');
        if (startup.length < size) return;
        assert.equal(startup.readUInt32BE(4), 196608, 'only plain private PostgreSQL protocol supported');
        back.write(startup.subarray(0, size)); ready = true;
        if (startup.length > size) incoming(startup.subarray(size));
        startup = Buffer.alloc(0);
      } catch (e) { fail(e); }
    });
    const outgoing = frameParser(frame => {
      const type = String.fromCharCode(frame[0]);
      if (type === 'K') {
        peer.pid = frame.readUInt32BE(5); identities.set(peer.pid, peer);
      }
      record('backend-frame', { id, pid: peer.pid, type, sql: peer.lastSql,
        tag: type === 'C' ? frame.toString('utf8', 5, frame.length - 1) : undefined,
        status: type === 'Z' ? String.fromCharCode(frame[5]) : undefined,
        errorFields: type === 'E' ? frame.subarray(5).toString('utf8') : undefined });
      if (!active?.backend(peer.pid, frame)) {
        front.write(frame); record('backend-frame-forwarded', { id, pid: peer.pid, type });
      }
    });
    back.on('data', bytes => { try { outgoing(bytes); } catch (e) { fail(e); } });
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject); server.listen(0, '127.0.0.1', resolve);
  });
  return {
    port: server.address().port,
    commandCounts: () => [...counts].map(([pid, totals]) => ({ pid, ...totals })),
    arm(command, pid) {
      assert(!active, 'single fault per relay fixture');
      assert(identities.has(pid), 'unobserved backend identity');
      active = new AckControl({ command, pid, record }); return active;
    },
    release() {
      const peer = identities.get(active?.pid); assert(peer);
      active.release(frame => peer.front.write(frame));
    },
    dropAndDisconnect() {
      const peer = identities.get(active?.pid); assert(peer);
      active.dropAndDisconnect(() => {
        record('connection-cut-requested', { pid: peer.pid });
        peer.front.destroy(); peer.back.destroy();
      });
    },
    async closeAfterEvidence() {
      record('relay-teardown-not-disposition-proof');
      for (const peer of peers.values()) { peer.front.destroy(); peer.back.destroy(); }
      await new Promise(resolve => server.close(resolve));
    },
  };
}
module.exports = { openRelay };
