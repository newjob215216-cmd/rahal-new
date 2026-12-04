import { expect } from "vitest";
import { validateCorrespondence } from "./replayPresentationCorrespondenceComparison";
import { CorrespondenceFailure, type ProofContext } from "./replayPresentationProof";

/**
 * Paired-run correspondence only. Within-run replay comparisons remain exact.
 * Snapshot identity: motorcycle + canonical ownership epoch + ownership start +
 * calculation version + exact input fingerprint + exact calculated_at.
 * Category identity: canonical snapshot FK + category_id.
 * API history is an ordered response, not reordered by this comparator.
 */
export function comparePair(left: any, right: any, events: any[], context?: ProofContext) {
  // Explicitly scoped opt-in: the remaining eleven scenarios retain their
  // validated oracle. The new branch never falls back to UUID/position matching.
  if (context) {
    const proof = validateCorrespondence(context, events, { control: left, query: right });
    events.push({ kind: "correspondence-proof", proof });
    if (!proof.summary.complete) throw new CorrespondenceFailure(proof);
    return;
  }
  const forward = new Map<string, string>(), reverse = new Map<string, string>();
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  function bind(a: string, b: string, path: string) {
    if (a !== b) {
      expect(uuid.test(a) && uuid.test(b), `${path}: only generated UUIDs may correspond`).toBe(true);
    }
    if (forward.has(a)) expect(forward.get(a), path).toBe(b);
    if (reverse.has(b)) expect(reverse.get(b), path).toBe(a);
    if (forward.has(a) && reverse.has(b)) return;
    forward.set(a, b); reverse.set(b, a);
    events.push({ kind: "correspondence", path, control: a, query: b });
  }
  function canonicalId(id: string, query: boolean) {
    return query ? reverse.get(id) ?? id : id;
  }
  function keyed(a: any[], b: any[], path: string, key: (row: any, query: boolean) => string) {
    expect(b.length, `${path}: record count`).toBe(a.length);
    const control = new Map<string, any>(), query = new Map<string, any>();
    for (const [rows, index, side] of [[a, control, false], [b, query, true]] as const) {
      for (const row of rows) {
        const identity = key(row, side);
        expect(index.has(identity), `${path}: ambiguous duplicate semantic identity ${identity}`).toBe(false);
        index.set(identity, row);
      }
    }
    expect([...query.keys()].sort(), `${path}: exact semantic identities`).toEqual([...control.keys()].sort());
    // Bind all generated row IDs first, then compare all fields/FKs without stripping.
    for (const [identity, row] of control) bind(row.id, query.get(identity).id, `${path}[${identity}].id`);
    for (const [identity, row] of control) walk(row, query.get(identity), `${path}[${identity}]`, "");
  }
  function walk(a: any, b: any, path: string, key: string) {
    if (a === b) return;
    if (typeof a === "string" && typeof b === "string") {
      if (uuid.test(a) && uuid.test(b)) { bind(a, b, path); return; }
      // Existing paired-run allowance: server-created wall-clock metadata only.
      // calculated_at, ownership_started_at, semantic dates and fingerprints stay exact.
      if (/^(created_at|createdAt|updated_at|updatedAt)$/.test(key) &&
          /^\d{4}-\d\d-\d\dT.*Z$/.test(a) && /^\d{4}-\d\d-\d\dT.*Z$/.test(b)) {
        if (forward.has(a)) expect(forward.get(a), path).toBe(b);
        if (reverse.has(b)) expect(reverse.get(b), path).toBe(a);
        forward.set(a, b); reverse.set(b, a);
        events.push({ kind: "correspondence", path, control: a, query: b });
        return;
      }
    }
    if (Array.isArray(a) && Array.isArray(b)) {
      if (path.endsWith(".state.health_snapshots")) {
        keyed(a, b, path, (r, query) => JSON.stringify([
          r.motorcycle_id, canonicalId(r.ownership_epoch, query), r.ownership_started_at,
          r.calculation_version, r.input_fingerprint, r.calculated_at,
        ]));
      } else if (path.endsWith(".state.categories")) {
        keyed(a, b, path, (r, query) => JSON.stringify([canonicalId(r.snapshot_id, query), r.category_id]));
      } else {
        expect(a.length, path).toBe(b.length);
        a.forEach((v, i) => walk(v, b[i], `${path}[${i}]`, key));
      }
    } else if (a && b && typeof a === "object" && typeof b === "object") {
      expect(Object.keys(a).sort(), path).toEqual(Object.keys(b).sort());
      // The FK mapping must be established before category rows, independent of
      // object property insertion order. Every other field retains its old order.
      const keys = Object.keys(a);
      if (keys.includes("health_snapshots") && keys.includes("categories")) {
        keys.splice(keys.indexOf("health_snapshots"), 1);
        keys.splice(keys.indexOf("categories"), 0, "health_snapshots");
      }
      for (const k of keys) walk(a[k], b[k], `${path}.${k}`, k);
    } else expect(b, path).toEqual(a);
  }
  walk(JSON.parse(JSON.stringify(left)), JSON.parse(JSON.stringify(right)), "$", "");
}