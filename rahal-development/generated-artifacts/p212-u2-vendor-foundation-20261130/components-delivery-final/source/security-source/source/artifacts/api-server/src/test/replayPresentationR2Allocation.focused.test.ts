import { beforeAll, afterAll, expect, it, vi } from "vitest";
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { ReplayHarness, Q, comparePair, status } from "./replayPresentationHarness";
import { runR2Leg } from "./replayPresentationR2Allocation";
import { CorrespondenceFailure } from "./replayPresentationProof";

vi.mock("../lib/storage/r2Adapter", () => ({
  R2ObjectStorageAdapter: class { constructor() { throw new Error("BLOCKED: provider access forbidden in R2"); } },
}));
const directory = "test-results/replay-presentation/r2-allocation-focused";
const originalPath = "test-results/replay-presentation/R2.json";
const sha = (p: string) => createHash("sha256").update(readFileSync(p)).digest("hex");
const originalHash = sha(originalPath);
const original = JSON.parse(readFileSync(originalPath, "utf8"));
const originalCommands = ["create", "update", "delete"].map(phase =>
  JSON.parse(original.evidence.find((e: any) => e.kind === "command" &&
    e.receipt.operation_id === `rp-R2-bike-${phase}`).serialized));
const h = new ReplayHarness();
h.evidenceOutput = directory;
const nativeUUID = randomUUID;
const results: any[] = [];
beforeAll(async () => { mkdirSync(directory, { recursive: true }); await h.start(); });
afterAll(async () => {
  try { await h.stop(); } finally {
    writeFileSync(`${directory}/focused-summary.json`, JSON.stringify({ results,
      originalSavedR2Sha256Before: originalHash, originalSavedR2Sha256After: sha(originalPath),
      originalRawResult: original.result, globalGate: "NOT PASS", fullSuiteRun: false,
      builtinRestored: randomUUID === nativeUUID }, null, 2));
  }
});

async function pair(name: string, fault: "none" | "swap-query-baseline-create") {
  await h.setup("R2");
  const allocation = h.enableR2Allocation(fault);
  try {
    const checkpoint = await h.checkpoint();
    await h.beginR2AllocationLeg("control");
    const control = await runR2Leg(h, "", status);
    const controlOrder = await h.sql(`select id from health_snapshots where motorcycle_id=$1
      order by calculated_at desc,id desc limit 100`, [h.bike]);
    await h.restore(checkpoint);
    await h.beginR2AllocationLeg("query");
    const query = await runR2Leg(h, Q, status);
    const queryOrder = await h.sql(`select id from health_snapshots where motorcycle_id=$1
      order by calculated_at desc,id desc limit 100`, [h.bike]);
    h.disableR2Allocation();
    expect(randomUUID).toBe(nativeUUID);
    const data = { mode: "NEW focused live R2 execution, not saved-run reinterpretation",
      originalSavedResult: original.result, originalSavedSha256: originalHash,
      fault, control, query, allocationAudit: allocation.audit, originalNativePlan: Object.fromEntries(allocation.plan),
      controlSqlOrder: controlOrder, querySqlOrder: queryOrder, evidence: h.events };
    const path = `${directory}/${name}.capture.json`;
    writeFileSync(path, JSON.stringify(data, null, 2));
    const context = { scenario: "R2", originalRawScenarioResult: original.result,
      sourceEvidence: [{ path, sha256: sha(path) }], sourceCodeDigests: Object.fromEntries(
        ["replayPresentationComparison.ts", "replayPresentationCorrespondenceComparison.ts",
          "replayPresentationCorrespondence.ts", "replayPresentationProof.ts", "replayPresentationR2Allocation.ts"]
          .map(p => [p, sha(`src/test/${p}`)])) };
    let error: any;
    try { comparePair(control, query, h.events, context); } catch (e) { error = e; }
    const proof = h.events.at(-1).proof;
    writeFileSync(`${directory}/${name}.proof.json`, JSON.stringify(proof, null, 2));
    // These assertions fail on business changes, not just reordered UUIDs.
    expect(control.phases.map(p => p.command)).toEqual(originalCommands);
    expect(query.phases.map(p => p.command)).toEqual(originalCommands);
    const resets = allocation.audit.filter(e => e.kind === "leg-reset");
    expect(resets).toHaveLength(2);
    expect(resets.map(e => [e.leg, e.emptySnapshotCount, e.attemptCounter]))
      .toEqual([["control", 0, 0], ["query", 0, 0]]);
    const attempts = allocation.audit.filter(e => e.kind === "snapshot-attempt");
    for (const leg of ["control", "query"]) {
      const scoped = attempts.filter(e => e.leg === leg);
      expect(scoped).toHaveLength(11);
      expect(scoped[0].attempt).toBe(1);
      expect(scoped.every(e => e.httpPath === "/api/motorcycles/rp-R2-bike/health" &&
        e.actor === "rp-R2-A" && e.caller.includes("calculateAndPersistUnshared"))).toBe(true);
    }
    expect(attempts.filter(e => e.nativeCreation)).toHaveLength(3);
    // Actual category allocation sites delegate all 30 calls in each leg.
    for (const leg of ["control", "query"])
      expect(allocation.audit.filter(e => e.kind === "native-delegation" && e.leg === leg)).toHaveLength(30);
    for (const value of [control, query]) {
      expect(value.final.state.health_snapshots).toHaveLength(3);
      expect(value.final.state.categories).toHaveLength(30);
      expect(new Set(value.final.state.health_snapshots.map((r: any) => r.calculated_at)).size).toBe(1);
      expect(value.final.state.health_snapshots.every((r: any) => r.calculated_at === value.final.semanticTime &&
        r.calculation_version === "9.0.0")).toBe(true);
    }
    expect(control.final.semanticTime).toBe(query.final.semanticTime);
    expect(proof.header.originalRawScenarioResult).toBe("FAIL");
    expect(proof.header.gate).toBe("NOT PASS");
    expect(proof.matchedRecordPairs.filter((p: any) => p.namespace === "snapshot")).toHaveLength(3);
    expect(proof.matchedRecordPairs.filter((p: any) => p.namespace === "category")).toHaveLength(30);
    expect(proof.digestProofs.every((p: any) => p.literalDigestEqual)).toBe(true);
    expect(proof.orderedResponseProofs).toHaveLength(11);
    expect(proof.orderedResponseProofs.every((p: any) => p.perLegProductionOrderCheck.control &&
      p.perLegProductionOrderCheck.query && p.perLegFilterAndTruncationCheck.control &&
      p.perLegFilterAndTruncationCheck.query)).toBe(true);
    expect(sha(originalPath)).toBe(originalHash);
    return { data, proof, error };
  } finally { h.disableR2Allocation(); }
}

