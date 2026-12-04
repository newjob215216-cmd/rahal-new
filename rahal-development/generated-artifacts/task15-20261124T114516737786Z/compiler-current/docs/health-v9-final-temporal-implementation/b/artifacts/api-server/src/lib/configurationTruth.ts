import type { RequestHandler } from "express";
import { authenticatedUserId } from "./authenticatedUser";
import { withOdometerAuthority } from "./odometerAuthority";

/**
 * Presentation only. Never feed this projection into maintenance or Health.
 * A persisted reference, a provenance label and an installation transition
 * are not independently authorized attestations of physical configuration.
 */
export function configurationTruth(row: Record<string, unknown>, component = false) {
  const configurationId = (component ? row.configuration_id : row.configurationId) ?? null;
  return {
    basis: component || !configurationId ? "owner_claimed" as const : "catalog_selected" as const,
    configurationId,
    catalogAuthority: "not_established" as const,
    provenance: {
      kind: component ? "component_record" as const : configurationId ? "catalog_reference" as const : "legacy_owner_record" as const,
      recordedValue: component && typeof row.provenance === "string" ? row.provenance : null,
    },
    verification: {
      status: "unverified" as const,
      authority: null,
      reason: "NO_CONFIGURATION_VERIFIER_WORKFLOW" as const,
    },
    installation: component
      ? row.state === "CURRENT" ? "installed" as const
        : row.state === "STAGED" ? "staged" as const
          : row.state === "REMOVED" ? "removed" as const : "unknown" as const
      : "not_applicable" as const,
  };
}

export function withConfigurationTruth<T extends Record<string, unknown>>(row: T, component = false) {
  return { ...withOdometerAuthority(row, component ? "component" : "motorcycle"), configurationTruth: configurationTruth(row, component) };
}

/** Include old idempotency receipts without rewriting persisted audit payloads. */
export function componentTruthResponse(row: Record<string, any>) {
  if (row.removedComponent && row.component) {
    return { ...row, removedComponent: withConfigurationTruth(row.removedComponent, true),
      component: withConfigurationTruth(row.component, true) };
  }
  return withConfigurationTruth(row, true);
}

const serverOnlyFields = new Set([
  "configurationTruth", "configurationState", "truthState", "verificationStatus",
  "verificationAuthority", "verified", "verifiedBy", "verifiedAt", "authority",
  "catalogAuthority", "verificationState", "configurationVerification",
  "verification_status", "verification_authority", "verified_by", "verified_at",
]);
const strongLabels = new Set([
  "VERIFIED", "DOCUMENT_VERIFIED", "WORKSHOP_VERIFIED", "MANUFACTURER_VERIFIED",
  "OEM_VERIFIED", "OEM_AUTHENTICATED_CONFIGURATION",
]);

export function isGarageConfigurationWritePath(path: string): boolean {
  return /^\/motorcycles(?:\/[^/]+(?:\/parts(?:\/[^/]+)?)?)?\/?$/.test(path);
}

export function isConfigurationSyncEntity(entityType: unknown): boolean {
  return entityType == null || entityType === "motorcycle" || entityType === "part";
}

/**
 * Only inspect command objects, never arbitrary source/notes/parameter JSON.
 * Unknown keys were historically dropped by garage/sync: explicitly reject
 * attempts to supply server-owned truth rather than acknowledging success.
 */
export function hasUnauthorizedTruthInput(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return Object.entries(input).some(([key, value]) => {
    if (serverOnlyFields.has(key)) return true;
    if (key === "verification" && value !== "owner_recorded") return true;
    if (["verification", "provenance", "fitmentProvenance", "evidenceTier"].includes(key) &&
      typeof value === "string" && strongLabels.has(value.trim().toUpperCase())) return true;
    return ["component", "initialService", "data"].includes(key) && hasUnauthorizedTruthInput(value);
  });
}

/** Owner APIs have no verifier role; even admin/AI/commercial labels confer none. */
export const rejectOwnerTruthUpgrade: RequestHandler = (req, res, next) => {
  if (["POST", "PATCH", "PUT"].includes(req.method) &&
    authenticatedUserId(req) && hasUnauthorizedTruthInput(req.body)) {
    res.status(403).json({
      error: "Owner commands cannot assign configuration truth or verification authority",
      code: strongLabels.has(req.body?.component?.fitmentProvenance)
        ? "COMPONENT_VERIFICATION_FORBIDDEN" : "CONFIGURATION_TRUTH_FORBIDDEN",
    });
    return;
  }
  next();
};