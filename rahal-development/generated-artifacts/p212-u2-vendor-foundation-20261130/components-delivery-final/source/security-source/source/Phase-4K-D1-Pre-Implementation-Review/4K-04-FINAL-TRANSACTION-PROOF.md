READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Final O→I transaction proof and surgical scope

API citations are relative to `artifacts/api-server/src/`. Target sequences are source-feasible proposals, not implemented facts.

## Five final sequences

| Callback | Exact target final order and source support |
|---|---|
| Sync mutate | New `db.transaction` BEGIN → original O initializer/lock (`sync.ts:191–194`) → final original-key/hash claim/helper → original replay-only evidence checks/return or hash error → if new final I, original locked clearEpoch equality (`195–196`) and full live entity suffix → Y/response (`510–515`) → COMMIT |
| Sync clear | BEGIN → original O initialization/lock (`543–545`) → final helper C/R → matched return or mismatch → if new, original selection/tombstone/privacy/Y (`546–572`) → response and **one** epoch increment (`573–575`) → COMMIT |
| Raw state | BEGIN → reuse existing `lib/garageAccess.ts:178–182` O initializer/lock, imported in ride.ts → final raw C/R (`ride.ts:142–149`) → hit return or mismatch → if new, original fresh clock/discovery/P-before-existing-S (`151–164`) and command suffix → response (`471–477`) → COMMIT |
| Motorcycle create, opId | BEGIN → original `lockSyncOwner`/O (`garage.ts:82–83,313`) → final prefixed C/R (`300–310`) → hit marker/envelope or error → if new, original capacity/catalog/identity/generated ID/initial mileage/profile/service (`314–418`) → response/Y (`420–424`) → COMMIT |
| Actual legacy ride, opId | Earlier preflight already committed **once** → new actual BEGIN → original `lockSyncOwner`/O (`888`) → final prefixed C/R (`875–885`) → replay marker or error → if new, target/access/tombstone/createRideOnce/mileage (`889–914`) → response/Y (`915–925`) → COMMIT |

Optional no-opId create/legacy paths do not acquire a synthetic I or split into a probe. Keep original O/domain/no-I behavior.

## Eight obligations

1. **O held through final work:** all initialization/locking statements use the final tx object; `lockGarageOwner` performs INSERT then SELECT FOR UPDATE in that tx. Lock retention to termination is a PostgreSQL qualification premise, not a separate committed O transaction.
2. **No standalone completed O transaction:** only legacy's *existing earlier preflight* remains separate; it does not count as final O protection. Every final invocation reacquires its own O.
3. **Final I after O:** each above local callback can put awaited O before final C; no helper must begin another transaction or initialize U.
4. **Matching skips fresh:** return original replay envelope/response after required replay-only guards. Null/malformed payload is not NEW; no state discovery/fresh authorization is run to “repair” it.
5. **Mismatch skips fresh:** preserve raw/sync missing-row mismatch and garage missing-row generic failure. Do not treat SELECT miss after conflict as NEW.
6. **New final I retains checks:** move only order/split, not capacity/configuration/access/time/epoch/identity/clientRequestId logic. Reuse original suffix, not a simplified abstraction.
7. **Atomicity:** final response update is grouped with domain, Y, mileage/service in one tx. Normal callback completion commits through existing wrapper. Native constraints/durability are later gates.
8. **Failure terminal:** any final failure/UNKNOWN ends this logical attempt; no third transaction, fallback result lookup, new key or retry. Commit ACK loss cannot be certified as abort by a later rollback attempt.

These are SOURCE-CONDITIONAL and source-feasible. The failure-pool disposition issue in report 03 remains independent and blocking.

## Source details not silently “fixed”

Sync mutate currently captures `ownerState` before FOR UPDATE, then separately reads `lockedOwner` (`191–196`), and later writes Y using `ownerState.clearEpoch` (`511`). Preserve/explicitly review those distinct values; do not casually replace them with a helper return and advertise an unrequested epoch fix. Final O-before-I does not authorize changing the suffix's data source. Contended epoch observations require qualification.

Raw START's original branch does not universally acquire the same explicit P lock as the existing-session branch (`ride.ts:169–184` versus `158–164`). “P-before-existing-S” is precise; do not claim all commands currently lock P identically or add a new universal replay gate.

Create's server motorcycle ID is generated inside the fresh suffix (`garage.ts:318`), not like the legacy ID generated before the actual transaction (`861`). It need not be generated in the probe; see freeze report. Initial mileage event/profile/service remain final domain work.

## Three-file minimality and excluded edits

| Possible extra file | Why it might appear needed | Avoidable? / authorization |
|---|---|---|
| `lib/garageAccess.ts` | Raw route needs O primitive | Avoidable: import existing `lockGarageOwner`; implementation edit confined to ride.ts. No helper change required |
| `lib/syncPrimitives.ts` | Freeze/reuse hashes | Avoidable: call existing requestHash once in each local preparation scope. No format change |
| `lib/privateHistory.ts` | Legacy dedup/mileage | Avoidable: original createRideOnce/callbacks already enforce insertion-only increment |
| New shared protocol manager | Avoid repeated sentinel/result orchestration | Not required; invocation-private local helper inside existing route file is sufficient. A manager/gateway is forbidden |
| `lib/db/src/schema/rahal.ts` / migrations | Encode insert result or JSON response shape | Not required; return rows already prove insertion. No response-shape/schema/generation fix |
| Vendor `node-postgres/session.js` or shared `lib/db/src/index.ts` | Abnormal client disposition if later native gate fails | **Not proved necessary now.** Cannot be certified safe universally from source. Current contract can avoid unapproved edits only by explicit blocking qualification/stop gate; if failure requires outside-file surgery, separate owner scope authorization is necessary. No workaround proposed |
| Maintenance/account/ownership/Health/AI/subscription/UI/odometer modules | Align replay or activation | Not required for successful D1 target. Their current rules are kept; operational drain is not a source rewrite |

## Scope containment

No new receipt identity/status, generation, schema, migration, global relation lock, gateway, account lifecycle or maintenance/transfer redesign is needed for the successful target sequence. No Health/D4/AI/subscription/UI/odometer calculation changes are needed. Existing authority helpers may remain called, but their rules do not change.

This establishes **conditional three-file feasibility**, not unconditional readiness despite an unqualified pool-failure path. If that prerequisite fails later, stop rather than secretly adding a fourth file or changing the vendor wrapper.
