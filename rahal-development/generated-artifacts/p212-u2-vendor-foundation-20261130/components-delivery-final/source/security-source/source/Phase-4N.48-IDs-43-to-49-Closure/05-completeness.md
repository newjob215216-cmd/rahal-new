# Completeness matrix

## Current continuation matrix

All 14 exact obligations in Report 02 execute. Remaining mandatory obligations: **0**.

| ID | Original cells retained | New cells | Total cells | Assertions | Status |
|---|---:|---:|---:|---:|---|
| 43 | 5 | 105 | 110 | 555 | CLOSED |
| 44 | 5 | 318 | 323 | 1890 | CLOSED |
| 45 | 5 | 290 | 295 | 1722 | CLOSED |
| 46 | 5 | 261 | 266 | 1548 | CLOSED |
| 47 | 5 | 304 | 309 | 1806 | CLOSED |
| 48 | 5 | 318 | 323 | 1890 | CLOSED |
| 49 | 5 | 40 | 45 | 213 | CLOSED |
| Total | 35 | 1636 | 1671 | 9624 | CLOSED |

Final declarations: `evidence/continuation/adjudicated-matrix.json`. Execution: `adjudicated-gate.json`. Concrete trace: `adjudicated-trace.json.gz`, with 2032 distinct evaluations and links resolving for all 1671 cells.

Assertions include repeated mandatory suites and field-attack baselines. They are not unique business scenarios. Earlier continuation runs remain separate; their totals are not added to the final run.

## Original blocked matrix (historical)

Each ID retains five new candidate cells: positive, false-field, false-response, independence and asymmetry.

The following exact obligations remain unregistered. Prefix references with their ID and `/`.

| ID | Missing executable obligations |
|---|---|
| 43 | complete-codec-default-and-rounding-matrix; independent-date-route-semantic-comparison |
| 44 | full-preparation-and-attempt-composition; caller-generated-replay-failure-lifetime |
| 45 | full-insert-eligible-mileage-Y-receipt-composition; all-duplicate-no-row-late-failure-branches |
| 46 | receipt-free-insert-duplicate-error-matrix; full-domain-Y-response-fields |
| 47 | full-garage-classification-branch-composition; prior-Y-epoch-clock-relationships |
| 48 | contextual-hash-historical-wire-wrapper; probe-final-replay-and-termination-composition |
| 49 | complete-create-capture-caller-distinction; create-retry-lifetime-and-generation-composition |

Total: 49 declared requirements, 35 candidate cells, 14 missing obligations. The broad missing obligations still require decomposition into concrete field/input/state/composition cells.

`evidence/coverage-matrix.json` declares references and `evidence/gate-result.json` records execution. There is not yet a complete concrete-input/observed-effect trace for every mandatory requirement. This is a fixture defect, not a native-environment blocker.
