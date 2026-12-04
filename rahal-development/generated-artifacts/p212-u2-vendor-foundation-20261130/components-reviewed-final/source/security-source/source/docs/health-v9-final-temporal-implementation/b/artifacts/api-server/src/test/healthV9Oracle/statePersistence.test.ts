import { describe, expect, it } from "vitest";
import { categories } from "./contract";
import { assertPersistence, assertVisibility, validateStore, type Store } from "./persistence";
import { assertState, mayRead, mayReadEvidence, mayWrite, transfer, validateLedger, type Ledger } from "./state";

// Symbolic qualification objects only: no motorcycle API, database, population or application responses.
function ledger(): Ledger {
  return {
    actors: [{ id: "A", deleted: false }, { id: "B", deleted: false }],
    subjects: [{ id: "symbol", currentEpoch: "epoch-A1", deleted: false }],
    epochs: [{ id: "epoch-A1", subject: "symbol", owner: "A", current: true }],
    evidence: [{ id: "source", subject: "symbol", originEpoch: "epoch-A1",
      recordedOwner: "A", readableEpochs: ["epoch-A1"] }],
  };
}
function store(): Store {
  return {
    snapshots: [{ id: "snapshot", subject: "symbol", epoch: "epoch-A1", version: "9.0.0",
      fingerprint: "a".repeat(64), sourceIds: ["source"], raw: { calculatedAt: "2026-01-01T00:00:00.000Z", score: 42 } }],
    categories: categories.map(category => ({ id: `row:${category}`, snapshot: "snapshot",
      category, raw: { category, score: 42 } })),
  };
}
describe("declarative state and persistence oracle qualification", () => {
  it("admits the declared owner and denies anonymous, unrelated and stale-epoch reads", () => {
    const model = ledger();
    expect(mayRead(model, "A", "symbol", "epoch-A1")).toBe(true);
    expect(mayRead(model, null, "symbol")).toBe(false);
    expect(mayRead(model, "B", "symbol")).toBe(false);
    expect(mayRead(model, "A", "symbol", "old")).toBe(false);
    expect(mayReadEvidence(model, "A", "source")).toBe(true);
    expect(mayReadEvidence(model, "B", "source")).toBe(false);
  });
  it("detects deliberately altered ownership", () => {
    const expected = ledger(), observed = structuredClone(expected);
    observed.epochs[0].owner = "B";
    observed.evidence[0].recordedOwner = "B"; // Internally coherent, but contrary to the declared plan.
    expect(() => assertState(expected, observed)).toThrow("STATE_MISMATCH");
  });
  it("models transfer/return with fresh epochs without reviving private evidence grants", () => {
    const first = ledger();
    const second = transfer(first, "A", "symbol", "B", "epoch-B1");
    const third = transfer(second, "B", "symbol", "A", "epoch-A2");
    expect(first.epochs).toHaveLength(1);
    expect(mayRead(second, "A", "symbol")).toBe(false);
    expect(mayRead(second, "B", "symbol", "epoch-B1")).toBe(true);
    expect(mayRead(third, "A", "symbol", "epoch-A1")).toBe(false);
    expect(mayRead(third, "A", "symbol", "epoch-A2")).toBe(true);
    expect(mayReadEvidence(third, "A", "source")).toBe(false);
    expect(() => transfer(second, "B", "symbol", "A", "epoch-A1")).toThrow("EPOCH_REUSE");
    expect(() => transfer(first, "B", "symbol", "A", "unused")).toThrow("FORBIDDEN_TRANSFER");
  });
  it("denies deleted subjects/accounts and unauthorized Health writes", () => {
    const model = ledger();
    expect(mayWrite(model, "A", "symbol", "epoch-A1", "server-health", "append-snapshot")).toBe(true);
    expect(mayWrite(model, "A", "symbol", "epoch-A1", "client", "append-snapshot")).toBe(false);
    expect(mayWrite(model, "B", "symbol", "epoch-A1", "server-health", "append-snapshot")).toBe(false);
    for (const kind of ["update-snapshot", "delete-snapshot", "update-category", "delete-category"] as const) {
      expect(mayWrite(model, "A", "symbol", "epoch-A1", "server-health", kind)).toBe(false);
    }
    model.subjects[0].deleted = true;
    expect(mayRead(model, "A", "symbol")).toBe(false);
    model.subjects[0].deleted = false;
    model.actors[0].deleted = true;
    expect(mayRead(model, "A", "symbol")).toBe(false);
  });
  it("detects invalid evidence ownership and ambiguous current epochs", () => {
    const changed = ledger();
    changed.evidence[0].recordedOwner = "B";
    expect(() => validateLedger(changed)).toThrow("EVIDENCE_ORIGIN");
    const ambiguous = ledger();
    ambiguous.epochs.push({ id: "other", subject: "symbol", owner: "B", current: true });
    expect(() => validateLedger(ambiguous)).toThrow("CURRENT_EPOCH");
  });
  it("refuses unbound legacy no-write qualification", () =>
    expect(() => assertPersistence(store(), store(), store(), ledger())).toThrow("LEGACY_PERSISTENCE_DISABLED"));
  it("detects deliberate snapshot aliasing", () => {
    const observed = store();
    observed.snapshots.push({ ...observed.snapshots[0], id: "aliased" });
    expect(() => validateStore(observed, ledger())).toThrow("SNAPSHOT_ALIAS");
    expect(() => assertPersistence(store(), store(), observed, ledger())).toThrow("LEGACY_PERSISTENCE_DISABLED");
  });
  it("detects historical mutation including apparently equivalent timestamp spelling", () => {
    for (const raw of [{ score: 99 }, { calculatedAt: "2026-01-01T00:00:00+00:00", score: 42 }]) {
      const observed = store();
      observed.snapshots[0].raw = raw;
      expect(() => assertPersistence(store(), store(), observed, ledger())).toThrow("LEGACY_PERSISTENCE_DISABLED");
    }
    const observed = store();
    observed.categories[0].raw = { score: 99 };
    expect(() => assertPersistence(store(), store(), observed, ledger())).toThrow("LEGACY_PERSISTENCE_DISABLED");
  });
  it("detects forbidden inserts, deletion and corrupted expectations", () => {
    const extra = store();
    const additional = { ...extra.snapshots[0], id: "extra", fingerprint: "b".repeat(64) };
    extra.snapshots.push(additional);
    extra.categories.push(...store().categories.map(row => ({ ...row, id: `extra:${row.id}`, snapshot: "extra" })));
    expect(() => assertPersistence(store(), store(), extra, ledger())).toThrow("LEGACY_PERSISTENCE_DISABLED");
    expect(() => assertPersistence(store(), store(), { snapshots: [], categories: [] }, ledger())).toThrow("LEGACY_PERSISTENCE_DISABLED");
    const wrongExpected = store();
    wrongExpected.snapshots[0].raw = { score: 1 };
    expect(() => assertPersistence(store(), wrongExpected, wrongExpected, ledger())).toThrow("LEGACY_PERSISTENCE_DISABLED");
  });
  it("detects epoch, lineage and category relationship violations", () => {
    const badEpoch = store(); badEpoch.snapshots[0].epoch = "missing";
    expect(() => validateStore(badEpoch, ledger())).toThrow("SNAPSHOT_EPOCH");
    const badSource = store(); badSource.snapshots[0].sourceIds = ["foreign"];
    expect(() => validateStore(badSource, ledger())).toThrow("SOURCE_LINEAGE");
    const missing = store(); missing.categories.pop();
    expect(() => validateStore(missing, ledger())).toThrow("CATEGORY_RELATIONSHIPS");
    const alias = store(); alias.categories[0].category = alias.categories[1].category;
    expect(() => validateStore(alias, ledger())).toThrow("CATEGORY_ALIAS");
  });
  it("preserves old rows while denying their visibility after transfer and return", () => {
    const before = store();
    const afterTransfer = transfer(ledger(), "A", "symbol", "B", "epoch-B1");
    const afterReturn = transfer(afterTransfer, "B", "symbol", "A", "epoch-A2");
    expect(() => assertPersistence(before, before, before, afterReturn)).toThrow("LEGACY_PERSISTENCE_DISABLED");
    assertVisibility(before, ledger(), "A", "symbol", ["snapshot"]);
    assertVisibility(before, afterTransfer, "B", "symbol", []);
    assertVisibility(before, afterReturn, "A", "symbol", []);
    expect(() => assertVisibility(before, afterReturn, "A", "symbol", ["snapshot"])).toThrow("UNAUTHORIZED_VISIBILITY");
    expect(() => assertVisibility(before, ledger(), "B", "symbol", ["snapshot"])).toThrow("UNAUTHORIZED_VISIBILITY");
  });
});