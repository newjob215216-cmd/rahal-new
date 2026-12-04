# Fixture-only boundary and loader review

## Genuine additive boundary

Entry/exit hashes prove that Phase 24 code is additive and untouched in this review. No production import, implementation, executor, router, schema or dependency file was modified. No application source imports the qualification package.

Real pool/db/schema/runD1Transaction exports are imported at bind-production.ts:11–15. No pg/pg-pool replacement, global monkey patch, fake production client, transaction wrapper override or private-driver access is present.

**Boundary FAIL: execution-path equivalence is not preserved.**

Fixture bind-production.ts:25–34 uses only express.json, its own path allowlist and the three routers. Production app.ts:152–160,181–219 uses pre-auth protection, configured history parsing, content-type rejection, Clerk middleware, sensitive endpoint protection and garageAccessMiddleware before its router.

The signed identity path itself is real existing code (authenticatedUser.ts:13–22), not a newly fabricated user function. Nevertheless, this does not prove preservation of the global middleware/authentication path. Clerk middleware is absent; this must not be advertised as unchanged production authentication.

Most importantly, garageAccessMiddleware:19–35 starts an actual db.transaction, takes the owner lock and checks scoped motorcycle access, potentially returning 423 before dispatch. It is omitted for the fixture's legacy ride path. Later handler-ownedMotorcycle checks do not reproduce that prior transaction/denial ordering. This changes the tested ownership/preflight path without changing production source.

Other omitted parsing/rate/error middleware can change envelope/body acceptance and error mapping. Do not count reduced-app results as full production behavior.

## Private loader

The static imports load production modules before assertPrivateBinding runs (binding:7–23). README:44–47 correctly requires verification and whitelist setup before module import. No launcher enforcing that sequence is supplied. This is an unresolved prerequisite, not evidence that the correct sequence actually occurred.

The app/seed guard validates NODE_ENV and a loopback URL shape, not data-directory/native identity. The deferred observer provides stricter native checks; their use before import is not linked by an enforced capability.

No schema constraint is replaced or disabled in source. Actual schema/bootstrap/seed plan remains unexecuted and unverified. Source hashes do not prove effective FK/unique behavior.

No native connection, module import/evaluation of the production binding or global configuration occurred in this review.
