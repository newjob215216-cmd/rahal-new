// Test-only containment for the bounded generated-entry probe, never a launcher.
// This is a Node transport guard, not an OS network namespace.
import net from "node:net";
import tls from "node:tls";
import dns from "node:dns";
import dgram from "node:dgram";
import childProcess from "node:child_process";
import { syncBuiltinESMExports } from "node:module";

function refuse() {
  process.stderr.write("HANDOFF_OUTBOUND_REFUSED\n");
  const error = new Error("HANDOFF_OUTBOUND_REFUSED");
  error.code = "HANDOFF_OUTBOUND_REFUSED";
  throw error;
}
net.Socket.prototype.connect = refuse;
net.connect = refuse;
net.createConnection = refuse;
tls.connect = refuse;
dgram.createSocket = refuse;
for (const name of ["lookup", "resolve", "resolve4", "resolve6", "reverse"]) {
  dns[name] = refuse;
  dns.promises[name] = async () => refuse();
}
for (const name of ["spawn", "spawnSync", "exec", "execSync", "execFile", "execFileSync", "fork"]) {
  childProcess[name] = refuse;
}
globalThis.fetch = async () => refuse();
syncBuiltinESMExports();
