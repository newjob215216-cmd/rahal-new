# Executable completeness matrices

The initial run executed 193 cells and left seven aggregate obligations missing. Its evidence is unchanged. The continuation fills those obligations and adds independently enumerated source/capture, persisted/response field, state, and late-failure cells.

| ID | Previously executed | Newly executed | Total required/executed | Missing |
|---|---:|---:|---:|---:|
| 22 | 25 | 188 | 213 | 0 |
| 23 | 25 | 103 | 128 | 0 |
| 24 | 27 | 193 | 220 | 0 |
| 25 | 25 | 141 | 166 | 0 |
| 26 | 28 | 194 | 222 | 0 |
| 27 | 34 | 155 | 189 | 0 |
| 28 | 29 | 160 | 189 | 0 |
| Total | 193 | 1134 | 1327 | 0 |

`requirements.cjs` and `coverage-spec.cjs` declare obligations independently of execution output. The expanded export is `evidence/continuation/coverage-matrix.json`. Every cell has an ID, requirement, test reference, assertion reference, and boundary. `complete/*` references execute the full boundary through the same extracted manifest effect engine.

Literal source paths cover identity, motorcycle context, commands, client/server times, applicable persisted source rows, and captures. Literal output paths cover persisted fields, receipt transitions, and response fields. The deeper output-dimension checks additionally traverse nested payload and annotation fields.

State coverage enumerates all six journal states for each applicable command. START's absent-session positive is separate from its six existing-session rejections. Finalization is the internal STOPPING boundary, not a public command or an invented transition from every state.

The gate checks the exact required-effect list and missing cells. It rejects invalid references, metadata-only registrations, zero-assertion tests, wildcards, duplicate references/functions, and cross-ID branch substitution. Each per-ID executable gate checks the full required inventory, not a filtered subset.

Negative controls remove a required cell or reference, invalidate a reference, substitute another branch, drop effects, and test metadata/zero-assertion/duplicate/wildcard registrations. Each ID is restored before final adjudication. These are temporary controls; no broken cell remains active.
