import assert from "node:assert/strict";
import test from "node:test";
import { isMotorcycleRevisionConflict } from "./motorcycleRevisionConflict.ts";

test("true stale-device revision conflicts remain conflicts", () => {
  assert.equal(isMotorcycleRevisionConflict({ status: 409, data: { code: "REVISION_CONFLICT" } }), true);
});

test("upload metadata, claim, and idempotency failures are not mislabeled as another-device edits", () => {
  for (const code of ["UPLOAD_METADATA_MISMATCH", "UPLOAD_CLAIM_INVALID", "IDEMPOTENCY_HASH_MISMATCH", "PHOTO_MIME_INVALID"]) {
    assert.equal(isMotorcycleRevisionConflict({ status: 409, data: { code } }), false, code);
  }
  assert.equal(isMotorcycleRevisionConflict({ status: 409 }), false);
  assert.equal(isMotorcycleRevisionConflict({ status: 503, data: { code: "REVISION_CONFLICT" } }), false);
});