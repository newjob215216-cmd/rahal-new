import { Socket } from "node:net";
import { connect as connectTLS, TLSSocket, checkServerIdentity, type ConnectionOptions } from "node:tls";

export type CancellationBinding = Readonly<{
  sessionIncarnation: string; capabilityReference: string; physicalClientId: string;
  leaseId: string; operationId: string; phase: string; statementOrdinal: number;
  statementDigest: string; transcriptSha256: string; queryIdentity: string;
  backendPid: number; localRouteId: string; operationDeadlineAt: number;
}>;
export type CancellationAttempt = Readonly<{
  binding: CancellationBinding; attemptId: string; deadlineAt: number;
}>;
export type CancellationState = "ELIGIBLE" | "FENCED" | "TRANSPORT_ATTEMPTED" |
  "LOCALLY_SETTLED" | "DISPOSED";

/** One authoritative lifetime fence. Disposal never means backend termination. */
export class CancellationFence {
  #state: CancellationState = "ELIGIBLE";
  #attempt?: CancellationAttempt;
  #targetDisposed = false;
  #targetInvalid = false;
  #controller = new AbortController();
  get state() { return this.#state; }
  get quarantined() { return this.#attempt !== undefined; }
  get attempt() { return this.#attempt; }
  get signal() { return this.#controller.signal; }
  acquire(attempt: CancellationAttempt) {
    if (this.#state !== "ELIGIBLE" || this.#targetInvalid ||
        !attempt.attemptId || attempt.attemptId.length > 128 ||
        !Number.isFinite(attempt.deadlineAt) || attempt.deadlineAt <= performance.now() ||
        attempt.deadlineAt > attempt.binding.operationDeadlineAt)
      throw Error("Cancellation attempt denied");
    this.#attempt = Object.freeze({ ...attempt, binding: Object.freeze({ ...attempt.binding }) });
    this.#state = "FENCED"; // No callback or await occurs during this commit.
  }
  assertUsable() {
    if (this.quarantined || this.#targetInvalid) throw Error("Cancellation quarantine");
  }
  beginTransport() {
    if (this.#state !== "FENCED" || this.#targetInvalid) throw Error("Cancellation transport denied");
    this.#state = "TRANSPORT_ATTEMPTED";
  }
  settle() {
    if (!this.#attempt) throw Error("Cancellation not acquired");
    this.#state = this.#targetDisposed ? "DISPOSED" : "LOCALLY_SETTLED";
  }
  disposeTarget() {
    this.#targetDisposed = true;
    this.invalidateTarget();
    if (!this.#attempt || this.#state === "LOCALLY_SETTLED") this.#state = "DISPOSED";
  }
  invalidateTarget() {
    this.#targetInvalid = true;
    this.#controller.abort();
  }
}

export type CancellationReason = "TRANSPORT_CLOSED" | "TLS_FAILED" | "CONNECT_FAILED" |
  "INVALIDATED" | "TIMEOUT" | "DISCONNECTED" | "WRITE_FAILED" | "PROTOCOL_REJECTED";
export type CancellationReceipt = Readonly<{
  attempt: CancellationAttempt; evidenceKind: "SIMULATED" | "LOCAL_TRANSPORT";
  outcome: "UNKNOWN"; nativeQualification: false; backendEvidence: "NOT_ACQUIRED";
  reason: CancellationReason; mayHaveTransmitted: boolean;
  events: readonly Readonly<{ event: string; at: number }>[];
  cleanup: Readonly<{
    status: "CLOSE_CONFIRMED" | "DEADLINE_EXPIRED" | "NOT_REQUIRED";
    deadlineAt: number; socketsOwned: number; closeEventsObserved: number;
    listenersRemoved: true; timerCleared: true; socketsClosed: boolean;
    pendingCloseGuards: number; transportErrorsObserved: boolean; disposalErrorsObserved: boolean;
    uncertainty: "BACKEND_OUTCOME_UNKNOWN" | "LOCAL_CLOSE_UNCONFIRMED_AND_BACKEND_OUTCOME_UNKNOWN";
  }>;
}>;
/** Injected IO is exclusively a labelled fixture seam, never a request route override. */
export type CancellationTestIO = Readonly<{
  evidenceKind: "SIMULATED";
  socket: () => Socket;
  tls?: (options: ConnectionOptions) => TLSSocket;
}>;
type Transport = Readonly<{
  host: string; port: number; ca: string; connectionTimeoutMs: number;
  revalidate: () => void; capabilityPacket: () => Buffer; testIO?: CancellationTestIO;
}>;

// Only unconfirmed cancellation-helper sockets enter this weak registry.
// These bounded socket-lifetime owners retain no attempt, receipt, key or timer.
// They are deliberately not driver/target-client error handlers.
const lateCloseOwners = new WeakMap<Socket, () => void>();
function retainLateCloseOwner(socket: Socket) {
  if (lateCloseOwners.has(socket)) return;
  function cancellationLateErrorOwner() { /* Local transport error already remains UNKNOWN. */ }
  function cancellationLateCloseOwner() {
    socket.removeListener("error", cancellationLateErrorOwner);
    socket.removeListener("close", cancellationLateCloseOwner);
    lateCloseOwners.delete(socket);
  }
  lateCloseOwners.set(socket, cancellationLateCloseOwner);
  socket.on("error", cancellationLateErrorOwner);
  socket.on("close", cancellationLateCloseOwner);
}

/** SSLRequest, verified TLS, then one CancelRequest. Never startup/auth/query SQL. */
export function sendCancellation(fence: CancellationFence, transport: Transport): Promise<CancellationReceipt> {
  fence.beginTransport();
  const attempt = fence.attempt!;
  const transportDeadlineAt = Math.min(attempt.deadlineAt,
    performance.now() + transport.connectionTimeoutMs);
  const events: { event: string; at: number }[] = [];
  const record = (event: string) => events.push(Object.freeze({ event, at: performance.now() }));
  record("TRANSPORT_ATTEMPTED");
  return new Promise(resolve => {
    let raw: Socket | undefined, tls: TLSSocket | undefined, finished = false;
    let mayHaveTransmitted = false, timer: ReturnType<typeof setTimeout> | undefined;
    let cleanupTimer: ReturnType<typeof setTimeout> | undefined, settled = false;
    let cleanupDeadlineAt = 0, finishReason: CancellationReason;
    let transportErrorsObserved = false, disposalErrorsObserved = false;
    let response = Buffer.alloc(0), packet: Buffer | undefined;
    const closedSockets = new Set<Socket>();
    const listeners: (() => void)[] = [];
    const on = (socket: Socket, event: string, callback: (...args: any[]) => void) => {
      socket.on(event, callback); listeners.push(() => socket.removeListener(event, callback));
    };
    const ownedSockets = () => [...new Set([tls, raw].filter((s): s is Socket => Boolean(s)))];
    const settle = (expired = false) => {
      if (settled || !finished) return;
      const sockets = ownedSockets();
      const pending = sockets.filter(socket => !closedSockets.has(socket));
      if (pending.length && !expired) return;
      settled = true;
      clearTimeout(cleanupTimer); cleanupTimer = undefined;
      // Install detached ownership before removing attempt-owned error listeners.
      for (const socket of pending) retainLateCloseOwner(socket);
      for (const remove of listeners) remove();
      listeners.length = 0;
      packet?.fill(0); packet = undefined;
      response = Buffer.alloc(0);
      fence.settle();
      record("LOCAL_CLEANUP");
      resolve(Object.freeze({ attempt, evidenceKind: transport.testIO ? "SIMULATED" : "LOCAL_TRANSPORT",
        outcome: "UNKNOWN", nativeQualification: false, backendEvidence: "NOT_ACQUIRED",
        reason: finishReason, mayHaveTransmitted, events: Object.freeze([...events]),
        cleanup: Object.freeze({
          status: pending.length ? "DEADLINE_EXPIRED" : sockets.length ? "CLOSE_CONFIRMED" : "NOT_REQUIRED",
          deadlineAt: cleanupDeadlineAt, socketsOwned: sockets.length,
          closeEventsObserved: sockets.length - pending.length,
          listenersRemoved: true, timerCleared: true,
          socketsClosed: sockets.length > 0 && pending.length === 0,
          pendingCloseGuards: pending.length, transportErrorsObserved, disposalErrorsObserved,
          uncertainty: pending.length ? "LOCAL_CLOSE_UNCONFIRMED_AND_BACKEND_OUTCOME_UNKNOWN" :
            "BACKEND_OUTCOME_UNKNOWN",
        }) }));
    };
    const finish = (reason: CancellationReason) => {
      if (finished) return;
      finished = true;
      finishReason = reason;
      clearTimeout(timer); timer = undefined;
      fence.signal.removeEventListener("abort", aborted);
      // Separate bounded cleanup allowance uses the existing reviewed transport budget.
      cleanupDeadlineAt = performance.now() + transport.connectionTimeoutMs;
      cleanupTimer = setTimeout(() => settle(true), transport.connectionTimeoutMs);
      for (const socket of ownedSockets()) {
        if (closedSockets.has(socket)) continue;
        try { socket.destroy(); } catch { disposalErrorsObserved = true; }
      }
      queueMicrotask(() => settle());
    };
    const aborted = () => finish("INVALIDATED");
    fence.signal.addEventListener("abort", aborted, { once: true });
    timer = setTimeout(() => finish("TIMEOUT"),
      Math.max(1, transportDeadlineAt - performance.now()));
    try {
      transport.revalidate();
      if (fence.signal.aborted) { finish("INVALIDATED"); return; }
      raw = transport.testIO?.socket() ?? new Socket();
      on(raw, "error", function cancellationRawError() {
        transportErrorsObserved = true; finish(tls ? "TLS_FAILED" : "CONNECT_FAILED");
      });
      on(raw, "close", () => {
        closedSockets.add(raw!);
        if (finished) settle();
        else finish(mayHaveTransmitted ? "TRANSPORT_CLOSED" : "DISCONNECTED");
      });
      on(raw, "connect", () => {
        if (finished) return;
        const request = Buffer.alloc(8);
        request.writeInt32BE(8, 0); request.writeInt32BE(80877103, 4);
        try { raw!.write(request); } catch { finish("CONNECT_FAILED"); }
      });
      const negotiation = (chunk: Buffer) => {
        if (finished) return;
        response = Buffer.concat([response, chunk]);
        if (response.length !== 1 || response[0] !== 83) { finish("PROTOCOL_REJECTED"); return; }
        raw!.removeListener("data", negotiation);
        try {
          tls = (transport.testIO?.tls ?? connectTLS)({
            socket: raw, servername: transport.host, ca: transport.ca,
            rejectUnauthorized: true, minVersion: "TLSv1.2",
          });
          on(tls, "error", function cancellationTLSError() {
            transportErrorsObserved = true; finish("TLS_FAILED");
          });
          on(tls, "close", () => {
            closedSockets.add(tls!);
            if (finished) settle();
            else finish(mayHaveTransmitted ? "TRANSPORT_CLOSED" : "DISCONNECTED");
          });
          on(tls, "data", () => finish("PROTOCOL_REJECTED")); // CancelRequest has no acknowledgment.
          on(tls, "secureConnect", () => {
            if (finished || mayHaveTransmitted || tls!.destroyed || fence.signal.aborted) return;
            try {
              if (!(tls instanceof TLSSocket) || !tls.encrypted || tls.authorized !== true ||
                  checkServerIdentity(transport.host, tls.getPeerCertificate()))
                throw Error("TLS unverified");
            } catch { finish("TLS_FAILED"); return; }
            record("TLS_VERIFIED");
            try {
              if (performance.now() >= transportDeadlineAt) { finish("TIMEOUT"); return; }
              transport.revalidate(); // No asynchronous gap between this check and the write.
              packet = transport.capabilityPacket();
            } catch { finish("INVALIDATED"); return; }
            mayHaveTransmitted = true; record("CAPABILITY_WRITE_POSSIBLE");
            try {
              tls!.write(packet, error => {
                if (error) finish("WRITE_FAILED");
                // Wait for peer close or bound. Flush is NOT a backend acknowledgment.
              });
            } catch { finish("WRITE_FAILED"); }
          });
        } catch { finish("TLS_FAILED"); }
      };
      on(raw, "data", negotiation);
      raw.connect(transport.port, transport.host); // Fixture overrides only its owned socket.
    } catch { finish("INVALIDATED"); }
  });
}

export type TerminalClaim = Readonly<{
  attemptId: string; sessionIncarnation: string; leaseId: string; operationId: string;
  statementOrdinal: number; source: "SIMULATED" | "UNVERIFIED";
  reportedOutcome: "CANCELLATION" | "NORMAL_COMPLETION" | "UNKNOWN";
}>;
/** Correlation, not a collector/authenticator. No input can grant native qualification. */
export function assessCancellationEvidence(receipt: CancellationReceipt, claim?: TerminalClaim) {
  const b = receipt.attempt.binding;
  const correlated = Boolean(claim && claim.attemptId === receipt.attempt.attemptId &&
    claim.sessionIncarnation === b.sessionIncarnation && claim.leaseId === b.leaseId &&
    claim.operationId === b.operationId && claim.statementOrdinal === b.statementOrdinal);
  return Object.freeze({ outcome: "UNKNOWN" as const, nativeQualification: false as const,
    correlated, terminalEvidence: "UNVERIFIED" as const });
}
