---
name: Sync concurrency invariants
description: Non-obvious rules required to keep RAHAL synchronization retry-safe under concurrent edits and account clears.
---

Each logical mutation gets a unique operation/receipt ID. An identical retry reuses that ID, but any changed payload, expected revision, or clear epoch must receive a new ID. Multi-step attachment work must persist its continuation with the revision returned by the committed first step. A child mutation that changes its parent revision must return and persist that parent revision before acknowledgement. Child ID collisions across owners must never use an unconstrained conflict update.

**Why:** Reusing one receipt ID after changing a queued request causes a valid later edit to fail with an idempotency hash mismatch. A non-persisted attachment continuation can block forever after partial success. Per-owner locks do not protect globally unique child IDs from cross-owner conflict-update races. Using unrelated locks for clear, migration, and mutate allows stale operations to recreate cleared data.

**How to apply:** Canonically fingerprint queued requests, retain IDs only for identical retries, make continuations receipt-backed, carry parent revisions through child responses, use ownership-safe create/update branches for child rows, enforce expected revisions, and serialize every synchronized mutation, migration, clear, and pull through the same owner boundary. Code already running inside a client account lock must use an internal continuation path rather than reacquiring that lock.