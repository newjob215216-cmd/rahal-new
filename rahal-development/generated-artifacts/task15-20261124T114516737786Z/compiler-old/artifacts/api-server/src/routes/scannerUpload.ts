import { Router, type IRouter, type Request } from "express";
import { randomUUID, createHash } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { assertScannerConsent, SCANNER_PURPOSE, ScannerConsentRequired } from "../lib/scannerConsent";
import { resolveScannerAccess } from "../lib/scannerAccess";
import { lockGarageOwner } from "../lib/garageAccess";
import { ObjectStorageService } from "../lib/objectStorage";
import { enqueuePrivateObjectCleanup } from "../lib/privateObjectCleanup";
import { validateReceiptImage } from "./aiReceipt";

const router: IRouter = Router();
const storage = new ObjectStorageService();
const MAX = 5 * 1024 * 1024;
const TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export const SCANNER_UPLOAD_DEADLINE_MS = 30_000;
const failure = (status: number, code: string) => Object.assign(new Error(code), { status, code });
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Individual SQL waits/statements are bounded. The abort timer covers body/
// provider work, not pool acquisition or COMMIT/ROLLBACK transport settlement.
async function limits(tx: any) {
  await tx.execute(sql`set local lock_timeout = '5s'`);
  await tx.execute(sql`set local statement_timeout = '5s'`);
}
function sendError(res: any, error: unknown) {
  if (error instanceof ScannerConsentRequired) {
    res.status(403).json({ error: error.message, code: error.code }); return;
  }
  const e = error as { status?: number; code?: string };
  const safe = typeof e.code === "string" && /^SCANNER_UPLOAD_[A-Z_]+$/.test(e.code);
  res.status(safe ? e.status ?? 400 : 503).json({
    code: safe ? e.code : "SCANNER_UPLOAD_UNAVAILABLE",
    error: safe ? e.code : "Scanner upload was not completed",
  });
}

router.post("/storage/uploads/smart-scanner/request-url", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const owner = authenticatedUserId(req);
  if (!owner) { res.status(401).json({ code: "AUTHENTICATION_REQUIRED" }); return; }
  const { motorcycleId, name, size, contentType } = req.body ?? {};
  if (typeof motorcycleId !== "string" || typeof name !== "string" ||
      !Number.isSafeInteger(size) || size < 1 || size > MAX || !TYPES.has(contentType)) {
    res.status(400).json({ code: "SCANNER_UPLOAD_INVALID_METADATA" }); return;
  }
  try {
    const t = await import("@workspace/db");
    const ticket = await t.db.transaction(async tx => {
      await limits(tx);
      // Deletion takes sync-owner before account; never invert that order.
      await lockGarageOwner(tx, t, owner);
      await assertScannerConsent(tx, t, owner);
      await resolveScannerAccess(tx, t, owner, motorcycleId);
      const id = randomUUID();
      const objectPath = `/objects/uploads/${randomUUID()}`;
      const expiresAt = new Date(Date.now() + 900_000);
      await tx.insert(t.uploadClaimsTable).values({
        id, ownerId: owner, motorcycleId, objectPath, purpose: SCANNER_PURPOSE,
        mimeType: contentType, declaredName: name.slice(0, 255), declaredSize: size, expiresAt,
      });
      // Durable cleanup exists BEFORE any possible provider write, including a
      // process crash/uncertain provider response. It never retries the upload.
      await enqueuePrivateObjectCleanup(tx, [objectPath], {
        ownerScope: owner, objectType: "SCANNER_UPLOAD", reason: "SCANNER_UPLOAD_EXPIRY",
        nextRetryAt: new Date(expiresAt.getTime() + SCANNER_UPLOAD_DEADLINE_MS),
      });
      return { claimId: id, uploadPath: `/api/storage/uploads/smart-scanner/${id}`, expiresAt: expiresAt.toISOString() };
    }, { isolationLevel: "read committed" });
    res.json(ticket);
  } catch (error) { sendError(res, error); }
});

function readBody(req: Request, expected: number, signal: AbortSignal): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    const clean = () => {
      req.off("data", data); req.off("end", end); req.off("error", fail);
      req.off("aborted", aborted); signal.removeEventListener("abort", aborted);
    };
    const fail = (error: Error) => { clean(); req.pause(); reject(error); };
    const aborted = () => fail(failure(408, "SCANNER_UPLOAD_INTERRUPTED"));
    const data = (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX || size > expected) { fail(failure(413, "SCANNER_UPLOAD_TOO_LARGE")); return; }
      chunks.push(chunk);
    };
    const end = () => {
      clean();
      if (size !== expected) reject(failure(400, "SCANNER_UPLOAD_SIZE_MISMATCH"));
      else resolve(Buffer.concat(chunks, size));
    };
    if (signal.aborted || req.aborted) { aborted(); return; }
    req.on("data", data); req.once("end", end); req.once("error", fail); req.once("aborted", aborted);
    signal.addEventListener("abort", aborted, { once: true });
  });
}

