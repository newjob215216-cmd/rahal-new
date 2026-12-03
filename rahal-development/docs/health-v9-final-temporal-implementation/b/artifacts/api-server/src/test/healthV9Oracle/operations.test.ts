import { describe, expect, it } from "vitest";
import { capture, requireCapture } from "./baseline";
import { operationSession, type Operation } from "./operations";
import { categories } from "./contract";
import type { Ledger } from "./state";
import type { Store } from "./persistence";
const ledger = (): Ledger => ({
  actors: [{ id: "a", deleted: false }, { id: "b", deleted: false }],
  subjects: [{ id: "symbol", currentEpoch: "e1", deleted: false }],
  epochs: [{ id: "e1", subject: "symbol", owner: "a", current: true }], evidence: [],
});
const empty = (): Store => ({ snapshots: [], categories: [] });
function rows(): Store {
  return {
    snapshots: [{ id: "s", subject: "symbol", epoch: "e1", version: "9.0.0", fingerprint: "a".repeat(64), sourceIds: [],
      raw: { id: "s", motorcycle_id: "symbol", ownership_epoch: "e1", calculation_version: "9.0.0", input_fingerprint: "a".repeat(64), score: 42 } }],
    categories: categories.map(category => ({ id: category, snapshot: "s", category,
      raw: { id: category, snapshot_id: "s", category_id: category, score: 42 } })),
  };
}
const action = (): Operation => ({ actor: "a", writer: "server-health", operation: "append-snapshot",
  subject: "symbol", epoch: "e1", generation: 0,
  preconditions: { currentOwner: "a", currentEpoch: "e1" }, writes: rows() });
describe("immutable capture and independently authorized persistence operations", () => {
  it("owns independent baseline bytes and views, including raw spelling/null/absence", () => {
    const raw = { nested: { time: "2020-01-01T03:00:00+03:00", nullable: null } };
    const baseline = capture(raw, 0);
    raw.nested.time = "mutated";
    baseline.read().nested.time = "also mutated";
    expect(baseline.read()).toEqual({ nested: { time: "2020-01-01T03:00:00+03:00", nullable: null } });
    expect(() => requireCapture({ generation: 0, read: () => raw }, 0)).toThrow("STALE_OR_FORGED_CAPTURE");
    expect(() => requireCapture(baseline, 1)).toThrow("STALE_OR_FORGED_CAPTURE");
  });
  it("rejects lossy or executable capture inputs", () => {
    expect(() => capture({ explicit: undefined }, 0)).toThrow("CAPTURE_TYPE");
    expect(() => capture({ get secret() { throw Error("must not execute"); } }, 0)).toThrow("CAPTURE_ACCESSOR");
    expect(() => capture(new Date(), 0)).toThrow("CAPTURE_PROTOTYPE");
    expect(() => capture([, 1], 0)).toThrow("CAPTURE_ARRAY");
  });
  it("accepts the unmodified authorized append control", () => {
    const session = operationSession(ledger(), empty());
    session.verify(action(), session.baseline(), rows());
    expect(session.generation()).toBe(1);
  });
  it.each(["client", "wrong-owner", "stale-epoch"] as const)("kills %s authorization at operation dispatch", kind => {
    const session = operationSession(ledger(), empty());
    const op = action();
    if (kind === "client") op.writer = "client";
    if (kind === "wrong-owner") op.actor = "b";
    if (kind === "stale-epoch") op.epoch = "old";
    // Identical expected/observed rows cannot authorize the operation.
    expect(() => session.verify(op, session.baseline(), op.writes)).toThrow("UNAUTHORIZED_OPERATION");
  });
  it("kills stale expected state across A→B→A, even with the same actor", () => {
    const session = operationSession(ledger(), empty()), stale = session.baseline();
    session.transfer("a", "symbol", "b", "e2");
    session.transfer("b", "symbol", "a", "e3");
    expect(() => session.verify(action(), stale, rows())).toThrow("STALE_OR_FORGED_CAPTURE");
    const op = action(); op.generation = 2;
    expect(() => session.verify(op, session.baseline(), op.writes)).toThrow("OPERATION_PRECONDITION");
  });
  it("kills wrong persistence dispatch and contradictory raw/wrapper relationships", () => {
    const session = operationSession(ledger(), empty());
    const wrongWriter = (): Store => {
      const observed = rows();
      (observed.categories[0].raw as Record<string, unknown>).snapshot_id = "foreign";
      return observed;
    };
    expect(() => session.verify(action(), session.baseline(), wrongWriter())).toThrow("RAW_CATEGORY_IDENTITY");
    const op = action(); (op.writes.snapshots[0].raw as Record<string, unknown>).motorcycle_id = "foreign";
    expect(() => session.verify(op, session.baseline(), op.writes)).toThrow("RAW_IDENTITY");
  });
  it("cannot mutate the baseline through a shared observation object", () => {
    const original = rows();
    const session = operationSession(ledger(), original), baseline = session.baseline();
    (original.snapshots[0].raw as Record<string, unknown>).score = 99;
    expect((baseline.read().snapshots[0].raw as Record<string, unknown>).score).toBe(42);
    const second = baseline.read(); (second.snapshots[0].raw as Record<string, unknown>).score = 0;
    expect((baseline.read().snapshots[0].raw as Record<string, unknown>).score).toBe(42);
  });
});