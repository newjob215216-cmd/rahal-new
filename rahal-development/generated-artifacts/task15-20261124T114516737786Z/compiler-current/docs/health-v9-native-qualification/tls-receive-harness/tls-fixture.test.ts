import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { certificates, fixturePool, operation, protocolPeer, until } from "./tls-fixture";
import type { ReceiveGate } from "./gate";
import { sha256 } from "./baseline";
import { connect as connectTLS } from "node:tls";
import { assessCancellationEvidence } from "./cancellation";

let certs: ReturnType<typeof certificates>;
const cleanup: (() => Promise<unknown>)[] = [];
beforeAll(() => { certs = certificates(); });
afterEach(async () => { for (const close of cleanup.splice(0).reverse()) await close(); });
afterAll(() => certs.close());
async function setup(response?: Parameters<typeof protocolPeer>[0]["response"],
  certificate: "valid" | "wrong-host" | "untrusted" = "valid") {
  const peer = await protocolPeer({ key: certs.key, cert: certs.cert(certificate), response });
  cleanup.push(() => peer.close());
  const actor = fixturePool(certs.ca, peer.port); cleanup.push(() => actor.close());
  return { peer, actor };
}
function bind(actor: ReturnType<typeof fixturePool>, client: any,
  plan: ReturnType<typeof operation>): ReceiveGate {
  return actor.factory.bindLease(client, plan);
}

