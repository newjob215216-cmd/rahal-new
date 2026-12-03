import { and, eq, isNull, sql } from "drizzle-orm";
import { createHash, randomUUID } from "node:crypto";
import OpenAI from "openai";
import { imageSize } from "image-size";
import { Router, type IRouter, type Request, type Response } from "express";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { commitCredits, refundCredits, reserveCredits } from "../lib/aiCredits";
import { GarageLockedError, lockGarageOwner } from "../lib/garageAccess";
import { proposalEpoch, resolveScannerAccess } from "../lib/scannerAccess";
import { assertMaintenanceEvidence, assertMonotonicMaintenanceMileage, insertAuthoritativeMaintenanceRecord } from "../lib/maintenanceCommand";
import { ObjectStorageService, PRIVATE_OBJECT_PATH_PATTERN } from "../lib/objectStorage";
import { cleanupObject } from "./storage";
import { recordAuditEvent, recordSyncChange } from "../lib/syncPrimitives";
import { parseReceiptOcr, type ReceiptOcr } from "../lib/receiptOcr";
import { hasForbiddenEvidenceAuthorityInput, withEvidenceAuthority } from "../lib/evidenceAuthority";
import { rejectOdometerAuthorityInput } from "../lib/odometerAuthority";
import { checkScannerConsent, withScannerConsent, ScannerConsentRequired } from "../lib/scannerConsent";
import { assertDeletionWriteAllowed } from "../lib/accountDeletionState";

const router: IRouter = Router();
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
const OCR_OPERATION = "RECEIPT_OCR";
const EXPIRY_MS = 15 * 60 * 1000;
const supported = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_PIXELS = 25_000_000;
let testExtractor: ((buffer: Buffer, mime: string) => Promise<ReceiptOcr>) | undefined;
export function setReceiptExtractorForTests(extractor?: typeof testExtractor) {
  if (process.env.NODE_ENV !== "test") throw new Error("Test-only receipt provider");
  testExtractor = extractor;
}

function user(req: Request, res: Response) {
  const id = authenticatedUserId(req);
  if (!id) { res.status(401).json({ error: "Authentication required", code: "AUTHENTICATION_REQUIRED" }); return null; }
  return id;
}

async function extractReceipt(buffer: Buffer, mime: string): Promise<ReceiptOcr> {
  if (process.env.NODE_ENV === "test" && testExtractor) return testExtractor(buffer, mime);
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw Object.assign(new Error("Receipt OCR is not configured"), { code: "OCR_NOT_CONFIGURED" });
  const client = new OpenAI({ apiKey: key, maxRetries: 0, timeout: 30_000 });
  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    max_tokens: 900,
    messages: [{
      role: "user",
      content: [
        { type: "text", text: "Extract this motorcycle service receipt as JSON with exactly issuer, invoiceNumber, receiptDate (ISO date), total, currency, completedMileage (integer), and work. Do not guess missing values; use empty strings." },
        { type: "image_url", image_url: { url: `data:${mime};base64,${buffer.toString("base64")}`, detail: "low" } },
      ],
    }],
  });
  return parseReceiptOcr(JSON.parse(response.choices[0]?.message?.content ?? "{}"));
}

export function validateReceiptImage(buffer: Buffer, mime: string) {
  const signature = mime === "image/jpeg"
    ? buffer[0] === 0xff && buffer[1] === 0xd8
    : mime === "image/png"
      ? buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : buffer.subarray(0, 4).toString() === "RIFF" && buffer.subarray(8, 12).toString() === "WEBP";
  if (!signature) throw Object.assign(new Error("Receipt image content does not match its declared type"), { status: 415, code: "OCR_MEDIA_INVALID" });
  let dimensions: { width?: number; height?: number };
  try { dimensions = imageSize(buffer); } catch {
    throw Object.assign(new Error("Receipt image dimensions could not be decoded"), { status: 415, code: "OCR_IMAGE_MALFORMED" });
  }
  const width = Number(dimensions.width);
  const height = Number(dimensions.height);
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 || width * height > MAX_PIXELS) {
    throw Object.assign(new Error("Receipt image dimensions exceed the supported safety limit"), { status: 413, code: "OCR_IMAGE_DIMENSIONS_UNSUPPORTED" });
  }
}

