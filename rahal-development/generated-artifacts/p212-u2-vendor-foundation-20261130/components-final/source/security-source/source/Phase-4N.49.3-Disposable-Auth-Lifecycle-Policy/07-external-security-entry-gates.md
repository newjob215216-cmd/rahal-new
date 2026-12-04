# 07 — External requirements, security and ID56 entry gates

## Required external authorization/capabilities

Approve the nonproduction Clerk environment and qualification-only email channel. Establish supported genuine signup, email verification, sign-in/session issuance, session enumeration/invalidation, user and incomplete-signup cleanup, scoped recovery lookup and independent deletion confirmation. These are capability requirements, not assertions that the current managed environment grants them.

Exact API endpoint/permission names must come from the chosen provider-supported mechanism during an authorized preparation/review step. Do not invent scopes or assume a current secret grants administrative recovery. If cleanup of incomplete/lost-session state is unavailable, no provisioning is allowed.

Creation/session operations may use the existing client flow. Independent cleanup authority must survive loss of that client session and be narrowly limited operationally to recorded run resources. Authorize its secure ephemeral use, readback access, recovery operator, limits and teardown. Never put reusable credentials in source, reports or ledger; do not change production credentials/configuration.

## Security requirements

No production Clerk/users/database, real user data, arbitrary caller identity, middleware bypass, fake tokens, direct handler identity injection, HMAC substitute, reusable credential persistence or unresolved known orphan treated as success. Preserve real route authentication/authorization and all three legacy ride access boundaries.

## ID56 entry checklist — every item mandatory

1. Owner-approved nonproduction provider environment, email/verification method and scoped resource lifecycle.
2. Reviewed fixture-only controller/launcher and app import/network/logging isolation; unchanged production middleware/routes/executor.
3. Genuine run-owned newly provisioned user and verified session, never borrowed from a real user.
4. Crash-durable ownership ledger and recovery locator established before provisioning.
5. Verified isolated application DB, real bootstrap/new-account evidence and source-valid motorcycle/access prerequisites.
6. Independent database observer and auditable route → authorization → callback → actual cursor linkage.
7. Independently authorized cleanup/readback authority not dependent on the disposable user's survival.
8. Tested cleanup and partial-failure dispositions, including A–J, in a separately authorized bounded lifecycle validation. Pure policy tests do not prove provider deletion. No ID56 callbacks may be used to bootstrap that proof.
9. Confirmed cleanup of those prerequisite validation resources; no known or suspected orphan remains.
10. Approved finite limits/deadlines, no automatic mutating retry, tested crash recovery and recorded cleanup evidence.
11. Separate approval reopening the precise ID56 native matrix; pre-rollback cursor observability remains an independent unresolved requirement.

None of these gates is declared satisfied merely by writing this policy.
