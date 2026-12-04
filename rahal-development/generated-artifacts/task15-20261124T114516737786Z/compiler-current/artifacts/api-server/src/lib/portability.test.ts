import { afterEach, describe, expect, it } from "vitest";
import { developmentMockCreditsEnabled } from "./aiCredits";
import { isDeployedRuntime } from "./deploymentRuntime";
import { developmentMockAuthEnabled } from "./developmentMockAuth";
import { isAllowedCorsOrigin } from "./requestOrigin";

const keys = [
  "NODE_ENV", "RAHAL_DEPLOYMENT", "REPLIT_DEPLOYMENT", "CORS_ORIGINS",
  "CORS_ALLOWED_ORIGINS", "APP_ORIGIN", "REPLIT_DOMAINS",
  "REPLIT_DEV_DOMAIN", "REPLIT_EXPO_DEV_DOMAIN",
] as const;
const saved = Object.fromEntries(keys.map((key) => [key, process.env[key]]));

afterEach(() => {
  for (const key of keys) {
    const value = saved[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("portable API runtime configuration", () => {
  it("accepts exact production origins only through explicit configuration", () => {
    process.env.NODE_ENV = "production";
    delete process.env.CORS_ORIGINS;
    delete process.env.CORS_ALLOWED_ORIGINS;
    delete process.env.APP_ORIGIN;
    process.env.REPLIT_DOMAINS = "test.replit.dev";
    expect(isAllowedCorsOrigin("https://test.replit.dev")).toBe(false);
    expect(isAllowedCorsOrigin("https://rahal-motorcycle-companion.replit.app")).toBe(false);
    process.env.CORS_ORIGINS = "https://rider.example,https://test.replit.dev";
    expect(isAllowedCorsOrigin("https://rider.example")).toBe(true);
    expect(isAllowedCorsOrigin("https://rider.example.attacker.invalid")).toBe(false);
    expect(isAllowedCorsOrigin("https://test.replit.dev")).toBe(true);
  });

  it("supports legacy deployment detection while letting non-Replit hosts disable fixtures", () => {
    process.env.NODE_ENV = "development";
    delete process.env.REPLIT_DEPLOYMENT;
    delete process.env.RAHAL_DEPLOYMENT;
    expect(developmentMockAuthEnabled()).toBe(true);
    expect(developmentMockCreditsEnabled()).toBe(true);
    process.env.RAHAL_DEPLOYMENT = "1";
    expect(isDeployedRuntime()).toBe(true);
    expect(developmentMockAuthEnabled()).toBe(false);
    expect(developmentMockCreditsEnabled()).toBe(false);
    delete process.env.RAHAL_DEPLOYMENT;
    process.env.REPLIT_DEPLOYMENT = "1";
    expect(isDeployedRuntime()).toBe(true);
  });
});