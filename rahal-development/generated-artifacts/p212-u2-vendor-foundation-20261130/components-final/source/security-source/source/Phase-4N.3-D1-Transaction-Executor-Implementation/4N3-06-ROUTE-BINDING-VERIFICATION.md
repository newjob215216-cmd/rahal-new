IMPLEMENTATION ONLY · SOURCE-LEVEL VALIDATION · NO NATIVE QUALIFICATION · NO ACTIVATION

# Route binding verification

## Five and only five bindings

| Route | Changed closure | Callback/catch/final unchanged |
|---|---|---|
| sync mutate | `sync.ts:153` | probe cut 200, exact identity guard/final 531–532 |
| sync clear | `sync.ts:558` | probe cut 567, exact identity guard/final 604–605 |
| raw ride | `ride.ts:143` | probe cut 154, exact identity guard/final 487–488 |
| motorcycle create | `garage.ts:302` | probe cut 314, exact identity guard/final 432–433 |
| actual legacy ride create | `garage.ts:890` | probe cut 902, exact identity guard/final 946–947 |

Paths are under `artifacts/api-server/src/routes/`.

The source check read entry text from `git show HEAD:<path>` and current files, transformed only the exact `const runTransaction = (isProbe: boolean) => t.db.transaction` callee, and required complete-text equality. Counts were 2/1/2, total five. All other route bytes are identical.

The bootstrap check likewise required complete equality after exactly two line insertions. Pool setup, idle-error handler, global DB export and all other bootstrap content are unchanged.

## Semantic preservation

Consequently the following route implementation facts remain unchanged:

* matching committed initial probe replay is terminal historical replay;
* only insertion-confirmed NEW reaches deliberate probe abort;
* no committed placeholder/domain suffix in that probe;
* final O precedes independent final I, with approved loss of priority/peer arbitration;
* final O can fail before late replay/mismatch;
* C2/C3 insertion-defined clean recreation, statement-time receipt observations and request-local key/hash/value semantics;
* no current-ownership historical gate, delivery authorization or Health U/I coordination;
* existing optional no-I branch, earlier legacy preflight and unrelated `db.transaction` occurrences remain.

A clean rollback/disposition can return the private Symbol by exact identity. Failed rollback/commit/disposition never returns it, so existing catches cannot authorize final on uncertainty.

This is **source preservation**, not native functional, uniqueness, lifecycle or atomicity qualification. PI-01–PI-10 remain BLOCKED. Exact activation drain remains mandatory and unimplemented by this phase.
