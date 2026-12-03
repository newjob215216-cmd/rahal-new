---
name: Private object cleanup invariants
description: Durable deletion receipts and retention-safe cleanup across Garage and account lifecycle
---

Queue private-object deletion inside the same database transaction as the application deletion, then delete provider objects asynchronously with database-coordinated claims. Never let provider failure undo or resurrect application records.

**Why:** A post-commit provider failure cannot be reconstructed reliably from deleted rows or process memory. Account deletion also removes the user row, so cleanup receipts cannot depend on a surviving user foreign key.

**How to apply:** New deletion paths should enqueue canonical private paths transactionally, guard against live references before provider deletion, and preserve duplicate-path idempotency. A later permanent purge may advance an already-scheduled photo's retention deadline, but ordinary photo replacement/removal must not shorten its retention. Production retries require an API process that remains scheduled to run.