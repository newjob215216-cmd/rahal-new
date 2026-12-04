# Native DB/driver assumption matrix

Statuses apply only to the stated scope. PROVEN does not mean all future environments or fault families.

| Assumption | Classification | Evidence / required verification |
|---|---|---|
| PostgreSQL 16.10 in retained private runs | PROVEN | Phase 15–18 native version/log/identity manifests |
| pg 8.22.0, pg-pool 3.14.0, Drizzle 0.45.2 identity in retained runs | PROVEN | Runtime manifests and binding hashes |
| READ COMMITTED in retained runs | PROVEN | Queried identity; future fixture must verify its effective isolation |
| Native C/Z, expected command and public status for observed BEGIN/COMMIT/ROLLBACK paths | PROVEN | Correlated journals and executor terminals, not all failure shapes |
| Every residual command/fault result shape, including COMMIT→ROLLBACK tag | REQUIRES NATIVE VERIFICATION | Source comparison is not execution |
| Actual leased-client Drizzle binding for observed executor controls | PROVEN | Retained real binding and successful native commands |
| All actual route query/result mapping and full schema/session behavior | REQUIRES NATIVE VERIFICATION | Full callback fixtures, compatibility branches and statement-time observations |
| Retained normal release and destructive-removal behavior | PROVEN | Scoped successful lease reuse, F1/COMMIT loss removal and old-PID absence |
| R1 successful handoff/removal | UNPROVEN | Evidence instead establishes interrupted handoff and DISPOSITION_UNCONFIRMED |
| Arbitrary synchronous post-removal release failure | UNPROVEN | No supported public native interval established |
| Fatal client error plus pending operation handling in declared F1 | PROVEN | External pending-boundary trace, no literal internal-notification claim |
| Exact F2 executor acknowledgement/admission interval | UNPROVEN | Public protocol/native observations do not locate it |
| Full fixture owner/op uniqueness and users FK enforcement | REQUIRES NATIVE VERIFICATION | Effective catalog constraints plus actual arbitration/rollback/FK behavior; declarations insufficient |
| Multiwaiter and per-route INSERT RETURNING/R semantics | REQUIRES NATIVE VERIFICATION | PI and callback evidence absent |
| Advisory lock-wait diagnostic matching for F1 | PROVEN | Native log plus strict observer tag/PID/epoch/holder validation |
| Residual uniqueness/FK/O lock witnesses | REQUIRES NATIVE VERIFICATION | Advisory tag proof cannot substitute for relation/transaction wait identity |
| General termination semantics across all residual faults | REQUIRES NATIVE VERIFICATION | Preserve observed command, caller knowledge, old backend and pool ownership separately |
| Supported configured timeout applicability for residual target | UNPROVEN | Needs effective non-secret applicability evidence; do not assume or add timeout |

Private-runtime evidence is not proof of production deployment state. Reusing a binary/package version does not waive effective schema/isolation verification in a new full-domain fixture.

No values were obtained from a running database during this phase. The matrix uses immutable prior results and read-only installed-source inspection.
