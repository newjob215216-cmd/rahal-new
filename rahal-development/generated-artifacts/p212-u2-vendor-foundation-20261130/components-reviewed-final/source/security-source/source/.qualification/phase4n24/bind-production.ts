// QUALIFICATION ONLY. Bundle but DO NOT IMPORT/RUN in preparation.
// A separately authorized launcher must verify the private native session and
// set its whitelist child environment BEFORE loading this module.
import express from "express";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import sync from "../../artifacts/api-server/src/routes/sync";
import ride from "../../artifacts/api-server/src/routes/ride";
import garage from "../../artifacts/api-server/src/routes/garage";
import { requestHash } from "../../artifacts/api-server/src/lib/syncPrimitives";
import { pool, db, runD1Transaction } from "../../lib/db/src/index";
import * as schema from "../../lib/db/src/schema";
import { sql } from "drizzle-orm";

export { pool, db, schema, sql, runD1Transaction };
function assertPrivateBinding() {
  assert.equal(process.env.NODE_ENV, "test");
  assert(typeof pool.options.connectionString === "string" &&
    /^postgresql:\/\/qualification@127\.0\.0\.1:\d+\/phase4n_qualification$/.test(pool.options.connectionString),
    "private relay binding required");
}
export function createQualificationApp() {
  assertPrivateBinding();
  assert(process.env.PHASE1_TEST_AUTH_SECRET, "existing signed test-auth path required");
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    const permitted = req.method === "POST" && (
      ["/sync/mutate", "/sync/clear", "/ride/state", "/motorcycles"].includes(req.path)
      || /^\/motorcycles\/[^/]+\/rides$/.test(req.path));
    if (!permitted) { res.status(404).json({ error: "Outside five-callback fixture scope" }); return; }
    next();
  });
  app.use(sync, ride, garage);
  // No listen(), request, fault, seed or campaign on construction.
  return app;
}
export function signedTestHeaders(ownerId: string, disposableTestSecret: string) {
  assert(ownerId.startsWith("qualification-") && disposableTestSecret);
  return { "x-phase1-test-user": ownerId,
    "x-phase1-test-signature": createHmac("sha256", disposableTestSecret).update(ownerId).digest("hex") };
}
export function receiptIdentity(callback: string, ownerId: string, body: Record<string, unknown>, motorcycleId?: string) {
  assert(["sync-mutate", "sync-clear", "raw-ride", "motorcycle-create", "legacy-ride-create"].includes(callback));
  const optional = callback === "motorcycle-create" || callback === "legacy-ride-create";
  if (optional && !body.operationId) return { ownerId, receiptId: null, requestHash: null };
  assert(typeof body.operationId === "string" && body.operationId);
  const receiptId = callback === "motorcycle-create" ? `motorcycle-create:${body.operationId}`
    : callback === "legacy-ride-create" ? `ride-create:${body.operationId}` : body.operationId;
  if (callback === "legacy-ride-create") assert(motorcycleId);
  const hashInput = callback === "motorcycle-create" ? { kind: "motorcycle-create", body }
    : callback === "legacy-ride-create" ? { kind: "ride-create", motorcycleId, body } : body;
  return { ownerId, receiptId, requestHash: requestHash(hashInput) };
}
// Setup-only seed: actual INSERT, never upsert/recreation of old authority.
// Motorcycles/domain setup must use actual approved routes or reviewed existing
// schema fixtures; this helper does not manufacture verified evidence/components.
export async function seedNewOwners(owners: { id: string; email: string }[]) {
  assertPrivateBinding();
  assert(owners.length > 0);
  for (const owner of owners) {
    assert(owner.id.startsWith("qualification-"));
    assert(owner.email.endsWith("@example.invalid"));
  }
  return db.insert(schema.usersTable).values(owners).returning();
}
