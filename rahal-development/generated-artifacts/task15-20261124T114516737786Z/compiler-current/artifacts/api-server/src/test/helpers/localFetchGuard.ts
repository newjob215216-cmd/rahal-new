/** Test-only fetch allowlist. The standalone integration runner also isolates
 * the process network namespace, covering transports other than fetch. */
export function installLocalFetchGuard(origin: URL) {
  if (process.env.NODE_ENV !== "test" || origin.protocol !== "http:" ||
      origin.hostname !== "127.0.0.1" || !origin.port) {
    throw new Error("Fetch guard requires a registered local test server");
  }
  const original = globalThis.fetch;
  let blocked = 0;
  globalThis.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.origin !== origin.origin || url.username || url.password) {
      blocked++;
      throw new Error("Unexpected external fetch blocked by integration guard");
    }
    // Redirects must not escape the registered origin.
    return original(input, { ...init, redirect: "error" });
  };
  return {
    blockedAttempts: () => blocked,
    restore: () => { globalThis.fetch = original; },
  };
}
