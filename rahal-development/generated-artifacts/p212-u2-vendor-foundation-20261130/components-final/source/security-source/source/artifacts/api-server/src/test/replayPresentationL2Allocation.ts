import crypto from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import { syncBuiltinESMExports } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { IncomingMessage } from "node:http";

type Leg = "control" | "query";
export type L2Fault = "none" | "query-uuid" | "query-entropy";
type Request = Pick<IncomingMessage, "url" | "method" | "headers"> & {
  socket?: { remoteAddress?: string }; body?: any;
};
interface Scope { leg: Leg; kind: "issue" | "confirm"; request: Request }
const nativeUUID = crypto.randomUUID;
const nativeBytes = crypto.randomBytes;
const nativeHash = crypto.createHash;
let installed: L2CredentialAllocation | undefined;

/** Only disposable L2 issuance inputs are replayed. Native hashing is untouched.
 * Private preimages are observed at the original confirmation hash call sites,
 * never rebuilt from captured/redacted requests. No raw bearer is recorded.
 */
export class L2CredentialAllocation {
  readonly audit: any[] = [];
  readonly sourcePath = fileURLToPath(new URL("../routes/ownership.ts", import.meta.url));
  readonly sites: { entropy: number; uuid: number; read: number; claim: number };
  private readonly context = new AsyncLocalStorage<Scope>();
  private uuid?: ReturnType<typeof crypto.randomUUID>;
  private entropy?: Buffer;
  private leg?: Leg;
  private seen = new Set<string>();
  private legUUID?: string;
  private readonly bodies: Record<Leg, Buffer[]> = { control: [], query: [] };
  private closed = false;
  private readonly uuidHook: typeof crypto.randomUUID;
  private readonly bytesHook: typeof crypto.randomBytes;
  private readonly hashHook: typeof crypto.createHash;

