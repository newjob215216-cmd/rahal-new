import { afterAll, describe, expect, it } from "vitest";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { establishCorrespondence, splitEvidence } from "./replayPresentationCorrespondence";
import { establishL3OwnershipEpochs } from "./replayPresentationL3OwnershipEpoch";
import { validateCorrespondence } from "./replayPresentationCorrespondenceComparison";
import { ProofLedger } from "./replayPresentationProof";

const root = "test-results/replay-presentation";
const out = `${root}/l3-epoch-extension-focused`;
const source = `${root}/L3.json`;
const sha = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const originalSHA = sha(source);
const saved = () => JSON.parse(readFileSync(source, "utf8"));
const context = { scenario: "L3", originalRawScenarioResult: "FAIL",
  sourceEvidence: [{ path: source, sha256: originalSHA }] };
// Assertions of known evidence, NEVER correspondence keys in the implementation.
const ids = {
  original: "63758019-57ea-4fac-9385-84b0fb2101e4",
  controlB: "c655f89a-dc56-45d2-8b9d-0d3877d67491",
  queryB: "99a9ef28-b748-4d33-9ef3-f7d46bb6c27e",
  controlReturned: "760c3431-1f8e-479b-ab7c-036cb0cf72c2",
  queryReturned: "ce12f10b-80ef-4971-8072-5c9ed1602626",
};
const fingerprints = [
  "5615e549bd1b198fe365a0f5ef366fab1e729a00e9523f2fa159577659497c68",
  "c67609e2befeaf0f226b986f2c46a86c20351661d9d59cdf54a6ae36ac8186f1",
];
const records: any[] = [];
const code = ["replayPresentationCorrespondence.ts", "replayPresentationL3OwnershipEpoch.ts",
  "replayPresentationProof.ts", "replayPresentationCorrespondenceComparison.ts",
  "replayPresentationOwnershipAudit.ts"];
const proofContext = () => ({ ...context,
  sourceCodeDigests: Object.fromEntries(code.map(p => [p, sha(`src/test/${p}`)])) });
function dependencies(events: any[]) {
  // Reuse only successfully established primary relations, not epoch/child
  // bindings. Local tests then exercise the ownership extension in isolation.
  const established = establishCorrespondence(context, events);
  const ledger = new ProofLedger(context);
  for (const pair of established.ledger.manifest.matchedRecordPairs.filter(p =>
    ["motorcycle", "credential", "acceptance-event"].includes(p.namespace)))
    expect(ledger.bind(pair.namespace, pair.control.rawRecordIdentity, pair.query.rawRecordIdentity,
      pair.matchingReason, pair.secondaryEvidence, pair.primaryKeyComponents)).toBe(true);
  return { ledger, control: established.control, query: established.query };
}
function run(events: any[]) {
  const input = JSON.stringify(events);
  const { ledger, control, query } = dependencies(events);
  const result = establishL3OwnershipEpochs(ledger, control, query);
  expect(JSON.stringify(events)).toBe(input);
  return { ledger, result, control, query };
}
function queryLeg(c: any) { return splitEvidence(c.evidence).query; }
function alterRows(c: any, edit: (rows: any[], capture: any) => void) {
  for (const m of queryLeg(c).manifests) edit(m.manifest.state.motorcycle_ownerships, m);
}
function rejected(c: any, name: string) {
  const { result, ledger } = run(c.evidence);
  expect(result.semanticCorrespondence.complete).toBe(false);
  expect(result.derivedIntegrity.status).toBe("UNPROVEN");
  expect(ledger.manifest.matchedRecordPairs.filter(p => p.namespace === "epoch")).toHaveLength(0);
  expect(ledger.manifest.outcomes.some(o => o.path === "l3.ownershipEpoch")).toBe(true);
  records.push({ name, rejected: true, result, outcomes: ledger.manifest.outcomes });
}

