# RAHAL Ownership and Secure Transfer

## Scope

Phase 4 adds private, server-authoritative ownership transfer without changing the motorcycle's permanent or internal identity. It does not add public profiles, public history, Passport, marketplace listings, vehicle discovery, payment, or transfer by Motorcycle ID.

## Identity and ownership

- `motorcycles.id` remains the private relationship and synchronization key.
- `motorcycles.rahal_motorcycle_id` remains permanent, public-safe, immutable, and globally reserved.
- `motorcycle_ownerships` is the ownership ledger.
- An active motorcycle has exactly one `CURRENT` ownership row.
- A completed transfer closes that row as `HISTORICAL` and creates a new `CURRENT` row.
- Historical ownership periods cannot overlap.
- The authenticated ownership endpoint returns motorcycle details and ownership timestamps, but not prior owners' account identifiers.

Knowing either motorcycle identifier is not authorization and cannot start or complete a transfer.

## Transfer credentials

A current owner can create one active transfer credential per motorcycle.

- Format: `RAHAL-XFER-` followed by 32 random bytes encoded as base64url.
- Validity: configurable from 5 minutes through 24 hours; the mobile UI uses one hour.
- Storage: only the SHA-256 digest is persisted.
- Disclosure: plaintext is returned once, in the successful creation response.
- Retry: an idempotent creation replay returns metadata and `credentialAvailable: false`; it never returns the plaintext again.
- Lifecycle: `ACTIVE`, `USED`, `REVOKED`, or `EXPIRED`.
- A credential is motorcycle-specific, expiring, revocable, single-use, and invalid for the issuing owner.

Credential metadata endpoints never return the hash or plaintext.

## Transfer transaction

Confirmation requires an authenticated recipient, the credential ID, the plaintext credential, and an idempotency operation ID. The server:

1. verifies any prior receipt for a safe retry;
2. locks the credential, motorcycle, and both owners' sync-state rows in a consistent order;
3. verifies the credential digest, status, expiry, issuer, recipient, and current motorcycle owner;
4. closes the source ownership period and creates the recipient ownership period;
5. updates `motorcycles.owner_id` while preserving `motorcycles.id` and `rahal_motorcycle_id`;
6. consumes the credential and revokes any other active credential;
7. removes source-owner legacy aliases and unconsumed upload claims for that motorcycle;
8. writes source-owner tombstones and recipient upserts for the motorcycle and its private resources;
9. saves the idempotent response and audit events;
10. commits all changes atomically.

Competing confirmations serialize on the credential. Exactly one recipient can succeed.

## Authorization after transfer

All garage and sync writes remain owner-scoped.

- The prior owner immediately loses normal API access.
- A stale prior-owner mutation fails because `motorcycles.owner_id` no longer matches.
- The recipient receives the same internal motorcycle key and permanent RAHAL Motorcycle ID.
- Private child records remain attached to the unchanged internal key.
- Pull sync sends deletion-shaped transfer tombstones to the source owner and authoritative upserts to the recipient.

On an old mobile device, transfer tombstones are processed before outbox replay. Pending operations for the transferred motorcycle are moved to a quarantine key; unrelated pending operations remain queued.

## Audit logging

The existing audit table records credential creation, explicit revocation, lazy expiry, completed transfer, and recipient acceptance. Audit payloads may contain stable identifiers and state transitions, but never the plaintext credential or its digest.

## Migration

Migration `0004_slow_patriot.sql` is additive:

- creates ownership and transfer-credential tables;
- adds controlled-status and timestamp checks;
- adds unique credential-hash, one-active-credential, and one-current-owner indexes;
- backfills one `CURRENT` ownership row for every existing active motorcycle;
- enables `btree_gist` and adds a no-overlapping-ownership-period exclusion constraint.

The migration recovery suite validates a clean rebuild, upgrade from applied Phase 1 history, ownership backfill, catalog drift, integrity, backup/restore, and concurrent migration runners.

## Account deletion

Phase 4 retains ownership history. `DELETE /api/account` returns HTTP 409 with `OWNERSHIP_HISTORY_RETAINED` when any ownership row references the account. The server does not silently delete history, leave an active motorcycle ownerless, or infer a recipient.

## Operational limitations

- Expiry is enforced on validation, confirmation, and credential listing rather than by a background scheduler.
- There is no transfer cancellation after a recipient has completed acceptance.
- There is no ownership dispute workflow, administrator override, public ownership view, or marketplace integration.
- Ownership history records account identifiers privately in PostgreSQL; the current API deliberately omits them.
