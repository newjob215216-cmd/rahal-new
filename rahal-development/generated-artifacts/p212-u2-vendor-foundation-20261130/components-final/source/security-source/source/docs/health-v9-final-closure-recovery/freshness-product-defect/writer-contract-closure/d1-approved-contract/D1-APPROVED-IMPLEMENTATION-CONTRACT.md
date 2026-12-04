READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Final D1 implementation contract

## 1. Status and authority

**Semantic exception: explicitly APPROVED by the owner.**

**Implementation specification: issued against that approved decision.**

**Production implementation, runtime qualification and activation: NOT AUTHORIZED.**

Authority is the attached owner decision, `attached_assets/Pasted-OWNER-DECISION-D1-RELEASED-PROBE-SEMANTIC-EXCEPTION-I-e_1791358420002.txt`, read in full. It approves the bounded Phase 4J.1 release interval, including clean-account recreation timing, and expressly does not waive EX10. This document supersedes the *pending-approval status* of the Phase 4J.1 recommendations; those historical reports remain unchanged.

Source reverified at HEAD `87e5e4d57264b72273070c25dd800ac64404359a`. API citations below are relative to `artifacts/api-server/src/`; other paths are repository-relative. This is a final source-level implementation specification, not evidence of changed code, deployed constraints, successful native tests or complete application acyclicity.

## 2. Approved invariants and exception limits

1. A committed matching result observed by the **original probe** is terminal historical replay. No owner acquisition follows it. This does not remove a legacy route's already-completed earlier owner/access preflight.
2. Only an INSERT-confirmed **new** provisional I with **no domain effect** may deliberately and completely roll back and then enter a final transaction.
3. Rollback ends provisional priority. A peer may win the unchanged owner/op text with h or h′; the original caller may later replay or mismatch.
4. Final O acquisition may fail or definitively contend before discovery of that late replay/mismatch. This includes proposed O for raw ride, as described in the approved Phase 4J.1 exception.
5. Fixed C2/C3 clean-account recreation can permit a new ordinary fresh decision; it cannot restore old receipts, ownership, history, private data or Health authority. The writer never bootstraps U. Same ownerId/epoch number is not account-generation continuity.
6. Late receipt observation is statement-time observation. Committed deletion/redaction can change final state/payload; no latest-at-delivery or response-time-equivalence guarantee is created.
7. UNKNOWN is terminal for this logical request. Failed/unknown transactions never automatically continue or retry.
8. No committed probe placeholders, receipt-key changes, generation fields, current-motorcycle-ownership gate on historical replay, delivery authorization, global locks, universal gateway or Health U/I coordination.
9. Exact admission-fence/request-and-transaction-drain gate remains mandatory across all five callbacks. Semantic approval does not approve unsafe mixed deployment.

B1 uniqueness, original request/replay-specific prechecks and route-specific response/error mappings remain fixed. D4 remains separate.

## 3. Resources and identities

* U: existing account parent. O: owner sync-state initializer/lock. I: owner/operation receipt. P: target motorcycle. S: existing ride session. Y: sync entity/change records.
* k=(trusted ownerId, original actual operationId string). No new prefix, generation suffix or epoch component.
* Raw sync/state hash: original body through existing canonicalJson/SHA256 (`lib/syncPrimitives.ts:5–12`).
* Motorcycle create k uses `motorcycle-create:<operationId>` and hash `{kind:"motorcycle-create",body}` (`routes/garage.ts:300–301`).
* Legacy ride k uses `ride-create:<operationId>` and hash `{kind:"ride-create",motorcycleId:value.motorcycleId,body:req.body}` (`garage.ts:875–876`).
* Preserve `claimSyncOperation`'s operation_hash schema compatibility (`sync.ts:69–90`), not a new migration.
* Raw and prefixed strings share the unique (ownerId, operationId) declaration (`lib/db/src/schema/rahal.ts:262–271`). Maintenance-prefixed collision remains possible. Hash difference does not avoid arbitration/waiting.

## 4. Exact transaction choreography

### Request preparation — once

Perform original router/authentication/envelope/request-time checks in their original order. Prepare original request-derived inputs once, including hashes, normalized resource values, generated legacy ID and recordedAt evaluation. Do not regenerate IDs, normalize the hash differently or resample an already-evaluated client-time validity window after rollback.

Preserve the legacy owned/access preflight transaction once, before the actual receipt probe. Its reconciliation may commit; this is an existing route effect, not work done inside the new probe. No probe rollback undoes or retains that earlier transaction.

