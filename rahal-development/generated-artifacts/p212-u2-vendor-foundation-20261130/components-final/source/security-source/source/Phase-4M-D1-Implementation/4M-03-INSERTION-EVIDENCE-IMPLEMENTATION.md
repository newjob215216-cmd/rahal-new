IMPLEMENTATION PHASE · NO RUNTIME QUALIFICATION · NO ACTIVATION

# Independent insertion evidence implementation

## Local sync helper correction

`artifacts/api-server/src/routes/sync.ts:69–102` retains its original metadata probe and both operation_hash-present/absent INSERT SQL branches. Both still await INSERT ON CONFLICT DO NOTHING RETURNING operation_id.

At line 91 the helper now returns the private structured outcome `{kind: "NEW_INSERT_CONFIRMED"}` only when actual returned insertion rows exist. After original conflict SELECT/hash validation, line 101 returns `{kind: "EXISTING_MATCH", response: prior.response}`.

Both original callers inspect the kind, not response null/falsiness: mutate at 190–200 and clear at 565–567. A matching JSON null or malformed payload remains EXISTING_MATCH. Original replay/wrapper failure cannot open a fresh suffix or new O on an initial hit.

This helper is local to the authorized file and remains unexported. No shared helper, API response, receipt status or schema field was changed.

## Other actual claim forms

| Callback | Actual inserted evidence and existing branch | Probe/final control |
|---|---|---|
| Raw state | `artifacts/api-server/src/routes/ride.ts:145–154`: awaited raw RETURNING rows; original conflict SELECT/missing-or-h′ fail and stored response | Only positive insertion evidence reaches the private probe throw; final independently executes the same claim |
| Motorcycle create | `artifacts/api-server/src/routes/garage.ts:305–314`: awaited ORM returning array; claimed[0]; original conflict SELECT/hash/dereference and replay envelope | OpId probe NEW throws; final independently claims after O; optional no-I path does not fabricate evidence |
| Actual legacy ride | `artifacts/api-server/src/routes/garage.ts:892–902`: awaited ORM returning array; claimed[0]; original conflict SELECT/hash/spread replay marker | Same independent per-stage claim; receipt insertion never substitutes for createRideOnce's domain insertion/mileage decision |

## Four-outcome contract

| Logical outcome | Source handling |
|---|---|
| NEW_INSERT_CONFIRMED | Actual awaited returned insertion evidence. Probe aborts fully before suffix; final independently confirmed NEW alone reaches unchanged suffix |
| EXISTING_MATCH | No insertion by this claim plus authoritative matching conflict row/hash; original stored response/replay checks and wrapper |
| EXISTING_MISMATCH | Original route-specific hash/error path, preserved rather than normalized into a new public enum/code |
| UNKNOWN | Unestablished transaction/insertion/termination outcome never receives the private planned-abort identity; escapes to original error handling, no automatic continuation/retry |

Original known errors remain known errors, not all coerced to UNKNOWN or mismatch. Missing conflict row stays sync/raw's original hash/conflict error versus garage's original generic dereference failure. No new public UNKNOWN protocol was invented.

## Forbidden inferences remain absent

No NEW inference from null/undefined/empty/malformed response, missing payload field, falsy value, absent HTTP response, peer rollback or discarded probe state. The original helper's insertion-null collision is eliminated locally; stored responses are neither repaired nor normalized.

Final reruns actual INSERT/R independently; abandoned NEW-probe evidence is not cached as final permission. A pending INSERT must resolve through its own awaited outcome; source does not infer a winner or fairness. Native pending arbitration, uniqueness/FK/isolation and actual driver result behavior remain future evidence obligations.

## Qualification status

PI-01–PI-10 for both stages, multiwaiter commit/rollback/loss, same/different h, null/malformed traps, raw/prefixed aliases and both sync schema compatibility paths are **NOT RUN**. Same-owner finals serialize on O; any later primitive fixtures must be separately authorized and distinguished from reachable route schedules. No placeholder commit or EX10 overlap is used to manufacture evidence.

PI-01–PI-10 = NOT RUN
