# Completeness matrix

The original matrix remains at `evidence/coverage-matrix.json`. The expanded matrix is `evidence/continuation/coverage-matrix.json`. Original results remain 49 executed cells and 16 missing obligations; continuation results do not rewrite them.

| ID | Exact formerly missing obligations | Continuation status |
|---|---|---|
| 29 | full-ride-validation-defaults; positive-mileage-returned-row-and-receipt; save-state-and-late-failure-matrix | All registered and executed |
| 30 | all-subsequent-command-compositions; audit-conflict-and-late-failure-composition | All registered and executed |
| 31 | full-ride-session-codec-fields; independent-instant-boundary-matrix | All registered and executed |
| 32 | terminal-guard-error-order; receipt-physical-and-wire-wrappers; termination-qualified-rollback-matrix | All registered and executed |
| 33 | full-persisted-motorcycle-defaults; generated-public-private-identity-integration | All registered and executed |
| 34 | full-reservation-persisted-fields; publication-result-and-exhaustion-integration | All registered and executed |
| 35 | full-ownership-defaults; ownership-reservation-branch-integration | All registered and executed |

| ID | Previous cells | New cells | Total required/executed | Missing |
|---|---:|---:|---:|---:|
| 29 | 7 | 185 | 192 | 0 |
| 30 | 7 | 97 | 104 | 0 |
| 31 | 7 | 184 | 191 | 0 |
| 32 | 7 | 189 | 196 | 0 |
| 33 | 7 | 206 | 213 | 0 |
| 34 | 7 | 206 | 213 | 0 |
| 35 | 7 | 206 | 213 | 0 |
| Total | 49 | 1273 | 1322 | 0 |

Literal field and input paths are declared independently from execution results. State lists, command lists, captures, guards and false-evidence cases each have concrete references. Final per-cell assertion results are in `evidence/continuation/adjudicated-gate.json`; the earlier continuation run remains in `gate-result.json`.

The gate rejects missing cells, missing references, non-functions, reused functions, assertion-free tests and wrong expanded boundary kinds. Controls remove required cells and substitute a legacy example; both must prevent closure. Restored full inventory passes.
