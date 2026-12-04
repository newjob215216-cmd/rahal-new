READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Five independent callback reviews

Source citations are relative to `artifacts/api-server/src/`. All target sequences are unimplemented. Approved semantic deltas are not submitted for reapproval.

## A. Sync mutate

**CURRENT ORDER — SOURCE-CONFIRMED:** configuration truth middleware (`sync.ts:15–18`) → trusted identity/envelope exceptions (`135–147`) → BEGIN → immutable/evidence/odometer/measurement/Health-authority denial precedence (`155–180`) → helper INSERT/read (`181`) → matched replay-only evidence (`185–187`) and return, or new I→O (`191–194`)→fresh clearEpoch equality (`195–196`)→domain/Y/response (`510–515`)→commit→wrapper (`518–521`).

**TARGET ORDER — SOURCE-CONDITIONAL:** retain prefix and original probe arbitration. Existing result is terminal. INSERT-confirmed NEW triggers private full rollback before original O. Final BEGIN→original O→final claim→replay-only guards/return or mismatch; only new final claim runs original fresh epoch/suffix.

**UNCHANGED RULES:** configuration middleware first; all authority/immutable/evidence precedence; replay-only maintenance/document evidence remains replay-only; fresh epoch check remains fresh-only; key/hash, revisions/entity/Y, wrapper and all HTTP branches.

**NEW BEHAVIOR:** released priority/late receipt observation; O-before-final-I. **NEW FAILURE SURFACE:** second checkout/BEGIN/rollback and final O before late hit; generic O failures still 503. These timing/UNKNOWN classes fit approved EX01–09, not permission to normalize them.

**POSSIBLE REGRESSION:** null payload interpreted as NEW; replay evidence skipped on final hit; fresh epoch moved before hit; pre-lock ownerState silently replaced; immutable precedence reordered; probe Y/domain effect; broad catch continuing after error.

**REQUIRED QUALIFICATION:** both helper schema branches, insert/mismatch/absent/null result, replay evidence denial, epoch contention, original 403/409/423/503 mappings, wrapped entity/evidence response, full rollback/lock release and abnormal pool gate. SOURCE/driver failure qualification is not a currently passing test.

## B. Sync clear

**CURRENT ORDER — SOURCE-CONFIRMED:** identity/op check→whole req.body hash→BEGIN→helper C/R (`sync.ts:533–542`)→hit return, or new I→O (`543–545`)→SQL-sensitive bike/entity selection (`546–550`)→tombstones/privacy/Y (`553–572`)→stored response plus one owner epoch increment (`573–575`)→commit→JSON (`578`).

**TARGET ORDER — SOURCE-CONDITIONAL:** same initial helper probe; hit terminal; new probe rollback; final BEGIN→original O→final C/R; matched hit skips clear; new final claim runs original selection/cleanup/response/epoch once.

**UNCHANGED RULES:** full-body hash; `garage_access_type <> 'SUBSCRIPTION_ONLY'` retains SQL NULL behavior; no new caller-epoch equality; recoverable tombstones and private evidence cleanup; one committed clear increment; historical response skips increment.

**NEW BEHAVIOR / FAILURE SURFACE:** release timing and late replay/mismatch; O failure before late receipt; second transaction boundary. Mismatch uses exact clear 409 wording, generic failure 503 (`579`).

**POSSIBLE REGRESSION:** converting `<>` into a null-inclusive client filter, clearing twice, moving clearEpoch mutation into probe, adding epoch replay gate, returning provisional result, retrying unknown clear.

**REQUIRED QUALIFICATION:** null/subscription selections, same-key peer success/mismatch, absent conflict, one epoch increment/Y effect, replay zero mutation, privacy cleanup, unknown commit, both transaction boundaries and pool disposition.

## C. Raw ride state

