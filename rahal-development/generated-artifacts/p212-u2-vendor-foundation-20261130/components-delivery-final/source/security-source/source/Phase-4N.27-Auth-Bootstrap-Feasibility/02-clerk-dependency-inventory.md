# Clerk configuration inventory

Installed source inspected: @clerk/express **2.1.64**, @clerk/backend **3.16.13**, @clerk/shared **4.30.2**. Versions came from package files/module resolution, not application evaluation or a service call.

## Required and conditional configuration

| Dependency | Actual source behavior | Classification |
|---|---|---|
| NODE_ENV=test | Enables existing signed route identity when its secret is present; disables development mock and production-only frontend proxy | Safe disposable fixture configuration |
| Host / optional forwarded host | Production helper uses it for publishable configuration | Safe disposable fixture configuration; must be pinned, not arbitrary forwarded input |
| CLERK_PUBLISHABLE_KEY | A development fallback is used directly; otherwise host-derived configuration is built | Public configuration; a genuine dedicated development-instance value is needed for the proposed authenticated path |
| CLERK_SECRET_KEY | Backend requires nonempty string before even signed-out processing with acceptsToken="any" | Requires secret credential; no workspace reuse |
| PHASE1_TEST_AUTH_SECRET | Existing HMAC identity branch, not Clerk configuration | Disposable secret capability, but must be absent for the recommended Clerk-derived owner path |
| Bearer session token or session cookie | Backend verifies it; genuine Clerk user identity then reaches getAuth | Requires real Clerk session/token from a newly authorized disposable environment, not a real user's reused session |
| CLERK_JWT_KEY | Optional PEM verification key; SDK supports local key verification instead of remote JWK lookup | Public verification configuration, not a replacement for secret assertion or session issuance |
| CLERK_API_URL / CLERK_API_VERSION | Defaults api.clerk.com / v1 | External service configuration; no local emulator found |
| CLERK_DOMAIN / PROXY_URL / SIGN_IN_URL / IS_SATELLITE | Optional SDK inputs; satellite branches add requirements | Not needed for proposed nonsatellite design; must not inherit workspace values |
| CLERK_MACHINE_SECRET_KEY | Machine-token-specific support | Not an alternative for unchanged acceptsToken="any" user-route contract |
| CLERK_TELEMETRY_DISABLED / DEBUG | SDK configuration supported | Safe disposable configuration; proposed disable/debug-off, no change made |
| DATABASE_URL, private schema/seed, access data | Real middleware and callbacks use the actual database | Separate disposable/native bootstrap dependency; not supplied or executed here |

Sources: Express dist/utils-ClAldws6.js:19–48; backend dist/index.js:3952–3958,6383–6408,7484–7498,8010–8027; backend verification branches at 2012–2015 and 6599–6602.

## Important refinement of the blocker

Shared dist/keys.js:49–54 returns a development fallback or builds a key from clerk.<hostname>. Thus absence of CLERK_PUBLISHABLE_KEY alone is **not** proof that middleware configuration cannot be constructed.

The installed secret assertion only tests a nonempty string; it does not prove issuer validity. Supplying an invented string would exploit permissive validation, not establish a supported disposable authentication mechanism. It is prohibited.

A token-free request can become signed-out rather than fail for missing session, after configuration checks. This does not authenticate an owner. It must not be confused with successful Clerk-backed callback qualification.

No documented local Clerk emulator/test issuer was found in the searched repository fixture/test/docs paths. Existing phase1Harness.ts:132–143 generates HMAC route-test authentication, not a Clerk instance/session. The currentOperationHarness reads workspace Clerk configuration; that is explicitly unsuitable here.

Whether a dedicated disposable tenant is available and what its account/lifecycle requirements are remains unverified. No credential/configuration status service was queried.