describe("REAL loopback TLS + SIMULATED PostgreSQL protocol; NOT native qualification", () => {
  it.each(["coalesced", "fragmented"] as const)("PASS preserves %s delivery over CA/hostname-verified TLS", async response => {
    const { peer, actor } = await setup(response);
    const client = await actor.acquire();
    const socket = client.connection.stream;
    expect(socket.encrypted).toBe(true); expect(socket.authorized).toBe(true);
    expect(socket.servername).toBe(actor.target.host);
    const gate = bind(actor, client, operation("PASS"));
    const result = await client.query("COMMIT"); // Peer observes Q; executes no SQL.
    expect(result.command).toBe("COMMIT");
    expect(gate.events.filter(e => e.event === "TLS_VERIFIED")).toHaveLength(1);
    expect(gate.events.some(e => e.event === "READY_FOR_QUERY_FORWARDED")).toBe(true);
    expect(peer.observations.terminalFramesSent).toBe(1);
    expect(peer.observations.tlsHandshakes).toBe(1);
    expect(actor.routes).toEqual([{ host: "127.0.0.1", port: peer.port }]);
    actor.release(client, false);
    const again = await actor.acquire(); expect(again).toBe(client);
    bind(actor, again, operation("PASS", { id: "second-explicit-operation" }));
    expect((await again.query("COMMIT")).command).toBe("COMMIT");
    actor.release(again, true);
    await until(() => actor.active.size === 0 && peer.sockets.size === 0);
    expect(actor.clientErrors).toEqual([]); expect(actor.poolErrors).toEqual([]);
    expect(socket.listenerCount("data")).toBe(0);
  });
  it.each(["wrong-host", "untrusted"] as const)("rejects real %s certificates before protocol startup", async certificate => {
    const { peer, actor } = await setup(undefined, certificate);
    await expect(actor.acquire()).rejects.toThrow(certificate === "wrong-host" ?
      /Hostname|certificate.*altnames/i : /certificate|issuer|verify/i);
    await until(() => peer.sockets.size === 0 && actor.active.size === 0);
    expect(peer.observations.startupMessages).toBe(0);
    expect(peer.observations.queryMessages).toBe(0);
    expect(actor.pool.totalCount).toBe(0);
    expect(actor.clients[0].connection.stream.listenerCount("secureConnect")).toBe(0);
    expect(actor.clients[0].listenerCount("end")).toBe(0);
    expect(actor.routes.every(r => r.host === "127.0.0.1" && r.port === peer.port)).toBe(true);
  });
  it("DROP rejects the real driver wait without delivering C/Z or fabricating a Result", async () => {
    const { peer, actor } = await setup();
    const client = await actor.acquire(); const gate = bind(actor, client, operation("DROP"));
    let delivered = false;
    await expect(client.query("COMMIT").then((r: any) => { delivered = true; return r; }))
      .rejects.toThrow(/terminated|closed/i);
    expect(delivered).toBe(false);
    expect(peer.observations.terminalFramesSent).toBe(1); // Simulated peer reply, not DB commit.
    expect(gate.events.some(e => e.event === "FRAME_WITHHELD")).toBe(true);
    expect(gate.events.some(e => e.event === "TERMINAL_FRAME_FORWARDED")).toBe(false);
    expect(gate.events.some(e => e.event === "READY_FOR_QUERY_FORWARDED")).toBe(false);
    actor.release(client, true);
    await until(() => actor.pool.totalCount === 0 && peer.sockets.size === 0);
    expect(actor.clientErrors.length).toBeGreaterThan(0); // Explicit fixture owner records leased error.
  });
  it("DELAY delivers the actual parsed Result only after the bounded hold", async () => {
    const { actor } = await setup("fragmented");
    const client = await actor.acquire(); const gate = bind(actor, client, operation("DELAY"));
    let delivered = false;
    const pending = client.query("COMMIT").then((r: any) => { delivered = true; return r; });
    await until(() => gate.events.some(e => e.event === "FRAME_HELD"));
    expect(delivered).toBe(false);
    expect((await pending).command).toBe("COMMIT");
    const hold = gate.events.find(e => e.event === "FRAME_HELD")!.at;
    const release = gate.events.find(e => e.event === "DELAY_RELEASE_ATTEMPT")!.at;
    expect(release - hold).toBeGreaterThanOrEqual(90);
    actor.release(client, true);
  });
  it("DELAY revocation discards late frames and rejects the real pending query", async () => {
    const { actor } = await setup();
    const client = await actor.acquire(); let eligible = true;
    const gate = bind(actor, client, operation("DELAY", { eligible: () => eligible }));
    const pending = client.query("COMMIT");
    const rejection = expect(pending).rejects.toThrow(/terminated|closed/i);
    await until(() => gate.events.some(e => e.event === "FRAME_HELD"));
    eligible = false;
    await rejection;
    expect(gate.events.some(e => e.event === "LATE_FRAMES_DISCARDED")).toBe(true);
    expect(gate.events.some(e => e.event === "TERMINAL_FRAME_FORWARDED")).toBe(false);
    actor.release(client, true);
    await until(() => actor.active.size === 0);
  });
  it("silent peer triggers a real monotonic operation deadline and bounded disposal", async () => {
    const { peer, actor } = await setup("silent");
    const client = await actor.acquire();
    const gate = bind(actor, client, operation("PASS", { deadlineAt: performance.now() + 80 }));
    await expect(client.query("COMMIT")).rejects.toThrow(/terminated|closed/i);
    expect(gate.events.some(e => e.event === "OPERATION_DEADLINE")).toBe(true);
    expect(peer.observations.terminalFramesSent).toBe(0);
    actor.release(client, true);
    await until(() => actor.active.size === 0 && peer.sockets.size === 0);
  });
  it("peer disconnect causes real socket/client error and removes the destroyed pool lease", async () => {
    const { peer, actor } = await setup("reset");
    const client = await actor.acquire(); const gate = bind(actor, client, operation("PASS"));
    await expect(client.query("COMMIT")).rejects.toThrow();
    actor.release(client, true);
    await until(() => actor.active.size === 0 && peer.sockets.size === 0);
    expect(gate.destroyed).toBe(true); expect(actor.pool.totalCount).toBe(0);
    expect(actor.clientErrors.length).toBeGreaterThan(0);
  });
  it("DELAY propagates backpressure to the REAL TLS socket while a large reply is held", async () => {
    const { peer, actor } = await setup("flood");
    const client = await actor.acquire();
    const gate = bind(actor, client, operation("DELAY", { delayMs: 180 }));
    const pending = client.query("COMMIT");
    await until(() => gate.events.some(e => e.event === "FRAME_HELD"));
    await until(() => client.connection.stream.isPaused());
    expect(gate.writableLength + gate.readableLength).toBeLessThanOrEqual(actor.target.maxBytes);
    expect(peer.observations.writeBackpressure).toBeGreaterThan(0);
    expect((await pending).command).toBe("COMMIT");
    expect(client.connection.stream.isPaused()).toBe(false);
    actor.release(client, true);
  });
  it("real parsed ROLLBACK reply remains ROLLBACK, not a fabricated COMMIT fault", async () => {
    const { actor } = await setup("rollback");
    const client = await actor.acquire(); const gate = bind(actor, client, operation("DROP"));
    expect((await client.query("COMMIT")).command).toBe("ROLLBACK");
    expect(gate.events.some(e => e.event === "TARGET_NOT_REACHED")).toBe(true);
    expect(gate.destroyed).toBe(false); actor.release(client, true);
  });
  it("driver cancellation wire path is observed, but NOT certified as TLS-safe or DB cancellation", async () => {
    const { peer, actor } = await setup("cancel");
    const client = await actor.acquire(); const gate = bind(actor, client, operation("PASS"));
    const pending = client.query("COMMIT");
    const rejected = expect(pending).rejects.toMatchObject({ code: "57014" });
    await until(() => peer.observations.queryMessages === 1);
    // Unmodified installed driver is diagnostic-only and strictly loopback routed.
    // The qualification subclass now DENIES this unsupported transport.
    const cancelling = actor.rawDriverCancellationHelper();
    cancelling.cancel(client, client._getActiveQuery());
    await rejected;
    await until(() => peer.observations.cancellations.length === 1);
    expect(peer.observations.cancellations[0]).toEqual({
      pid: client.processID, keyMatched: true, encrypted: false,
    });
    await until(() => gate.events.some(e => e.event === "QUERY_ERROR_READY"));
    expect(gate.events.some(e => e.event === "ABORT")).toBe(false);
    expect(gate.events.some(e => e.event === "SERVER_TERMINAL_FRAME")).toBe(false);
    expect(client._queryable).toBe(true); expect(client.getTransactionStatus()).toBe("I");
    actor.release(client, false);
    const again = await actor.acquire(); expect(again).toBe(client);
    const statements = [sha256("ROLLBACK")];
    bind(actor, again, operation("PASS", { id: "explicit-following-operation", terminal: "ROLLBACK",
      statements, transcriptSha256: sha256(JSON.stringify(statements)) }));
    expect((await again.query("ROLLBACK")).command).toBe("ROLLBACK");
    actor.release(again, true);
    cancelling.connection.stream.destroy();
    await until(() => peer.sockets.size === 0);
    await new Promise<void>(resolve => setImmediate(resolve));
    expect(actor.active.size).toBe(0);
    expect(actor.clientErrors).toEqual([]);
  });
  it("qualification cancellation fails closed, opens no secondary connection and does not dispose the target", async () => {
    const { peer, actor } = await setup();
    const client = await actor.acquire();
    const helper = new actor.LoopbackOnlyClient({
      host: actor.target.host, port: actor.target.port,
      ssl: { ca: certs.ca, rejectUnauthorized: true, minVersion: "TLSv1.2" },
    });
    expect(() => helper.cancel()).toThrow(/lacks verified TLS/);
    await until(() => !actor.active.has(actor.gates.get(helper)!));
    expect(actor.routes).toHaveLength(1); expect(peer.observations.cancellations).toEqual([]);
    expect(client.connection.stream.destroyed).toBe(false);
    expect(helper.connection.stream.destroyed).toBe(true);
    bind(actor, client, operation("PASS"));
    expect((await client.query("COMMIT")).command).toBe("COMMIT");
    actor.release(client, true);
  });
  it("valid ErrorResponse / ReadyForQuery(E) permits only the explicit reviewed recovery query", async () => {
    const { actor } = await setup("error-recovery");
    const client = await actor.acquire();
    const statements = [sha256("fixture_query_error"), sha256("ROLLBACK")];
    const gate = bind(actor, client, operation("PASS", { terminal: "ROLLBACK",
      statements, transcriptSha256: sha256(JSON.stringify(statements)) }));
    await expect(client.query("fixture_query_error")).rejects.toMatchObject({ code: "57014" });
    await until(() => gate.events.some(e => e.event === "QUERY_ERROR_READY" && e.detail === "E"));
    expect(client.getTransactionStatus()).toBe("E"); expect(gate.destroyed).toBe(false);
    expect((await client.query("ROLLBACK")).command).toBe("ROLLBACK");
    expect(client.getTransactionStatus()).toBe("I");
    actor.release(client, false);
    expect(gate.events.some(e => e.event === "ABORT")).toBe(false);
    expect(actor.clientErrors).toEqual([]);
  });
  it("repeated factory shutdown disposes held TLS work, listeners and active entries", async () => {
    const { peer, actor } = await setup("silent");
    const client = await actor.acquire();
    const socket = client.connection.stream;
    const gate = bind(actor, client, operation("PASS"));
    const pending = client.query("COMMIT");
    const rejection = expect(pending).rejects.toThrow(/terminated|closed/i);
    await until(() => peer.observations.queryMessages === 1);
    await actor.factory.close(); await actor.factory.close(); await rejection;
    expect(actor.active.size).toBe(0); expect(gate.closed).toBe(true);
    expect(socket.destroyed).toBe(true); expect(socket.listenerCount("data")).toBe(0);
    expect(socket.listenerCount("secureConnect")).toBe(0);
    actor.release(client, true);
    await actor.close(); await actor.close();
    await until(() => peer.sockets.size === 0);
    expect(actor.pool.totalCount).toBe(0);
  });
});

