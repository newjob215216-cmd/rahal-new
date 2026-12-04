# Intended authentication flow

All transitions below are proposed for later authorization. None ran.

1. **Dedicated issuer → disposable user/session.** A provider-supported mechanism creates a new test identity and issues its genuine session. Do not locally sign a substitute token or reuse an existing person's session.
2. **Session → isolated request.** Present its bearer token to the private qualification app on the real /api path. Host/origin must identify only that app. Cookies, forwarded-host headers and environment values are not inherited from workspace browsing.
3. **Request → actual production composition.** Preserve security headers/logging, frontend proxy behavior, CORS, pre-auth limiting, parsing and content-type handling before Clerk (app.ts:115–181).
4. **Configuration/token → production Clerk middleware.** The unchanged callback supplies publishable configuration; real Clerk processes the session with the dedicated issuer configuration. No middleware skip, stub, request.auth injection or replacement client.
5. **Verified state → getAuth.** Actual Express adapter creates branded req.auth from requestState.toAuth. Use NODE_ENV=test with PHASE1_TEST_AUTH_SECRET absent and no development mock identity. authenticatedUser.ts:24 then obtains getAuth(req).userId. Merely traversing Clerk in signed-out state is not authenticated-owner evidence.
6. **Identity → production protection/authorization.** app.ts:214–219 preserves the downstream sequence. Sensitive endpoint limiting uses authenticatedUserId and real distributed storage (rateLimit.ts:171–199), so even an auth smoke request may require a database and separate native authorization.
7. **Identity → garage guard.** Motorcycle-scoped paths enter actual garageAccessMiddleware before router dispatch. It obtains the owner lock and checks access; individual handlers still perform their own checks. The guard's missing-bike result is not necessarily a 404 there: lib/garageAccess.ts:122–129 returns undefined, so handler denial precedence must be preserved.
8. **Router → actual callback.** POST /api/sync/mutate, /api/sync/clear, /api/ride/state, /api/motorcycles, /api/motorcycles/:motorcycleId/rides. No reduced router-only application, copied middleware or surrogate callback.
9. **Callback → evidence.** Record non-secret subject/account/owner and request-operation correlation. Do not log tokens, secrets or full auth objects.

Required later proof is end-to-end identity continuity plus authorized/other-owner/unauthenticated controls and middleware ordering. Configuration presence alone is not proof.

The current fixture still requires signed HMAC identity and qualification-prefixed owner IDs. Correcting those fixture assumptions belongs to the later F-01–F-07 work, not this plan.
