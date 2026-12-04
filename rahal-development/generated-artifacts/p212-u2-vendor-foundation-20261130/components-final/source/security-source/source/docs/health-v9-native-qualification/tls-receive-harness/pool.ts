import { TLSSocket, checkServerIdentity } from "node:tls";
import type { Operation } from "./gate";
import { ReceiveGate, validateOperation } from "./gate";
import { verifyBaseline } from "./baseline";
import { sha256 } from "./baseline";
import { randomUUID } from "node:crypto";
import { sendCancellation, type CancellationBinding, type CancellationTestIO } from "./cancellation";

export type Target = Readonly<{
  host: string; port: 5432; database: string; user: string; password: string;
  ca: string; maxBytes: number; maxFrameBytes: number;
  connectionTimeoutMs: number;
}>;

export function validateTarget(target: Target) {
  if (!/^[a-z0-9.-]+\.us-east-2\.rds\.amazonaws\.com$/.test(target.host) ||
      target.port !== 5432 || !target.database || !target.user || !target.password || !target.ca ||
      !Number.isSafeInteger(target.connectionTimeoutMs) || target.connectionTimeoutMs <= 0 ||
      "connectionString" in target || "ssl" in target)
    throw Error("Unreviewed target/TLS configuration");
}

export function verifyPeer(socket: TLSSocket, hostname: string) {
  if (!(socket instanceof TLSSocket) || !socket.encrypted || socket.authorized !== true)
    throw Error("TLS authentication not established");
  const error = checkServerIdentity(hostname, socket.getPeerCertificate());
  if (error) throw Error("TLS hostname verification failed");
}

