import { afterEach, describe, expect, it } from "vitest";
import type { Request } from "express";
import {
  DEVELOPMENT_MOCK_TOKEN,
  developmentMockAuthEnabled,
  isDevelopmentMockRequest,
} from "./developmentMockAuth";
import { DEVELOPMENT_MOCK_CREDITS, developmentMockCreditsEnabled, FREE_CREDITS, PLUS_CREDITS } from "./aiCredits";

const originalNodeEnv = process.env.NODE_ENV;
const originalDeployment = process.env.REPLIT_DEPLOYMENT;

function request(token = DEVELOPMENT_MOCK_TOKEN): Request {
  return {
    header(name: string) {
      return name.toLowerCase() === "authorization" ? `Bearer ${token}` : undefined;
    },
  } as Request;
}

afterEach(() => {
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
  if (originalDeployment === undefined) delete process.env.REPLIT_DEPLOYMENT;
  else process.env.REPLIT_DEPLOYMENT = originalDeployment;
});

describe("development mock authentication boundary", () => {
  it("accepts only the exact token in a non-deployed development server", () => {
    process.env.NODE_ENV = "development";
    delete process.env.REPLIT_DEPLOYMENT;
    expect(developmentMockAuthEnabled()).toBe(true);
    expect(isDevelopmentMockRequest(request())).toBe(true);
    expect(isDevelopmentMockRequest(request("wrong"))).toBe(false);
  });

  it("is denied in deployments and every non-development environment", () => {
    for (const environment of ["test", "preview", "production"]) {
      process.env.NODE_ENV = environment;
      delete process.env.REPLIT_DEPLOYMENT;
      expect(isDevelopmentMockRequest(request())).toBe(false);
    }
    process.env.NODE_ENV = "development";
    process.env.REPLIT_DEPLOYMENT = "1";
    expect(isDevelopmentMockRequest(request())).toBe(false);
  });

  it("keeps the fixed credit seam development-only without changing plan constants", () => {
    process.env.NODE_ENV = "development";
    delete process.env.REPLIT_DEPLOYMENT;
    expect(developmentMockCreditsEnabled()).toBe(true);
    expect(DEVELOPMENT_MOCK_CREDITS).toBe(500);
    expect(FREE_CREDITS).toBe(30);
    expect(PLUS_CREDITS).toBe(130);
    process.env.REPLIT_DEPLOYMENT = "1";
    expect(developmentMockCreditsEnabled()).toBe(false);
  });
});