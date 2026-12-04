READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Five explicit candidate-B sequences

These are proposed sequences for testing compatibility, not accepted implementation. “Probe rollback” always means authoritative full termination with no domain effect. “Final” always starts a new transaction **before** O, retaining O through final I/domain/response/commit. Existing HTTP mappings are preserved, not replaced by the logical terminal labels.

## Sync mutate

The existing configuration-entity router middleware precedes these route-local steps and remains unchanged.

1. Committed replay: identity/envelope exception order → BEGIN → immutable/evidence/authority prechecks → original claim/read → replay-only evidence guards → commit/read completion → original entity/evidence wrapper.
2. Fresh: same probe prefix → new I → confirmed rollback → final BEGIN/O → final claim; new I → original clearEpoch check and live domain checks → entity/Y/response → commit → 200 wrapper.
3. Mismatch: probe mismatch throws original 409; final mismatch only after successful O, before domain. Absent conflict row remains original hashMismatch behavior.
4. Pending receipt: original probe INSERT waits for resolution; committed winner read or rolled-back competitor permits new probe, then rollback/final path.
5. O missing: replay does not initialize it; fresh final runs original initializer, including U FK; no user creation.
6. O contention: final may wait/fail before late replay; no timeout/retry invented.
7. Deletion: probe arbitrates against I removal; release permits deletion before final O; original authority denials stay earlier.
8. Redaction: original response SELECT remains hit point; final existing receipt is read later; no old response rewrite.
9. Lost ACK: probe terminal unknown stops; final commit unknown remains UNKNOWN despite generic HTTP error.
10. Duplicate: final same-key claim arbitrates; replay-only evidence guards apply also to final replay, clearEpoch/domain only to new final claim.

Measurement/odometer/Health eligibility and immutable maintenance precedence stay in their current preclaim branches. Do not replay a formerly ignored authority field.

## Sync clear

1. Replay: identity/op validation → original full-body hash and probe claim/read → commit → original JSON.
2. Fresh: probe new → rollback → final BEGIN/O→I → original bike/entity selection, clear/privacy/Y, response and one clearEpoch increment → commit.
3. Mismatch: original 409 text “Operation ID hash mismatch,” whether probe or final; final can be preceded by O failure.
4. Pending: old claim arbitration, then hit/mismatch/new-probe branch.
5. Missing O: only fresh final initializes; replay remains earlier.
6. Contention: final O waits/fails, no manufactured conflict mapping.
7. Deletion: old probe wait/read behavior preserved; after release parent can disappear; fail through source storage mapping without bootstrap.
8. Redaction: read exact observed stored response; no replay-time rewriting.
9. Lost ACK: no repeated clear; ambiguous final epoch increment is UNKNOWN.
10. Duplicate: one committed final claim/clear while receipt exists; matched response skips new epoch increment.

No new clearEpoch equality check. Preserve SQL NULL handling and subscription-only selection, component evidence privacy cleanup and recoverable tombstones.

## Raw ride

1. Replay: identity/odometer authority/envelope → original recordedAt validation (including command-specific exceptions) → original raw claim/read → commit → original odometer annotations.
2. Fresh: new probe rollback → final BEGIN → proposed O acquisition → final raw claim → original discovery, P-before-existing-S, state/time/ownership/mileage checks → response → commit.
3. Mismatch: use existing fail/IDEMPOTENCY_HASH_MISMATCH and conflict mapping, not sync's generic error path.
4. Pending: probe INSERT arbitrates; final does not mutate merely because an earlier SELECT missed.
5. Missing O: proposed initialization is new for raw ride; can fail before final replay. Existing U is not automatically created.
6. Contention: O adds a new wait/failure surface; source catch ordinarily maps unclassified errors to 400, not a universal 503.
7. Deletion: original I arbitration on hit; release allows parent/target loss before final. Fresh target validation still occurs.
8. Redaction: read stored response at its actual statement point, then annotate; no restored route/private locations.
9. Lost ACK: final saved ride/mileage may have committed; never repeat automatically.
10. Duplicate: final receipt wins once; original state machine still controls session/official-ride duplicates. Proposed O must not reorder P and existing S.

No new universal current-ownership replay check. Preserve source recordedAt evaluation rather than silently resampling it after probe rollback; original domain-time checks remain in final suffix.

## Motorcycle creation

1. Replay: identity, initialService evidence, odometer, required identity/mileage/image/ID validation → optional prefixed probe claim/read → internal replay marker → commit → original replay status/wrapper.
2. Fresh: probe rollback → final BEGIN/O→prefixed I → original capacity/configuration/permanent identity/create/E/initialService/Y → I response → commit/create wrapper.
3. Mismatch: original 409 hash mapping. Missing receipt after conflict retains source's dereference/generic failure, not silently normalized to sync mismatch.
4. Pending: old ORM INSERT arbitration, exact contextual hash.
5. Missing O: fresh initializer; existing replay bypasses it.
6. Contention: O before final receipt can mask late replay/mismatch; source storage mapping retained.
7. Deletion: no automatic user recreation; C2/C3 external bootstrap does not restore deleted I or ownership.
8. Redaction: preserve receipt's current read value and source wrapper, never unredact stored payload.
9. Lost ACK: receipt/motorcycle/initial service atomic; unknown completion is not permission to create again.
10. Duplicate: final I handles same operation; supplied-ID/capacity/identity rules remain. If no operationId, skip probe/final I entirely and retain original no-I path.

## Actual legacy ride create

1. Replay: identity/resource → original owned/access preflight commits → normalize/authority/start/clientRequestId/payload-size/op checks → actual prefixed probe claim/read → marker → commit → strip marker, annotate row, 200.
2. Fresh: new probe rollback → final BEGIN/O→prefixed I → target/access/tombstone checks → createRideOnce/clientRequestId hash guard → mileage only on insert, Y, response → commit → duplicate 200 or inserted 201.
3. Mismatch: preserve operation hash and domain clientRequestId mismatch mappings; absent conflict row retains generic source exception.
4. Pending: original ORM claim arbitrates; preflight remains earlier, not a retained owner lock.
5. Missing O: preflight may initialize it already; actual final must still reacquire/recheck. Do not remove preflight semantics.
6. Contention: actual O may wait/fail after released probe, independently of successful preflight.
7. Deletion: preflight can deny before any replay, as today; deletion after it still affects actual transaction and final target checks.
8. Redaction: existing stored result may have route fields stripped; preserve it and the row wrapper.
9. Lost ACK: no automatic second mileage increment; uncertain commit remains UNKNOWN.
10. Duplicate: final I plus unchanged createRideOnce prevents repeated insertion/mileage while identity retained; no-op-ID requests keep original domain dedup without a receipt.

The actual callback, not only its earlier access preflight, must be included in a future migration.
