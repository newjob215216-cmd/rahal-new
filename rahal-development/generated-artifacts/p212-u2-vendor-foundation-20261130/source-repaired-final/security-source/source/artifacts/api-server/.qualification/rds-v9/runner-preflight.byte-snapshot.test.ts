import assert from "node:assert/strict";
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import schema from "./runner-plan.schema.json" with { type: "json" };
import { offlinePlanSubjectSha256, preflightOffline, type OfflineInputs, type SuppliedArtifact } from "./runner-preflight.ts";

// Offline documentary fixtures only. Protected sources are read as bytes, never
// imported/executed. Synthetic receipts are deliberately NOT genuine approvals.
// No database/client/harness/AWS/environment operations or filesystem writes.
const root = fileURLToPath(new URL("../../../../", import.meta.url));
const base = "artifacts/api-server/.qualification/rds-v9/";
const hash = (bytes: Uint8Array | string) => crypto.createHash("sha256").update(bytes).digest("hex");
const canonical = (value: any): string => Array.isArray(value)
  ? "[" + value.map(canonical).join(",") + "]"
  : value && typeof value === "object"
    ? "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}"
    : JSON.stringify(value);
const encode = (value: any) => Buffer.from(canonical(value), "utf8");
const manifestBytes = readFileSync(resolve(root, base + "manifest.json"));
assert.equal(hash(manifestBytes), schema.properties.foundation.properties.manifestSha256.const);
const manifest = JSON.parse(manifestBytes.toString("utf8"));
const template: SuppliedArtifact[] = [];
function add(id: string, kind: string, path: string, bytes: Buffer) {
  template.push({ id, kind, path, bytes });
}
for (const [file, id, expected] of [
  ["manifest.json", "foundation-manifest", schema.properties.foundation.properties.manifestSha256.const],
  ["transport.ts", "foundation-transport", schema.properties.foundation.properties.transportSha256.const],
  ["fixture.ts", "foundation-fixture", schema.properties.foundation.properties.fixtureSha256.const],
]) {
  const bytes = readFileSync(resolve(root, base + file));
  assert.equal(hash(bytes), expected);
  add(id, "foundation", base + file, bytes);
}
const sourceIds: string[] = [];
for (const [id, source] of Object.entries(manifest.sources) as [string, { path: string; sha256: string }][]) {
  const bytes = readFileSync(resolve(root, source.path));
  assert.equal(hash(bytes), source.sha256);
  sourceIds.push("source-" + id);
  add("source-" + id, "source", source.path, bytes);
}
for (const [id, kind] of [
  ["migration", "migration"], ["node", "runtime"], ["pnpm", "runtime"], ["pg", "runtime"],
  ["schema", "schema"], ["worker", "worker-source"], ["lock", "lockfile"],
]) add(id, kind, "package-assets/" + id, Buffer.from("SYNTHETIC OFFLINE ARTIFACT " + id));
for (const id of ["plan", "case", "evidence"]) {
  add("receipt-" + id, "approval-receipt", "package-assets/receipt-" + id, Buffer.from("SYNTHETIC DOCUMENTARY RECEIPT " + id));
}

