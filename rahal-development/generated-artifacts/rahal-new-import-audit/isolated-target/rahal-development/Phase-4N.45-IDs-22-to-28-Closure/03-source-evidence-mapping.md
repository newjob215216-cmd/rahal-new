# Source-evidence mapping

Source paths below are relative to `artifacts/api-server/src/`, except the schema.

| ID | Evidence | Distinction represented in the candidate |
|---|---|---|
| 22 | `routes/ride.ts:194–247` | STOPPING becomes DISCARDED; audit conflict target is clientRideId/event, not owner; audit retains original startedAt/distance/duration/metadata. |
| 23 | `routes/ride.ts:248–277` | Existing deleted Y suppresses fresh publication, not the acknowledgement. No official Ride row is inserted. Acknowledgement times use current server time. |
| 24 | `routes/ride.ts:278–348` | Trusted backdated deletion versus current-time Y; event insert conflict does nothing; selected ride metadata survives the update. |
| 25 | `routes/ride.ts:296–300` | Both Trash timestamps must exist and purgeAt must be strictly after now. The saved-row deadline is unchanged. |
| 26 | `routes/ride.ts:349–384` | Owner-scoped deletion event controls local ordering; local upper bound is exclusive, server grace inclusive. Full restored ride is published; no mileage inverse. |
| 27 | `routes/ride.ts:173–192,424–435,457–471,621–625`; `lib/rideState.ts:3–22,34–45` | START defaults and metadata conversion; asymmetric PAUSE/RESUME/STOP; STOP alone sets stoppedAt. Distance is bounded at 1,000,000, duration at 604800; source Number coercion is distinct from persisted numeric encoding. |
| 28 | `routes/ride.ts:386–410,409–443,501–522`; `lib/rideState.ts:47–58` | Undo deadline, ten-second recovery overlay, terminal duplicate DISCARD, Trash restore, and finalizer audit/time relationship. Finalizer has no independent receipt. |

`routes/ride.ts:143–154,475–498` separates operation claiming, stored response update, and response-only authority annotations. The continuation adds the initial empty response and subsequent stored-response transition, separately from the decorated wire response. This is the fresh-claim branch; historical receipt replay remains outside these frozen IDs.

`lib/db/src/schema/rahal.ts:819–899` defines persisted ride, deletion-event, session, and attempt-audit fields. The existing numerical/date codecs under `contracts43/` are reused as fixture infrastructure, not counted as new tests for these IDs.

The candidate deliberately does not establish authenticated ownership, generated issuance, affected-row success, or rollback. Those cannot be inferred from an EXPECTED manifest.

`epoch` is fixture context, not a new database field or receipt namespace. Operation receipts remain owner/operation keyed. No current epoch or ownership gate is added to historical receipt replay.

Continuation-specific source mapping:

- `routes/ride.ts:119–139`: required identity envelope and client timestamp checks.
- `routes/ride.ts:365–370,396–407`: absent returned rows on restore reject with RIDE_TRASH_EXPIRED. This is not a general affected-row success rule.
- `routes/ride.ts:496–499`: ordinary captured statement failures produce an error response. The fixture leaves termination and committed effects NOT_ESTABLISHED, rather than inventing rollback.
- `lib/db/src/schema/rahal.ts:819–897`: complete persisted ride/session field lists, numerical encoding, and audit createdAt.
- `lib/db/src/schema/rahal.ts:274–301` and `lib/syncPrimitives.ts:39–55`: Y fields and generated publication cursor/createdAt, distinct from application-time deletion.