  constructor(private guard: () => void, private record: (event: any) => void,
    readonly fault: L2Fault = "none") {
    if (installed || crypto.randomUUID !== nativeUUID || crypto.randomBytes !== nativeBytes ||
        crypto.createHash !== nativeHash) throw new Error("L2 refuses overlapping crypto controller");
    guard();
    const lines = readFileSync(this.sourcePath, "utf8").split("\n");
    const find = (text: string) => {
      const matches = lines.flatMap((s, i) => s.trim() === text ? [i + 1] : []);
      if (matches.length !== 1) throw new Error("Unproved L2 production source boundary");
      return matches[0];
    };
    const hashes = lines.flatMap((s, i) => s.trim() ===
      'const requestHash = createHash("sha256").update(JSON.stringify(body)).digest("hex");' ? [i + 1] : []);
    if (hashes.length !== 2) throw new Error("Unproved confirmation serializer sites");
    this.sites = {
      entropy: find('const secureCredential = () => `RAHAL-XFER-${randomBytes(32).toString("base64url")}`;'),
      uuid: find("id: randomUUID(), motorcycleId: lockedBike.id, issuingOwnerId: ownerId, credentialHash: credentialHash(credential),"),
      claim: hashes[0], read: hashes[1],
    };
    const self = this;
    this.uuidHook = function l2UUID(options) {
      const error = new Error(); Error.captureStackTrace(error, l2UUID);
      return self.allocateUUID(error.stack ?? "", options);
    };
    this.bytesHook = function l2Bytes(size: number, callback?: any) {
      const error = new Error(); Error.captureStackTrace(error, l2Bytes);
      return self.allocateBytes(error.stack ?? "", size, callback);
    } as typeof crypto.randomBytes;
    this.hashHook = function l2Hash(algorithm, options) {
      const error = new Error(); Error.captureStackTrace(error, l2Hash);
      return self.observeHash(error.stack ?? "", algorithm, options);
    };
    crypto.randomUUID = this.uuidHook;
    crypto.randomBytes = this.bytesHook;
    crypto.createHash = this.hashHook;
    syncBuiltinESMExports(); installed = this;
    this.emit({ kind: "install", sites: this.sites });
  }
  private emit(event: any) {
    const value = { ...event, fixture: "L2" };
    this.audit.push(value);
    this.record({ ...value, kind: "l2-allocation", allocationKind: value.kind });
  }
  private bindings() {
    if (crypto.randomUUID !== this.uuidHook || crypto.randomBytes !== this.bytesHook ||
        crypto.createHash !== this.hashHook) throw new Error("L2 crypto binding ownership conflict");
  }
  begin(leg: Leg, credentialCount: number) {
    this.guard(); this.bindings();
    if (this.closed || credentialCount !== 0) throw new Error("L2 requires empty restored credential checkpoint");
    if (leg === "control" && this.leg) throw new Error("Control plan cannot be overwritten");
    if (leg === "query" && (this.leg !== "control" || !this.uuid || !this.entropy ||
        !this.seen.has("uuid") || !this.seen.has("entropy") || this.bodies.control.length !== 3))
      throw new Error("Query requires proven control UUID, entropy and confirmation");
    this.leg = leg; this.seen.clear(); this.legUUID = undefined;
    this.emit({ kind: "leg-reset", leg, credentialCount, allocationCount: 0,
      preservedNativePlan: leg === "query" });
  }
  dispatch<T>(request: Request, callback: () => T): T {
    const path = (request.url ?? "").split("?")[0], actor = request.headers["x-phase1-test-user"];
    if (this.closed || !this.leg || request.method !== "POST" || request.socket?.remoteAddress !== "127.0.0.1")
      return callback();
    const kind = path === "/api/motorcycles/rp-L2-bike/transfer-credentials" && actor === "rp-L2-A" ? "issue" :
      path === `/api/ownership/transfers/${this.legUUID}/confirm` && actor === "rp-L2-B" ? "confirm" : undefined;
    if (!kind) return callback();
    this.guard();
    // Express assigns parsed body to this same IncomingMessage before allocation.
    return this.context.run({ leg: this.leg, kind, request }, callback);
  }
  private target(stack: string, site: keyof typeof this.sites, kind: Scope["kind"]) {
    const scope = this.context.getStore(), frame = stack.split("\n")[1] ?? "";
    const escapedPath = this.sourcePath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const location = new RegExp(`(?:\\(|\\s)${escapedPath}:${this.sites[site]}:\\d+\\)?$`);
    if (this.closed || !scope || scope.kind !== kind ||
        !location.test(frame)) return undefined;
    const body = scope.request.body;
    if (kind === "issue" && (body?.operationId !== "transfer-L2-away" || body?.expiresInMinutes !== 30))
      return undefined;
    if (kind === "confirm" && body?.operationId !== "accept-L2-away") return undefined;
    this.guard(); this.bindings();
    return scope;
  }
  private once(kind: string) {
    if (this.seen.has(kind)) throw new Error("Duplicate L2 issuance allocation");
    this.seen.add(kind);
  }
  // Unit tests may supply a synthetic frame. Runtime hooks always capture their
  // actual first caller frame; no public fixture can set that frame or the plan.
  allocateUUID(stack: string, options?: crypto.RandomUUIDOptions) {
    const scope = this.target(stack, "uuid", "issue");
    if (!scope) return nativeUUID(options);
    this.once("uuid");
    if (scope.leg === "control") this.uuid = nativeUUID(options);
    const fault = scope.leg === "query" && this.fault === "query-uuid";
    const id = fault ? nativeUUID(options) : this.uuid!;
    this.legUUID = id;
    this.emit({ kind: "uuid-allocation", leg: scope.leg, nativeCreation: scope.leg === "control" || fault,
      returnedUUID: id, fault, caller: stack.split("\n")[1].trim() });
    return id;
  }
  allocateBytes(stack: string, size: number, callback?: (error: Error | null, buffer: Buffer) => void): Buffer | void {
    const scope = !callback && size === 32 ? this.target(stack, "entropy", "issue") : undefined;
    if (!scope) return callback ? nativeBytes(size, callback) : nativeBytes(size);
    this.once("entropy");
    if (scope.leg === "control") this.entropy = nativeBytes(32);
    const fault = scope.leg === "query" && this.fault === "query-entropy";
    const bytes = fault ? nativeBytes(32) : Buffer.from(this.entropy!);
    this.emit({ kind: "entropy-allocation", leg: scope.leg, nativeCreation: scope.leg === "control" || fault,
      entropySha256: nativeHash("sha256").update(bytes).digest("hex"), byteLength: bytes.length,
      fault, caller: stack.split("\n")[1].trim(), clonedPrivatePlan: !fault });
    return bytes;
  }
  observeHash(stack: string, algorithm: string, options?: crypto.HashOptions) {
    const hash = nativeHash(algorithm, options);
    const scope = this.target(stack, "read", "confirm") ?? this.target(stack, "claim", "confirm");
    if (!scope || algorithm !== "sha256") return hash;
    const originalUpdate = hash.update, originalDigest = hash.digest;
    const self = this, chunks: Buffer[] = [];
    hash.update = function (this: ReturnType<typeof nativeHash>, data: any, encoding?: any) {
      if (this === hash) chunks.push(typeof data === "string" ? Buffer.from(data, encoding ?? "utf8") : Buffer.from(data));
      return originalUpdate.call(this, data, encoding);
    } as typeof hash.update;
    hash.digest = function (this: ReturnType<typeof nativeHash>, ...args: any[]) {
      const result = (originalDigest as any).apply(this, args);
      const bytes = Buffer.concat(chunks);
      const ownDigest = nativeHash("sha256").update(bytes).digest("hex");
      const valid = (Buffer.isBuffer(result) ? result.toString("hex") : result) === ownDigest;
      self.bodies[scope.leg].push(bytes);
      chunks.forEach(b => b.fill(0)); chunks.length = 0;
      self.emit({ kind: "confirmation-preimage", leg: scope.leg, byteLength: bytes.length,
        nativeDigest: ownDigest, ownPreimageValid: valid, caller: stack.split("\n")[1].trim() });
      return result;
    } as typeof hash.digest;
    return hash;
  }
  /** Original input strings for the unchanged proof ledger, ephemeral only.
   * Caller must drop the returned strings after comparison; never serialize.
   */
  preimages() {
    for (const leg of ["control", "query"] as const) {
      const bodies = this.bodies[leg];
      if (bodies.length !== 3 || !bodies.every(b => b.equals(bodies[0])))
        throw new Error("Three actual identical read/read/claim preimages required per leg");
    }
    return { control: this.bodies.control[0].toString("utf8"), query: this.bodies.query[0].toString("utf8") };
  }
  close() {
    if (this.closed) return;
    this.bindings();
    crypto.randomUUID = nativeUUID; crypto.randomBytes = nativeBytes; crypto.createHash = nativeHash;
    syncBuiltinESMExports();
    const buffers = [...this.bodies.control, ...this.bodies.query, ...(this.entropy ? [this.entropy] : [])];
    buffers.forEach(b => b.fill(0));
    this.entropy = undefined; this.uuid = undefined; this.legUUID = undefined;
    this.bodies.control.length = 0; this.bodies.query.length = 0;
    this.seen.clear(); this.closed = true; installed = undefined;
    this.context.disable();
    this.emit({ kind: "close", privateBuffersCleared: buffers.every(b => b.every(x => x === 0)),
      nativeBindingsRestored: crypto.randomUUID === nativeUUID && crypto.randomBytes === nativeBytes &&
        crypto.createHash === nativeHash });
  }
}