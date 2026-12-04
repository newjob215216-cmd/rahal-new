# 05 — Minimum legitimate shared boundary

**Recommendation:** a single private qualification launcher around the unchanged exported application composition, with a genuine disposable Clerk session and exclusively disposable database connectivity.

This is smaller in semantic risk than reconstructing middleware in five adapters. It preserves CORS, parsers, rate limits, Clerk verification, account/bootstrap semantics, global guard, per-route guards, error mapping and the two legacy handler checks.

The retained phase4n9 binding exports only pool/sql/runD1Transaction. Native transaction evidence does not make it callback-capable. The phase4n and phase4n7 reduced router runners use signed test headers. Phase4n24's README:50–55 and static-binding metadata explicitly reject its reduced app/HMAC adapter. None may be promoted to approval.

Shared feasibility: **conditional yes for all five**, not currently ready. Routes differ in account/domain prerequisites, not their genuine Clerk identity mechanism. No callback-specific authentication shortcut is needed.

The import closure must be reviewed before implementation: database bootstrap, all route imports, logging, rate-limit storage, provider proxy/host configuration and any import-time side effects must be isolated. Do not import the application during this design phase or assume importing it is harmless. Do not start the normal service workflow, which is tied to workspace runtime configuration.

Genuine nonproduction credentials must be supplied through an approved secure configuration path only after isolation is established. The existing Development auth environment is a potential provider, not an already-approved campaign identity store. No new tenant is conclusively required; auth provisioning/access/lifecycle readiness is still required.

Current binding evidence: `.qualification/phase4n24/static-binding.cjs` explicitly records `AUTHENTICATED_TRAVERSAL_BLOCKED`, the deficient legacy binding and `runtimeAuthorized: false`; `.qualification/phase4n24/README.md:50–55` rejects the reduced HMAC app and states that runtime adapter/observer wiring requires review and authorization. These declarations agree with the real identity function's different signed-test branch (`authenticatedUser.ts:13–24`); an HMAC-accepted request cannot prove Clerk admission.

The full router mount is independently visible at `routes/index.ts:58–61` and `app.ts:218–219`. A shared entry is therefore source-supported; a working disposable launch is not yet demonstrated. Preserve body parsing, origin rejection, rate limits and error handlers rather than copying just those four routers into a reduced app.
