READ-ONLY AUTHORIZATION REVIEW · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Five exact callback authorization review

All `sync.ts`, `ride.ts` and `garage.ts` citations mean the route files under `artifacts/api-server/src/routes/`. The “future” descriptions are the already-approved contract, **not implemented behavior**.

## 1. Sync mutate

**Current:** configuration-truth middleware at 15–18; identity/envelope and authority-precedence handling at 135–180; local I claim at 181; replay-specific maintenance/document evidence checks at 182–189; fresh O initializer/lock at 191–194; original live suffix at 195–516; wrappers/errors at 518–529.

**Future bounded change:** freeze original body/operationId/entity identifiers/hash once after original middleware/preparation. Keep original transaction-local pre-receipt authority/immutable/evidence precedence in probe. Matching hit is terminal after its original replay-only checks. NEW deliberately rolls back before 191. Final acquires original O inside final, independently arbitrates I, retains replay-only evidence checks on a final matching hit, or runs original suffix only on final NEW.

**Preserve:** clearEpoch equality only on final fresh path; current revision/target/access/immutable-service/attachment/configuration/domain rules; clientRequestId dedup and mileage; all Y/response writes. Retain ownerState and lockedOwner uses rather than replacing them with a different read. No fresh current-target or epoch gate on a replay.

**External mapping:** original 200 configuration/evidence transform; authority 403, hash 409, motorcycle identity 409, garage lock 423, capacity 409, conflict-specific 400/409, fallback 503. New final O failure can precede late replay/mismatch under the approved exception; do not normalize all errors to one code.

**Verdict:** source-feasible in sync.ts; future conformance, arbitration, full rollback and wrapper behavior unqualified.

## 2. Sync clear

**Current:** identity/op validation at 533–536; **full original req.body hash** at 539; claim/hit at 541–542; O at 543–545; bike/entity selection and clear suffix at 546–576; response/mapping at 578–579.

**Future:** original hit remains terminal with no O/epoch increment. NEW probe stops before 543; final BEGIN→original O→independent I→match or unchanged clear suffix.

**Preserve:** do not coerce the hash input to a selected-field or normalized/default body. Retain SQL `garageAccessType <> 'SUBSCRIPTION_ONLY'` semantics at 546, including SQL NULL exclusion; preserve locked-bike/entity filtering, recoverable tombstones, passport/listing/transfer revocation, component-evidence privacy cleanup, Y, response and exactly **one** clearEpoch increment. Replay increments none. No new caller-epoch equality.

**External mapping:** original response; mismatch 409 with “Operation ID hash mismatch”; generic 503. UNKNOWN final clear is not permission to clear again.

**Verdict:** source-feasible in sync.ts, including payload-independent local claim outcome. Epoch and selection qualification remains future.

## 3. Raw ride state

**Current:** trusted identity, body/odometer/envelope/command/time validation at 114–138; hash/claim/read at 140–149; current fresh `now` and session discovery at 151–154; P before existing S at 159–164; command-specific state/domain behavior through 469; response/annotations/error mapping at 471–487. Current callback has **no O**.

**Future:** retain validated recordedAt, original command/body/clientRideId/operationId/hash once in route scope. NEW probe stops before fresh now/discovery. Final adds existing O helper before independent raw I, without changing that helper's file. Matching initial replay does not acquire this new O. Final replay does not load/authorize current session/motorcycle. NEW runs original command/state/target/mileage suffix.

**Preserve:** recordedAt default and validity evaluation exactly once; original DELETE/RESTORE window exceptions; current suffix clock remains fresh. SAVE's merged normalization at 440–443 combines request fields with live session motorcycle/start/distance/duration and final now: do not hoist that DB-dependent result into probe. Retain original command-specific locks rather than falsely claiming every START/saved-ride branch locks an identical P/S sequence.

**External mapping:** original 200 odometer annotations; NOT_FOUND 404, trash expiry 410, conflict/invalid transition 409, other errors ordinarily 400 (`484–487`). Newly added O's unclassified error therefore remains ordinarily 400, not sync-style 503.

**Verdict:** source-feasible in ride.ts with an import from the existing O-helper module, no fourth-file edit. New O failure surface is already approved, not a new semantic request.

## 4. Motorcycle create

**Current:** preparation/initialService authority/odometer/identity/mileage/image/ID checks at 286–296; optional prefixed claim at 300–310; O/capacity at 313–317; server motorcycle UUID at 318 if no supplied ID; live configuration/identity at 319–379; created-only initial mileage event/profile/service at 380–418; Y/response/wrapper/errors at 420–427.