router.put("/storage/uploads/smart-scanner/:claimId", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const owner = authenticatedUserId(req);
  if (!owner) { res.status(401).json({ code: "AUTHENTICATION_REQUIRED" }); return; }
  const id = String(req.params.claimId);
  if (!uuid.test(id)) { res.status(400).json({ code: "SCANNER_UPLOAD_INVALID_CLAIM" }); return; }
  const mime = (req.get("content-type") ?? "").toLowerCase();
  const declared = req.get("content-length");
  const size = declared && /^\d+$/.test(declared) ? Number(declared) : 0;
  if (!TYPES.has(mime)) { res.status(415).json({ code: "SCANNER_UPLOAD_MEDIA_TYPE" }); return; }
  if (!Number.isSafeInteger(size) || size < 1 || size > MAX) {
    res.status(413).json({ code: "SCANNER_UPLOAD_TOO_LARGE" }); return;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SCANNER_UPLOAD_DEADLINE_MS);
  const disconnect = () => { if (!res.writableFinished) controller.abort(); };
  res.once("close", disconnect);
  try {
    const t = await import("@workspace/db");
    // Durable one-shot consumption. On process death, interruption, rollback
    // or denial in the next transaction this claim stays terminal, not PENDING.
    const claim = await t.db.transaction(async tx => {
      await limits(tx);
      await lockGarageOwner(tx, t, owner);
      await assertScannerConsent(tx, t, owner);
      controller.signal.throwIfAborted();
      const row = (await tx.select().from(t.uploadClaimsTable).where(and(
        eq(t.uploadClaimsTable.id, id), eq(t.uploadClaimsTable.ownerId, owner),
        eq(t.uploadClaimsTable.purpose, SCANNER_PURPOSE),
      )).limit(1))[0];
      if (!row || row.status !== "PENDING" || row.consumedAt || row.expiresAt <= new Date() ||
          Number(row.declaredSize) !== size || row.mimeType !== mime) throw failure(409, "SCANNER_UPLOAD_INVALID_CLAIM");
      await resolveScannerAccess(tx, t, owner, row.motorcycleId);
      await tx.update(t.uploadClaimsTable).set({ status: "REJECTED", consumedAt: new Date() }).where(eq(t.uploadClaimsTable.id, id));
      return row;
    }, { isolationLevel: "read committed" });
    const write = await storage.prepareScannerWrite(controller.signal);
    const result = await t.db.transaction(async tx => {
      await limits(tx);
      await lockGarageOwner(tx, t, owner);
      await assertScannerConsent(tx, t, owner);
      controller.signal.throwIfAborted();
      await resolveScannerAccess(tx, t, owner, claim.motorcycleId);
      if (claim.expiresAt <= new Date()) throw failure(409, "SCANNER_UPLOAD_INVALID_CLAIM");
      const bytes = await readBody(req, size, controller.signal);
      try { validateReceiptImage(bytes, mime); }
      catch { throw failure(415, "SCANNER_UPLOAD_INVALID_IMAGE"); }
      controller.signal.throwIfAborted();
      const written = await write(claim.objectPath, bytes, mime, controller.signal);
      controller.signal.throwIfAborted();
      const [completed] = await tx.update(t.uploadClaimsTable).set({
        status: "COMPLETED", consumedAt: null, completedAt: new Date(), actualSize: bytes.length,
        detectedMimeType: mime, providerGeneration: written.generation,
        checksum: createHash("sha256").update(bytes).digest("hex"),
      }).where(and(eq(t.uploadClaimsTable.id, id), eq(t.uploadClaimsTable.status, "REJECTED"), isNull(t.uploadClaimsTable.completedAt))).returning();
      if (!completed) throw failure(409, "SCANNER_UPLOAD_INVALID_CLAIM");
      return { claimId: id, objectPath: completed.objectPath, status: completed.status, expiresAt: completed.expiresAt.toISOString() };
    }, { isolationLevel: "read committed" });
    res.status(201).json(result);
  } catch (error) {
    // No raw body, provider error, URL or token enters ordinary logs/responses.
    if (!res.destroyed) sendError(res, controller.signal.aborted ? failure(408, "SCANNER_UPLOAD_INTERRUPTED") : error);
  } finally {
    clearTimeout(timer); res.off("close", disconnect);
  }
});

export default router;