/** Internal factory: construction alone never connects. Kept exported for fixture tests. */
export function qualificationClientFactory(target: Target, testIO?: CancellationTestIO) {
  target = Object.freeze({ ...target });
  validateTarget(target);
  const { pg } = verifyBaseline();
  const gates = new WeakMap<object, ReceiveGate>();
  const active = new Set<ReceiveGate>();
  let closed = false;
  let shutdown: Promise<void> | undefined;
  const localRouteId = sha256(JSON.stringify([target.host, target.port, target.database, sha256(target.ca)]));
  // Capabilities never leave this private registry or enter diagnostics.
  const sessions = new WeakMap<object, Readonly<{
    sessionIncarnation: string; capabilityReference: string; socket: TLSSocket;
    pid: number; key: number;
  }>>();
  const queryIds = new WeakMap<object, string>();
  const attemptIds = new Set<string>();
  const leaseReleases = new WeakMap<object, (destroy?: boolean) => void>();
  class QualificationClient extends pg.Client {
    constructor(options: any) {
      if (closed) throw Error("Qualification factory closed");
      if (options.host !== target.host || options.port !== target.port ||
          options.connection || options.stream || options.connectionString ||
          options.ssl?.rejectUnauthorized !== true || options.ssl?.ca !== target.ca ||
          options.ssl?.minVersion !== "TLSv1.2" ||
          Object.keys(options.ssl).some(key => !["ca", "rejectUnauthorized", "minVersion"].includes(key)))
        throw Error("Unreviewed client TLS/transport override");
      super(options);
      const connection = this.connection;
      const gate = new ReceiveGate(target.maxBytes, target.maxFrameBytes,
        error => connection.stream.destroy(error));
      gate.requireSocketDisposalEvidence();
      gates.set(this, gate); active.add(gate);
      // Register before TLS/client.connect. Unconnected cancellation helpers and
      // pre-handshake failures must have the same destruction bookkeeping.
      const originalSocket = connection.stream;
      const rawClose = () => {
        if (connection.stream === originalSocket) gate.cancellation.disposeTarget();
        gate.invalidate("RAW_SOCKET_CLOSED", false); gate.destroy();
      };
      const confirmRawClose = () => {
        if (connection.stream === originalSocket) gate.cancellation.disposeTarget();
      };
      originalSocket.once("close", confirmRawClose);
      const clientEnd = () => gate.destroy();
      originalSocket.once("close", rawClose);
      gate.once("close", () => {
        sessions.delete(this);
        startupKey = undefined;
        connection.removeListener("backendKeyData", captureKey);
        this.removeListener("connect", finalizeSession);
        active.delete(gate);
        originalSocket.removeListener("close", rawClose);
        if (connection.stream !== originalSocket) originalSocket.removeListener("close", confirmRawClose);
        this.removeListener("end", clientEnd);
      });
      let authenticated = false;
      let startupKey: { pid: number; key: number; socket: TLSSocket } | undefined;
      const captureKey = (message: any) => {
        if (!authenticated || startupKey || sessions.has(this) || !(connection.stream instanceof TLSSocket) ||
            !Number.isSafeInteger(message.processID) || message.processID <= 0 ||
            message.processID > 2147483647 || !Number.isSafeInteger(message.secretKey) ||
            message.secretKey < -2147483648 || message.secretKey > 2147483647) {
          gate.abort("Invalid original session capability"); return;
        }
        startupKey = { pid: message.processID, key: message.secretKey, socket: connection.stream };
      };
      connection.on("backendKeyData", captureKey);
      const finalizeSession = () => {
        if (!authenticated || !startupKey || gate.destroyed || this.processID !== startupKey.pid ||
            this.secretKey !== startupKey.key || connection.stream !== startupKey.socket) {
          gate.abort("Original session binding unavailable"); return;
        }
        sessions.set(this, Object.freeze({ ...startupKey,
          sessionIncarnation: randomUUID(), capabilityReference: randomUUID() }));
        startupKey = undefined;
      };
      this.once("connect", finalizeSession);
      const attach = connection.attachListeners.bind(connection);
      connection.attachListeners = (socket: TLSSocket) => {
        // Gate only this connection's parser input; never replace the TLS socket.
        if (!(socket instanceof TLSSocket)) throw Error("Refusing plaintext parser attachment");
        socket.once("close", () => gate.cancellation.disposeTarget());
        const secureConnect = () => {
          try { verifyPeer(socket, target.host); authenticated = true; gate.record("TLS_VERIFIED"); }
          catch { gate.abort("TLS verification failed"); }
        };
        socket.once("secureConnect", secureConnect);
        const feed = (bytes: Buffer) => {
          if (!authenticated) { gate.abort("Protocol before authenticated TLS"); return; }
          if (!gate.write(bytes)) socket.pause();
        };
        const resume = () => { if (!socket.destroyed) socket.resume(); };
        const end = () => gate.end();
        const close = () => { gate.invalidate("SOCKET_CLOSED", false); gate.destroy(); };
        socket.on("data", feed); gate.on("drain", resume);
        socket.once("end", end); socket.once("close", close);
        gate.once("close", () => {
          socket.removeListener("data", feed); socket.removeListener("end", end);
          socket.removeListener("close", close); gate.removeListener("drain", resume);
          socket.removeListener("secureConnect", secureConnect);
          active.delete(gate);
        });
        attach(gate);
      };
      // Gate faults close the REAL socket; normal pg errors still reach the client.
      gate.on("error", () => { if (!connection.stream.destroyed) connection.stream.destroy(); });
      this.once("end", clientEnd);
      const query = this.query.bind(this);
      this.query = (...args: any[]) => {
        const text = typeof args[0] === "string" ? args[0] : args[0]?.text;
        if (typeof text !== "string") {
          gate.abort("Unsupported query dispatch"); throw Error("Unsupported query dispatch");
        }
        gate.dispatch(text);
        if (gate.destroyed) throw Error("Qualification operation closed");
        return query(...args); // Actual driver return, callback and Result remain untouched.
      };
    }
    cancel() {
      const gate = gates.get(this)!;
      gate.record("CANCEL_TRANSPORT_UNQUALIFIED");
      gate.invalidate("CANCEL_HELPER_DISPOSED");
      // No alternate cancel transport, target-client disposal or pretend success.
      // The installed driver remains untouched; this qualification-only API fails closed.
      throw Object.assign(Error("Installed CancelRequest lacks verified TLS; cancellation not qualified"),
        { code: "HARNESS_CANCEL_TRANSPORT_UNQUALIFIED" });
    }
  }
  const binding = (client: any): CancellationBinding => {
    const gate = gates.get(client), session = sessions.get(client);
    if (!gate || !session) throw Error("Authenticated original session unavailable");
    const statement = gate.cancellationBinding();
    // Check all session/driver fields AFTER external eligibility has run.
    if (sessions.get(client) !== session || gate.destroyed || !client._connected || client._ended ||
        client.connection.stream !== session.socket || session.socket.destroyed ||
        client.processID !== session.pid || client.secretKey !== session.key ||
        client._queryQueue.length !== 0 || statement.backendPid !== session.pid)
      throw Error("Original session changed");
    const query = client._getActiveQuery();
    if (!query) throw Error("Active driver statement unavailable");
    let queryIdentity = queryIds.get(query);
    if (!queryIdentity) { queryIdentity = randomUUID(); queryIds.set(query, queryIdentity); }
    return Object.freeze({ ...statement, sessionIncarnation: session.sessionIncarnation,
      capabilityReference: session.capabilityReference, physicalClientId: gate.connectionId,
      localRouteId, queryIdentity });
  };
  const requestCancellation = (client: any, expected: CancellationBinding,
    attemptId: string, deadlineAt = expected.operationDeadlineAt) => {
    const gate = gates.get(client);
    if (!gate) throw Error("Unknown cancellation client");
    gate.cancellation.assertUsable();
    if (attemptIds.has(attemptId) || attemptIds.size >= 1024)
      throw Error("Duplicate/bounded cancellation attempt");
    const supplied = Object.freeze({ ...expected });
    const captured = binding(client);
    if (Object.keys(supplied).length !== Object.keys(captured).length)
      throw Error("Unreviewed cancellation fields");
    for (const key of Object.keys(captured) as (keyof CancellationBinding)[])
      if (supplied[key] !== captured[key]) throw Error("Stale cancellation binding");
    const revalidate = () => {
      const actual = binding(client);
      for (const key of Object.keys(actual) as (keyof CancellationBinding)[])
        if (actual[key] !== captured[key]) throw Error("Stale cancellation binding");
      if (performance.now() >= deadlineAt) throw Error("Cancellation deadline expired");
    };
    revalidate();
    // Capture the private capability only after eligibility and identity checks.
    const session = sessions.get(client)!;
    gate.cancellation.acquire({ binding: captured, attemptId, deadlineAt });
    attemptIds.add(attemptId);
    return sendCancellation(gate.cancellation, {
      host: target.host, port: target.port, ca: target.ca,
      connectionTimeoutMs: target.connectionTimeoutMs, testIO, revalidate,
      capabilityPacket: () => {
        const packet = Buffer.alloc(16);
        packet.writeInt32BE(16, 0); packet.writeInt32BE(80877102, 4);
        packet.writeInt32BE(session.pid, 8); packet.writeInt32BE(session.key, 12);
        return packet;
      },
    });
  };
  const bindLease = (client: any, plan: Operation) => {
    const gate = gates.get(client);
    if (closed || !gate) throw Error("Unknown/closed qualification lease");
    gate.bind(plan, client.processID);
    const leaseId = gate.leaseIdentity;
    const release = client.release.bind(client);
    const guardedRelease = (destroy = false) => {
      if (gate.leaseIdentity !== leaseId) throw Error("Stale qualification lease release");
      gate.release(Boolean(destroy)); // Quarantine rejection precedes pool mutation.
      release(Boolean(destroy) || gate.destroyed);
    };
    client.release = guardedRelease;
    leaseReleases.set(client, guardedRelease);
    return gate;
  };
  return {
    QualificationClient, gates, active, cancellationBinding: binding, requestCancellation, bindLease,
    releaseClient(client: any, destroy: boolean) {
      if (leaseReleases.get(client) === client.release) client.release(destroy);
      else {
        const gate = gates.get(client);
        if (!gate) throw Error("Unknown qualification release");
        gate.release(destroy);
        client.release(destroy || gate.destroyed);
      }
    },
    close() {
      if (shutdown) return shutdown;
      closed = true;
      shutdown = Promise.all([...active].map(gate => new Promise<void>(resolve => {
        if (gate.closed) { active.delete(gate); resolve(); return; }
        gate.once("close", resolve);
        gate.invalidate("FACTORY_SHUTDOWN");
        gate.destroy(); // Also covers a previously invalidated, not-yet-closed gate.
      }))).then(() => {});
      return shutdown;
    },
  };
}

