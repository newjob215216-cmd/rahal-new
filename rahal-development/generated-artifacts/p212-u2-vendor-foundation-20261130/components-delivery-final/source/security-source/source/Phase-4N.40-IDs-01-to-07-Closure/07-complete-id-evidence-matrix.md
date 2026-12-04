# Complete ID-by-ID evidence matrix

## Executed new branch suite

One completed command runs `contracts40/closure-check.cjs`:

| ID | Checks | Test assertions | Baseline branches | Final ID status |
|---|---:|---:|---|---|
| 01 | 220 | 243 | INSERT/UPDATE/DELETE/NO-OP | BLOCKED — FIXTURE DEFECT |
| 02 | 267 | 285 | INSERT/UPDATE/DELETE/NO-OP | BLOCKED — FIXTURE DEFECT |
| 03 | 212 | 228 | INSERT/UPDATE/DELETE/NO-OP | BLOCKED — FIXTURE DEFECT |
| 04 | 212 | 228 | INSERT/UPDATE/DELETE/NO-OP | BLOCKED — FIXTURE DEFECT |
| 05 | 252 | 270 | INSERT/UPDATE/DELETE/NO-OP | BLOCKED — FIXTURE DEFECT |
| 06 | 220 | 236 | INSERT/UPDATE/DELETE/NO-OP | BLOCKED — FIXTURE DEFECT |
| 07 | 84 | 104 | Claims across three types and four operations; selection/consume races | BLOCKED — FIXTURE DEFECT |
| Total | **1,467** | **1,594** | | |

Assertions here are counted test assertions, not assertions internal to validator implementations. Additional assertions inside `assert.throws` validators are not silently added to the totals.

Each ID has implementation in the new manifest, positive controls, negative controls and actual-manifest false-evidence attacks. Exact named controls are in the execution logs. The manifest implementation exists, but full independent qualification is unfinished for every ID; see Reports 05–06 and `completeness-check.cjs`.

Separate completed commands run:

- Isolation: **13 assertions**.
- Completeness gate: **8 assertions**, which verify the explicitly **BLOCKED** gate, not closure.

New execution totals are **1,488 checks / 1,615 counted assertions across three commands**, not one combined command.

## Required prior suites

All commands, exit codes and raw output filenames are recorded in `evidence/runs.json`.

| Prior group | Reproduced checks |
|---|---:|
| self-check | 77 |
| adversarial-check | 61 |
| contract-completion-check | 58 |
| pi-completion-check | 141 |
| row-effect-check | 966 |
| contracts36, nine commands | 191 |
| contracts37, eleven commands | 134 |
| contracts39, three commands | 84 |

The 191, 134 and 84 values are aggregates of separate completed commands, not independently executed combined suites. Retained blocked gates remain blocked.

`evidence/integrity.json` records exact new file paths and SHA-256 hashes, frozen inventory integrity and retained manifest verification. Its own hash is excluded from its contents.
