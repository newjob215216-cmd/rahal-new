import { afterAll, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { L4_BIRTH_SOURCE_HASHES, proveL4BirthCorrespondence } from "./replayPresentationL4BirthProof";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const rawPath = "artifacts/api-server/test-results/replay-presentation/l4-execution-only/raw/L4.json";
const output = resolve(root, "artifacts/api-server/test-results/replay-presentation/l4-birth-correspondence-focused");
if (existsSync(output)) throw new Error("Focused output already exists; do not overwrite preserved evidence");
const rawText = readFileSync(resolve(root, rawPath), "utf8");
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const saved = JSON.parse(rawText);
const sources = Object.fromEntries(Object.keys(L4_BIRTH_SOURCE_HASHES)
  .map(p => [p, readFileSync(resolve(root, p), "utf8")]));
const artifact = { path: rawPath, sha256: sha(rawText) };
const copy = () => structuredClone(saved);
const proof = (raw = copy(), source = sources) => proveL4BirthCorrespondence(raw, source, artifact);
const baseline = (raw: any, leg: "control" | "query") =>
  raw.evidence.filter((e: any) => e.kind === "manifest" && e.label === "baseline")[leg === "control" ? 0 : 1];
function stages(raw: any, leg: "control" | "query") {
  const start = raw.evidence.indexOf(baseline(raw, leg));
  const end = raw.evidence.findIndex((e: any, i: number) => i > start && e.kind === "manifest" && e.label === "final");
  return raw.evidence.slice(start, end + 1).filter((e: any) => e.kind === "manifest" &&
    e.manifest.state.motorcycles.some((r: any) => r.id === "rp-L4-bike-subscription"));
}
const creation = (raw: any, leg: "control" | "query") =>
  raw.evidence.filter((e: any) => e.kind === "http" && e.method === "POST" &&
    e.request?.id === "rp-L4-bike-subscription")[leg === "control" ? 0 : 1];
const mutateEpoch = (raw: any, leg: "control" | "query", edit: (r: any) => void) =>
  stages(raw, leg).forEach((e: any) => e.manifest.state.motorcycle_ownerships.forEach(edit));
const rejected = (raw: any, needle: string) => {
  const p = proof(raw);
  expect(p.semanticCorrespondence).toBe(false);
  expect(p.derivedIntegrity.eachLegBirthIntegrity.control).toBe(false);
  expect(p.issues.some(i => i.path.includes(needle))).toBe(true);
  return p;
};
const diagnostics: { name: string; expectedRejectionObserved: boolean; issues: unknown }[] = [];
function negative(name: string, edit: (raw: any) => void, path: string, ambiguous = false) {
  it(name, () => {
    const raw = copy(); edit(raw);
    const p = rejected(raw, path);
    if (ambiguous) expect(p.issues.some(i => i.kind === "AMBIGUOUS" && i.path.includes(path))).toBe(true);
    diagnostics.push({ name, expectedRejectionObserved: true, issues: p.issues });
  });
}

describe("saved L4 secondary birth diagnostic (no database, server or scenario)", () => {
  it("establishes two unique source-backed birth chains, not L4 PASS", () => {
    const p = proof();
    expect(p.issues).toEqual([]);
    expect(p.semanticCorrespondence).toBe(true);
    expect(p.header.gate).toBe("NOT PASS");
    expect(p.header.productionComparatorIntegrated).toBe(false);
    expect(p.mappings.control?.epochId).toBe("e2b66a00-a9f3-4249-9efb-bfe6f96e6788");
    expect(p.mappings.query?.epochId).toBe("9fd486e1-6ef0-4011-a8f5-3929b4d744f9");
    expect(p.derivedIntegrity.eachLegBirthIntegrity).toEqual({ control: true, query: true });
    expect(p.originalOracleObservations.independentlyExplainedOwnershipObservations).toHaveLength(13);
  });
  it("preserves both literal starts, marking cross-leg inequality", () => {
    const p = proof();
    expect(p.literalEquality.controlStart).toBe("2026-10-04T04:44:32.490Z");
    expect(p.literalEquality.queryStart).toBe("2026-10-04T04:44:34.217Z");
    expect(p.literalEquality.literalStartEqual).toBe(false);
    expect(p.literalEquality.secondaryEpochUuidEqual).toBe(false);
    expect(p.literalEquality.secondaryPrivateIdEqual).toBe(true);
  });
  it("requires exact shared original checkpoint identity", () => {
    const p = proof();
    expect(p.literalEquality.primaryCheckpoint).toBe(true);
    expect(p.sharedCheckpoint.epoch?.id).toBe("f2132138-6bc8-4cf4-a95e-547be0390a6e");
    expect(p.sharedCheckpoint.epoch?.started_at).toBe("2026-10-04T04:44:32.177Z");
  });
  negative("rejects a different original checkpoint start", raw => {
    baseline(raw, "query").manifest.state.motorcycle_ownerships[0].started_at = "2026-10-04T04:44:32.178Z";
  }, "checkpoint.literalEquality");
  negative("rejects later mutation of the shared original epoch", raw => {
    raw.evidence.filter((e: any) => e.kind === "manifest" && e.label === "final")[1]
      .manifest.state.motorcycle_ownerships[0].owner_id = "wrong-owner";
  }, "checkpoint.epoch");
  negative("rejects wrong motorcycle to epoch", raw => {
    mutateEpoch(raw, "control", r => { r.motorcycle_id = "wrong-motorcycle"; });
  }, "epochFK");
  negative("rejects wrong owner to epoch", raw => {
    mutateEpoch(raw, "control", r => { r.owner_id = "wrong-owner"; });
  }, "epoch.authority");
  negative("rejects wrong CURRENT status", raw => {
    mutateEpoch(raw, "control", r => { r.status = "HISTORICAL"; });
  }, "epoch.authority");
  negative("duplicate candidate epochs are ambiguous, not first-row matched", raw => {
    for (const e of stages(raw, "control")) e.manifest.state.motorcycle_ownerships.push({
      ...e.manifest.state.motorcycle_ownerships[0], id: "a0000000-0000-4000-8000-000000000001",
    });
  }, "control.epoch", true);
  negative("rejects cross-leg UUID borrowing", raw => {
    const q = stages(raw, "query")[0].manifest.state.motorcycle_ownerships[0].id;
    mutateEpoch(raw, "control", r => { r.id = q; });
  }, "crossLeg.disjointEpochs");
  negative("rejects cross-leg start borrowing", raw => {
    const q = stages(raw, "query")[0].manifest.state.motorcycle_ownerships[0].started_at;
    mutateEpoch(raw, "control", r => { r.started_at = q; });
  }, "databaseBirth");
  negative("rejects matching owner/status/timestamps without a creation event", raw => {
    raw.evidence.splice(raw.evidence.indexOf(creation(raw, "control")), 1);
  }, "control.creation", true);
  negative("rejects position/timestamp-only matching with the wrong FK", raw => {
    const t = stages(raw, "control")[0].manifest.state.motorcycle_ownerships[0].started_at;
    mutateEpoch(raw, "control", r => { r.motorcycle_id = "unrelated-at-the-same-time"; r.started_at = t; });
  }, "epochFK");
  negative("duplicate successful creation candidates are ambiguous", raw => {
    const e = creation(raw, "control");
    raw.evidence.splice(raw.evidence.indexOf(e) + 1, 0, structuredClone(e));
  }, "control.creation", true);
  negative("rejects within-leg start drift", raw => {
    stages(raw, "control")[3].manifest.state.motorcycle_ownerships[0].started_at = "2026-10-04T04:44:32.491Z";
  }, "persistence");
  negative("rejects within-leg UUID drift", raw => {
    stages(raw, "control")[3].manifest.state.motorcycle_ownerships[0].id = "a0000000-0000-4000-8000-000000000002";
  }, "control.epoch", true);
  negative("rejects a start disconnected from its database birth", raw => {
    mutateEpoch(raw, "control", r => { r.started_at = "2026-10-04T04:45:32.205Z"; });
  }, "databaseBirth");
  negative("rejects differing business intent", raw => {
    creation(raw, "query").request.currentMileage = 1001;
  }, "businessIntent");
  negative("rejects a request-supplied ownership clock", raw => {
    creation(raw, "control").request.startedAt = "2026-10-04T04:44:32.490Z";
  }, "creation.clock");
  negative("rejects inconsistent scoped public identity projection", raw => {
    const e = stages(raw, "control")[0];
    e.manifest.state.sync_entities.find((r: any) => r.entity_id === "rp-L4-bike-subscription")
      .payload.rahalMotorcycleId = "RAHAL-MC-00000000000000000000000000000000";
  }, "sync_entities");
  negative("rejects missing already-established motorcycle relation", raw => {
    const p = raw.evidence.find((e: any) => e.kind === "correspondence-proof").proof;
    p.matchedRecordPairs = p.matchedRecordPairs.filter((r: any) => !(r.namespace === "motorcycle" &&
      r.control.rawRecordIdentity === "rp-L4-bike-subscription"));
  }, "existingRelation.motorcycle", true);
  it("rejects changed acquisition-time source", () => {
    const path = "artifacts/api-server/src/lib/motorcycleIdentity.ts";
    const p = proof(copy(), { ...sources, [path]: sources[path] + "\n" });
    expect(p.semanticCorrespondence).toBe(false);
    expect(p.issues.some(i => i.path === `source.${path}`)).toBe(true);
    diagnostics.push({ name: "changed source", expectedRejectionObserved: true, issues: p.issues });
  });
  it("rejects missing acquisition-time source", () => {
    const source = { ...sources }; delete source["lib/db/migrations/0004_slow_patriot.sql"];
    expect(proof(copy(), source).semanticCorrespondence).toBe(false);
  });
  it("does not admit secondary snapshots or create fingerprint aliases", () => {
    const raw = copy();
    stages(raw, "control")[0].manifest.state.health_snapshots.push({ id: "unproved-secondary-snapshot" });
    const p = proof(raw);
    expect(p.semanticCorrespondence).toBe(true);
    expect(p.health.secondarySnapshotsAdmitted).toBe(false);
    expect(p.health.fingerprintAliasesCreated).toBe(false);
    expect(p.health.exactFingerprintGuardChanged).toBe(false);
    expect(p.health.parentFirstContractChanged).toBe(false);
    expect(p.health.existingSnapshotAndCategoryPairs).toHaveLength(11);
  });
  it("retains ALL native digest and ambiguous/unmatched observations unchanged", () => {
    const p = proof(), original = saved.evidence.find((e: any) => e.kind === "correspondence-proof").proof;
    expect(p.derivedIntegrity.nativeDigestObservationsUnchanged).toEqual(original.digestProofs);
    expect(p.derivedIntegrity.fullL4DerivedIntegrityEstablished).toBe(false);
    expect(p.originalOracleObservations.outcomes).toEqual(original.outcomes);
    expect(p.originalOracleObservations.ambiguous).toEqual(original.ambiguousCandidates);
    expect(p.originalOracleObservations.unmatched).toEqual(original.unmatchedRecords);
  });
  it("does not mutate raw evidence and does not use recorded pair array position", () => {
    const raw = copy(), before = JSON.stringify(raw);
    proof(raw);
    expect(JSON.stringify(raw)).toBe(before);
    raw.evidence.find((e: any) => e.kind === "correspondence-proof").proof.matchedRecordPairs.reverse();
    expect(proof(raw).semanticCorrespondence).toBe(true);
  });
});

afterAll(() => {
  expect(readFileSync(resolve(root, rawPath), "utf8")).toBe(rawText);
  for (const [path, text] of Object.entries(sources)) expect(readFileSync(resolve(root, path), "utf8")).toBe(text);
  mkdirSync(output, { recursive: true });
  writeFileSync(resolve(output, "L4.birth-proof.json"), JSON.stringify(proof(), null, 2));
  writeFileSync(resolve(output, "negative-checks.json"), JSON.stringify(diagnostics, null, 2));
});