function example(rule: any): any {
  if (rule.$ref) return example((schema.$defs as any)[rule.$ref.slice(8)]);
  if ("const" in rule) return rule.const;
  if (rule.enum) return rule.enum[0];
  if (rule.type === "object") return Object.fromEntries(rule.required.map((key: string) => [key, example(rule.properties[key])]));
  if (rule.type === "array") return rule.items.enum
    ? rule.items.enum.slice(0, rule.minItems)
    : Array.from({ length: rule.minItems }, () => example(rule.items));
  if (rule.type === "integer") return rule.minimum;
  return "example";
}
function referenceSubject(plan: any): string {
  const subject = JSON.parse(JSON.stringify(plan));
  delete subject.approvals; delete subject.planApprovalId; delete subject.evidenceApprovalId;
  for (const selection of subject.cases) delete selection.approvalId;
  subject.artifacts = subject.artifacts.filter((a: any) => a.kind !== "approval-receipt");
  return hash("RAHAL-RDS-OFFLINE-SUBJECT-1\n" + canonical(subject));
}
function fixture(caseId = "R01") {
  const artifacts = template.map(a => ({ ...a, bytes: Buffer.from(a.bytes) }));
  const plan = example(schema);
  plan.campaignId = "offline-byte-check";
  plan.cases = [{
    id: caseId, foundationStatus: caseId === "P01" ? "not-yet-reviewed" : "proposed",
    planningReview: "approved-for-planning", executionState: "not-run", approvalId: "case",
  }];
  plan.artifacts = artifacts.map(({ bytes, ...a }) => ({ ...a, sha256: hash(bytes) }));
  plan.bindings = {
    sourceArtifactIds: [...sourceIds], migrationArtifactIds: ["migration"],
    runtimeArtifactIds: ["node", "pnpm", "pg"], schemaArtifactIds: ["schema"],
    workerArtifactIds: ["worker"], lockfileArtifactId: "lock",
  };
  Object.assign(plan.runtime, { nodeArtifactId: "node", pnpmArtifactId: "pnpm", pgArtifactId: "pg" });
  plan.planApprovalId = "plan"; plan.evidenceApprovalId = "evidence";
  plan.approvals = [
    ["plan", "offline-plan-review"],
    ["case", caseId === "P01" ? "probe-planning-review" : "case-equivalence-review"],
    ["evidence", "evidence-retention-review"],
  ].map(([id, scope]) => ({
    id, scope, receiptArtifactId: "receipt-" + id,
    receiptSha256: plan.artifacts.find((a: any) => a.id === "receipt-" + id).sha256,
    subjectSha256: "0".repeat(64), state: "approved-for-planning",
  }));
  plan.stageApprovalReferences.testCaseExecution[0].caseId = caseId;
  plan.stageApprovalReferences.testCaseExecution[0].approvalRef = "future-execution";
  for (const key of ["evidenceInspection", "evidenceAcceptance", "resourceCleanup"]) {
    plan.stageApprovalReferences[key].approvalRef = "future-" + key;
  }
  plan.evidence.destination.prefix = "offline-byte-check/evidence";
  function seal(): OfflineInputs {
    const digest = referenceSubject(plan);
    for (const approval of plan.approvals) approval.subjectSha256 = digest;
    return {
      planBytes: encode(plan),
      foundationManifestBytes: artifacts.find(a => a.id === "foundation-manifest")!.bytes,
      artifacts,
      trustedPlanningRecords: plan.approvals.map((a: any) => ({
        id: a.id, scope: a.scope, campaignId: plan.campaignId,
        targetEndpoint: plan.target.endpoint, targetPort: plan.target.port,
        subjectSha256: digest, receiptSha256: a.receiptSha256, caseIds: [caseId],
        state: "approved-for-planning",
      })),
    };
  }
  return { plan, artifacts, seal };
}
function denied(run: () => unknown, code?: string) {
  assert.throws(run, (error: any) => {
    assert.match(error.message, /^RDS_OFFLINE_[A-Z0-9_]+$/);
    if (code) assert.equal(error.message, "RDS_OFFLINE_" + code);
    assert.equal(error.executionAuthorized, false);
    assert.equal(error.cause, undefined);
    assert.ok(!error.message.includes("PRIVATE_MARKER"));
    return true;
  });
}
function documentary(input: OfflineInputs) {
  const result = preflightOffline(input);
  assert.equal(result.authority, "DOCUMENTARY_ONLY");
  assert.equal(result.outcome, "OFFLINE_PREFLIGHT_CONSISTENT");
  for (const key of [
    "executionAuthorized", "connectionVerified", "qualificationVerified", "resourceFitVerified",
    "evidenceInspectionAuthorized", "evidenceAcceptanceAuthorized", "cleanupAuthorized",
  ] as const) assert.equal(result[key], false);
  assert.deepEqual(result.selectedCases, [{ id: "R01", foundationStatus: "proposed", execution: "not-run" }]);
  return result;
}