describe("L3 ONLY: complete causal ownership-epoch correspondence", () => {
  it("maps every actual A-B-A epoch bijectively, including returned A and retired B", () => {
    const { result, ledger } = run(saved().evidence);
    expect(result.semanticCorrespondence).toMatchObject({ complete: true, forwardUnique: true, reverseUnique: true });
    expect(result.semanticCorrespondence.pairs.map(p => [p.control, p.query])).toEqual([
      [ids.original, ids.original], [ids.controlB, ids.queryB], [ids.controlReturned, ids.queryReturned],
    ]);
    expect(ledger.related("epoch", ids.controlReturned, ids.queryB)).toBe(false);
    expect(result.derivedIntegrity).toEqual({ status: "PROVEN_CAUSAL_LIFECYCLE",
      cryptographicIntegrity: "NOT_CLAIMED", dependentRecords: "SEPARATE_OBLIGATIONS" });
    expect(ledger.manifest.matchedRecordPairs.filter(p => p.namespace !== "epoch" &&
      !["motorcycle", "credential", "acceptance-event"].includes(p.namespace))).toHaveLength(0);
    writeFileSync(`${out}/ownership-only.proof.json`, JSON.stringify({
      gate: "NOT PASS", originalRawScenarioResult: "FAIL", ...result, proof: ledger.finish(),
    }, null, 2));
  });
  it("independent fresh allocations succeed while literal UUID inequality remains recorded", () => {
    const c = saved(), replacements = new Map([[ids.queryB, randomUUID()], [ids.queryReturned, randomUUID()]]);
    // Fault/physical-allocation simulation in memory only; no saved fixture edits.
    alterRows(c, rows => rows.forEach(r => { r.id = replacements.get(r.id) ?? r.id; }));
    const { result, ledger } = run(c.evidence);
    expect(result.semanticCorrespondence.complete).toBe(true);
    expect(result.literalEquality.filter(p => !p.equal)).toHaveLength(2);
    expect(ledger.canonical("epoch", replacements.get(ids.queryReturned)!, true)).toBe(ids.controlReturned);
    const pair = ledger.manifest.matchedRecordPairs.find(p => p.control.rawRecordIdentity === ids.controlReturned);
    expect(pair.literalEquality).toEqual({ controlUUID: ids.controlReturned,
      queryUUID: replacements.get(ids.queryReturned), equal: false });
    expect(pair.physicalObservations.query.some((o: any) => o.row?.id === replacements.get(ids.queryReturned))).toBe(true);
    expect(JSON.stringify(c.evidence)).toContain(fingerprints[1]); // Never rewritten to fit synthetic UUIDs.
  });
  it("row permutation and capture-label changes cannot change identity", () => {
    const c = saved();
    for (const e of c.evidence) if (e.kind === "manifest") {
      e.manifest.state.motorcycle_ownerships.reverse();
      if (!["baseline", "final"].includes(e.label)) e.label = randomUUID();
    }
    const { result } = run(c.evidence);
    expect(result.semanticCorrespondence.complete).toBe(true);
    expect(result.semanticCorrespondence.pairs.find(p => p.control === ids.controlReturned)?.query).toBe(ids.queryReturned);
  });
  it("equal frozen timestamps and a zero-duration B interval do not select candidates", () => {
    const { result } = run(saved().evidence);
    expect(result.semanticCorrespondence.complete).toBe(true);
    const final = queryLeg(saved()).manifests.find((m: any) => m.label === "final").manifest.state;
    const b = final.motorcycle_ownerships.find((r: any) => r.id === ids.queryB);
    const returned = final.motorcycle_ownerships.find((r: any) => r.id === ids.queryReturned);
    expect(b.started_at).toBe(b.ended_at);
    expect(b.ended_at).toBe(returned.started_at);
  });
  it("ownership succeeds but literal Health mismatch and absent own-preimages remain unresolved", () => {
    const c = saved(), before = JSON.stringify(c);
    const proof = validateCorrespondence(proofContext(), c.evidence);
    expect(JSON.stringify(c)).toBe(before);
    const epochs = proof.matchedRecordPairs.filter(p => p.namespace === "epoch");
    expect(epochs).toHaveLength(3);
    expect(epochs.every(p => p.semanticCorrespondence.complete)).toBe(true);
    expect(epochs.filter(p => !p.literalEquality.equal)).toHaveLength(2);
    const digest = proof.digestProofs.find(d => d.originalControlDigest === fingerprints[0] &&
      d.originalQueryDigest === fingerprints[1]);
    expect(digest).toMatchObject({ literalDigestEqual: false, result: "DERIVATION_UNPROVEN",
      eachLegDigestValid: { control: null, query: null } });
    expect(proof.outcomes.some(o => o.outcome === "EXACT_MISMATCH" && o.path.startsWith("snapshot."))).toBe(true);
    expect(proof.outcomes.some(o => o.outcome === "DERIVATION_UNPROVEN")).toBe(true);
    expect(proof.summary.complete).toBe(false);
    expect(proof.summary.gate).toBe("NOT PASS");
    expect(proof.matchedRecordPairs.some(p => p.namespace === "fingerprint")).toBe(false);
    const queryReturnSnapshot = queryLeg(c).manifests.find((m: any) => m.label === "final")
      .manifest.state.health_snapshots.find((s: any) => s.ownership_epoch === ids.queryReturned);
    expect(proof.matchedRecordPairs.some(p => p.namespace === "snapshot" &&
      p.query.rawRecordIdentity === queryReturnSnapshot.id)).toBe(false);
    writeFileSync(`${out}/L3.proof.json`, JSON.stringify(proof, null, 2));
  });
});

