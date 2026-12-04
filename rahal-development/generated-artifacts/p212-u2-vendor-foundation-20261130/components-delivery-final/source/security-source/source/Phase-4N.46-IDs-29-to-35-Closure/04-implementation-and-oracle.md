# Implementation and independent oracle

The continuation executes through the original `manifest.cjs` boundary. Expanded boundary kinds are ID-bound, so a smaller legacy example cannot satisfy a full-field obligation.

| IDs | Implementation | Independent expectations |
|---|---|---|
| 29/31/32 | `ride-complete.cjs` | `ride-vectors.cjs`, `ride-cases.cjs` |
| 30 | `composition.cjs` | `composition-cases.cjs` |
| 33/34/35 | `create-complete.cjs` | `create-vectors.cjs`, `create-cases.cjs` |

Expectations are authored rows, response objects, state transitions and literals—not outputs obtained by calling the implementation. Independent raw-body hashing remains separate from implementation hashing. Shared input/oracle object identities are rejected. Full comparisons include physical fields and response fields.

SAVE covers full ride/session fields, positive and zero mileage, returned motorcycle absence, stored receipt transitions, annotated response, state rejection, conflict and late failures. Its Y and publication arrays must remain empty.

Composition executes finalization followed by each declared command, including restore, duplicate discard, no-row saved deletion, saved-row conflict and errors. The audit and command effects are not tested separately and then claimed as a composed execution. The finalizer has no receipt.

Creation coverage composes catalog, reservation, parent, ownership and parent-publication boundaries. It includes generated/supplied private identity, public identity attempts, existing-private returns, default and explicit field values, ownership-table absence/conflict, exhaustion and late failure. Full source-default SQL timestamps and separate application Y time are retained.

The create scope is explicitly `catalog-parent-reservation-ownership-publication`. Initial mileage-event hashing, initial service, knowledge profiles and optional create-operation receipt behavior belong to subsequent frozen IDs and are not newly implemented here. Returned parent/wire projections assume the remaining source continuation succeeds; this is not whole-callback or native qualification.

Captured SQL/UUID/cursor values are synthetic EXPECTED inputs. They are checked against independently authored expected effects and relationships, not advertised as native issuance. Late failures leave committed effects “not established.”