**Future:** freeze original operationId/suppliedId/body and contextual hash once; operationId path alone uses probe/full rollback/final O→I. Terminal hit retains row/created:false/replayed:true. Final NEW retains original live capacity/catalog/configuration/identity/create suffix. No-opId retains original single no-I O/domain transaction.

**Preserve:** new server motorcycle UUID at its original fresh suffix position, not a new request identity allocated in probe. initialService request values stay stable while created-only parse/evidence clock/monotonicity/insertion remains live in final. Initial mileage/profile/service/Y must not be duplicated or performed in probe; provisional I insertion is not motorcycle creation.

**External mapping:** created 201, non-created/replay 200 with configuration-truth wrapper; original not-supported/configuration/hash/capacity/identity/authority/error handling. A missing conflict receipt dereference remains generic failure, not silently normalized to sync's mismatch.

**Verdict:** source-feasible in garage.ts; no-opId, catalog/capacity/service atomicity and status qualification remain future.

## 5. Actual legacy ride-create callback

**Current:** generic resource route begins at 856. Once-only owned/access preflight at 860 uses `ownedMotorcycle:45–65`, a separate committed O/reconciliation transaction. Prepared value, generated ID/date normalization at 861; authority/start/clientRequestId/payload-size/op checks at 862–873; **actual** optional prefixed receipt transaction at 874–885; actual O/live target/access/tombstone at 888–900; createRideOnce/hash/mileage at 901–914; receipt/Y at 915–925; response marker/status/annotations at 927–929; route errors at 963–968.

**Future:** preserve preflight once, outside probe, with its existing denial precedence and reconciliation effects. Preserve the generated legacy ID and normalized value once; freeze original request body/path/contextual hash. With opId, actual NEW probe stops before actual O at 888, fully rolls back, then final reacquires O before independent I. With no opId, keep original no-I domain dedup path. Do not convert merely the preflight and leave the actual receipt callback unchanged.

**Preserve:** stable generated ID and prepared dates across stages; no repeated preflight/generation. There is no separate legacy `recordedAt` local in this inspected callback: preserve all actual request/prepared date values and do not invent a new timestamp field. Raw route's explicit recordedAt evaluation is addressed above. Final live target/access/tombstone and clientRequestId duplicate-row/hash remain original suffix facts.

Successful **domain ride insertion**, not final receipt insertion, governs mileage (`lib/privateHistory.ts:171–179`; garage.ts:901–914). Historical replay skips that suffix. Keep __replayed internal, strip before delivery, retain odometer annotation, duplicate/replay 200 versus inserted 201.

**External mapping:** earlier no-owned preflight can return 404 before probe, access 423; actual later missing target does not gain that preflight 404. Original authority 403, garage 423, hash 409 (including literal operation-hash message “hash”), validation 400 and generic 503 remain.

**Verdict:** source-feasible in garage.ts; later schedules must include the pause between preflight completion and actual callback entry.

## Cross-callback once-only value freeze

| Freeze exactly once | Keep live only at original suffix location |
|---|---|
| Trusted ownerId; actual raw/prefixed operation key; exact canonical hash of original request representation | Account parent/O availability; current authoritative final receipt/hash/payload |
| Validated operationId, original identifiers/command/clearEpoch/revision, stable request body and nested request fields | Current O epoch, target ownership/deletion/access/revision, capacity/classification/catalog support |
| Generated legacy ride ID and prepared normalized legacy dates/value | Current domain duplicate rows/clientRequestId hash, insertion-governed mileage |
| Raw validated recordedAt/default/window evaluation | Raw current session/official ride/state/trash deadline/server now; DB-dependent SAVE normalization |
| Original motorcycle/service request fields and supplied motorcycle ID | Original created-only server IDs, initial mileage event, profile/service evidence clock and domain writes |

Do not re-read mutable req.body between stages. Freezing must preserve existing hash/undefined/field/date representation and original validation order, not introduce a new canonicalization algorithm. Do not freeze unrelated live domain facts or return an abandoned probe response.

## All-five review conclusion

All five can conform within the three named files. The owner may separately authorize that bounded implementation; no code has been changed, and no route/test/qualification result is claimed. Any semantic drift, regenerated request identity, shared-helper edit, abnormal cleanup workaround or required fourth file triggers stop and renewed scope review.
