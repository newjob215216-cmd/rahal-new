import net from "node:net";
import type { CancellationTestIO } from "./cancellation";
import { TLSSocket, createSecureContext } from "node:tls";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomInt } from "node:crypto";
import { qualificationClientFactory } from "./pool";
import { verifyBaseline, sha256 } from "./baseline";
import type { Mode, Operation } from "./gate";

// Fictional logical TLS name; it is NEVER resolved or contacted. Every owned
// TCP socket below is rerouted per instance to 127.0.0.1 and the fixture port.
export const logicalHostname = "rahal-fixture.invalid.us-east-2.rds.amazonaws.com";
export function message(tag: string, payload = Buffer.alloc(0)) {
  const bytes = Buffer.alloc(payload.length + 5);
  bytes[0] = tag.charCodeAt(0); bytes.writeInt32BE(payload.length + 4, 1);
  payload.copy(bytes, 5); return bytes;
}
export const command = (tag: string) => message("C", Buffer.from(`${tag}\0`));
export const ready = message("Z", Buffer.from("I"));

/** Ephemeral fixture keys ONLY; never workspace credentials, output or artifacts. */
export function certificates() {
  const directory = mkdtempSync(join(tmpdir(), "rahal-tls-fixture-"));
  const openssl = (...args: string[]) => execFileSync("openssl", args,
    { cwd: directory, stdio: ["ignore", "ignore", "pipe"] });
  try {
    for (const ca of ["trusted", "untrusted"]) {
      openssl("req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:P-256",
        "-nodes", "-keyout", `${ca}.key`, "-out", `${ca}.pem`, "-days", "1",
        "-subj", `/CN=RAHAL isolated fixture ${ca}`,
        "-addext", "basicConstraints=critical,CA:TRUE",
        "-addext", "keyUsage=critical,keyCertSign,cRLSign");
    }
    openssl("req", "-new", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:P-256",
      "-nodes", "-keyout", "peer.key", "-out", "peer.csr", "-subj", "/CN=RAHAL protocol fixture");
    for (const [name, ca, hostname] of [
      ["valid", "trusted", logicalHostname],
      ["wrong-host", "trusted", "wrong.invalid"],
      ["untrusted", "untrusted", logicalHostname],
    ]) {
      writeFileSync(join(directory, `${name}.ext`),
        `basicConstraints=CA:FALSE\nkeyUsage=digitalSignature\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:${hostname}\n`);
      openssl("x509", "-req", "-in", "peer.csr", "-CA", `${ca}.pem`, "-CAkey", `${ca}.key`,
        "-CAcreateserial", "-out", `${name}.pem`, "-days", "1", "-extfile", `${name}.ext`);
    }
    return {
      ca: readFileSync(join(directory, "trusted.pem"), "utf8"),
      key: readFileSync(join(directory, "peer.key")),
      cert: (name: "valid" | "wrong-host" | "untrusted") => readFileSync(join(directory, `${name}.pem`)),
      close: () => rmSync(directory, { recursive: true, force: true }),
    };
  } catch (error) { rmSync(directory, { recursive: true, force: true }); throw error; }
}

export type PeerOptions = {
  key: Buffer; cert: Buffer;
  response?: "coalesced" | "fragmented" | "silent" | "reset" | "flood" | "rollback" | "cancel" | "error-recovery";
  cancellationCert?: Buffer;
  cancellationNegotiation?: "hold" | "silent" | "reject" | "disconnect";
};

