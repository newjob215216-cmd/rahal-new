/**
 * Response-only semantics over an already authorized/redacted row. These flags
 * coexist; they are not confidence levels or a promotion/approval ladder.
 * Never feed this projection into persistence, receipts, Health or mileage.
 */
import { healthEligibilityForResponse } from "./healthEligibility";

type Row = Record<string, any>;
export type MeasurementSubject = "motorcycle" | "mileage_event" | "mileage_correction" |
  "component" | "ride" | "reported_record" | "maintenance_record" | "receipt_proposal" | "document" | "history";

export function measurementAdjudication(row: Row, subject: MeasurementSubject) {
  const proposal = subject === "mileage_correction";
  // Only an explicit stored proposal pair establishes a disagreement here.
  // Different readings at different times are not automatically conflicts.
  const previous = row.previousMileage;
  const corrected = row.correctedMileage;
  const numeric = (value: unknown) => (typeof value === "number" || typeof value === "string" && value.trim() !== "") &&
    Number.isFinite(Number(value));
  const conflicted = proposal && numeric(previous) && numeric(corrected) && Number(previous) !== Number(corrected);
  const documented = row.source === "DOCUMENTED" || row.provenance === "DOCUMENT_PROVIDED" ||
    subject === "document" || subject === "receipt_proposal" ||
    subject === "maintenance_record" && typeof row.receiptUrl === "string" && row.receiptUrl.length > 0;
  return {
    states: {
      reported: subject !== "document",
      observed: subject === "mileage_event" && row.source === "DOCUMENTED" ||
        subject === "ride" && row.distanceKm != null,
      documented,
      // No supported row has an independently established physical measurement
      // workflow. A numeric value, GPS, OCR, source or partner label cannot supply it.
      measured: false,
      conflicted,
      correction_proposed: proposal,
      adjudication_pending: proposal && row.status === "PENDING",
      adjudication_not_established: true,
    },
    measurementAuthority: "not_established" as const,
    conflictBasis: conflicted ? "proposal_value_disagreement" as const : "not_established" as const,
    resolution: "not_established" as const,
    verifier: null,
    adjudicatedAt: null,
  };
}

export function withMeasurementAdjudication<T extends Row>(row: T, subject: MeasurementSubject) {
  const measurement = measurementAdjudication(row, subject);
  return { ...row, measurementAdjudication: measurement,
    healthEligibility: healthEligibilityForResponse(
      subject === "motorcycle" || subject === "component" ? subject : "input",
      measurement.states.conflicted),
  };
}

const serverFields = new Set([
  "measurementAdjudication", "measurement_adjudication",
  "adjudication", "adjudicationStatus", "adjudication_status", "adjudicationState", "adjudication_state",
  "adjudicationPending", "adjudication_pending", "adjudicationNotEstablished", "adjudication_not_established",
  "adjudicatedAt", "adjudicated_at", "adjudicatedBy", "adjudicated_by",
  "measurementAuthority", "measurement_authority", "measurementAuthorityStatus", "measurement_authority_status",
  "authoritativeMeasurement", "authoritative_measurement", "authoritativeMeasurementStatus", "authoritative_measurement_status",
  "authoritativeMeasurementState", "authoritative_measurement_state", "isAuthoritativeMeasurement", "is_authoritative_measurement",
  "measurementStatus", "measurement_status", "measurementVerification", "measurement_verification",
  "resolvedConflict", "resolved_conflict", "resolvedConflictState", "resolved_conflict_state",
  "conflictResolution", "conflict_resolution", "conflictStatus", "conflict_status",
  "conflictState", "conflict_state", "resolvedConflictStatus", "resolved_conflict_status",
  "resolvedValue", "resolved_value", "resolvedBy", "resolved_by", "resolvedAt", "resolved_at",
  "verifierIdentity", "verifier_identity", "approverIdentity", "approver_identity",
  "measurementVerifier", "measurement_verifier", "measurementVerifiedBy", "measurement_verified_by",
  "approver", "approverId", "approver_id", "approvedBy", "approved_by", "approvedAt", "approved_at",
]);

/** Never inspect source text, notes, OCR, route points or arbitrary parameters. */
export function hasForbiddenMeasurementAdjudicationInput(input: unknown): boolean {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  return Object.entries(input).some(([key, value]) => serverFields.has(key) ||
    (["data", "component", "initialService", "ride"].includes(key) && hasForbiddenMeasurementAdjudicationInput(value)));
}