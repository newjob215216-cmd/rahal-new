/**
 * Response-only evidence boundary. Never persist this projection or pass it to
 * maintenance/Health calculations. A recorded label is not an attestation.
 * Call only AFTER authorization/redaction, with the already-visible row.
 */
import { odometerResourceResponse, withOdometerAuthority } from "./odometerAuthority";
import { withMeasurementAdjudication } from "./measurementAdjudication";

export type EvidenceSubject = "maintenance_record" | "receipt_proposal" | "document" | "component" | "mileage_event" | "mileage_correction";
type Row = Record<string, any>;
const text = (value: unknown): string | null => typeof value === "string" ? value : null;

export function evidenceAuthority(row: Row, subject: EvidenceSubject, motorcycleId?: string) {
  const tier = text(row.evidenceTier ?? row.evidence_tier);
  const proposal = subject === "receipt_proposal";
  return {
    source: { kind: subject, recordedValue: text(row.source) },
    provenance: { recordedValue: text(row.provenance ?? row.evidenceType ?? row.evidence_type) },
    claimedSubject: { kind: subject, id: text(row.componentInstanceId ?? row.id) },
    scope: {
      motorcycleId: text(row.motorcycleId ?? row.motorcycle_id ?? motorcycleId),
      // Never substitute the reader/current owner for historical attribution.
      ownerId: text(row.ownerId ?? row.owner_id ?? (proposal ? row.userId : null)),
      ownershipEpoch: text(row.ownershipEpoch ?? row.ownership_epoch),
      configurationCoverage: "not_established" as const,
    },
    extraction: {
      status: proposal
        ? row.status === "PROCESSING" ? "processing" as const
          : row.status === "FAILED" ? "failed" as const
            : row.ocrData?.issuer ? "extracted" as const : "unknown" as const
        : tier === "VERIFIED_OCR" ? "recorded_ocr" as const : "not_established" as const,
      ownerConfirmation: proposal
        ? row.status === "COMMITTED" ? "confirmed" as const : "not_established" as const
        // A client may choose a receipt-looking operation ID. Only the actual
        // proposal state establishes this workflow confirmation, not a prefix.
        : "not_established" as const,
    },
    verification: { status: "unverified" as const },
    authority: { status: "not_established" as const, verifier: null, reason: "NO_INDEPENDENT_VERIFIER_WORKFLOW" as const },
    legacyLabels: {
      verification: text(row.verification),
      evidenceTier: tier,
      evidenceType: text(row.evidenceType ?? row.evidence_type),
    },
  };
}

export function withEvidenceAuthority<T extends Row>(row: T, subject: EvidenceSubject, motorcycleId?: string) {
  const projected = subject === "mileage_event" || subject === "mileage_correction"
    ? withOdometerAuthority(row, subject) : row;
  return { ...withMeasurementAdjudication(projected, subject), evidenceAuthority: evidenceAuthority(row, subject, motorcycleId) };
}

export function evidenceResourceResponse<T extends Row>(row: T, resource: string) {
  if (resource === "history-event") return withMeasurementAdjudication(row, "history");
  row = odometerResourceResponse(row, resource);
  return resource === "maintenance-records" || resource === "maintenance-record"
    ? withEvidenceAuthority(row, "maintenance_record")
    : resource === "documents" || resource === "document" ? withEvidenceAuthority(row, "document") : row;
}

const authorityFields = new Set([
  "evidenceAuthority", "evidence_authority", "authority", "authorityStatus", "authority_status",
  "verificationAuthority", "verification_authority", "verificationStatus", "verification_status",
  "verificationState", "verification_state", "verified", "isVerified", "is_verified",
  "verifiedBy", "verified_by", "verifiedAt", "verified_at", "independentlyVerified",
  "verifier", "verifierId", "verifier_id",
]);
const strongLabels = new Set(["VERIFIED", "DOCUMENT_VERIFIED", "WORKSHOP_VERIFIED", "MANUFACTURER_VERIFIED", "OEM_VERIFIED"]);

/** Inspect command fields only, not OCR, notes, source or arbitrary JSON. */
export function hasForbiddenEvidenceAuthorityInput(input: unknown): boolean {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  return Object.entries(input).some(([key, value]) =>
    authorityFields.has(key) ||
    (["provenance", "evidenceType", "evidenceTier", "fitmentProvenance"].includes(key) && typeof value === "string" && strongLabels.has(value.trim().toUpperCase())) ||
    (key === "verification" && value !== "owner_recorded") ||
    (key === "component" && hasForbiddenEvidenceAuthorityInput(value)));
}

export class EvidenceAuthorityForbiddenError extends Error {
  readonly code = "EVIDENCE_AUTHORITY_FORBIDDEN";
  constructor() { super("Owner commands cannot assign independent evidence verification or authority"); }
}
export function assertEvidenceAuthorityInput(input: unknown) {
  if (hasForbiddenEvidenceAuthorityInput(input)) throw new EvidenceAuthorityForbiddenError();
}