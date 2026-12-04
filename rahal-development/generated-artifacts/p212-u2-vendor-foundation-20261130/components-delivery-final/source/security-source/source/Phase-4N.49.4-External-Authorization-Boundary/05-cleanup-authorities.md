# 05 — Cleanup authority package

| Operation | Required actor/capability | Required evidence |
|---|---|---|
| Clerk user deletion | Externally approved lifecycle controller, independent of disposable user's session | Run ownership, environment match, bounded operation record |
| Pending-signup cleanup | Approved provider-supported recovery capability | Pre-creation locator, scoped discovery and cleanup outcome |
| Session invalidation | Approved provider session-control mechanism | Actual sessions, invalidation semantics and confirmation |
| User existence/session readback | Independent provider observation authority | Correct environment/resource, reliable absence criteria, no confusion with denied access |
| Application account cleanup | Private-resource controller | Verified run-owned account/DB mapping and local absence evidence |
| Database cleanup | Private cluster/resource owner | Verified target, shutdown/removal evidence |
| Orphan reconciliation | Named recovery owner | Readback limits, state evidence and action-specific remediation approval |

These are minimum capability requirements, not invented Clerk permission/scope names. Selected supported APIs, permissions and managed-environment availability must be established externally before approval is considered complete. Ordinary client user.delete and signOut exist; neither establishes independent administrative recovery of incomplete/lost-session states.

Retain the two-phase contract: quiesce/isolate and durably record intent → independently clean provider and local resources with separate confirmation. Normal external-first cleanup avoids leaving a live identity after local context loss; local cleanup must not depend on the deleted user's session.

If provider outcome is UNKNOWN, local containment/removal may still proceed under its own approval after evidence preservation. Provider obligation remains unresolved. Never replace this with production DELETE /account changes or treat its local-first sequence as sufficient.

Before creation, support scoped discovery after a lost creation response. No unbounded search across real users. If the necessary independent deletion/readback/pending-signup capability is unavailable, provisioning is blocked.
