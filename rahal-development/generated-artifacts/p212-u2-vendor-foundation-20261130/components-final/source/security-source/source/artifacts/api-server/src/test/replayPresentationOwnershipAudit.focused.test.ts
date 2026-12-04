import { afterAll, describe, expect, it } from "vitest";
import { randomUUID, createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { establishOwnershipAudits } from "./replayPresentationOwnershipAudit";
import { OWNERSHIP_AUDIT_NAMESPACE as ns, ProofLedger } from "./replayPresentationProof";
import { validateCorrespondence } from "./replayPresentationCorrespondenceComparison";
import type { LegEvidence } from "./replayPresentationCorrespondence";

const dir = "test-results/replay-presentation/l2-audit-extension-focused";
const sha = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const before = JSON.parse(readFileSync(`${dir}/before-hashes.json`, "utf8"));
const passport = "RAHAL-MC-12345678901234567890123456789012";
const bike = "business-motorcycle";
const actions = ["TRANSFER_CREDENTIAL_CREATED", "OWNERSHIP_TRANSFER_COMPLETED", "OWNERSHIP_ACCEPTED"];

/** Pure correspondence fixtures, not live-operation fault evidence. Three
 * alternating transfers repeat the same actor/action after a round trip. */
function synthetic(count = 1) {
  const initial = randomUUID();
  function leg(query: boolean): LegEvidence {
    const events: any[] = [], audits: any[] = [], receipts: any[] = [];
    const mc = { id: bike, owner_id: "owner-one", revision: 0, rahal_motorcycle_id: passport };
    const epochs: any[] = [{ id: initial, motorcycle_id: bike, owner_id: mc.owner_id,
      status: "CURRENT", started_at: "2029-01-01T00:00:00.000Z", ended_at: null }];
    const manifest = () => events.push({ kind: "manifest", label: randomUUID(), manifest: { state: structuredClone({
      motorcycles: [mc], motorcycle_ownerships: epochs, sync_operations: receipts, audit: audits,
    }) } });
    manifest();
    for (let i = 0; i < count; i++) {
      const issuer = mc.owner_id, recipient = issuer === "owner-one" ? "owner-two" : "owner-one";
      const credential = randomUUID(), operation = `business-issue-${i}`, acceptance = `business-accept-${i}`;
      const expiresAt = "2035-02-01T00:00:00.000Z";
      const dto = { id: bike, rahalMotorcycleId: passport };
      const issued = { credentialId: credential, status: "ACTIVE", expiresAt, motorcycle: dto };
      events.push({ kind: "http", method: "POST", path: `/motorcycles/${bike}/transfer-credentials`,
        actor: issuer, request: { operationId: operation, expiresInMinutes: 30 }, status: 201, response: issued });
      receipts.push({ owner_id: issuer, operation_id: `transfer-credential:${bike}:${operation}`,
        status: "applied", request_hash: "untouched-fixture-digest", response: issued });
      const accepted = { credentialId: credential, status: "COMPLETED", revision: mc.revision + 1, motorcycle: dto };
      events.push({ kind: "http", method: "POST", path: `/ownership/transfers/${credential}/confirm`,
        actor: recipient, request: { operationId: acceptance }, status: 200, response: accepted });
      receipts.push({ owner_id: recipient, operation_id: `ownership-transfer:${credential}:${acceptance}`,
        status: "applied", request_hash: "untouched-fixture-digest", response: accepted });
      const at = `203${i}-01-02T00:00:00.000Z`;
      const prior = epochs.find(e => e.status === "CURRENT");
      prior.status = "HISTORICAL"; prior.ended_at = at;
      epochs.push({ id: randomUUID(), motorcycle_id: bike, owner_id: recipient,
        status: "CURRENT", started_at: at, ended_at: null });
      mc.owner_id = recipient; mc.revision++;
      for (const action of actions) {
        const created = action === actions[0], completed = action === actions[1];
        audits.push({ id: randomUUID(), user_id: action === actions[2] ? recipient : issuer,
          motorcycle_id: bike, action, entity_type: created ? "motorcycle_transfer_credential" : "motorcycle",
          entity_id: created ? credential : bike,
          before: completed ? { ownerId: issuer, rahalMotorcycleId: passport } : null,
          after: created ? { status: "ACTIVE", expiresAt, rahalMotorcycleId: passport } :
            completed ? { ownerId: recipient, rahalMotorcycleId: passport, credentialId: credential } :
              { rahalMotorcycleId: passport, credentialId: credential },
          // Deliberately unrelated cross-leg times, not matching keys.
          created_at: query ? "2040-03-04T15:00:00.000Z" : "2030-02-03T12:00:00.000Z" });
      }
      manifest();
    }
    return { events, manifests: events.filter(e => e.kind === "manifest") };
  }
  const a = leg(false), b = leg(true);
  const p = new ProofLedger({ scenario: "arbitrary-proof-scope", originalRawScenarioResult: "FAIL" });
  const bind = (namespace: string, x: string, y: string) => p.bind(namespace, x, y,
    "Synthetic parent proof supplied before exercising audit child boundary",
    [{ explicitSyntheticParent: true }], { parentValidated: [true, true] });
  bind("motorcycle", bike, bike); bind("epoch", initial, initial);
  const issues = (l: LegEvidence) => l.events.filter(e => e.kind === "http" && e.path.endsWith("/transfer-credentials"));
  for (const x of issues(a)) {
    const y = issues(b).find(e => e.request.operationId === x.request.operationId);
    bind("credential", x.response.credentialId, y.response.credentialId);
    const accept = (l: LegEvidence, issue: any) => l.events.find(e =>
      e.kind === "http" && e.path === `/ownership/transfers/${issue.response.credentialId}/confirm`);
    const ca = accept(a, x), cb = accept(b, y);
    bind("acceptance-event", ca.request.operationId, cb.request.operationId);
    const successor = (l: LegEvidence, event: any) => l.events.slice(l.events.indexOf(event) + 1)
      .find(e => e.kind === "manifest").manifest.state.motorcycle_ownerships.find((e: any) => e.status === "CURRENT");
    bind("epoch", successor(a, ca).id, successor(b, cb).id);
  }
  return { p, a, b };
}
const rows = (leg: LegEvidence) => leg.manifests.at(-1)!.manifest.state.audit as any[];
const prove = (f: ReturnType<typeof synthetic>) => { establishOwnershipAudits(f.p, f.a, f.b); return f.p.finish(); };
const pairs = (proof: any) => proof.matchedRecordPairs.filter((p: any) => p.namespace === ns);
const fail = (proof: any) => {
  expect(proof.summary.complete).toBe(false);
  expect(proof.outcomes.some((p: any) => ["CONFLICT", "AMBIGUOUS", "EXACT_MISMATCH"].includes(p.outcome))).toBe(true);
  expect(proof.unmatchedRecords.length + proof.ambiguousCandidates.length + proof.conflictingCandidates.length).toBeGreaterThan(0);
};

describe("narrow ownership-transfer audit relation", () => {
  it("positive: preserves UUID inequality, timestamps, payloads and input order", () => {
    const f = synthetic(), originals = JSON.stringify([f.a, f.b]), proof = prove(f);
    expect(proof.summary.complete).toBe(true); expect(pairs(proof)).toHaveLength(3);
    for (const pair of pairs(proof)) {
      expect(pair.control.rawRecordIdentity).not.toBe(pair.query.rawRecordIdentity);
      expect(pair.generatedFieldsAllowedToDiffer[0].literalEqualityResult).toBe(false);
      expect(pair.secondaryEvidence[0]).toMatchObject({ forwardCandidates: 1, reverseCandidates: 1 });
      expect(f.p.related("audit", pair.control.rawRecordIdentity, pair.query.rawRecordIdentity)).toBe(false);
    }
    expect(JSON.stringify([f.a, f.b])).toBe(originals);
  });
  it("duplicate query candidate is not chosen by UUID or position", () => {
    const f = synthetic(); rows(f.b).push({ ...structuredClone(rows(f.b)[0]), id: randomUUID() }); fail(prove(f));
    expect(pairs(f.p.manifest).some((p: any) => p.secondaryEvidence[0].forwardCandidates !== 1)).toBe(false);
  });
  it("reverse collision rejects two control candidates for one query record", () => {
    const f = synthetic(); rows(f.a).push({ ...structuredClone(rows(f.a)[0]), id: randomUUID() }); fail(prove(f));
    expect(pairs(f.p.manifest)).toHaveLength(2);
  });
  it("already-bound reverse physical identity cannot be reused by another child", () => {
    const f = synthetic(); f.p.bind(ns, randomUUID(), rows(f.b)[0].id, "Pre-existing conflicting child",
      [{ priorChild: true }], { actor: ["owner-one", "owner-one"] }); fail(prove(f));
  });
  it("missing audit row remains explicit", () => { const f = synthetic(); rows(f.b).pop(); fail(prove(f)); });
  it("both legs missing all expected emitted audit rows remain explicit", () => {
    const f = synthetic(); rows(f.a).length = 0; rows(f.b).length = 0; fail(prove(f));
  });
  it("extra supported row cannot be silently consumed", () => {
    const f = synthetic(); rows(f.b).push({ ...structuredClone(rows(f.b)[0]), id: randomUUID(), user_id: "stranger" });
    fail(prove(f)); expect(f.p.manifest.unmatchedRecords.some((p: any) =>
      p.originalRecords?.some((r: any) => r.user_id === "stranger"))).toBe(true);
  });
  it("unknown audit remains failure even with identical physical ID and contents in both legs", () => {
    const f = synthetic(), row = { ...rows(f.a)[0], id: randomUUID(), action: "OTHER_AUDIT_ACTION" };
    rows(f.a).push(row); rows(f.b).push(structuredClone(row)); fail(prove(f));
  });
  for (const [name, mutate] of [
    ["wrong actor", (r: any[]) => { r[0].user_id = "stranger"; }],
    ["wrong old owner", (r: any[]) => { r[1].before.ownerId = "stranger"; }],
    ["wrong recipient", (r: any[]) => { r[1].after.ownerId = "stranger"; }],
    ["wrong accepted actor", (r: any[]) => { r[2].user_id = "stranger"; }],
    ["wrong motorcycle", (r: any[]) => { r[1].motorcycle_id = "wrong-bike"; }],
    ["wrong motorcycle entity reference", (r: any[]) => { r[2].entity_id = "wrong-bike"; }],
    ["wrong credential", (r: any[]) => { r[0].entity_id = randomUUID(); }],
    ["wrong payload credential", (r: any[]) => { r[2].after.credentialId = randomUUID(); }],
    ["wrong action", (r: any[]) => { r[0].action = "OWNERSHIP_ACCEPTED"; }],
    ["wrong entity type", (r: any[]) => { r[1].entity_type = "motorcycle_transfer_credential"; }],
    ["changed payload", (r: any[]) => { r[0].after.expiresAt = "2036-01-01T00:00:00.000Z"; }],
    ["extra payload field", (r: any[]) => { r[2].after.hidden = "must-not-be-ignored"; }],
    ["changed status", (r: any[]) => { r[0].after.status = "EXPIRED"; }],
  ] as const) it(name, () => { const f = synthetic(); mutate(rows(f.b)); fail(prove(f)); });
  it("unproved parent relation cannot anchor a child", () => {
    const f = synthetic(); f.p = new ProofLedger({ scenario: "other", originalRawScenarioResult: "FAIL" });
    fail(prove(f)); expect(pairs(f.p.manifest)).toHaveLength(0);
  });
  it("missing actual parent event cannot be replaced by a label or prebound UUID", () => {
    const f = synthetic(); f.b.events = f.b.events.filter(e => e.kind !== "http" || !e.path.endsWith("/confirm"));
    fail(prove(f)); expect(pairs(f.p.manifest)).toHaveLength(0);
  });
  it("wrong receipt parent remains failure", () => {
    const f = synthetic(); f.b.manifests.at(-1)!.manifest.state.sync_operations[1].response.status = "WRONG";
    fail(prove(f));
  });
  it("same physical audit cannot mutate across repeated captures", () => {
    const f = synthetic(); f.b.events.push({ kind: "manifest", label: "not-a-key",
      manifest: structuredClone(f.b.manifests.at(-1)!.manifest) });
    f.b.events.at(-1)!.manifest.state.audit[0].after.status = "EXPIRED"; fail(prove(f));
  });
  it("duplicate physical primary key within one capture is explicit", () => {
    const f = synthetic(); rows(f.b).push(structuredClone(rows(f.b)[0])); fail(prove(f));
  });
  it("repeated transfers pair by proved parent, not repeated actor/action or latest row", () => {
    const f = synthetic(3), original = JSON.stringify([f.a, f.b]), proof = prove(f);
    expect(proof.summary.complete).toBe(true); expect(pairs(proof)).toHaveLength(9);
    expect(new Set(pairs(proof).map((p: any) => p.query.rawRecordIdentity)).size).toBe(9);
    expect(pairs(proof).filter((p: any) => p.secondaryEvidence[0].issuer === "owner-one")).toHaveLength(6);
    expect(JSON.stringify([f.a, f.b])).toBe(original);
  });
});

describe("saved evidence through the strict full correspondence walker — no live rerun", () => {
  for (const [name, path] of [
    ["original", "L2.json"], ["positive", "l2-allocation-focused/positive.capture.json"],
    ["query-uuid", "l2-allocation-focused/query-uuid.capture.json"],
    ["query-entropy", "l2-allocation-focused/query-entropy.capture.json"],
  ]) it(name, () => {
    const source = `test-results/replay-presentation/${path}`, bytes = readFileSync(source), input = JSON.parse(bytes.toString());
    const untouched = JSON.stringify(input);
    const proof = validateCorrespondence({
      scenario: "L2", originalRawScenarioResult: "FAIL", sourceEvidence: [{ path: source, sha256: sha(source) }],
      sourceCodeDigests: Object.fromEntries(["replayPresentationCorrespondence.ts", "replayPresentationCorrespondenceComparison.ts",
        "replayPresentationProof.ts", "replayPresentationOwnershipAudit.ts"].map(p => [p, sha(`src/test/${p}`)])),
    }, input.evidence, { control: input.control, query: input.query });
    writeFileSync(`${dir}/${name}.new-static-proof.json`, JSON.stringify(proof, null, 2));
    expect(pairs(proof)).toHaveLength(3); expect(proof.unmatchedRecords).toEqual([]);
    expect(pairs(proof).every((p: any) => p.control.rawRecordIdentity !== p.query.rawRecordIdentity &&
      p.generatedFieldsAllowedToDiffer[0].literalEqualityResult === false)).toBe(true);
    expect(proof.outcomes.some(o => ["AMBIGUOUS", "CONFLICT"].includes(o.outcome))).toBe(false);
    expect(JSON.stringify(input)).toBe(untouched); expect(readFileSync(source).equals(bytes)).toBe(true);
    expect(proof.header.gate).toBe("NOT PASS"); expect(proof.header.originalRawScenarioResult).toBe("FAIL");
    if (name === "positive") {
      expect(proof.summary.complete).toBe(true); expect(proof.outcomes).toEqual([]);
      expect(proof.digestProofs.filter(p => p.path.includes("ownership-transfer"))
        .every(p => p.literalDigestEqual === true && p.eachLegDigestValid.control === null &&
          p.eachLegDigestValid.query === null && p.result === "DERIVATION_UNPROVEN")).toBe(true);
    } else {
      expect(proof.summary.complete).toBe(false);
      expect(proof.summary.literalMismatches).toBe(name === "original" ? 7 : 8);
      expect(proof.outcomes.every(o => ["EXACT_MISMATCH", "DERIVATION_UNPROVEN"].includes(o.outcome))).toBe(true);
    }
  });
});

it("production, controller, saved L2/R2 and aggregate bytes unchanged; only approved existing files edited", () => {
  const check = (entry: any) => ({ path: entry.path, beforeSha256: entry.sha256, afterSha256: sha(`../../${entry.path}`) });
  const sources = before.sources.map(check), saved = before.saved.map(check);
  const changed = sources.filter((f: any) => f.beforeSha256 !== f.afterSha256);
  expect(changed.map((f: any) => f.path).sort()).toEqual([
    "artifacts/api-server/src/test/replayPresentationCorrespondence.ts",
    "artifacts/api-server/src/test/replayPresentationCorrespondenceComparison.ts",
    "artifacts/api-server/src/test/replayPresentationProof.ts",
  ].sort());
  expect(saved.every((f: any) => f.beforeSha256 === f.afterSha256)).toBe(true);
  writeFileSync(`${dir}/integrity.json`, JSON.stringify({ sources, saved, changedExistingTests: changed,
    productionChanges: "NONE", originalEvidenceChanges: "NONE", aggregateChanges: "NONE", globalGate: "NOT PASS" }, null, 2));
});
afterAll(() => writeFileSync(`${dir}/scope.json`, JSON.stringify({
  mode: "Focused audit relation unit tests and new static reproof of untouched saved captures",
  fullSuiteRun: false, liveRerun: false, originalAggregate: "15 executed / 11 PASS / 4 FAIL",
  globalGate: "NOT PASS", L2Promoted: false, ownPreimageBytesAvailableInThisRun: false,
}, null, 2)));