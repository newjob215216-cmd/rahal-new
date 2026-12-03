IMPLEMENTATION PHASE · NO RUNTIME QUALIFICATION · NO ACTIVATION

# Five actual callback implementation map

All route references are under `artifacts/api-server/src/routes/`. Static inspection confirmed the five existing fresh suffix blocks are byte-for-byte identical to entry HEAD; only preparation, receipt outcome and transaction orchestration changed.

## 1. Sync mutate

Private request body snapshot at `sync.ts:137`; original operationId/validation/authority precedence remains. Original body hash once at 151. Local transaction function at 153.

For final only, original ownerState initialization/lookup, row lock and lockedOwner read are at 154–162, before receipt arbitration. For probe, that block is skipped. Original pre-receipt checks and replay-only maintenance/document evidence assertions remain at their respective claim boundaries.

Matching kind returns the stored response (`190–198`) without fresh clearEpoch/target checks. NEW probe throws at 200. Final NEW enters the original suffix beginning with `body.clearEpoch !== lockedOwner.clearEpoch`; ownerState/lockedOwner remain available for original revision/epoch/Y logic. Domain/receipt writes remain in the same transaction. Wrapper and outer errors are unchanged.

## 2. Sync clear

Original operation validation retained. Complete original request-body representation is privately cloned at `sync.ts:554`, hashed once at 556; no field selection/default normalization added.

Final-only original O initializer/lock/read at 559–564 precedes claim at 565. Original matching receipt returns payload directly; NEW probe throws at 567. Original clear suffix at 568–597 is unchanged, including SQL NULL/subscription filters, private cleanup/recoverable tombstones, Y/response and one clearEpoch increment. Initial replay never enters final or increments epoch; final replay skips suffix.

## 3. Raw ride state

`ride.ts:16` imports existing `lockGarageOwner` without modifying its module. Private body snapshot at 117; original command/time checks and validated recordedAt are evaluated once before transactions. Hash computed once at 141.

Probe skips O; final obtains O at 144 before raw claim. Existing raw read/error/response logic remains at 145–153. NEW probe throws at 154 before fresh now/session/target discovery. Original entire fresh suffix from current now through response persistence is unchanged.

P-before-existing-S and command-specific START/saved-ride/DELETE/RESTORE/SAVE logic remain original. Current session/trash deadlines/server now and DB-dependent SAVE normalization stay live after final NEW, not frozen into probe. Historical replay gets original odometer annotations without current motorcycle/session authorization.

## 4. Motorcycle creation

Private body snapshot at `garage.ts:288`; early service authority/odometer/identity/mileage/image/ID validations remain. Original contextual key/hash are now computed once at 299–300, outside transaction callback. New local orchestration at 301–303.

With opId: probe skips O, preserves original claim/read/replay envelope, and NEW throws at 314. Final takes O at 303 before independent claim and original fresh suffix. Without opId: the initial `runTransaction(Boolean(receiptId))` receives false and directly performs exactly one original no-I O/domain transaction; no probe/reclaim occurs.

Capacity/configuration/permanent identity, original server UUID generation, created-only initial mileage/profile/service, Y/receipt and 201/200/configuration wrapper are unchanged. No fresh server ID or initial service is allocated in probe.

## 5. Actual legacy ride creation

The earlier owned/access preflight (`garage.ts:45–65`, invoked in the generic resource POST) is unchanged and runs once. Prepared value still generates/selects the legacy ID and normalizes request dates once before the actual transaction.

Inside the existing rides branch only: private body snapshot at 881; `Object.assign(value, structuredClone(value))` at 884 detaches already-prepared nested payloads without generating another ID or re-normalizing dates. Stable operationId/key/contextual hash at 885–888. Actual local transaction at 890, not merely preflight.

With opId, confirmed NEW probe throws at 902; final acquires original O before independent I. Without opId, one original no-I transaction runs. Live target/access/tombstone and createRideOnce/clientRequestId/hash/mileage/Y/receipt suffix remain unchanged. Mileage is still controlled by successful domain insertion, not receipt insertion. Internal __replayed removal and duplicate/replay 200 versus inserted 201 remain.

This callback has no separately generated `recordedAt` local; all existing prepared dates/request values are retained. No new timestamp/API field was invented. Raw's explicit recordedAt remains once-only.

## Once-only versus live facts

Frozen privately: trusted ownerId; original body/nested request values; actual operationId/prefix/hash; normalized legacy value/generated ID; raw command/clientRideId and validated recordedAt; original supplied create identity/service fields. Structured clone preserves JSON request data and prepared Dates/undefined without replacing existing hash canonicalization.

Live at original suffix: O/parent availability and epochs, target/access/revisions/tombstones, session/official ride/state/trash/server now, domain duplicate rows, capacity/catalog support/configuration, created-only server-generated IDs/evidence clocks/domain writes.

No mutable req.body reads occur between probe and final in the affected transaction functions. No unrelated live state was cached.

## Source versus runtime result

All five source implementations are present. Static suffix equality and compiler inspection are not proof of runtime locks, arbitration, rollback safety, domain exactly-once effects or activation drain. Those remain separate future gates.
