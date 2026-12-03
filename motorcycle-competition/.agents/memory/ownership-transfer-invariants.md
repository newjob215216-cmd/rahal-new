---
name: Ownership transfer invariants
description: Durable identity, locking, credential, sync-handoff, and retention decisions for motorcycle ownership transfer.
---

Transfers must preserve both the private motorcycle relationship/sync key and the permanent public-safe RAHAL Motorcycle ID. Ownership changes through an append-only period ledger: close the old current period and create the new one.

**Why:** Child records and offline sync depend on the private key, while the public identity must remain permanent across owners. Re-keying either side would break continuity or identity guarantees.

**How to apply:** Any future ownership-related feature must change authorization, never either motorcycle identifier. Historical periods remain retained.

Credential creation, revocation, expiry, and confirmation must follow one consistent lock order, with confirmation consuming the stored-hash credential in the same transaction as ownership, audit, and source/recipient sync changes.

**Why:** Credentials are single-use authority. Splitting consumption from the ownership and sync handoff permits two recipients, partial transfer state, or old-owner writes after apparent success.

**How to apply:** Keep plaintext disclosure one-time, store only a digest, make retries receipt-backed, lock before status decisions, and emit source tombstones plus recipient upserts before commit.

Accounts with any retained ownership history cannot use ordinary account deletion.

**Why:** Deleting the account or ownership rows would erase provenance or leave an active motorcycle without a valid current owner. Phase 4 has no anonymization or custody-transfer policy.

**How to apply:** Continue returning the explicit ownership-history retention conflict until a separately designed retention/anonymization policy replaces it.