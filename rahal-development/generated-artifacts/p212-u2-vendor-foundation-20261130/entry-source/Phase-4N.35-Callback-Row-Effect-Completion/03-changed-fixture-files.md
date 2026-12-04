# Changed files and integrity

## Fixture files

Modified:

- `.qualification/phase4n24/domain-effects.cjs` — exposes the typed projection API lazily without relaxing the legacy label-only path.

Added:

- `.qualification/phase4n24/row-effect-check.cjs` — independent literal projections, semantic result assertions, adversarial mutations and module-graph assertion.
- `.qualification/phase4n24/rows/core.cjs` — closed structures and common projection envelope.
- `.qualification/phase4n24/rows/index.cjs` — five explicit callback maps and row-set duplicate/count checks.
- `.qualification/phase4n24/rows/receipt.cjs` — owner/operation/hash/status/response projection.
- `.qualification/phase4n24/rows/motorcycle.cjs` — creation, ownership, mileage event, profile and service projections.
- `.qualification/phase4n24/rows/legacy.cjs` — ride and mileage projections.
- `.qualification/phase4n24/rows/raw.cjs` — session, saved ride, mileage and discard-audit projections.
- `.qualification/phase4n24/rows/sync.cjs` — profile, audit and bounded schedule projections.
- `.qualification/phase4n24/rows/clear.cjs` — epoch and tombstone projections.
- `.qualification/phase4n24/rows/publication.cjs` — selected publication headers, not complete Y row contracts.

The eight reports in this directory and generated evidence files are also new. Project verification memory records the durable distinction between unfinished pure contracts and unavailable native proof.

## Hashes

`evidence/baseline.json` records entry HEAD and SHA-256 of every existing tracked file. `evidence/final-integrity.json` lists exact changed/added paths and SHA-256 values and verifies that no other baseline file changed. The final manifest excludes itself to avoid a self-referential digest.

No previously retained evidence file is changed. The failed initial post-change self-check log is preserved. Nothing was committed or merged by this work.
