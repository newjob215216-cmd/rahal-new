import { Transform, type TransformCallback } from "node:stream";
import { randomUUID } from "node:crypto";
import { sha256 } from "./baseline";
import { CancellationFence } from "./cancellation";

export type Phase = "history" | "capture" | "current";
export type Mode = "PASS" | "DROP" | "DELAY";
export type Event = Readonly<{ event: string; at: number; connectionId: string;
  operationId?: string; phase?: Phase; pid?: number; detail?: string }>;
export type Operation = Readonly<{
  id: string; phase: Phase; terminal: "COMMIT" | "ROLLBACK"; mode: Mode;
  deadlineAt: number; delayMs: number;
  /** SHA256 of each exact SQL text in this reviewed phase, including terminal SQL. */
  statements: readonly string[];
  transcriptSha256: string;
  eligible: () => boolean;
}>;

export function validateOperation(plan: Operation, now = performance.now()) {
  if (typeof plan.id !== "string" || !plan.id || plan.id.length > 128 ||
      !["history", "capture", "current"].includes(plan.phase) ||
      !["PASS", "DROP", "DELAY"].includes(plan.mode) ||
      !["COMMIT", "ROLLBACK"].includes(plan.terminal) ||
      !Number.isFinite(plan.deadlineAt) || plan.deadlineAt <= now || plan.deadlineAt - now > 60_000 ||
      !Number.isSafeInteger(plan.delayMs) || plan.delayMs < 0 || plan.delayMs > 60_000 ||
      (plan.mode === "DELAY" && plan.delayMs === 0) ||
      typeof plan.eligible !== "function" || !plan.statements.length ||
      plan.statements.some(s => !/^[a-f0-9]{64}$/.test(s)) ||
      plan.statements.at(-1) !== sha256(plan.terminal) ||
      sha256(JSON.stringify(plan.statements)) !== plan.transcriptSha256)
    throw Error("Invalid/unreviewed operation manifest");
}

/**
 * Socket-free frame gate. Pool integration supplies the REAL socket's destroy.
 * DELAY retains the transform callback: pipe backpressure reaches TLS.
 * No Result, SQL, driver event or acknowledgment is synthesized.
 */
export class ReceiveGate extends Transform {
  readonly connectionId = randomUUID();
  readonly events: Event[] = [];
  readonly cancellation = new CancellationFence();
  private leaseId?: string;
  get leaseIdentity() { return this.leaseId; }
  private bytes = Buffer.alloc(0);
  private callback?: TransformCallback;
  private timer?: ReturnType<typeof setTimeout>;
  private expiry?: ReturnType<typeof setTimeout>;
  private plan?: Operation;
  private pid?: number;
  private dispatched = 0;
  private terminalPending = false;
  private awaitingQuery = false;
  private queryError = false;
  private commandSeen = false;
  private hit = false;
  private held = false;
  private blocked = false;
  private queryReady = false;
  private releaseDone = false;
  private failed = false;
  private deliveryAllowed = true;
  private socketDisposed = false;

  constructor(readonly maxBytes: number, readonly maxFrameBytes: number,
    private readonly destroySocket: (error?: Error) => void,
    private readonly now: () => number = () => performance.now()) {
    super({ readableHighWaterMark: Math.min(maxBytes, 16_384),
      writableHighWaterMark: Math.min(maxBytes, 16_384) });
    if (!Number.isSafeInteger(maxBytes) || maxBytes < 16 ||
        !Number.isSafeInteger(maxFrameBytes) || maxFrameBytes < 5 || maxFrameBytes > maxBytes)
      throw Error("Invalid explicit frame/buffer bounds");
  }

  private externalDisposalEvidence = false;
  requireSocketDisposalEvidence() { this.externalDisposalEvidence = true; }

  record(event: string, detail?: string) {
    // Bounded diagnostics; never retain SQL, values, auth frames or cancel keys.
    if (this.events.length >= 2048) {
      if (!this.failed) this.abort("Evidence event bound exceeded");
      return;
    }
    this.events.push(Object.freeze({ event, at: this.now(), connectionId: this.connectionId,
      operationId: this.plan?.id, phase: this.plan?.phase, pid: this.pid, detail }));
  }

  bind(plan: Operation, pid: number) {
    this.cancellation.assertUsable();
    validateOperation(plan, this.now());
    if (this.plan || !Number.isSafeInteger(pid) || pid <= 0 || this.destroyed)
      throw Error("Ambiguous operation/backend binding");
    this.plan = Object.freeze({ ...plan, statements: Object.freeze([...plan.statements]) });
    this.pid = pid;
    this.leaseId = randomUUID();
    this.releaseDone = false;
    this.dispatched = 0; this.hit = false; this.queryReady = false;
    this.terminalPending = false; this.awaitingQuery = false;
    this.queryError = false; this.commandSeen = false;
    this.record("BOUND");
    this.expiry = setTimeout(() => this.invalidate("OPERATION_DEADLINE"),
      Math.max(1, plan.deadlineAt - this.now()));
  }

