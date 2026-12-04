import { createHmac, randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";

export type MaintenanceEvidenceTier = "VERIFIED_OCR" | "SELF_REPORTED";

export type MaintenanceEvidenceInput = {
  evidenceTier?: string;
  receiptDate?: Date | null;
  now?: Date;
  invoiceIssuer?: string;
  invoiceNumber?: string;
  invoiceTotal?: string;
  invoiceCurrency?: string;
};

function verificationSecret() {
  const secret = process.env.SESSION_SECRET ||
    (process.env.NODE_ENV === "test" ? process.env.PHASE1_TEST_AUTH_SECRET : undefined);
  if (!secret) {
    throw Object.assign(new Error("Invoice verification is not configured"), { code: "INVOICE_VERIFICATION_UNAVAILABLE" });
  }
  return secret;
}

export function createInvoiceFingerprint(input: {
  issuer: string;
  invoiceNumber: string;
  receiptDate: string;
  total: string;
  currency: string;
}) {
  const normalized = [input.issuer, input.invoiceNumber, input.receiptDate, input.total, input.currency]
    .map((value) => value.trim().toLocaleLowerCase().replace(/\s+/g, " "))
    .join("|");
  return createHmac("sha256", verificationSecret()).update(normalized).digest("hex");
}

export function assertMaintenanceEvidence(input: MaintenanceEvidenceInput): {
  evidenceTier: MaintenanceEvidenceTier;
  receiptDate: Date | null;
  invoiceFingerprint: string | null;
} {
  const evidenceTier = input.evidenceTier === "VERIFIED_OCR" ? "VERIFIED_OCR" : input.evidenceTier === "SELF_REPORTED" || input.evidenceTier == null ? "SELF_REPORTED" : null;
  if (!evidenceTier) throw Object.assign(new Error("Unsupported maintenance evidence tier"), { code: "INVALID_EVIDENCE_TIER" });
  const receiptDate = input.receiptDate ?? null;
  if (receiptDate && Number.isNaN(receiptDate.getTime())) {
    throw Object.assign(new Error("Receipt date is invalid"), { code: "INVALID_RECEIPT_DATE" });
  }
  if (evidenceTier === "SELF_REPORTED") return { evidenceTier, receiptDate, invoiceFingerprint: null };
  const now = input.now ?? new Date();
  const effectiveDate = receiptDate ?? now;
  const oldestAllowed = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
  if (effectiveDate > new Date(now.getTime() + 60_000) || effectiveDate < oldestAllowed) {
    throw Object.assign(new Error("Receipt must be dated within the last 14 days"), { code: "RECEIPT_DATE_OUT_OF_RANGE" });
  }
  return {
    evidenceTier,
    receiptDate,
    invoiceFingerprint: createInvoiceFingerprint({
      issuer: String(input.invoiceIssuer ?? ""),
      invoiceNumber: String(input.invoiceNumber ?? ""),
      receiptDate: effectiveDate.toISOString().slice(0, 10),
      total: String(input.invoiceTotal ?? ""),
      currency: String(input.invoiceCurrency ?? ""),
    }),
  };
}

export async function assertMonotonicMaintenanceMileage(
  tx: any,
  motorcycleId: string,
  completedMileage: number,
  currentMileage: number,
) {
  if (completedMileage > currentMileage) {
    throw Object.assign(new Error("Maintenance mileage exceeds motorcycle mileage"), { code: "INVALID_COMPLETION_MILEAGE" });
  }
  const greatest = (await tx.execute(sql`
    select coalesce(max(completed_mileage), 0) as mileage
    from maintenance_records where motorcycle_id = ${motorcycleId}
  `)).rows[0];
  if (completedMileage < Number(greatest?.mileage ?? 0)) {
    throw Object.assign(new Error("Maintenance mileage cannot decrease"), { code: "NON_MONOTONIC_MAINTENANCE_MILEAGE" });
  }
}

export async function insertAuthoritativeMaintenanceRecord(
  tx: any,
  tables: any,
  input: {
    motorcycleId: string;
    completedMileage: number;
    completedAt: Date;
    performedWork: string;
    evidenceTier: MaintenanceEvidenceTier;
    receiptDate?: Date | null;
    invoiceFingerprint?: string | null;
    ocrEvidence?: unknown;
    providerName?: string | null;
    notes?: string | null;
    partsUsed?: string[] | null;
    maintenanceRuleId?: string | null;
    maintenanceRuleKey?: string | null;
    maintenanceEventKey?: string | null;
    completionOperationId?: string | null;
    calculationMetadata?: unknown;
    workshopId?: string | null;
    provenance?: string;
  },
) {
  const record = (await tx.insert(tables.maintenanceRecordsTable).values({
    id: randomUUID(),
    motorcycleId: input.motorcycleId,
    completedMileage: input.completedMileage,
    completedAt: input.completedAt,
    verification: "owner_recorded",
    provenance: input.provenance ?? (input.evidenceTier === "VERIFIED_OCR" ? "DOCUMENT_VERIFIED" : "SELF_REPORTED"),
    workshopId: input.workshopId ?? null,
    providerName: input.providerName ?? null,
    partsUsed: input.partsUsed ?? null,
    notes: input.notes ?? null,
    maintenanceRuleId: input.maintenanceRuleId ?? null,
    maintenanceRuleKey: input.maintenanceRuleKey ?? null,
    maintenanceEventKey: input.maintenanceEventKey ?? null,
    performedWork: input.performedWork,
    completionOperationId: input.completionOperationId ?? null,
    calculationMetadata: input.calculationMetadata ?? null,
    evidenceTier: input.evidenceTier,
    receiptDate: input.receiptDate ?? null,
    invoiceFingerprint: input.invoiceFingerprint ?? null,
    ocrEvidence: input.ocrEvidence ?? null,
  }).returning())[0];
  return record;
}