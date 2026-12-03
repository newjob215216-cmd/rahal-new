---
name: Permanent motorcycle identities
description: The durable public-safe identity model and non-reuse invariant for motorcycles.
---

Use a dedicated permanent motorcycle identity in addition to the private database/synchronization key, and globally reserve every issued identity even after account erasure.

**Why:** Existing sync records and child relationships rely on the private key, while a permanent identity must remain non-sequential, owner-independent, immutable, and never reusable throughout a motorcycle's lifecycle.

**How to apply:** Generate the permanent identity only at the trusted server boundary; use the identity reservation ledger as the global collision guard; retain legacy aliases as owner-scoped mappings; do not turn the permanent identity into a credential, share link, or idempotency key.