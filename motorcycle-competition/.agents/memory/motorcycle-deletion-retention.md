---
name: Motorcycle deletion retention
description: Durable safety rules for soft deletion, restore, synchronization, and permanent purge.
---

Explicit motorcycle deletion creates a 30-day owner-scoped tombstone; subscription expiry or account-capacity changes never start deletion. Delete and clear operations immediately revoke public Passport, sale, and transfer access. Restore and delete must share the owner's current synchronization epoch and update the synchronization entity atomically. Permanent purge must delete health category children before snapshots and use only the transaction-local trigger bypass reserved for authoritative deletion.

**Why:** Partial retention behavior can leave public credentials active, strand stale-device tombstones, or permanently retain private data that the user expected to expire. Health rows are intentionally immutable during normal writes, so an unrestricted trigger disable would weaken the audit boundary while no bypass makes complete deletion impossible.

**How to apply:** Route every deletion path, including bulk clear, through the same retention and revocation rules. Permanent and expiry purge must use one centralized inventory of all private object references before deleting database rows, while permanently issued motorcycle identities remain reserved. Set the health-purge permission locally inside the deletion transaction only; never at the session or database level.