import { describe, expect, it } from "vitest";
import crypto, { randomUUID, randomBytes, createHash } from "node:crypto";
import { L2CredentialAllocation, type L2Fault } from "./replayPresentationL2Allocation";

const native = [crypto.randomUUID, crypto.randomBytes, crypto.createHash];
const request = () => ({ url: "/api/motorcycles/rp-L2-bike/transfer-credentials", method: "POST",
  headers: { "x-phase1-test-user": "rp-L2-A" }, socket: { remoteAddress: "127.0.0.1" },
  body: { operationId: "transfer-L2-away", expiresInMinutes: 30 } });
const make = (fault: L2Fault = "none") => new L2CredentialAllocation(() => {}, () => {}, fault);
const site = (c: L2CredentialAllocation, k: keyof typeof c.sites) => `Error\n    at caller (${c.sourcePath}:${c.sites[k]}:22)`;
const sha = (b: string | Buffer) => createHash("sha256").update(b).digest("hex");
function issueAndConfirm(c: L2CredentialAllocation) {
  const { id, entropy } = c.dispatch(request(), () => ({
    entropy: c.allocateBytes(site(c, "entropy"), 32) as Buffer,
    id: c.allocateUUID(site(c, "uuid")),
  }));
  const body = JSON.stringify({ credentialId: id, credential: sha(`RAHAL-XFER-${entropy.toString("base64url")}`) });
  const confirmation = { ...request(), url: `/api/ownership/transfers/${id}/confirm`,
    headers: { "x-phase1-test-user": "rp-L2-B" }, body: { operationId: "accept-L2-away", expiresInMinutes: 30 } };
  const hashes = c.dispatch(confirmation, () => ["read", "read", "claim"].map(k =>
    c.observeHash(site(c, k as "read" | "claim"), "sha256").update(body).digest("hex")));
  expect(hashes.every(h => h === sha(body))).toBe(true);
  const entropySha = sha(entropy);
  entropy.fill(0);
  return { id, entropySha, digest: hashes[0] };
}

