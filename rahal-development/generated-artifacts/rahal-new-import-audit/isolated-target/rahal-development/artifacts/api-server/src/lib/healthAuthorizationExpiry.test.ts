import { verifyFocusedHealthIsolation } from "../test/helpers/focusedHealthIsolation";
import { describe, expect, it } from "vitest";
import { evaluateHealthExpiryAtA } from "./healthAuthorizationExpiry";

// Direct unit tests of the expiry predicate only, not production publication,
// state protection, access classification, ownership, or COMMIT enforcement.
describe("Health expiry condition at Authorization A", () => {
  it("enforces shared I/O isolation even when forbidden exceptions are caught", verifyFocusedHealthIsolation);
  const A = 100;

  it("rejects expiry one millisecond before A", () => {
    expect(evaluateHealthExpiryAtA(A - 1, A)).toBe("EXPIRED_AT_A");
  });

  it("rejects expiry exactly at A", () => {
    expect(evaluateHealthExpiryAtA(A, A)).toBe("EXPIRED_AT_A");
  });

  it("accepts expiry one millisecond after A", () => {
    expect(evaluateHealthExpiryAtA(A + 1, A)).toBe("VALID_AT_A");
  });

  it.each([
    { label: "NaN expiry", expiry: Number.NaN, a: A },
    { label: "positive infinite expiry", expiry: Number.POSITIVE_INFINITY, a: A },
    { label: "negative infinite expiry", expiry: Number.NEGATIVE_INFINITY, a: A },
    { label: "NaN A", expiry: A + 1, a: Number.NaN },
    { label: "positive infinite A", expiry: A + 1, a: Number.POSITIVE_INFINITY },
    { label: "negative infinite A", expiry: A + 1, a: Number.NEGATIVE_INFINITY },
  ])("fails closed for $label", ({ expiry, a }) => {
    expect(evaluateHealthExpiryAtA(expiry, a)).toBe("INVALID_TIME_INPUT");
  });

  it("keeps the original operation's expiry decision distinct from a later operation", () => {
    const expiresAt = 150;
    const commitAt = 200;
    const deliveryAt = 300;
    const originalDecision = evaluateHealthExpiryAtA(expiresAt, A);

    expect(expiresAt).toBeLessThan(commitAt);
    expect(commitAt).toBeLessThan(deliveryAt);
    expect(originalDecision).toBe("VALID_AT_A");
    // A new operation must obtain its own fresh A; late delivery grants nothing.
    expect(evaluateHealthExpiryAtA(expiresAt, deliveryAt)).toBe("EXPIRED_AT_A");
  });
});
