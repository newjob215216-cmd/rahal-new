import crypto from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import { syncBuiltinESMExports } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { IncomingMessage } from "node:http";
import { expect } from "vitest";
import type { ReplayHarness } from "./replayPresentationHarness";

type UUID = ReturnType<typeof crypto.randomUUID>;
type Role = "baseline" | "create" | "update" | "delete";
type Leg = "control" | "query";
interface RequestScope { leg: Leg; role: Role; path: string; actor: string; }
let installed: R2SnapshotAllocation | undefined;

/**
 * Disposable R2-only creation-boundary control. Replays actual native control
 * allocations, not fixture IDs. No database writes or response transformations.
 * The builtin hook exists only while R2 is active, and delegates outside the
 * guarded HTTP context AND exact snapshot allocation source site.
 */
export class R2SnapshotAllocation {
  readonly audit: any[] = [];
  readonly plan = new Map<Exclude<Role, "delete">, UUID>();
  private readonly context = new AsyncLocalStorage<RequestScope>();
  private readonly original = crypto.randomUUID;
  private readonly sourceLine: number;
  private readonly sourcePath = fileURLToPath(new URL("../routes/healthIntelligence.ts", import.meta.url));
  private leg?: Leg;
  private role: Role = "baseline";
  private attempts = 0;
  private closed = false;

  constructor(private guard: () => void, private record: (event: any) => void,
    readonly fault: "none" | "swap-query-baseline-create" = "none") {
    if (installed) throw new Error("R2 allocation hook already installed");
    guard();
    const lines = readFileSync(this.sourcePath, "utf8").split("\n");
    const matches = lines.flatMap((s, i) => s.trim() === "const snapshotId = randomUUID();" ? [i + 1] : []);
    if (matches.length !== 1) throw new Error("Unproved snapshot allocation source boundary");
    this.sourceLine = matches[0];
    const self = this;
    crypto.randomUUID = function r2GuardedUUID(options) {
      const trace = new Error();
      Error.captureStackTrace(trace, r2GuardedUUID);
      return self.allocate(trace.stack ?? "", options);
    };
    syncBuiltinESMExports();
    installed = this;
    this.emit({ kind: "install", boundaryLine: this.sourceLine });
  }
  private emit(event: any) {
    const value = { ...event, fixture: "R2", scope: "private-disposable-health-request" };
    this.audit.push(value);
    this.record({ ...value, kind: "r2-allocation", allocationKind: value.kind });
  }
  begin(leg: Leg, emptySnapshotCount: number) {
    this.guard();
    if (this.closed || emptySnapshotCount !== 0) throw new Error("R2 leg must begin at empty restored snapshot checkpoint");
    if (leg === "control" && this.leg) throw new Error("Control plan cannot be overwritten");
    if (leg === "query" && (this.leg !== "control" || this.plan.size !== 3))
      throw new Error("Query requires three proven control allocation roles");
    this.leg = leg; this.role = "baseline"; this.attempts = 0;
    this.emit({ kind: "leg-reset", leg, emptySnapshotCount, attemptCounter: this.attempts,
      preservedControlPlan: Object.fromEntries(this.plan) });
  }
  setRole(role: Role) {
    if (!this.leg || this.closed || !["baseline", "create", "update", "delete"].includes(role))
      throw new Error("No active R2 leg/known role");
    this.role = role;
  }
  dispatch<T>(request: Pick<IncomingMessage, "url" | "method" | "headers">, callback: () => T): T {
    const path = (request.url ?? "").split("?")[0];
    const actor = request.headers["x-phase1-test-user"];
    if (!this.leg || this.closed || request.method !== "GET" ||
        path !== "/api/motorcycles/rp-R2-bike/health" || actor !== "rp-R2-A") return callback();
    this.guard();
    return this.context.run({ leg: this.leg, role: this.role, path, actor }, callback);
  }
  // Public only so focused guard tests can supply source-site evidence. Runtime
  // calls always obtain their stack from the real intercepted builtin call.
  allocate(stack: string, options?: crypto.RandomUUIDOptions): UUID {
    const scope = this.context.getStore();
    const frame = stack.split("\n")[1] ?? "";
    const target = frame.includes("calculateAndPersistUnshared") &&
      frame.includes(`${this.sourcePath}:${this.sourceLine}:`);
    if (this.closed || !scope || !target) {
      if (scope && frame.includes(`${this.sourcePath}:`))
        this.emit({ kind: "native-delegation", leg: scope.leg, role: scope.role, caller: frame.trim() });
      return this.original(options);
    }
    this.guard();
    let planRole: Exclude<Role, "delete"> = scope.role === "delete" ? "baseline" : scope.role;
    if (scope.leg === "query" && this.fault === "swap-query-baseline-create") {
      if (planRole === "baseline") planRole = "create";
      else if (planRole === "create") planRole = "baseline";
    }
    let id = this.plan.get(planRole);
    const nativeCreation = id === undefined;
    if (nativeCreation) {
      if (scope.leg !== "control" || scope.role === "delete") throw new Error("Unproved R2 allocation plan");
      id = this.original(options); this.plan.set(planRole, id);
    }
    this.emit({ kind: "snapshot-attempt", leg: scope.leg, role: scope.role, planRole,
      attempt: ++this.attempts, returnedOriginalUUID: id, nativeCreation, caller: frame.trim(),
      httpPath: scope.path, actor: scope.actor });
    return id!;
  }
  close() {
    if (this.closed) return;
    if (installed !== this) throw new Error("R2 hook ownership conflict");
    crypto.randomUUID = this.original;
    syncBuiltinESMExports();
    this.closed = true; installed = undefined;
    this.emit({ kind: "close", originalBuiltinRestored: crypto.randomUUID === this.original });
  }
}

/** Exact existing R2 business scenario, with allocation roles set before reads. */
export async function runR2Leg(h: ReplayHarness, query: string,
  assertStatus: (response: any, expected: number) => void) {
  h.setR2AllocationRole("baseline");
  const baseline = await h.manifest("baseline");
  assertStatus(baseline.health, 200);
  const phases: any[] = [];
  let revision: number | undefined, old = baseline;
  for (const phase of ["create", "update", "delete"] as const) {
    const cmd = h.command("maintenance-record", `${h.bike}-service`,
      { completedMileage: phase === "create" ? 900 : 950, completedAt: "2026-09-01T12:00:00.000Z",
        providerName: "Owner", notes: phase },
      revision, phase === "delete" ? "delete" : "upsert");
    cmd.operationId = `${h.bike}-${phase}`;
    const receipt = await h.submit(cmd, query);
    revision = receipt.body.revision;
    h.setR2AllocationRole(phase);
    const applied = await h.replay(cmd, receipt);
    phases.push({ phase, response: receipt, command: cmd, manifest: applied });
    expect(applied.state.maintenance_records.length).toBe(phase === "delete" ? 0 : 1);
    for (const row of old.state.health_snapshots)
      expect(applied.state.health_snapshots.find((x: any) => x.id === row.id)).toEqual(row);
    for (const row of old.state.categories)
      expect(applied.state.categories.find((x: any) => x.id === row.id)).toEqual(row);
    expect(applied.inputs).not.toEqual(old.inputs);
    old = applied;
  }
  return { phases, final: await h.manifest("final") };
}