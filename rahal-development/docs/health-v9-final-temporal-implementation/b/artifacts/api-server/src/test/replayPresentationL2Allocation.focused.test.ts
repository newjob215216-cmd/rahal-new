import { beforeAll, afterAll, expect, it, vi } from "vitest";
import crypto, { createHash, randomUUID, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { ReplayHarness, Q, comparePair, status } from "./replayPresentationHarness";
import { splitEvidence } from "./replayPresentationCorrespondence";
import { CorrespondenceFailure, type ProofContext } from "./replayPresentationProof";
import type { L2Fault } from "./replayPresentationL2Allocation";

vi.mock("../lib/storage/r2Adapter", () => ({
  R2ObjectStorageAdapter: class { constructor() { throw new Error("BLOCKED: provider access forbidden in L2"); } },
}));
const directory = "test-results/replay-presentation/l2-allocation-focused";
const sha = (p: string) => createHash("sha256").update(readFileSync(p)).digest("hex");
const baseline = JSON.parse(readFileSync(`${directory}/before-hashes.json`, "utf8"));
const original = JSON.parse(readFileSync("test-results/replay-presentation/L2.json", "utf8"));
const native = [randomUUID, randomBytes, createHash];
const h = new ReplayHarness();
h.evidenceOutput = directory;
const results: any[] = [];
beforeAll(async () => { mkdirSync(directory, { recursive: true }); await h.start(); });
afterAll(async () => {
  try { await h.stop(); } finally {
    writeFileSync(`${directory}/focused-summary.json`, JSON.stringify({ results, globalGate: "NOT PASS",
      originalL2Result: original.result, fullSuiteRun: false, historicalPreimages: "DERIVATION_UNPROVEN",
      nativeBindingsRestored: [crypto.randomUUID, crypto.randomBytes, crypto.createHash].every((x, i) => x === native[i]),
    }, null, 2));
  }
});

/** Original L2 sequence, not imported from the full-suite runner. Schedule
 * submission uses Q in both legs, exactly as the existing schedule() helper.
 */
async function leg(query: string) {
  const initial = await h.manifest("baseline"); status(initial.health, 200);
  const cmd = h.command("maintenance-schedule", `${h.bike}-schedule`, { name: "Oil", mileageInterval: 5000 });
  const receipt = await h.submit(cmd, Q);
  const pending = { ...cmd, operationId: `${h.bike}-pending`, expectedRevision: receipt.body.revision,
    data: { name: "Queued oil" } };
  await h.transfer(h.owner, h.other, "L2-away");
  const away = await h.manifest("after-transfer");
  expect(away.state.motorcycles[0].owner_id).toBe(h.other); status(away.health, 404);
  await h.replay(cmd, receipt); await h.reject(pending, "NOT_FOUND", 409, query);
  return h.manifest("final");
}
function transferRow(value: any) {
  return value.state.sync_operations.find((r: any) => r.owner_id === "rp-L2-B" &&
    r.operation_id.startsWith("ownership-transfer:") && r.operation_id.endsWith(":accept-L2-away"));
}
function preimageContext(events: any[], control: any, inputs: { control: string; query: string }) {
  const preimages: NonNullable<ProofContext["preimages"]> = {};
  const row = transferRow(control), uuid = row.operation_id.split(":")[1];
  const key = JSON.stringify([row.owner_id, "ownership-transfer", uuid, "accept-L2-away"]);
  const entry = { ...inputs, evidenceReference:
    "NEW L2 only: exact guarded native Hash.update UTF-8 input; ephemeral, cleared after proof; observation metadata in allocationAudit" };
  let acceptance = "checkpoint", command = "none";
  for (const e of splitEvidence(events).control.events) {
    if (e.kind === "http" && /\/confirm$/.test(e.path)) acceptance = e.request.operationId;
    if (e.kind === "command") command = e.receipt.operation_id;
    if (e.kind !== "manifest" || !transferRow(e.manifest)) continue;
    const stage = JSON.stringify([e.label, acceptance, command, e.manifest.state.motorcycles.map((r: any) => r.id)]);
    preimages[`$.observations[${stage}].state.sync_operations[${key}].request_hash`] = entry;
  }
  preimages[`$.returned.state.sync_operations[${key}].request_hash`] = entry;
  return preimages;
}

async function pair(name: string, fault: L2Fault) {
  await h.setup("L2");
  const allocation = h.enableL2Allocation(fault);
  let captured: { control: string; query: string } | undefined;
  let preimages: ProofContext["preimages"];
  try {
    const checkpoint = await h.checkpoint();
    await h.beginL2AllocationLeg("control"); const control = await leg("");
    await h.restore(checkpoint);
    await h.beginL2AllocationLeg("query"); const query = await leg(Q);
    captured = allocation.preimages();
    const exactReceiptBodiesEqual = captured.control === captured.query;
    preimages = preimageContext(h.events, control, captured);
    h.disableL2Allocation(); // zero private buffers; proof strings stay ephemeral
    expect([randomUUID, randomBytes, createHash]).toEqual(native);
    const path = `${directory}/${name}.capture.json`;
    const data = { mode: "NEW focused live L2; not historical reinterpretation", fault,
      originalL2Result: original.result, control, query, evidence: h.events, allocationAudit: allocation.audit,
      exactReceiptBodiesEqual, bodyBytesPersisted: false, rawBearerPersisted: false,
      oldOwnPreimageStatus: "DERIVATION_UNPROVEN" };
    writeFileSync(path, JSON.stringify(data, null, 2));
    let error: any;
    try {
      comparePair(control, query, h.events, { scenario: "L2", originalRawScenarioResult: original.result,
        preimages, sourceEvidence: [{ path, sha256: sha(path) }], sourceCodeDigests: Object.fromEntries(
          ["replayPresentationComparison.ts", "replayPresentationCorrespondenceComparison.ts",
            "replayPresentationCorrespondence.ts", "replayPresentationProof.ts", "replayPresentationL2Allocation.ts"]
            .map(p => [p, sha(`src/test/${p}`)])) });
    } catch (e) { error = e; }
    const proof = h.events.at(-1).proof;
    writeFileSync(`${directory}/${name}.proof.json`, JSON.stringify(proof, null, 2));
    const issueEvents = h.events.filter(e => e.kind === "http" && e.path === "/motorcycles/rp-L2-bike/transfer-credentials");
    const confirmEvents = h.events.filter(e => e.kind === "http" && /\/confirm$/.test(e.path));
    expect(issueEvents).toHaveLength(2); expect(issueEvents.every(e => e.status === 201)).toBe(true);
    expect(confirmEvents).toHaveLength(2);
    expect(confirmEvents.every(e => e.status === 200 && e.response.status === "COMPLETED")).toBe(true);
    expect(issueEvents.every(e => e.request.operationId === "transfer-L2-away" && e.request.expiresInMinutes === 30)).toBe(true);
    expect([...issueEvents, ...confirmEvents].every(e =>
      (e.path.endsWith("/confirm") ? e.request.credential : e.response.credential) === "[ephemeral fixture credential omitted]")).toBe(true);
    const commandEvents = h.events.filter(e => e.kind === "command");
    const originalCommands = original.evidence.filter((e: any) => e.kind === "command").map((e: any) => e.serialized);
    expect(commandEvents.map(e => e.serialized)).toEqual(originalCommands);
    const resets = allocation.audit.filter(e => e.kind === "leg-reset");
    expect(resets.map(e => [e.leg, e.credentialCount, e.allocationCount]))
      .toEqual([["control", 0, 0], ["query", 0, 0]]);
    expect(resets[1].preservedNativePlan).toBe(true);
    const uuids = allocation.audit.filter(e => e.kind === "uuid-allocation");
    const entropy = allocation.audit.filter(e => e.kind === "entropy-allocation");
    expect(uuids).toHaveLength(2); expect(entropy).toHaveLength(2);
    expect(uuids[0].nativeCreation && entropy[0].nativeCreation).toBe(true);
    expect(uuids[0].returnedUUID === uuids[1].returnedUUID).toBe(fault !== "query-uuid");
    expect(entropy[0].entropySha256 === entropy[1].entropySha256).toBe(fault !== "query-entropy");
    expect(entropy.every(e => e.byteLength === 32)).toBe(true);
    expect(uuids[1].nativeCreation).toBe(fault === "query-uuid");
    expect(entropy[1].nativeCreation).toBe(fault === "query-entropy");
    expect(uuids.every(e => e.caller.includes(`${allocation.sourcePath}:${allocation.sites.uuid}:`))).toBe(true);
    expect(entropy.every(e => e.caller.includes(`${allocation.sourcePath}:${allocation.sites.entropy}:`))).toBe(true);
    const observations = allocation.audit.filter(e => e.kind === "confirmation-preimage");
    expect(observations).toHaveLength(6);
    expect(observations.every(e => e.ownPreimageValid)).toBe(true);
    expect(allocation.audit.at(-1)).toMatchObject({ kind: "close", privateBuffersCleared: true, nativeBindingsRestored: true });
    // The unrelated ownership epoch and Health/category allocations remain native.
    const epochs = [control, query].map(m => m.state.motorcycle_ownerships.find((r: any) => r.status === "CURRENT").id);
    expect(epochs[0] === epochs[1]).toBe(false);
    expect(control.state.health_snapshots[0].id === query.state.health_snapshots[0].id).toBe(false);
    const receiptDigests = proof.digestProofs.filter((p: any) => p.path.includes("ownership-transfer"));
    expect(receiptDigests).toHaveLength(8); // seven stages + untouched returned final
    expect(receiptDigests.every((p: any) => p.eachLegDigestValid.control === true &&
      p.eachLegDigestValid.query === true && p.result === "OWN_PREIMAGES_VALID")).toBe(true);
    expect(receiptDigests.every((p: any) => p.literalDigestEqual === (fault === "none"))).toBe(true);
    expect(receiptDigests.every((p: any) => p.dependencyDifferenceProofComplete === false)).toBe(true);
    expect(proof.matchedRecordPairs.some((p: any) => p.namespace === "receipt")).toBe(true);
    expect(proof.matchedRecordPairs.some((p: any) => p.namespace === "credential")).toBe(true);
    expect(proof.matchedRecordPairs.some((p: any) => p.namespace === "epoch")).toBe(true);
    expect(proof.header.gate).toBe("NOT PASS"); expect(proof.header.originalRawScenarioResult).toBe("FAIL");
    expect(exactReceiptBodiesEqual).toBe(fault === "none");
    return { proof, error, exactReceiptBodiesEqual, controlHash: transferRow(control).request_hash,
      queryHash: transferRow(query).request_hash };
  } finally {
    h.disableL2Allocation();
    if (captured) { captured.control = ""; captured.query = ""; }
    if (preimages) {
      for (const k of Object.keys(preimages)) { preimages[k].control = ""; preimages[k].query = ""; delete preimages[k]; }
    }
  }
}

it("positive real L2 pair shares both native allocations and passes unchanged strict oracle", async () => {
  const r = await pair("positive", "none");
  expect(r.error).toBeUndefined(); expect(r.proof.summary.complete).toBe(true);
  expect(r.proof.summary.result).toBe("NO_DEVIATION_OBSERVED"); expect(r.proof.outcomes).toEqual([]);
  expect(r.controlHash).toBe(r.queryHash);
  results.push({ case: "positive", focusedResult: "PASS", proofComplete: true,
    literalDigestEqual: true, newOwnPreimagesValid: true, exactReceiptBodiesEqual: true, globalGate: "NOT PASS" });
});
it.each(["query-uuid", "query-entropy"] as const)("negative real %s allocation fault fails EXACT_MISMATCH", async fault => {
  const r = await pair(fault, fault);
  expect(r.error).toBeInstanceOf(CorrespondenceFailure);
  expect(r.proof.summary.complete).toBe(false); expect(r.proof.summary.result).toBe("EXACT_MISMATCH");
  expect(r.proof.summary.literalMismatches).toBe(8);
  expect(r.proof.outcomes.every((o: any) => o.outcome === "EXACT_MISMATCH" && o.path.endsWith(".request_hash"))).toBe(true);
  expect(r.controlHash === r.queryHash).toBe(false);
  results.push({ case: fault, focusedResult: "PASS: real boundary fault rejected", oracleResult: "EXACT_MISMATCH",
    literalDigestEqual: false, newOwnPreimagesValid: true, exactReceiptBodiesEqual: false, globalGate: "NOT PASS" });
});
it("production/model/R2/saved original evidence untouched; only existing test harness changed", () => {
  const check = (f: any) => ({ path: f.path, beforeSha256: f.sha256, afterSha256: sha(`../../${f.path}`) });
  const sources = baseline.sources.map(check), saved = baseline.saved.map(check);
  const changed = sources.filter((f: any) => f.beforeSha256 !== f.afterSha256);
  expect(changed.map((f: any) => f.path)).toEqual(["artifacts/api-server/src/test/replayPresentationHarness.ts"]);
  expect(saved.every((f: any) => f.beforeSha256 === f.afterSha256)).toBe(true);
  expect(h.l2Allocation).toBeUndefined(); expect(h.r2Allocation).toBeUndefined();
  expect([randomUUID, randomBytes, createHash]).toEqual(native);
  writeFileSync(`${directory}/integrity.json`, JSON.stringify({ sources, saved, changedExistingTests: changed,
    originalL2Result: "FAIL", originalAggregate: "15 executed / 11 PASS / 4 FAIL", globalGate: "NOT PASS" }, null, 2));
});