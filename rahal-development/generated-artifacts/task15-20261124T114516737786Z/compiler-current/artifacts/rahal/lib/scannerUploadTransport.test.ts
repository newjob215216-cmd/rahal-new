import assert from "node:assert/strict";
import test from "node:test";
import { uploadScannerMedia } from "./scannerUploadTransport.ts";
const id = "11111111-1111-4111-8111-111111111111";
const path = `/api/storage/uploads/smart-scanner/${id}`;
const input = { motorcycleId: "synthetic-bike", name: "synthetic.png", mimeType: "image/png", bytes: new Blob(["synthetic"]) };
const issued = { claimId: id, uploadPath: path, expiresAt: "2026-10-25T00:00:00Z" };
const completed = { claimId: id, objectPath: "/objects/uploads/synthetic", expiresAt: issued.expiresAt };
test("scanner uses exactly one authenticated server PUT and never requests completion or a provider URL", async () => {
  const calls: unknown[] = [];
  const result = await uploadScannerMedia(input, {
    ticket: async (body, signal) => { calls.push(body); assert.equal(signal.aborted, false); return issued; },
    put: async (target, bytes, mime, signal) => {
      calls.push(target); assert.equal(target, path); assert.equal(bytes, input.bytes);
      assert.equal(mime, "image/png"); assert.equal(signal.aborted, false); return completed;
    },
  });
  assert.deepEqual(result, completed); assert.equal(calls.length, 2);
});
for (const reason of ["offline", "refused", "withdrawn", "expired", "interrupted", "server denied"]) {
  test(`${reason} cannot fall back or retry a protected upload`, async () => {
    let puts = 0; let tickets = 0;
    await assert.rejects(uploadScannerMedia(input, {
      ticket: async () => { tickets++; if (reason === "offline") throw new Error(reason); return issued; },
      put: async () => { puts++; throw new Error(reason); },
    }), new RegExp(reason));
    assert.equal(tickets, 1); assert.equal(puts, reason === "offline" ? 0 : 1);
  });
}
test("external/provider upload targets and malformed claims fail without PUT", async () => {
  let puts = 0;
  await assert.rejects(uploadScannerMedia(input, {
    ticket: async () => ({ ...issued, uploadPath: "https://provider.invalid/signed" }),
    put: async () => { puts++; return completed; },
  }));
  assert.equal(puts, 0);
});
test("scanner MIME and size constraints reject before any ticket", async () => {
  let tickets = 0;
  const transport = { ticket: async () => { tickets++; return issued; }, put: async () => completed };
  await assert.rejects(uploadScannerMedia({ ...input, mimeType: "application/pdf" }, transport));
  await assert.rejects(uploadScannerMedia({ ...input, bytes: new Blob([new Uint8Array(5 * 1024 * 1024 + 1)]) }, transport));
  assert.equal(tickets, 0);
});