**CURRENT ORDER — SOURCE-CONFIRMED:** identity/odometer/envelope/recordedAt rules (`ride.ts:114–138`)→BEGIN→raw C/R (`140–149`)→hit return, or new I→fresh now/discovery→target P before existing S (`151–164`)→command/state/official ride/mileage→response (`471–477`)→commit→annotations (`479–483`). Current route has **no O**.

**TARGET ORDER — SOURCE-CONDITIONAL:** freeze evaluated recordedAt; probe stops before fresh now/discovery on new insertion; full rollback; final BEGIN→existing O helper newly imported into ride.ts→final raw C/R→hit or mismatch, else original state suffix and response.

**UNCHANGED RULES:** request time evaluation not repeated; fresh suffix clock remains fresh; P-before-existing-S retained; all command-specific restore/trash/state/mileage logic and original annotations. START and saved-ride branches are not falsely collapsed into a universal identical P-lock pattern.

**NEW BEHAVIOR:** O genuinely added to final only, as approved. **NEW FAILURE SURFACE:** missing parent/O contention and second tx failures may precede late hit; unclassified errors ordinarily **400**, NOT_FOUND 404, trash-expired 410, conflict/invalid-transition 409 (`484–487`).

**POSSIBLE REGRESSION:** sampling recordedAt again, freezing fresh server now with recordedAt, querying state for final replay, locking existing S before P, returning sync-style 503 or blanket contention 409, duplicate mileage after unknown completion.

**REQUIRED QUALIFICATION:** timestamp window exceptions, P/S and START/DELETE/RESTORE/SAVE variants, state transitions/trash deadlines, save conflicts, insertion-controlled mileage, stored-response annotations, initial replay with no post-hit O, new final O mapping, pending I and abnormal pool outcomes.

## D. Motorcycle creation

**CURRENT ORDER — SOURCE-CONFIRMED:** identity/initialService evidence/odometer/identity/mileage/image/supplied-ID validity (`garage.ts:286–296`)→BEGIN→optional contextual prefixed C/R (`300–310`)→hit envelope, or O/capacity (`313–317`)→server ID (`318`)→configuration/catalog identity and insertion→initial mileage/profile (`380–396`)→initial service if inserted (`400–418`)→Y/response→commit→created 201 or non-created/replay 200 (`426`).

**TARGET ORDER — SOURCE-CONDITIONAL:** with opId only, same probe and terminal hit; confirmed NEW rolls back before O; final BEGIN→original O→final C/R→hit/mismatch or full original capacity/catalog/identity/creation suffix. Without opId, retain original single no-I O/domain transaction.

**UNCHANGED RULES:** no-opId not forced into receipt protocol; early service authority checks once; final service evidence assertion/record insertion only when domain insertion actually creates; configuration/support/capacity/permanent identity rules; initial mileage event and reusable profile; original configuration wrapper/status.

**NEW BEHAVIOR / FAILURE SURFACE:** provisional create opportunity can become peer replay 200; final O/storage error may preempt late mismatch; new probe/final transport failures. Owner approved release, not weakened creation checks.

**POSSIBLE REGRESSION:** treating provisional receipt insertion as domain motorcycle creation, allocating service in probe, hoisting server UUID/catalog snapshot into probe, counting capacity on replay, duplicate initial mileage/service/profile/Y, remapping source generic absent receipt into new hash error.

**REQUIRED QUALIFICATION:** opId/no-opId/supplied-ID combinations, 201/200, identity/capacity/configuration errors, service exactly once, initial mileage event exactly once, replay wrapper and unclassified storage 503, missing-row generic behavior and pool prerequisites.

## E. Actual legacy ride creation

**CURRENT ORDER — SOURCE-CONFIRMED:** identity/resource→owned/access preflight transaction with O/reconciliation (`garage.ts:45–65,856–860`) **commits**→value normalization/generated legacy ID (`861`)→authority/start/clientRequestId/payload-size/op checks (`862–873`)→actual BEGIN (`874`)→optional contextual prefixed C/R (`875–885`)→hit marker, or actual O/target/access/tombstone (`888–900`)→createRideOnce/mileage (`901–914`)→response/Y (`915–925`)→commit→strip marker/annotate and 200 or 201 (`927–929`).

