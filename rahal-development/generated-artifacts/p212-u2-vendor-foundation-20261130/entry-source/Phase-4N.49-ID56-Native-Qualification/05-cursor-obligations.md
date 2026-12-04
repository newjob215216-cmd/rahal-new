# 05 — Committed, wire, replay and failure obligations

Frozen ID 56 remains unchanged at `Phase-4N.38-Callback-Manifest-and-Branch-Closure/01-frozen-remaining-gap-inventory.md:101`.

Source facts remain: `lib/db/src/schema/rahal.ts:274–282` and migration `0001_sync_foundation.sql:13–22` define PostgreSQL identity generation. `artifacts/api-server/src/lib/syncPrimitives.ts:39–55` omits cursor from the insert. These definitions are not runtime allocation evidence.

For every callback:

- Committed cursor capture: **not executed; unproven**.
- Independent linkage to the correct owner/entity/publication and transaction result: **not executed; unproven**.
- Applicable wire relationship: **not executed; unproven**. Existing sync pull exposes cursor in source (`routes/sync.ts:106–125`); no pull request occurred.
- Applicable replay/duplicate behavior: **not executed; unproven**. No source behavior was assumed to be an observed result.
- Required failure/rollback behavior: **not executed; unproven**.
- Ordered cursor observations where required: **none**. No universal PostgreSQL ordering assertion is made.

No attempt was made to observe a pre-rollback allocated cursor. The current insert acknowledgements and committed-row observer do not supply such a value. A future campaign must record **BLOCKED — PRE-ROLLBACK CURSOR NOT OBSERVABLE** if it reaches that obligation without admissible direct observation. This campaign stopped earlier at the route gate; it does not claim a failed native rollback experiment.

No UUID, operation/entity ID, timestamp, scripted value, MAX(cursor), sequence counter or inferred gap was used as cursor evidence.