async function loadAuthorizedObject(tx: any, t: any, ownerId: string, motorcycleId: string, path: string) {
  if (!PRIVATE_OBJECT_PATH_PATTERN.test(path)) return null;
  const bike = (await tx.select({ id: t.motorcyclesTable.id, revision: t.motorcyclesTable.revision, mileage: t.motorcyclesTable.currentMileage })
    .from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.id, motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt))).limit(1))[0];
  if (!bike) return null;
  const claim = (await tx.select().from(t.uploadClaimsTable).where(and(
    eq(t.uploadClaimsTable.ownerId, ownerId), eq(t.uploadClaimsTable.motorcycleId, motorcycleId), eq(t.uploadClaimsTable.objectPath, path),
  )).limit(1))[0];
  // Generic and legacy direct-upload claims (including attached legacy media)
  // are not proof of server-controlled scanner acceptance.
  if (!claim || claim.purpose !== "smart_scanner_external_ai_processing" ||
      claim.status !== "COMPLETED" || !claim.completedAt ||
      claim.consumedAt || new Date(claim.expiresAt) <= new Date()) return null;
  return { bike, claim };
}

router.post("/ai/media/image", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  if (hasForbiddenEvidenceAuthorityInput(req.body)) { res.status(403).json({ error: "Owner commands cannot assign evidence authority", code: "EVIDENCE_AUTHORITY_FORBIDDEN" }); return; }
  if (rejectOdometerAuthorityInput(req.body, res)) return;
  const motorcycleId = typeof req.body?.motorcycleId === "string" ? req.body.motorcycleId : "";
  const objectPath = typeof req.body?.objectPath === "string" ? req.body.objectPath : "";
  const requestId = typeof req.body?.requestId === "string" ? req.body.requestId.trim() : "";
  if (!motorcycleId || !objectPath || !requestId) { res.status(400).json({ error: "motorcycleId, objectPath and requestId are required", code: "INVALID_REQUEST" }); return; }
  const t: any = await import("@workspace/db");
  const requestHash = createHash("sha256").update(JSON.stringify({ motorcycleId, objectPath, kind: "receipt" })).digest("hex");
  let proposal: any;
  let claimConsumed = false;
  let reservationId = "";
  try {
    const phase = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      const access = await resolveScannerAccess(tx, t, ownerId, motorcycleId);
      await checkScannerConsent(tx, t, ownerId);
      const existing = (await tx.select().from(t.aiReceiptProposalsTable).where(and(eq(t.aiReceiptProposalsTable.userId, ownerId), eq(t.aiReceiptProposalsTable.requestId, requestId))).limit(1))[0];
      if (existing) {
        await resolveScannerAccess(tx, t, ownerId, motorcycleId, proposalEpoch(existing));
        if (existing.requestHash !== requestHash || existing.motorcycleId !== motorcycleId || existing.objectPath !== objectPath) throw Object.assign(new Error("Idempotency key was reused"), { status: 409, code: "IDEMPOTENCY_KEY_REUSED" });
        return { existing };
      }
      const auth = await loadAuthorizedObject(tx, t, ownerId, motorcycleId, objectPath);
      if (!auth) throw Object.assign(new Error("Private object not found"), { status: 404, code: "PRIVATE_OBJECT_NOT_FOUND" });
      if (auth.claim) {
        const consumed = await tx.update(t.uploadClaimsTable).set({ consumedAt: new Date() })
          .where(and(eq(t.uploadClaimsTable.id, auth.claim.id), isNull(t.uploadClaimsTable.consumedAt))).returning({ id: t.uploadClaimsTable.id });
        if (!consumed.length) throw Object.assign(new Error("Upload claim has expired or was already consumed"), { status: 409, code: "UPLOAD_CLAIM_UNAVAILABLE" });
        claimConsumed = true;
      }
      const reservation = await reserveCredits(tx, t, { userId: ownerId, requestId, requestHash, operation: OCR_OPERATION, motorcycleId });
      if (reservation.duplicate) {
        const prior = (await tx.select().from(t.aiReceiptProposalsTable).where(eq(t.aiReceiptProposalsTable.creditOperationId, reservation.operation.id)).limit(1))[0];
        if (prior) return { existing: prior };
      }
      const created = (await tx.insert(t.aiReceiptProposalsTable).values({
        id: randomUUID(), userId: ownerId, motorcycleId, requestId, requestHash, objectPath,
        expectedRevision: Number(auth.bike.revision), creditOperationId: reservation.operation.id,
        status: "PROCESSING", ocrData: { ownershipEpoch: access.epochId }, expiresAt: new Date(Date.now() + EXPIRY_MS),
      }).returning())[0];
      return { created, identity: auth.claim };
    });
    if (phase.existing) {
      res.status(200).json({ proposal: withEvidenceAuthority(phase.existing, "receipt_proposal"), creditCost: 5, status: phase.existing.status });
      return;
    }
    proposal = phase.created;
    reservationId = proposal.creditOperationId;
    await t.db.transaction((tx: any) =>
      resolveScannerAccess(tx, t, ownerId, motorcycleId, proposalEpoch(proposal)));
    const { bytes: buffer, mime } = await new ObjectStorageService().readScannerObject(objectPath, phase.identity);
    validateReceiptImage(buffer, mime);
    const ocr = await withScannerConsent(t, ownerId, async () => {
      try { return await extractReceipt(buffer, mime); }
      catch {
        // Provider exceptions can contain echoed request bodies/media. Never
        // forward their messages, status or arbitrary codes to logs/clients.
        throw Object.assign(new Error("Receipt extraction unavailable"), {
          status: 503, code: "OCR_PROVIDER_FAILED",
        });
      }
    });
    const finalized = await t.db.transaction(async (tx: any) => {
      await resolveScannerAccess(tx, t, ownerId, motorcycleId, proposalEpoch(proposal));
      await assertDeletionWriteAllowed(tx, ownerId);
      const current = (await tx.select().from(t.aiReceiptProposalsTable).where(and(eq(t.aiReceiptProposalsTable.id, proposal.id), eq(t.aiReceiptProposalsTable.status, "PROCESSING"))).for("update").limit(1))[0];
      if (!current || new Date(current.expiresAt) <= new Date()) throw Object.assign(new Error("Proposal expired"), { status: 409, code: "PROPOSAL_EXPIRED" });
      return (await tx.update(t.aiReceiptProposalsTable).set({ status: "PENDING", ocrData: {
        ...ocr, ownershipEpoch: proposalEpoch(proposal),
        sourceContentSha256: createHash("sha256").update(buffer).digest("hex"),
        artifactAuthenticity: "NOT_ESTABLISHED",
      }, updatedAt: new Date() }).where(eq(t.aiReceiptProposalsTable.id, proposal.id)).returning())[0];
    });
    if (claimConsumed) await cleanupObject(objectPath).catch(() => undefined);
    res.status(201).json({ proposal: withEvidenceAuthority(finalized, "receipt_proposal"), creditCost: 5, status: finalized.status });
  } catch (error: any) {
    if (proposal && reservationId) {
      await t.db.transaction(async (tx: any) => {
        await lockGarageOwner(tx, t, ownerId);
        const current = (await tx.select().from(t.aiReceiptProposalsTable).where(and(eq(t.aiReceiptProposalsTable.id, proposal.id), eq(t.aiReceiptProposalsTable.status, "PROCESSING"))).for("update").limit(1))[0];
        if (current) {
          await refundCredits(tx, t, ownerId, reservationId, error?.code ?? "OCR_PROVIDER_FAILED");
          await tx.update(t.aiReceiptProposalsTable).set({ status: "FAILED", updatedAt: new Date(), ocrData: { errorCode: error?.code ?? "OCR_PROVIDER_FAILED" } }).where(eq(t.aiReceiptProposalsTable.id, proposal.id));
        }
      }).catch((refundError: any) => req.log?.error({ code: refundError?.code ?? "OCR_REFUND_FAILED" }, "Receipt OCR refund failed"));
      if (claimConsumed) await cleanupObject(objectPath).catch(() => undefined);
    }
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error instanceof ScannerConsentRequired) { res.status(403).json({ error: error.message, code: error.code }); return; }
    if (error?.status && error?.code) { res.status(error.status).json({ error: error.message, code: error.code }); return; }
    req.log?.error({ code: error?.code ?? "OCR_FAILED" }, "Receipt OCR failed");
    res.status(503).json({ error: "Receipt OCR is temporarily unavailable", code: error?.code ?? "OCR_PROVIDER_FAILED" });
  }
});

