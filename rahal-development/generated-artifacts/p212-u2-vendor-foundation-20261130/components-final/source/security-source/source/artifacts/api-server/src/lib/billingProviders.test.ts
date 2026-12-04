import { afterEach, describe, expect, it } from "vitest";
import { billingAccountToken, billingReadiness, googleOneTimeStatus, googleSubscriptionStatus, isBillingProviderName } from "./billingProviders";

const previousSecret = process.env.BILLING_ACCOUNT_BINDING_SECRET;

afterEach(() => {
  if (previousSecret === undefined) delete process.env.BILLING_ACCOUNT_BINDING_SECRET;
  else process.env.BILLING_ACCOUNT_BINDING_SECRET = previousSecret;
});

describe("billing provider configuration contract", () => {
  it("derives a stable opaque UUID-shaped account binding without exposing the account id", () => {
    process.env.BILLING_ACCOUNT_BINDING_SECRET = "test-only-secret";
    const token = billingAccountToken("clerk-user-123");
    expect(token).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(token).toBe(billingAccountToken("clerk-user-123"));
    expect(token).not.toContain("clerk-user");
    expect(token).not.toBe(billingAccountToken("other-user"));
  });

  it("reports every provider fail-closed with actionable setup when credentials are absent", () => {
    const readiness = billingReadiness();
    expect(readiness.map((item) => item.provider)).toEqual(["apple", "google"]);
    for (const item of readiness) {
      expect(item.available).toBe(false);
      expect(item.missing.length).toBeGreaterThan(0);
      expect(item.externalSetup.length).toBeGreaterThan(0);
    }
  });

  it("accepts only supported provider names", () => {
    expect(isBillingProviderName("apple")).toBe(true);
    expect(isBillingProviderName("google")).toBe(true);
    expect(isBillingProviderName("stripe")).toBe(false);
  });

  it("never grants pending or unknown Google one-time purchases", () => {
    expect(googleOneTimeStatus(0)).toBe("ACTIVE");
    expect(googleOneTimeStatus(1)).toBe("REVOKED");
    expect(() => googleOneTimeStatus(2)).toThrow("pending");
    expect(() => googleOneTimeStatus(99)).toThrow("unknown");
  });

  it("maps Google subscription states exactly and keeps non-paid states non-granting", () => {
    expect(googleSubscriptionStatus("SUBSCRIPTION_STATE_ACTIVE")).toBe("ACTIVE");
    expect(googleSubscriptionStatus("SUBSCRIPTION_STATE_IN_GRACE_PERIOD")).toBe("GRACE_PERIOD");
    expect(googleSubscriptionStatus("SUBSCRIPTION_STATE_CANCELED")).toBe("CANCELED");
    expect(googleSubscriptionStatus("SUBSCRIPTION_STATE_ON_HOLD")).toBe("PAST_DUE");
    expect(googleSubscriptionStatus("SUBSCRIPTION_STATE_EXPIRED")).toBe("EXPIRED");
    expect(() => googleSubscriptionStatus("SUBSCRIPTION_STATE_PENDING")).toThrow("pending");
    expect(() => googleSubscriptionStatus("SOMETHING_NEW")).toThrow("unknown");
  });
});