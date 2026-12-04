import { Router, type IRouter } from "express";
import { and, eq, isNull, sql } from "drizzle-orm";
import { Readable } from "node:stream";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import { randomUUID } from "node:crypto";
import { isPrivateObjectPath, ObjectStorageService, PRIVATE_UPLOAD_CONTENT_TYPES, PRIVATE_UPLOAD_MAX_BYTES } from "../lib/objectStorage";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { lockGarageOwner, resolveAccessibleMotorcycle } from "../lib/garageAccess";
import { enqueuePrivateObjectCleanup } from "../lib/privateObjectCleanup";

const router: IRouter = Router();
const storage = new ObjectStorageService();
const allowed = PRIVATE_UPLOAD_CONTENT_TYPES;
const maxBytes = PRIVATE_UPLOAD_MAX_BYTES;
const owner = (req: any, res: any) => { const id = authenticatedUserId(req); if (!id) { res.status(401).json({ error: "Authentication required" }); return null; } return id; };

router.post("/storage/uploads/request-url", async (req, res) => {
  const userId = owner(req, res); if (!userId) return;
  const { motorcycleId, name, size, contentType } = req.body ?? {};
  if (typeof motorcycleId !== "string" || typeof name !== "string" || !Number.isInteger(size) || size < 1 || size > maxBytes || !allowed.has(contentType)) { res.status(400).json({ error: "Invalid motorcycle, MIME type, or file size" }); return; }
  try {
    const { db, uploadClaimsTable } = await import("@workspace/db");
    const ticket = await db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, await import("@workspace/db"), userId, true);
      const t = await import("@workspace/db");
      if (!await resolveAccessibleMotorcycle(tx, t, userId, motorcycleId)) { res.status(404).json({ error: "Not found" }); return null; }
      const uploaded = await storage.uploadUrl();
      const expiresAt = new Date(Date.now() + 900_000);
       await tx.insert(uploadClaimsTable).values({ id: randomUUID(), ownerId: userId, motorcycleId, objectPath: uploaded.objectPath, mimeType: contentType, declaredName: name.slice(0, 255), declaredSize: size, expiresAt });
      return { ...uploaded, expiresAt: expiresAt.toISOString() };
    });
    if (!ticket) return;
    res.json({ ...ticket, metadata: { name, size, contentType } });
  } catch (error: any) {
    if (error?.code === "GARAGE_MOTORCYCLE_LOCKED" || error?.code === "ACCOUNT_DELETION_PENDING") {
      res.status(423).json({ error: error.message, code: error.code }); return;
    }
    req.log?.error({ code: "STORAGE_TICKET_FAILED" }, "Storage URL request failed");
    res.status(503).json({ error: "Storage unavailable" }); return;
  }
});

