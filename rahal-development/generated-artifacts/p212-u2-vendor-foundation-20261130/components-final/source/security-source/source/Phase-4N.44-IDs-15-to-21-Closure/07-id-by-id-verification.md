# ID-by-ID verification

Final detailed execution: `evidence/final-gate-result.json`. Exact commands and process exit codes: `evidence/final-runs.json`.

| ID | Cells | Executable tests | Manifest assertions | Positive vectors | Negative vectors | False-evidence vectors | Completeness controls | Status |
|---|---:|---:|---:|---:|---:|---:|---|---|
| 15 | 86 | 86 | 362 | 27 | 314 | 21 | 8 passed; restored CLOSED | CLOSED |
| 16 | 89 | 89 | 503 | 33 | 447 | 23 | 8 passed; restored CLOSED | CLOSED |
| 17 | 91 | 91 | 3222 | 31 | 3174 | 17 | 8 passed; restored CLOSED | CLOSED |
| 18 | 90 | 90 | 4062 | 25 | 4021 | 16 | 8 passed; restored CLOSED | CLOSED |
| 19 | 81 | 81 | 7032 | 36 | 6979 | 17 | 8 passed; restored CLOSED | CLOSED |
| 20 | 81 | 81 | 499 | 23 | 461 | 15 | 8 passed; restored CLOSED | CLOSED |
| 21 | 165 | 165 | 3950 | 83 | 3849 | 18 | 8 passed; restored CLOSED | CLOSED |
| Total | 683 | 683 | 19630 | 258 | 19245 | 127 | 56 passed | CLOSED |

Vector columns count successfully asserted candidate evaluations, not unique business scenarios. Negative and false-evidence columns are disjoint. Multiple candidates can execute inside one cell. Gate assertions count each manifest accept/reject evaluation once; internal validator comparisons are not inflated into additional assertions.

## Named suites

Prefix: `node .qualification/phase4n24/contracts44/`.

| Command suffix | Checks | Manifest assertions |
|---|---:|---:|
| `suite.cjs manifest` | 51 | 18977 |
| `suite.cjs field` | 527 | 19389 |
| `suite.cjs authority` | 51 | 73 |
| `suite.cjs separation` | 56 | 56 |
| `suite.cjs tombstone` | 165 | 3950 |
| `suite.cjs clear` | 262 | 14316 |
| `suite.cjs independence` | 21 | 42 |
| `run.cjs` | 683 | 19630 |

These scopes overlap and must not be summed into an invented combined execution.

`control-check.cjs` runs 56 outer assertions and 156953 nested manifest assertion attempts. `isolation-check.cjs` runs ten top-level checks, with 152 isolation assertion attempts including graph checks, and a separate 19630-assertion full manifest execution. Isolation verifies the static fixture-only module graph, actual loaded module cache, and denial of network/process/database/authentication/application-module imports. No runtime loader hooks are used.

## Retained regressions

All 45 commands from the Phase 43 regression index were reproduced successfully. This includes the base fixture, Phase 36/37/39 checks, Phase 40 closure/isolation/completeness, Phase 41 separation/authority, all Phase 42 field/attachment/late/authority/separation/gate/isolation commands, and Phase 43 gate/isolation/closure.

Notable independent runner results:

- Phase 42 full gate: 3701 checks, 4057 assertions, zero missing or failed cells.
- Phase 43 full gate: 314 checks, 403 assertions, CLOSED.
- Phase 43 controls: 64 outer assertions and 24145 nested attempts.

The full 55-command final index records exact paths, arguments, raw logs, runner summaries, and zero exit codes. Historical regression runners that report BLOCKED for their earlier scope are preserved as such; a successful regression process is not a new closure claim for that historical scope.
