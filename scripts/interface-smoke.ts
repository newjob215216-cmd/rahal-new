import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

// Run with the existing local test-auth seam, never real Clerk/provider keys.
// It skips external Clerk middleware only; actual route authorization remains.
assert.equal(process.env.NODE_ENV, "test");
assert.equal(process.env.PHASE1_TEST_AUTH_SECRET, "consolidation-smoke-only");
assert.equal(process.env.DATABASE_URL, "postgresql://127.0.0.1:1/consolidation_never_connect");
for (const name of ["MIGRATION_DATABASE_URL", "CLERK_SECRET_KEY",
  "CLERK_PUBLISHABLE_KEY", "RAHAL_QUALIFICATION_DATABASE_URL"]) {
  assert.equal(process.env[name], undefined, `${name} must not reach this smoke process`);
}
// Some existing modules eagerly construct a pg Pool. Supply only the fixed
// loopback sentinel above and fail on any attempted database operation.
const { pool } = await import("../rahal-development/lib/db/src/index.ts");
let databaseAttempts = 0;
const refuseDatabase = () => {
  databaseAttempts++;
  throw new Error("This smoke must not access a database");
};
pool.connect = refuseDatabase;
pool.query = refuseDatabase;
const { default: app } = await import("../rahal-development/artifacts/api-server/src/app.ts");
const { healthCheck, bootstrapAccount } = await import("../motorcycle-competition/lib/api-client-react/src/generated/api.ts");
const { ApiError, customFetch, setBaseUrl, setAuthTokenGetter } =
  await import("../motorcycle-competition/lib/api-client-react/src/custom-fetch.ts");
let observedAuthorization: string | undefined;
const server = createServer((request, response) => {
  observedAuthorization = request.headers.authorization;
  app(request, response);
});
await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
setBaseUrl(baseUrl);
try {
  assert.deepEqual(await healthCheck(), { status: "ok" });
  console.log("PASS Companion generated healthCheck -> full Development app /api/healthz");
  setAuthTokenGetter(() => "transport-fixture-not-a-clerk-session");
  assert.deepEqual(await healthCheck(), { status: "ok" });
  assert.equal(observedAuthorization, "Bearer transport-fixture-not-a-clerk-session");
  setAuthTokenGetter(null);
  console.log("PASS existing transport forwards bearer header (not an authenticated-session test)");
  assert.deepEqual(await customFetch("/api/healthz", { headers: { Origin: "http://localhost:8080" } }), { status: "ok" });
  await assert.rejects(customFetch("/api/healthz", { headers: { Origin: "https://untrusted.invalid" } }),
    (error: unknown) => error instanceof ApiError && error.status === 403);
  console.log("PASS existing CORS allows local frontend and refuses an untrusted origin");
  await assert.rejects(bootstrapAccount({}), (error: unknown) => error instanceof ApiError &&
    error.status === 503 && (error.data as { code?: string }).code === "RATE_LIMIT_UNAVAILABLE");
  console.log("PASS Companion bootstrap surfaces the real 503 RATE_LIMIT_UNAVAILABLE without a database");
  assert.ok(databaseAttempts > 0);
  console.log("PASS every requested database operation was trapped before network access");
} finally {
  setAuthTokenGetter(null);
  setBaseUrl(null);
  await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  await pool.end();
}