/** Construction is inert: no connect, SQL, environment-secret lookup or app bootstrap. */
export function createQualificationPool(target: Target) {
  target = Object.freeze({ ...target });
  validateTarget(target);
  const { pool: Pool, manifestSha256 } = verifyBaseline();
  const factory = qualificationClientFactory(target);
  const { QualificationClient, gates } = factory;
  const pool = new Pool({
    Client: QualificationClient, host: target.host, port: target.port,
    database: target.database, user: target.user, password: target.password,
    ssl: { ca: target.ca, rejectUnauthorized: true, minVersion: "TLSv1.2" },
    sslnegotiation: "postgres", max: 1, connectionTimeoutMillis: target.connectionTimeoutMs,
    application_name: "rahal-health-v9-qualification",
  });
  // Deliberately no client/pool error swallowers. External runner must record failures.
  let closing = false;
  let closePromise: Promise<void> | undefined;
  const operationIds = new Set<string>();
  return Object.freeze({
    manifestSha256,
    forOperation(plan: Operation) {
      validateOperation(plan);
      if (closing || operationIds.has(plan.id) || operationIds.size >= 1024)
        throw Error("Duplicate/closed/bounded operation set");
      operationIds.add(plan.id);
      const frozenPlan = Object.freeze({ ...plan, statements: Object.freeze([...plan.statements]) });
      let acquired = false;
      return Object.freeze({
        connect: async () => {
          if (acquired || closing) throw Error("No automatic acquisition retry");
          acquired = true;
          const client = await pool.connect();
          const gate = gates.get(client)!;
          try {
            if (closing) throw Error("Late acquisition after pool close");
            factory.bindLease(client, frozenPlan);
          }
          catch (error) { client.release(true); throw error; }
          return client;
        },
      });
    },
    evidence(client: object) { return Object.freeze([...(gates.get(client)?.events ?? [])]); },
    cancellationBinding(client: object) { return factory.cancellationBinding(client); },
    requestCancellation(client: object, binding: CancellationBinding, attemptId: string, deadlineAt?: number) {
      return factory.requestCancellation(client, binding, attemptId, deadlineAt);
    },
    close() {
      if (closePromise) return closePromise;
      closing = true;
      // Mark native pool ending before factory disposal can wake pending clients.
      const ending = pool.end();
      closePromise = Promise.all([factory.close(), ending]).then(() => {});
      return closePromise;
    },
  });
}
