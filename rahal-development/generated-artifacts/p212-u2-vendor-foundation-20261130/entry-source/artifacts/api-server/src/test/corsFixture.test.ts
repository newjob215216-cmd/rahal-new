import { afterEach, expect, it } from "vitest";
import { PUBLISHED_TEST_ORIGIN, withPublishedTestOrigin } from "./helpers/corsFixture";
import { isAllowedCorsOrigin } from "../lib/requestOrigin";

const keys = ["NODE_ENV", "CORS_ORIGINS", "CORS_ALLOWED_ORIGINS", "APP_ORIGIN", "RAHAL_DEPLOYMENT", "REPLIT_DEPLOYMENT"];
const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
afterEach(() => { for (const k of keys) {
  if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k];
} });
function isolated() {
  process.env.NODE_ENV = "test";
  delete process.env.RAHAL_DEPLOYMENT; delete process.env.REPLIT_DEPLOYMENT;
  delete process.env.CORS_ORIGINS; delete process.env.CORS_ALLOWED_ORIGINS; delete process.env.APP_ORIGIN;
}
it("allows only the explicit test origin, restores an absent setting and does not widen production", async () => {
  isolated();
  await withPublishedTestOrigin(async () => {
    expect(isAllowedCorsOrigin(PUBLISHED_TEST_ORIGIN)).toBe(true);
    expect(isAllowedCorsOrigin("https://untrusted.invalid")).toBe(false);
  });
  expect(process.env.CORS_ORIGINS).toBeUndefined();
  process.env.NODE_ENV = "production";
  expect(isAllowedCorsOrigin(PUBLISHED_TEST_ORIGIN)).toBe(false);
});
it("restores a pre-existing production allowlist even on failure", async () => {
  isolated(); process.env.CORS_ORIGINS = "https://existing.invalid";
  await expect(withPublishedTestOrigin(async () => { throw new Error("fixture failure"); })).rejects.toThrow("fixture failure");
  process.env.NODE_ENV = "production";
  expect(isAllowedCorsOrigin("https://existing.invalid")).toBe(true);
  expect(isAllowedCorsOrigin(PUBLISHED_TEST_ORIGIN)).toBe(false);
  await expect(withPublishedTestOrigin(async () => {})).rejects.toThrow("isolated test runtime");
});
it("cannot enable the fixture in a deployed test process", async () => {
  isolated(); process.env.RAHAL_DEPLOYMENT = "1";
  await expect(withPublishedTestOrigin(async () => {})).rejects.toThrow("isolated test runtime");
  expect(process.env.CORS_ORIGINS).toBeUndefined();
});
