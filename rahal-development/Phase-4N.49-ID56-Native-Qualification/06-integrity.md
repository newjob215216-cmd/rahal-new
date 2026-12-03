# 06 — Protected files and prior evidence

`evidence/entry-hashes.json` captures 3,259 file hashes before report creation. It covers prior Phase-4N directories, qualification fixtures, API source, mobile files and lib files, excluding dependency/build caches, symlinks and environment files.

This includes prior Phase 4N.49 blocked/continuation evidence, cursor-feasibility reports, Phase 4N.48 evidence and the frozen inventory. No previous artifact was overwritten.

`evidence/final-integrity.json` records the comparison against that entry manifest, plus comparison against the prior continuation-2 file/source hashes and frozen-inventory hash. These are file-integrity checks, **not native assertions**.

Only this new report/evidence directory was written. Production source, Health, database schema/migrations, executor semantics, production infrastructure, frozen inventory and prior evidence were not modified. No rebase or task-resolution operation was performed.
