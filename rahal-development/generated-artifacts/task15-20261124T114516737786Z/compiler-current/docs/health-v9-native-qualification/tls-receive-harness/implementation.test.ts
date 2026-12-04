import { afterEach, describe, expect, it, vi } from "vitest";
import { PassThrough } from "node:stream";
import { TLSSocket } from "node:tls";
import { ReceiveGate, type Operation } from "./gate";
import { assertPackageMatches, packageTree, sha256, verifyBaseline } from "./baseline";
import { createQualificationPool, qualificationClientFactory, validateTarget, verifyPeer } from "./pool";
import { observationPair, type Observation } from "./observation";
import { Socket } from "node:net";
import { CancellationFence, sendCancellation, assessCancellationEvidence,
  type CancellationBinding, type CancellationTestIO } from "./cancellation";

// All streams below are controlled local objects. NO sockets are connected,
// no PostgreSQL server or SQL executor is used, and no workspace secrets are read.
const resources: Array<{ destroy: () => unknown }> = [];
afterEach(() => { for (const r of resources.splice(0)) r.destroy(); vi.useRealTimers(); });
function frame(tag: string, payload = Buffer.alloc(0)) {
  const result = Buffer.alloc(5 + payload.length);
  result[0] = tag.charCodeAt(0); result.writeInt32BE(4 + payload.length, 1);
  payload.copy(result, 5); return result;
}
const commit = frame("C", Buffer.from("COMMIT\0"));
const rollback = frame("C", Buffer.from("ROLLBACK\0"));
const ready = frame("Z", Buffer.from("I"));
function plan(mode: Operation["mode"] = "PASS", terminal: Operation["terminal"] = "COMMIT"): Operation {
  const statements = [sha256(terminal)];
  return { id: "operation-one", phase: "current", terminal, mode, delayMs: 50,
    deadlineAt: performance.now() + 1000, statements,
    transcriptSha256: sha256(JSON.stringify(statements)), eligible: () => true };
}
function setup(mode: Operation["mode"] = "PASS", bytes = 4096) {
  const destroySocket = vi.fn();
  const gate = new ReceiveGate(bytes, Math.min(bytes, 1024), destroySocket);
  resources.push(gate); gate.on("error", () => {}); // Fixture gate errors, not real client errors.
  const output: Buffer[] = [];
  gate.on("data", b => output.push(Buffer.from(b)));
  const p = plan(mode); gate.bind(p, 42); gate.dispatch("COMMIT");
  return { gate, output, p, destroySocket };
}
const target = {
  host: "fixture.abc.us-east-2.rds.amazonaws.com", port: 5432 as const,
  database: "qualification", user: "fixture", password: "fixture-not-a-secret",
  ca: "fixture-only-not-a-real-ca", maxBytes: 4096, maxFrameBytes: 1024,
  connectionTimeoutMs: 500,
};
const clientOptions = { host: target.host, port: target.port,
  ssl: { ca: target.ca, rejectUnauthorized: true, minVersion: "TLSv1.2" } };

