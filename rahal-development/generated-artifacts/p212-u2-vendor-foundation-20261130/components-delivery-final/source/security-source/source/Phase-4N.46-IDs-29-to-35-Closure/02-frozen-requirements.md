# Frozen requirements

Authority: `Phase-4N.38-Callback-Manifest-and-Branch-Closure/01-frozen-remaining-gap-inventory.md`, rows 29–35. Its SHA-256 remains `7a9ef774603199ccd16f70f44d511a664395142feebaddbb5d07016ef69da016`.

| ID | Frozen branch | Required closure |
|---|---|---|
| 29 | SAVE | Full official ride, positive-only mileage, session and receipt coupling; forbid Y; represent insertion conflict as rollback. |
| 30 | Automatic finalization composition | Pre-command finalization effects combined with subsequent command, audit conflict and multiple time captures. |
| 31 | Microsecond/metadata/codecs | Full ride/session fields and source-supported codecs/instant ordering; independent precision edges without millisecond equality. |
| 32 | Hash/replay/rollback | Complete raw-body hash, exact receipt namespace/result, terminal errors and rollback/replay without fresh effects or epoch receipt key. |
| 33 | Catalog/defaults/private ID | Supported exact catalog, full persisted fields/defaults and supplied/generated private/public identity; fresh command validates catalog even for existing bike. |
| 34 | Reservation collision/exhaustion | Bounded attempt/outcome manifests, reservation conflict, public collision, existing private-key return, exhaustion rollback, identities and publications/results. |
| 35 | Ownership conflict | Generated ownership ID and conflict-do-nothing write/absence coupled to actual create/reservation branch. |

These requirements are not inferred from preceding IDs. The 16 original obligation references remain in `gate.cjs`; the continuation registers them and adds literal field, input, capture, command, state, guard and attack cells. The original seven examples per ID remain executed, but no longer stand in for full coverage.

Corresponding executable boundaries: `ride-complete.cjs` for 29/31/32; `composition.cjs` for 30; `create-complete.cjs` for 33/34/35. Every expanded cell passes through `manifest.cjs` and is bound to its inventory ID and boundary kind.
