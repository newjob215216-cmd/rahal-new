# Controls and isolation

## Continuation controls

**44 completeness-control assertions passed.** In addition to the retained controls, every ID is tested with a required cell removed and with a full obligation replaced by a smaller legacy candidate. Both prevent closure; the restored gate closes.

False-evidence cases include omitted persisted/default/generated fields, fabricated responses, generated-ID and timestamp substitution, incorrect receipts and publication relationships, and an invented empty committed-effects ledger. Branch cases explicitly separate capacity exhausted/available, creation permitted/rejected, service coercion, profile conflict, existing-parent skips and contextual replay mismatches.

**Eight top-level isolation assertions passed**, with 17496 separately reported nested assertions. **Six source-binding assertions passed**. Source-binding markers are drift checks, not a substitute for the exact-source integrity record and concrete trace.

Trace link validation passes for all 3197 cells. Protected-source, inventory and historical-evidence hashes are independently checked in `evidence/continuation/integrity.json`.

## Original control execution (historical)

Each ID has two executed false-evidence cases: fabricated persisted output and fabricated response. The independent positive oracle is rerun after a source identity mutation and must reject the stale expectation. Branch-specific cases test selected conflicts, skips, optional receipt absence or parser rejection.

These are not complete negative/authority/epoch/generated-value matrices. Full composition and late-failure evidence are missing.

Completeness controls: **30 outer assertions passed**. Missing references, metadata-only values, assertion-free functions and duplicate functions are rejected. The implemented subset is restored; the full gate remains blocked.

Isolation: **8 top-level assertions passed**, plus a separately reported nested 42-assertion execution. Static qualification import graph equals loaded module cache. Network, database and process imports are rejected by the checker; no runtime hooks are installed.

Source binding: **6 read-only assertions passed**. File-integrity checks are recorded separately. No app restart, UI change, screenshot or native connection is applicable to these pure fixtures.
