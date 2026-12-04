import type { Response } from "express";
import { hasForbiddenMeasurementAdjudicationInput, withMeasurementAdjudication } from "./measurementAdjudication";
import { hasForbiddenHealthEligibilityInput } from "./healthEligibility";

export type OdometerSubject = "motorcycle" | "mileage_event" | "mileage_correction" | "component" | "ride" | "reported_record";
type Row = Record<string, any>;
const sources = new Set(["MANUAL_ENTRY", "INITIAL_OWNER_REPORTED", "DOCUMENTED", "UNKNOWN", "CORRECTED", "SYSTEM_TRACKED", "MAINTENANCE_RECORD", "WORKSHOP_CONFIRMED"]);
const provenances = new Set(["OWNER_REPORTED", "DOCUMENT_PROVIDED", "SYSTEM_TRACKED", "LEGACY", "UNKNOWN", "WORKSHOP_VERIFIED", "MANUFACTURER_VERIFIED", "MIXED_EVIDENCE"]);

/**
 * Response-only boundary, after authorization/redaction. The current column is
 * the application's calculation authority, NOT a verified physical odometer.
 * Never infer a writer/actor/epoch from the reader, a source label or evidence.
 * Never persist this object or include it in a calculation/fingerprint.
 */
export function odometerAuthority(row: Row, subject: OdometerSubject) {
  const current = subject === "motorcycle";
  const currentValue = row.currentMileage ?? row.current_mileage;
  const hasCurrentValue = (typeof currentValue === "number" || (typeof currentValue === "string" && currentValue.trim() !== "")) &&
    Number.isFinite(Number(currentValue)) && Number(currentValue) >= 0;
  return {
    semantic: current ? "authoritative_current_mileage" as const
      : subject === "mileage_correction" ? "correction_proposal" as const
        : subject === "ride" ? "ride_distance" as const
          : subject === "mileage_event" && row.source === "DOCUMENTED" ? "observed_mileage" as const
            : "reported_mileage" as const,
    authority: current && hasCurrentValue ? "application_current_value" as const : "not_established" as const,
    verification: "unverified" as const,
    provenance: {
      kind: subject,
      // Only bounded legacy vocabulary; never copy free text, actors or proof IDs.
      recordedSource: sources.has(row.source) ? row.source as string : null,
      recordedProvenance: provenances.has(row.provenance) ? row.provenance as string : null,
      lineage: "not_established" as const,
    },
    scope: {
      motorcycleId: current ? (row.id ?? null) : (row.motorcycleId ?? row.motorcycle_id ?? null),
      attribution: "not_projected" as const,
    },
  };
}

export function withOdometerAuthority<T extends Row>(row: T, subject: OdometerSubject) {
  return { ...withMeasurementAdjudication(row, subject), odometerAuthority: odometerAuthority(row, subject) };
}

export function odometerResourceResponse<T extends Row>(row: T, resource: string) {
  if (["ride", "rides"].includes(resource)) return withOdometerAuthority(row, "ride");
  if (["part", "parts", "maintenance-record", "maintenance-records", "fuel-log", "fuel-logs", "expense", "expenses"].includes(resource)) {
    return withOdometerAuthority(row, "reported_record");
  }
  return row;
}

const serverFields = new Set([
  "authenticated", "measured", "manufacturer_verified", "odometer_truth", "correction_approved",
  "adjudicated", "winner", "health_mileage", "physical_mileage",
  "authority", "authoritative", "authorityStatus", "authority_status", "verificationAuthority", "verification_authority",
  "verificationStatus", "verification_status", "verified", "isVerified", "is_verified",
  "verifiedBy", "verified_by", "verifiedAt", "verified_at", "verifier", "verifierId", "verifier_id",
  "odometerAuthority", "odometer_authority", "mileageAuthority", "mileage_authority",
  "authoritativeCurrentMileage", "authoritative_current_mileage",
  "mileageProvenance", "mileage_provenance", "odometerProvenance", "odometer_provenance",
  "mileageVerification", "mileage_verification", "odometerVerification", "odometer_verification",
  "mileageAuthorityStatus", "mileage_authority_status", "odometerAuthorityStatus", "odometer_authority_status",
  "verifiedMileage", "verified_mileage", "verifiedOdometer", "verified_odometer",
  "authoritativeMileage", "authoritative_mileage", "acceptedMileage", "accepted_mileage",
  "correctionStatus", "correction_status", "mileageVerifiedBy", "mileage_verified_by",
  "mileageVerifiedAt", "mileage_verified_at",
]);

/** Defined command envelopes only; arbitrary notes/OCR/parameters are not commands. */
export function hasForbiddenOdometerAuthorityInput(input: unknown): boolean {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  return Object.entries(input).some(([key, value]) =>
    serverFields.has(key) ||
    (key === "verification" && value !== "owner_recorded") ||
    (["component", "initialService", "data", "ride"].includes(key) && hasForbiddenOdometerAuthorityInput(value)));
}

export class OdometerAuthorityForbiddenError extends Error {
  readonly code: "ODOMETER_AUTHORITY_FORBIDDEN" | "MEASUREMENT_ADJUDICATION_FORBIDDEN" | "HEALTH_ELIGIBILITY_FORBIDDEN";
  constructor(measurement = false, eligibility = false) {
    super(eligibility ? "Owner commands cannot assign Health eligibility, authority or sufficient-evidence approval"
      : measurement ? "Owner commands cannot assign measurement authority, adjudication or conflict resolution"
      : "Owner commands cannot assign server-owned mileage authority or verification");
    this.code = eligibility ? "HEALTH_ELIGIBILITY_FORBIDDEN" : measurement ? "MEASUREMENT_ADJUDICATION_FORBIDDEN" : "ODOMETER_AUTHORITY_FORBIDDEN";
  }
}
export function assertOdometerAuthorityInput(input: unknown) {
  if (hasForbiddenOdometerAuthorityInput(input)) throw new OdometerAuthorityForbiddenError();
  if (hasForbiddenMeasurementAdjudicationInput(input)) throw new OdometerAuthorityForbiddenError(true);
  if (hasForbiddenHealthEligibilityInput(input)) throw new OdometerAuthorityForbiddenError(false, true);
}
export function rejectOdometerAuthorityInput(input: unknown, res: Response): boolean {
  const odometer = hasForbiddenOdometerAuthorityInput(input);
  const measurement = hasForbiddenMeasurementAdjudicationInput(input);
  const eligibility = hasForbiddenHealthEligibilityInput(input);
  if (!odometer && !measurement && !eligibility) return false;
  const error = new OdometerAuthorityForbiddenError(!odometer && measurement, !odometer && !measurement && eligibility);
  res.status(403).json({ error: error.message, code: error.code });
  return true;
}