async function cancellationSetup(options: Partial<Parameters<typeof protocolPeer>[0]> = {},
  overrides: Parameters<typeof fixturePool>[2] = {}) {
  const peer = await protocolPeer({ key: certs.key, cert: certs.cert("valid"), response: "cancel", ...options });
  cleanup.push(() => peer.close());
  const actor = fixturePool(certs.ca, peer.port, overrides);
  cleanup.push(() => actor.close());
  const client = await actor.acquire();
  const targetClosed = new Promise<void>(resolve => client.connection.stream.once("close", resolve));
  const gate = bind(actor, client, operation("PASS"));
  const pending = client.query("COMMIT");
  const settled = pending.then((result: any) => ({ kind: "NORMAL_PROTOCOL_REPLY", command: result.command }),
    (error: any) => ({ kind: "QUERY_ERROR", code: error.code }));
  await until(() => peer.observations.queryMessages === 1);
  return { peer, actor, client, gate, settled, targetClosed };
}
async function disposeCancellation(s: Awaited<ReturnType<typeof cancellationSetup>>) {
  s.actor.release(s.client, true);
  await s.targetClosed; // The close event, not Socket.closed's pre-event flag.
  await s.settled;
  await until(() => s.gate.closed && s.actor.pool.totalCount === 0 && s.client.connection.stream.closed);
  await until(() => s.actor.cancellationSockets.every(socket => socket.closed));
  expect(s.gate.cancellation.state).toBe("DISPOSED");
  for (const socket of s.actor.cancellationSockets) {
    expect(socket.listenerCount("data")).toBe(0);
    // Node TLS retains its own parent-socket error ownership. Remove our handlers only.
    expect(socket.listeners("error").map(listener => listener.name)).not.toContain("cancellationRawError");
  }
}