### Probe transaction P

1. BEGIN through the existing transaction wrapper.
2. Execute original transaction-local **pre-receipt** checks, not fresh suffix checks.
3. Execute the original INSERT/ON CONFLICT arbitration with unchanged key/hash.
4. If not newly inserted, use the original conflict response SELECT and hash/missing-row behavior:
   * Matching response → original replay-specific checks → normal transaction completion → route replay wrapper/delivery. No final transaction and no new O.
   * Mismatch, missing-row behavior, replay-check denial or actual error → original failure path. No final continuation.
5. If INSERT confirms new I, execute **no O, P/S/domain/Y/response-success work in this probe**. Deliberately abort to a full rollback.
6. Final is permitted only after authoritative probe termination with no retained I/FK effects.

The original provisional row may contain applied/empty response internally. It must never commit or be delivered as success. A normal callback return commits with the installed wrapper; it cannot signal “continue fresh.”

### Final transaction F — exactly one attempt

1. BEGIN a **new** transaction, only after the confirmed planned rollback above.
2. Acquire/initialize O **inside F**, retaining it through final arbitration and completion. Never acquire/commit O in an earlier standalone transaction.
3. Run the unchanged-key/hash atomic INSERT arbitration again.
4. Existing matching receipt → original replay-specific checks → normal transaction completion and original replay wrapper. No fresh domain checks/effects.
5. Mismatch/missing/conflict read error → original route failure and rollback. No fresh work or error-repair lookup.
6. Confirmed new final I → unchanged route-specific fresh suffix, including original live target/access/epoch/state checks and domain/Y effects.
7. Persist original response with the new final I in the **same F** as domain effects.
8. COMMIT; only successful completion is durable FRESH_SUCCESS. Deliver original wrapper/status afterwards.
9. Any actual failure or unknown outcome stops. No loop, fallback final attempt, new receipt namespace or delayed automatic retry.

Claiming new I does not itself prove successful command completion. At most one fresh suffix can commit while retained same-key uniqueness and atomic transaction assumptions hold; no once-ever guarantee spans account/receipt destruction.

## 5. Required claim result and rollback boundary

### Newly inserted means INSERT-confirmed

Future code must represent insertion status independently of receipt payload: conceptually **NEW_INSERT_CONFIRMED** versus **EXISTING_MATCH(response)**; original mismatch/error paths remain errors. These are internal control-flow outcomes, not API fields or database statuses.

Current `claimSyncOperation` returns null for an inserted row (`sync.ts:91`), but otherwise returns `prior.response` (`101`); its callers use `receipt !== null` (`181–182,541–542`). **A payload/null sentinel alone is not acceptable evidence of a newly inserted row.** The approved decision explicitly requires insertion confirmation.

The declared JSONB NOT NULL response (`lib/db/src/schema/rahal.ts:267`) is not a JSON-object shape guarantee. No response-shape CHECK was found in the searched schema/migration sources. This is not a finding about deployed data. Future handling must never mistake a retained matching JSON null or malformed stored payload for a new insertion. An existing response stays the existing-result branch; wrapper/shape failure must not enter a fresh suffix or introduce O. Do not rewrite malformed historical payloads, create a migration, or invent a normalized public error as part of this contract.

For raw ride and garage branches, insertion rows are already directly inspected (`ride.ts:142–149`; `garage.ts:303–310,878–885`). Preserve that actual evidence when splitting them.

### Planned rollback, not broad failure recovery

The installed Drizzle node-postgres wrapper:

* awaits BEGIN, callback, then COMMIT on normal return;
* on callback/commit error awaits ROLLBACK, then rethrows;
* releases the pool client in finally;
* has no built-in automatic transaction retry.

Source: `node_modules/.pnpm/drizzle-orm@0.45.2_@types+pg@8.20.0_pg@8.22.0/node_modules/drizzle-orm/node-postgres/session.js:180–194`.

Future orchestration must use an invocation-private planned-abort identity, generated only after **confirmed new insertion with no domain effect**. Throw that distinguished outcome through the full wrapper. Only that **same invocation's** distinguished outcome returned after successful awaited ROLLBACK may authorize F. Do not catch by public error text/code, accept an arbitrary transaction error, or translate rollback failure into the distinguished outcome.

If awaited rollback fails, the wrapper throws that failure instead; stop. If connection state/transaction termination is ambiguous, stop. COMMIT failure is never this planned abort, even if a subsequent rollback command returns successfully. No changes to vendor code, pool/session lifetime or DB retry facilities are authorized.

