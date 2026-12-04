# Account deletion recovery and retention controls

The Owner's Task #16 directive and subsequent retention policy govern this
feature. The default recovery window is 30 elapsed 24-hour days, stored once
by PostgreSQL. `ACCOUNT_DELETION_RECOVERY_DAYS` sets the deployment window for
new requests only (integer 1–365; invalid values fail closed). The application
does not apply its migration at startup. Historical requests without a
recorded window keep their original receipts and stay blocked for review.

Request, typed confirmation, session revocation and cancellation are separate
from erasure. Revocation is retried under a durable claim. A recovery session
must be newly created at Clerk after the request and recently authenticated.
Cancellation restores account access before the server deadline but does not
restore withdrawn optional processing consent. Cleanup cannot write customer
data during the recovery window. An allowlisted export is available both
before the request and during recoverable pending status; pending export
requires a fresh post-request session and the server rechecks the same
attempt and the deadline for every page. The signed-in status and cancellation are
in-app notifications; no email/SMS transport has been assumed or wired.

After expiration, the worker can remove private conversational content,
primary contact/display fields, terminal uncommitted receipt OCR payloads,
and terminal private voice caches. It retains committed OCR evidence,
in-flight drafts, credit ledger amounts and dispositions, and object cleanup
metadata. It also processes eligible unconsumed expired
objects through the existing reference-checked queue. A retained row with a
non-deliverable address preserves foreign-key integrity; it is **not** proof
that the storage graph is anonymous or that all application profile data is
erased. Shared history, workshop evidence, permanent identity and Passport
are not deleted and legal ownership is not reassigned.

## Required before marking a request deleted

| Area | Current proof | Required evidence or control |
|---|---|---|
| Ownership and ordinary history | Foreign-key anchor retained; previous-owner fields are not added to public projections | Identify each ordinary-history identifier projection and its canonical dependency. Remove direct identification without assigning another owner. An identifiable link is allowed only with a documented legal basis, segregated encrypted custody, restricted roles, deadlines, and an expiry process. That custody and its authority are not configured here. |
| Financial records | Existing records retained unchanged, no payment credentials copied to the deletion audit | Applicable jurisdictions, record-level legal purpose, processor obligations, authoritative deadlines, and restricted custody before disposition. Do not assume a universal period. |
| Deletion audit | Append-once attempt and transition codes; per-category operation results; no profile, chat or provider payload | Document jurisdiction and qualified retention schedule before purging records. Apply the applicable three-year Turkish KVKK minimum only where applicable, not to all accounts. |
| Authentication and processors | Clerk session revocation is separate from credential deletion. External obligations record blocked scope with no invented request, deadline, confirmation, or evidence. | Approved complete processor inventory, verified endpoints and subject bindings, authenticated provider instructions, contractual deadlines, verified receipts, and evidence of local identity disposition before irreversible credential cleanup. |
| Backups | Explicit, unverified backup obligation; no backup contents accessed | Provider expiration terms and a supported restore gate that reapplies deletion instructions before a restored copy can serve production. No ad hoc edits to immutable backups and no inferred expiration. |
| Device copies | No automatic erasure claim | Approved handling for locally cached/exported copies and any other data not under the server's control. |

No production path sets `DELETED` while any of these obligations is unresolved.
The status distinguishes revocation, the server deadline, verified partial
primary cleanup, processor and backup blockers, and records retained pending
documented legal determination. Do not publish this as a complete account
erasure feature or run production deletion operations from the test evidence.

## Repository provider inventory and open records

The source confirms that an adapter or path exists, not that it has been used
for a particular account or that a tenant's retention or restore settings
have been approved. No secret values or live account/provider records were
accessed during this inventory.

| Area | Repository evidence | What remains unverified |
|---|---|---|
| Clerk | `artifacts/api-server/src/lib/accountDeletionIdentity.ts`; Replit-managed tenant indicator | Final user-erasure controls, tenant-specific retention and verified confirmation; session revocation alone is not account deletion |
| Application database | `lib/db/src/databaseConfig.ts`, `lib/db/drizzle.config.ts`, `lib/db/migrations`; PostgreSQL schema and explicit qualification configuration | Operational application provider/instance identity for backup purposes, retention horizon, access roles, and restoration admission with deletion replay. Qualification and local fixture metadata are not production evidence. |
| Cloudflare R2 and Replit object storage | `artifacts/api-server/src/lib/objectStorage.ts`, `storage/r2Adapter.ts`, `storage/replitAdapter.ts` under the same `lib` directory; existing reference-checked cleanup | Actual historical bucket/account scope, provider contract, versions/lifecycle/retention and purge confirmation. A confirmed individual cleanup job does not cover retained copies. |
| Apple App Store, Google Play, website | `artifacts/api-server/src/lib/billingProviders.ts`, `routes/billing.ts`, `lib/db/migrations/0018_phase14_billing.sql`; Apple/Google server adapters and account records, but no verified website payment provider found | Actual financial and contractual deadlines, restricted custody and store-side confirmation. A store review is not an instruction to cancel. Website subscribers remain directed to the original purchase channel. |
| AI | `artifacts/api-server/src/routes/aiMedia.ts`, `aiReceipt.ts`, `lib/integrations-openai-ai-server/src/client.ts`; direct OpenAI and integration-gateway code paths | Actual provider tenancy, request scope, processor role and retention/deletion contract. Neither provider path proves recipient-level erasure. |
| Maps | `artifacts/api-server/src/lib/mapProviders.ts`; configurable providers can receive coordinates | Deployed operators, data scoped to a request, retention basis and deletion mechanism |
| Analytics and notifications | No dedicated external analytics or notification transport verified in the scoped application source/configuration. Deletion notice is in-app. | Operational inventory may include infrastructure telemetry; unknowns remain under the processor scope-review entry. No external deletion receipt, delivery or local-device erasure claimed. |
| Backups and recovery | Database migration/readiness and local fixture evidence; account-deletion history records the known gap | Verified deployed backup schedule, expiry and supported pre-admission replay mechanism. No documented provider backup horizon or qualified restore was found. |

The post-expiry worker records separate review obligations for the known
paths and for backup expiry. Apple/Google review is recorded only if that
account has source-owned purchase or subscription rows, including inactive
ones. Existing receipts are not overwritten. The new inventory never writes
a provider request timestamp, retention deadline, verification date or
evidence digest. Those must come from an authenticated, approved workflow,
not from matching a source path or copying file hashes.
