# Oracle independence and adversarial verification

## Independence

The retained baseline cases contain separate authored domain/publication/receipt literals. New registries never import the row projection function to construct expected values. Request coercion expectations and numeric boundary outputs are authored separately from the validator.

The following shared test construction remains explicitly disclosed:

- The retained test-only input/manifest formatter and independent request hash routine.
- Parameterized field/type test factories, with a separate executable key and fresh input/candidate for each cell.
- An attachment setup formatter using the retained literal claim witness.
- Literal lifecycle sequences and a common source-shaped authority-context formatter.

These are not validator-generated expected values. A generic test count or one wrong-type case does not satisfy other fields.

Reference-independence cells independently mutate input, nested request payload, claim and authority declarations after expected-state construction. They assert the expected state is unchanged, attempt prohibited writes to recursively frozen expected state, and invoke the actual manifest. Non-attachment cases additionally reject fabricated claim effects.

The 140 separation/independence checks contain 209 assertions. Another 140 branch cells cover all four operations and required child/Y/publication/receipt dimensions. Expected evidence remains EXPECTED; no native flag, PID or transaction ID can promote it.

## Executed commands

Exact commands, exits and raw logs are in `evidence/runs.json`.

| New command | Checks | Test assertions |
|---|---:|---:|
| `suite.cjs field` | 2,963 | 2,991 |
| `suite.cjs attachment` | 114 | 204 |
| `suite.cjs late` | 36 | 72 |
| `suite.cjs authority` | 308 | 441 |
| `suite.cjs separation` | 140 | 209 |
| `gate-check.cjs` | 11 outer controls | 15, including 4 nested test assertions |
| `gate-integrity-check.cjs` | 4 outer controls | 16,232, including 16,224 nested assertions from four full-gate runs |
| `isolation-check.cjs` | 12 | 12 |
| `run.cjs` | 3,701 | 4,057 |

These executions overlap. Their sum is not a unique-vector count. Validator-internal assertions are not added to test-assertion counts.

All required prior groups **77, 61, 58, 141, 966, 191, 134, 84 and 1467** reproduced successfully. The 191/134/84 values aggregate separate retained commands. Their original runners report checks, not a separately instrumented internal assertion total; none is invented here. The retained 1,467-check command reports 1,594 assertions. Phase 4N.41's 70/114 and 63/126 check/assertion commands were also reproduced.

Retained completeness commands still print their retained blocked conclusions. They were not rewritten to claim this phase's result.

## Isolation and integrity

The new isolation suite statically checks the module graph and compares the actually loaded module cache. It uses no module-loader hooks or runtime instrumentation. It rejects network, process, DB, authentication and production imports.

An initial isolation check failed because a lazily loaded requirements module was not yet in the cache. The suite was corrected to exercise that import before comparison and passed. The failed attempt is preserved separately, not presented as successful evidence.

The final integrity manifest records all changed files and hashes, the frozen inventory hash and retained-file verification. No retained evidence was edited.
