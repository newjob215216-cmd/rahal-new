# Implementation and manifest integration

The execution path is `run.cjs → gate.cjs → registry.cjs → manifest.cjs`. Named suites use the same registry and manifest. They are filtered executions, not alternative validators or independent closure gates.

| Module | Responsibility |
|---|---|
| `manifest.cjs` | Closed command/receipt/clear/tombstone boundary, callback identity, input/expectation reference separation, historical replay, error/termination representation, and response-projection integration. |
| `history-route.cjs` | Ordered history-route guards and exact rejection response. |
| `replay-route.cjs`, `authority-input.cjs` | Route-specific replay denials, immutable-service priority, service/nonservice asymmetry, and the six additional source-denied fields. |
| `clear-manifest.cjs` | Full supplied motorcycle rows, two-loop Y states/publications, selection, privacy, count, epoch, receipt, and captured persisted/generated fields. |
| `presentation.cjs` | Existing response-only annotations; does not write receipt/domain metadata. |
| `vectors.cjs`, `clear-vectors.cjs`, `extended-vectors.cjs` | Separately authored source contexts and literal expected manifests, including overlap and prior-revocation baselines. |
| `history-cases.cjs`, `authority-cases.cjs`, `presentation-cases.cjs`, `selection-cases.cjs` | ID-specific guard, projection, selector, tombstone, session, and capture tests. |
| `matrix-registry.cjs`, `exhaustive-fields.cjs` | Literal-path field cases, false-evidence mutations, and recursive corruption of independently authored expected manifests. |
| `requirements.cjs`, `field-spec.cjs` | Required ID cells and required-effect inventories, independent of validator output. |
| `gate.cjs`, `control-check.cjs`, `isolation-check.cjs`, `suite.cjs`, `run.cjs` | Executable adjudication, fail-closed controls, import isolation, and reproducible commands. |

## Important distinctions

- Receipt replay has no fresh domain/Y/publication effects and no invented current-bike ownership gate.
- Clear's SQL NULL selection and overlapping entity loop are not collapsed into a universal bike deletion.
- Overlap expectations preserve both Y writes and both different change payloads. Nonconsecutive generated cursors are allowed.
- Privacy revocation keeps prior nonnull revocation times, changes only selected ACTIVE sale/transfer rows, and does not unlink unrelated evidence.
- No-row ride handling distinguishes missing Ride, prior live Y, prior tombstone, motorcycle identity, owner identity, operation identity, Y epoch, publication, and receipt. A tombstone acknowledgement is not a persisted Ride.
- Compatible sessions remain unchanged. STOPPING/discard-audit work remains outside this phase.
- Receipt creation and change creation captures do not substitute for motorcycle, Y, or session identity.
- Rollback tests describe conditional expected outcomes; they do not establish native termination.

All new files and their exact hashes are enumerated in `evidence/integrity.json`.
