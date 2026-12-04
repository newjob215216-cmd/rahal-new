import { afterAll, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { validateCorrespondence } from "./replayPresentationCorrespondenceComparison";
import { establishCorrespondence } from "./replayPresentationCorrespondence";
import { comparePair } from "./replayPresentationComparison";
import { CorrespondenceFailure } from "./replayPresentationProof";

const source = "test-results/replay-presentation";
const directory = `${source}/correspondence-focused`;
const results: any[] = [];
export const saved = (id: string) => JSON.parse(readFileSync(`${source}/${id}.json`, "utf8"));
const codePaths = ["replayPresentationProof.ts", "replayPresentationCorrespondence.ts",
  "replayPresentationCorrespondenceComparison.ts", "replayPresentationComparison.ts"];
const context = (id: string) => ({ scenario: id, originalRawScenarioResult: "FAIL",
  sourceEvidence: [{ path: `${source}/${id}.json`, sha256: digest(id) }],
  sourceCodeDigests: Object.fromEntries(codePaths.map(path => [path,
    createHash("sha256").update(readFileSync(`src/test/${path}`)).digest("hex")])) });
const digest = (id: string) => createHash("sha256").update(readFileSync(`${source}/${id}.json`)).digest("hex");
const originalHashes = Object.fromEntries(["R2", "L2", "L3", "L4"].map(id => [id, digest(id)]));
afterAll(() => {
  mkdirSync(directory, { recursive: true });
  writeFileSync(`${directory}/validation.json`, JSON.stringify({
    validationMode: "Focused oracle validation against saved real execution captures; NOT new live scenario execution",
    originalHashes, afterHashes: Object.fromEntries(["R2", "L2", "L3", "L4"].map(id => [id, digest(id)])),
    finalGate: "NOT PASS", originalRawResult: { executed: 15, PASS: 11, FAIL: 4, BLOCKED: 0, ADJUDICATION_REQUIRED: 0 },
    results,
  }, null, 2));
});
describe("R2/L2/L3/L4 saved-evidence focused validation only", () => {
  for (const id of ["R2", "L2", "L3", "L4"]) it(`${id}: complete proof, raw identities and exact gate preserved`, () => {
    const capture = saved(id), before = JSON.stringify(capture);
    const proof = validateCorrespondence(context(id), capture.evidence);
    expect(JSON.stringify(capture)).toBe(before);
    expect(proof.header.originalRawScenarioResult).toBe("FAIL");
    expect(proof.header.gate).toBe("NOT PASS");
    expect(proof.summary.complete).toBe(false);
    expect(proof.exactImmutableFieldChecks.length).toBeGreaterThan(0);
    expect(proof.orderedResponseProofs.length).toBe(capture.evidence.filter((e: any) => e.kind === "manifest").length / 2);
    for (const pair of proof.matchedRecordPairs) {
      expect(pair.scope).toBe(id); expect(pair.control.rawRecordIdentity).toBeDefined();
      expect(pair.query.rawRecordIdentity).toBeDefined(); expect(pair.matchingReason).toBeTruthy();
      expect(pair.secondaryEvidence.length).toBeGreaterThan(0);
      expect(pair.exactImmutableFieldsCompared).toBeDefined();
      expect(pair.generatedFieldsAllowedToDiffer).toBeDefined();
    }
    if (id === "R2") {
      expect(proof.outcomes.some(x => x.outcome === "ORDER_MISMATCH")).toBe(true);
      expect(proof.summary.result).toBe("ORDER_MISMATCH");
      const snapshots = proof.matchedRecordPairs.filter(p => p.namespace === "snapshot");
      expect(snapshots).toHaveLength(3);
      expect(snapshots.find(p => p.secondaryEvidence[0].controlRole === "checkpoint")
        ?.reusedObservationReferences.some((reference: string) => reference.includes("rp-R2-bike-delete"))).toBe(true);
      expect(proof.digestProofs.every(x => x.literalDigestEqual)).toBe(true);
    }
    if (id === "L2") {
      expect(proof.matchedRecordPairs.some(p => p.namespace === "receipt")).toBe(true);
      expect(proof.digestProofs.some(x => !x.literalDigestEqual && x.result === "DERIVATION_UNPROVEN")).toBe(true);
    }
    if (id === "L3") {
      const epochs = proof.matchedRecordPairs.filter(p => p.namespace === "epoch");
      expect(epochs).toHaveLength(3);
      expect(epochs.find(p => p.control.rawRecordIdentity === "760c3431-1f8e-479b-ab7c-036cb0cf72c2")
        ?.query.rawRecordIdentity).toBe("ce12f10b-80ef-4971-8072-5c9ed1602626");
      expect(proof.digestProofs.some(x => !x.literalDigestEqual && x.path.startsWith("snapshot."))).toBe(true);
    }
    if (id === "L4") {
      expect(proof.matchedRecordPairs.some(p => p.namespace === "passport:rp-L4-bike-subscription" &&
        p.control.rawRecordIdentity !== p.query.rawRecordIdentity)).toBe(true);
    }
    mkdirSync(directory, { recursive: true });
    writeFileSync(`${directory}/${id}.proof.json`, JSON.stringify(proof, null, 2));
    results.push({ id, validation: "PASS: expected correspondence/remaining failures proved",
      scenarioPromotedToPass: false, outcomes: [...new Set(proof.outcomes.map(x => x.outcome))],
      matchedPairs: proof.matchedRecordPairs.length, complete: proof.summary.complete, correspondenceResult: proof.summary.result });
  });
  it("R2: comparator adapter fails closed and publishes proof before throwing", () => {
    const events = saved("R2").evidence;
    const final = events.filter((e: any) => e.kind === "manifest" && e.label === "final");
    let caught: any;
    try { comparePair(final[0].manifest, final[1].manifest, events, context("R2")); } catch (e) { caught = e; }
    expect(caught).toBeInstanceOf(CorrespondenceFailure);
    expect(caught.name).toBe("AssertionError");
    expect(events.at(-1).kind).toBe("correspondence-proof");
    expect(caught.proof.outcomes.some((o: any) => o.outcome === "ORDER_MISMATCH")).toBe(true);
  });
});

describe("intentional captured-evidence mapping faults; not production operation-path mutations", () => {
  it("L2: unrelated confirmation operation suffix rejected before credential binding", () => {
    const x = saved("L2");
    const confirmations = x.evidence.filter((e: any) => e.kind === "http" && /\/confirm$/.test(e.path));
    confirmations[1].request.operationId += "-WRONG";
    const { ledger } = establishCorrespondence(context("L2"), x.evidence);
    expect(ledger.manifest.outcomes.some(o => o.outcome === "EXACT_MISMATCH")).toBe(true);
    expect(ledger.manifest.matchedRecordPairs.some(p => p.namespace === "credential")).toBe(false);
  });
  it("L3: swapped returned-owner record conflicts with actual acceptance event", () => {
    const x = saved("L3");
    const queryReturn = x.evidence.filter((e: any) => e.kind === "manifest" && e.label === "after-return")[1];
    queryReturn.manifest.state.motorcycle_ownerships.find((r: any) => r.status === "CURRENT").owner_id = "rp-L3-B";
    const { ledger } = establishCorrespondence(context("L3"), x.evidence);
    expect(ledger.manifest.outcomes.some(o => o.outcome === "CONFLICT")).toBe(true);
    expect(ledger.related("epoch", "760c3431-1f8e-479b-ab7c-036cb0cf72c2", "99a9ef28-b748-4d33-9ef3-f7d46bb6c27e")).toBe(false);
  });
  it("L4: duplicate actual allocation event is ambiguous, never bound", () => {
    const x = saved("L4");
    const event = x.evidence.find((e: any) => e.kind === "http" && e.path === "/motorcycles" && e.request.id.endsWith("-subscription"));
    x.evidence.splice(x.evidence.indexOf(event), 0, structuredClone(event));
    const { ledger } = establishCorrespondence(context("L4"), x.evidence);
    expect(ledger.manifest.outcomes.some(o => o.outcome === "AMBIGUOUS")).toBe(true);
    expect(ledger.manifest.matchedRecordPairs.some(p => p.namespace === "passport:rp-L4-bike-subscription")).toBe(false);
  });
  it("L4: changing an existing persisted public identity is a conflict", () => {
    const x = saved("L4");
    const event = x.evidence.find((e: any) => e.kind === "manifest" && e.label === "after-entitlement-expiry");
    event.manifest.state.motorcycles[0].rahal_motorcycle_id = "RAHAL-MC-00000000000000000000000000000000";
    const { ledger } = establishCorrespondence(context("L4"), x.evidence);
    expect(ledger.manifest.outcomes.some(o => o.outcome === "CONFLICT")).toBe(true);
  });
  it("R2: category leakage into another physical snapshot is rejected", () => {
    const x = saved("R2");
    const event = x.evidence.find((e: any) => e.kind === "manifest" && e.label === "before-replay");
    const rows = event.manifest.state.health_snapshots;
    const c = event.manifest.state.categories[0];
    c.snapshot_id = rows.find((r: any) => r.id !== c.snapshot_id).id;
    const proof = validateCorrespondence(context("R2"), x.evidence);
    expect(proof.outcomes.some(o => o.outcome === "CONFLICT" || o.outcome === "AMBIGUOUS")).toBe(true);
  });
  it("R2: a forged presentation-leg numeric coverage is never approved by semantic correspondence", () => {
    const x = saved("R2");
    const queryBaseline = x.evidence.filter((e: any) => e.kind === "manifest" && e.label === "baseline")[1];
    queryBaseline.manifest.history.body.snapshots[0].evidenceCoverage = 99;
    const proof = validateCorrespondence(context("R2"), x.evidence);
    expect(proof.outcomes.some(o => o.outcome === "EXACT_MISMATCH")).toBe(true);
    expect(proof.orderedResponseProofs.some(p => !p.perLegProductionOrderCheck.query)).toBe(true);
  });
  it("L2: confirmation from a genuinely different motorcycle cannot establish a credential relation", () => {
    const x = saved("L2");
    const event = x.evidence.filter((e: any) => e.kind === "http" && /\/confirm$/.test(e.path))[1];
    event.response.motorcycle.id = "different-motorcycle";
    const { ledger } = establishCorrespondence(context("L2"), x.evidence);
    expect(ledger.manifest.matchedRecordPairs.some(p => p.namespace === "credential")).toBe(false);
    expect(ledger.manifest.outcomes.some(o => o.outcome === "EXACT_MISMATCH")).toBe(true);
  });
  it("L3: epoch-dependent fingerprints remain unequal, with no alleged API-order regression", () => {
    const proof = validateCorrespondence(context("L3"), saved("L3").evidence);
    expect(proof.outcomes.some(o => o.outcome === "EXACT_MISMATCH")).toBe(true);
    expect(proof.orderedResponseProofs.filter(p => p.exactDTOCheck).some(p => p.result === "AMBIGUOUS")).toBe(true);
    expect(proof.orderedResponseProofs.some(p => p.result === "ORDER_MISMATCH")).toBe(false);
  });
});