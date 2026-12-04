# 06 — Proposed later campaign interface and audit evidence

Not implemented:

1. **Admission configuration:** reviewed source hashes, private origin/host, allowed campaign routes and isolated child database configuration; no inherited production connectivity or secrets. Retain real middleware. Restrict reachability externally without replacing its decisions.
2. **Authentication:** obtain a genuine session using the existing provider-supported sign-in flow for a disposable nonproduction user. Supply its bearer normally; never log session tokens, passwords, cookies or signing keys. Verify no test/mock branch is selected.
3. **Account:** use real account bootstrap and confirm new local account creation for the authenticated subject. Verified primary provider email is required; arbitrary seeded body email is not a substitute.
4. **Motorcycle:** use existing create behavior against a reviewed supported catalog baseline; observe actual owner/access/classification state. Prepare real ride/session states through approved source paths. Keep optional operation IDs optional.
5. **Request:** enter actual `/api` routes through the unchanged app; capture bounded method/path/status and redacted response plus run/case correlation. Retain both legacy handler transactions and the global guard.
6. **Observer:** a separately connected read-only observer verifies private database/schema/session identity and reads committed change rows independently of application assertions. Link actual subject/entity/case publications and transaction outcomes. Do not treat HTTP success alone as commit proof.
7. **Audit:** pin unchanged app/middleware/router/executor sources; demonstrate genuine route admission with provider-backed sessions, unauthenticated denial and wrong-owner denial using a second disposable authenticated subject where needed. Preserve request-to-response-to-database correlation, without injecting identities or treating a declared trace label as proof of traversal.
8. **Teardown:** stop campaign requests, revoke/end disposable sessions and remove only campaign-created auth users using a verified supported lifecycle procedure; verify cleanup. Stop/remove disposable database resources deterministically. Preserve evidence; cleanup failure blocks completion and must be reported. Do not delete unrelated development users.

Before execution, review how existing observability proves actual middleware selection. If source binding, provider verification and observable route/database results cannot establish an essential link, leave it blocked; do not add production instrumentation or pretend a caller-supplied “authenticated” field is evidence.

Tokens, email addresses and user identifiers must not be published in reports. Use protected correlation records/redacted aliases where appropriate while retaining sufficient restricted evidence for independent verification. Independent observation is not an application-generated expected cursor.

Required evidence chain: **real route admission → real authentication → real authorization → real callback → database-generated evidence → independent database observation**. For each request retain source digest, redacted method/path/status, restricted run/actor correlation, callback-specific receipt/effect identity, database transaction evidence and independent committed-state readback. No single HTTP success, JWT-shaped string, source digest or expected-outcome ledger establishes the whole chain.

The observer's database/session identity must be independently established, not inherited as an assertion from the application connection. Full-app import/connection isolation must cover pre-auth rate-limit storage and account/bootstrap access as well as the five transactions. The observer/tracing design in Report 04 remains a prerequisite.

Cleanup must cover unsuccessful signup, lost sessions and uncertain provider outcomes as well as the happy path. Owner-visible Delete User is prior UI evidence, not proof of provider deletion, session invalidation or independent absence. Await authoritative semantics and approve bounded reconciliation and custody before creating even one identity. Neither this report nor the prior support-inquiry draft sends a support request.