router.post("/storage/uploads/complete", async (req, res) => {
  const userId = owner(req, res); if (!userId) return;
  const claimId = typeof req.body?.claimId === "string" ? req.body.claimId : null;
  const objectPath = typeof req.body?.objectPath === "string" ? req.body.objectPath : null;
  if (!claimId && !objectPath) { res.status(400).json({ error: "claimId or objectPath is required" }); return; }
  try {
    const { db, uploadClaimsTable } = await import("@workspace/db");
    const result = await db.transaction(async (tx: any) => {
      const t = await import("@workspace/db");
      await lockGarageOwner(tx, t, userId, true);
      const claim = (await tx.select().from(uploadClaimsTable).where(and(
        eq(uploadClaimsTable.ownerId, userId),
        claimId ? eq(uploadClaimsTable.id, claimId) : eq(uploadClaimsTable.objectPath, objectPath!),
      )).limit(1))[0];
      if (claim?.purpose !== "generic_private_upload") {
        throw Object.assign(new Error("Scanner claims require authenticated media acceptance"), { code: "UPLOAD_CLAIM_INVALID" });
      }
      // A completion response can be lost after commit. Return the saved
      // receipt instead of requiring a second upload for that same object.
      if (claim?.status === "COMPLETED" && !claim.consumedAt && claim.completedAt) return claim;
      if (!claim || claim.consumedAt || claim.status !== "PENDING" || claim.expiresAt <= new Date()) {
        throw Object.assign(new Error("Upload claim is expired, incomplete, consumed, or unauthorized"), { code: "UPLOAD_CLAIM_INVALID" });
      }
      if (!isPrivateObjectPath(claim.objectPath)) throw Object.assign(new Error("Invalid private object path"), { code: "UPLOAD_CLAIM_INVALID" });
      const file = await storage.file(claim.objectPath);
      const [metadata] = await file.getMetadata();
      const actualSize = Number(metadata.size);
      const detectedMimeType = String(metadata.contentType || "");
      if (!Number.isSafeInteger(actualSize) || actualSize < 1 || actualSize > maxBytes || actualSize !== Number(claim.declaredSize) || detectedMimeType !== claim.mimeType || !allowed.has(detectedMimeType)) {
        throw Object.assign(new Error("Uploaded object metadata does not match the upload claim"), { code: "UPLOAD_METADATA_MISMATCH" });
      }
      // Never publish the path exposed by a still-valid signed PUT. Pin the
      // observed generation into a new server-only create-only destination.
      const sealed = await storage.seal(claim.objectPath, String(metadata.generation ?? ""));
      if (sealed.objectPath !== claim.objectPath) await enqueuePrivateObjectCleanup(tx, [claim.objectPath], {
        ownerScope:userId, objectType:"UPLOAD_STAGING", reason:"SEALED_UPLOAD",
        nextRetryAt: new Date(Math.max(new Date(claim.expiresAt).getTime(), Date.now()+900_000)),
      });
      const completedAt = new Date();
      return (await tx.update(uploadClaimsTable).set({ objectPath: sealed.objectPath, status: "COMPLETED", completedAt, actualSize, detectedMimeType, providerGeneration: sealed.generation }).where(and(eq(uploadClaimsTable.id, claim.id), eq(uploadClaimsTable.status, "PENDING"), isNull(uploadClaimsTable.consumedAt))).returning())[0];
    });
    res.json({ claimId: result.id, objectPath: result.objectPath, status: result.status, completedAt: result.completedAt });
  } catch (error: any) {
    if (error?.code === "ACCOUNT_DELETION_PENDING") {
      res.status(423).json({ error: error.message, code: error.code }); return;
    }
    if (error?.code === "UPLOAD_METADATA_MISMATCH" || error?.code === "UPLOAD_CLAIM_INVALID") { res.status(409).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "GARAGE_MOTORCYCLE_LOCKED") { res.status(423).json({ error: error.message, code: error.code }); return; }
    req.log?.error({ error, userId }, "Upload completion failed"); res.status(503).json({ error: "Storage unavailable" });
  }
});

