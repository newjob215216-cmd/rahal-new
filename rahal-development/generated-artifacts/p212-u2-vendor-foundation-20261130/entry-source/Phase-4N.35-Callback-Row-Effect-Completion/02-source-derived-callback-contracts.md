# Source-derived callback contracts

## Source and historical evidence

Source paths below are relative to `artifacts/api-server/src/`. Relevant historical evidence lives under `docs/health-v9-final-closure-recovery/freshness-product-defect/writer-contract-closure/`, especially:

- `r1-resolution-design/R1-RIDE-MAINTENANCE-COMPATIBILITY.md`
- `r1-resolution-design/R1-SYNC-CLEAR-SEMANTICS.md`
- `r1-resolution-design/expanded/replay-user-resolution/contract-adjudication/4G-REPLAY-CONTRACT-OPTIONS.md`
- `r1-resolution-design/expanded/replay-user-resolution/final-writer-contract-design/4H-REPLAY-AND-LIFECYCLE.md`
- `d1-d4-resolution/4I-D1-REPLAY-FRESH.md`
- `phase-4j/D1-4J-SOURCE-RECONSTRUCTION.md`
- `phase-4j/D1-4J-FIVE-CALLBACK-CHOREOGRAPHY.md`
- `phase-4j1/D1-4J1-LIFECYCLE-PRIVACY.md`

These distinguish original claim/read arbitration, provisional rollback, final fresh work, lost-ACK uncertainty, receipt redaction and historical replay. Historical design documents are not proof that native execution occurred. Their line references can predate current source.

## Motorcycle create

`routes/garage.ts:286–437` validates the request, requires configurationId (`323–325`), matches supported catalog identity, prepares a supplied or generated private ID and calls `insertMotorcycleWithIdentity`. `lib/motorcycleIdentity.ts:29–78` returns an existing private-ID row before reservation, otherwise reserves server-generated public identity and attempts insertion. Successful insertion creates a CURRENT ownership association with its own generated ID.

`garage.ts:379–400` checks returned owner, writes one insertion-only initial mileage event and attempts a configuration knowledge-profile insert even when the motorcycle was not newly inserted. Initial mileage is stored to one decimal place with INITIAL_OWNER_REPORTED/OWNER_REPORTED and a motorcycle-specific mileage operation key. The key is not the outer receipt key.

`garage.ts:401–426` optionally creates insertion-only initial SELF_REPORTED maintenance with rounded completedMileage, trimmed performedWork, owner_recorded verification and a receipt-derived completion operation ID when present. This helper inserts maintenance; it does not grant arbitrary history-event writes (`lib/maintenanceCommand.ts:87–143`). Monotonic maintenance validation is a separate precondition.

Motorcycle Y publication occurs only on insertion. Optional receipt key is `motorcycle-create:<operationId>`; hash includes `{kind:"motorcycle-create",body}`. Domain duplicate is not receipt replay. There is no Passport/sale/transfer mutation or Health mutation in this creation contract.

Implemented projections: motorcycle identity/configuration/mileage/revision; ownership association; initial mileage event; reusable profile; initial service; publication header; receipt. Public identity reservation rows, complete catalog projections and cross-row generated-value relationships remain incomplete.

## Legacy ride create

`routes/garage.ts:865–950` prepares ride identity, checks owned access, excludes competing state-API identities, performs insertion or a matching duplicate lookup, and persists an optional receipt. `lib/privateHistory.ts:115–142,152–180` defines semantic duplicate hashing and mileage eligibility. A ride with endedAt is finalized; otherwise the active-status set is active/pending/recording/in_progress/in-progress. Other statuses preserve legacy finalized behavior.

Eligible actual insertion increments motorcycle mileage and revision once; domain duplicate does not. Ride and motorcycle Y publications occur only for nonduplicate insertion. No generic history-event write is established. Receipt key is `ride-create:<operationId>`, with contextual kind/motorcycle/body hash; epoch is not part of the key.

Implemented projections cover the main ride fields, insertion/duplicate distinction, scalar mileage/revision and publication headers. Complete semantic payload comparison, normalization and cross-row publication/receipt coupling are not implemented.

## Raw ride

`routes/ride.ts:115–481` implements state commands and raw owner/operation receipts. Existing sessions are discovered through their motorcycle before state changes. START creates ACTIVE; PAUSE/RESUME/STOP follow `lib/rideState.ts:6–21`. DISCARD creates a ten-second recovery overlay; finalization writes a discard audit and seven-day Trash projection (`ride.ts:502–519`). The discard audit is not an arbitrary motorcycle history event.

SAVE requires STOPPING, inserts the official ride with stable clientRideId, increments mileage only for positive session distance, and changes session to SAVED (`442–456`). Saved deletion and restoration (`194–408`) have separate tombstone/deletion-event/privacy timing behavior. Raw receipt key is the unprefixed operationId; response persistence is at `475–480`. Historical replay precedes fresh session/ownership work.

Implemented session recipes cover a subset of commands, save-row projection, save mileage, discard-audit projection and receipt. Only START has a literal positive session test in this continuation; untested command recipes are not qualified. Saved delete/restore, UNDO, full metadata and row-set choreography remain incomplete.

## Sync mutate

`routes/sync.ts:190–204` returns matching receipts before checking fresh clearEpoch. Child operations (`205–327`) use resource-specific fields and immutable/evidence guards. `420–515` restricts existing motorcycle updates to five profile fields, requires exact configuration for new motorcycles, generates initial mileage/profile effects and writes changed-field audit rows. `516–523` persists Y state/change and receipt.

The new API does not admit history-event as a sync mutation effect. Profile mutation cannot write configuration or operational mileage fields. Profile-change audit is its own table, not a history-event permission.

Implemented projections: existing profile patch/audit, a bounded schedule subset, ride subset, mileage, Y header and receipt. Not a complete representation of child resources, motorcycle creation/deletion, evidence attachment or current-state publication semantics.

## Sync clear

`routes/sync.ts:568–595` selects active non-subscription-only motorcycles (SQL NULL is not equivalent to non-subscription-only), excludes locked-bike entities, creates 30-day motorcycle tombstones, applies Passport/sale/transfer privacy changes, unlinks component evidence, publishes deletions and increments clearEpoch exactly once for fresh work.

The original four privacy contracts are unchanged. Added projections cover owner epoch and motorcycle/entity tombstones. Selection is still supplied as an expected eligibility fact, not independently derived by the new row validator. Entity/bike publication overlap is not reconstructed. These gaps prevent whole-callback completeness.

## Common boundaries

All new rows are selected **expected projections**, not complete database rows. Identity and ownership metadata identify declared scope; they do not prove authorization. Receipt response JSON is compared to independently supplied expected content, not derived from a whole-callback domain result. Generated IDs/times are declared expected values, not evidence of server generation.

No Health mutation is an admitted resource. Rejection of a fabricated Health projection is not proof that a native transaction left Health untouched. Transaction accounting remains in the existing accounting subsystem; none of these domain results supplies transaction identity or xid.
