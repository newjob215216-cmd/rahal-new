---
name: Migration ordering and locking
description: Durable migration rules learned while making RAHAL rebuildable without breaking databases that already recorded a later migration.
---

A baseline prepended before an already-applied migration must have an earlier journal timestamp, and compatibility must be tested against a database that records only the original migration. Do not assume two direct Drizzle migration processes serialize safely; use one controlled runner protected by a PostgreSQL advisory lock.

**Why:** A later timestamp can make an existing database attempt the newly prepended baseline after its schema already exists. Direct concurrent Drizzle runners were observed to race and one failed during migration.

**How to apply:** Preserve applied SQL and timestamps, place prepended history strictly earlier, test both clean and original-applied states, validate SQL before execution, and hold one session-level advisory lock around the complete migration command.

An applied database may contain a migration's schema under an older file hash,
or contain prepended schema without corresponding ledger rows. Drizzle advances
by journal time and can report success while skipping these gaps.

**Why:** RAHAL development contained later migration hashes while permanent
identity columns were absent, and its applied Phase 9 hash differed from the
current file even though the older Health tables existed.

**How to apply:** Compare live columns/tables and applied hashes against every
journal entry before trusting a no-op migration. Never replay or rewrite an
already-applied migration; repair missing shape with a newer idempotent additive
migration, and reconcile only verified pre-existing ledger entries under the
same advisory lock.