router.get("/storage/objects/*path", async (req, res) => {
  const userId = owner(req, res); if (!userId) return;
  const raw = req.params.path; const objectPath = `/objects/${Array.isArray(raw) ? raw.join("/") : raw}`;
  try {
    const { db, documentsTable, motorcyclesTable, motorcycleAssetsTable, maintenanceRecordsTable, partsTable } = await import("@workspace/db");
    const attachment = await db.transaction(async (tx: any) => {
      const t = await import("@workspace/db");
      await lockGarageOwner(tx, t, userId);
      const docs = await tx.select({ motorcycleId: documentsTable.motorcycleId }).from(documentsTable).innerJoin(motorcyclesTable, eq(documentsTable.motorcycleId, motorcyclesTable.id)).where(and(eq(motorcyclesTable.ownerId, userId), eq(documentsTable.storageKey, objectPath))).limit(1);
      const receipts = await tx.select({ motorcycleId: maintenanceRecordsTable.motorcycleId }).from(maintenanceRecordsTable).innerJoin(motorcyclesTable, eq(maintenanceRecordsTable.motorcycleId, motorcyclesTable.id)).where(and(eq(motorcyclesTable.ownerId, userId), eq(maintenanceRecordsTable.receiptUrl, objectPath))).limit(1);
      const photos = await tx.select({ motorcycleId: partsTable.motorcycleId }).from(partsTable).innerJoin(motorcyclesTable, eq(partsTable.motorcycleId, motorcyclesTable.id)).where(and(eq(motorcyclesTable.ownerId, userId), eq(partsTable.photoUrl, objectPath))).limit(1);
      const primaryAssets = await tx.select({ motorcycleId: motorcycleAssetsTable.motorcycleId })
        .from(motorcycleAssetsTable).innerJoin(motorcyclesTable, eq(motorcycleAssetsTable.motorcycleId, motorcyclesTable.id))
        .where(and(eq(motorcyclesTable.ownerId, userId), eq(motorcycleAssetsTable.objectPath, objectPath),
          eq(motorcycleAssetsTable.kind, "PHOTO"), eq(motorcycleAssetsTable.isPrimary, true), eq(motorcycleAssetsTable.status, "ACTIVE"))).limit(1);
      const bikeImages = await tx.select({ motorcycleId: motorcyclesTable.id }).from(motorcyclesTable).where(and(eq(motorcyclesTable.ownerId, userId), eq(motorcyclesTable.imageUrl, objectPath))).limit(1);
      // image_url is a legacy compatibility reference, not a second photo
      // authority. Once an active primary asset exists, a stale mirror must
      // not grant access to the replaced or removed private object.
      const legacyImage = bikeImages[0] && !(await tx.select({ id: motorcycleAssetsTable.id })
        .from(motorcycleAssetsTable)
        .where(and(eq(motorcycleAssetsTable.motorcycleId, bikeImages[0].motorcycleId),
          eq(motorcycleAssetsTable.kind, "PHOTO"), eq(motorcycleAssetsTable.isPrimary, true),
          eq(motorcycleAssetsTable.status, "ACTIVE"))).limit(1)).length
        ? bikeImages[0] : null;
      const motorcycleId = docs[0]?.motorcycleId ?? receipts[0]?.motorcycleId ?? photos[0]?.motorcycleId ??
        primaryAssets[0]?.motorcycleId ?? legacyImage?.motorcycleId;
      if (!motorcycleId || !await resolveAccessibleMotorcycle(tx, t, userId, motorcycleId)) return false;
      const claim = (await tx.select({generation:t.uploadClaimsTable.providerGeneration}).from(t.uploadClaimsTable)
        .where(eq(t.uploadClaimsTable.objectPath,objectPath)).limit(1))[0];
      return { generation:claim?.generation };
    });
    if (!attachment) { res.status(404).json({ error: "Not found" }); return; }
    // Authorization is evaluated before this check so locked motorcycles
    // retain their fail-closed response, but malformed/traversal references
    // can never reach the provider.
    if (!isPrivateObjectPath(objectPath)) { res.status(404).json({ error: "Not found" }); return; }
    const response = await storage.stream(await storage.file(objectPath,attachment.generation)); res.status(response.status); response.headers.forEach((value, key) => res.setHeader(key, value));
    if (response.body) Readable.fromWeb(response.body as unknown as NodeReadableStream<Uint8Array>).pipe(res); else res.end();
  } catch (error: any) { if (error?.code === "GARAGE_MOTORCYCLE_LOCKED") { res.status(423).json({ error: error.message, code: error.code }); return; } req.log?.error({ error, userId }, "Private object download failed"); res.status(404).json({ error: "Not found" }); return; }
});
export async function cleanupObject(path: string | null | undefined) {
  // Upload claims produced by this service always use the uploads namespace.
  // A stale/test claim for an already-invalid object path has no deletable
  // object; treating that cleanup as idempotently complete avoids turning a
  // successful credit refund into a misleading processing failure.
  if (!isPrivateObjectPath(path)) return;
  const t = await import("@workspace/db");
  await t.db.transaction(async tx => {
    const claims = await tx.select().from(t.uploadClaimsTable).where(eq(t.uploadClaimsTable.objectPath, path));
    // All supported claim consumers serialize on the original owner. Unknown
    // legacy paths cannot be safely garbage-collected without that identity.
    const jobs = await tx.execute<{owner_scope:string|null}>(sql`select owner_scope from private_object_cleanup_jobs where object_path=${path}`);
    if (!claims.length && !jobs.rows.length) throw new Error("Cleanup requires a tracked upload claim or cleanup job");
    const owners=[...new Set([...claims.map(claim => claim.ownerId),...jobs.rows.map(job=>job.owner_scope).filter((id):id is string=>!!id)])].sort();
    for (const ownerId of owners) {
      const existing = await tx.select({id:t.usersTable.id}).from(t.usersTable).where(eq(t.usersTable.id,ownerId)).limit(1);
      if (!existing.length) continue; // Deleted accounts cannot acquire new references.
      await lockGarageOwner(tx, t, ownerId);
    }
    const refs = await tx.execute(sql`select 1 where
      exists(select 1 from motorcycle_assets where object_path=${path} and status='ACTIVE')
      or exists(select 1 from motorcycle_documents where storage_key=${path})
      or exists(select 1 from maintenance_records where receipt_url=${path})
      or exists(select 1 from parts where photo_url=${path})
      or exists(select 1 from motorcycle_history_events where attachment_object_paths ? ${path})
      or exists(select 1 from motorcycles where image_url=${path})`);
    if (refs.rows.length) throw new Error("Cleanup deferred: object remains referenced");
    const live = await tx.select().from(t.uploadClaimsTable).where(eq(t.uploadClaimsTable.objectPath, path));
    if (live.some(claim => !claim.consumedAt && new Date(claim.expiresAt) > new Date())) {
      throw new Error("Cleanup deferred: upload claim remains usable");
    }
    await storage.delete(path);
  });
}
export default router;