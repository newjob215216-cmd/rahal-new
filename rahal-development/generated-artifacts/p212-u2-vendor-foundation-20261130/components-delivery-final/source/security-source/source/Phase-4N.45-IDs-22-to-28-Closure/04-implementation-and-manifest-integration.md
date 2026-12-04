# Implementation and manifest integration

New execution path:

`run.cjs → gate.cjs → registry.cjs → manifest.cjs`

Every counted assertion calls the candidate manifest's accept/reject boundary. No production callback imports or executes this fixture.

| Module | Work performed |
|---|---|
| `manifest.cjs` | Candidate no-row, saved Trash, session command, and finalizer effect representations; separate session/ride/audit/event/Y/publication/receipt dimensions. |
| `vectors.cjs` | Separately authored source and expected objects; independently computed request hashes; no validator-produced expectations. |
| `registry.cjs` | 67 explicit branch checks, including conflict-do-nothing, duplicate suppression, backdating, microseconds, metadata conversion, and deadline examples. |
| `matrix-cases.cjs` | Expected-manifest property corruption, identity/effect substitutions, and mutation-after-expectation checks. |
| `requirements.cjs`, `gate.cjs` | Required inventories and executable references, plus an explicit missing full-input/capture obligation for every ID. |
| `suite.cjs`, `run.cjs` | Named subsets and full fail-closed adjudication. |
| `control-check.cjs`, `isolation-check.cjs` | Negative completeness controls and static/loaded module isolation. |

## Initial defects and continuation corrections

The initial candidate omitted these obligations. The continuation adds:

- `coverage-spec.cjs`: literal source/capture and persisted/response field paths, independently declared command/state combinations, and late-failure obligations.
- `branch-binding.cjs`: source and expected branch binding to the intended inventory ID; an unrelated valid branch cannot satisfy a cell.
- `complete-manifest.cjs`: executable full effect capture, persisted field/type checks, audit createdAt, separate claim/response transitions, wire projection, and explicit unknown committed effects on late failure.
- `complete-vectors.cjs`: oracle constants and separately authored fixture rows, not expectations obtained from execution output.
- `complete-cases.cjs`: per-field cases, all six journal states for each listed command, source-supported no-op cases, restore absent-return cases, and late statement failures.
- `per-id.cjs`: independent execution and adjudication of each ID's full literal inventory.

Legacy checks still execute through `manifest.cjs`. Full checks execute through `complete-manifest.cjs`, which calls the same extracted effect execution function. There is no disconnected validator with different branch effects.

Values that are irrelevant to a branch remain irrelevant: for example, changing an unused audit identifier on a branch with no audit does not fabricate an audit. Captures are EXPECTED fixture data, never proof of native issuance.

No native-authority blocker is used to excuse these pure fixture defects.