The concrete implementation must preserve this proof boundary under its actual error wrapper. Source mechanics justify the proposed boundary; native rollback/connection qualification remains a separate gate. Savepoints are not selected for this final contract.

## 6. Five exact callback contracts

### 6.1 Sync mutate

Current boundary: `routes/sync.ts:15–18,135–198,510–529`.

* Preserve configuration truth middleware before route entry, trusted identity, envelope/Health-authority exceptions, immutable-service/evidence/odometer/measurement/Health denial precedence.
* Probe contains the original preclaim checks and C/R; existing maintenance/document hit runs the original replay-only evidence assertions.
* New probe aborts before the O initialization at original line 191.
* Final begins, performs original O initialization/lock, then final claim. **Final matching replay must run the same replay-only evidence assertions.** It must not run fresh clearEpoch equality or current-target gates.
* New final I runs original clearEpoch equality and entity/domain/Y/response suffix, once.
* Keep original fresh authority/immutable/access/revision/mileage/configuration/identity behavior, not a simplified duplicate loader.
* Delivery: original 200 entity/configuration/evidence transform. Authority 403; hash mismatch 409; garage lock 423; capacity/identity/domain branches and generic storage 503 remain.
* Same numeric epoch after clean recreation does not prove old-account continuity. No generation predicate is added.

### 6.2 Sync clear

Current boundary: `sync.ts:533–579`.

* Identity/op validation and whole-body hash once; no caller epoch equality gate.
* Original probe C/R hit returns stored JSON and terminates before O.
* New probe aborts; final BEGIN→original O→final C/R.
* Final hit skips clear and epoch increment. Final new claim keeps original bike/entity selection including SQL NULL/subscription-only treatment, recoverable tombstones, component/private cleanup, Y, response and **one** clearEpoch increment.
* Delivery 200; mismatch 409 with original “Operation ID hash mismatch”; fallback 503. Unknown final clear must not cause another clear.

### 6.3 Raw ride state

Current boundary: `ride.ts:114–164,469–487`.

* Preserve authority/envelope/command-specific recordedAt validation once before probe.
* Probe directly retains original raw claim/read and missing-or-mismatched conflict failure; no state discovery or domain work after a newly inserted probe.
* Final adds O initialization/lock **before** final raw claim. This is an approved new resource/failure surface, not existing behavior.
* Final hit returns original stored response with odometer annotations; do not discover/authorize current motorcycle/session for replay.
* Final new I runs original discovery, target P before existing S, state/command/fresh time rules, official ride and mileage effects, original response persistence.
* Delivery 200; fresh NOT_FOUND 404, RIDE_TRASH_EXPIRED 410, conflict/INVALID_RIDE_TRANSITION 409, otherwise 400 remain. An unclassified new O/driver failure ordinarily remains 400, not a normalized sync-style 503.

### 6.4 Motorcycle creation

Current boundary: `garage.ts:286–317,398–427`.

* Preserve initialService evidence/odometer/identity/mileage/image/ID checks before probe.
* With operationId: original prefixed claim/read in probe; existing hit keeps `created:false,replayed:true`.
* New probe aborts before original O. Final BEGIN→original O→final prefixed claim. Final hit skips capacity/catalog/identity/create/initial service work.
* Final new I retains original capacity/configuration/permanent identity/creation/initial-service/Y suffix and receipt response atomically. No duplicate initial-service effect.
* Without operationId: **no probe or reclaim**. Retain original no-I O/domain path and supplied-ID rules.
* Original created 201/non-created or replay 200 with configuration wrapper; original authority/configuration/capacity/identity/hash/storage mappings. Missing after conflict retains source generic dereference failure, not silently normalized to sync mismatch.

### 6.5 Actual legacy ride creation

Current boundary: `garage.ts:45–65,856–929,963–970`.

* Keep original committed owned/access preflight once, then normalization/authority/start/clientRequestId/payload-size/op validation. Reuse the same normalized/generated ride identity after probe rollback.
* With operationId: probe is the **actual** receipt arbitration at original line 875, not the earlier preflight. Matching hit retains replay marker/response and terminates.
* New probe aborts; final BEGIN→reacquired original O→final prefixed claim.
* Final hit keeps original replay behavior, marker stripped, row annotated, 200. No fresh target/access/tombstone/clientRequestId/mileage checks on that hit beyond original earlier/replay checks.
* Final new I runs original target/access/tombstone checks, createRideOnce/clientRequestId hash guard, mileage **only on successful domain insertion**, Y and response atomic.
* Without operationId: preserve original no-I transaction and domain dedup.
* Inserted 201; historical replay or domain duplicate 200. Evidence/odometer 403, GarageLockedError 423, original hash 409, resource validation 400 and generic storage 503 remain. Actual target loss is not silently remapped to preflight's 404; missing receipt retains original generic failure.

