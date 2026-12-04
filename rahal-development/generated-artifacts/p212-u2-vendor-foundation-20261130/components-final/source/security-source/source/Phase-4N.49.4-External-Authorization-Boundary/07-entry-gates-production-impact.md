# 07 — Separate entry gates and production impact

## Before 4N.49.5 fixture preparation

Every prerequisite must be explicitly satisfied:

1. Written owner authorization package with actual limits, dates, actors and permitted implementation scope.
2. Named nonproduction Clerk environment and verified separation from live credentials/users.
3. Established qualification-only verification channel and genuine sign-in method.
4. Approved secure credential custody/delivery/erasure policy.
5. Supported user/session and pending-signup cleanup authority.
6. Available independent provider readback with reliable absence semantics.
7. Run-scoped orphan discovery/reconciliation authority and bounded recovery policy.
8. Isolated disposable database capability available with reviewed target-verification and teardown plan. Availability does not authorize starting PostgreSQL now.
9. Approved crash-durable ledger design, ownership mapping, source/trace/redaction and report isolation.
10. Explicit fixture-only implementation permission, distinct from external resource creation and execution.

All unresolved items block 4N.49.5. No requirement is satisfied merely by this document or by installed SDK methods.

## After preparation, before ID56

Require reviewed/verified fixture implementation, separately authorized lifecycle validation and partial-failure tests, genuine newly provisioned verified session, unchanged middleware/route traversal, verified private DB and independent observer, actual fresh account/source-valid ownership state, completed cleanup evidence from prerequisite tests, and no unresolved orphans.

Then obtain **separate native qualification authorization** for the exact five callbacks and required setup/read/replay/failure cases. Preserve the pre-rollback cursor observation obligation; auth readiness does not prove it. Implementation approval and lifecycle validation do not authorize ID56.

## Production-impact assessment

No proposed requirement needs production Clerk, production users/credentials, middleware/route/schema/migration/deletion changes. External capabilities are requested only for approved nonproduction resources; local cleanup targets only the disposable environment.

This is a design assessment, not proof that external provider access is already available. If satisfying a capability would require a production change or production credential, stop and reclassify rather than expand scope.