  dispatch(text: string) {
    this.cancellation.assertUsable();
    // PostgreSQL authentication uses startup protocol, not Client.query.
    // No bootstrap or idle/released-client SQL is authorized by this harness.
    if (!this.plan) return this.abort("SQL outside explicitly bound operation");
    const plan = this.plan;
    const live = this.live();
    this.cancellation.assertUsable(); // Eligibility callbacks may have acquired the fence.
    if (!live || this.plan !== plan || this.queryReady || this.releaseDone || this.awaitingQuery ||
        sha256(text) !== this.plan.statements[this.dispatched])
      return this.abort("Ambiguous/out-of-order phase dispatch");
    this.dispatched++;
    this.awaitingQuery = true;
    this.queryError = false; this.commandSeen = false;
    this.terminalPending = text === this.plan.terminal;
    this.record(this.terminalPending ? "TERMINAL_DISPATCH" : "STATEMENT_DISPATCH");
  }

  release(destroy: boolean) {
    if (!destroy) this.cancellation.assertUsable();
    if (this.releaseDone) throw Error("Duplicate qualification release");
    this.releaseDone = true;
    if (!destroy && (!this.queryReady || this.failed || this.held || this.bytes.length))
      return this.abort("Unsafe reuse of faulted/incomplete client");
    if (destroy) this.invalidate("DESTROY_RELEASE");
    else {
      this.record("NORMAL_RELEASE");
      clearTimeout(this.expiry); this.expiry = undefined;
      this.plan = undefined; // Healthy idle connection can accept a new explicit lease.
      this.hit = false; this.terminalPending = false; this.awaitingQuery = false;
      this.queryError = false; this.commandSeen = false;
    }
  }

  cancellationBinding() {
    const plan = this.plan;
    // Eligibility may re-enter the harness: validate the post-callback snapshot.
    const eligible = this.live();
    if (!eligible || !plan || this.plan !== plan || !this.leaseId || this.destroyed ||
        !this.deliveryAllowed || this.releaseDone || !this.awaitingQuery ||
        this.commandSeen || this.queryError || this.hit)
      throw Error("No outstanding cancellation statement");
    if (this.now() >= plan.deadlineAt) throw Error("Cancellation deadline expired");
    return Object.freeze({ leaseId: this.leaseId, operationId: plan.id, phase: plan.phase,
      statementOrdinal: this.dispatched - 1, statementDigest: plan.statements[this.dispatched - 1],
      transcriptSha256: plan.transcriptSha256, backendPid: this.pid!,
      operationDeadlineAt: plan.deadlineAt });
  }

  invalidate(reason: string, destroy = true) {
    if (!this.deliveryAllowed) return;
    this.deliveryAllowed = false;
    this.record(reason);
    clearTimeout(this.timer); clearTimeout(this.expiry);
    this.timer = undefined; this.expiry = undefined;
    if (destroy) { this.disposeSocket(); this.destroy(); }
  }

  abort(reason: string) {
    if (this.failed) return;
    this.failed = true;
    this.record("ABORT", reason);
    this.deliveryAllowed = false;
    this.disposeSocket(Error(reason));
    this.destroy(Error(reason));
  }

  private disposeSocket(error?: Error) {
    if (this.socketDisposed) return;
    this.socketDisposed = true;
    this.destroySocket(error);
  }

  private live() {
    if (!this.deliveryAllowed || this.destroyed) return false;
    try { return !this.plan || (this.now() < this.plan.deadlineAt && this.plan.eligible()); }
    catch { this.abort("Eligibility callback failed"); return false; }
  }

  override write(chunk: any, ...args: any[]): boolean {
    const size = Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(chunk);
    // Conservative accounting includes the current pending transform twice.
    if (this.bytes.length + this.readableLength + this.writableLength + size > this.maxBytes) {
      this.abort("Buffer bound exceeded");
      const cb = args.find(arg => typeof arg === "function");
      cb?.(Error("Buffer bound exceeded"));
      return false;
    }
    return (super.write as any)(chunk, ...args);
  }

  override _transform(chunk: Buffer, _encoding: BufferEncoding, cb: TransformCallback) {
    if (!this.live()) { cb(); this.invalidate("INELIGIBLE"); return; }
    this.bytes = Buffer.concat([this.bytes, chunk]);
    this.callback = cb;
    this.drainFrames();
  }

