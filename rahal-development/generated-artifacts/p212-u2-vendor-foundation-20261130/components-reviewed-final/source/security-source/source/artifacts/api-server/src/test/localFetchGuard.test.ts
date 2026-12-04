import { afterEach, describe, expect, it, vi } from "vitest";
import { installLocalFetchGuard } from "./helpers/localFetchGuard";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("integration fetch guard", () => {
  it("allows only the registered local origin and refuses redirects", async () => {
    vi.stubEnv("NODE_ENV", "test");
    const transport = vi.fn(async () => new Response("ok"));
    vi.stubGlobal("fetch", transport);
    const guard = installLocalFetchGuard(new URL("http://127.0.0.1:8123"));
    try {
      const local = new Request("http://127.0.0.1:8123/api/map/config");
      await expect(fetch(local, { redirect: "follow" })).resolves.toBeInstanceOf(Response);
      expect(transport).toHaveBeenCalledWith(local, { redirect: "error" });
      for (const url of ["https://example.invalid", "http://127.0.0.1:8124", "http://user@127.0.0.1:8123"]) {
        await expect(fetch(url)).rejects.toThrow("Unexpected external fetch blocked");
      }
      expect(transport).toHaveBeenCalledTimes(1);
      expect(guard.blockedAttempts()).toBe(3);
    } finally {
      guard.restore();
    }
    expect(globalThis.fetch).toBe(transport);
  });

  it("cannot be installed outside tests or with a nonlocal origin", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(() => installLocalFetchGuard(new URL("http://127.0.0.1:8123"))).toThrow();
    vi.stubEnv("NODE_ENV", "test");
    expect(() => installLocalFetchGuard(new URL("https://example.invalid:8123"))).toThrow();
  });
});
