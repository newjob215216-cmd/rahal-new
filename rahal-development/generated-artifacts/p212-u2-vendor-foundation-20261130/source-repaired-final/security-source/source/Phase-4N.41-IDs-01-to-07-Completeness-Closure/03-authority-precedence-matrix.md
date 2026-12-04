# Authority-precedence matrix

`contracts41/authority-check.cjs` invokes the actual retained manifest. Each test name is prefixed by the literal ID 01–07.

| Case suffix | Constructed condition | Expected disposition |
|---|---|---|
| A-only-trusted | Existing trusted owner/bike; no client ownership declaration | INSERT |
| B-only-lower-source | Client owner declaration without selected bike | NOT_FOUND rollback |
| C-agreement | Client owner declaration agrees with trusted owner | INSERT; trusted owner unchanged |
| D-disagreement | Client owner declaration disagrees | INSERT; client owner field ignored, request hash still includes it |
| E-trusted-source-missing | No selected bike | NOT_FOUND rollback |
| F-owner-override-attempt | Client owner fields at root and in data | INSERT under trusted owner, no ownership reassignment |
| G-forbidden-authority-assignment | Client `verified` field | Evidence denial for maintenance/document, odometer-authority denial for other selected types |
| H-conflicting-owner-and-epoch | Wrong owner and stale clear epoch | CLEAR_EPOCH_CONFLICT before owner lookup |
| I-conflicting-motorcycle-identity | Wrong requested motorcycle | NOT_FOUND rollback |

For each rejecting scenario, a fabricated successful manifest is also rejected.

Source anchors: `artifacts/api-server/src/routes/sync.ts:151–202,204–259`. These tests model an EXPECTED trusted context; they do not authenticate it. Scenario G tests a forbidden **command declaration**, not a legitimate independent verifier overriding a server rule.

**Remaining:** full immutable/evidence/preclaim precedence combinations, retained metadata conflicts and all source-specific authority cases required by the brief. Nine scenario labels do not prove exhaustive authority closure.
