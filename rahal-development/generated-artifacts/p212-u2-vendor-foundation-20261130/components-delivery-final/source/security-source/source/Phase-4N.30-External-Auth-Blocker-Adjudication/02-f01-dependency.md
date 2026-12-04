# F-01 — preserve middleware fidelity

**CAN PREPARE NOW — EXECUTION DEFERRED** for source preparation; **BLOCKED BY CLERK** for authenticated runtime proof.

Current binding `.qualification/phase4n24/bind-production.ts:22–35` constructs a reduced Express app, requires signed test authentication and mounts three routers directly. It is not a production-stack equivalent.

Production `artifacts/api-server/src/app.ts:181–219` applies Clerk before development account provisioning, sensitive rate limiting, garage access and the real `/api` router. The public GET exceptions do not cover the approved POST callbacks. `lib/authenticatedUser.ts:11–24` has a later signed-test-header branch; it does not replace or exempt app-level Clerk. These are source observations, not an import/request experiment.

## Safe preparation, not performed here

1. Specify binding to the unchanged production app, preserving its `/api` mount, request parsing, middleware ordering and real router.
2. Statically compare imports, route mounts and ordering; document dependency resolution and isolated child-environment requirements without evaluating app/DB modules.
3. Separate source binding from importing, constructing or listening on an app. Compilation, if later allowed and side-effect-free, proves syntax/linkage only.
4. Plan genuine Clerk subject handling without qualification-prefix renaming or signed-test headers; keep PHASE1_TEST_AUTH_SECRET absent in the later real-Clerk test child.
5. Retain every production guard, including pass-through behavior on routes outside the global motorcycle-scoped guard.

## Blocked proof

Actual authenticated traversal through Clerk, genuine owner resolution into authorization/garage checks, real router/callback admission, error precedence and request-time dependency fidelity all remain unproved. Do not call F-01 corrected or qualified based on source inspection.

`middlewares/garageAccess.ts:11–39` only performs its DB access check for matching motorcycle-scoped requests. For legacy ride creation that adds an owner-lock/access transaction before the handler. Other approved paths pass through this middleware without that check; their route-level authorization still applies. Do not invent identical middleware transactions across callbacks.

No HMAC substitute, fake auth state, mock Clerk, development-mode identity bypass or reduced-stack smoke test is an acceptable F-01 control.
