READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Error precedence: six transitions for each callback

## Interpretation required before using the tables

REPLAY/MISMATCH→failure below means **potential late result**, after a confirmed new-probe rollback, that would have been learned at final C/R if O had succeeded. It is not a replacement of an already observed historical result. A committed matching initial probe hit stays terminal replay; an initial mismatch stays terminal mismatch/error. Neither enters the released interval. Those literal terminal-to-terminal replacements are **not possible** in the specified protocol.

Likewise FRESH means abandoned **provisional fresh opportunity**, not a committed FRESH_SUCCESS. Its replacement by peer replay/mismatch is possible; replacing already committed success with a fresh attempt is forbidden.

“Possible” is existential over eligible state/schedules, not guaranteed on every request or a demonstrated deployed result. Deletion can be blocked by retained ownership (`account.ts:519–523`). O contention alone means waiting, not a terminal error; the contention rows require a definitive aborted acquisition with known transaction termination. No new timeout is proposed.

In each table “source-consistent” means a conditional proposed path retains the source's existing mapping/checks; it does **not** mean the entire new two-transaction protocol already exists in source.

## 1. Sync mutate

Source: `routes/sync.ts:135–198,518–529`.

| Transition | Possible after released new probe? | Source-consistent mechanics | A1-neutral now? / owner acceptance | Route-specific visible result |
|---|---|---|---|---|
| Late REPLAY→OWNER_FAILURE | Yes, O/parent failure before late C/R | O initializer/FK/lock precedes final read; original catch | No accepted neutrality; clause 3 required | Prospective 200 replay becomes ordinarily 503 storage failure for unclassified O error |
| Late REPLAY→CONFLICT/CONTENTION | Yes if O wait ends in definitive failure, not just waiting | Existing driver-error catch, no new response class | Clause 3 required | Ordinary unclassified database contention maps 503, not an invented 409 |
| Late MISMATCH→OWNER_FAILURE | Yes | Final hash check cannot run before successful O | Clause 3 required | Prospective 409 IDEMPOTENCY_HASH_MISMATCH becomes O fallback 503 |
| Late MISMATCH→CONFLICT/CONTENTION | Yes with definite abort | Same original catch | Clause 3 required | Prospective 409 mismatch may instead be generic 503 |
| Provisional FRESH→REPLAY | Yes, peer same h wins | Final matched result repeats replay-only maintenance/document evidence guards, skips fresh epoch/domain | Clause 2 required; core duplicate safety preserved | 200 historical response/wrapper; not a new clearEpoch entitlement |
| Provisional FRESH→MISMATCH | Yes, peer h′ wins | Same raw key/hash and original mismatch mapping | Clause 2 required | 409 with “Operation ID was already used with a different request” and IDEMPOTENCY_HASH_MISMATCH |

Authority/evidence denial may precede any of these. A replay-specific evidence denial still returns 403 where source requires it. Fresh epoch mismatch remains 409 CLEAR_EPOCH_CONFLICT; garage access/capacity/identity and domain conflicts keep their 423/409/400 branches. None is repurposed as O acquisition status.

## 2. Sync clear

Source: `routes/sync.ts:533–579`.

| Transition | Possible? | Source-consistent mechanics | A1-neutral now? / acceptance | Route-specific visible result |
|---|---|---|---|---|
| Late REPLAY→OWNER_FAILURE | Yes | O/parent failure before final C/R | Clause 3 required | Prospective 200 becomes fallback 503 |
| Late REPLAY→CONFLICT/CONTENTION | Yes with known abort | Original unclassified catch, no new contention enum | Clause 3 required | Normally 503 |
| Late MISMATCH→OWNER_FAILURE | Yes | Final mismatch not yet observed | Clause 3 required | Prospective 409 becomes fallback 503 |
| Late MISMATCH→CONFLICT/CONTENTION | Yes with known abort | O failure terminates before C/R | Clause 3 required | Normally 503 rather than mismatch 409 |
| Provisional FRESH→REPLAY | Yes, peer same h commits | Final matched R skips clear suffix and epoch increment | Clause 2 required | 200 historical JSON; no repeated clear |
| Provisional FRESH→MISMATCH | Yes, peer h′ commits | Original full-body hash and mismatch class | Clause 2 required | 409 “Operation ID hash mismatch”, IDEMPOTENCY_HASH_MISMATCH |

No caller epoch equality test is introduced to mitigate these transitions. Original NULL-sensitive subscription selection, tombstones, component/privacy cleanup and one fresh clearEpoch increment remain unchanged.

## 3. Raw ride state

Source: `routes/ride.ts:114–164,469–487`.