describe("one-shot TLS cancellation transport — SIMULATED backend, UNKNOWN native outcome", () => {
  it("uses verified TLS, privately matches the original capability, and quarantines every supported path", async () => {
    const s = await cancellationSetup();
    const b = s.actor.factory.cancellationBinding(s.client);
    expect(Object.isFrozen(b)).toBe(true);
    const result = s.actor.factory.requestCancellation(s.client, b, "verified-transport");
    expect(s.gate.cancellation.quarantined).toBe(true);
    expect(() => s.client.query("COMMIT")).toThrow(/quarantine/);
    expect(() => s.actor.release(s.client, false)).toThrow(/quarantine/);
    expect(() => s.client.release(false)).toThrow(/quarantine/);
    expect(() => s.gate.bind(operation("PASS", { id: "next" }), s.client.processID)).toThrow(/quarantine/);
    expect(() => s.actor.factory.requestCancellation(s.client, b, "duplicate")).toThrow(/quarantine/);
    const receipt = await result;
    expect(receipt.reason).toBe("TRANSPORT_CLOSED");
    expect(receipt.mayHaveTransmitted).toBe(true);
    expect(receipt.events.map(event => event.event)).toEqual([
      "TRANSPORT_ATTEMPTED", "TLS_VERIFIED", "CAPABILITY_WRITE_POSSIBLE", "LOCAL_CLEANUP",
    ]);
    expect(s.peer.observations.cancellations).toEqual([
      { pid: s.client.processID, keyMatched: true, encrypted: true },
    ]);
    expect(await s.settled).toEqual({ kind: "QUERY_ERROR", code: "57014" });
    expect(receipt.outcome).toBe("UNKNOWN"); expect(receipt.nativeQualification).toBe(false);
    expect(s.gate.cancellation.state).toBe("LOCALLY_SETTLED");
    expect(() => s.actor.release(s.client, false)).toThrow(/quarantine/);
    expect(JSON.stringify(receipt).includes("secretKey")).toBe(false);
    expect(JSON.stringify(receipt).includes(String(s.client.secretKey))).toBe(false);
    expect(assessCancellationEvidence(receipt, {
      attemptId: receipt.attempt.attemptId, sessionIncarnation: b.sessionIncarnation,
      leaseId: b.leaseId, operationId: b.operationId, statementOrdinal: b.statementOrdinal,
      source: "SIMULATED", reportedOutcome: "CANCELLATION",
    })).toEqual({ outcome: "UNKNOWN", nativeQualification: false, correlated: true,
      terminalEvidence: "UNVERIFIED" });
    await disposeCancellation(s);
    expect(() => s.gate.bind(operation("PASS"), s.client.processID)).toThrow(/quarantine/);
    // Removal, not reuse: the next borrower obtains a different physical session.
    const next = await s.actor.acquire();
    expect(next).not.toBe(s.client);
    s.actor.release(next, true);
  });
  it("normal completion during held TLS setup suppresses capability transmission, without unlocking", async () => {
    const s = await cancellationSetup({ cancellationNegotiation: "hold" });
    const b = s.actor.factory.cancellationBinding(s.client);
    const pending = s.actor.factory.requestCancellation(s.client, b, "completion-race");
    await until(() => s.peer.observations.cancellationHandshakesPending === 1);
    s.peer.completeCurrent();
    expect(await s.settled).toEqual({ kind: "NORMAL_PROTOCOL_REPLY", command: "COMMIT" });
    expect(s.gate.cancellation.quarantined).toBe(true);
    s.peer.releaseCancellationHandshake();
    const receipt = await pending;
    expect(receipt.reason).toBe("INVALIDATED"); expect(receipt.mayHaveTransmitted).toBe(false);
    expect(receipt.outcome).toBe("UNKNOWN"); expect(s.peer.observations.cancellations).toEqual([]);
    expect(() => s.actor.release(s.client, false)).toThrow(/quarantine/);
    await disposeCancellation(s);
  });
  it.each(["wrong-host", "untrusted"] as const)("rejects %s cancellation TLS before capability transmission", async cert => {
    const s = await cancellationSetup({ cancellationCert: certs.cert(cert) });
    const receipt = await s.actor.factory.requestCancellation(s.client,
      s.actor.factory.cancellationBinding(s.client), `tls-${cert}`);
    expect(receipt.reason).toBe("TLS_FAILED"); expect(receipt.mayHaveTransmitted).toBe(false);
    expect(s.peer.observations.cancellations).toEqual([]);
    expect(receipt.outcome).toBe("UNKNOWN");
    await disposeCancellation(s);
  });
  it.each(["reject", "disconnect", "silent"] as const)("bounds %s without plaintext fallback or success", async mode => {
    const s = await cancellationSetup({ cancellationNegotiation: mode });
    const receipt = await s.actor.factory.requestCancellation(s.client,
      s.actor.factory.cancellationBinding(s.client), `transport-${mode}`, performance.now() + 100);
    expect(receipt.reason).toBe(mode === "reject" ? "PROTOCOL_REJECTED" :
      mode === "disconnect" ? "DISCONNECTED" : "TIMEOUT");
    expect(receipt.mayHaveTransmitted).toBe(false);
    expect(s.peer.observations.cancellations).toEqual([]);
    expect(receipt.outcome).toBe("UNKNOWN"); expect(s.gate.cancellation.quarantined).toBe(true);
    await disposeCancellation(s);
  });
  it.each(["backend", "active-query", "queue"] as const)("revalidates %s immediately after authenticated TLS", async change => {
    let client: any, originalQuery: any;
    const s = await cancellationSetup({}, {
      tls: options => {
        const socket = connectTLS(options);
        socket.once("secureConnect", () => {
          if (change === "backend") client.processID++;
          if (change === "active-query") client._activeQuery = {};
          if (change === "queue") client._queryQueue.push({});
        });
        return socket;
      },
    });
    client = s.client;
    originalQuery = client._getActiveQuery();
    const receipt = await s.actor.factory.requestCancellation(client,
      s.actor.factory.cancellationBinding(client), `change-${change}`);
    expect(receipt.reason).toBe("INVALIDATED"); expect(receipt.mayHaveTransmitted).toBe(false);
    expect(s.peer.observations.cancellations).toEqual([]);
    // Restore diagnostic mutations for deterministic original-query cleanup.
    if (change === "backend") client.processID--;
    if (change === "queue") client._queryQueue.length = 0;
    if (change === "active-query") client._activeQuery = originalQuery;
    await disposeCancellation(s);
  });
  it("detects route mismatch before fencing and leaves normal protocol completion intact", async () => {
    const s = await cancellationSetup();
    const b = s.actor.factory.cancellationBinding(s.client);
    expect(() => s.actor.factory.requestCancellation(s.client,
      { ...b, localRouteId: "other-route" }, "wrong-route")).toThrow(/Stale/);
    expect(s.actor.cancellationSockets).toHaveLength(0);
    expect(s.gate.cancellation.state).toBe("ELIGIBLE");
    s.peer.completeCurrent(); await s.settled;
    s.actor.release(s.client, false);
  });
  it("real TLS write failure stays potentially transmitted and never reports cancellation", async () => {
    const s = await cancellationSetup({}, {
      tls: options => {
        const socket = connectTLS(options);
        socket.write = (() => { throw Error("private write failure"); }) as any;
        return socket;
      },
    });
    const receipt = await s.actor.factory.requestCancellation(s.client,
      s.actor.factory.cancellationBinding(s.client), "write-throw");
    expect(receipt.reason).toBe("WRITE_FAILED"); expect(receipt.mayHaveTransmitted).toBe(true);
    expect(receipt.outcome).toBe("UNKNOWN"); expect(JSON.stringify(receipt)).not.toContain("private write failure");
    await disposeCancellation(s);
  });
  it("old release closures cannot release a new lease on a reused physical client", async () => {
    const { actor } = await setup();
    const first = await actor.acquire();
    bind(actor, first, operation("PASS", { id: "first-lease" }));
    const staleRelease = first.release;
    await first.query("COMMIT"); actor.release(first, false);
    const next = await actor.acquire(); expect(next).toBe(first);
    bind(actor, next, operation("PASS", { id: "second-lease" }));
    expect(() => staleRelease(false)).toThrow(/Stale.*lease/);
    await next.query("COMMIT"); actor.release(next, true);
  });
  it("bounds a withheld TLS close event despite the closed flag, and owns late errors without revising evidence", async () => {
    let helper: ReturnType<typeof connectTLS>;
    let releaseClose: (() => void) | undefined;
    const s = await cancellationSetup({}, {
      tls: options => {
        helper = connectTLS(options);
        const emit = helper.emit.bind(helper);
        helper.emit = ((event: string | symbol, ...args: any[]) => {
          if (event === "close") {
            releaseClose = () => { releaseClose = undefined; emit(event, ...args); };
            return false;
          }
          return emit(event, ...args);
        }) as any; // SIMULATED event withholding on this helper only; real TLS verification unchanged.
        return helper;
      },
    });
    try {
      const receipt = await s.actor.factory.requestCancellation(s.client,
        s.actor.factory.cancellationBinding(s.client), "cleanup-held-close");
    expect(helper!.closed).toBe(true);
    expect(releaseClose).toBeTypeOf("function");
    expect(receipt.cleanup.status).toBe("DEADLINE_EXPIRED");
    expect(receipt.cleanup.socketsClosed).toBe(false);
    expect(receipt.cleanup.closeEventsObserved).toBeLessThan(receipt.cleanup.socketsOwned);
    expect(receipt.cleanup.timerCleared).toBe(true);
    expect(receipt.outcome).toBe("UNKNOWN"); expect(receipt.nativeQualification).toBe(false);
    expect(s.gate.cancellation.quarantined).toBe(true);
    expect(() => s.client.query("COMMIT")).toThrow(/quarantine/);
    expect(() => s.client.release(false)).toThrow(/quarantine/);
    expect(() => s.gate.bind(operation("PASS"), s.client.processID)).toThrow(/quarantine/);
    const before = JSON.stringify(receipt);
    expect(() => helper!.emit("error", Error("private late TLS cleanup diagnostic"))).not.toThrow();
    releaseClose!();
    expect(JSON.stringify(receipt)).toBe(before);
    expect(helper!.listeners("error").map(listener => listener.name)).not.toContain("cancellationLateErrorOwner");
      expect(helper!.listeners("close").map(listener => listener.name)).not.toContain("cancellationLateCloseOwner");
    } finally {
      releaseClose?.();
      await disposeCancellation(s);
    }
  });
});
