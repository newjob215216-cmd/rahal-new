# F-01 — static fidelity review

## What is correct

`static-binding.cjs:3–5,16–18` explicitly states AUTHENTICATED_TRAVERSAL_BLOCKED and runtimeAuthorized=false. It distinguishes the conceptual sequence from actual Express registrations. README:11–16 says the old reduced/HMAC binding is deficient and not approved.

Production `artifacts/api-server/src/app.ts:181–219` does place Clerk invocation before the provisioner, sensitive limiter, garage guard and actual `/api` router. `middlewares/garageAccess.ts:12–26` only performs the scoped DB guard for matching motorcycle paths and resolves identity before owner locking. The other four approved callback paths pass through the nonmatching guard; legacy ride creation requires its scoped check.

`lib/authenticatedUser.ts:11–24` retains actual Clerk getAuth plus the existing test/development alternatives. The metadata does not claim those alternatives are genuine Clerk. No substitute app or fake authenticated state was introduced by the correction.

## R-07 — MEDIUM, incomplete source proof

The metadata's actualComposition covers only five markers (`static-binding.cjs:7–12`). It does not enumerate preAuthAbuseRateLimit, specialized/history body parsing, unsupported content-type handling or historyPayloadErrorHandler (`app.ts:152–160,220`), nor all earlier app security setup. These can affect request admission/error precedence.

`self-check.cjs:109–116` merely searches marker strings and checks relative positions. It does not prove active registration, absence of intervening bypasses, correct callback mounting or execution. A marker in a comment could satisfy it. Also, missing authenticatedUserId yields -1, which still compares less than a present lock marker: the identity-before-lock test can pass while identity resolution is missing.

This is a partial static checklist, not a complete composition proof. Runtime-blocked labels prevent a false readiness claim, but do not cure missing static coverage.

## Deferred, not silently accepted

`bind-production.ts:22–41` still builds a reduced app and signed test headers. It was read, not imported; it is not production-fidelity evidence. Actual Clerk identity, unchanged middleware traversal, garage admission and route execution remain blocked under Phase 26/30 boundaries.

Safest later remedy: explicitly cover all relevant production middleware, negative bypass/removal cases and source-to-router-to-callback bindings without evaluating runtime modules. Do not weaken F-01 or add HMAC/fake authentication.
