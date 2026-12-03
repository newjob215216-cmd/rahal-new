# Oracle independence and completeness evidence

The new tests use the retained, test-only input/manifest formatter and literal case data. The formatter remains shared; it is not imported by the validator. Expected row values do not come from the validator's projection function.

Fresh construction and recursive freezing address cross-test mutation and nested aliasing. Authority tests construct a fresh expected rollback and independently adjust successful receipt hashes when the raw command changes.

Shared test formatting, request-hash construction and attachment witness construction remain disclosed dependencies. No claim of a wholly independent literal oracle for every requested field or lifecycle state is made.

## Literal completeness matrix

`S` below means the exact ID-prefixed tests listed in Report 06; `A` means the exact ID-prefixed tests listed in Report 03. These references identify actual test names, not a generic “covered” label.

| ID | Fields | Types | Authority | Attachments | Late failure | Child | Y | Publication | Receipt | Negative vectors | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 01 | MISSING | MISSING | A, additional combinations MISSING | Non-attachment type | MISSING | S | S | S | S | S wrong/missing dimensions | BLOCKED — FIXTURE DEFECT |
| 02 | MISSING | MISSING | A, additional combinations MISSING | MISSING | MISSING | S | S | S | S | S wrong/missing dimensions | BLOCKED — FIXTURE DEFECT |
| 03 | MISSING | MISSING | A, additional combinations MISSING | Non-attachment type | MISSING | S | S | S | S | S wrong/missing dimensions | BLOCKED — FIXTURE DEFECT |
| 04 | MISSING | MISSING | A, additional combinations MISSING | Non-attachment type | MISSING | S | S | S | S | S wrong/missing dimensions | BLOCKED — FIXTURE DEFECT |
| 05 | MISSING | MISSING | A, additional combinations MISSING | MISSING | MISSING | S | S | S | S | S wrong/missing dimensions | BLOCKED — FIXTURE DEFECT |
| 06 | MISSING | MISSING | A, additional combinations MISSING | MISSING | MISSING | S | S | S | S | S wrong/missing dimensions | BLOCKED — FIXTURE DEFECT |
| 07 | MISSING | MISSING | A, additional combinations MISSING | MISSING | MISSING | S | S | S | S | S wrong/missing dimensions | BLOCKED — FIXTURE DEFECT |

The requested new executable completeness gate was not completed. The retained blocked gate is rerun; it is not a substitute for that missing gate.

## Exact new execution counts

| Command | Checks | Assertions | Positive vectors | Negative assertions/vectors | Authority-conflict scenarios | Attachment | Late failure | Isolation |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| separation-check | 70 | 114 | 21 | 49 | 0 | 0 | 0 | 0 |
| authority-check | 63 | 126 | 28 | 35 | 35 | 0 | 0 | 0 |

Totals across two commands: **133 checks / 240 assertions**. Categories overlap: authority-conflict scenarios each include a rejected fabricated-success assertion. Do not sum categories as disjoint vectors.

Required prior groups 77, 61, 58, 141, 966, 191, 134, 84 and 1467 are rerun unchanged, alongside retained isolation/completeness commands. Exact commands, exit codes and raw logs are in `evidence/runs.json`. Aggregate groups are not represented as single-command runs.

`evidence/integrity.json` lists exact changed files and SHA-256 hashes and verifies frozen/retained evidence. Its own hash is excluded.
