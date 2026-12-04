READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Request-value freeze and lifecycle review

## Explicit freeze table

API citations are relative to `artifacts/api-server/src/`. Freeze means reuse the original request-derived value through the same logical probe/final operation; it is not a schema field, account-generation identity or copied DB snapshot.

| Value | FROZEN ACROSS PROBE/FINAL | RE-EVALUATED IN FINAL / source |
|---|---|---|
| ownerId | Trusted identity obtained once in route; never derive from body or replace with recreated account data | O/parent availability freshly acquired. Same string does not prove old account continuity |
| operationId/actual receipt text | Validated original string and existing prefix; preserve optional absence | No new key, epoch suffix or route namespace. Sync `138,535`, ride `119,143`, garage `295,300,872,875` |
| original request hash | Compute once from original representation, not normalized domain result | Final uses exact h even after wait/rollback; helper's schema-compatibility metadata can follow original per-arbitration query. `syncPrimitives.ts:5–12` |
| request target motorcycle ID | Retain path/body/client target as originally prepared, without inventing new normalization | Resolve/authorize/read current row only where original fresh suffix does. Legacy normalized value at `garage.ts:861`; raw target from body or current session |
| generated legacy ride ID | Generated/selected at `garage.ts:861` once after original preflight; never regenerate after rollback | Final domain dedup/identity must use that same value |
| supplied motorcycle ID | Freeze request string at `garage.ts:294` | If absent, original **server motorcycle UUID** is generated only in final NEW domain suffix at `318`; no need to allocate it in probe |
| recordedAt evaluation | Raw `ride.ts:132–138` effective default/input, Date.now evaluation and validated result once | Fresh server `now` at `151` stays newly evaluated after final new claim. Do not freeze trash/discard/server-clock policy with client timestamp |
| raw command/clientRideId | Original validated envelope and uppercase command `ride.ts:118–123` | Current S state and discovered target freshly loaded only on final NEW |
| normalized legacy payload | Prepared value/date normalization once at `garage.ts:861`, validated start/size once `866–873` | Current duplicate row/hash and target/access checks freshly executed in original suffix |
| clientRequestId | Original legacy value; raw stable clientRideId mapping | Existing duplicate lookup/hash at `garage.ts:904–907` uses current DB result |
| request identity/catalog fields | Original manufacturer/model/year/variant/market/language, configurationId and service fields retained | Current supported configuration/support/identity compare loaded at `garage.ts:325–353`, current capacity/classification in final suffix |
| caller clearEpoch / expected revision / command fields | Original request values, never updated to make final work pass | Current locked O/target/state/revision freshly checked only where source fresh suffix requires |
| raw SAVE payload's request portion | Original body.ride fields retained | **Merged normalization is not pre-probe frozen:** `ride.ts:440–443` combines current session.startedAt/distance/duration, discovered motorcycleId and final now; normalize/validate there |
| initialService client values | Request supplied values/early authority inspection retained | Final created-only parse/mileage monotonicity/evidence clock/record at `garage.ts:400–418`; no domain service in probe |
| generated mileage/profile/service/domain IDs | No probe allocation required; not original request identity | Generated once at original final suffix positions, e.g. initial mileage event `garage.ts:383–387`, profile `394–396` |
| route response wrapper | No cached response from an abandoned probe | Initial hit or final R returns its actual image through original wrapper after transaction completion |

**Contract interpretation:** §4 freezes *request-derived* values; §6 retains fresh suffix checks. It does not require hoisting raw SAVE's DB/clock-dependent normalized result or create's new server UUID into the probe. The table makes the distinction precise without changing the contract or inventing fields.

## Mandatory final live-state table

| Domain state | Required original evaluation location |
|---|---|
| O/parent/current clearEpoch | Final O acquisition; mutate fresh equality uses lockedOwner only after final NEW; clear has no new caller equality |
| Motorcycle ownership/deleted/access/capacity | Original fresh target/access/classification/capacity checks, not replay-time transplantation |
| Session / official ride / trash deadline / fresh server clock | Original raw fresh discovery, locks and command rules after final NEW |
| Mileage and domain duplication | Original ride/mileage updates and createRideOnce insertion result; never provisional I result |
| Supported catalog configuration / canonical identity | Original create configuration reads/validation in final suffix; no claim O fences concurrent catalog edits |
| Current history/tombstone/revision facts | Original sync/legacy/raw live checks after final NEW |
| Existing receipt response | Actual final conflict SELECT after O, not old probe cache or current ownership authorization |

No Health/catalog/D4 stability mechanism is introduced. Re-evaluation of original facts is not a new stronger coherent-snapshot guarantee.

## Lifecycle/ABA schedules

### 1. A → new probe → confirmed rollback → eligible deletion → clean recreation → final

Source `account.ts:516–523` takes O and denies deletion if **any retained ownership row** belongs to A. The schedule therefore is conditional, not possible for every modern or historical motorcycle owner. Eligible deletion removes I/Y/O/U in one transaction (`578–593`).

C2/C3 clean recreation means actual new-U insertion whose commit defines the clean account, not an update of an existing account. Current account insert/upsert/O source (`95–117`) is not a generation detector. The D1 route never creates U as recovery.

Final may acquire new O and make an ordinary new claim/fresh decision or observe an independently new same-key receipt. This is explicitly owner-approved timing. All original fresh checks remain authoritative. Neither numerical ownerId/clearEpoch equality nor an old valid preflight restores old receipt, ownership, history, private response or Health authority. No new generation field or stale-account gate is added.

### 2. A → new probe → rollback → deletion attempt rolls back → final

Deletion's uncommitted changes do not redefine account identity or reset committed O state. Final O may wait; after known rollback it reads ordinary committed state. Original probe still relinquished priority; it is not magically reinstated. Actual/UNKNOWN failure never auto-retries.

### 3. A → new probe → rollback → A→B transfer → B→A transfer → final

Each valid transfer commits distinct new ownership (`ownership.ts:464–469`), and updates owner/revision/current component assignment while private sessions/audits/evidence/serial/lifecycle fields are cleaned (`474–510,512–528`). A's returning owner string is not original ownership epoch recovery.

ClearEpoch is an owner sync value distinct from the ownership row ID; transfer's ownership sync passes current owner-state epochs (`526–528`). No assertion is made that transfer increments clearEpoch or that same numeric value authorizes historical Health.

Retained owner-scoped matching receipts can still follow original historical replay behavior; this grants no current motorcycle or Health authority. New final claim must execute original live state checks. Legacy preflight remains earlier once, not proof that final target still belongs to A.

## Privacy observations

Matching committed original probe hit→rollback→final reread is **not** an allowed schedule. Existing-hit response is terminal. Valid late case: new probe rollback→peer committed response→redaction commits→final R observes current image.

`ride.ts:580–597` redacts bounded receipt shapes across owner IDs before purge; it does not assert every possible response shape is covered. Redaction rollback can leave original committed image; redaction after R need not prevent older in-memory delivery. These statement-time distinctions are approved, not a new delivery-time guarantee.

## Verdict

No conflict between contract and current lifecycle/freeze boundaries is required when *request-derived* and *fresh domain-derived* values are kept separate. All ABA/late observations remain inside approved semantics. No old data/authority restoration, generation field or automatic retry is introduced. Pool failure-disposition remains the separate targeted correction, not a reason to reopen C2/C3.