router.get("/ai/receipt-proposals/:id", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  try {
    const t = await import("@workspace/db");
    const proposal = await t.db.transaction(async (tx) => {
      await lockGarageOwner(tx, t, ownerId);
      const row = (await tx.select().from(t.aiReceiptProposalsTable).where(and(
        eq(t.aiReceiptProposalsTable.id, req.params.id), eq(t.aiReceiptProposalsTable.userId, ownerId),
      )).limit(1))[0];
      if (!row) throw Object.assign(new Error("Proposal not found"), { status: 404, code: "PROPOSAL_NOT_FOUND" });
      await resolveScannerAccess(tx, t, ownerId, row.motorcycleId, proposalEpoch(row));
      return row;
    });
    res.json({ proposal: withEvidenceAuthority(proposal, "receipt_proposal") });
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ code: error.code, error: error.message }); return; }
    res.status(error?.status ?? 503).json({ code: error?.code ?? "PROPOSAL_UNAVAILABLE", error: "Proposal unavailable" });
  }
});

router.post("/ai/receipt-proposals/:id/cancel", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  if (hasForbiddenEvidenceAuthorityInput(req.body)) { res.status(403).json({ error: "Owner commands cannot assign evidence authority", code: "EVIDENCE_AUTHORITY_FORBIDDEN" }); return; }
  if (rejectOdometerAuthorityInput(req.body, res)) return;
  const t: any = await import("@workspace/db");
  try {
    const result = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      const proposal = (await tx.select().from(t.aiReceiptProposalsTable).where(and(eq(t.aiReceiptProposalsTable.id, req.params.id), eq(t.aiReceiptProposalsTable.userId, ownerId))).for("update").limit(1))[0];
      if (!proposal) throw Object.assign(new Error("Proposal not found"), { status: 404, code: "PROPOSAL_NOT_FOUND" });
      await resolveScannerAccess(tx, t, ownerId, proposal.motorcycleId, proposalEpoch(proposal));
      if (proposal.status === "CANCELLED" || proposal.status === "EXPIRED" || proposal.status === "FAILED") return proposal;
      if (proposal.status === "PROCESSING") throw Object.assign(new Error("Receipt OCR is still processing"), { status: 409, code: "PROPOSAL_PROCESSING" });
      if (proposal.status === "COMMITTED") throw Object.assign(new Error("Proposal is already committed"), { status: 409, code: "PROPOSAL_ALREADY_COMMITTED" });
      await refundCredits(tx, t, ownerId, proposal.creditOperationId, "OCR_CANCELLED");
      return (await tx.update(t.aiReceiptProposalsTable).set({ status: "CANCELLED", updatedAt: new Date() }).where(eq(t.aiReceiptProposalsTable.id, proposal.id)).returning())[0];
    });
    if (result.status === "EXPIRED" || result.status === "FAILED") { res.status(409).json({ error: "Proposal is no longer available", code: "PROPOSAL_EXPIRED" }); return; }
    res.json({ proposal: withEvidenceAuthority(result, "receipt_proposal"), refunded: true });
  } catch (error: any) { if (error instanceof GarageLockedError) res.status(423).json({ error: error.message, code: error.code }); else if (error?.status) res.status(error.status).json({ error: error.message, code: error.code }); else res.status(503).json({ error: "Unable to cancel receipt proposal" }); }
});