describe("socket-free implementation controls — NOT native qualification", () => {
  it("PASS handles every fragmentation boundary and coalesced C/Z bytes exactly", () => {
    const bytes = Buffer.concat([commit, ready]);
    for (let split = 1; split < bytes.length; split++) {
      const { gate, output } = setup();
      gate.write(bytes.subarray(0, split)); gate.write(bytes.subarray(split));
      expect(Buffer.concat(output)).toEqual(bytes);
      expect(gate.events.filter(e => e.event === "SERVER_TERMINAL_FRAME")).toHaveLength(1);
      expect(gate.events.at(-1)?.event).toBe("READY_FOR_QUERY_FORWARDED");
      gate.release(false);
    }
  });
  it("DROP withholds terminal, ReadyForQuery and later frames, destroying actual owner once", () => {
    const { gate, output, destroySocket } = setup("DROP");
    gate.write(Buffer.concat([commit, ready, frame("N", Buffer.from("later"))]));
    expect(output).toEqual([]); expect(destroySocket).toHaveBeenCalledTimes(1);
    expect(gate.events.some(e => e.event === "FRAME_WITHHELD")).toBe(true);
    gate.release(true); expect(destroySocket).toHaveBeenCalledTimes(1);
  });
  it("DELAY preserves ordering when released while eligible and holds transform callback", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    const { gate, output } = setup("DELAY"); const cb = vi.fn();
    gate.write(Buffer.concat([commit, ready]), cb);
    expect(output).toEqual([]); expect(cb).not.toHaveBeenCalled();
    vi.advanceTimersByTime(50);
    expect(Buffer.concat(output)).toEqual(Buffer.concat([commit, ready]));
    expect(cb).toHaveBeenCalledTimes(1);
    gate.release(false); expect(vi.getTimerCount()).toBe(0);
  });
  it("DELAY expiry discards everything and clears timers", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    const { gate, output, destroySocket } = setup("DELAY");
    gate.write(Buffer.concat([commit, ready]));
    gate.invalidate("OPERATION_CLOSED");
    vi.advanceTimersByTime(1001);
    expect(output).toEqual([]); expect(destroySocket).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("DELAY eligibility revocation never releases late bytes", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    let eligible = true;
    const gate = new ReceiveGate(4096, 1024, vi.fn()); resources.push(gate);
    const output: Buffer[] = []; gate.on("data", b => output.push(b));
    gate.bind({ ...plan("DELAY"), eligible: () => eligible }, 42);
    gate.dispatch("COMMIT"); gate.write(Buffer.concat([commit, ready]));
    eligible = false; vi.advanceTimersByTime(50);
    expect(output).toEqual([]); expect(gate.destroyed).toBe(true);
  });
  it("automatic deadline destroys a held connection before delayed release", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    const gate = new ReceiveGate(4096, 1024, vi.fn()); resources.push(gate);
    const output: Buffer[] = []; gate.on("data", b => output.push(b));
    gate.bind({ ...plan("DELAY"), deadlineAt: 20 }, 42);
    gate.dispatch("COMMIT"); gate.write(Buffer.concat([commit, ready]));
    vi.advanceTimersByTime(100);
    expect(output).toEqual([]); expect(gate.destroyed).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("COMMIT returning ROLLBACK preserves the real response and marks fault unreached", () => {
    const { gate, output, destroySocket } = setup("DROP");
    gate.write(Buffer.concat([rollback, ready]));
    expect(Buffer.concat(output)).toEqual(Buffer.concat([rollback, ready]));
    expect(gate.events.some(e => e.event === "TARGET_NOT_REACHED")).toBe(true);
    expect(destroySocket).not.toHaveBeenCalled(); gate.release(false);
  });
  it("lost ROLLBACK response uses the same exact protocol boundary", () => {
    const gate = new ReceiveGate(4096, 1024, vi.fn()); resources.push(gate);
    const output: Buffer[] = []; gate.on("data", b => output.push(b));
    gate.bind(plan("DROP", "ROLLBACK"), 42); gate.dispatch("ROLLBACK");
    gate.write(Buffer.concat([rollback, ready]));
    expect(output).toEqual([]); expect(gate.destroyed).toBe(true);
  });
  it.each(["wrong-sql", "concurrent"])("fails closed on %s dispatch", mode => {
    const { gate, destroySocket } = setup();
    gate.dispatch(mode === "wrong-sql" ? "SELECT 1" : "COMMIT");
    expect(destroySocket).toHaveBeenCalledTimes(1); expect(gate.destroyed).toBe(true);
  });
  it("requires explicit PID/phase/transcript and refuses double binding", () => {
    const gate = new ReceiveGate(4096, 1024, vi.fn()); resources.push(gate);
    expect(() => gate.bind(plan(), 0)).toThrow();
    expect(() => gate.bind({ ...plan(), transcriptSha256: "bad" }, 42)).toThrow();
    expect(() => gate.bind({ ...plan(), phase: "wrong" as any }, 42)).toThrow();
    gate.bind(plan(), 42); expect(() => gate.bind(plan(), 43)).toThrow();
  });
  it("rejects SQL before binding and after returning a healthy lease", () => {
    const a = new ReceiveGate(4096, 1024, vi.fn()); resources.push(a); a.on("error", () => {});
    a.dispatch("SELECT bootstrap"); expect(a.destroyed).toBe(true);
    const b = setup(); b.gate.write(Buffer.concat([commit, ready])); b.gate.release(false);
    b.gate.dispatch("COMMIT"); expect(b.gate.destroyed).toBe(true);
  });
  it("a healthy physical connection can be bound to a distinct subsequent operation", () => {
    const { gate, output } = setup();
    gate.write(Buffer.concat([commit, ready])); gate.release(false);
    gate.bind({ ...plan(), id: "operation-two", phase: "history" }, 42);
    gate.dispatch("COMMIT"); gate.write(Buffer.concat([commit, ready]));
    expect(Buffer.concat(output)).toEqual(Buffer.concat([commit, ready, commit, ready]));
    expect(gate.events.filter(e => e.event === "BOUND").map(e => e.operationId))
      .toEqual(["operation-one", "operation-two"]);
    gate.release(false); expect(() => gate.release(false)).toThrow();
  });
  it("rejects terminal ReadyForQuery leakage without a terminal frame", () => {
    const { gate, output } = setup(); gate.write(ready);
    expect(output).toEqual([]); expect(gate.destroyed).toBe(true);
  });
  it("rejects invalid frame lengths and byte overflow", () => {
    const a = setup(); const malformed = Buffer.alloc(5); malformed.writeInt32BE(3, 1);
    a.gate.write(malformed); expect(a.gate.destroyed).toBe(true);
    const b = setup(); b.gate.write(Buffer.alloc(4097));
    expect(b.gate.destroyed).toBe(true); expect(b.destroySocket).toHaveBeenCalledTimes(1);
  });
  it("rejects reuse before terminal completion and clears held callbacks on destroy", () => {
    const a = setup(); a.gate.release(false); expect(a.gate.destroyed).toBe(true);
    const b = setup("DELAY"); const cb = vi.fn();
    b.gate.write(commit, cb); b.gate.destroy();
    expect(cb).toHaveBeenCalledTimes(1);
  });
  it("propagates output backpressure rather than parsing indefinitely", async () => {
    const gate = new ReceiveGate(32768, 1024, vi.fn()); resources.push(gate);
    gate.on("error", () => {});
    const bytes = Buffer.concat(Array.from({ length: 20 }, () => frame("N", Buffer.alloc(1019))));
    const complete = vi.fn();
    expect(gate.write(bytes, complete)).toBe(false);
    expect(complete).not.toHaveBeenCalled();
    expect(gate.readableLength).toBeLessThanOrEqual(16384);
    const chunks: Buffer[] = []; gate.on("data", b => chunks.push(b));
    await new Promise<void>(resolve => setImmediate(resolve));
    expect(Buffer.concat(chunks)).toEqual(bytes); expect(complete).toHaveBeenCalledTimes(1);
  });
  it("pins all core driver source trees and makes isolated inert clients", () => {
    expect(verifyBaseline().manifestSha256).toMatch(/^[a-f0-9]{64}$/);
    const { QualificationClient, gates } = qualificationClientFactory(target);
    const a = new QualificationClient(clientOptions);
    const b = new QualificationClient(clientOptions);
    resources.push(gates.get(a)!, gates.get(b)!);
    expect(a.connection).not.toBe(b.connection);
    expect(a.connection.attachListeners).not.toBe(b.connection.attachListeners);
    expect(gates.get(a)!.connectionId).not.toBe(gates.get(b)!.connectionId);
    expect(a._connecting).toBe(false); expect(a.connection._connecting).not.toBeTruthy();
    expect(typeof packageTree).toBe("function");
    expect(() => new QualificationClient({ ...clientOptions, ssl: false })).toThrow();
    expect(() => new QualificationClient({ ...clientOptions, stream: new PassThrough() })).toThrow();
    expect(a.cancel).not.toBe(verifyBaseline().pg.Client.prototype.cancel);
  });
  it("fails closed on source, version or source-count drift without editing dependencies", () => {
    const expected = { name: "pg", version: "8.22.0", sourceFiles: 18, treeSha256: sha256("tree") };
    expect(() => assertPackageMatches(expected, expected)).not.toThrow();
    for (const change of [{ version: "different" }, { sourceFiles: 19 },
      { treeSha256: sha256("changed") }, { name: "wrong-resolution" }])
      expect(() => assertPackageMatches(expected, { ...expected, ...change })).toThrow();
  });
  it("controlled verified-peer fixture feeds the ACTUAL parser, leaving the socket and global prototype intact", async () => {
    const { QualificationClient, gates } = qualificationClientFactory(target);
    const pg = verifyBaseline().pg;
    const plainClient = new pg.Client();
    const originalAttach = plainClient.connection.attachListeners;
    const client = new QualificationClient(clientOptions);
    const gate = gates.get(client)!; resources.push(gate);
    // Explicit unit fixture: NOT a real handshake or CA-chain proof.
    const socket = new TLSSocket(new PassThrough()); resources.push(socket);
    socket.authorized = true;
    socket.getPeerCertificate = (() => ({ subjectaltname: `DNS:${target.host}` })) as any;
    client.connection.stream = socket;
    const commands: string[] = [], states: string[] = [];
    client.connection.on("commandComplete", (r: any) => commands.push(r.text));
    client.connection.on("readyForQuery", (r: any) => states.push(r.status));
    client.connection.attachListeners(socket);
    socket.emit("secureConnect");
    gate.bind(plan(), 42); gate.dispatch("COMMIT");
    const bytes = Buffer.concat([commit, ready]);
    socket.emit("data", bytes.subarray(0, 3)); socket.emit("data", bytes.subarray(3));
    expect(commands).toEqual(["COMMIT"]); expect(states).toEqual(["I"]);
    expect(client.connection.stream).toBe(socket);
    expect(client.listenerCount("error")).toBe(0); // No error concealer installed.
    expect(plainClient.connection.attachListeners).toBe(originalAttach);
    expect(new pg.Client().connection.attachListeners).toBe(originalAttach);
    gate.release(false);
    socket.emit("close"); expect(gate.destroyed).toBe(true);
    await new Promise<void>(resolve => setImmediate(resolve));
    expect(socket.listenerCount("data")).toBe(0);
  });
  it("controlled peer mismatch stops bytes before parser delivery", () => {
    const { QualificationClient, gates } = qualificationClientFactory(target);
    const client = new QualificationClient(clientOptions);
    const gate = gates.get(client)!; resources.push(gate);
    const socket = new TLSSocket(new PassThrough()); resources.push(socket);
    socket.on("error", () => {}); // Unit fixture socket, no live driver error owner.
    socket.authorized = true;
    socket.getPeerCertificate = (() => ({ subjectaltname: "DNS:wrong.example" })) as any;
    client.connection.stream = socket;
    const onCommand = vi.fn(); client.connection.on("commandComplete", onCommand);
    client.connection.attachListeners(socket); socket.emit("secureConnect");
    socket.emit("data", commit);
    expect(gate.destroyed).toBe(true); expect(onCommand).not.toHaveBeenCalled();
  });
  it("real driver's leased-client error remains observable rather than swallowed", () => {
    const { QualificationClient, gates } = qualificationClientFactory(target);
    const client = new QualificationClient(clientOptions); resources.push(gates.get(client)!);
    client._attachListeners(client.connection); // Driver lifecycle listeners, no connect.
    expect(client.listenerCount("error")).toBe(0);
    expect(() => client.connection.emit("error", Error("fixture-transport-error")))
      .toThrow("fixture-transport-error");
    expect(client._queryable).toBe(false);
  });
  it("truncated protocol input aborts instead of flushing a partial frame", async () => {
    const { gate, output, destroySocket } = setup();
    gate.end(commit.subarray(0, 6));
    await new Promise<void>(resolve => setImmediate(resolve));
    expect(output).toEqual([]); expect(destroySocket).toHaveBeenCalledTimes(1);
    expect(gate.destroyed).toBe(true);
  });
  it("rejects plaintext or unverified TLS and insecure target overrides", () => {
    expect(() => verifyPeer(new PassThrough() as any, target.host)).toThrow();
    const socket = new TLSSocket(new PassThrough()); resources.push(socket);
    expect(() => verifyPeer(socket, target.host)).toThrow();
    expect(() => validateTarget({ ...target, ssl: false } as any)).toThrow();
    expect(() => validateTarget({ ...target, connectionString: "not-used" } as any)).toThrow();
    expect(() => validateTarget({ ...target, host: "localhost" })).toThrow();
  });
  it("dedicated pool construction/close performs no acquisition or SQL", async () => {
    const pool = createQualificationPool(target);
    pool.forOperation(plan());
    expect(() => pool.forOperation(plan())).toThrow();
    await pool.close();
    expect(() => pool.forOperation({ ...plan(), id: "after-close" })).toThrow();
  });
  it("observation intake is passive, independent and immutable, not commit proof", () => {
    const before: Observation = { operationId: "op", targetIdentity: "target", collectorIdentity: "collector",
      collectorConnectionId: "independent", observedAt: 1, freshTransaction: true,
      roots: [], categories: [], backendGone: false, complete: true };
    const after: Observation = { ...before, observedAt: 2, backendGone: true,
      roots: [{ id: "root", digest: sha256("exact-root") }],
      categories: [{ id: "category", rootId: "root", digest: sha256("exact-category") }] };
    const actor = { connectionId: "actor", operationId: "op", targetIdentity: "target",
      collectorIdentity: "collector" };
    const result = observationPair(before, after, actor);
    expect(result.nativeQualification).toBe(false); expect(Object.isFrozen(result.after.roots[0])).toBe(true);
    expect(() => observationPair(before, { ...after, collectorConnectionId: "actor" }, actor)).toThrow();
    expect(() => observationPair(before, { ...after, complete: false } as any, actor)).toThrow();
    expect(() => observationPair(before, { ...after, categories: [...after.categories, ...after.categories] }, actor)).toThrow();
  });
  it.each(["I", "T", "E"])("preserves ErrorResponse / ReadyForQuery(%s) without inventing a terminal result", status => {
    const { gate, output, destroySocket } = setup();
    const error = frame("E", Buffer.from("SERROR\0C57014\0Mfixture simulated error\0\0"));
    const bytes = Buffer.concat([error, frame("Z", Buffer.from(status))]);
    gate.write(bytes);
    expect(Buffer.concat(output)).toEqual(bytes); expect(destroySocket).not.toHaveBeenCalled();
    expect(gate.events.some(e => e.event === "SERVER_TERMINAL_FRAME")).toBe(false);
    expect(gate.events.some(e => e.event === "QUERY_ERROR_READY" && e.detail === status)).toBe(true);
    if (status === "I") gate.release(false);
    else {
      gate.release(false); // Still in a transaction: not a safely reusable connection.
      expect(gate.destroyed).toBe(true);
    }
  });
  it.each(["DROP", "DELAY"] as const)("does not apply %s to an error instead of a terminal frame", mode => {
    const { gate, output } = setup(mode);
    const bytes = Buffer.concat([frame("E", Buffer.from("SERROR\0C57014\0Merror\0\0")), ready]);
    gate.write(bytes);
    expect(Buffer.concat(output)).toEqual(bytes);
    expect(gate.events.some(e => e.event === "TARGET_NOT_REACHED" && e.detail === "ERROR_RESPONSE")).toBe(true);
    expect(gate.events.some(e => ["FRAME_WITHHELD", "FRAME_HELD"].includes(e.event))).toBe(false);
    gate.release(false);
  });
  it("allows only the next explicitly reviewed query after error recovery", () => {
    const destroy = vi.fn(), gate = new ReceiveGate(4096, 1024, destroy); resources.push(gate);
    const output: Buffer[] = []; gate.on("data", b => output.push(b));
    const statements = [sha256("fixture_query_error"), sha256("ROLLBACK")];
    gate.bind({ ...plan("PASS", "ROLLBACK"), statements,
      transcriptSha256: sha256(JSON.stringify(statements)) }, 42);
    gate.dispatch("fixture_query_error");
    const errorBytes = Buffer.concat([frame("E", Buffer.from("SERROR\0C57014\0Merror\0\0")),
      frame("Z", Buffer.from("E"))]);
    gate.write(errorBytes); expect(gate.destroyed).toBe(false);
    gate.dispatch("ROLLBACK"); gate.write(Buffer.concat([rollback, ready]));
    expect(Buffer.concat(output)).toEqual(Buffer.concat([errorBytes, rollback, ready]));
    gate.release(false); expect(destroy).not.toHaveBeenCalled();
  });
  it.each(["error-then-command", "duplicate-ready", "invalid-status", "successful-terminal-in-transaction"])(
    "fails closed on invalid %s sequence", sequence => {
      const { gate, output } = setup();
      const error = frame("E", Buffer.from("SERROR\0C57014\0Merror\0\0"));
      const bytes = sequence === "error-then-command" ? Buffer.concat([error, commit, ready]) :
        sequence === "duplicate-ready" ? Buffer.concat([commit, ready, ready]) :
        Buffer.concat([error, frame("Z", Buffer.from("X"))]);
      gate.write(sequence === "successful-terminal-in-transaction" ?
        Buffer.concat([commit, frame("Z", Buffer.from("T"))]) : bytes);
      expect(gate.destroyed).toBe(true);
      if (sequence === "error-then-command") expect(Buffer.concat(output)).toEqual(error);
    });
  it("destroy and invalidate dispose the actual owned socket exactly once", () => {
    const { gate, destroySocket } = setup("DELAY");
    gate.write(commit); gate.destroy(); gate.destroy();
    gate.invalidate("REPEATED_CLEANUP");
    expect(destroySocket).toHaveBeenCalledTimes(1);
  });
  it("unsupported harness cancellation is blocked without connecting and cleans the unconnected helper", async () => {
    const factory = qualificationClientFactory(target);
    const client = new factory.QualificationClient(clientOptions);
    expect(factory.active.size).toBe(1);
    expect(() => client.cancel()).toThrow(/lacks verified TLS/);
    await new Promise<void>(resolve => setImmediate(resolve));
    expect(client.connection.stream.destroyed).toBe(true);
    expect(factory.active.size).toBe(0);
    expect(factory.gates.get(client)!.events.some(e => e.event === "CANCEL_TRANSPORT_UNQUALIFIED")).toBe(true);
    expect(client.connection.stream.listenerCount("close")).toBe(0);
    expect(client.listenerCount("end")).toBe(0);
    await factory.close(); await factory.close();
  });
  it("factory shutdown handles unconnected/manual/error destruction and refuses new clients", async () => {
    const factory = qualificationClientFactory(target);
    const unconnected = new factory.QualificationClient(clientOptions);
    const manual = new factory.QualificationClient(clientOptions);
    const errored = new factory.QualificationClient(clientOptions);
    // Unit fixture owns this expected socket error; no real connection/credentials.
    errored.connection.stream.on("error", () => {});
    factory.gates.get(manual)!.destroy();
    factory.gates.get(errored)!.abort("fixture error");
    await factory.close(); await factory.close();
    expect(factory.active.size).toBe(0);
    for (const client of [unconnected, manual, errored]) {
      expect(client.connection.stream.destroyed).toBe(true);
      expect(client.connection.stream.listenerCount("close")).toBe(0);
      expect(client.listenerCount("end")).toBe(0);
      expect(factory.gates.get(client)!.closed).toBe(true);
    }
    expect(() => new factory.QualificationClient(clientOptions)).toThrow("factory closed");
  });
  it("repeated public-pool close returns the same completion, not premature success", async () => {
    const pool = createQualificationPool(target);
    const first = pool.close(), second = pool.close();
    expect(second).toBe(first);
    await first;
    expect(pool.close()).toBe(first);
  });
});