describe("L2 guarded native allocation units; no other product scenarios", () => {
  it("refuses failing fixture guard before altering any builtin", () => {
    expect(() => new L2CredentialAllocation(() => { throw new Error("wrong fixture"); }, () => {})).toThrow("wrong fixture");
    expect([crypto.randomUUID, crypto.randomBytes, crypto.createHash]).toEqual(native);
  });
  it("refuses overlapping controllers without replacing the first hook", () => {
    const c = make(), hooks = [crypto.randomUUID, crypto.randomBytes, crypto.createHash];
    try {
      expect(() => make()).toThrow("overlapping");
      expect([crypto.randomUUID, crypto.randomBytes, crypto.createHash]).toEqual(hooks);
    } finally { c.close(); }
  });
  it("delegates wrong path/method/actor/nonloopback and unscoped calls", () => {
    const c = make();
    try {
      c.begin("control", 0);
      c.allocateUUID(site(c, "uuid"));
      for (const r of [{ ...request(), method: "GET" }, { ...request(), url: "/api/motorcycles/rp-L3-bike/transfer-credentials" },
        { ...request(), headers: { "x-phase1-test-user": "rp-L2-B" } },
        { ...request(), socket: { remoteAddress: "10.0.0.1" } }])
        c.dispatch(r, () => { c.allocateUUID(site(c, "uuid")); c.allocateBytes(site(c, "entropy"), 32); });
      expect(c.audit.filter(e => e.kind.endsWith("-allocation"))).toHaveLength(0);
    } finally { c.close(); }
  });
  it("requires parsed exact issuance operation and numeric expiry 30", () => {
    const c = make();
    try {
      c.begin("control", 0);
      for (const body of [undefined, { operationId: "other", expiresInMinutes: 30 },
        { operationId: "transfer-L2-away", expiresInMinutes: 31 },
        { operationId: "transfer-L2-away", expiresInMinutes: "30" }])
        c.dispatch({ ...request(), body }, () => {
          c.allocateUUID(site(c, "uuid")); c.allocateBytes(site(c, "entropy"), 32);
        });
      expect(c.audit.filter(e => e.kind.endsWith("-allocation"))).toHaveLength(0);
    } finally { c.close(); }
  });
  it("rejects prefixed wrong full path, unrelated caller and noncredential allocation sites", () => {
    const c = make();
    try {
      c.begin("control", 0);
      c.dispatch(request(), () => {
        c.allocateUUID(site(c, "uuid").replace(c.sourcePath, `/unrelated${c.sourcePath}`));
        c.allocateUUID(`Error\n    at epoch (${c.sourcePath}:${c.sites.uuid + 205}:22)`);
        c.allocateUUID("Error\n    at unrelated (/unrelated/ownership.ts:263:22)");
        c.allocateBytes(site(c, "entropy").replace(c.sourcePath, "/other/ownership.ts"), 32);
        c.allocateBytes(site(c, "entropy"), 8);
      });
      expect(c.audit.filter(e => e.kind.endsWith("-allocation"))).toHaveLength(0);
    } finally { c.close(); }
  });
  it("delegates asynchronous randomBytes overload unchanged", async () => {
    const c = make();
    try {
      c.begin("control", 0);
      await new Promise<void>((resolve, reject) => c.dispatch(request(), () =>
        c.allocateBytes(site(c, "entropy"), 32, (error, bytes) => {
          if (error) { reject(error); return; }
          expect(bytes.length).toBe(32); bytes.fill(0); resolve();
        })));
      expect(c.audit.filter(e => e.kind === "entropy-allocation")).toHaveLength(0);
    } finally { c.close(); }
  });
  it("fails closed for dirty checkpoints and absent control preimages; cannot overwrite or duplicate plan", () => {
    const c = make();
    try {
      expect(() => c.begin("control", 1)).toThrow("empty restored");
      expect(() => c.begin("query", 0)).toThrow("proven control");
      c.begin("control", 0);
      expect(() => c.begin("control", 0)).toThrow("overwritten");
      c.dispatch(request(), () => c.allocateUUID(site(c, "uuid")));
      expect(() => c.dispatch(request(), () => c.allocateUUID(site(c, "uuid")))).toThrow("Duplicate");
      expect(() => c.begin("query", 0)).toThrow("proven control");
    } finally { c.close(); }
  });
  it.each(["none", "query-uuid", "query-entropy"] as const)(
    "%s: dual-input equality or independent single-input strict digest failure", fault => {
      const c = make(fault);
      try {
        c.begin("control", 0); const a = issueAndConfirm(c);
        c.begin("query", 0); const b = issueAndConfirm(c);
        expect(a.id === b.id).toBe(fault !== "query-uuid");
        expect(a.entropySha === b.entropySha).toBe(fault !== "query-entropy");
        expect(a.digest === b.digest).toBe(fault === "none");
        const captured = c.preimages();
        expect(sha(captured.control) === a.digest && sha(captured.query) === b.digest).toBe(true);
        expect(captured.control === captured.query).toBe(fault === "none");
        captured.control = ""; captured.query = "";
      } finally { c.close(); }
    });
  it("returned buffers are clones; caller clearing cannot corrupt private reset plan", () => {
    const c = make();
    try {
      c.begin("control", 0); const a = issueAndConfirm(c); // clears consumer buffer
      c.begin("query", 0); const b = issueAndConfirm(c);
      expect(a.entropySha === b.entropySha).toBe(true);
    } finally { c.close(); }
    expect(c.audit.at(-1).privateBuffersCleared).toBe(true);
  });
  it("finally restores named/default builtins and clears private buffers before next controller", () => {
    const c = make();
    try { c.begin("control", 0); issueAndConfirm(c); } finally { c.close(); }
    c.close();
    expect([crypto.randomUUID, crypto.randomBytes, crypto.createHash]).toEqual(native);
    expect([randomUUID, randomBytes, createHash]).toEqual(native);
    expect(c.audit.at(-1)).toMatchObject({ kind: "close", privateBuffersCleared: true, nativeBindingsRestored: true });
    expect(() => c.preimages()).toThrow("Three actual");
    const next = make(); next.close();
  });
});