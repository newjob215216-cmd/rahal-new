# Complete account deletion lifecycle

## What & Why
Extend the existing account-deletion routes, identity adapter, persistence and mobile account screen into the Owner-approved first-class product. The legacy refusal endpoint is not a substitute for the connected lifecycle. Preserve motorcycle identity, Passport, authoritative history, workshop evidence, provenance and legal ownership boundaries.

Selected skills: owner-authority, baseline-and-git-integrity, gate-slicer, independent-verification, ci-test-orchestration and test-failure-triage. Load the authentication, database and design guidance actually relevant to the implementation; load p212-u2-sqlite-native if native/persistence authority is touched, without activating qualification.

## Done looks like
- Settings → Account → Delete Account presents deletion/retention disclosures, optional export, fresh identity verification, final confirmation, status and purchase-channel-specific subscription guidance.
- ACTIVE → DELETION_REQUESTED → DELETION_PENDING → DELETED and pending cancellation back to ACTIVE are transaction-safe, with a configurable default 30-day recovery window.
- Request-time session revocation and activity restrictions coexist with a secure recovery/cancellation path, without deleting authentication prematurely.
- Completion is idempotent/retry-safe with bounded retries and privacy-minimizing audit/status notifications; personal data is deleted/anonymized only under approved retention policy.
- Tests cover authorization, reauthentication, repeated requests, cancellation, partial failures/retries, concurrent transitions, retained evidence and Passport preservation.
- Conflicting historical account-deletion assertions are aligned to this explicit Owner lifecycle, not weakened to accommodate an unimplemented feature.

## Out of scope
No automatic legal ownership transfer, historical-evidence destruction, invented retention periods, payment steering, new billing provider, protected Health changes, live provider account deletion during tests, production migrations/deployment or U2 qualification. A necessary schema migration or unresolved security/privacy/retention choice must stop that affected operation for Owner authorization, not be silently applied.

## Steps
1. Audit the existing deletion implementation, schema, account screen, identity integration, export and cleanup callers against the new Owner contract; preserve working user code and identify exact gaps rather than replacing the feature wholesale.
2. Connect transactional lifecycle storage, configurable recovery timing and secure cancellation; separate session revocation from final credential removal and keep ordinary API/job activity refused while pending.
3. Wire the existing UI to disclosures, fresh identity confirmation, export, status, cancellation, notifications and original purchase-channel guidance without introducing fake production providers.
4. Implement the actual bounded deletion worker and retry-safe external/local cleanup adapters, preserving motorcycle-first retained records and anonymizing only according to accepted retention authority.
5. Add focused backend/mobile regressions and guarded disposable integration coverage; change only historical expectations explicitly superseded by this Owner decision.
6. Verify generated contracts, API/mobile typing, UI states and relevant suites, then deliver full source/evidence, remaining decisions and a safe development-branch CI result.

## Relevant files
- `artifacts/api-server/src/lib/accountDeletion.ts`
- `artifacts/api-server/src/lib/accountDeletionState.ts`
- `artifacts/api-server/src/lib/accountDeletionIdentity.ts`
- `artifacts/api-server/src/routes/accountDeletion.ts`
- `artifacts/api-server/src/routes/account.ts`
- `artifacts/api-server/src/middlewares/accountDeletion.ts`
- `artifacts/api-server/src/test/accountDeletion.integration.test.ts`
- `artifacts/api-server/src/test/accountDeletionCorrections.integration.test.ts`
- `artifacts/api-server/src/test/accountDeletionSecondPass.integration.test.ts`
- `artifacts/rahal/app/account.tsx`
- `artifacts/rahal/lib/accountDeletion.ts`
- `artifacts/rahal/tests/account-deletion-ui.test.ts`
- `lib/db/migrations/0066_account_deletion_lifecycle.sql`
- `lib/api-spec/openapi.yaml`

