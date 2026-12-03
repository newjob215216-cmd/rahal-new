# Per-ID verification

## Continuation verification

All seven IDs are **CLOSED**, with exact totals in Report 05 and exact mandatory references in Report 02.

| ID | Input/state/composition and field coverage |
|---|---|
| 36 | Default/null/empty/string/boolean/numeric mileage, full parent/child fields, supplied/generated identity, existing skip, insertion conflict and ordered late failures |
| 37 | Service absent/present/object/array/coercions/errors, rounding, upper/current and lower/history bounds, foreign history exclusion, generated maintenance, optional completion key, duplicate skip |
| 38 | Full profile defaults and generated fields, configuration scope, existing/concurrent conflict no-op, created/existing parent composition |
| 39 | Included entitlement presence/conflict, purchased and premium filters, all granting subscription statuses and expiry boundaries, deterministic assignment/promotion/no-demotion, available/exhausted capacity and catalog precedence |
| 40 | Full parent result/wire fields, created-only Y/publication and captured cursor/time, existing-before/after combinations, receipt-bearing/free service and parent creation |
| 41 | Contextual hash and pre-replay guards, competing guard errors, authentication/configuration truth, historical owner response, early/late replay, owner acquisition failure, mismatch/missing prior, fresh/receipt-free wrapper |
| 42 | Required/optional/ignored fields, generated/caller/empty ID, Date/numeric/string/PG/microsecond normalization, defaults/null/undefined, numeric limits, aliases/coordinate bounds/telemetry, null points, route length/order and operation bounds |

Every ID executes independent oracle and negative/false-evidence checks. Late-failure commitment remains NOT ESTABLISHED. No source epoch key is invented for receipts; parent publication uses source clearEpoch default 0.

`evidence/continuation/adjudicated-runs.json`: **16 commands, all exit 0**—five retained regressions, combined gate, controls, isolation, source binding and seven per-ID gates. The separately executed trace writer and trace-integrity check also succeeded (`trace-validation.json`).

Retained counts remain 12 service checks, seven classification checks, 27 prepared-JSON payload checks, and the previous Phase 4N.46 gate/isolation. They are not counted as new coverage. Per-ID and nested reruns are not added again to the combined 17496 total.

## Original blocked execution (historical)

| ID | Cells | Assertions | Missing | Status |
|---|---:|---:|---:|---|
| 36 | 5 | 6 | 2 | BLOCKED — FIXTURE DEFECT |
| 37 | 5 | 6 | 2 | BLOCKED — FIXTURE DEFECT |
| 38 | 5 | 6 | 2 | BLOCKED — FIXTURE DEFECT |
| 39 | 5 | 6 | 2 | BLOCKED — FIXTURE DEFECT |
| 40 | 5 | 6 | 2 | BLOCKED — FIXTURE DEFECT |
| 41 | 5 | 6 | 2 | BLOCKED — FIXTURE DEFECT |
| 42 | 5 | 6 | 2 | BLOCKED — FIXTURE DEFECT |

For every ID, input, persisted-field, response, generated-value, state, authority/identity/epoch and negative coverage remain partial. Two false-evidence mutations execute per ID. Selected oracle-independence checks pass; exhaustive oracle coverage is not established. Complete composition, receipt/publication/Y relationships and late failures remain missing as applicable, with exact references in Report 05.

`evidence/final-runs.json` records 16 commands. Eight exit zero: five retained regression commands, controls, isolation and source binding. The combined gate and seven per-ID gates exit one because mandatory coverage is missing.

Retained results: 12 initial-service checks; seven classification checks; 27 prepared-JSON legacy payload checks; Phase 4N.46 combined gate 1322 cells/3868 assertions; its isolation eight top-level checks. These pass without reopening prior IDs and are not counted as new coverage.

New combined execution: **35 cells/42 assertions**. Per-ID reruns and nested control/isolation executions overlap and are not added to that total.
