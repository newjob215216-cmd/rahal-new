# Phase 4D — ride and maintenance compatibility

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Ride's actual transaction, not the H4 shorthand

`routes/ride.ts:117–149`: authentication/authority/envelope/command and recordedAt validation precede tx; I INSERT is raw owner/operation, hash of original body; matching committed response returns before session/target checks. There is **no owner-state lock** in the current ride command. Preclaim validation and RESTORE/DELETE timestamp-window behavior at 130–137 must stay before newly proposed O.

| Branch | BEFORE | AFTER, proposal only |
|---|---|---|
| Existing session | I → discovery SELECT → **P FOR UPDATE → session FOR UPDATE** → command (`152–168`) | **O → I**, unchanged P-before-session and reread |
| START, no session | I → tombstone/bike reads → session INSERT/P FK (`169–187`) | O → I → unchanged suffix; do not fabricate existing-P FOR UPDATE |
| DELETE_SAVED/RESTORE_SAVED | I → resolve legacy saved ride/target → branch P and ride mutation/deletion-event/Y (`190–371`) | O → I → same target, Trash deadlines, tombstone and restore grace semantics |
| SAVE | I → existing P/session → tombstone validation → official ride INSERT → conditional **P official mileage increment** → session SAVED (`409–452`) | O → I → identical SAVE/mileage suffix |
| DISCARD/UNDO/RESTORE | I → existing P/session → stable event-time overlay/window checks (`375–437`) | O → I → unchanged state machine, deadlines and conditional updates |
| Existing matching receipt | I conflict/read → immediate response; no O/P/session today | Moved O before I adds owner lock/possible initialization; replay still before P/session. Side-effect and storage-failure precedence issue remains |

O must be coordination only. Do **not** add new entitlement checks, caller clearEpoch, epoch-scoped I, mileage acceptance or new evidence trust. Ride's raw receipt identity and hash must remain byte-for-byte wire-compatible. Do not trim raw IDs.

### Mileage and failure facts

SAVE derives official data from server session (`440–442`), validates it, inserts official ride (`444`), rejects insertion collision (`445`), adds positive session distance to P (`447–449`), then marks session SAVED (`451`). All of this and I response at 475 is one transaction. No official mileage is applied merely by observing/starting/discarding a session. A failed command rolls back I, ride, P and state together; an old matching receipt does not repeat mileage.

Generic live sync ride creation remains a separate authority path: `sync.ts:227–234` refuses new legacy stream when a stable session exists; `303–329` uses `shouldApplyRideMileage` before P change. Mounted legacy garage ride creation uses `createRideOnce`, clientRequestId/hash duplicate checks and guarded increment (`garage.ts:901–912`). Those are real production-compatible paths, not tests.

The narrow three-operation move leaves legacy garage's **Iride-create→O** prefix at 878–888 and motorcycle create's **Icreate→O** prefix at 303–313. Raw owner-first ride can submit either short complete prefixed key, producing R2. Do not declare ride compatibility closed after reviewing only `/ride/state`.

## Maintenance remains unchanged

Exact prefix at `maintenance.ts:348–418`:

```text
O init/FOR UPDATE
→ resolve access (may reconcile other owner bikes)
→ optional workshop FOR UPDATE → QR credential FOR UPDATE
→ target P FOR UPDATE/current ownership/tombstone
→ expectedRevision/stateToken, monotonic completion mileage and catalog/context checks
→ I("maintenance-complete:<bike>:<normalized op>")
→ replay or authoritative M → audit/sync → I response → COMMIT
```

Operation normalization is trim/slice128 at 304. Hash contains normalized clean request, action, owner and motorcycle (`347,381`). Target authorization and state validation precede receipt (`366–388`); preserve this deliberate denial/replay order. Maintenance replay is not a universal “receipt first” pattern.

`lib/maintenanceCommand.ts:80–111` inserts authoritative evidence under the caller's transaction; it is not an independent I issuer. Invoice/event/completion uniqueness and workshop/user/P references must still be checked in later native qualification. This design does not change service verification, invoice fingerprints, history anchors, audit or sync publication.

### Pair compatibility after the move

* Sync mutate/clear and ride become O→raw I for the same owner. Maintenance already holds O before I. A same maintenance key cannot be simultaneously reserved by one while the other holds that owner's O: the original R1 acquisition schedule is cut.
* This does not require maintenance to acquire I before P, change expectedRevision behavior or suppress checks on replay.
* Different owners' O and I keys differ. Shared workshop/catalog/root/unique resources can still cause contention; per-owner serialization is not a universal acyclicity theorem.
* History is O→P→Ihistory→optional correction H (`history.ts:334–371`); caller record timestamps/operation keys and dedicated history rejection in generic sync stay unchanged.
* Completed receipt responses, new M rows and sync/audit effects stay transactionally coupled. No partial authoritative service acceptance or independent Health persistence step is introduced.

## Non-I recovery workers and refuted inverse edges

Discard recovery (`ride.ts:511–539`) conditionally updates S, then inserts attempt audit; it does not acquire O. `ride_attempt_audit.motorcycle_id` has **no FK** in both current schema (`lib/db/src/schema/rahal.ts:878–893`) and migration 0053. It would be wrong to infer a worker S→P FK opposite command P→S. Also do not span the worker's completed transaction into a later command.

Saved-ride purge (`ride.ts:566–604`) holds R, redacts sync/private **existing receipt responses across owners**, then deletes R; no O. It is a real scheduled dependency, not an independent new I claim. Fresh uncommitted command receipts are not visible to its ordinary receipt SELECT. Multi-row/native schedules are unexecuted, so no universal purge/command absence-of-cycle claim is made.

## Remaining compatibility gate and future evidence

Strict replay-footprint and error precedence cannot be claimed preserved by an unconditional O move when current replay skips O. Preserve healthy-storage domain suffix; separately review existing-receipt/initialization behavior without changing keys, authority or authentication. The expanded design must include **both omitted garage claim branches**, not merely more tests of ride state.

Future, not executed: original maintenance/raw same-key schedule; R2 garage prefixes; all ride commands/new and existing sessions; same body replay versus hash mismatch; official SAVE rollback and lost ACK; legacy/state stream exclusivity; no-row delete tombstone; expired RESTORE; transfer concurrent SAVE; workshop QR rotate/revoke; immutable maintenance denial; invoice/event duplicates; audit/sync atomicity. No test, timeout or retry policy was added.