/** Fake protocol peer, NOT PostgreSQL: Q payloads are never executed as SQL. */
export async function protocolPeer(options: PeerOptions) {
  const sockets = new Set<net.Socket>();
  const sessions = new Map<number, { socket: TLSSocket; cancelKey: number; queried: boolean }>();
  const observations = { tlsHandshakes: 0, startupMessages: 0, queryMessages: 0,
    evidenceKind: "SIMULATED" as const, nativeQualification: false as const,
    terminalFramesSent: 0, tlsErrors: [] as string[], socketErrors: [] as string[],
    cancellations: [] as { pid: number; keyMatched: boolean; encrypted: boolean }[],
    cancellationHandshakesPending: 0,
    writeBackpressure: 0, protocolFailures: [] as string[] };
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let nextPid = 31000;
  const context = createSecureContext({ key: options.key, cert: options.cert, minVersion: "TLSv1.2" });
  const cancellationContext = options.cancellationCert ?
    createSecureContext({ key: options.key, cert: options.cancellationCert, minVersion: "TLSv1.2" }) : context;
  const heldHandshakes: (() => void)[] = [];
  const cancel = (pid: number, key: number, encrypted: boolean) => {
    const session = sessions.get(pid);
    const matched = session?.cancelKey === key;
    observations.cancellations.push({ pid, keyMatched: matched, encrypted });
    if (session && matched && session.queried) {
      session.queried = false;
      session.socket.write(Buffer.concat([
        message("E", Buffer.from("SERROR\0C57014\0Mfixture simulated cancellation\0\0")), ready,
      ])); // SIMULATED, never PostgreSQL termination.
    }
  };
  const server = net.createServer(raw => {
    sockets.add(raw); raw.on("close", () => sockets.delete(raw));
    raw.on("error", e => observations.socketErrors.push((e as NodeJS.ErrnoException).code ?? e.message));
    let first = Buffer.alloc(0);
    const initial = (chunk: Buffer) => {
      first = Buffer.concat([first, chunk]);
      if (first.length < 8) return;
      const size = first.readInt32BE(0), code = first.readInt32BE(4);
      if (code === 80877102 && size === 16) {
        if (first.length < 16) return;
        raw.removeListener("data", initial);
        const pid = first.readInt32BE(8), key = first.readInt32BE(12);
        cancel(pid, key, false);
        raw.end(); return;
      }
      if (size !== 8 || code !== 80877103 || first.length !== 8) {
        observations.protocolFailures.push("Unexpected pre-TLS protocol");
        raw.destroy(); return;
      }
      raw.removeListener("data", initial); raw.pause();
      const isCancellation = observations.startupMessages > 0;
      if (isCancellation && options.cancellationNegotiation === "disconnect") { raw.destroy(); return; }
      if (isCancellation && options.cancellationNegotiation === "reject") { raw.end("N"); return; }
      const handshake = () => raw.write("S", () => {
        if (raw.destroyed) return;
        const socket = new TLSSocket(raw, { isServer: true,
          secureContext: isCancellation ? cancellationContext : context });
        sockets.add(socket);
        socket.on("error", e => observations.tlsErrors.push((e as NodeJS.ErrnoException).code ?? e.message));
        const pid = ++nextPid, cancelKey = randomInt(1, 2 ** 30);
        sessions.set(pid, { socket, cancelKey, queried: false });
        socket.on("close", () => { sockets.delete(socket); sessions.delete(pid); });
        socket.on("secure", () => observations.tlsHandshakes++);
        let buffer = Buffer.alloc(0), startup = true;
        let failedQuery = false;
        const send = (bytes: Buffer) => {
          if (!socket.write(bytes)) observations.writeBackpressure++;
        };
        socket.on("data", chunk => {
          if (!Buffer.isBuffer(chunk)) {
            observations.protocolFailures.push("Unexpected text-mode TLS stream");
            socket.destroy(); return;
          }
          buffer = Buffer.concat([buffer, chunk]);
          if (buffer.length > 262144) { observations.protocolFailures.push("Peer buffer bound"); socket.destroy(); return; }
          if (startup) {
            if (buffer.length < 4) return;
            const length = buffer.readInt32BE(0);
            if (length < 8 || length > 65536) { socket.destroy(); return; }
            if (buffer.length < length) return;
            if (length === 16 && buffer.readInt32BE(4) === 80877102) {
              cancel(buffer.readInt32BE(8), buffer.readInt32BE(12), true);
              buffer = Buffer.alloc(0); socket.end(); return;
            }
            buffer = Buffer.from(buffer.subarray(length)); startup = false;
            observations.startupMessages++;
            const auth = Buffer.alloc(4);
            const backend = Buffer.alloc(8); backend.writeInt32BE(pid); backend.writeInt32BE(cancelKey, 4);
            send(Buffer.concat([message("R", auth), message("K", backend), ready]));
          }
          while (buffer.length >= 5) {
            const length = buffer.readInt32BE(1) + 1;
            if (length < 5 || length > 65536) { socket.destroy(); return; }
            if (buffer.length < length) return;
            const bytes = Buffer.from(buffer.subarray(0, length)); buffer = Buffer.from(buffer.subarray(length));
            if (bytes[0] === 88) { socket.end(); continue; } // Terminate
            if (bytes[0] !== 81) { observations.protocolFailures.push("Unsupported fixture message"); socket.destroy(); return; }
            observations.queryMessages++; // Frame observed, NOT SQL executed.
            sessions.get(pid)!.queried = true;
            if (options.response === "silent" ||
                (options.response === "cancel" && bytes.subarray(5, -1).toString() !== "ROLLBACK")) continue;
            if (options.response === "error-recovery" && !failedQuery) {
              failedQuery = true;
              send(Buffer.concat([message("E", Buffer.from("SERROR\0C57014\0Mfixture simulated error\0\0")),
                message("Z", Buffer.from("E"))]));
              continue;
            }
            if (options.response === "reset") { socket.destroy(); continue; }
            const tag = options.response === "rollback" ? "ROLLBACK" : bytes.subarray(5, -1).toString();
            if (!["COMMIT", "ROLLBACK"].includes(tag)) {
              observations.protocolFailures.push("Unexpected terminal fixture label"); socket.destroy(); return;
            }
            observations.terminalFramesSent++;
            let reply = Buffer.concat([command(tag), ready]);
            if (options.response === "flood") reply = Buffer.concat([command(tag),
              ...Array.from({ length: 100 }, () => message("N", Buffer.from(`SNOTICE\0M${"x".repeat(1000)}\0\0`))), ready]);
            if (options.response === "fragmented") {
              const cuts = [reply.subarray(0, 2), reply.subarray(2, 7), reply.subarray(7)];
              cuts.forEach((part, index) => {
                const timer = setTimeout(() => { timers.delete(timer); if (!socket.destroyed) send(part); }, index * 10);
                timers.add(timer);
              });
            } else send(reply);
          }
        });
        raw.resume();
      });
      if (isCancellation && options.cancellationNegotiation === "silent") return;
      if (isCancellation && options.cancellationNegotiation === "hold") {
        observations.cancellationHandshakesPending++;
        heldHandshakes.push(handshake); return;
      }
      handshake();
    };
    raw.on("data", initial);
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject); server.listen(0, "127.0.0.1", resolve);
  });
  const port = (server.address() as net.AddressInfo).port;
  return {
    port, observations, sockets,
    releaseCancellationHandshake() {
      const callback = heldHandshakes.shift();
      if (!callback) throw Error("No held fixture handshake");
      observations.cancellationHandshakesPending--; callback();
    },
    completeCurrent() {
      for (const session of sessions.values()) {
        if (!session.queried) continue;
        session.queried = false;
        session.socket.write(Buffer.concat([command("COMMIT"), ready]));
      }
    },
    async close() {
      for (const timer of timers) clearTimeout(timer);
      heldHandshakes.length = 0;
      for (const socket of sockets) socket.destroy();
      await new Promise<void>(resolve => server.close(() => resolve()));
    },
  };
}

