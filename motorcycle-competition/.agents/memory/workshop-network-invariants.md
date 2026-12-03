---
name: Workshop network invariants
description: Durable Phase 12 rules for workshop identity, QR credentials, provenance, authority, privacy, and ownership transfers.
---

Workshop public identities are random, non-sequential, immutable on preserved
workshop records, and separate from private database identity.

**Why:** Public links must remain safe to expose and stable without leaking
catalog size or internal identifiers.

**How to apply:** Preserve workshop records and their public IDs; never derive
an ID from a sequence or use it as authorization. If deletion is introduced,
add a tombstone/reservation ledger before promising global non-reuse.

Workshop QR credentials are random, high entropy, stored hash-only, shown only
at issue/rotation, independently revocable, and redacted from logs and durable
client state.

**Why:** A scanned or leaked bearer string must not expose stored plaintext or
become durable account data.

**How to apply:** Keep credentials transient on clients, validate them only on
the server, rotate by invalidating the prior credential, and never include raw
values in audit or sync payloads.

A QR scan creates only `WORKSHOP_ASSOCIATED`. It does not prove the workshop
performed or confirmed the work and must never produce
`WORKSHOP_VERIFIED`.

**Why:** Possession of a public workshop QR is not authenticated workshop
confirmation authority.

**How to apply:** Preserve explicit provenance on the authoritative maintenance
record. Introduce `WORKSHOP_VERIFIED` only with a separate authenticated,
auditable confirmation action.

Authoritative maintenance evidence is append-only even when a legacy row lacks
newer completion keys.

**Why:** History and Passport may publish trust from legacy verification,
provenance, or workshop association; generic CRUD must not rewrite that
published evidence.

**How to apply:** Reject generic mutation and deletion for non-`UNKNOWN`
provenance, workshop association, authoritative legacy verification, or any
completion identity. Ordinary owner-recorded `UNKNOWN` rows remain mutable.

Workshop administration authority, QR possession, motorcycle ownership, and
maintenance-write authority are separate boundaries.

**Why:** Collapsing these roles enables public QR holders or unrelated owners
to mutate workshop or motorcycle records.

**How to apply:** Recheck current motorcycle ownership inside the locked,
idempotent maintenance transaction and require explicit operator/workshop-admin
authority for workshop administration.

Workshop associations remain historical motorcycle evidence through ownership
transfer, while prior-owner private data remains hidden. Passport and Sale
compose provenance from authoritative maintenance/history records instead of
copying it.

**Why:** Historical service evidence belongs to the motorcycle, but account
privacy and one-source-of-truth rules remain in force.

**How to apply:** Preserve workshop association across transfer, redact
account-scoped details, and read provenance live from authoritative records.