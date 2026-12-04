import { describe, expect, it } from "vitest";

// Test-only reference model for the settled authorization-A policy.
// These tests do not verify production enforcement, protected state, locking,
// transaction disposition, or rollout, and do not establish D4 closure.
type AuthorizationDecision = "AUTHORIZED" | "DENIED";
type TransactionOutcome = "COMMITTED" | "ROLLED_BACK" | "UNKNOWN";

function authorizationAtA(
  expiresAt: number,
  authorizationInstant: number,
): AuthorizationDecision {
  return expiresAt > authorizationInstant ? "AUTHORIZED" : "DENIED";
}

function confirmsPublication(
  authorization: AuthorizationDecision,
  outcome: TransactionOutcome,
  commitAcknowledgedSuccessful: boolean,
): boolean {
  return authorization === "AUTHORIZED"
    && outcome === "COMMITTED"
    && commitAcknowledgedSuccessful;
}

describe("Health V9 authorization-A policy contract (test-only)", () => {
  const A = 100;

  it("denies authorization expiring before A", () => {
    const authorization = authorizationAtA(99, A);

    expect(authorization).toBe("DENIED");
    expect(confirmsPublication(authorization, "COMMITTED", true)).toBe(false);
  });

  it("denies authorization expiring exactly at A", () => {
    const authorization = authorizationAtA(A, A);

    expect(authorization).toBe("DENIED");
    expect(confirmsPublication(authorization, "COMMITTED", true)).toBe(false);
  });

  it("permits this operation when expiry follows A but precedes acknowledged successful COMMIT", () => {
    const expiresAt = 150;
    const commitAt = 200;
    const authorization = authorizationAtA(expiresAt, A);

    expect(A).toBeLessThan(expiresAt);
    expect(expiresAt).toBeLessThan(commitAt);
    expect(authorization).toBe("AUTHORIZED");
    expect(confirmsPublication(authorization, "COMMITTED", true)).toBe(true);
  });

  it.each([false, true])(
    "never confirms UNKNOWN, even with acknowledgement flag %s",
    (acknowledged) => {
      const authorization = authorizationAtA(150, A);

      expect(authorization).toBe("AUTHORIZED");
      expect(confirmsPublication(authorization, "UNKNOWN", acknowledged)).toBe(false);
    },
  );

  it("does not confirm an unacknowledged COMMIT even with valid authorization and a modeled committed outcome", () => {
    const authorization = authorizationAtA(150, A);

    expect(authorization).toBe("AUTHORIZED");
    expect(confirmsPublication(authorization, "COMMITTED", false)).toBe(false);
  });

  it("does not treat an acknowledged rollback as successful COMMIT", () => {
    const authorization = authorizationAtA(150, A);

    expect(confirmsPublication(authorization, "ROLLED_BACK", true)).toBe(false);
  });

  it.each([99, A])(
    "does not let client delivery rescue authorization expiring at %s",
    (expiresAt) => {
      const clientDeliveryAt = 300;
      const authorization = authorizationAtA(expiresAt, A);

      expect(clientDeliveryAt).toBeGreaterThan(A);
      expect(clientDeliveryAt).toBeGreaterThan(expiresAt);
      expect(authorization).toBe("DENIED");
      expect(confirmsPublication(authorization, "COMMITTED", true)).toBe(false);
    },
  );

  it("allows late delivery of this confirmed operation without extending authorization to another operation", () => {
    const expiresAt = 150;
    const commitAt = 200;
    const clientDeliveryAt = 300;
    const originalAuthorization = authorizationAtA(expiresAt, A);
    const laterOperationAuthorization = authorizationAtA(expiresAt, clientDeliveryAt);

    expect(expiresAt).toBeLessThan(commitAt);
    expect(commitAt).toBeLessThan(clientDeliveryAt);
    expect(confirmsPublication(originalAuthorization, "COMMITTED", true)).toBe(true);
    expect(laterOperationAuthorization).toBe("DENIED");
    expect(confirmsPublication(laterOperationAuthorization, "COMMITTED", true)).toBe(false);
  });
});
