---
name: Complete motorcycle history invariants
description: Durable authority, privacy, correction, transfer, and offline rules for the motorcycle lifetime timeline.
---

The lifetime timeline is a deterministic read composition over existing authoritative domain records. Only DAMAGE, INCIDENT, and NOTE have a dedicated manual source, and corrections are append-only compensating records.

**Why:** A copied editable projection would create conflicting truths, while destructive edits would weaken evidence and transfer continuity.

**How to apply:** Keep source records authoritative; order by event time, mileage, source creation time, then opaque event ID with nulls last. Require current ownership for every query and mutation.

History responses and transfer sync must exclude source database IDs, owner identity, object-storage paths, receipt/photo URLs, and ride locations. Ownership entries are redacted lifecycle facts.

**Why:** A permanent motorcycle history transfers to later owners, but previous-owner identity, documents, and location traces do not.

**How to apply:** Expose opaque event IDs and safe attachment counts only. Re-authorize every downloadable source through its owning route.

Manual correction requires the expected revision, a nonempty reason, same-motorcycle lineage, and serialized sibling handling. Generic sync cannot bypass these checks.

**Why:** Offline retries and concurrent devices must not overwrite or fork evidence silently.

**How to apply:** Use dedicated idempotent history endpoints, operation hashes, row locking, correction lineage constraints, tombstones, and sanitized transfer baselines.

Mobile history state is account-scoped, bounded, generation-guarded, and uses a durable outbox whose sending entries hydrate back to pending while terminal conflicts remain visible.

**Why:** Cached history and queued writes must never leak or replay across account changes.

**How to apply:** Reuse the established identity-generation and clear-epoch concepts; do not add another domain sync engine or cache copied maintenance/ride/fuel data as editable records.