test("protected schema and protocol remain unchanged", () => {
  assert.equal(hash(readFileSync(resolve(root, base + "runner-plan.schema.json"))),
    "56434a6eb0106d11ebbb1d0ad3aa37d7d42ccb3775321d5cad1a7ec2fa6f49fd");
  assert.equal(hash(readFileSync(resolve(root, base + "runner-protocol.md"))),
    "a5558709fc42e5fad8a7f735e0a33e9dfcac948ae30a9f3426e0918bf34604dc");
});
test("valid Buffer and plain Uint8Array/subview requests stay documentary-only", () => {
  const f = fixture(), input = f.seal();
  assert.equal(offlinePlanSubjectSha256(input.planBytes), referenceSubject(f.plan));
  documentary(input);
  const framed = new Uint8Array(input.planBytes.length + 2);
  framed.set(input.planBytes, 1);
  documentary({
    ...input, planBytes: framed.subarray(1, -1),
    foundationManifestBytes: new Uint8Array(input.foundationManifestBytes),
    artifacts: input.artifacts.map(a => ({ ...a, bytes: new Uint8Array(a.bytes) })),
  });
});
for (const kind of ["Buffer", "Uint8Array"]) {
  for (const key of ["valueOf", "length", "constructor", "buffer", "byteLength", "byteOffset", Symbol.toPrimitive, Symbol.iterator]) {
    test(`${kind} ${String(key)} accessor is rejected with zero invocations`, () => {
      const view = kind === "Buffer" ? Buffer.from("{}") : new Uint8Array([123, 125]);
      let calls = 0;
      Object.defineProperty(view, key, { get() { calls++; throw Error("PRIVATE_MARKER"); } });
      denied(() => offlinePlanSubjectSha256(view), "INVALID_BYTES");
      assert.equal(calls, 0);
    });
  }
  test(`${kind} function hooks and unexpected data/symbol properties never run`, () => {
    for (const key of ["valueOf", "length", "extra", Symbol.toPrimitive, Symbol.iterator, Symbol("extra")]) {
      const view = kind === "Buffer" ? Buffer.from("{}") : new Uint8Array([123, 125]);
      let calls = 0;
      Object.defineProperty(view, key, { value() { calls++; return Buffer.from("{}"); } });
      denied(() => offlinePlanSubjectSha256(view), "INVALID_BYTES");
      assert.equal(calls, 0);
    }
  });
}
test("custom/null/subclass/cross-realm prototypes are unsupported without getters", () => {
  let calls = 0;
  const proto = Object.create(Uint8Array.prototype, { length: { get() { calls++; throw Error("PRIVATE_MARKER"); } } });
  const custom = new Uint8Array([123, 125]); Object.setPrototypeOf(custom, proto);
  const noProto = new Uint8Array([123, 125]); Object.setPrototypeOf(noProto, null);
  class Subclass extends Uint8Array {}
  for (const value of [custom, noProto, new Subclass([123, 125]), runInNewContext("new Uint8Array([123,125])")]) {
    denied(() => offlinePlanSubjectSha256(value), "INVALID_BYTES");
  }
  assert.equal(calls, 0);
});
test("proxies (including revoked ones) are rejected before any traps", () => {
  let calls = 0;
  const handler = {
    get() { calls++; throw Error("PRIVATE_MARKER"); },
    getPrototypeOf() { calls++; throw Error("PRIVATE_MARKER"); },
    ownKeys() { calls++; throw Error("PRIVATE_MARKER"); },
    getOwnPropertyDescriptor() { calls++; throw Error("PRIVATE_MARKER"); },
  };
  denied(() => offlinePlanSubjectSha256(new Proxy(new Uint8Array([123, 125]), handler)), "INVALID_BYTES");
  const revoked = Proxy.revocable(Buffer.from("{}"), handler); revoked.revoke();
  denied(() => offlinePlanSubjectSha256(revoked.proxy), "INVALID_BYTES");
  denied(() => preflightOffline(new Proxy({} as OfflineInputs, handler)), "INVALID_INPUT");
  assert.equal(calls, 0);
});
test("malformed/unsupported/detached/shared byte inputs fail sanitized", () => {
  const detached = new Uint8Array([123, 125]);
  structuredClone(detached.buffer, { transfer: [detached.buffer] });
  for (const value of [
    null, undefined, "{}", [123, 125], { length: 2, 0: 123, 1: 125 },
    new ArrayBuffer(2), new DataView(new ArrayBuffer(2)), new Uint16Array([123, 125]),
    new Uint8ClampedArray([123, 125]), new Uint8Array(new SharedArrayBuffer(2)), detached,
  ]) denied(() => offlinePlanSubjectSha256(value as Uint8Array));
  for (const value of [Buffer.alloc(0), Buffer.from("{"), Buffer.from('{"x":1,"x":2}')]) {
    denied(() => offlinePlanSubjectSha256(value));
  }
});
test("plan, manifest and supplied-artifact byte hooks never run in preflight", () => {
  for (const location of ["plan", "manifest", "artifact"]) {
    const input = fixture().seal();
    const view = location === "plan" ? input.planBytes
      : location === "manifest" ? input.foundationManifestBytes : input.artifacts[3].bytes;
    let calls = 0;
    Object.defineProperty(view, "valueOf", { get() { calls++; throw Error("PRIVATE_MARKER"); } });
    denied(() => preflightOffline(input), "INVALID_BYTES");
    assert.equal(calls, 0);
  }
});
test("former hash/parse policy-substitution exploit cannot run its conversion", () => {
  const f = fixture("X01"), input = f.seal();
  const originalDigest = hash(input.foundationManifestBytes);
  let calls = 0;
  Object.defineProperty(input.foundationManifestBytes, "valueOf", { value() {
    calls++;
    return encode({ permissions: {}, target: f.plan.target, sources: {},
      cases: [{ caseIds: ["X01"], status: "proposed", execution: "not-run" }] });
  } });
  assert.equal(hash(input.foundationManifestBytes), originalDigest);
  assert.equal(originalDigest, schema.properties.foundation.properties.manifestSha256.const);
  denied(() => preflightOffline(input), "INVALID_BYTES");
  assert.equal(calls, 0);
});
test("hash and policy parse use the identical owned copy despite caller mutation", () => {
  const input = fixture().seal(), caller = input.foundationManifestBytes;
  const originalHash = crypto.createHash, originalToString = Buffer.prototype.toString;
  let hashedCopy: Buffer | undefined, parsedSameCopy = false, mutated = false;
  try {
    crypto.createHash = ((...args: Parameters<typeof originalHash>) => {
      if (!mutated) { mutated = true; caller.fill(0); input.planBytes.fill(0); }
      const digest = originalHash(...args), update = digest.update;
      digest.update = function(data: any, ...rest: any[]) {
        if (Buffer.isBuffer(data) && data.equals(manifestBytes)) hashedCopy = data;
        return Reflect.apply(update, this, [data, ...rest]);
      };
      return digest;
    }) as typeof originalHash;
    Buffer.prototype.toString = function(...args: Parameters<typeof originalToString>) {
      if (this === hashedCopy) parsedSameCopy = true;
      return Reflect.apply(originalToString, this, args);
    };
    syncBuiltinESMExports();
    documentary(input);
    assert.ok(mutated);
    assert.ok(hashedCopy);
    assert.notEqual(hashedCopy, caller);
    assert.ok(parsedSameCopy);
    assert.ok(caller.every(byte => byte === 0));
  } finally {
    crypto.createHash = originalHash; Buffer.prototype.toString = originalToString;
    syncBuiltinESMExports();
  }
});
test("substituted parsed manifest cannot omit inventory or change blocked policy", () => {
  const f = fixture(), input = f.seal();
  const replacement = JSON.parse(manifestBytes.toString("utf8"));
  replacement.sources = {};
  replacement.cases = [];
  denied(() => preflightOffline({ ...input, foundationManifestBytes: encode(replacement) }), "FOUNDATION_DIGEST");
});
test("omitting or replacing protected source inventory is rejected", () => {
  const omitted = fixture();
  omitted.plan.bindings.sourceArtifactIds.shift();
  denied(() => preflightOffline(omitted.seal()), "SOURCE_IDENTITY");
  const replaced = fixture();
  const id = replaced.plan.bindings.sourceArtifactIds[0];
  const artifact = replaced.artifacts.find(a => a.id === id)!;
  artifact.bytes = Buffer.from("SYNTHETIC REPLACEMENT");
  replaced.plan.artifacts.find((a: any) => a.id === id).sha256 = hash(artifact.bytes);
  denied(() => preflightOffline(replaced.seal()), "SOURCE_IDENTITY");
});
const blockedIds = manifest.cases.filter((entry: any) => entry.status === "blocked")
  .flatMap((entry: any) => entry.caseIds) as string[];
assert.equal(blockedIds.length, 8);
assert.deepEqual([...blockedIds].sort(), ["M06", "X01", "X08/DELAY", "X08/DROP", "X09", "X11", "X15", "X16"]);
for (const id of blockedIds) test(`blocked instance ${id} cannot be accepted`, () => {
  denied(() => preflightOffline(fixture(id).seal()), "BLOCKED_CASE");
});
test("P01 remains unresolved despite matching synthetic planning receipts", () => {
  const input = fixture("P01").seal();
  denied(() => preflightOffline(input), "P01_PLANNING_APPROVAL_UNRESOLVED");
  denied(() => offlinePlanSubjectSha256(input.planBytes), "P01_PLANNING_APPROVAL_UNRESOLVED");
});
test("unexpected native hash exception remains sanitized", () => {
  const input = fixture().seal(), original = crypto.createHash;
  try {
    crypto.createHash = (() => { throw Error("RDS_OFFLINE_PRIVATE_MARKER"); }) as typeof original;
    syncBuiltinESMExports();
    denied(() => preflightOffline(input), "INVALID_INPUT");
  } finally {
    crypto.createHash = original; syncBuiltinESMExports();
  }
});
