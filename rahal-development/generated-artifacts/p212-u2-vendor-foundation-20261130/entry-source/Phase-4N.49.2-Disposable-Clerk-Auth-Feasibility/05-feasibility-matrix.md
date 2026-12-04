# 05 — Feasibility matrix

Environment support below is established by source and prior read-only metadata, **not live external probes**.

| Requirement | Repository support | Current environment support | External dependency | Status |
|---|---|---|---|---|
| User provisioning | Genuine client signUp.password | Managed auth previously reported; no approved disposable address/user policy | Provider permissions/settings | EXTERNAL DEPENDENCY |
| Verification | sendEmailCode/verifyEmailCode; backend verified primary lookup | Controlled qualification mailbox/delivery not established | Provider + mailbox | EXTERNAL DEPENDENCY |
| Sign-in | Genuine email-code flow | No qualification identity/session provisioned | Provider sign-in availability | EXTERNAL DEPENDENCY |
| Session creation | finalize provider-completed flow | Not observed or exercised | Provider issuance | EXTERNAL DEPENDENCY |
| Session verification | Unchanged Clerk middleware/getAuth | Configuration names present; current nonproduction key suitability not checked | Correct issuer/key/host/provider path | PRODUCTION |
| Application account bootstrap | Real route, verified profile lookup, users upsert and owner state | No isolated database started | Provider profile API plus later DB | PRODUCTION |
| Route admission | Existing full app and five routes | Approved disposable launcher absent | Valid genuine session | MISSING |
| Authorization | Existing owner/access/state helpers | No disposable prerequisite states created | None beyond session and DB | PRODUCTION |
| Teardown | Local clearing, account API deletion, client user deletion, retained DB shutdown | End-to-end supervisor/recovery absent | Provider availability/permissions | MISSING |
| Session invalidation | signOut available | Scope/readback and orphan-session recovery unqualified | Provider semantics | EXTERNAL DEPENDENCY |
| User deletion | client user.delete available | Policy/access and incomplete-signup cleanup unestablished | Provider deletion/recovery | EXTERNAL DEPENDENCY |
| Disposable DB isolation | Retained private cluster and observer scaffolding | Not launched; current readiness untested | Local PostgreSQL runtime, no live production DB | EXISTING BUT UNAPPROVED |

No row is a native PASS. Production labels identify ordinary source mechanisms, not permission to use production infrastructure.

Missing qualification pieces: trusted run-owned lifecycle controller, approved mailbox/identity lifecycle, secure development-only configuration handoff, independent cleanup confirmation/recovery, reviewed full-app launcher, and end-to-end auditable admission-to-observation linkage.
