import { desc, eq } from "drizzle-orm";
import { hasDeletionRequest } from "./accountDeletion";

export const SCANNER_PURPOSE = "smart_scanner_external_ai_processing";
export const SCANNER_DISCLOSURE_VERSION = "2026-10-25.1";
export const SCANNER_DISCLOSURE = "Smart Scanner sends your selected receipt image and its contents through RAHAL and private storage to OpenAI to extract service details for your request. Images may contain personal information. This permission is only for receipt extraction, not model training, product improvement, analytics, or other AI features. OpenAI processing and retention are subject to its service terms; no zero-retention guarantee is made. You can refuse and enter service details manually, or withdraw here before future requests. Withdrawal cannot recall data already sent.";
export type ScannerDecision = "GRANTED" | "DENIED" | "WITHDRAWN";

export class ScannerConsentRequired extends Error {
  readonly status = 403;
  readonly code = "SMART_SCANNER_CONSENT_REQUIRED";
  constructor() { super("Current Smart Scanner permission is required"); }
}

// All decisions, upload-ticket admission and provider dispatch use the same
// account row lock, including the no-prior-decision case. No client identity or
// local grant is authority. Locks are held until the supplied operation finishes.
async function lockAccount(tx: any, t: any, userId: string) {
  const rows = await tx.select({ id: t.usersTable.id }).from(t.usersTable)
    .where(eq(t.usersTable.id, userId)).for("no key update").limit(1);
  if (!rows.length) throw Object.assign(new Error("Account bootstrap required"), {
    status: 409, code: "ACCOUNT_BOOTSTRAP_REQUIRED",
  });
  if (await hasDeletionRequest(tx, userId)) throw new ScannerConsentRequired();
}

export async function scannerConsentStatus(tx: any, t: any, userId: string) {
  const [row] = await tx.select().from(t.scannerConsentDecisionsTable)
    .where(eq(t.scannerConsentDecisionsTable.userId, userId))
    .orderBy(desc(t.scannerConsentDecisionsTable.id)).limit(1);
  return {
    purpose: SCANNER_PURPOSE, requiredVersion: SCANNER_DISCLOSURE_VERSION,
    disclosure: SCANNER_DISCLOSURE, state: row?.state ?? "ABSENT",
    version: row?.version ?? null, decidedAt: row?.decidedAt ?? null,
    allowed: row?.state === "GRANTED" && row.version === SCANNER_DISCLOSURE_VERSION &&
      !(await hasDeletionRequest(tx, userId)),
  };
}

export async function assertScannerConsent(tx: any, t: any, userId: string) {
  await lockAccount(tx, t, userId);
  await checkScannerConsent(tx, t, userId);
}

/** Cheap admission check; never sufficient authority for a provider dispatch.
 * Allows an existing in-flight idempotency receipt to be read without waiting
 * for the provider's account lock. Dispatch always uses withScannerConsent.
 */
export async function checkScannerConsent(tx: any, t: any, userId: string) {
  if (!(await scannerConsentStatus(tx, t, userId)).allowed) throw new ScannerConsentRequired();
}

export async function saveScannerDecision(tx: any, t: any, userId: string, state: ScannerDecision) {
  await lockAccount(tx, t, userId);
  await tx.insert(t.scannerConsentDecisionsTable).values({
    userId, purpose: SCANNER_PURPOSE, version: SCANNER_DISCLOSURE_VERSION, state,
  });
  return scannerConsentStatus(tx, t, userId);
}

/** Recheck at dispatch, not only before upload/reservation. No queue or retry.
 * Withdrawal waits for admitted in-flight work; it cannot recall an already
 * sent image. After withdrawal acknowledges, subsequent dispatches fail closed.
 */
export async function withScannerConsent<T>(
  t: any, userId: string, operation: () => Promise<T>,
): Promise<T> {
  return t.db.transaction(async (tx: any) => {
    await assertScannerConsent(tx, t, userId);
    return operation();
  }, { isolationLevel: "read committed" });
}
