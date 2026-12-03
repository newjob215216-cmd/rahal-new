# RAHAL Phase 4 — Ownership & Secure Transfer Foundation

## A. Implementation Summary

Phase 4 is implemented as a private, authenticated ownership ledger and one-time secure transfer protocol. A transfer preserves both motorcycle identifiers, moves owner-scoped API authority atomically, hands sync state to the recipient, protects stale source devices, and writes audit evidence. Phase 5 and all public/marketplace features remain excluded.

## B. Ownership Model

`motorcycle_ownerships` is server-authoritative. An active motorcycle has one partial-unique `CURRENT` row; completed owners remain as `HISTORICAL` rows. `motorcycles.owner_id` remains the efficient current authorization boundary.

## C. Ownership History

Every server-created motorcycle receives an initial `CURRENT` row. Transfer closes the prior period and creates the recipient period without rewriting history. The private retrieval API returns statuses and timestamps without exposing owner account IDs.

## D. Transfer Credential Architecture

Credentials use `RAHAL-XFER-` plus 32 cryptographically random bytes encoded as base64url. The credential row binds the digest to one motorcycle and issuing owner, with status and lifecycle timestamps. A partial unique index permits only one `ACTIVE` credential per motorcycle.

## E. Credential Security

Only a SHA-256 digest is stored. The plaintext appears only in the first successful creation response. Idempotent replay, credential listing, validation, confirmation, audit logs, and ownership retrieval do not return the digest. Credentials expire, can be revoked, are single-use, and cannot be accepted by the issuer.

## F. Transfer Flow

The current owner creates a one-hour code from motorcycle detail. An authenticated recipient enters it in Account, validates it, reviews the motorcycle summary, and explicitly accepts. Confirmation returns the same motorcycle identities under the recipient account.

## G. Transfer Transactionality

Confirmation locks the credential, motorcycle, and both owners' sync state in a consistent order. Ownership closure/creation, `owner_id` update, credential consumption, alias/claim cleanup, source tombstones, recipient upserts, receipt persistence, and audit writes occur in one PostgreSQL transaction. Competing consumers produce one success.

## H. Authorization

Every route requires an authenticated account. Credential creation/list/revocation requires the current or issuing owner as appropriate. Validation and confirmation require a different authenticated account. Motorcycle IDs alone grant no authority.

## I. Previous Owner Behavior

After commit, the previous owner cannot list the motorcycle or mutate it through normal or sync APIs. Their sync feed receives transfer-marked tombstones for the motorcycle and its resources.

## J. New Owner Behavior

The recipient becomes the sole current owner, can list the motorcycle immediately, and receives authoritative sync upserts for the motorcycle and retained private resources.

## K. Motorcycle Identity Preservation

Neither `motorcycles.id` nor `motorcycles.rahal_motorcycle_id` changes. The permanent ID remains globally reserved and the private key continues to anchor child records and synchronization.

## L. Sync Compatibility

The transfer uses existing sync entities, monotonic revisions, cursors, clear epochs, and receipt storage. `recordSyncChange()` now persists the provided clear epoch on conflict so transfer-seeded state remains epoch-consistent.

## M. Offline Safety

The client processes ownership-transfer tombstones before replaying its outbox. Pending writes bound to the transferred motorcycle are quarantined; unrelated pending work is retained. A source mutation that races before pull is rejected by the server's owner check.

## N. Audit Logging

Audit events cover credential creation, revocation, expiry, transfer completion, and recipient acceptance. Audit payloads contain state metadata only and never contain credential plaintext or digests.

## O. API Changes

Added authenticated operations for private ownership retrieval, credential creation/list/revocation, recipient validation, and transfer confirmation. The OpenAPI contract generated matching React Query clients and Zod validators.

## P. Database Constraints

The schema enforces controlled ownership and credential statuses, valid timestamp ordering, unique credential digests, one active credential per motorcycle, one current ownership row per motorcycle, foreign keys, and non-overlapping ownership periods.

## Q. Migration

Additive migration `0004_slow_patriot.sql` creates the two Phase 4 tables and backfills one current ownership row for each existing active motorcycle using its original owner and creation timestamp. No prior migration was modified. The committed journal now contains five migrations.

## R. Account Deletion Behavior

Deletion is rejected with HTTP 409 and `OWNERSHIP_HISTORY_RETAINED` whenever the account has ownership history. This prevents silent history erasure, implicit transfer, and ownerless active motorcycles.

## S. Security Review

Secrets are high entropy, hashed at rest, compared with `timingSafeEqual`, omitted from metadata and audit responses, and scoped to an authenticated cross-account acceptance flow. Idempotency hashes include the credential digest rather than plaintext. Permanent Motorcycle IDs remain non-secret identifiers, not transfer authority.

## T. Test Coverage

The real PostgreSQL suite covers first ownership creation, credential issuance and one-time disclosure, stored/API secrecy, same-account rejection, recipient validation, stable identifiers, ownership handoff, source denial, recipient access, audit rows, retention guard, revocation, expiry, one-time use, stale sync rejection, idempotent retries, and competing recipient confirmation. The migration suite covers ownership backfill and overlap enforcement.

## U. Exact Test Results

- Workspace TypeScript: passed.
- Fast API/history suite: 39/39 tests passed.
- Real PostgreSQL API suite: 19/19 tests passed.
- Existing Expo GPS regression suite: 5/5 tests passed.
- Phase 2 migration/recovery suite: passed clean rebuild, applied-history upgrade, integrity, drift-negative checks, backup/restore, and concurrent runners with exactly five migration records.

## V. Regression Results

The prior 16 real PostgreSQL API tests remain passing alongside three new Phase 4 tests. Existing 39 API/history tests, five GPS tests, and all workspace TypeScript projects pass. The Phase 3 identifier collision, reservation, alias, sync, clear, migration, and retry behaviors remain covered.

## W. Known Limitations

Expiry is persisted lazily when a credential is validated, confirmed, or listed; no background expiry scheduler was added. There is no post-completion cancellation, dispute process, or administrator transfer override. The minimal client displays a selectable code but does not add a system share-sheet integration.

## X. Anything NOT Implemented

Not implemented: Passport/history product features, public sharing, public owner lookup, public transfer links, marketplace or sales flows, transfer by Motorcycle ID, VIN transfer, maps/GPS expansion, communities, payments, storage abstraction, administrator roles, ownership disputes, or Phase 5 work.

## Y. Production Impact

No production database, deployment, or object storage was accessed or modified. Validation used disposable `phase1_test_*` and `phase2_test_*` PostgreSQL databases that were dropped by their harnesses.

## Z. Final PASS/FAIL Recommendation

**PASS for RAHAL Phase 4 — Ownership & Secure Transfer Foundation.** The implementation meets the specified foundation scope, preserves Phase 3 identity invariants, passes the available database and regression suites, and stops before Phase 5.
