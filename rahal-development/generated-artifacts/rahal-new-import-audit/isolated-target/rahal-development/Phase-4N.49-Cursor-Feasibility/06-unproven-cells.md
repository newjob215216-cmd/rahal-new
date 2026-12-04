# 6. Proven portions and exact unproven cells

Already established: identity-column definition; source omission of cursor in publication inserts; separation from entity/operation/UUID identity; cursor-free mutation response shapes; sync-pull cursor selection/ordering logic; existing non-cursor sandbox composition claims. These are not actual allocation observations.

For **each of the five callbacks**, all the following actual-cursor evidence cells remain unproven:

| Cell | Required observation |
|---|---|
| C1 allocation/provenance | Real database-issued cursor tied to that invocation and each applicable publication, not an application or fixture-assigned token |
| C2 persistence/identity | Lossless persisted cursor and full associated owner/entity/operation/revision/payload; independently correlate with Y and receipt where applicable |
| C3 wire | Cursor absent from the mutation response; actual sync-pull cursor/changes relationship, including empty pull and selection/order boundaries where applicable |
| C4 duplicate/replay | Applicable duplicate/matching-receipt replay leaves the publication set unchanged; capture actual before/after state rather than predicting a sequence value |
| C5 failure/termination | Applicable rejected/failed operations' durable row outcomes after evidenced termination; distinguish “no committed row” from “no allocation” |

Callback-specific subcells:

- **Sync mutate:** direct and helper publication branches; revision/Y linkage; receipt replay/conflict and failure.
- **Sync clear:** each motorcycle and other-entity deletion publication; clearEpoch linkage; empty clear; no replay increment/publication.
- **Raw ride:** each publishing command/state branch and all rows it emits; session/official-ride/mileage relationships; replay and failure.
- **Motorcycle create:** inserted parent publication versus existing-parent/replay absence; optional receipt; late failure.
- **Legacy ride create:** ride plus applicable motorcycle publication on nonduplicate insertion; duplicate/replay absence; optional receipt and failure.

Do not invent a fixed row count across these branches. Do not assert contiguous cursors or infer that sequence allocation order proves commit order.

A further conditional cell applies if “capture actual generated cursor” includes inserts later rolled back: observe that allocated value before rollback using an approved method. A post-commit independent SELECT cannot recover an uncommitted/rolled-back row. Sequence last_value, gaps and inferred arithmetic cannot substitute.

The new sandbox corpus covers non-cursor publication composition for sync mutate and motorcycle create. Complete actual cursor qualification is absent for all five; complete source publication execution for sync clear/raw ride/legacy ride was not added by that continuation.
