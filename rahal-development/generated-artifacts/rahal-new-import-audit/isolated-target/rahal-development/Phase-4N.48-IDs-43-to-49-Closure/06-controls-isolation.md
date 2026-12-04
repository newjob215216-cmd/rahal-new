# Controls and isolation

## Continuation verification

**58 completeness-control assertions passed.** Each of the 14 mandatory references is tested with its required cell removed and with the smaller legacy candidate substituted. Both block closure. Missing/metadata-only/empty/duplicate functions remain rejected, as do altered declarations. Restoring the complete inventory closes the gate.

**Eight isolation assertions passed**, separately from 9624 nested fixture assertions. **Eight source-binding assertions passed.** Source markers are drift checks, not semantic proof; exact source bytes and protected-file checks are recorded in `evidence/continuation/integrity.json`.

The concrete trace writer and link check succeeded for all 1671 cells. Typed trace serialization prevents Date instances, undefined and non-finite values from being silently collapsed in evidence.

No application imports, runtime hooks, database/network calls or native qualification were introduced into the candidate dependency graph.

## Original blocked controls (historical)

The gate rejects missing functions, metadata-only entries, assertion-free tests, reused functions and altered cell declarations. An implemented subset may pass; full closure still requires all frozen obligations.

Each ID has false-output/native-proof attacks and an input substitution against a previously accepted independent expectation. These are partial adversarial coverage, not full field-level or authority/epoch coverage.

Isolation walks the local static import graph and compares it with the loaded cache, rejects network/database/process imports and installs no runtime hooks. Source-binding checks read source text without importing the application.

Final executed counts and exit statuses are retained in `evidence/adjudicated-runs.json`; the original command attempt remains in `final-runs.json`. Protected-file and historical-evidence hashes are separately recorded in `evidence/integrity.json`.