export function fixturePool(ca: string, port: number, overrides: Partial<Pick<CancellationTestIO, "tls">> = {}) {
  const target = { host: logicalHostname, port: 5432 as const, database: "protocol-fixture",
    user: "protocol-fixture", password: "fixture-not-a-secret", ca, maxBytes: 131072,
    maxFrameBytes: 8192, connectionTimeoutMs: 1500 };
  const cancellationSockets: net.Socket[] = [];
  const factory = qualificationClientFactory(target, {
    evidenceKind: "SIMULATED", ...overrides,
    socket: () => {
      const socket = new net.Socket(), connect = socket.connect.bind(socket);
      socket.connect = () => connect(port, "127.0.0.1");
      cancellationSockets.push(socket); return socket;
    },
  });
  const { QualificationClient, gates, active } = factory;
  const routes: { host: "127.0.0.1"; port: number }[] = [];
  const clients: any[] = [];
  class LoopbackOnlyClient extends QualificationClient {
    constructor(options: any) {
      super(options);
      clients.push(this);
      const socket = this.connection.stream;
      const connect = socket.connect.bind(socket);
      // OWN SOCKET INSTANCE ONLY. No DNS lookup, global patch, weaker SSL option
      // or changed harness code. The logical hostname/SNI stays unchanged.
      socket.connect = () => {
        routes.push({ host: "127.0.0.1", port });
        return connect(port, "127.0.0.1");
      };
    }
  }
  const { pool: Pool } = verifyBaseline();
  const pool = new Pool({ Client: LoopbackOnlyClient, host: target.host, port: target.port,
    database: target.database, user: target.user, password: target.password,
    ssl: { ca, rejectUnauthorized: true, minVersion: "TLSv1.2" },
    sslnegotiation: "postgres", max: 1, idleTimeoutMillis: 0, connectionTimeoutMillis: 1500 });
  const clientErrors: string[] = [], poolErrors: string[] = [];
  let closing: Promise<void> | undefined;
  // Explicit FIXTURE error owners, with assertions; NOT evidence that Health owns errors.
  pool.on("error", (error: Error) => poolErrors.push(error.message));
  return {
    pool, gates, active, routes, clientErrors, poolErrors, LoopbackOnlyClient, target, factory, clients,
    cancellationSockets,
    rawDriverCancellationHelper() {
      // DIAGNOSTIC ONLY: exact unmodified driver, loopback restricted. This is
      // NOT the harness cancellation API and is never a proposed RDS workaround.
      const { pg } = verifyBaseline();
      const client = new pg.Client({ host: target.host, port: target.port,
        ssl: { ca, rejectUnauthorized: true, minVersion: "TLSv1.2" } });
      const socket = client.connection.stream, connect = socket.connect.bind(socket);
      socket.connect = () => {
        routes.push({ host: "127.0.0.1", port });
        return connect(port, "127.0.0.1");
      };
      client.connection.on("error", (error: Error) => clientErrors.push(String(error)));
      return client;
    },
    async acquire() {
      const client = await pool.connect();
      client.on("error", (error: Error) => clientErrors.push(error.message));
      return client;
    },
    release(client: any, destroy: boolean) {
      factory.releaseClient(client, destroy);
    },
    close() {
      if (closing) return closing;
      closing = (async () => {
        const ending = pool.end();
        await factory.close();
        // A leaked leased client must fail the bounded cleanup, not hang the runner.
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          await Promise.race([ending, new Promise((_, reject) => {
            timer = setTimeout(() => reject(Error("Fixture pool disposal exceeded bound")), 1500);
            timer.unref();
          })]);
        } finally { clearTimeout(timer); }
      })();
      return closing;
    },
  };
}

export function operation(mode: Mode, options: Partial<Operation> = {}): Operation {
  const statements = [sha256("COMMIT")];
  return { id: "tls-fixture-operation", phase: "current", terminal: "COMMIT", mode,
    deadlineAt: performance.now() + 1500, delayMs: 100, eligible: () => true,
    statements, transcriptSha256: sha256(JSON.stringify(statements)), ...options };
}

export async function until(check: () => boolean, ms = 1000) {
  const deadline = performance.now() + ms;
  while (!check()) {
    if (performance.now() > deadline) throw Error("Fixture observation exceeded bound");
    await new Promise(resolve => setTimeout(resolve, 5));
  }
}
