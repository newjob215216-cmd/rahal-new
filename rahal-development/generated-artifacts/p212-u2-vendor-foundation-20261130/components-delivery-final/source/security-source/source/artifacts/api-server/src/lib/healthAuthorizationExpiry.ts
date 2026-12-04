export type HealthExpiryConditionAtA =
  | "VALID_AT_A"
  | "EXPIRED_AT_A"
  | "INVALID_TIME_INPUT";

/**
 * Evaluate only the expiry condition at the operation's authorization instant.
 *
 * A future publication caller must supply a fresh server-side A and expiry
 * derived from protected current state. This pure function establishes neither
 * prerequisite and does not grant access or confirm publication.
 *
 * Both inputs are millisecond timestamps. Equality denies. Invalid input fails
 * closed. Commit and delivery times deliberately play no part in this decision:
 * expiry after A does not revoke this operation, but A is not reusable authority
 * for another operation. Successful publication still requires independently
 * established authorization and acknowledged successful COMMIT.
 *
 * Not wired into Health publication while its protection and terminal
 * disposition boundaries remain unresolved.
 */
export function evaluateHealthExpiryAtA(
  expiresAtMs: number,
  authorizationAtMs: number,
): HealthExpiryConditionAtA {
  if (!Number.isFinite(expiresAtMs) || !Number.isFinite(authorizationAtMs)) {
    return "INVALID_TIME_INPUT";
  }
  return expiresAtMs > authorizationAtMs ? "VALID_AT_A" : "EXPIRED_AT_A";
}
