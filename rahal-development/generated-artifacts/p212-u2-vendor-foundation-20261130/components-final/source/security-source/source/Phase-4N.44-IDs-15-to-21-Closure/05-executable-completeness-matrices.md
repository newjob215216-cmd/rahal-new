# Executable completeness matrices

The literal obligation inventories are in `requirements.cjs` and `field-spec.cjs`. Each expanded cell contains ID, requirement, unique test reference, assertion reference, and the tested manifest boundary. `evidence/coverage-matrix.json` contains the expanded matrix and required-effect lists. The final executed version is `evidence/final-gate-result.json`.

| ID | Required cells / executable references |
|---|---:|
| 15 | 86 |
| 16 | 89 |
| 17 | 91 |
| 18 | 90 |
| 19 | 81 |
| 20 | 81 |
| 21 | 165 |
| Total | 683 |

Every reference executes a synchronous function through the intended callback's manifest. Positive calls must match the callback assigned to the ID and return the EXPECTED/non-native result. Negative calls must throw at that same boundary. A helper-only or zero-assertion function cannot discharge a cell.

The gate rejects missing cells, missing/invalid test references, wildcard references, duplicate references, duplicate function reuse, duplicate assertion references, wrong boundary metadata, missing required-effect lists, metadata-only implementations, and tests without manifest assertions. It compares a submitted matrix with the independent required inventory rather than trusting the submitted list as the definition of completeness.

The four gate statuses are `CLOSED`, `BLOCKED`, `MISSING_COVERAGE`, and `INVALID_TEST_REFERENCE`. Only `CLOSED` maps to ID closure.

## Negative completeness controls

For every ID, controls remove a registered reference, replace it with null/metadata/no-assertion implementations, duplicate a function reference, remove a required matrix cell, and empty the required-effect list. The restored full matrix for that ID must return CLOSED. Controls execute one complete ID at a time to avoid rerunning unrelated IDs. Final all-ID adjudication is a separate complete run.

Eight outer control assertions per ID produce 56 outer assertions. Nested manifest assertion attempts are reported separately in the raw control log; they are not added to the final gate's assertion count.