/** No native connect: close/error events are explicitly SIMULATED controls. */
function stalledCleanupControl(options: { closedFlag?: boolean; destroyThrows?: boolean } = {}) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  const { gate } = setup();
  const socket = new Socket();
  socket.pause(); // This inert fixture has no native handle/read/connect lifecycle.
  const nativeConnectListeners = socket.listeners("connect");
  const nativeDestroy = socket.destroy.bind(socket);
  socket.connect = (() => socket) as any;
  socket.destroy = vi.fn(() => {
    if (options.destroyThrows) throw Error("private disposal diagnostic");
    return socket;
  }) as any;
  if (options.closedFlag) Object.defineProperty(socket, "closed", { configurable: true, get: () => true });
  resources.push({ destroy: () => {
    socket.emit("close"); // Dispose the simulated lifetime owner, then the unused native object.
    delete (socket as any).closed;
    socket.destroy = nativeDestroy; nativeDestroy();
  } });
  gate.cancellation.acquire({ binding: { ...cancellationIdentity,
    operationDeadlineAt: performance.now() + 1000 }, attemptId: "cleanup-negative",
    deadlineAt: performance.now() + 100 });
  let settlements = 0;
  const pending = sendCancellation(gate.cancellation, {
    host: target.host, port: target.port, ca: target.ca, connectionTimeoutMs: 10,
    revalidate: () => {}, capabilityPacket: () => { throw Error("No TLS/capability dispatch authorized"); },
    testIO: { evidenceKind: "SIMULATED", socket: () => socket },
  });
  void pending.then(() => settlements++);
  return { gate, socket, pending, nativeConnectListeners, settlements: () => settlements };
}