**TARGET ORDER — SOURCE-CONDITIONAL:** keep earlier preflight exactly once and original generated value; probe is the actual receipt transaction, stops on new insertion before actual O; rollback; final BEGIN→reacquire original O→final C/R→hit/mismatch or unchanged target/dedup/mileage suffix. No-opId remains original no-I domain-dedup path.

**UNCHANGED RULES:** earlier preflight can deny 404/423 before any probe; it retains no lock into actual transaction. Actual target/access/tombstone rules remain fresh. createRideOnce's successful domain insert alone increments mileage; duplicate hashes enforced; response markers/status/wrapper retained.

**NEW BEHAVIOR / FAILURE SURFACE:** preflight success does not prevent later owner failure; loss of provisional priority/late response is approved; second tx failures occur without repeating preflight or generation.

**POSSIBLE REGRESSION:** converting only preflight, regenerating ride ID, double normalization of request-generated value, replaying preflight after rollback, incrementing mileage because final I inserted rather than because ride inserted, giving actual target loss preflight's 404, exposing __replayed.

**REQUIRED QUALIFICATION:** pause after preflight before actual transaction, payload-size/time/ID rules, same/different clientRequestId hashes, successful-insert-only mileage, optional-no-I, 200/201 and original 403/423/409/400/503. Current operation-hash Error("hash") keeps message “hash”; missing receipt dereference stays generic.

## Approved error-precedence matrix: all thirty prospective transitions

These rows apply **only** after INSERT-confirmed NEW probe and acknowledged full rollback. “REPLAY/MISMATCH” means a *potential late* result which final R would learn if O succeeds. No observed initial replay/mismatch or committed success may be replaced by another attempt. Waiting is not terminal contention.

| Approved prospective transition | Sync mutate | Sync clear | Raw state | Motorcycle create with opId | Legacy actual with opId |
|---|---|---|---|---|---|
| Late REPLAY→OWNER_FAILURE | Possible; generic O 503 instead of potential 200 | Possible; generic 503 | Possible; newly added O generic 400 | Possible; generic 503 instead of 200 | Possible after original preflight; generic 503 instead of 200 |
| Late REPLAY→CONTENTION | Possible definitive abort; unclassified 503 | Same, 503 | Same, unclassified 400 | Same, 503 | Same, actual O 503 |
| Late MISMATCH→OWNER_FAILURE | Possible; 503 before potential hash 409 | Possible; 503 before clear hash 409 | Possible; 400 before conflict 409 | Possible; 503 before hash 409 | Possible; 503 before operation hash 409 |
| Late MISMATCH→CONTENTION | Possible known abort, ordinarily 503 | Same 503 | Same 400 | Same 503 | Same 503 |
| Provisional FRESH→REPLAY | Peer h wins; 200 with original replay guards/wrapper | Peer h wins; 200, no new epoch increment | Peer h wins; 200 annotations, no state suffix | Peer h wins; 200, not create 201 | Peer h wins; 200 replay, marker removed |
| Provisional FRESH→MISMATCH | Peer h′ wins; original 409 IDEMPOTENCY_HASH_MISMATCH | Peer h′ wins; 409 “Operation ID hash mismatch” | Peer h′ wins; original fail/conflict 409 | Peer h′ wins; original hash 409 | Peer h′ wins; original hash 409/message |

All are within the explicitly approved exception. Earlier authority/preflight failures and fresh suffix-specific error branches stay at their source locations; no new ownership gate is approved. New transport failures belong to EX08/09 stop obligations, not a new semantic permission. The pool-disposition gap affects a different borrower's safety, not acceptance of these thirty transitions.

**No new unapproved outcome transition is required by the local source transformation.** Do not use this statement to hide runtime cleanup assumptions or normalize codes.