router.post("/ai/receipt-proposals/:id/commit", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  if (hasForbiddenEvidenceAuthorityInput(req.body)) { res.status(403).json({ error: "Owner commands cannot assign evidence authority", code: "EVIDENCE_AUTHORITY_FORBIDDEN" }); return; }
  if (rejectOdometerAuthorityInput(req.body, res)) return;
  const t: any = await import("@workspace/db");
  try {
    const result = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      const proposal = (await tx.select().from(t.aiReceiptProposalsTable).where(and(eq(t.aiReceiptProposalsTable.id, req.params.id), eq(t.aiReceiptProposalsTable.userId, ownerId))).for("update").limit(1))[0];
      if (!proposal) throw Object.assign(new Error("Proposal not found"), { status: 404, code: "PROPOSAL_NOT_FOUND" });
      await resolveScannerAccess(tx, t, ownerId, proposal.motorcycleId, proposalEpoch(proposal));
      if (proposal.status === "COMMITTED") return { proposal, idempotent: true };
      if (proposal.status !== "PENDING" || new Date(proposal.expiresAt) <= new Date()) {
        if (proposal.status === "PENDING") {
          await refundCredits(tx, t, ownerId, proposal.creditOperationId, "OCR_EXPIRED");
          return { proposal: (await tx.update(t.aiReceiptProposalsTable).set({ status: "EXPIRED", updatedAt: new Date() }).where(eq(t.aiReceiptProposalsTable.id, proposal.id)).returning())[0], expired: true, idempotent: false };
        }
        throw Object.assign(new Error("Proposal expired or is no longer available"), { status: 409, code: "PROPOSAL_EXPIRED" });
      }
      const bike = (await tx.execute(sql`select * from motorcycles where id=${proposal.motorcycleId} and owner_id=${ownerId} for update`)).rows[0];
      if (!bike) throw Object.assign(new Error("Motorcycle not found"), { status: 404, code: "MOTORCYCLE_NOT_FOUND" });
      if (Number(bike.revision) !== Number(proposal.expectedRevision)) throw Object.assign(new Error("Motorcycle changed since OCR"), { status: 409, code: "STALE_MOTORCYCLE_STATE" });
      const ocr = proposal.ocrData as ReceiptOcr;
      const evidence = assertMaintenanceEvidence({ evidenceTier: "VERIFIED_OCR", receiptDate: new Date(ocr.receiptDate), invoiceIssuer: ocr.issuer, invoiceNumber: ocr.invoiceNumber, invoiceTotal: ocr.total, invoiceCurrency: ocr.currency });
      await assertMonotonicMaintenanceMileage(tx, bike.id, ocr.completedMileage, Number(bike.current_mileage));
      const record = await insertAuthoritativeMaintenanceRecord(tx, t, { motorcycleId: bike.id, completedMileage: ocr.completedMileage, completedAt: evidence.receiptDate ?? new Date(), performedWork: ocr.work, evidenceTier: "VERIFIED_OCR", provenance: "SELF_REPORTED", receiptDate: evidence.receiptDate, invoiceFingerprint: evidence.invoiceFingerprint, ocrEvidence: { ...ocr, ownerConfirmed: true, artifactAuthenticity: "NOT_ESTABLISHED", workshopVerification: "NOT_ESTABLISHED" }, completionOperationId: `receipt:${proposal.id}` });
      await recordSyncChange(tx, t, { ownerId, entityType: "maintenance-record", entityId: record.id, revision: 1, payload: record });
      await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: bike.id, action: "maintenance.ocr_completed", entityType: "maintenance-record", entityId: record.id, after: { evidenceTier: "VERIFIED_OCR" } });
      await commitCredits(tx, t, ownerId, proposal.creditOperationId, { proposalId: proposal.id, recordId: record.id });
      const updated = (await tx.update(t.aiReceiptProposalsTable).set({ status: "COMMITTED", updatedAt: new Date() }).where(eq(t.aiReceiptProposalsTable.id, proposal.id)).returning())[0];
      return { proposal: updated, record, idempotent: false };
    });
    if (result.expired) { res.status(409).json({ error: "Proposal expired or is no longer available", code: "PROPOSAL_EXPIRED" }); return; }
    res.status(result.idempotent ? 200 : 201).json({
      ...result, proposal: withEvidenceAuthority(result.proposal, "receipt_proposal"),
      ...(result.record ? { record: withEvidenceAuthority(result.record, "maintenance_record") } : {}),
    });
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error?.status) { res.status(error.status).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "23505" && error?.constraint?.includes("invoice_fingerprint")) { res.status(409).json({ error: "Invoice already used", code: "INVOICE_ALREADY_USED" }); return; }
    req.log?.error({ code: error?.code ?? "OCR_COMMIT_FAILED" }, "Receipt proposal commit failed");
    res.status(503).json({ error: "Unable to commit receipt proposal", code: "OCR_COMMIT_FAILED" });
  }
});

export default router;