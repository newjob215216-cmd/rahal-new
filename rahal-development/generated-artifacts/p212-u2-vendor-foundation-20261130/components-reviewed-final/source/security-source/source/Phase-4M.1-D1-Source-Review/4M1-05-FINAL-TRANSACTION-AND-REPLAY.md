READ-ONLY SOURCE REVIEW · NO RUNTIME QUALIFICATION · NO ACTIVATION

# Final O-before-I and historical replay audit

## Actual final boundaries

The private-identity catches call `runTransaction(false)` at `artifacts/api-server/src/routes/sync.ts:532,605`, `ride.ts:488`, `garage.ts:433,947`. No normal replay return starts final.

The existing full wrapper starts new BEGIN before each callback. Final's false argument makes each O branch unconditional on that fresh entry:

| Callback | Final O acquisition before final I | Fresh/replay boundary and response |
|---|---|---|
| Mutate | `sync.ts:156–160` original owner insert/lookup/FOR UPDATE/read → claim 190 | Match checks/return `191–198`; NEW suffix `201–521`; receipt response update 520 |
| Clear | `sync.ts:560–563` original O initializer/lock/read → claim 565 | Match return 566; NEW suffix `568–597`; receipt update 595 and one epoch update 596 |
| Raw | `ride.ts:144` await existing lockGarageOwner → raw I 145 | Match return 152; NEW suffix `155–481`; response update `479–480` |
| Motorcycle | `garage.ts:303` await existing lockSyncOwner → I 305 | Match return 312; NEW suffix `316–426`; response update `423–425` |
| Actual legacy | `garage.ts:891` await existing lockSyncOwner → I 893 | Match return 900; NEW suffix `904–940`; receipt update `930–933` |

`garage.ts:82–84` delegates lockSyncOwner to the existing lockGarageOwner. `artifacts/api-server/src/lib/garageAccess.ts:178–182` awaits owner-state initialization and FOR UPDATE. The helper is not modified and uses the same supplied tx. Neither helper creates/commits a standalone O transaction.

**PASS — SOURCE-CONFORMANT:** final cannot reach I/fresh suffix by bypassing its awaited O; an O failure stops first. O remains inside final until wrapper completion. It is not proof of effective native lock/FK/deployment semantics.

## Same transaction, original atomic completion

Each final uses its callback's tx for claim, domain effects, Y and stored response. Normal callback return follows those awaited effects, then installed D:186–188 awaits COMMIT before resolving. The original HTTP wrapper follows awaited transaction completion.

Final independently sees match/mismatch/NEW. A match returns before fresh checks/effects; mismatch throws before suffix; only this final's insertion evidence allows suffix. Earlier provisional NEW is neither committed nor authoritative for final. At most one retained same-key fresh commit depends on effective uniqueness/atomicity, not a once-ever guarantee after receipt/account destruction.

**PASS — SOURCE-CONFORMANT response/domain participation. Native atomicity, ambiguous COMMIT and exactly-once effects: OPEN.**

## Original probe replay is terminal

Initial matching probe returns at `sync.ts:198,566`, `ride.ts:152`, `garage.ts:312,900`. It normal-completes through original wrapper/replay handling; no private throw, final call, new O or fresh current-bike/session/epoch gate follows.

* Mutate retains original preclaim immutable/authority precedence and replay-only maintenance/document evidence assertions. It does not newly validate current target/clearEpoch on match.
* Clear match skips bike/entity discovery, cleanup and epoch updates.
* Raw match skips session/official-bike/current-ownership discovery entirely.
* Motorcycle match skips capacity/configuration/identity/initialService/domain work.
* Legacy actual match skips target/tombstone/createRideOnce/mileage/Y. Its earlier original preflight remains separate.

Null/empty/malformed historical payloads may trigger original presentation errors or original envelope behavior. Those occur after terminal existing-result selection and cannot match the private Symbol. No repair or fresh fallback follows.

**PASS — SOURCE-CONFORMANT A1 and original denial precedence.**

## Final replay is not the initial replay contract

Final has already acquired O by design. A peer may commit while provisional priority is released; final can replay or fail mismatch without duplicate suffix. Final O failure can precede discovery of that late replay/mismatch, as expressly approved.

Thus “all replay paths acquire no O” would be false: **only original committed-hit probe replay has the no-new-O rule**. Final-match replay retains O until final wrapper completion. This is the approved prospective exception, not a current-target authorization extension.

Final's conflict R observes retained response at statement time; no probe-payload cache/latest-at-delivery permission is introduced. Deletion/redaction/recreation effects remain governed by fixed A1/C2/C3, not inferred from equal ownerId/epoch.

## Outstanding deployment boundary

**OPEN:** EX10 exact old-request/old-transaction drain and no-old-reentry gate. No admission fence/deployment coordinator is added or mixed-order safety claimed. Current source conformance cannot waive EX10.

Activation = NOT AUTHORIZED
