import { assertExact, insist, unique } from "./assertions";
import { categories } from "./contract";
import { mayRead, validateLedger, type Ledger } from "./state";

export interface Snapshot {
  id: string; subject: string; epoch: string; version: "9.0.0"; fingerprint: string;
  sourceIds: string[];
  /** Complete fixture-defined row content, including original timestamp representations. */
  raw: unknown;
}
export interface CategoryRow { id: string; snapshot: string; category: string; raw: unknown }
export interface Store { snapshots: Snapshot[]; categories: CategoryRow[] }
export function validateStore(store: Store, ledger: Ledger): void {
  validateLedger(ledger);
  unique(store.snapshots.map(row => row.id), "SNAPSHOT_IDS");
  unique(store.categories.map(row => row.id), "CATEGORY_IDS");
  unique(store.snapshots.map(row => JSON.stringify([row.subject, row.version, row.fingerprint])), "SNAPSHOT_ALIAS");
  unique(store.categories.map(row => JSON.stringify([row.snapshot, row.category])), "CATEGORY_ALIAS");
  for (const snapshot of store.snapshots) {
    insist(snapshot.version === "9.0.0" && /^[a-f0-9]{64}$/.test(snapshot.fingerprint), "SNAPSHOT_IDENTITY_DOMAIN");
    insist(ledger.epochs.some(epoch => epoch.id === snapshot.epoch && epoch.subject === snapshot.subject), "SNAPSHOT_EPOCH");
    unique(snapshot.sourceIds, "SOURCE_IDS");
    for (const id of snapshot.sourceIds) {
      const source = ledger.evidence.find(row => row.id === id);
      insist(source?.subject === snapshot.subject && source.readableEpochs.includes(snapshot.epoch), "SOURCE_LINEAGE");
    }
    const rows = store.categories.filter(row => row.snapshot === snapshot.id);
    insist(rows.length === 10 && categories.every(id => rows.some(row => row.category === id)), "CATEGORY_RELATIONSHIPS");
  }
  insist(store.categories.every(row => store.snapshots.some(snapshot => snapshot.id === row.snapshot)), "ORPHAN_CATEGORY");
}
export function assertPersistence(before: Store, expected: Store, observed: Store, ledger: Ledger): void {
  throw new Error("LEGACY_PERSISTENCE_DISABLED");
}
export function assertVisibility(store: Store, ledger: Ledger, actor: string | null, subject: string,
  observedIds: readonly string[]): void {
  validateStore(store, ledger);
  const epoch = ledger.subjects.find(row => row.id === subject)?.currentEpoch;
  const expected = mayRead(ledger, actor, subject)
    ? store.snapshots.filter(row => row.subject === subject && row.epoch === epoch).map(row => row.id).sort()
    : [];
  unique([...observedIds], "DUPLICATE_VISIBLE_SNAPSHOT");
  // Membership oracle only: HTTP history ordering and its 100-row cap need a separate adapter.
  assertExact(expected, [...observedIds].sort(), "UNAUTHORIZED_VISIBILITY");
}