describe("L3 ONLY: adversarial in-memory evidence faults; original fixture unchanged", () => {
  it("swapped returned A and retired B rejects the actual bad positional pairing", () => {
    const d = dependencies(saved().evidence);
    const before = JSON.stringify([d.control.events, d.query.events]);
    // Inject the original oracle's wrong proposed relation, not a consistent
    // alpha-renaming of physical allocations or a changed product fixture.
    expect(d.ledger.bind("epoch", ids.controlReturned, ids.queryB, "Deliberate positional oracle fault",
      [{ fault: true }], { faultyOracle: [true, true] })).toBe(true);
    const result = establishL3OwnershipEpochs(d.ledger, d.control, d.query);
    expect(result.semanticCorrespondence.complete).toBe(false);
    expect(result.derivedIntegrity.status).toBe("UNPROVEN");
    expect(d.ledger.manifest.outcomes.some(o => o.path === "l3.ownershipEpoch")).toBe(true);
    expect(JSON.stringify([d.control.events, d.query.events])).toBe(before);
    records.push({ name: "returned A vs retired B oracle relation", rejected: true, result });
  });
  it("same owner but wrong predecessor rejects reuse of initial A", () => {
    const d = dependencies(saved().evidence);
    expect(d.ledger.bind("epoch", ids.original, ids.queryReturned, "Deliberate same-owner wrong-lineage fault",
      [{ fault: true }], { owner: ["rp-L3-A", "rp-L3-A"] })).toBe(true);
    const result = establishL3OwnershipEpochs(d.ledger, d.control, d.query);
    expect(result.semanticCorrespondence.complete).toBe(false);
    expect(d.ledger.manifest.outcomes.some(o => o.path === "l3.ownershipEpoch")).toBe(true);
    expect(d.ledger.related("epoch", ids.controlReturned, ids.queryReturned)).toBe(false);
    records.push({ name: "same-owner wrong lineage/predecessor relation", rejected: true, result });
  });
  it("duplicate successor candidates reject, never sorted to select a winner", () => {
    const c = saved();
    const m = queryLeg(c).manifests.find((m: any) => m.label === "after-return");
    const r = m.manifest.state.motorcycle_ownerships.find((r: any) => r.id === ids.queryReturned);
    m.manifest.state.motorcycle_ownerships.push({ ...r, id: randomUUID() });
    rejected(c, "duplicate candidate");
  });
  it("missing successful acceptance evidence rejects", () => {
    const c = saved(), q = queryLeg(c);
    const removed = q.events.find(e => e.kind === "http" && e.request?.operationId === "accept-L3-return");
    c.evidence = c.evidence.filter((e: any) => e !== removed);
    rejected(c, "missing acceptance");
  });
  it("wrong motorcycle rejects even with unchanged owner/status/interval", () => {
    const c = saved();
    alterRows(c, rows => rows.forEach(r => { if (r.id === ids.queryReturned) r.motorcycle_id = "another-bike"; }));
    rejected(c, "wrong motorcycle");
  });
  it("changed terminal lifecycle status rejects, not paired on owner", () => {
    const c = saved();
    const m = queryLeg(c).manifests.find((m: any) => m.label === "final");
    m.manifest.state.motorcycle_ownerships.find((r: any) => r.id === ids.queryB).status = "CURRENT";
    rejected(c, "wrong status/current cardinality");
  });
  it("changed interval rejects exact millisecond difference", () => {
    const c = saved();
    alterRows(c, rows => rows.forEach(r => {
      if (r.id === ids.queryB && r.ended_at !== null) r.ended_at = "2026-10-03T18:00:25.691Z";
    }));
    rejected(c, "wrong interval");
  });
  it("non-bijective existing reuse rejects before adding any epoch relation", () => {
    const d = dependencies(saved().evidence);
    expect(d.ledger.bind("epoch", "unrelated-epoch", ids.queryReturned,
      "Deliberate test corruption", [{ fault: true }], { fault: [true, true] })).toBe(true);
    const result = establishL3OwnershipEpochs(d.ledger, d.control, d.query);
    expect(result.semanticCorrespondence.complete).toBe(false);
    expect(d.ledger.manifest.matchedRecordPairs.filter(p => p.namespace === "epoch")).toHaveLength(1);
    expect(d.ledger.related("epoch", ids.controlReturned, ids.queryReturned)).toBe(false);
    expect(d.ledger.manifest.outcomes.some(o => o.reason.includes("Non-bijective"))).toBe(true);
  });
  it("wrong actual transition operation rejects despite same final A owner", () => {
    const c = saved();
    queryLeg(c).events.find(e => e.kind === "http" && e.request?.operationId === "accept-L3-return")
      .request.operationId = "different-acceptance";
    rejected(c, "wrong transition operation");
  });
  it("wrong revision increment rejects", () => {
    const c = saved();
    for (const m of queryLeg(c).manifests.filter((m: any) =>
      m.manifest.state.motorcycle_ownerships.some((r: any) => r.id === ids.queryReturned)))
      m.manifest.state.motorcycles.find((b: any) => b.id === "rp-L3-bike").revision = 4;
    rejected(c, "wrong revision transition");
  });
  it("missing applied receipt rejects, not inferred from HTTP success", () => {
    const c = saved();
    for (const m of queryLeg(c).manifests)
      m.manifest.state.sync_operations = m.manifest.state.sync_operations.filter((r: any) =>
        !r.operation_id.endsWith(":accept-L3-return"));
    rejected(c, "missing applied receipt");
  });
  it("wrong audit recipient rejects, with no audit correspondence created by this extension", () => {
    const c = saved();
    for (const m of queryLeg(c).manifests) for (const r of m.manifest.state.audit)
      if (r.action === "OWNERSHIP_ACCEPTED" && r.user_id === "rp-L3-A") r.user_id = "rp-L3-B";
    rejected(c, "wrong audit recipient");
  });
  it("an extra unknown epoch semantic field rejects rather than being ignored", () => {
    const c = saved();
    alterRows(c, rows => rows.forEach(r => { r.hidden_predecessor = "unapproved"; }));
    rejected(c, "unknown persisted epoch field");
  });
  it("a later historical owner mutation rejects even after valid transfers", () => {
    const c = saved();
    const m = queryLeg(c).manifests.find((m: any) => m.label === "final");
    m.manifest.state.motorcycle_ownerships.find((r: any) => r.id === ids.original).owner_id = "rp-L3-B";
    rejected(c, "historical owner mutation");
  });
});

afterAll(() => {
  expect(sha(source)).toBe(originalSHA);
  const summary = JSON.parse(readFileSync(`${root}/summary.json`, "utf8"));
  const counts = { PASS: summary.filter((s: any) => s.result === "PASS").length,
    FAIL: summary.filter((s: any) => s.result === "FAIL").length };
  expect(counts).toEqual({ PASS: 11, FAIL: 4 });
  writeFileSync(`${out}/validation.json`, JSON.stringify({
    mode: "L3-only saved-evidence focused tests; no live execution, fixture edits or full-suite run",
    source: { path: source, beforeSHA256: originalSHA, afterSHA256: sha(source) },
    negativeEvidence: records, scenarioPromotedToPass: false, L3Gate: "NOT PASS",
    originalGlobalCounts: counts, L2Reopened: false, sourceCodeDigests: proofContext().sourceCodeDigests,
  }, null, 2));
});