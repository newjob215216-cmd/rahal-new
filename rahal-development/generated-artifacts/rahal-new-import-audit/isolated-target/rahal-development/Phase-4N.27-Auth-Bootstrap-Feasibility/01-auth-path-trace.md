# Actual authentication path

**Decision: REQUIRES EXTERNAL DISPOSABLE AUTH INFRASTRUCTURE**

Read-only source feasibility, not an executed authentication result. Production paths below are relative to artifacts/api-server/src.

## Causal sequence

1. app.ts:20–42 checks production configuration only in production mode and configures proxy trust. Test mode does not waive later Clerk requirements.
2. app.ts:115–160 installs security headers, safe request logging, Clerk frontend proxy, CORS, pre-auth rate limiting, body parsing and content-type checks, in that order. clerkProxyMiddleware.ts:14–16 makes the frontend proxy a no-op outside production; it does not disable authentication.
3. app.ts:181–186 creates actual clerkMiddleware with a per-request publishable configuration callback. getClerkProxyHost reads the first forwarded host or Host (clerkProxyMiddleware.ts:7–11). publishableKeyFromHost receives that host and CLERK_PUBLISHABLE_KEY.
4. app.ts:187–211 skips Clerk only for listed public GETs or the development mock. None of the five POST callback paths is a public GET. developmentMockAuth.ts:8–14 excludes NODE_ENV=test.
5. Installed @clerk/express 2.1.64 dist/index.js:245–269 resolves callback options and invokes authenticateAndDecorateRequest. Its authenticateRequest merges environment options and delegates to actual backend authentication.
6. Installed @clerk/backend 3.16.13 dist/index.js:6383–6385 parses publishable configuration. Lines 7484–7498 require a secret for this middleware's acceptsToken="any" path before token/no-token handling. Lines 3952–3958 define those assertions.
7. Backend examines bearer headers/cookies and produces a signed-in, signed-out or handshake state. Express dist/index.js:201–215 applies response/handshake headers, stops if appropriate, otherwise installs a branded req.auth function from requestState.toAuth and calls next. Failure follows next(error), not a fixture fallback.
8. app.ts:214–219 executes development account provisioning (inactive in test), sensitive endpoint limiting, garageAccessMiddleware, then the actual production router.
9. garageAccessMiddleware:11–43 matches motorcycle-scoped paths, resolves authenticatedUserId, takes an owner lock in a real transaction and checks motorcycle access; locked access returns 423 and storage/check errors return 503. Legacy ride creation traverses this guard before dispatch.
10. routes/index.ts mounts garage/sync/ride. Actual callbacks are POST /api/sync/mutate, /api/sync/clear, /api/ride/state, /api/motorcycles and /api/motorcycles/:motorcycleId/rides (the last uses the generic resource handler).

## Current qualification entry mismatch

.qualification/phase4n24/bind-production.ts:22–36 builds a reduced Express app and mounts routers without /api or the earlier production composition. Its signed test headers reach authenticatedUser.ts:13–22 only downstream. They cannot supply earlier Clerk configuration.

An eventual faithful fixture must load the unchanged exported production app after approved private bootstrap. No such correction is made here.
