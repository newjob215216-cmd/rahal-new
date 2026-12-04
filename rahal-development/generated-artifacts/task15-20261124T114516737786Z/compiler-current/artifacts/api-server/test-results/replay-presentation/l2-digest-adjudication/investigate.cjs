// Read-only L2 adjudication. No API/database execution, allocator hook or repair.
// All serializer experiments use fresh synthetic credentials, never saved IDs.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const cp = require("node:child_process");
const crypto = require("node:crypto");
const root = "artifacts/api-server/test-results/replay-presentation";
const out = `${root}/l2-digest-adjudication`;
const read = p => fs.readFileSync(p, "utf8");
const hash = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
const sha = p => hash(fs.readFileSync(p));
const baseline = JSON.parse(read(`${out}/before-hashes.json`));
const raw = JSON.parse(read(`${root}/L2.json`));
const proof = JSON.parse(read(`${root}/correspondence-focused/L2.proof.json`));
const env = JSON.parse(read(`${root}/environment.json`));
const sourcePath = "artifacts/api-server/src/routes/ownership.ts";
const source = read(sourcePath);
const historical = cp.execFileSync("git", ["show", `${env.commit}:${sourcePath}`]);
const originalBuiltins = [crypto.randomUUID, crypto.randomBytes, crypto.createHash];
const groups = [];
const check = (name, fn) => { fn(); groups.push({ name, result: "PASS" }); };
const indices = raw.evidence.flatMap((e, i) => e.kind === "manifest" && e.label === "baseline" ? [i] : []);
assert.equal(indices.length, 2);
const end = raw.evidence.findIndex((e, i) => i >= indices[0] && i < indices[1] && e.kind === "manifest" && e.label === "final");
assert.ok(end >= 0);
const legs = [raw.evidence.slice(0, end + 1), raw.evidence.slice(end + 1)];
const issuance = legs.map(es => es.find(e => e.kind === "http" && e.path === "/motorcycles/rp-L2-bike/transfer-credentials"));
const confirmations = legs.map(es => es.find(e => e.kind === "http" && /\/confirm$/.test(e.path)));
const finals = legs.map(es => es.filter(e => e.kind === "manifest").at(-1).manifest);
const receipts = finals.map(m => m.state.sync_operations.find(r => r.operation_id.startsWith("ownership-transfer:")));
const different = proof.digestProofs.filter(p => !p.literalDigestEqual);
check("Saved L2 has exactly one logical unequal confirmation receipt repeated at seven observations", () => {
  assert.equal(raw.result, "FAIL"); assert.equal(different.length, 7);
  assert.equal(receipts[0].request_hash, "e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373");
  assert.equal(receipts[1].request_hash, "a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd");
  for (const d of different) {
    assert.equal(d.originalControlDigest, receipts[0].request_hash);
    assert.equal(d.originalQueryDigest, receipts[1].request_hash);
    assert.ok(d.path.includes(".state.sync_operations[") && d.path.endsWith(".request_hash"));
    assert.equal(d.result, "DERIVATION_UNPROVEN");
    assert.deepEqual(d.eachLegDigestValid, { control: null, query: null });
    assert.equal(d.dependencyDifferenceProofComplete, false);
  }
  for (const leg of [0, 1]) for (const m of legs[leg].filter(e => e.kind === "manifest")) {
    const row = m.manifest.state.sync_operations.find(r => r.operation_id === receipts[leg].operation_id);
    if (row) assert.equal(row.request_hash, receipts[leg].request_hash);
  }
});
check("Real captured issuance/confirmation establishes distinct generated UUID inputs with identical business intent", () => {
  assert.notEqual(issuance[0].response.credentialId, issuance[1].response.credentialId);
  assert.deepEqual(issuance[0].request, issuance[1].request);
  assert.equal(issuance[0].actor, issuance[1].actor);
  assert.equal(issuance[0].response.expiresAt, issuance[1].response.expiresAt);
  for (let i = 0; i < 2; i++) {
    assert.equal(issuance[i].status, 201); assert.equal(confirmations[i].status, 200);
    assert.equal(confirmations[i].path, `/ownership/transfers/${issuance[i].response.credentialId}/confirm`);
    assert.equal(confirmations[i].request.operationId, "accept-L2-away");
    assert.equal(confirmations[i].actor, "rp-L2-B");
    assert.equal(receipts[i].operation_id, `ownership-transfer:${issuance[i].response.credentialId}:accept-L2-away`);
    assert.equal(confirmations[i].response.status, "COMPLETED");
  }
  assert.ok(proof.matchedRecordPairs.some(p => p.namespace === "receipt"));
});
check("Historical hashing/allocation route is byte-identical; current source is valid path evidence", () => {
  assert.ok(historical.equals(Buffer.from(source)));
  assert.ok(source.includes('const receiptBody = { credentialId: req.params.credentialId, credential: credentialHash(credential) };'));
  assert.ok(source.includes('const secureCredential = () => `RAHAL-XFER-${randomBytes(32).toString("base64url")}`;'));
  assert.ok(source.includes("id: randomUUID(), motorcycleId: lockedBike.id"));
});