it("R2 positive live allocation control preserves exact SQL order and passes the unchanged oracle", async () => {
  const { data, proof, error } = await pair("positive", "none");
  expect(error).toBeUndefined();
  expect(proof.summary.complete).toBe(true);
  expect(proof.summary.result).toBe("NO_DEVIATION_OBSERVED");
  expect(proof.outcomes).toEqual([]); expect(proof.unmatchedRecords).toEqual([]);
  expect(proof.orderedResponseProofs.every((p: any) => p.result === "ORDER_AND_PAYLOAD_EQUAL" &&
    p.exactDTOCheck && p.crossLegIndexCorrespondenceCheck)).toBe(true);
  expect(data.controlSqlOrder).toEqual(data.querySqlOrder);
  const ranks = proof.matchedRecordPairs.filter((p: any) => p.namespace === "snapshot")
    .map((p: any) => ({ role: p.secondaryEvidence[0].controlRole, control: p.control.rawRecordIdentity,
      query: p.query.rawRecordIdentity }));
  expect(ranks.every((p: any) => p.control === p.query)).toBe(true);
  results.push({ case: "positive", focusedContractResult: "PASS", globalGate: "NOT PASS", ranks,
    sqlOrder: data.controlSqlOrder, proofComplete: proof.summary.complete });
});

it("R2 negative live allocation-precondition fault retains ORDER_MISMATCH without editing captures", async () => {
  const { data, proof, error } = await pair("negative", "swap-query-baseline-create");
  expect(error).toBeInstanceOf(CorrespondenceFailure); expect(error.name).toBe("AssertionError");
  expect(proof.summary.complete).toBe(false); expect(proof.summary.result).toBe("ORDER_MISMATCH");
  expect(proof.orderedResponseProofs.some((p: any) => p.result === "ORDER_MISMATCH")).toBe(true);
  const source = data.allocationAudit.filter((e: any) => e.kind === "snapshot-attempt" && e.leg === "query");
  expect(source.find((e: any) => e.role === "baseline").planRole).toBe("create");
  expect(source.find((e: any) => e.role === "create").planRole).toBe("baseline");
  results.push({ case: "negative", focusedValidation: "PASS: real boundary fault rejected",
    negativeProductContractResult: "ORDER_MISMATCH", globalGate: "NOT PASS",
    injectionBoundary: "actual snapshot randomUUID call before INSERT; no capture or persisted-row edits" });
});

it("R2 saved original remains FAIL with identical bytes; controller and named builtin restored", () => {
  expect(sha(originalPath)).toBe(originalHash);
  expect(JSON.parse(readFileSync(originalPath, "utf8")).result).toBe("FAIL");
  expect(h.r2Allocation).toBeUndefined(); expect(randomUUID).toBe(nativeUUID);
});