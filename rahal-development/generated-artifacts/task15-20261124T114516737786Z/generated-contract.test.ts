import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AcceptSmartScannerUploadHeader,
  AcceptSmartScannerUploadResponse,
  DecideSmartScannerConsentBody,
  GetAccountDeletionStatusResponse,
  RequestAccountDeletionBody,
  RequestAccountDeletionResponse,
  RestoreMotorcycleBody,
} from "./generated-candidate/lib/api-zod/src/generated/api";
import {
  acceptSmartScannerUpload,
  getAccountDeletionStatus,
  requestAccountDeletion,
} from "./generated-candidate/lib/api-client-react/src/generated/api";

test("deletion request and asynchronous acknowledgements match the existing lifecycle", () => {
  assert.equal(RequestAccountDeletionBody.safeParse({
    confirmation: "DELETE MY ACCOUNT", disclosureVersion: "2026-10-26.1",
  }).success, true);
  assert.equal(RequestAccountDeletionBody.safeParse({ confirmation: "DELETE MY ACCOUNT" }).success, false);
  assert.equal(GetAccountDeletionStatusResponse.safeParse({ request: null }).success, true);
  assert.equal(RequestAccountDeletionResponse.safeParse({
    accepted: true, statusAvailable: false, request: null, code: "DELETION_STATUS_UNAVAILABLE",
  }).success, true);
  assert.equal(RequestAccountDeletionResponse.safeParse({ accepted: true, statusAvailable: false, request: null }).success, false);
  assert.equal(RestoreMotorcycleBody.safeParse({ expectedRevision: 1, deletionRecovery: true }).success, true);
});

test("scanner consent and scanner byte admission validators preserve bounded wire fields", () => {
  assert.equal(DecideSmartScannerConsentBody.safeParse({ state: "GRANTED", version: "scanner-1" }).success, false);
  assert.equal(AcceptSmartScannerUploadHeader.safeParse({ "Content-Length": 5 * 1024 * 1024 }).success, true);
  assert.equal(AcceptSmartScannerUploadHeader.safeParse({ "Content-Length": 5 * 1024 * 1024 + 1 }).success, false);
  assert.equal(AcceptSmartScannerUploadResponse.safeParse({
    claimId: "fixture", objectPath: "test-only", expiresAt: "2026-11-24T00:00:00Z", status: "COMPLETED",
  }).success, true);
});

test("generated React client uses the contract paths, verbs, and binary upload media type", async () => {
  const previous = globalThis.fetch;
  const seen: { path: string; init?: RequestInit }[] = [];
  globalThis.fetch = async (path, init) => {
    seen.push({ path: String(path), init });
    return Response.json({ request: null });
  };
  try {
    await getAccountDeletionStatus();
    await requestAccountDeletion({ confirmation: "DELETE MY ACCOUNT", disclosureVersion: "2026-10-26.1" });
    const image = new Blob(["test"], { type: "image/png" });
    await acceptSmartScannerUpload("claim", image, { headers: { "Content-Type": "image/png" } });
    assert.deepEqual(seen.map(({ path, init }) => [path, init?.method]), [
      ["/api/account/deletion", "GET"],
      ["/api/account/deletion", "POST"],
      ["/api/storage/uploads/smart-scanner/claim", "PUT"],
    ]);
    assert.equal(seen[2].init?.body, image);
    assert.equal(new Headers(seen[2].init?.headers).get("content-type"), "image/png");
  } finally {
    globalThis.fetch = previous;
  }
});
