# Adversarial results

## Execution provenance

Before editing, the four existing commands completed successfully:

| Command suffix under `.qualification/phase4n24/` | Completed checks |
|---|---:|
| self-check.cjs | 77 |
| adversarial-check.cjs | 61 |
| contract-completion-check.cjs | 58 |
| pi-completion-check.cjs | 141 |

Raw outputs are `evidence/before-*.log`. These are separate executions, not an invented combined suite.

An initial new-row run completed 889 checks with 38 literal positive fixtures (`evidence/row-effect-check.log`). Subsequent hidden/symbol-field and module-graph checks expand that scope. Final command counts and successful exit are recorded in `evidence/final-runs.json` with per-command logs; those final results supersede the earlier new-row count.

Final successful separate runs: **77**, **61**, **58**, **141**, and **966** new row-effect checks. The new suite still has **38 literal positive fixtures**; the larger count includes repeated schema/adversarial checks, not 966 distinct business scenarios. All five final commands exited 0 with completion footers.

## Preserved failed run

`evidence/after-self-check.log` records a real unsuccessful run: eagerly importing the new `rows/` modules violated the old self-check's immediate-directory module-cache assertion. The fixture export now loads the new API only when called. The new suite calls that public API and independently checks an explicit closed module-file inventory, including its subdirectory. The old assertion was not weakened.

## New attacks

For each literal projection: missing mutation, unknown effect, wrong identity/motorcycle/owner/epoch, wrong mileage projection, invented history/privacy/Y/receipt/Health resource, cross-callback label, arbitrary unchanged shape, extra field, observed:true, loss of null, duplicate row, absent row, inherited object, hidden/symbol extras, unknown input field and numeric coercion are rejected.

Every callback has literal unprefixed/prefixed receipt positives and replay-with-null response coverage. Fresh receipts additionally reject wrong operationId, ownerId and requestHash.

## What these checks do not establish

The attacks mutate expected records, not a real operation path. They show projection sensitivity only. They do not execute product mutations, prove authorization, validate full request hashes, establish SQL equality/null semantics, observe privacy, prove pool disposition or establish xid.

High counts do not complete untested branches. Wrong-resource tests are not full semantic tests for the real alternate resource. The complete cross-effect omission, per-field coercion, real alternative-callback and branch-level matrices remain unfinished. Report 05 remains controlling for coverage.
