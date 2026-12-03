import { assertExact, insist, unique } from "./assertions";
import { capture, requireCapture, type Capture } from "./baseline";
import { validateStore, type Store } from "./persistence";
import { mayWrite, transfer, type Ledger, type Write } from "./state";

export interface Operation {
  actor: string | null; writer: "client" | "server-health"; operation: Write;
  subject: string; epoch: string; generation: number;
  preconditions: { currentOwner: string; currentEpoch: string };
  writes: Store;
}
function bindRows(store: Store): void {
  for (const row of store.snapshots) {
    const raw = row.raw as Record<string, unknown> | null;
    insist(raw && typeof raw === "object", "RAW_SNAPSHOT");
    for (const [key, value] of Object.entries({
      id: row.id, motorcycle_id: row.subject, ownership_epoch: row.epoch,
      calculation_version: row.version, input_fingerprint: row.fingerprint,
    })) assertExact(value, raw[key], `RAW_IDENTITY:${key}`);
  }
  for (const row of store.categories) {
    const raw = row.raw as Record<string, unknown> | null;
    insist(raw && typeof raw === "object", "RAW_CATEGORY");
    for (const [key, value] of Object.entries({ id: row.id, snapshot_id: row.snapshot, category_id: row.category })) {
      assertExact(value, raw[key], `RAW_CATEGORY_IDENTITY:${key}`);
    }
  }
}
/** Trusted plan driver owns this session. Scenario code receives no state mutators. */
export function operationSession(initial: Ledger, initialStore: Store) {
  let generation = 0;
  let state = capture(initial, generation);
  let stored = capture(initialStore, generation);
  validateStore(stored.read(), state.read()); bindRows(stored.read());
  return Object.freeze({
    baseline(): Capture<Store> { return stored; },
    generation(): number { return generation; },
    transfer(actor: string, subject: string, recipient: string, epoch: string): void {
      const next = transfer(state.read(), actor, subject, recipient, epoch);
      generation++;
      state = capture(next, generation);
      stored = capture(stored.read(), generation);
    },
    verify(op: Operation, baseline: Capture<Store>, observed: Store): void {
      const before = requireCapture(baseline, generation);
      insist(baseline === stored && op.generation === generation, "STALE_EXPECTED_STATE");
      const ledger = state.read();
      const epoch = ledger.epochs.find(e => e.subject === op.subject && e.current);
      assertExact({ currentOwner: epoch?.owner, currentEpoch: epoch?.id }, op.preconditions, "OPERATION_PRECONDITION");
      insist(mayWrite(ledger, op.actor, op.subject, op.epoch, op.writer, op.operation), "UNAUTHORIZED_OPERATION");
      const additions = capture(op.writes, generation).read();
      insist(additions.snapshots.length > 0, "EMPTY_WRITE_SET");
      for (const row of additions.snapshots) {
        insist(row.subject === op.subject && row.epoch === op.epoch, "WRITE_SCOPE");
      }
      unique(additions.snapshots.map(row => row.id), "WRITE_IDS");
      bindRows(additions);
      const expected = { snapshots: [...before.snapshots, ...additions.snapshots],
        categories: [...before.categories, ...additions.categories] };
      validateStore(expected, ledger); bindRows(observed);
      validateStore(observed, ledger);
      for (const row of before.snapshots) {
        assertExact(row, observed.snapshots.find(item => item.id === row.id), "IMMUTABLE_SNAPSHOT");
      }
      for (const row of before.categories) {
        assertExact(row, observed.categories.find(item => item.id === row.id), "IMMUTABLE_CATEGORY");
      }
      assertExact(expected, observed, "FORBIDDEN_OR_MISSING_WRITE");
      generation++;
      stored = capture(observed, generation);
      state = capture(ledger, generation);
    },
  });
}