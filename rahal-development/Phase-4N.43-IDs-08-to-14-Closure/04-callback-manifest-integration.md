# Callback/manifest integration

`contracts43/manifest.cjs` is the single public validation entry point. It enforces expected-only scope and dispatches to `ride-manifest.cjs` or `motorcycle-manifest.cjs`. Tests never close an ID by calling only a codec, classification helper or semantic comparator.

The closed candidate envelope contains callback, owner, operation, epoch, branch, error, response and nine separately checked effect dimensions:

- classification
- entitlement
- domain
- Y
- publication
- receipt
- audit
- privacy
- generated values

All dimensions exist, including empty arrays when forbidden. Extra keys and substituted effects reject. Child/domain, Y, publication and receipt payloads are separate object graphs in authored candidates. Rejection candidates require empty committed-effect arrays; this represents the expected failed callback contract, not native rollback proof.

## Ride paths

Insert, active insert, zero-distance insert, active-to-finalized update, already-finalized update, delete and absent-row delete execute the complete represented ride bundle. Numeric physical scale is 3 for distance and 1 for speed; duration remains integer. Microsecond date and rounding examples execute through the manifest. Each physical ride field has separate insert/update/delete corruption cells.

State-API exclusion and semantic duplicate are early branches of that same manifest, not parallel shadow implementations. A matching session rejects the competing stream. A semantic duplicate can retain preceding classification but does not create a new ride, mileage or Y. Its receipt points to the existing row and exact source revision.

Motorcycle Y produced by the ride helper replaces clearEpoch, unlike the direct child upsert, which retains a prior row's clearEpoch. Publication cursors are explicit captures and need not be consecutive.

## Motorcycle paths

Creation joins sync-specific catalog checks, initial mileage, capacity, identity attempt transcript, reservation, physical bike, optional ownership insertion, mileage event, optional profile insertion, Y and receipt. Identity transcript entries are explicitly expected SELECT/RETURNING results, not observed database outcomes. Existing-private return and foreign-owner rollback expectations are separately exercised.

Profile changes retain all selected physical baseline columns and update only allowed fields. Per-field audit identity and revision are checked separately from physical row/Y revision. The high-prior-revision case distinguishes parent revision 11 from Y/response revision 21.

Delete joins selected physical baseline, privacy projection, generated application/SQL clocks, Y and receipt. No children or component evidence are silently deleted. Absent-bike success requires a suitable existing sync state; arbitrary absent-bike deletion is not assumed to succeed.

Garage classification is derived from bikes, entitlements and subscriptions inside these paths. Included entitlement is no-insert when already present.

## Representation limits

This is a pure JSON/canonical-physical expectation boundary, not the HTTP parser, DB driver or transaction executor. UUID/public-ID/cursor/time captures are declared synthetic inputs and must match output use. Fixtures choose explicit capture instants; they do not assert that separate real server clock calls always coincide. Receipt effects represent completion of an already-claimed fresh operation. Callback-wide replay/claim, unknown transaction termination and native capture verification are not silently folded into these IDs.