## 7. Terminal states and approved substitutions

| Logical state | Required basis / permitted next step |
|---|---|
| REPLAY | Matching committed result and original replay-specific checks. Initial hit is terminal; late final hit commits/completes without fresh suffix |
| FRESH_SUCCESS | Final new I/domain/response durably commit together |
| FRESH_DOMAIN_FAILURE | Original final fresh command fails with known termination/rollback; no automatic retry |
| RECEIPT_MISMATCH | Original hash/absent-row behavior in probe or final. Probe mismatch cannot continue |
| OWNER_FAILURE | Final O/parent acquisition prevents progress; no lookup repair, bootstrap or retry |
| CONFLICT/CONTENTION | Definitively ended conflicting attempt. Waiting alone is not terminal |
| UNKNOWN | Outcome or termination cannot be established. Absorbing for automatic control flow |

Approved substitutions concern **prospective**, not observed terminal, outcomes: abandoned fresh priority→late replay/mismatch; potential late replay/mismatch→O failure/contention; later deletion/recreation/redaction can change the final decision/image. No already observed initial replay/mismatch or committed success is replaced by a new attempt.

Current generic HTTP 400/503 does not prove a known rollback or declare an implemented UNKNOWN API. Do not add public terminal enums or change error mappings without separate authorization.

## 8. Lifecycle, privacy and authority boundary

Eligible deletion can remove I/O/U between phases; retained ownership may block deletion (`account.ts:511–523,578–593`). Clean new-U insertion/commit is an externally controlled C2/C3 boundary, not a writer recovery operation. A still-running request can make only an ordinary new fresh decision in legitimate new state; old data/authority are never restored.

A→B→A is not original ownership epoch recovery. Transfer's new ownership rows/privacy cleanup remain (`ownership.ts:428–528`). Receipt replay is not current Health authority.

Ride purge redacts matching stored response shapes at its own transaction point (`ride.ts:580–602`). A late final read observes its actual committed image; rolled-back redaction may leave the original image. The invalid “matching probe hit→rollback→final reread” schedule is prohibited. No latest-at-delivery privacy gate or cached old-response fallback.

## 9. Future source-edit boundary — not permission to edit

| File | Exact later responsibility |
|---|---|
| `artifacts/api-server/src/routes/sync.ts` | Explicit insertion-versus-existing helper outcome and operation_hash compatibility; mutate/clear probe termination and final O-before-I orchestration; original suffix/wrappers/check order |
| `artifacts/api-server/src/routes/ride.ts` | State callback split and new final O acquisition; direct claim proof and response/error preservation; no purge/recovery-worker redesign |
| `artifacts/api-server/src/routes/garage.ts` | Motorcycle-create and actual legacy-ride optional-I splits; preflight/no-I/createRideOnce preservation; original statuses/errors |

Use route-local control flow. A tiny invocation-private control-flow helper may be factored only if separately reviewed within this same bounded responsibility; this contract does not require a new shared file and does not authorize a writer gateway or universal manager.

Read/reference only: existing O helper, hashing, privateHistory/createRideOnce, DB wrapper/schema, account deletion/recreation, maintenance, ownership/transfer and Phase 4J.1 reports. No schema/migration, vendor wrapper, hash/key format, maintenance replay gate, account lifecycle, AI, subscription, UI, odometer authority or Health/D4 changes.

Future tests/harness edits require separate runtime/test authorization; proposed qualification is in the gate document. No source or test has been edited now.

## 10. Activation and delivery boundary

The exact unwaived gate is reproduced in `D1-IMPLEMENTATION-GATE.md`. All five old branches, serving versions, delayed request contexts and DB transactions are covered. Raw/prefixed collisions and the actual legacy callback are included. A single changed callback or completed legacy preflight cannot certify safety.

This contract closes the previously unapproved **semantic choice**, not Health, D4, H5, qualification, deployment or application-wide cycle analysis.

Health = OPEN

H5 = NOT AUTHORIZED