describe("bounded cancellation cleanup negatives — socket-free and SIMULATED", () => {
  it("settles at the cleanup bound when close never arrives, retaining only socket-lifetime ownership", async () => {
    const c = stalledCleanupControl();
    await vi.advanceTimersByTimeAsync(10);
    expect(c.settlements()).toBe(0); // Transport deadline is not cleanup confirmation.
    await vi.advanceTimersByTimeAsync(10);
    const receipt = await c.pending;
    expect(receipt.reason).toBe("TIMEOUT");
    expect(receipt.cleanup).toMatchObject({ status: "DEADLINE_EXPIRED", deadlineAt: 20,
      socketsOwned: 1, closeEventsObserved: 0, socketsClosed: false,
      listenersRemoved: true, timerCleared: true, pendingCloseGuards: 1,
      uncertainty: "LOCAL_CLOSE_UNCONFIRMED_AND_BACKEND_OUTCOME_UNKNOWN" });
    expect(receipt.outcome).toBe("UNKNOWN"); expect(receipt.nativeQualification).toBe(false);
    expect(c.settlements()).toBe(1);
    expect(c.socket.listenerCount("data")).toBe(0);
    expect(c.socket.listeners("connect")).toEqual(c.nativeConnectListeners);
    expect(c.socket.listeners("error").map(listener => listener.name)).toEqual(["cancellationLateErrorOwner"]);
    expect(c.socket.listenerCount("close")).toBe(1);
    expect(vi.getTimerCount()).toBe(1); // Only the original gate deadline remains.
    c.gate.release(true); expect(vi.getTimerCount()).toBe(0);
  });
  it("never treats a closed flag or destruction request as an observed close", async () => {
    const c = stalledCleanupControl({ closedFlag: true });
    await vi.advanceTimersByTimeAsync(20);
    const receipt = await c.pending;
    expect(c.socket.closed).toBe(true);
    expect(receipt.cleanup.status).toBe("DEADLINE_EXPIRED");
    expect(receipt.cleanup.socketsClosed).toBe(false);
    expect(receipt.cleanup.closeEventsObserved).toBe(0);
  });
  it("confirms an actual delayed close before the bound and clears the cleanup timer", async () => {
    const c = stalledCleanupControl();
    await vi.advanceTimersByTimeAsync(19);
    expect(c.settlements()).toBe(0);
    c.socket.emit("close");
    const receipt = await c.pending;
    expect(receipt.cleanup).toMatchObject({ status: "CLOSE_CONFIRMED", closeEventsObserved: 1,
      socketsClosed: true, pendingCloseGuards: 0, timerCleared: true });
    expect(c.socket.listenerCount("close")).toBe(0);
    expect(c.socket.listenerCount("error")).toBe(0);
    expect(vi.getTimerCount()).toBe(1);
    c.gate.release(true); expect(vi.getTimerCount()).toBe(0);
  });
  it("late close beyond the deadline removes detached ownership without revising or settling the receipt twice", async () => {
    const c = stalledCleanupControl();
    await vi.advanceTimersByTimeAsync(20);
    const receipt = await c.pending, before = JSON.stringify(receipt);
    await vi.advanceTimersByTimeAsync(15);
    c.socket.emit("close"); c.socket.emit("close");
    await Promise.resolve();
    expect(JSON.stringify(receipt)).toBe(before);
    expect(Object.isFrozen(receipt)).toBe(true); expect(Object.isFrozen(receipt.cleanup)).toBe(true);
    expect(c.settlements()).toBe(1);
    expect(c.socket.listenerCount("error")).toBe(0);
    expect(c.socket.listenerCount("close")).toBe(0);
  });
  it("owns late errors after timeout until late close, without leaking private diagnostics into issued evidence", async () => {
    const c = stalledCleanupControl();
    await vi.advanceTimersByTimeAsync(20);
    const receipt = await c.pending, before = JSON.stringify(receipt);
    expect(() => c.socket.emit("error", Error("private late diagnostic"))).not.toThrow();
    expect(() => c.socket.emit("error", Error("another private late diagnostic"))).not.toThrow();
    c.socket.emit("close");
    expect(JSON.stringify(receipt)).toBe(before);
    expect(JSON.stringify(receipt)).not.toContain("private");
    expect(c.socket.listenerCount("error")).toBe(0);
    expect(c.socket.listenerCount("close")).toBe(0);
    expect(c.settlements()).toBe(1);
  });
  it("distinguishes an error during cleanup from confirmed close and settles only once", async () => {
    const c = stalledCleanupControl();
    await vi.advanceTimersByTimeAsync(10);
    c.socket.emit("error", Error("private cleanup diagnostic"));
    c.socket.emit("error", Error("repeated private cleanup diagnostic"));
    expect(c.settlements()).toBe(0);
    c.socket.emit("close");
    const receipt = await c.pending;
    expect(receipt.reason).toBe("TIMEOUT");
    expect(receipt.cleanup.transportErrorsObserved).toBe(true);
    expect(receipt.cleanup.status).toBe("CLOSE_CONFIRMED");
    expect(receipt.cleanup.uncertainty).toBe("BACKEND_OUTCOME_UNKNOWN");
    expect(receipt.outcome).toBe("UNKNOWN");
    await vi.advanceTimersByTimeAsync(20);
    expect(c.settlements()).toBe(1); expect(JSON.stringify(receipt)).not.toContain("private");
  });
  it("a destruction exception cannot prevent bounded settlement or claim closure", async () => {
    const c = stalledCleanupControl({ destroyThrows: true });
    await vi.advanceTimersByTimeAsync(20);
    const receipt = await c.pending;
    expect(receipt.cleanup.disposalErrorsObserved).toBe(true);
    expect(receipt.cleanup.status).toBe("DEADLINE_EXPIRED");
    expect(receipt.cleanup.socketsClosed).toBe(false);
    expect(receipt.cleanup.closeEventsObserved).toBe(0);
    expect(JSON.stringify(receipt)).not.toContain("private disposal diagnostic");
    expect(c.settlements()).toBe(1);
  });
  it("incomplete cleanup never permits dispatch, healthy release, rebind or another attempt", async () => {
    const c = stalledCleanupControl();
    await vi.advanceTimersByTimeAsync(20);
    const receipt = await c.pending;
    expect(receipt.cleanup.status).toBe("DEADLINE_EXPIRED");
    expect(c.gate.cancellation.state).toBe("LOCALLY_SETTLED");
    expect(c.gate.cancellation.quarantined).toBe(true);
    expect(() => c.gate.dispatch("COMMIT")).toThrow(/quarantine/);
    expect(() => c.gate.release(false)).toThrow(/quarantine/);
    expect(() => c.gate.bind(plan(), 42)).toThrow(/quarantine/);
    expect(() => c.gate.cancellation.acquire(c.gate.cancellation.attempt!)).toThrow();
    c.socket.emit("close"); // Sender's later close is not target recovery.
    expect(c.gate.cancellation.state).toBe("LOCALLY_SETTLED");
    expect(() => c.gate.release(false)).toThrow(/quarantine/);
    c.gate.release(true);
    expect(c.gate.cancellation.state).toBe("DISPOSED");
    expect(c.gate.cancellation.quarantined).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});

const cancellationIdentity: CancellationBinding = Object.freeze({
  sessionIncarnation: "local-session", capabilityReference: "opaque-reference",
  physicalClientId: "local-client", leaseId: "lease", operationId: "op", phase: "current",
  statementOrdinal: 0, statementDigest: sha256("COMMIT"), transcriptSha256: sha256("transcript"),
  queryIdentity: "local-query", backendPid: 42, localRouteId: "reviewed-local-route",
  operationDeadlineAt: performance.now() + 60_000,
});

function fakeCancellationIO(write: (packet: Buffer) => void = () => {}) {
  let tlsSocket: TLSSocket;
  const raw = new Socket();
  raw.connect = (() => { queueMicrotask(() => raw.emit("connect")); return raw; }) as any;
  raw.write = (() => { queueMicrotask(() => raw.emit("data", Buffer.from("S"))); return true; }) as any;
  const io: CancellationTestIO = {
    evidenceKind: "SIMULATED", socket: () => raw,
    tls: () => {
      tlsSocket = new TLSSocket(new PassThrough());
      tlsSocket.authorized = true;
      tlsSocket.getPeerCertificate = (() => ({ subjectaltname: `DNS:${target.host}` })) as any;
      tlsSocket.write = ((packet: Buffer, callback: (error?: Error) => void) => {
        write(packet); callback(); queueMicrotask(() => tlsSocket.destroy()); return true;
      }) as any;
      queueMicrotask(() => tlsSocket.emit("secureConnect"));
      return tlsSocket;
    },
  };
  return { io, raw, tls: () => tlsSocket! };
}

/** Controlled original-session events only; no network/login/SQL performed. */
function simulatedOriginalSession(io?: CancellationTestIO) {
  const factory = qualificationClientFactory(target, io);
  const client = new factory.QualificationClient(clientOptions);
  const gate = factory.gates.get(client)!;
  const socket = new TLSSocket(new PassThrough());
  resources.push(gate, socket);
  socket.authorized = true;
  socket.getPeerCertificate = (() => ({ subjectaltname: `DNS:${target.host}` })) as any;
  client.connection.stream = socket; client.connection.attachListeners(socket);
  socket.emit("secureConnect");
  const targetClosed = new Promise<void>(resolve => socket.once("close", resolve));
  client.connection.emit("backendKeyData", { processID: 42, secretKey: 198765432 });
  client.processID = 42; client.secretKey = 198765432; client._connected = true;
  client.emit("connect");
  gate.bind(plan(), 42); gate.dispatch("COMMIT");
  client._activeQuery = {};
  return { factory, client, gate, socket, targetClosed };
}

describe("one-shot cancellation controls — socket-free, SIMULATED, never native proof", () => {
  it("commits an immutable fence and denies every healthy path before asynchronous work", () => {
    const { gate } = setup();
    const attempt = { binding: { ...cancellationIdentity }, attemptId: "one", deadlineAt: performance.now() + 500 };
    gate.cancellation.acquire(attempt);
    attempt.binding.operationId = "changed";
    expect(gate.cancellation.attempt!.binding.operationId).toBe("op");
    expect(Object.isFrozen(gate.cancellation.attempt!.binding)).toBe(true);
    expect(gate.cancellation.state).toBe("FENCED");
    expect(() => gate.dispatch("COMMIT")).toThrow(/quarantine/);
    expect(() => gate.release(false)).toThrow(/quarantine/);
    expect(() => gate.bind(plan(), 42)).toThrow(/quarantine/);
    expect(() => gate.cancellation.acquire(attempt)).toThrow();
    gate.write(Buffer.concat([commit, ready]));
    expect(gate.cancellation.state).toBe("FENCED"); // ReadyForQuery never clears it.
    gate.cancellation.beginTransport(); gate.cancellation.settle();
    expect(gate.cancellation.state).toBe("LOCALLY_SETTLED");
    expect(() => gate.release(false)).toThrow();
    gate.release(true);
    expect(gate.cancellation.state).toBe("DISPOSED");
  });
  it("rechecks quarantine after an eligibility callback re-enters dispatch", () => {
    const gate = new ReceiveGate(4096, 1024, () => {}); resources.push(gate);
    gate.bind({ ...plan(), eligible: () => {
      gate.cancellation.acquire({ binding: cancellationIdentity, attemptId: "reentrant",
        deadlineAt: performance.now() + 100 }); return true;
    } }, 42);
    expect(() => gate.dispatch("COMMIT")).toThrow(/quarantine/);
  });
  it.each(["leaseId", "operationId", "queryIdentity", "sessionIncarnation", "localRouteId"] as const)(
    "rejects stale %s before any transport is created", field => {
      const create = vi.fn(() => new Socket());
      const { factory, client, gate } = simulatedOriginalSession({ evidenceKind: "SIMULATED", socket: create });
      const b = factory.cancellationBinding(client);
      expect(() => factory.requestCancellation(client, { ...b, [field]: "stale" }, "attempt")).toThrow(/Stale/);
      expect(create).not.toHaveBeenCalled(); expect(gate.cancellation.state).toBe("ELIGIBLE");
    });
  it("rejects missing original authentication, queued work, mutated backend and unreviewed fields", () => {
    const inert = qualificationClientFactory(target);
    const client = new inert.QualificationClient(clientOptions); resources.push(inert.gates.get(client)!);
    expect(() => inert.cancellationBinding(client)).toThrow(/Authenticated/);
    const s = simulatedOriginalSession();
    const b = s.factory.cancellationBinding(s.client);
    s.client._queryQueue.push({});
    expect(() => s.factory.requestCancellation(s.client, b, "queue")).toThrow(/session/);
    s.client._queryQueue.length = 0; s.client.processID++;
    expect(() => s.factory.requestCancellation(s.client, b, "pid")).toThrow(/session/);
    s.client.processID--;
    expect(() => s.factory.requestCancellation(s.client, { ...b, secretKey: "never echo" } as any, "extra"))
      .toThrow(/Unreviewed/);
  });
  it("completion observed before acquisition denies transport without fencing", () => {
    const { factory, client, gate, socket } = simulatedOriginalSession();
    const b = factory.cancellationBinding(client);
    socket.emit("data", Buffer.concat([commit, ready]));
    expect(() => factory.requestCancellation(client, b, "completed")).toThrow(/outstanding/);
    expect(gate.cancellation.state).toBe("ELIGIBLE");
  });
  it("acquires synchronously, rejects duplicates, and leaves caller binding mutation ineffective", async () => {
    const { io } = fakeCancellationIO();
    const { factory, client, gate, targetClosed } = simulatedOriginalSession(io);
    const b = { ...factory.cancellationBinding(client) };
    const receipt = factory.requestCancellation(client, b, "first");
    expect(gate.cancellation.quarantined).toBe(true);
    b.operationId = "caller-mutated";
    expect(() => factory.requestCancellation(client, b, "second")).toThrow(/quarantine/);
    const result = await receipt;
    expect(result.attempt.binding.operationId).not.toBe("caller-mutated");
    expect(result.outcome).toBe("UNKNOWN"); expect(result.nativeQualification).toBe(false);
    expect(gate.cancellation.state).toBe("LOCALLY_SETTLED");
    expect(() => client.query("COMMIT")).toThrow(/quarantine/);
    gate.release(true);
  });
  it("write throw is possibly transmitted and all owned transport listeners are removed", async () => {
    const control = fakeCancellationIO(() => { throw Error("private diagnostic must not escape"); });
    const { factory, client, gate } = simulatedOriginalSession(control.io);
    const result = await factory.requestCancellation(client, factory.cancellationBinding(client), "write-failure");
    expect(result.reason).toBe("WRITE_FAILED"); expect(result.mayHaveTransmitted).toBe(true);
    expect(result.cleanup).toMatchObject({ status: "CLOSE_CONFIRMED",
      listenersRemoved: true, timerCleared: true, socketsClosed: true, pendingCloseGuards: 0 });
    expect(control.raw.listenerCount("data")).toBe(0); expect(control.raw.listenerCount("error")).toBe(0);
    expect(control.tls().listenerCount("secureConnect")).toBe(0);
    const serialized = JSON.stringify(result);
    expect(serialized.includes("198765432")).toBe(false);
    expect(serialized.includes("private diagnostic")).toBe(false);
    expect(serialized.includes("secretKey")).toBe(false);
    const assessment = assessCancellationEvidence(result, {
      attemptId: "write-failure", sessionIncarnation: result.attempt.binding.sessionIncarnation,
      leaseId: result.attempt.binding.leaseId, operationId: result.attempt.binding.operationId,
      statementOrdinal: result.attempt.binding.statementOrdinal, source: "SIMULATED",
      reportedOutcome: "CANCELLATION", backendGone: true, secretKey: "never copy",
    } as any);
    expect(assessment).toEqual({ outcome: "UNKNOWN", nativeQualification: false,
      correlated: true, terminalEvidence: "UNVERIFIED" });
    expect(JSON.stringify(assessment)).not.toContain("never copy");
    gate.release(true);
  });
  it("disposal during the attempt aborts the sender without synthesizing terminal evidence", async () => {
    const { io } = fakeCancellationIO();
    const { factory, client, gate, targetClosed } = simulatedOriginalSession(io);
    const pending = factory.requestCancellation(client, factory.cancellationBinding(client), "dispose");
    gate.release(true);
    const receipt = await pending;
    expect(receipt.reason).toBe("INVALIDATED"); expect(receipt.mayHaveTransmitted).toBe(false);
    await targetClosed;
    expect(receipt.outcome).toBe("UNKNOWN"); expect(gate.cancellation.state).toBe("DISPOSED");
  });
});
