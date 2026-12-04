# Source evidence mapping

| ID | Source anchor | Important distinction |
|---|---|---|
| 29 | `artifacts/api-server/src/routes/ride.ts:442–457` | SAVE requires STOPPING; session fields override submitted identity/distance/duration; insertion conflict errors; only positive distance increments motorcycle mileage. No Y write occurs in this branch. |
| 30 | `artifacts/api-server/src/routes/ride.ts:170–171,502` | Expired STOPPING is finalized before commands other than UNDO. The finalizer itself does not claim a receipt. |
| 31 | `artifacts/api-server/src/lib/privateHistory.ts:78,212`; `lib/db/src/schema/rahal.ts:819–897` | Payload validation/date conversion and persisted codecs are different boundaries. Full database values are not established by a single scalar decimal test. |
| 32 | `artifacts/api-server/src/routes/ride.ts:143–154,475–499` | Owner/operation receipt lookup and hash comparison precede later state loading; stored response differs from annotated wire response. |
| 33 | `artifacts/api-server/src/routes/garage.ts:325–376` | Catalog validation precedes identity insertion; existing private IDs do not bypass fresh-command catalog validation. |
| 34 | `artifacts/api-server/src/lib/motorcycleIdentity.ts:35–77` | At most five attempts; failed reservation skips insertion; successful reservation followed by private-key conflict can return existing row. |
| 35 | `artifacts/api-server/src/lib/motorcycleIdentity.ts:58–65`; `lib/db/src/schema/rahal.ts:203–212` | Ownership insertion occurs only for newly created motorcycle when ownership table exists; conflict-do-nothing has no returned-row proof. Full defaults include startedAt, endedAt, createdAt and updatedAt. |

`source-binding-check.cjs` checks the frozen inventory hash and ten total source/inventory conditions without importing application modules. This is drift detection, not proof that the candidate reproduces every source branch.

Rollback labels in candidate inputs are synthetic fixture evidence. An insertion error alone never establishes native rollback; NOT_ESTABLISHED retains unknown effects. The original run lacked complete termination cases; the continuation adds the separate outcomes described below.

## Continuation mappings

- SAVE physical defaults and codecs: `ride-complete.cjs`, with source row fields from `rahal.ts:819–870`, payload validation from `privateHistory.ts:78–113`, and transition/error ordering from `ride.ts:413–457` and `rideState.ts:17–30`.
- Replay and response separation: raw request hashing, owner/operation key, stored response and decorated wire response are independent dimensions. Current session/motorcycle absence does not prevent historical replay. Forbidden authority fields and invalid timestamps are checked before replay.
- Automatic finalization: `composition.cjs` executes the prelude and following command together. A subsequent no-row DELETE_SAVED may publish its tombstone; this is not SAVE publication. Finalizer audit conflict is clientRideId/event scoped, not owner scoped.
- Catalog/identity/ownership: `create-complete.cjs` composes exact catalog selection, parent defaults, bounded reservations, optional ownership write and parent publication. Prior private-key return suppresses new parent/ownership/publication writes.
- `syncPrimitives.ts:39–55`: motorcycle-create publication defaults clearEpoch to **0** because this call supplies no clearEpoch. Owner-state context must not be substituted for this default.
- SQL `now()` defaults share the captured transaction time across parent, reservation, ownership and publication rows. The application timestamp used for Y is captured separately.

Confirmed fixture rollback and unestablished termination now have separate executed outcomes. Committed effects remain **“not established”** for injected late failures. The fixture does not run or prove native rollback.
