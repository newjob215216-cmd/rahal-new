READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Current source reconstruction

Source re-read at HEAD `5ad875cb0688a8ee9e098aa70c019e3cdcd3051b`. Citations below are relative to `artifacts/api-server/src/`. Nothing here attests to deployed isolation, constraints, binaries or native outcomes.

| Callback | Reverified source | Current transaction |
|---|---|---|
| Sync mutate | routes/sync.ts:135–198,503–529 | Original mandatory authority/immutable/evidence checks; claim; replay-specific evidence checks; fresh O initialization/lock and clearEpoch; domain/Y and I response together |
| Sync clear | routes/sync.ts:533–589 | Claim before O; selection/tombstones/privacy/Y, response and clearEpoch increment atomic |
| Raw ride | routes/ride.ts:114–184,469–489 | Time/envelope checks outside transaction; raw claim/read; session discovery then target P before existing session lock; command-specific fresh state/mileage; response atomic |
| Motorcycle create | routes/garage.ts:286–317,398–428 | Initial-service evidence/odometer/identity/image/mileage checks; optional prefixed I; O then capacity/configuration/identity/P/E/initial-service; response atomic |
| Actual legacy ride create | routes/garage.ts:45–65,856–929,963–970 | Earlier committed owned/access preflight, then validation, actual optional I→O transaction, target/tombstone/clientRequestId handling and mileage/Y/response |

## Helpers and response boundaries

Before sync route entry, `sync.ts:15–18` applies the configuration-entity `rejectOwnerTruthUpgrade` middleware. Keep that earlier boundary; identity helpers then obtain `authenticatedUserId` and return 401 when absent. Do not move the router-level denial behind receipt work.

All five use `lib/syncPrimitives.ts:11–12`, SHA256 of its existing canonicalJson representation. Sync mutate/clear and raw ride hash the original body. Motorcycle create hashes `{kind: "motorcycle-create", body}` and keys `motorcycle-create:<operationId>`. Legacy ride hashes `{kind: "ride-create", motorcycleId: value.motorcycleId, body: req.body}` and keys `ride-create:<operationId>`. Do not recompute from normalized domain values or strip authority fields. Raw keys and those prefixed strings share the actual owner/op unique index; a raw caller can supply the complete prefixed text.

`sync.ts:69–102` reads schema metadata for legacy operation_hash compatibility, INSERTs applied/empty response with owner/op conflict target, then SELECTs request_hash/response. Newly inserted returns null to continue; conflict with absent row or wrong hash throws hashMismatch. A conflict is not an atomic response read.

`ride.ts:140–151` uses direct SQL, same raw owner/op scope and absent-or-mismatched error. `garage.ts:300–312,875–887` uses prefixed IDs, exact original request-context hashes and ORM INSERT/DO NOTHING. Garage reads dereference `receipt.requestHash` without an absent-row check; an intervening disappearance can therefore become a generic exception rather than the sync/raw-ride mismatch class. Do not normalize that difference silently.

`garageAccess.ts:178–182` INSERTs O before FOR UPDATE; actual new O insertion checks U FK. It is not a pure existing-owner tuple lock. `garage.ts:82–83` delegates to it. No O→U exclusive order is implied.

`privateHistory.ts:171–180` creates a ride once by INSERT result; only successful insertion increments mileage, while a duplicate uses the supplied lookup/hash guard. This helper is not a transaction or automatic retry loop.

Delivery wrappers differ: sync returns transformed entity/evidence; raw ride annotates session/officialRide/motorcycle odometer authority; motorcycle create marks replay internally and returns its existing create/replay status; legacy ride strips internal replay marker and returns 200 for replay/domain duplicate, 201 otherwise, annotating row. Receipt payload and delivered representation are not interchangeable.

## Actual driver transaction behavior

`lib/db/src/index.ts:2,14,57` uses node-postgres Pool and Drizzle. Installed `node_modules/.pnpm/drizzle-orm@0.45.2_@types+pg@8.20.0_pg@8.22.0/node_modules/drizzle-orm/node-postgres/session.js:180–194` acquires a pool client, BEGINs, awaits callback, COMMITs, catches by attempting ROLLBACK and rethrowing, then releases. There is no automatic transaction retry here.

Nested transaction code at 205–220 SAVEPOINTs, RELEASEs on normal return, or ROLLBACK TO and rethrows on exception. **Normal nested return does not relinquish a newly claimed I.** A rollback-to exception also propagates unless deliberately handled by an outer protocol. Current five callbacks contain no such protocol.

A commit error followed by a rollback attempt does not prove that commit did not happen. Existing generic HTTP errors do not constitute an implemented UNKNOWN-aware transaction API.

## Deletion/redaction

`account.ts:511–527,578–612`: O first, retained-ownership denial, dependent cleanup, I/O deletion and final U deletion in one transaction. `ride.ts:566–605`: saved-ride purge redacts matching I responses across owners in its transaction before deleting the ride. Its ordinary discovery read is not a receipt reservation.

Claim arbitration, concurrent deletion/redaction and subsequent response observation must remain distinct. Neither source promises latest-at-delivery privacy nor revocation of a response already sent.
