---
name: Resumable catalog ingestion
description: Safety and provenance rules for large motorcycle catalog imports.
---

External catalog imports must be additive, bounded, and resumable at a stable make/year task boundary. A successful task atomically commits configurations, source links, unavailable-data markers, and its checkpoint. Failed work remains retryable without inflating durable metrics.

**Why:** Long public-data crawls can be interrupted or rate-limited; partial writes otherwise create orphaned provenance and misleading completion counts.

**How to apply:** Persist runs and tasks, cap concurrency and task count, throttle requests, hash source responses, and resume failed/running tasks. Keep vPIC rows labeled US, UNKNOWN variant, government imported, and not manufacturer verified.