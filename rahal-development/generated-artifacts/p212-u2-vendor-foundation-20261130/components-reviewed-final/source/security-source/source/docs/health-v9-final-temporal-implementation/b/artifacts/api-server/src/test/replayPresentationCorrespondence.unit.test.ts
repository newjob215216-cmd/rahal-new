import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseTransferReceipt, ProofLedger } from "./replayPresentationProof";
import { compareStructuredReceipt } from "./replayPresentationCorrespondenceComparison";
import { ReplayExecutionGate } from "./replayPresentationExecution";
import { HarnessBlocked } from "./replayPresentationReset";

const ca = "a461024f-3940-4416-834d-f1c824fb91ef", cb = "3aeb99ae-65a9-4449-ba4e-c6a54da8217d";
const fresh = () => new ProofLedger({ scenario: "unit-L2", originalRawScenarioResult: "FAIL" });
const prove = (p: ProofLedger) => p.bind("credential", ca, cb, "Synthetic unique issuance/acceptance fixture",
  [{ event: "fixture-issuance", eventCount: 1 }], { issuer: ["A", "A"], recipient: ["B", "B"], bike: ["bike", "bike"] });
describe("typed correspondence unit rules", () => {
  it("known structured format preserves arbitrary exact operation suffix", () => {
    expect(parseTransferReceipt(`ownership-transfer:${ca}:operation:part`)).toEqual({
      namespace: "ownership-transfer", credentialId: ca, operationId: "operation:part" });
  });
  it("operation suffix is preserved literally, including whitespace accepted by the production string boundary", () => {
    expect(parseTransferReceipt(`ownership-transfer:${ca}:op\ncontinuation`)?.operationId).toBe("op\ncontinuation");
  });
  for (const raw of [`prefix:ownership-transfer:${ca}:op`, `ownership-transfer:${ca}:`, "ownership-transfer:not-uuid:op",
    `unknown:${ca}:op`]) it(`rejects malformed or unknown composite ${raw}`, () => {
    expect(parseTransferReceipt(raw)).toBeNull();
  });
  it("no bind without primary and secondary evidence", () => {
    const p = fresh(); expect(p.bind("credential", ca, cb, "", [], {})).toBe(false);
    expect(p.related("credential", ca, cb)).toBe(false); expect(p.manifest.outcomes[0].outcome).toBe("AMBIGUOUS");
  });
  it("mismatch is checked before binding a candidate", () => {
    const p = fresh(); expect(p.bind("epoch", ca, cb, "event", [{ event: 1 }], { owner: ["A", "B"] })).toBe(false);
    expect(p.related("epoch", ca, cb)).toBe(false);
  });
  it("typed/scenario relations are not global UUID aliases", () => {
    const p = fresh(); prove(p);
    expect(p.related("credential", ca, cb)).toBe(true); expect(p.related("epoch", ca, cb)).toBe(false);
    expect(fresh().related("credential", ca, cb)).toBe(false);
  });
  it("reverse uniqueness rejects a many-to-one relation", () => {
    const p = fresh(); prove(p);
    expect(p.bind("credential", "different", cb, "another event", [{ event: 2 }], { issuer: ["A", "A"] })).toBe(false);
    expect(p.manifest.outcomes.some(o => o.outcome === "CONFLICT")).toBe(true);
  });
  it("valid composite pair retains full original IDs", () => {
    const p = fresh(); prove(p);
    const a = { owner_id: "B", operation_id: `ownership-transfer:${ca}:op` };
    const b = { owner_id: "B", operation_id: `ownership-transfer:${cb}:op` };
    expect(compareStructuredReceipt(p, a, b, "$")).toBe(true);
    expect(p.manifest.matchedRecordPairs.at(-1).control.rawRecordIdentity).toBe(a.operation_id);
  });
  it("unproved embedded UUID cannot correspond", () => {
    const p = fresh();
    expect(compareStructuredReceipt(p, { owner_id: "B", operation_id: `ownership-transfer:${ca}:op` },
      { owner_id: "B", operation_id: `ownership-transfer:${cb}:op` }, "$")).toBe(false);
  });
  for (const [suffix, owner] of [["wrong", "B"], ["op", "wrong"]])
    it(`changed suffix/recipient rejected ${suffix}/${owner}`, () => {
      const p = fresh(); prove(p);
      expect(compareStructuredReceipt(p, { owner_id: "B", operation_id: `ownership-transfer:${ca}:op` },
        { owner_id: owner, operation_id: `ownership-transfer:${cb}:${suffix}` }, "$")).toBe(false);
    });
  it("duplicate causal candidate is ambiguous rather than chosen", () => {
    const p = fresh(); expect(p.unique("epoch", [{ id: ca }, { id: cb }], "event")).toBeUndefined();
    expect(p.manifest.ambiguousCandidates).toHaveLength(1);
  });
});
describe("cryptographic boundary", () => {
  const hash = (bytes: string) => createHash("sha256").update(bytes).digest("hex");
  it("original available bytes validate each digest, but unequal digests still fail exact equality", () => {
    const a = '{"credentialId":"A"}', b = '{"credentialId":"B"}';
    const p = new ProofLedger({ scenario: "unit-digest", originalRawScenarioResult: "FAIL",
      preimages: { "$.hash": { control: a, query: b, evidenceReference: "synthetic-original-byte-capture" } } });
    const proof = p.digest("$.hash", hash(a), hash(b), [{ path: "credentialId", control: "A", query: "B" }]);
    expect(proof.eachLegDigestValid).toEqual({ control: true, query: true });
    expect(proof.literalDigestEqual).toBe(false); expect(p.finish().summary.complete).toBe(false);
    expect(proof.originalControlDigest).toBe(hash(a)); expect(proof.originalQueryDigest).toBe(hash(b));
  });
  it("unavailable historical bytes are not reconstructed", () => {
    const p = fresh(), proof = p.digest("$.hash", hash("A"), hash("B"));
    expect(proof.result).toBe("DERIVATION_UNPROVEN"); expect(proof.eachLegDigestValid.control).toBeNull();
  });
  it("invalid own-preimage digest produces DERIVATION_MISMATCH", () => {
    const p = new ProofLedger({ scenario: "unit-digest", originalRawScenarioResult: "FAIL",
      preimages: { "$.hash": { control: "original", query: "original", evidenceReference: "fixture-bytes" } } });
    expect(p.digest("$.hash", hash("wrong"), hash("original")).result).toBe("DERIVATION_MISMATCH");
    expect(p.manifest.outcomes.some(o => o.outcome === "DERIVATION_MISMATCH")).toBe(true);
  });
});
describe("fail-fast preserves contract versus infrastructure distinction", () => {
  it("infrastructure fault blocks the dependent callback", async () => {
    const gate = new ReplayExecutionGate(); let started = false;
    await expect(gate.run("first", async () => { throw new TypeError("intentional missing capture API"); })).rejects.toBeInstanceOf(HarnessBlocked);
    await expect(gate.run("second", async () => { started = true; })).rejects.toBeInstanceOf(HarnessBlocked);
    expect(started).toBe(false); expect(gate.blocked).toBe(true);
  });
  it("contract failure is retained and is not mislabeled infrastructure", async () => {
    const gate = new ReplayExecutionGate();
    const fault = new Error("ORDER_MISMATCH"); fault.name = "AssertionError";
    await expect(gate.run("first", async () => { throw fault; })).rejects.toBe(fault);
    expect(gate.blocked).toBe(false);
    expect(await gate.run("second", async () => "independent")).toBe("independent");
  });
  it("real focused child runner exits nonzero and skips the dependent callback", () => {
    const directory = resolve("test-results/replay-presentation/correspondence-focused");
    mkdirSync(directory, { recursive: true });
    const evidence = `${directory}/fail-fast-child.json`, report = `${directory}/fail-fast-runner.json`;
    const run = spawnSync("pnpm", ["exec", "vitest", "run", "--no-cache", "--maxWorkers=1", "--minWorkers=1",
      "src/test/replayPresentationFailFast.fixture.test.ts", "--reporter=json", `--outputFile=${report}`], {
      env: { ...process.env, REPLAY_FAILFAST_SELFTEST: "1", REPLAY_FAILFAST_EVIDENCE: evidence },
      encoding: "utf8", timeout: 30000,
    });
    writeFileSync(`${directory}/fail-fast-child.log`, `${run.stdout}\n${run.stderr}`);
    expect(run.status).toBe(1);
    const capture = JSON.parse(readFileSync(evidence, "utf8")), runner = JSON.parse(readFileSync(report, "utf8"));
    expect(capture.started).toEqual(["fixture-first"]); expect(capture.failure.name).toBe("TypeError");
    expect(runner.numFailedTests).toBe(1); expect(runner.numPendingTests).toBe(1);
  });
});