const inventory = [];
const ids = issuance.map(e => e.response.credentialId);
const internalPattern = new RegExp('"credentialId"\\s*:\\s*"(?:' + ids.join("|") + ')"\\s*,\\s*"credential"\\s*:\\s*"[0-9a-f]{64}"', "gi");
function inspect(bytes, artifact) {
  const text = bytes.toString("utf8");
  const expanded = text.replace(/\\"/g, '"');
  const matches = [...expanded.matchAll(internalPattern)].length;
  // Count only; never print or persist possible bearer credential values.
  const tokens = [...text.matchAll(/RAHAL-XFER-[A-Za-z0-9_-]{43}/g)].length;
  inventory.push({ artifact, bytes: bytes.length, referencesSavedCredentialUuid: ids.some(id => text.includes(id)),
    internalSerializedConfirmationCandidates: matches, bearerPatternCount: tokens });
}
for (const file of baseline.saved) {
  if (file.path.endsWith(".zip")) {
    const members = cp.execFileSync("unzip", ["-Z1", file.path], { encoding: "utf8" }).trim().split("\n");
    for (const member of members.filter(n => n && !n.endsWith("/")))
      inspect(cp.execFileSync("unzip", ["-p", file.path, member], { maxBuffer: 32 * 1024 * 1024 }), `${file.path}!${member}`);
  } else inspect(fs.readFileSync(file.path), file.path);
}
check("Saved preimage search preserves UNAVAILABLE; redaction is not credential-secret consistency proof", () => {
  assert.ok(inventory.every(r => r.internalSerializedConfirmationCandidates === 0));
  assert.equal(inventory.find(r => r.artifact === `${root}/L2.json`).bearerPatternCount, 0);
  for (let i = 0; i < 2; i++) {
    assert.equal(issuance[i].response.credential, "[ephemeral fixture credential omitted]");
    assert.equal(confirmations[i].request.credential, "[ephemeral fixture credential omitted]");
    assert.ok(!/^RAHAL-XFER-[A-Za-z0-9_-]{43}$/.test(confirmations[i].request.credential));
    assert.ok(!("motorcycle_transfer_credentials" in finals[i].state));
  }
});

// Execute only source-extracted PURE expressions. This is not an HTTP rerun,
// original-preimage reconstruction or validation of the old receipt digests.
const credentialExpression = source.match(/^const credentialHash = .*?=> (.*);$/m)[1];
const bodyExpression = source.match(/const receiptBody = (.*);/)[1];
const hashExpressions = [...source.matchAll(/const requestHash = (createHash.*);/g)].map(m => m[1]);
assert.equal(hashExpressions.length, 2); assert.equal(hashExpressions[0], hashExpressions[1]);
const credentialHash = vm.compileFunction(`return ${credentialExpression};`, ["credential", "createHash"]);
const body = vm.compileFunction(`return ${bodyExpression};`, ["req", "credential", "credentialHash"]);
const receiptHash = vm.compileFunction(`return ${hashExpressions[0]};`, ["body", "createHash"]);
const native = { createHash: crypto.createHash };
const a = crypto.randomUUID(), b = crypto.randomUUID();
const tokenA = `RAHAL-XFER-${crypto.randomBytes(32).toString("base64url")}`;
const tokenB = `RAHAL-XFER-${crypto.randomBytes(32).toString("base64url")}`;
const inner = token => credentialHash(token, native.createHash);
const make = (id, token, extra = {}) => body({ params: { credentialId: id }, ...extra }, token, inner);
const digest = body => receiptHash(body, native.createHash);
const one = make(a, tokenA), shared = make(a, tokenA);
check("Source serializer consumes precisely ordered credentialId plus SHA256(bearer), with no other direct fields", () => {
  assert.deepEqual(Object.keys(one), ["credentialId", "credential"]);
  assert.equal(one.credentialId, a); assert.equal(one.credential, inner(tokenA));
  const extra = { body: { operationId: "different", expiresInMinutes: 999 }, query: { locale: "ar" },
    ownerId: "other", motorcycleId: "other", ownershipEpoch: "other", timestamp: "other" };
  assert.equal(JSON.stringify(make(a, tokenA, extra)), JSON.stringify(one));
});
check("Native UUID difference alone changes the synthetic receipt preimage and literal digest", () => {
  assert.notEqual(a, b); assert.notEqual(JSON.stringify(one), JSON.stringify(make(b, tokenA)));
  assert.notEqual(digest(one), digest(make(b, tokenA)));
});
check("Independent native credential entropy alone changes the synthetic inner and outer digests", () => {
  assert.notEqual(inner(tokenA), inner(tokenB));
  assert.notEqual(digest(one), digest(make(a, tokenB)));
});
check("Sharing BOTH legitimate native allocations preserves the source hashing contract; partial control is insufficient", () => {
  assert.equal(JSON.stringify(one), JSON.stringify(shared));
  assert.equal(digest(one), digest(shared));
  assert.equal(digest(one), hash(Buffer.from(JSON.stringify(one), "utf8")));
  assert.notEqual(digest(one), digest(make(a, tokenB))); // UUID-only control
  assert.notEqual(digest(one), digest(make(b, tokenA))); // entropy-only control
});
check("Ordinary schedule preimage is literally saved; transfer issuance receipt hash is equal and distinct from confirmation", () => {
  const commands = raw.evidence.filter(e => e.kind === "command");
  assert.equal(commands.length, 6);
  const canonical = value => Array.isArray(value) ? `[${value.map(canonical).join(",")}]` :
    value && typeof value === "object" ? `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${canonical(value[k])}`).join(",")}}` :
    JSON.stringify(value);
  for (const e of commands) assert.equal(hash(canonical(JSON.parse(e.serialized))), e.receipt.request_hash);
  const issue = finals.map(m => m.state.sync_operations.find(r => r.operation_id.startsWith("transfer-credential:")));
  assert.equal(issue[0].request_hash, issue[1].request_hash);
  assert.equal(issue[0].request_hash, "d471bdc76ec045ff401f2806d62125a678654bd19bb9cc66f9ed58ef6acdd3fe");
});
check("Native crypto, all protected source/assets and all saved evidence remain byte-identical", () => {
  assert.deepEqual([crypto.randomUUID, crypto.randomBytes, crypto.createHash], originalBuiltins);
  for (const f of [...baseline.sources, ...baseline.saved]) assert.equal(sha(f.path), f.sha256, f.path);
  assert.equal(cp.execFileSync("git", ["diff", "--name-only"], { encoding: "utf8" }).trim(), "");
});
const evidence = {
  decision: "B", implementationPerformed: false, mode: "Static saved-evidence and source-extracted pure serializer investigation only",
  groups, completed: true, globalGate: "NOT PASS", originalL2Result: raw.result,
  historicalSource: { path: sourcePath, savedCommit: env.commit, historicalSha256: hash(historical), currentSha256: sha(sourcePath), byteIdentical: true },
  mismatchingReceipt: receipts.map((r, i) => ({ leg: i === 0 ? "control" : "query", ownerId: r.owner_id, operationId: r.operation_id,
    credentialId: ids[i], requestHash: r.request_hash })),
  exactDifferingHashObservations: different,
  preimageEvidence: { serializedInternalConfirmation: "UNAVAILABLE", rawBearer: "REDACTED", innerCredentialHash: "UNAVAILABLE in captured tables",
    originalOwnPreimageValidation: { control: null, query: null }, dependencyDifferenceProofComplete: false,
    generatedUuidDifferenceProved: true, knownBodyFields: ["credentialId", "credential=SHA256(rawBearer)"],
    searchInventory: inventory, note: "No original confirmation preimage reconstructed or historical digest rehashed" },
  redactionCaveat: "Equal placeholder strings satisfy existing secret-match booleans; they do NOT prove actual token equality or cryptographic consistency.",
  syntheticContractChecks: { originalCredentialsUsed: false, directSourceExpressions: { credentialExpression, bodyExpression, hashExpression: hashExpressions[0] },
    bothAllocationsShared: "literal equality", uuidOnlyOrEntropyOnlyShared: "literal inequality", liveAllocationHookProven: false },
  integrity: { sourcesChecked: baseline.sources.length, sourceChanges: 0, savedFilesChecked: baseline.saved.length, savedChanges: 0,
    after: [...baseline.sources, ...baseline.saved].map(f => ({ path: f.path, beforeSha256: f.sha256, afterSha256: sha(f.path) })) },
};
fs.writeFileSync(`${out}/EVIDENCE.json`, JSON.stringify(evidence, null, 2));
console.log(JSON.stringify({ decision: evidence.decision, groups, completed: true,
  scannedArtifactsAndArchiveMembers: inventory.length, serializedConfirmationCandidates: 0,
  filesWithBearerPatterns: inventory.filter(r => r.bearerPatternCount).map(r => ({ artifact: r.artifact, count: r.bearerPatternCount })),
  sourcesUnchanged: baseline.sources.length, savedFilesUnchanged: baseline.saved.length, finalGate: "NOT PASS" }, null, 2));