| Transition | Possible? | Source-consistent mechanics | A1-neutral now? / acceptance | Route-specific visible result |
|---|---|---|---|---|
| Late REPLAY→OWNER_FAILURE | Yes | Proposed O is **new**, before final raw C/R; reuse current catch | Clause 3 must name raw ride | Prospective 200 annotated replay becomes ordinarily 400 with driver/error message |
| Late REPLAY→CONFLICT/CONTENTION | Yes with known abort | New O wait surface, no existing universal storage mapping | Clause 3 required | Unclassified driver contention ordinarily 400, not sync's 503 |
| Late MISMATCH→OWNER_FAILURE | Yes | New O failure precedes final fail(hash) | Clause 3 required | Prospective conflict 409 becomes ordinarily 400 |
| Late MISMATCH→CONFLICT/CONTENTION | Yes with known abort | Same new O-before-final-I path | Clause 3 required | Ordinarily 400 rather than 409 |
| Provisional FRESH→REPLAY | Yes, peer same h wins | Final C/R uses old stored response and annotations; no fresh session/bike gate | Clause 2 required | 200; recordedAt precheck was already evaluated as in source |
| Provisional FRESH→MISMATCH | Yes, peer h′ wins | Original fail with IDEMPOTENCY_HASH_MISMATCH | Clause 2 required | 409 conflict payload; no state/mileage suffix |

Original fresh NOT_FOUND 404, RIDE_TRASH_EXPIRED 410, conflict/INVALID_RIDE_TRANSITION 409, otherwise 400 remain. O initializer does not perform garage entitlement checks; do not label every owner failure NOT_FOUND or impose a new motorcycle-current-ownership replay check. P-before-existing-S remains in the fresh suffix.

## 4. Motorcycle create

Source: `routes/garage.ts:286–317,421–427`.

| Transition | Possible? | Source-consistent mechanics | A1-neutral now? / acceptance | Route-specific visible result |
|---|---|---|---|---|
| Late REPLAY→OWNER_FAILURE | Yes, opId path | Original O helper moves before final prefixed C/R | Clause 3 required | Replay 200 may instead be generic storage 503 |
| Late REPLAY→CONFLICT/CONTENTION | Yes with definite abort, opId path | Original unclassified catch | Clause 3 required | Normally 503 |
| Late MISMATCH→OWNER_FAILURE | Yes, opId path | O failure masks potential final mismatch | Clause 3 required | Prospective 409 mismatch becomes normally 503 |
| Late MISMATCH→CONFLICT/CONTENTION | Yes with definite abort | Same ordering | Clause 3 required | Normally 503 |
| Provisional FRESH→REPLAY | Yes, peer same h wins | `created:false,replayed:true`; source wrapper kept | Clause 2 required | Created opportunity 201 becomes historical 200; original non-created fresh already could be 200 |
| Provisional FRESH→MISMATCH | Yes, peer h′ wins | Same prefixed key/contextual hash | Clause 2 required | 409 IDEMPOTENCY_HASH_MISMATCH with original text |

These six release transitions do not apply without operationId. Existing no-I path remains O→domain, supplied-ID/identity/capacity handling unchanged. Configuration invalidity 400, capacity/identity/not-supported/mismatch 409 and earlier evidence/odometer denials remain. Missing receipt after a conflict still has generic dereference failure→503, not a newly normalized mismatch.

## 5. Actual legacy ride create

Source: `routes/garage.ts:45–65,856–929,963–970`.

| Transition | Possible? | Source-consistent mechanics | A1-neutral now? / acceptance | Route-specific visible result |
|---|---|---|---|---|
| Late REPLAY→OWNER_FAILURE | Yes, actual opId path after successful earlier preflight | Actual final O must be reacquired, independent of committed preflight | Clause 3 plus legacy distinction required | Prospective historical 200 becomes ordinarily generic 503 for O error |
| Late REPLAY→CONFLICT/CONTENTION | Yes with known abort | Actual O contention not fenced by preflight return | Clause 3 required | Unclassified database failure ordinarily 503 |
| Late MISMATCH→OWNER_FAILURE | Yes | O precedes late operation-hash check | Clause 3 required | Prospective 409 becomes ordinarily 503 |
| Late MISMATCH→CONFLICT/CONTENTION | Yes with known abort | Same actual callback ordering | Clause 3 required | Ordinarily 503, not a manufactured resource/garage status |
| Provisional FRESH→REPLAY | Yes, peer same h wins | Source marker removal and row annotation; skip createRideOnce suffix | Clause 2 required | Insert opportunity 201 becomes replay 200; domain clientRequestId duplicate already yields 200 |
| Provisional FRESH→MISMATCH | Yes, peer h′ wins | Original operation hash rejection | Clause 2 required | 409 IDEMPOTENCY_HASH_MISMATCH; current operation-hash Error("hash") exposes message “hash” |

Preflight absence 404 or GarageLockedError 423 still happens **before** initial probe, so those are not new post-release replay gates. Actual target loss raises ResourceNotFoundError; the current create catch does not expressly map it to 404 and can return generic 503. Fresh resource validation 400 and clientRequestId payload mismatch 409 remain. Missing receipt dereference after conflict retains generic 503. No-opId requests retain createRideOnce/domain dedup and do not enter released-I protocol.

## Shared limits

All thirty prospective transitions require a confirmed new probe before the interval. None authorizes replacing an observed terminal replay/mismatch, rerunning request-time normalization, adding a retry, reviving old ownership or bypassing original fresh authority rules. Generic HTTP failure can represent UNKNOWN internally; a 400/503 does not establish known rollback. No HTTP-normalization implementation is authorized.