  private drainFrames() {
    if (this.held || this.blocked || this.destroyed) return;
    while (this.bytes.length >= 5) {
      const length = this.bytes.readInt32BE(1);
      const size = length + 1;
      if (length < 4 || size > this.maxFrameBytes) return this.abort("Invalid/oversized frame");
      if (this.bytes.length < size) break;
      const frame = this.bytes.subarray(0, size);
      const commandFrame = frame[0] === 67;
      if (commandFrame && (frame.at(-1) !== 0 || frame.subarray(5, -1).includes(0)))
        return this.abort("Invalid CommandComplete tag");
      // PostgreSQL simple-query errors finish with E/Z, not a manufactured C.
      // Forward the original E unchanged so pg retains its real error details.
      if (this.plan && frame[0] === 69) {
        if (this.awaitingQuery) {
          this.queryError = true;
          this.record("ERROR_RESPONSE");
        } else this.record("ASYNC_ERROR_RESPONSE");
      }
      if (this.plan && commandFrame) {
        if (!this.awaitingQuery || this.queryError)
          return this.abort("CommandComplete outside valid query sequence");
        this.commandSeen = true;
      }
      if (this.terminalPending && !this.hit && commandFrame) {
        const tag = frame.subarray(5, -1).toString("utf8");
        if (!["COMMIT", "ROLLBACK"].includes(tag) ||
            (this.plan!.terminal === "ROLLBACK" && tag !== "ROLLBACK"))
          return this.abort("Unexpected terminal tag");
        if (this.dispatched !== this.plan!.statements.length)
          return this.abort("Incomplete phase transcript");
        this.hit = true; this.record("SERVER_TERMINAL_FRAME", tag);
        // COMMIT can legitimately return ROLLBACK. Preserve that real result,
        // mark the intended COMMIT fault as unreached, never fabricate UNKNOWN.
        const selected = tag === this.plan!.terminal;
        if (!selected) this.record("TARGET_NOT_REACHED", tag);
        if (selected && this.plan!.mode === "DROP") {
          this.record("FRAME_WITHHELD", tag);
          this.invalidate("DROP"); return;
        }
        if (selected && this.plan!.mode === "DELAY") {
          this.held = true; this.record("FRAME_HELD", tag);
          this.timer = setTimeout(() => {
            this.timer = undefined;
            if (!this.live()) { this.invalidate("LATE_FRAMES_DISCARDED"); return; }
            this.held = false; this.record("DELAY_RELEASE_ATTEMPT");
            this.drainFrames();
          }, this.plan!.delayMs);
          return; // Retain callback, so upstream naturally backpressures.
        }
      }
      if (this.plan && !this.live()) { this.invalidate("INELIGIBLE"); return; }
      if (this.plan && frame[0] === 90) {
        const status = String.fromCharCode(frame[5] ?? 0);
        if (!this.awaitingQuery || size !== 6 || !["I", "T", "E"].includes(status) ||
            (!this.queryError && !this.commandSeen))
          return this.abort("Invalid query ReadyForQuery");
        if (this.terminalPending && !this.queryError && (!this.hit || status !== "I"))
          return this.abort("Invalid successful terminal ReadyForQuery");
        // I/T/E is session status, NEVER a COMMIT/ROLLBACK acknowledgment.
        // Only completed, idle phase transcripts are safe to return to the pool.
        this.queryReady = this.dispatched === this.plan.statements.length && status === "I";
        this.record(this.queryError ? "QUERY_ERROR_READY" : "READY_FOR_QUERY_FORWARDED", status);
        if (this.queryError && this.terminalPending && !this.hit && this.plan.mode !== "PASS")
          this.record("TARGET_NOT_REACHED", "ERROR_RESPONSE");
      }
      if (frame[0] === 90) this.awaitingQuery = false;
      this.bytes = Buffer.from(this.bytes.subarray(size));
      if (this.hit && commandFrame) this.record("TERMINAL_FRAME_FORWARDED");
      // A copied frame never aliases a subsequently changed receive buffer.
      if (!this.push(Buffer.from(frame))) { this.blocked = true; return; }
    }
    const cb = this.callback; this.callback = undefined; cb?.();
  }

  override _read(size: number) {
    if (this.blocked) { this.blocked = false; this.drainFrames(); }
    // Drain our pending transform BEFORE releasing Transform's internal callback.
    // Doing this in reverse can strand the write callback after the final frame.
    super._read(size);
  }

  override _flush(cb: TransformCallback) {
    if (this.bytes.length) { this.abort("Truncated protocol frame"); cb(Error("Truncated frame")); }
    else cb();
  }

  override _destroy(error: Error | null, cb: (error?: Error | null) => void) {
    this.cancellation.invalidateTarget();
    this.disposeSocket(error ?? undefined);
    if (!this.externalDisposalEvidence) this.cancellation.disposeTarget();
    clearTimeout(this.timer); clearTimeout(this.expiry);
    this.bytes = Buffer.alloc(0);
    const pending = this.callback; this.callback = undefined;
    pending?.(error ?? undefined);
    cb(error);
  }
}
