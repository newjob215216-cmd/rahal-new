# 03 — Provisioning, verification, session and bootstrap contracts

Existing source facts:

- `artifacts/rahal/app/auth.tsx:380–477`: genuine signUp.password, email-code send/verify and finalize.
- `auth.tsx:294–370`: genuine email-code sign-in and finalize.
- `artifacts/rahal/app/_layout.tsx:359–425`: getToken-based transport.
- `artifacts/api-server/src/app.ts:181–219` and `lib/authenticatedUser.ts`: real Clerk middleware/getAuth, with separate test/mock branches that are forbidden here.
- `artifacts/api-server/src/routes/account.ts:42–119`: provider-verified primary email and local user upsert/owner-state transaction.

Future contract:

1. Provision only after approved nonproduction identity/mailbox ownership, cleanup authority and scoped orphan discovery are established. Maximum one submission per authorized mutating step; do not hide repeats in SDK/network retry behavior. Audit and disable such retries where necessary, or block if request outcome/attempt count cannot be determined.
2. Obtain verification through the genuine approved provider/email flow. Never assign a verified flag, assume a fixed OTP or forge a session. Failed verification stops admission and triggers cleanup of completed or pending provider state.
3. Establish a genuine session; preserve provider subject/environment binding and require real middleware verification. Reject HMAC, mock bearer, injected user IDs and caller-declared authorization.
4. Bind the child app to a verified isolated database before imports or bootstrap. No workspace/production connections.
5. Execute the real account bootstrap in a later authorized phase. It is an **upsert**: independently prove a new run-owned subject and prior local absence before treating the result as a new account. Verified provider primary email remains authoritative.
6. Establish ownership/access through reviewed source paths, not seeded permission flags. Preserve all five callbacks' distinct checks. Legacy ride retains the global guard, pre-preparation handler transaction and in-create access check, including source-defined replay order.

A session cannot stand in for cleanup authority. Recovery must remain possible without that user's session, without recreating the same identity, and without restoring an old local account.
