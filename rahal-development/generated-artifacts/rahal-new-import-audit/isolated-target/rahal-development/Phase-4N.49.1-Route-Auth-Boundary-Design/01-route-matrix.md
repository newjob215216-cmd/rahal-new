# 01 — Five-callback route/auth matrix

Design only; no implementation, callback execution or native qualification. Source paths below are under `artifacts/api-server/src/`.

**Common middleware M:** the unchanged `app.ts` composition: logging/security/trusted-proxy configuration, Clerk proxy, CORS, pre-auth limiter, body parsing/content-type handling, actual Clerk middleware, development-mock provisioner (must remain inactive for these requests), sensitive-endpoint limiter, global garage guard, `/api` router and error handlers (`app.ts:140–233`). No callback is a public-auth exception.

**Auth source A:** `lib/authenticatedUser.ts`, using `getAuth(req).userId` for the genuine Clerk path. **Identity S:** provider-authenticated Clerk subject matching the disposable `rahal_users.id`, not body-supplied owner identity. HMAC and development mock paths are excluded.

| CALLBACK | REAL ROUTE | AUTH MIDDLEWARE | AUTH SOURCE | REQUIRED IDENTITY | AUTHORIZATION CHECK | TRANSACTION ENTRY | DOWNSTREAM FUNCTION | CURRENT NATIVE RUNNER | BLOCKER | MINIMUM REQUIRED BOUNDARY |
|---|---|---|---|---|---|---|---|---|---|---|
| sync mutate | POST `/api/sync/mutate` | M; sync-specific configuration guard | A via identity | S; entityId; child motorcycleId where required | owner-scoped entity/bike selection, classification/access or create capacity; fresh-command clearEpoch check | `runD1Transaction`, `routes/sync.ts:153` | claimSyncOperation; child/profile/create branch; helper/direct Y/change publication | Executor only, no approved route entry | Genuine disposable auth and reviewed full-app launch absent | Shared full-app harness plus valid Clerk bearer |
| sync clear | POST `/api/sync/clear` | M | A via identity | S; operationId; no bike URL identity | owner state lock; owner-scoped active bike/entity selection and subscription exclusions | `runD1Transaction`, `sync.ts:558` | claimSyncOperation; clear loops; recordSyncChange/direct insert | Same limitation | Same gate | Same shared boundary |
| raw ride | POST `/api/ride/state` | M | A via identity | S; clientRideId/operationId; motorcycleId for START or source-resolved bike for other commands | session/ride owner and active-bike checks, locks and command guards | `runD1Transaction`, `ride.ts:143` | command branches, finalizeDiscard, applicable recordSyncChange | Same limitation | Same gate | Same shared boundary; real session/state preparation |
| motorcycle create | POST `/api/motorcycles` | M; garage configuration guard | A via user | S; supported configurationId; optional supplied private ID/operationId | assertGarageCapacity, supported catalog identity and collision ownership checks | `runD1Transaction`, `garage.ts:302` | insertMotorcycleWithIdentity, optional insertAuthoritativeMaintenanceRecord, created-only recordSyncChange | Same limitation | Same gate | Same shared boundary; reviewed disposable catalog baseline |
| legacy ride create | POST `/api/motorcycles/:motorcycleId/rides` (generic `:resource` handler) | M including matching global garage guard; garage router guard where applicable | A via user | S; owned live bike URL ID; clientRequestId/startedAt; optional operationId | separate ownedMotorcycle transaction before preparation; current bike/access check inside create transaction | `db.transaction` in ownedMotorcycle; then `runD1Transaction`, `garage.ts:890` | normalizeResourceDates, validateRidePayload, createRideOnce, conditional ride/bike publications | Same limitation | Same gate; both handler access checks mandatory | Same shared boundary with all separate checks preserved |

Per-callback source anchors: `sync.ts:135–222,347–366,517–545,549–608`; `ride.ts:115–218,490–500`; `garage.ts:27–67,286–437,865–953`. Global garage middleware matches `/motorcycles/:id`, not `/sync`, `/ride/state` or the create collection path.

## Ownership and feasibility supplement

This completes the matrix's ownership, feasibility and evidence columns without treating feasibility as authorization. The required identity in every row is the genuine provider subject plus its local account. Report 03 distinguishes ownership from clearEpoch.

| CALLBACK | OWNERSHIP REQUIREMENTS | FEASIBILITY | EVIDENCE |
|---|---|---|---|
| Sync mutate | Owner-scoped bike/entity; child bike must be live and accessible; fresh clearEpoch must match; create branch requires capacity | EXTERNAL AUTH INFRASTRUCTURE REQUIRED | `sync.ts:200–222,347–361`; shared binding evidence in Report 05 |
| Sync clear | Owner-scoped live rows; excludes subscription-only bikes and linked entities; increments owner clearEpoch | EXTERNAL AUTH INFRASTRUCTURE REQUIRED | `sync.ts:558–597` |
| Raw ride | Owner-scoped session and live owned bike, or saved-ride ownership resolved through bike; command-specific state | EXTERNAL AUTH INFRASTRUCTURE REQUIRED | `ride.ts:143–218` |
| Motorcycle create | No preexisting bike required; capacity and supported configuration; resulting owner must match caller | EXTERNAL AUTH INFRASTRUCTURE REQUIRED | `garage.ts:286–381` |
| Legacy ride create | Live, owned, accessible bike at both handler checks, plus global guard; fresh create not historical replay | EXTERNAL AUTH INFRASTRUCTURE REQUIRED | `garage.ts:45–65,865–916`; `middlewares/garageAccess.ts:11–41` |

All five also require a separately reviewed FIXTURE-ONLY EXTENSION for the shared launcher. The classifications describe dependencies, not missing production functionality or permission to provision anything.
