READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# INSERT-confirmed newness: five independent proofs

API citations are relative to `artifacts/api-server/src/`. NEW_INSERT_CONFIRMED and EXISTING_MATCH are proposed internal outcomes, not current API/database statuses.

## Direct driver/ORM evidence

Installed node-postgres Drizzle `node-postgres/session.js:100–128` passes raw execution to `client.query`, returning the raw result when no mapped fields are present; mapped `.returning()` reads/maps result.rows. `pg-core/session.js:36–42` wraps query failures in DrizzleQueryError. `lib/db/src/index.ts:14,57` constructs the Pool/Drizzle without a configured application query cache. No speculative payload interpretation is needed.

RETURNING observability is source-feasible; whether actual PostgreSQL arbitration and deployed uniqueness produce expected rows/waits is a native qualification premise. A thrown query is neither NEW nor EXISTING.

| Callback | Exact INSERT/result | Before callback completion? | Existing conflict behavior | Null/empty/malformed; missing row | Correction needed? |
|---|---|---|---|---|---|
| Sync mutate | `sync.ts:78–90`: raw INSERT, with/without legacy operation_hash, ON CONFLICT(owner_id,operation_id) DO NOTHING RETURNING operation_id; `claimed.rows` tested at `91` | Yes; capture inserted-row boolean before helper returns | `92–101` separate SELECT; absent or h′ throws `hashMismatch`; h returns stored response | Payload cannot identify NEW. Current helper discards insertion fact into null; matching JSON null could collide with that sentinel. Missing after conflict remains mismatch, never fresh | No new contract correction: issued §5 already requires explicit insertion outcome. Later helper implementation in sync.ts must retain rows evidence instead of null |
| Sync clear | Same helper and raw branches, called at `sync.ts:541` | Yes | Same absent/h′ mismatch, original clear catch wording at `579` | Same JSON-null hazard if old null sentinel is reused; explicit discriminant avoids it | Same required helper transformation, not another file/schema |
| Raw ride state | `ride.ts:142–144` raw owner/op/h applied/empty INSERT RETURNING operation_id; `145` checks rows | Yes | `146–149`: SELECT; absent or h′ invokes original IDEMPOTENCY_HASH_MISMATCH conflict | NEW depends on rows, not response. Any existing JSON shape stays old return/wrapper path. Absent conflict never reclassified fresh | No; existing direct evidence can be retained in route-local split |
| Motorcycle create | `garage.ts:303–304` ORM INSERT values, owner/op conflict target, `.returning()` gives row array | Yes; `claimed[0]` before next await | `305–310`: SELECT; wrong h throws hashMismatch; missing receipt dereference can throw generic error; matching yields replay envelope | Payload does not determine insertion. Null/malformed row response remains existing branch. Missing after conflict must retain generic failure, not NEW | No; current inserted-row observation is sufficient |
| Actual legacy ride create | `garage.ts:878–879` ORM same owner/op target and `.returning()` | Yes | `880–885`: same dereference/hash behavior; replay envelope spreads response/default and marks __replayed | Response default `{}` is wrapper behavior, not insertion proof. Missing row never falls through to fresh | No; retain claimed[0] before deliberate abort |

## Required local representation

A later transformation must carry:

* actual insertion confirmation, obtained only after awaited successful INSERT returns a row;
* otherwise the original SELECT/hash outcome, with response kept separate from the control-flow discriminant;
* original route error for missing/h′ and no retry;
* no inferred NEW from empty/falsy/null payload, absent row, unavailable query result or a generic caught error.

An empty object is a stored response value and can also be the new row's provisional payload; neither alone proves insertion. SQL NOT NULL JSONB (`lib/db/src/schema/rahal.ts:267`) does not forbid JSON null or assert object shape. No response-shape CHECK was found in searched schema/migration source. No deployed data was queried.

Malformed existing payload may fail in a source wrapper; that is not permission to create a second domain effect. Matching JSON null must never re-enter O/fresh suffix merely because current sync helper historically used null as its marker. This is already explicitly addressed by the issued contract, not an additional semantic reopening.

## Pending and disappearance attacks

1. Peer uncommitted I: INSERT must await actual arbitration. No pre-INSERT SELECT misses may decide NEW.
2. Peer commits: inserted rows absent → original conflict R/hash behavior.
3. Peer rolls back: PostgreSQL may permit this INSERT to return a new row. Only then NEW is confirmed; new probe still must fully roll back before O.
4. Row disappears between conflict and SELECT: raw/sync mismatch versus garage dereference failure remains. No missing-as-fresh fallback.
5. Peer succeeds after released probe: final C repeats the same reliable rows/arbitration, not the earlier discarded result.
6. Driver throws/lost result: no insertion confirmation is inferred. Probe failure/UNKNOWN cannot continue.

These native schedules are not executed. The existing gate includes concurrent/absent-row cases, but pending INSERT should be explicitly tested as a waiter against both peer COMMIT and peer ROLLBACK in **probe and final**, not merely assumed from same-key requests.

## Three-file conclusion

Reliable NEW evidence is available in each existing callback without schema/key/vendor changes. Only sync's helper interface needs the already-specified local outcome correction. Future route code can retain insertion booleans/arrays and original conflict branches within sync.ts, ride.ts and garage.ts; no shared writer manager is necessary.
