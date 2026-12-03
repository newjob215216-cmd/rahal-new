# RAHAL PHASE 0 AUDIT COMPLETE

This report is a repository audit, not an implementation plan disguised as code. Claims below are based on source/configuration evidence and on the verification commands explicitly listed in section X. A screen, schema field, or route is not treated as proof of a working production capability. Native-device behavior, external provider availability, and production deployment were not executed.

## A. Executive Summary

**Status: PARTIAL**

RAHAL has a recognizable Expo mobile client, Express API, PostgreSQL/Drizzle schema, Clerk integration, owner-scoped garage resources, local history synchronization, foreground GPS processing, native map scaffolding, and a narrow passing test base. The repository does not yet establish the long-term platform described by the specification. Permanent motorcycle identity, ownership transfer, passport, health score, communities, hotspots, roles, payment processing, manufacturer knowledge ingestion/RAG, native background tracking, and operational production controls are absent or incomplete.

The most consequential risks are local-only unsynchronized data, manually ordered destructive deletion, Replit-dependent object storage, lack of a durable conflict protocol, and insufficient route/integration/native test coverage. The exact evidence is detailed in sections B–Z; the highest-risk items are summarized in the Critical Gap Table at the end.

## B. Repository Architecture

**Status: PARTIAL**

The frontend is an Expo Router application under `artifacts/rahal/app/`, initialized in `artifacts/rahal/app/_layout.tsx`, with Home/Garage/Ride/Map/AI tabs in `artifacts/rahal/app/(tabs)/_layout.tsx`. The backend is Express in `artifacts/api-server/src/app.ts:22-55`, with mounted routes in `artifacts/api-server/src/routes/index.ts`. Shared persistence is in `lib/db/src/schema/rahal.ts`; API contracts and clients are in `lib/api-zod/` and `lib/api-client-react/`. Synchronization spans `lib/history-sync/src/index.ts`, `artifacts/rahal/lib/historySync.ts`, and `artifacts/rahal/context/GarageContext.tsx`.

Database access uses generic PostgreSQL/Drizzle (`lib/db/src/index.ts:7-13`, `lib/db/drizzle.config.ts:4-12`) and is comparatively portable. Storage and portions of development/build/runtime configuration are tightly coupled to Replit: `artifacts/api-server/src/lib/objectStorage.ts:5-29` uses the Replit sidecar and credentials, while `artifacts/rahal/scripts/build.js:59-75,128-160`, `artifacts/rahal/package.json:7`, and `artifacts/mockup-sandbox/vite.config.ts:5,37-45` use Replit-specific domains, IDs, or plugins. No repository-level permission package, ownership-transfer service, passport service, or reproducible migration tooling was found.

## C. Database Audit

**Status: PARTIAL**

`rahal_users` in `lib/db/src/schema/rahal.ts:15-21` has primary key `id`, unique/non-null `email`, nullable `displayName`, locale, and timestamps, but no role, verification, or administrative fields. `motorcycles` at `:23-37` has primary key `id`, foreign key `ownerId`, required manufacturer/model/modelYear/currentMileage, and nullable engineSize/nickname/VIN/imageUrl; it has an owner index but no garage table, market, exact variant, immutable public identity, or transfer history.

`motorcycle_sources` (`:39-49`) stores source metadata and `isVerified`, but lacks model/year/variant/market scope, source chunks, embeddings, or verification actor/audit. `ai_conversations`/`ai_messages` (`:51-69`) store conversation ownership, motorcycle context JSON, roles, content, confidence, and sources; `motorcycleId` in a conversation is not a foreign key and messages rely on traversing their conversation for authorization.

Schedules/records (`:71-100`), rides (`:102-121`, including unique `(motorcycleId, clientRequestId)`), fuel/expenses/parts (`:123-154`), documents (`:156-165`), upload claims (`:168-177`), subscriptions/garage slots (`:178-192`), and audit logs (`:194-204`) exist. Child rows generally point to a motorcycle rather than directly to an owner, leaving protection dependent on application queries. Free-text fields, limited checks/enums, and application-side validation increase integrity risk. Cascade behavior is not declared; deletion is manually ordered in `artifacts/api-server/src/routes/account.ts:220-249` and `artifacts/api-server/src/routes/garage.ts:162-181`. No migration files were found under `lib/db`.

## D. Cloud Persistence

**Status: PARTIAL**

After authentication, `artifacts/rahal/context/GarageContext.tsx:134-185` replays the outbox, calls `listMotorcycles()`, fetches each motorcycle’s rides, merges data, and writes user-scoped AsyncStorage. Before authentication, `:63-80,104-126` uses unscoped local keys and starter data; authenticated loading intentionally falls back to empty at `:113-115`. `artifacts/api-server/src/routes/account.ts:18-56` does not automatically migrate this data; migration is an explicit `/api/account/migrate` operation at `:59-187`.

The outbox is local AsyncStorage (`artifacts/rahal/lib/historySync.ts`), so uninstalling or clearing application data can lose unsent motorcycles/history. There is no durable server queue, sync cursor, tombstone, or conflict/version column. The ID-based remote-first merge in `GarageContext.tsx:152-178` can silently overwrite concurrent edits. `clearGarage` at `:282-287` clears local state only, not server rows, which can produce apparent resurrection after refresh. Account deletion removes database rows and uses `Promise.allSettled` for object cleanup (`account.ts:219-251`), hiding storage cleanup failures.

## E. Authentication & Authorization

**Status: PARTIAL**

The mobile auth flows in `artifacts/rahal/app/auth.tsx:109-151,162-205,207-282` cover password signup/email verification, password sign-in, Google/Apple SSO, and reset flow. Backend Clerk middleware is mounted in `artifacts/api-server/src/app.ts:43-52`; handlers derive identity from `getAuth(req).userId` (`artifacts/api-server/src/routes/garage.ts:19-25`, `account.ts:9-15`).

Inspected motorcycle and nested-resource routes consistently scope reads/writes by owner (`garage.ts:29-34,96-128,189-200,235-251,265-269`). AI reads resolve an owner-scoped motorcycle and conversation (`artifacts/api-server/src/routes/ai.ts:50-115`), and storage references are owner-checked (`storage.ts:14-42`). This is meaningful evidence for those inspected IDOR paths, but not a complete security proof. Conversation creation accepts client-supplied context without first proving that the context motorcycle belongs to the caller (`ai.ts:49-62`). There is no role/permission model, transfer authorization, or admin boundary. Account deletion (`account.ts:194-257`) has no demonstrated re-authentication or confirmation control. CORS is unrestricted (`app.ts:44`), and forwarded host/IP handling in `clerkProxyMiddleware.ts:8-12,26-36` needs deployment hardening. No backend auth rejection/session test was found.

## F. Storage

**Status: PARTIAL**

`artifacts/api-server/src/lib/objectStorage.ts:3-37` uses GCP libraries through a Replit object-storage sidecar. `POST /api/storage/uploads/request-url` in `artifacts/api-server/src/routes/storage.ts:14-27` checks ownership, MIME allowlist, size, and creates a 15-minute claim. Attachment writes in `artifacts/api-server/src/routes/garage.ts:84-93,131-152,214-226` require an owner-, motorcycle-, path-, expiry-, and unused-claim match.

Private downloads use `GET /api/storage/objects/*path` (`storage.ts:30-42`) and strict `/objects/uploads/<uuid>` validation (`objectStorage.ts:26-35`). However, deletion is database-first and best effort (`garage.ts:157-186`, `account.ts:219-251`); failed object deletion is not surfaced, and no cleanup job handles expired claims or abandoned uploads. Checks are route-level; no content verification, virus scanning, quarantine, hash/integrity, or portable `StorageProvider` abstraction is evidenced. The Replit sidecar makes provider migration a direct runtime concern.

## G. AI

**Status: PARTIAL**

Authenticated selected-motorcycle chat is represented by `artifacts/rahal/app/(tabs)/ai.tsx:36-42,63-78,90-94` and `artifacts/api-server/src/routes/ai.ts:13-17,49-53,69-76,100-110`. The API loads an owner-scoped motorcycle and only its verified sources, schedules, and records (`ai.ts:111-119`). The system prompt at `ai.ts:119` requires supplied context, forbids guessed specifications/intervals/recalls, and requires confidence; `parseAnswer` at `:31-46` constrains confidence/source titles.

This is not RAHAL Intelligence or a verified knowledge/RAG system. Conversation creation stores client-supplied context before proving motorcycle ownership (`ai.ts:49-62`). `motorcycle_sources` has no chunks, embeddings, retrieval/indexing, model/year/market scope, or provenance pipeline (`lib/db/src/schema/rahal.ts:39-49`). No provider, cost, rate-limit, prompt-injection, or runtime integration test was executed. Cross-user protection on later message resolution is stronger than creation-time validation, but production behavior is not established.

## H. Manufacturer Knowledge

**Status: MISSING**

`motorcycle_sources` (`lib/db/src/schema/rahal.ts:39-49`) and `maintenanceSchedulesTable.sourceId` (`:71-84`) provide per-motorcycle source metadata and a verification flag. `artifacts/api-server/src/routes/ai.ts:111-119` reads verified sources, and `artifacts/api-server/src/routes/garage.ts:79-83` validates source ownership when writing related resources.

No manufacturer→model→year→engine→variant→market knowledge model, manual ingestion, source-section/chunk index, verification service, manufacturer/dealer API, or authoritative-source population route was found. A boolean `isVerified` is not proof of provenance or applicability, so the repository does not prevent one market or model’s information being applied to another.

## I. Maintenance

**Status: PARTIAL**

Owner-scoped schedules and records are represented in `lib/db/src/schema/rahal.ts:71-100`, exposed through the resource map and CRUD handlers in `artifacts/api-server/src/routes/garage.ts:37-45,189-263`. Ownership is checked before nested operations (`garage.ts:189-200,235-240,265-269`), and schedule/source references are checked against the same motorcycle (`:74-83`). `artifacts/rahal/context/MaintenanceContext.tsx:36-88` fetches data, completes records, updates next-due values, and queues/replays operations.

`artifacts/rahal/utils/maintenance.ts:14-27` calculates next mileage/date only when a verified positive interval exists; otherwise it leaves the calculation undefined. New-bike setup clears inferred service data (`GarageContext.tsx:199-215`), and the fallback schedule is explicitly unverified (`MaintenanceContext.tsx:27-31`). Thus owner-scoped CRUD and client workflow are evidenced, but no manufacturer schedule source or independent verification engine exists. No maintenance-specific test was executed.

## J. History

**Status: PARTIAL**

The schema stores maintenance, rides, fuel, expenses, parts, documents, and audit logs (`lib/db/src/schema/rahal.ts:86-204`). The API resource map in `artifacts/api-server/src/routes/garage.ts:37-45` exposes these per motorcycle, with nested ownership checks from `:189-269`. Ride persistence has idempotency and transactionally guarded mileage increment (`garage.ts:202-212`). Client synchronization is in `GarageContext.tsx:134-185` and `historySync.ts:46-63,80-96`.

This is not a complete lifecycle history. There is no title/VIN lifecycle, ownership-transfer or sale event history, immutable event timeline, passport aggregation endpoint, or demonstrated audit-log writer. UI ride history does not establish complete history or recovery semantics; local outbox loss and conflict overwrite remain material risks.

## K. Motorcycle Identity

**Status: MISSING**

The server accepts a caller-provided motorcycle ID or generates a UUID (`artifacts/api-server/src/routes/garage.ts:104-121`). Migration namespaces local IDs as `${userId}:${localId}` (`artifacts/api-server/src/routes/account.ts:73-87`), while the client creates IDs using `Date.now()-Math.random()` (`artifacts/rahal/context/GarageContext.tsx:84-86,199-214`). `motorcyclesTable.vin` is nullable, free text, and not unique or validated (`lib/db/src/schema/rahal.ts:23-37`).

No immutable global RAHAL Motorcycle ID, public share ID, transfer credential, revocation/expiration model, ownership history, or transfer route/table exists. A future design must keep an immutable identity identifier separate from the database key, hashed expiring transfer credentials, ownership-history records, and non-authorizing scoped public/history-share tokens.

## L. Ownership

**Status: MISSING**

Current ownership is the single `motorcycles.ownerId` foreign key (`lib/db/src/schema/rahal.ts:23-37`) enforced by route predicates such as `artifacts/api-server/src/routes/garage.ts:29-34`. No ownership history, sale listing, transfer request/acceptance workflow, credential, revocation, or transfer audit events were found. Consequently identity cannot be demonstrated to survive a change of owner, and public sharing/transfer authorization cannot be safely separated.

## M. Passport

**Status: MISSING**

No passport table, model, route, share endpoint, renderer, or passport service exists. Candidate data is distributed among the motorcycle profile/sources/schedules/records/rides/fuel/expenses/parts/documents/audit tables (`lib/db/src/schema/rahal.ts:23-204`), but there is no provenance, selected-history scope, privacy filter, or ownership-transfer presentation. The product cannot currently provide a privacy-preserving seller passport.

## N. Health Score

**Status: MISSING**

No health-score field, table, formula, service, route, UI computation, or test was found in `artifacts/rahal`, `artifacts/api-server/src`, or `lib/db/src`. `currentMileage` and maintenance fields (`lib/db/src/schema/rahal.ts:30,71-100`) are storage only. A future deterministic engine would need versioned inputs, verified maintenance and mileage/time data, incident/warning data, data-quality confidence, explainable components, recalculation timestamps, and immutable score versions. No score should be inferred from current UI state.

## O. GPS

**Status: PARTIAL**

`artifacts/rahal/app/(tabs)/ride.tsx:82-91` requests foreground permission and uses `Location.watchPositionAsync`; browser mode uses `navigator.geolocation.watchPosition`. The `AppState` listener at `ride.tsx:41-50` stops tracking whenever the app leaves active state. There is no `startLocationUpdatesAsync`, background task/TaskManager, headless recovery, background permission, or native configuration for iOS Always/background or Android foreground-service tracking (`artifacts/rahal/app.json:17-29`; `artifacts/rahal/package.json:38`).

GPS filtering is implemented by `artifacts/rahal/lib/gps.ts` (`filterGpsPoint`, `haversineMeters`) for poor accuracy, stationary points, stale timestamps, excessive speed, and inconsistent speed. `artifacts/rahal/lib/gps.test.ts` was executed and passed five tests. Ride persistence is local/session-based until `ride.tsx:107-111` calls `GarageContext.saveRide`; no active-ride checkpoint or termination recovery is evidenced. Foreground filtering is therefore supported by source and executed unit tests, but the required genuine locked/background/switched-app behavior is absent.

## P. Maps

**Status: PARTIAL**

Native `react-native-maps` rendering is in `artifacts/rahal/components/MapCanvas.native.tsx`; `artifacts/rahal/app/(tabs)/map.tsx` obtains foreground location, calculates client-side Haversine distance (`:19-23`), and opens external Apple Maps/Android geo directions. Web `components/MapCanvas.web.tsx` is an informational/results panel, not an interactive map.

The backend provides `GET /map/search` and `GET /map/nearby` in `artifacts/api-server/src/routes/map.ts:41-90`, using Nominatim and Overpass, bounded inputs, a 9-second timeout, and a 20 km radius. Categories are fuel, repair, dealer, and parts (`map.ts:10,63-84`). There is no wash search, in-app routing/polyline engine, rate-limit enforcement, manufacturer-aware dealer/branch filter, or provider abstraction. External provider behavior and native rendering were not executed.

## Q. Localization

**Status: PARTIAL**

`artifacts/rahal/localization/index.ts:112-123,139-167` provides translation fallback, Intl number/date/currency formatting, AsyncStorage locale persistence, and web direction updates; native RTL uses `I18nManager.allowRTL/forceRTL`. `artifacts/rahal/app/_layout.tsx:122-144` restores the account locale, `app/language.tsx:18-29` synchronizes selection, and `app.json:7` sets `supportsRTL`.

The catalog declares en/ar/tr plus additional languages (`localization/index.ts:5-20`), with Arabic entries at `:55-70`, but missing translations silently fall back to English (`:112-114`). Turkish and broad-language completeness are not established. No localization tests or native-device execution were found; restart behavior of native `forceRTL`, actual layout, and device formatting therefore remain unverified.

## R. Monetization

**Status: MISSING**

`lib/db/src/schema/rahal.ts:178-192` contains `subscriptionsTable` and `garageSlotsTable` with plan/status/providerReference/expiresAt and user-linked slot records. No subscription, payment, webhook, purchase, entitlement, or expiration routes are mounted (`artifacts/api-server/src/routes/index.ts:9-16`), and no Stripe/payment implementation was found. Account deletion removes these rows (`artifacts/api-server/src/routes/account.ts:194-249`), but there is no evidence for free-garage rules, purchase locking without deletion, or Plus enforcement.

## S. Developer/Admin

**Status: MISSING**

`rahal_users` has only identity/profile/locale/timestamps (`lib/db/src/schema/rahal.ts:15-21`). All inspected handlers use Clerk `userId` only (`artifacts/api-server/src/routes/account.ts:9-15`, `garage.ts:19-25`, `ai.ts:13-17`, `storage.ts:12`). There are no roles, permissions, admin/developer entitlement boundary, partner/referral/promotion codes, creator accounts, campaign tracking, or admin routes. `auditLogsTable` (`rahal.ts:194-204`) has no demonstrated writer/admin reader and is deleted during account/bike deletion.

## T. Communities

**Status: MISSING**

No community tables, membership or ownership model, routes, moderation, sharing, or frontend community screen exists. The mounted API list (`artifacts/api-server/src/routes/index.ts:9-16`) contains no community route. Future work would require membership authorization, moderation/audit rules, privacy controls, and ownership/role semantics.

## U. Rider Hotspots

**Status: MISSING**

`artifacts/api-server/src/routes/map.ts:41-90` only proxies public OSM search and nearby fuel/repair/dealer/parts lookup. There is no rider-event collection, aggregation, thresholding, hotspot table, or hotspot route. No exact user-location privacy boundary can therefore be evaluated; any future feature must aggregate only above privacy thresholds and must not expose individual locations.

## V. Security

**Status: PARTIAL**

Positive repository evidence includes global Clerk middleware (`artifacts/api-server/src/app.ts:43-55`), owner predicates (`artifacts/api-server/src/routes/garage.ts:96-101,125-150,189-268`), AI conversation ownership (`ai.ts:69-76,84-92,100-115`), private object reference checks (`storage.ts:30-42`), expiring consumed upload claims (`storage.ts:14-27`, `garage.ts:59-93`), and object-path validation (`artifacts/api-server/src/lib/objectStorage.ts:26-37`). OpenAI client code is server-side (`lib/integrations-openai-ai-server/src/client.ts:1-12`).

Material findings are high-risk authorization breadth gaps (no roles, public sharing, transfer, payment/webhook, or community boundary), unrestricted CORS (`app.ts:44`), unauthenticated map proxy routes, absent rate limiting/security headers/abuse controls, and the unverified AI conversation context creation path (`ai.ts:49-62`). Storage has no content scanning/integrity checks; account deletion lacks demonstrated re-auth; audit logging is incomplete. No route-wide security, webhook, payment, or prompt-injection test was executed.

## W. Replit Dependencies

**Status: PARTIAL**

`package.json:13` depends on `@replit/connectors-sdk`; `pnpm-workspace.yaml:34,44-46` catalogs Replit packages/plugins. `artifacts/api-server/src/lib/objectStorage.ts:5-29` hard-codes the `127.0.0.1:1106` sidecar, Replit audience credentials, and signed-object URL behavior. `artifacts/api-server/src/routes/storage.ts:6-9` constructs that implementation directly, so a provider boundary is absent. This is high migration and outage risk and calls for a future provider interface/adapter.

The mobile package and build script use Replit environment values (`artifacts/rahal/package.json:7`, `scripts/build.js:59-75,128-160`); mockup Vite uses Replit plugins (`artifacts/mockup-sandbox/vite.config.ts:5,37-45`), and `artifacts/rahal/app.json:34-42` sets a Replit origin. Generic Postgres configuration is portable, but build/hosting/storage migration is not presently a provider-neutral operation.

## X. Testing

**Status: PARTIAL**

The API uses Vitest (`artifacts/api-server/package.json:11`) and the mobile package uses the Node test runner (`artifacts/rahal/package.json:11`). Only two test files were found: `artifacts/api-server/src/lib/privateHistory.test.ts` and `artifacts/rahal/lib/gps.test.ts`. The executed command `pnpm --filter @workspace/api-server run test` passed 29 tests, and `pnpm --filter @workspace/rahal run test:gps` passed 5 tests. The GPS run emitted a harmless Node module-type warning. These are executed facts, not claims of product readiness.

There are no found API route matrix, database integration/migration, Clerk/session, storage sidecar, AI provider/isolation, map, localization, payment, UI, E2E, native permission/background GPS, termination/recovery, or mobile-device suites. The executed command `pnpm run typecheck` passed the shared TypeScript build plus typechecks for the API server, mockup sandbox, RAHAL mobile app, and scripts workspace. Root `package.json:5-10` has no root test/lint/coverage scripts.

## Y. Documentation

**Status: PARTIAL**

`replit.md:5-13` documents commands and environment, `:15-37` describes stack/package locations, and `:39-43` records deferred product areas. `lib/api-spec/openapi.yaml` exists, but no README, deployment manifest, Dockerfile, Procfile, environment template, architecture directory, database runbook, backup plan, or operational documentation was found.

Documentation is materially incomplete and internally inconsistent: `replit.md:34` describes PostgreSQL as prepared for synchronization while migration/backup/operations are undocumented; `:41-43` defers many product areas; and `replit.md:17,22` describes Node/ESM/build behavior inconsistently with `artifacts/api-server/package.json:5,9`, which is ESM and starts `dist/index.mjs`. No documentation rewrite is made in this audit.

## Z. Production Readiness

**Status: BLOCKED**

The repository has useful foundations but cannot be declared production-ready for the requested platform. Architecture is modular but Replit-coupled (`artifacts/api-server/src/lib/objectStorage.ts:5-29`, `artifacts/rahal/scripts/build.js:59-75`). Database persistence is present but migration history, integration verification, transfer identity, and backup/recovery are absent. Authentication and selected owner predicates exist, while route-wide authorization proof, roles, and public-sharing security do not.

Storage is not portable and hides cleanup failures. AI is a constrained chat path, not verified RAG. Maintenance CRUD exists but manufacturer schedule provenance does not. GPS filtering has five passing unit tests, but required background tracking/recovery is missing. Maps have OSM lookup, a native map, a web-safe search/results fallback rather than a rendered cartographic web map, and external directions handoff; wash search and manufacturer-aware dealer search are absent. Localization has persistence/RTL source support but incomplete catalogs and no device tests. Payments, communities, hotspots, admin, passport, health score, transfer, monitoring, backup, and disaster recovery are absent. Deployment is unverified: no production build was executed and no deployment workflow/manifest was found.

The decisive evidence boundary is testing: 34 tests across two narrow files and the repository TypeScript checks passed, but no native, external-provider, production, database integration, or end-to-end execution was performed. Production readiness therefore remains blocked until a future implementation and verification program addresses the gaps below.

## Critical Gap Table

| Gap | Severity | Current State | Evidence | Risk | Required Future Phase |
|---|---|---|---|---|---|
| Replit-only object storage | HIGH | Sidecar, Replit credentials, and direct route construction | `artifacts/api-server/src/lib/objectStorage.ts:5-29`; `artifacts/api-server/src/routes/storage.ts:6-9` | Provider migration or sidecar outage can interrupt uploads/downloads and recovery | Storage provider abstraction and migration |
| Local outbox and no conflict protocol | CRITICAL | Unsynced data lives in AsyncStorage; no cursor/tombstone/version model | `artifacts/rahal/lib/historySync.ts`; `artifacts/rahal/context/GarageContext.tsx:134-185` | Uninstall, device change, or concurrent edit can lose/overwrite history | Durable synchronization and recovery |
| Destructive deletion/cleanup asymmetry | HIGH | DB deletion precedes best-effort object cleanup; failures are swallowed | `artifacts/api-server/src/routes/account.ts:219-251`; `garage.ts:157-186` | Orphaned private files, inconsistent records, irreversible loss | Deletion, retention, and recovery controls |
| No permanent identity or transfer model | CRITICAL | Only owner FK/client or UUID IDs; no transfer credentials/history | `lib/db/src/schema/rahal.ts:23-37`; `garage.ts:104-121`; `account.ts:73-87` | Sale/transfer can misassociate identity or expose authority | Identity and ownership-transfer phase |
| No verified manufacturer knowledge/RAG | CRITICAL | Per-bike source metadata only; no scoped chunks/index/pipeline | `lib/db/src/schema/rahal.ts:39-49`; `artifacts/api-server/src/routes/ai.ts:111-119` | Wrong model/market advice and unverifiable AI output | Knowledge ingestion, verification, and RAG |
| Required background GPS absent | CRITICAL | Foreground watcher is stopped on AppState transition | `artifacts/rahal/app/(tabs)/ride.tsx:41-50,82-91`; `artifacts/rahal/app.json:17-29` | Missing rides/mileage while locked or backgrounded | Native background tracking and recovery |
| No roles/admin/entitlements/payments | HIGH | User ID is the only authorization identity; payment tables are scaffolding | `lib/db/src/schema/rahal.ts:15-21,178-192`; `artifacts/api-server/src/routes/index.ts:9-16` | Unsafe premium/admin expansion and privilege errors | Roles, entitlements, and payments |
| Narrow test evidence | CRITICAL | 34 passing tests in two files and passing repository typecheck; no E2E/native/integration suites | `artifacts/api-server/src/lib/privateHistory.test.ts`; `artifacts/rahal/lib/gps.test.ts`; root `package.json:5-10` | Regressions in auth, data loss, native behavior, and deployment remain undetected | Verification and test strategy |
| No operational recovery evidence | HIGH | No deployment workflow, monitoring, backup, restore, or DR runbook | repository file search; `replit.md:5-43` | Unsafe releases and unrecoverable incidents | Production operations and recovery |

## Data Loss Risk

**Overall finding: Yes. Existing user data could be lost or become inconsistent during future architecture changes.** This is a design risk identified by the audit; no migration was performed.

### Migration

Unauthenticated local IDs are migrated only through explicit `/api/account/migrate` (`artifacts/api-server/src/routes/account.ts:59-187`), while bootstrap does not migrate (`:18-56`). The client’s snapshot/outbox lifecycle and retry UX are local. Migration namespaces IDs as `${userId}:${localId}` (`account.ts:73-87`), so future identity changes must preserve mappings rather than regenerate IDs. Transactional server validation helps, but it does not protect data still stranded in a device outbox or partially uploaded external objects.

### Synchronization

The outbox is AsyncStorage (`artifacts/rahal/lib/historySync.ts`), and uninstall/clear-data destroys unsent operations. `GarageContext.tsx:152-178` merges by ID with remote-first behavior and has no version, cursor, tombstone, or conflict-resolution record. Concurrent edits can therefore overwrite one another, and deleted records can reappear. `clearGarage` only clears local state (`:282-287`), so server data can appear to resurrect.

### Deletion

Account and motorcycle deletion manually order child-row deletion (`artifacts/api-server/src/routes/account.ts:220-249`, `garage.ts:162-181`) without database cascades. Schema drift or newly added child tables can leave partial deletion or failed deletion. Database rows are removed before object cleanup, and `Promise.allSettled` hides object-delete failures. There is no demonstrated re-authentication/confirmation, retention window, tombstone, restore operation, or cleanup reconciliation.

### Storage

Object storage depends on a Replit sidecar (`artifacts/api-server/src/lib/objectStorage.ts:5-29`). A provider migration that changes object paths or URL semantics could strand referenced files. MIME/size checks are route-level only (`artifacts/api-server/src/routes/storage.ts:14-27`); abandoned claims/uploads have no cleanup job. The absence of hashes, inventory reconciliation, and a provider abstraction increases migration and integrity risk.

### Database

No migration files were found under `lib/db`; the schema therefore lacks an evidenced reproducible migration history. Child records depend on application owner predicates rather than owner columns or declared cascades (`lib/db/src/schema/rahal.ts:71-165`). Manual deletion and free-text/application-side validation increase the chance of orphaned, malformed, or incompletely transferred records. Backup, restore, and disaster-recovery procedures were not found.

### Ownership transfer

There is no ownership-history table, immutable motorcycle identity, transfer credential, revocation, sale route, or transfer transaction. Changing `motorcycles.ownerId` in a future phase without a complete event/history model could detach historical records from the right owner, expose private documents/AI context, or make a public identifier grant authority. Transfer credentials must never be reused as public/share IDs, and private owner data must not enter passport/history-share links.

## Do Not Implement

Because this was an audit-only architecture-freeze phase, the following were intentionally **not** built, changed, migrated, refactored, or cosmetically redesigned:

- No production code, schema, configuration, tests, routes, services, UI, or behavior was modified.
- No permanent Motorcycle ID, public share ID, passport/history link, transfer credential, ownership history, sale listing, or transfer workflow.
- No Passport, Health Score, lifecycle aggregation, or immutable event timeline.
- No manufacturer knowledge importer, manual ingestion, verification pipeline, RAG index/chunks/embeddings, or new AI tools.
- No maintenance schedule engine, manufacturer schedule dataset, or verification service.
- No native background GPS, background task, foreground service, termination recovery, or mileage recovery changes.
- No web map, routing, washes, manufacturer-aware dealer search, or hotspot aggregation.
- No communities, moderation, memberships, admin dashboard, roles, permissions, partner/creator/referral/promotion codes.
- No subscriptions, payment provider, webhooks, Plus entitlement enforcement, or garage-lock behavior.
- No storage-provider abstraction, storage migration, cleanup/reconciliation job, virus scanner, or portability work.
- No synchronization redesign, durable queue, conflict resolver, migration execution, backup/restore, deletion redesign, or data recovery.
- No security fixes, CORS changes, rate limiting, headers, re-authentication, or authorization expansion.
- No broad test suite, device test, production build, deployment, monitoring, or operational runbook.

## Next Phase

The exact recommended next implementation phase is **Phase 1 — Durable Cloud Data Integrity and Ownership Foundation**. It should be reviewed and scoped before work begins, and it is not implemented by this report.

That phase should first establish: a reproducible migration process and backup/restore baseline; durable server-backed synchronization with idempotency, cursors, tombstones, versions, conflict policy, and recovery UX; safe deletion/retention/reconciliation; a provider-neutral storage boundary; and the separate immutable Motorcycle ID, ownership-history model, and secure transfer/public-share identifier boundaries. Its acceptance evidence should include database integration tests, route-wide authorization tests, migration/recovery tests, storage failure tests, and executed cross-device scenarios. Only after this foundation is verified should manufacturer knowledge, native background GPS, payments, or broader product phases proceed.# RAHAL PHASE 0 AUDIT COMPLETE

This report is a repository audit, not an implementation plan disguised as code. Claims below are based on source/configuration evidence and on the verification commands explicitly listed in section X. A screen, schema field, or route is not treated as proof of a working production capability. Native-device behavior, external provider availability, and production deployment were not executed.

## A. Executive Summary

**Status: PARTIAL**

RAHAL has a recognizable Expo mobile client, Express API, PostgreSQL/Drizzle schema, Clerk integration, owner-scoped garage resources, local history synchronization, foreground GPS processing, native map scaffolding, and a narrow passing test base. The repository does not yet establish the long-term platform described by the specification. Permanent motorcycle identity, ownership transfer, passport, health score, communities, hotspots, roles, payment processing, manufacturer knowledge ingestion/RAG, native background tracking, and operational production controls are absent or incomplete.

The most consequential risks are local-only unsynchronized data, manually ordered destructive deletion, Replit-dependent object storage, lack of a durable conflict protocol, and insufficient route/integration/native test coverage. The exact evidence is detailed in sections B–Z; the highest-risk items are summarized in the Critical Gap Table at the end.

## B. Repository Architecture

**Status: PARTIAL**

The frontend is an Expo Router application under `artifacts/rahal/app/`, initialized in `artifacts/rahal/app/_layout.tsx`, with Home/Garage/Ride/Map/AI tabs in `artifacts/rahal/app/(tabs)/_layout.tsx`. The backend is Express in `artifacts/api-server/src/app.ts:22-55`, with mounted routes in `artifacts/api-server/src/routes/index.ts`. Shared persistence is in `lib/db/src/schema/rahal.ts`; API contracts and clients are in `lib/api-zod/` and `lib/api-client-react/`. Synchronization spans `lib/history-sync/src/index.ts`, `artifacts/rahal/lib/historySync.ts`, and `artifacts/rahal/context/GarageContext.tsx`.

Database access uses generic PostgreSQL/Drizzle (`lib/db/src/index.ts:7-13`, `lib/db/drizzle.config.ts:4-12`) and is comparatively portable. Storage and portions of development/build/runtime configuration are tightly coupled to Replit: `artifacts/api-server/src/lib/objectStorage.ts:5-29` uses the Replit sidecar and credentials, while `artifacts/rahal/scripts/build.js:59-75,128-160`, `artifacts/rahal/package.json:7`, and `artifacts/mockup-sandbox/vite.config.ts:5,37-45` use Replit-specific domains, IDs, or plugins. No repository-level permission package, ownership-transfer service, passport service, or reproducible migration tooling was found.

## C. Database Audit

**Status: PARTIAL**

`rahal_users` in `lib/db/src/schema/rahal.ts:15-21` has primary key `id`, unique/non-null `email`, nullable `displayName`, locale, and timestamps, but no role, verification, or administrative fields. `motorcycles` at `:23-37` has primary key `id`, foreign key `ownerId`, required manufacturer/model/modelYear/currentMileage, and nullable engineSize/nickname/VIN/imageUrl; it has an owner index but no garage table, market, exact variant, immutable public identity, or transfer history.

`motorcycle_sources` (`:39-49`) stores source metadata and `isVerified`, but lacks model/year/variant/market scope, source chunks, embeddings, or verification actor/audit. `ai_conversations`/`ai_messages` (`:51-69`) store conversation ownership, motorcycle context JSON, roles, content, confidence, and sources; `motorcycleId` in a conversation is not a foreign key and messages rely on traversing their conversation for authorization.

Schedules/records (`:71-100`), rides (`:102-121`, including unique `(motorcycleId, clientRequestId)`), fuel/expenses/parts (`:123-154`), documents (`:156-165`), upload claims (`:168-177`), subscriptions/garage slots (`:178-192`), and audit logs (`:194-204`) exist. Child rows generally point to a motorcycle rather than directly to an owner, leaving protection dependent on application queries. Free-text fields, limited checks/enums, and application-side validation increase integrity risk. Cascade behavior is not declared; deletion is manually ordered in `artifacts/api-server/src/routes/account.ts:220-249` and `artifacts/api-server/src/routes/garage.ts:162-181`. No migration files were found under `lib/db`.

## D. Cloud Persistence

**Status: PARTIAL**

After authentication, `artifacts/rahal/context/GarageContext.tsx:134-185` replays the outbox, calls `listMotorcycles()`, fetches each motorcycle’s rides, merges data, and writes user-scoped AsyncStorage. Before authentication, `:63-80,104-126` uses unscoped local keys and starter data; authenticated loading intentionally falls back to empty at `:113-115`. `artifacts/api-server/src/routes/account.ts:18-56` does not automatically migrate this data; migration is an explicit `/api/account/migrate` operation at `:59-187`.

The outbox is local AsyncStorage (`artifacts/rahal/lib/historySync.ts`), so uninstalling or clearing application data can lose unsent motorcycles/history. There is no durable server queue, sync cursor, tombstone, or conflict/version column. The ID-based remote-first merge in `GarageContext.tsx:152-178` can silently overwrite concurrent edits. `clearGarage` at `:282-287` clears local state only, not server rows, which can produce apparent resurrection after refresh. Account deletion removes database rows and uses `Promise.allSettled` for object cleanup (`account.ts:219-251`), hiding storage cleanup failures.

## E. Authentication & Authorization

**Status: PARTIAL**

The mobile auth flows in `artifacts/rahal/app/auth.tsx:109-151,162-205,207-282` cover password signup/email verification, password sign-in, Google/Apple SSO, and reset flow. Backend Clerk middleware is mounted in `artifacts/api-server/src/app.ts:43-52`; handlers derive identity from `getAuth(req).userId` (`artifacts/api-server/src/routes/garage.ts:19-25`, `account.ts:9-15`).

Inspected motorcycle and nested-resource routes consistently scope reads/writes by owner (`garage.ts:29-34,96-128,189-200,235-251,265-269`). AI reads resolve an owner-scoped motorcycle and conversation (`artifacts/api-server/src/routes/ai.ts:50-115`), and storage references are owner-checked (`storage.ts:14-42`). This is meaningful evidence for those inspected IDOR paths, but not a complete security proof. Conversation creation accepts client-supplied context without first proving that the context motorcycle belongs to the caller (`ai.ts:49-62`). There is no role/permission model, transfer authorization, or admin boundary. Account deletion (`account.ts:194-257`) has no demonstrated re-authentication or confirmation control. CORS is unrestricted (`app.ts:44`), and forwarded host/IP handling in `clerkProxyMiddleware.ts:8-12,26-36` needs deployment hardening. No backend auth rejection/session test was found.

## F. Storage

**Status: PARTIAL**

`artifacts/api-server/src/lib/objectStorage.ts:3-37` uses GCP libraries through a Replit object-storage sidecar. `POST /api/storage/uploads/request-url` in `artifacts/api-server/src/routes/storage.ts:14-27` checks ownership, MIME allowlist, size, and creates a 15-minute claim. Attachment writes in `artifacts/api-server/src/routes/garage.ts:84-93,131-152,214-226` require an owner-, motorcycle-, path-, expiry-, and unused-claim match.

Private downloads use `GET /api/storage/objects/*path` (`storage.ts:30-42`) and strict `/objects/uploads/<uuid>` validation (`objectStorage.ts:26-35`). However, deletion is database-first and best effort (`garage.ts:157-186`, `account.ts:219-251`); failed object deletion is not surfaced, and no cleanup job handles expired claims or abandoned uploads. Checks are route-level; no content verification, virus scanning, quarantine, hash/integrity, or portable `StorageProvider` abstraction is evidenced. The Replit sidecar makes provider migration a direct runtime concern.

## G. AI

**Status: PARTIAL**

Authenticated selected-motorcycle chat is represented by `artifacts/rahal/app/(tabs)/ai.tsx:36-42,63-78,90-94` and `artifacts/api-server/src/routes/ai.ts:13-17,49-53,69-76,100-110`. The API loads an owner-scoped motorcycle and only its verified sources, schedules, and records (`ai.ts:111-119`). The system prompt at `ai.ts:119` requires supplied context, forbids guessed specifications/intervals/recalls, and requires confidence; `parseAnswer` at `:31-46` constrains confidence/source titles.

This is not RAHAL Intelligence or a verified knowledge/RAG system. Conversation creation stores client-supplied context before proving motorcycle ownership (`ai.ts:49-62`). `motorcycle_sources` has no chunks, embeddings, retrieval/indexing, model/year/market scope, or provenance pipeline (`lib/db/src/schema/rahal.ts:39-49`). No provider, cost, rate-limit, prompt-injection, or runtime integration test was executed. Cross-user protection on later message resolution is stronger than creation-time validation, but production behavior is not established.

## H. Manufacturer Knowledge

**Status: MISSING**

`motorcycle_sources` (`lib/db/src/schema/rahal.ts:39-49`) and `maintenanceSchedulesTable.sourceId` (`:71-84`) provide per-motorcycle source metadata and a verification flag. `artifacts/api-server/src/routes/ai.ts:111-119` reads verified sources, and `artifacts/api-server/src/routes/garage.ts:79-83` validates source ownership when writing related resources.

No manufacturer→model→year→engine→variant→market knowledge model, manual ingestion, source-section/chunk index, verification service, manufacturer/dealer API, or authoritative-source population route was found. A boolean `isVerified` is not proof of provenance or applicability, so the repository does not prevent one market or model’s information being applied to another.

## I. Maintenance

**Status: PARTIAL**

Owner-scoped schedules and records are represented in `lib/db/src/schema/rahal.ts:71-100`, exposed through the resource map and CRUD handlers in `artifacts/api-server/src/routes/garage.ts:37-45,189-263`. Ownership is checked before nested operations (`garage.ts:189-200,235-240,265-269`), and schedule/source references are checked against the same motorcycle (`:74-83`). `artifacts/rahal/context/MaintenanceContext.tsx:36-88` fetches data, completes records, updates next-due values, and queues/replays operations.

`artifacts/rahal/utils/maintenance.ts:14-27` calculates next mileage/date only when a verified positive interval exists; otherwise it leaves the calculation undefined. New-bike setup clears inferred service data (`GarageContext.tsx:199-215`), and the fallback schedule is explicitly unverified (`MaintenanceContext.tsx:27-31`). Thus owner-scoped CRUD and client workflow are evidenced, but no manufacturer schedule source or independent verification engine exists. No maintenance-specific test was executed.

## J. History

**Status: PARTIAL**

The schema stores maintenance, rides, fuel, expenses, parts, documents, and audit logs (`lib/db/src/schema/rahal.ts:86-204`). The API resource map in `artifacts/api-server/src/routes/garage.ts:37-45` exposes these per motorcycle, with nested ownership checks from `:189-269`. Ride persistence has idempotency and transactionally guarded mileage increment (`garage.ts:202-212`). Client synchronization is in `GarageContext.tsx:134-185` and `historySync.ts:46-63,80-96`.

This is not a complete lifecycle history. There is no title/VIN lifecycle, ownership-transfer or sale event history, immutable event timeline, passport aggregation endpoint, or demonstrated audit-log writer. UI ride history does not establish complete history or recovery semantics; local outbox loss and conflict overwrite remain material risks.

## K. Motorcycle Identity

**Status: MISSING**

The server accepts a caller-provided motorcycle ID or generates a UUID (`artifacts/api-server/src/routes/garage.ts:104-121`). Migration namespaces local IDs as `${userId}:${localId}` (`artifacts/api-server/src/routes/account.ts:73-87`), while the client creates IDs using `Date.now()-Math.random()` (`artifacts/rahal/context/GarageContext.tsx:84-86,199-214`). `motorcyclesTable.vin` is nullable, free text, and not unique or validated (`lib/db/src/schema/rahal.ts:23-37`).

No immutable global RAHAL Motorcycle ID, public share ID, transfer credential, revocation/expiration model, ownership history, or transfer route/table exists. A future design must keep an immutable identity identifier separate from the database key, hashed expiring transfer credentials, ownership-history records, and non-authorizing scoped public/history-share tokens.

## L. Ownership

**Status: MISSING**

Current ownership is the single `motorcycles.ownerId` foreign key (`lib/db/src/schema/rahal.ts:23-37`) enforced by route predicates such as `artifacts/api-server/src/routes/garage.ts:29-34`. No ownership history, sale listing, transfer request/acceptance workflow, credential, revocation, or transfer audit events were found. Consequently identity cannot be demonstrated to survive a change of owner, and public sharing/transfer authorization cannot be safely separated.

## M. Passport

**Status: MISSING**

No passport table, model, route, share endpoint, renderer, or passport service exists. Candidate data is distributed among the motorcycle profile/sources/schedules/records/rides/fuel/expenses/parts/documents/audit tables (`lib/db/src/schema/rahal.ts:23-204`), but there is no provenance, selected-history scope, privacy filter, or ownership-transfer presentation. The product cannot currently provide a privacy-preserving seller passport.

## N. Health Score

**Status: MISSING**

No health-score field, table, formula, service, route, UI computation, or test was found in `artifacts/rahal`, `artifacts/api-server/src`, or `lib/db/src`. `currentMileage` and maintenance fields (`lib/db/src/schema/rahal.ts:30,71-100`) are storage only. A future deterministic engine would need versioned inputs, verified maintenance and mileage/time data, incident/warning data, data-quality confidence, explainable components, recalculation timestamps, and immutable score versions. No score should be inferred from current UI state.

## O. GPS

**Status: PARTIAL**

`artifacts/rahal/app/(tabs)/ride.tsx:82-91` requests foreground permission and uses `Location.watchPositionAsync`; browser mode uses `navigator.geolocation.watchPosition`. The `AppState` listener at `ride.tsx:41-50` stops tracking whenever the app leaves active state. There is no `startLocationUpdatesAsync`, background task/TaskManager, headless recovery, background permission, or native configuration for iOS Always/background or Android foreground-service tracking (`artifacts/rahal/app.json:17-29`; `artifacts/rahal/package.json:38`).

GPS filtering is implemented by `artifacts/rahal/lib/gps.ts` (`filterGpsPoint`, `haversineMeters`) for poor accuracy, stationary points, stale timestamps, excessive speed, and inconsistent speed. `artifacts/rahal/lib/gps.test.ts` was executed and passed five tests. Ride persistence is local/session-based until `ride.tsx:107-111` calls `GarageContext.saveRide`; no active-ride checkpoint or termination recovery is evidenced. Foreground filtering is therefore supported by source and executed unit tests, but the required genuine locked/background/switched-app behavior is absent.

## P. Maps

**Status: PARTIAL**

Native `react-native-maps` rendering is in `artifacts/rahal/components/MapCanvas.native.tsx`; `artifacts/rahal/app/(tabs)/map.tsx` obtains foreground location, calculates client-side Haversine distance (`:19-23`), and opens external Apple Maps/Android geo directions. Web `components/MapCanvas.web.tsx` is an informational/results panel, not an interactive map.

The backend provides `GET /map/search` and `GET /map/nearby` in `artifacts/api-server/src/routes/map.ts:41-90`, using Nominatim and Overpass, bounded inputs, a 9-second timeout, and a 20 km radius. Categories are fuel, repair, dealer, and parts (`map.ts:10,63-84`). There is no wash search, in-app routing/polyline engine, rate-limit enforcement, manufacturer-aware dealer/branch filter, or provider abstraction. External provider behavior and native rendering were not executed.

## Q. Localization

**Status: PARTIAL**

`artifacts/rahal/localization/index.ts:112-123,139-167` provides translation fallback, Intl number/date/currency formatting, AsyncStorage locale persistence, and web direction updates; native RTL uses `I18nManager.allowRTL/forceRTL`. `artifacts/rahal/app/_layout.tsx:122-144` restores the account locale, `app/language.tsx:18-29` synchronizes selection, and `app.json:7` sets `supportsRTL`.

The catalog declares en/ar/tr plus additional languages (`localization/index.ts:5-20`), with Arabic entries at `:55-70`, but missing translations silently fall back to English (`:112-114`). Turkish and broad-language completeness are not established. No localization tests or native-device execution were found; restart behavior of native `forceRTL`, actual layout, and device formatting therefore remain unverified.

## R. Monetization

**Status: MISSING**

`lib/db/src/schema/rahal.ts:178-192` contains `subscriptionsTable` and `garageSlotsTable` with plan/status/providerReference/expiresAt and user-linked slot records. No subscription, payment, webhook, purchase, entitlement, or expiration routes are mounted (`artifacts/api-server/src/routes/index.ts:9-16`), and no Stripe/payment implementation was found. Account deletion removes these rows (`artifacts/api-server/src/routes/account.ts:194-249`), but there is no evidence for free-garage rules, purchase locking without deletion, or Plus enforcement.

## S. Developer/Admin

**Status: MISSING**

`rahal_users` has only identity/profile/locale/timestamps (`lib/db/src/schema/rahal.ts:15-21`). All inspected handlers use Clerk `userId` only (`artifacts/api-server/src/routes/account.ts:9-15`, `garage.ts:19-25`, `ai.ts:13-17`, `storage.ts:12`). There are no roles, permissions, admin/developer entitlement boundary, partner/referral/promotion codes, creator accounts, campaign tracking, or admin routes. `auditLogsTable` (`rahal.ts:194-204`) has no demonstrated writer/admin reader and is deleted during account/bike deletion.

## T. Communities

**Status: MISSING**

No community tables, membership or ownership model, routes, moderation, sharing, or frontend community screen exists. The mounted API list (`artifacts/api-server/src/routes/index.ts:9-16`) contains no community route. Future work would require membership authorization, moderation/audit rules, privacy controls, and ownership/role semantics.

## U. Rider Hotspots

**Status: MISSING**

`artifacts/api-server/src/routes/map.ts:41-90` only proxies public OSM search and nearby fuel/repair/dealer/parts lookup. There is no rider-event collection, aggregation, thresholding, hotspot table, or hotspot route. No exact user-location privacy boundary can therefore be evaluated; any future feature must aggregate only above privacy thresholds and must not expose individual locations.

## V. Security

**Status: PARTIAL**

Positive repository evidence includes global Clerk middleware (`artifacts/api-server/src/app.ts:43-55`), owner predicates (`artifacts/api-server/src/routes/garage.ts:96-101,125-150,189-268`), AI conversation ownership (`ai.ts:69-76,84-92,100-115`), private object reference checks (`storage.ts:30-42`), expiring consumed upload claims (`storage.ts:14-27`, `garage.ts:59-93`), and object-path validation (`artifacts/api-server/src/lib/objectStorage.ts:26-37`). OpenAI client code is server-side (`lib/integrations-openai-ai-server/src/client.ts:1-12`).

Material findings are high-risk authorization breadth gaps (no roles, public sharing, transfer, payment/webhook, or community boundary), unrestricted CORS (`app.ts:44`), unauthenticated map proxy routes, absent rate limiting/security headers/abuse controls, and the unverified AI conversation context creation path (`ai.ts:49-62`). Storage has no content scanning/integrity checks; account deletion lacks demonstrated re-auth; audit logging is incomplete. No route-wide security, webhook, payment, or prompt-injection test was executed.

## W. Replit Dependencies

**Status: PARTIAL**

`package.json:13` depends on `@replit/connectors-sdk`; `pnpm-workspace.yaml:34,44-46` catalogs Replit packages/plugins. `artifacts/api-server/src/lib/objectStorage.ts:5-29` hard-codes the `127.0.0.1:1106` sidecar, Replit audience credentials, and signed-object URL behavior. `artifacts/api-server/src/routes/storage.ts:6-9` constructs that implementation directly, so a provider boundary is absent. This is high migration and outage risk and calls for a future provider interface/adapter.

The mobile package and build script use Replit environment values (`artifacts/rahal/package.json:7`, `scripts/build.js:59-75,128-160`); mockup Vite uses Replit plugins (`artifacts/mockup-sandbox/vite.config.ts:5,37-45`), and `artifacts/rahal/app.json:34-42` sets a Replit origin. Generic Postgres configuration is portable, but build/hosting/storage migration is not presently a provider-neutral operation.

## X. Testing

**Status: PARTIAL**

The API uses Vitest (`artifacts/api-server/package.json:11`) and the mobile package uses the Node test runner (`artifacts/rahal/package.json:11`). Only two test files were found: `artifacts/api-server/src/lib/privateHistory.test.ts` and `artifacts/rahal/lib/gps.test.ts`. The executed command `pnpm --filter @workspace/api-server run test` passed 29 tests, and `pnpm --filter @workspace/rahal run test:gps` passed 5 tests. The GPS run emitted a harmless Node module-type warning. These are executed facts, not claims of product readiness.

There are no found API route matrix, database integration/migration, Clerk/session, storage sidecar, AI provider/isolation, map, localization, payment, UI, E2E, native permission/background GPS, termination/recovery, or mobile-device suites. The executed command `pnpm run typecheck` passed the shared TypeScript build plus typechecks for the API server, mockup sandbox, RAHAL mobile app, and scripts workspace. Root `package.json:5-10` has no root test/lint/coverage scripts.

## Y. Documentation

**Status: PARTIAL**

`replit.md:5-13` documents commands and environment, `:15-37` describes stack/package locations, and `:39-43` records deferred product areas. `lib/api-spec/openapi.yaml` exists, but no README, deployment manifest, Dockerfile, Procfile, environment template, architecture directory, database runbook, backup plan, or operational documentation was found.

Documentation is materially incomplete and internally inconsistent: `replit.md:34` describes PostgreSQL as prepared for synchronization while migration/backup/operations are undocumented; `:41-43` defers many product areas; and `replit.md:17,22` describes Node/ESM/build behavior inconsistently with `artifacts/api-server/package.json:5,9`, which is ESM and starts `dist/index.mjs`. No documentation rewrite is made in this audit.

## Z. Production Readiness

**Status: BLOCKED**

The repository has useful foundations but cannot be declared production-ready for the requested platform. Architecture is modular but Replit-coupled (`artifacts/api-server/src/lib/objectStorage.ts:5-29`, `artifacts/rahal/scripts/build.js:59-75`). Database persistence is present but migration history, integration verification, transfer identity, and backup/recovery are absent. Authentication and selected owner predicates exist, while route-wide authorization proof, roles, and public-sharing security do not.

Storage is not portable and hides cleanup failures. AI is a constrained chat path, not verified RAG. Maintenance CRUD exists but manufacturer schedule provenance does not. GPS filtering has five passing unit tests, but required background tracking/recovery is missing. Maps have OSM lookup, a native map, a web-safe search/results fallback rather than a rendered cartographic web map, and external directions handoff; wash search and manufacturer-aware dealer search are absent. Localization has persistence/RTL source support but incomplete catalogs and no device tests. Payments, communities, hotspots, admin, passport, health score, transfer, monitoring, backup, and disaster recovery are absent. Deployment is unverified: no production build was executed and no deployment workflow/manifest was found.

The decisive evidence boundary is testing: 34 tests across two narrow files and the repository TypeScript checks passed, but no native, external-provider, production, database integration, or end-to-end execution was performed. Production readiness therefore remains blocked until a future implementation and verification program addresses the gaps below.

## Critical Gap Table

| Gap | Severity | Current State | Evidence | Risk | Required Future Phase |
|---|---|---|---|---|---|
| Replit-only object storage | HIGH | Sidecar, Replit credentials, and direct route construction | `artifacts/api-server/src/lib/objectStorage.ts:5-29`; `artifacts/api-server/src/routes/storage.ts:6-9` | Provider migration or sidecar outage can interrupt uploads/downloads and recovery | Storage provider abstraction and migration |
| Local outbox and no conflict protocol | CRITICAL | Unsynced data lives in AsyncStorage; no cursor/tombstone/version model | `artifacts/rahal/lib/historySync.ts`; `artifacts/rahal/context/GarageContext.tsx:134-185` | Uninstall, device change, or concurrent edit can lose/overwrite history | Durable synchronization and recovery |
| Destructive deletion/cleanup asymmetry | HIGH | DB deletion precedes best-effort object cleanup; failures are swallowed | `artifacts/api-server/src/routes/account.ts:219-251`; `garage.ts:157-186` | Orphaned private files, inconsistent records, irreversible loss | Deletion, retention, and recovery controls |
| No permanent identity or transfer model | CRITICAL | Only owner FK/client or UUID IDs; no transfer credentials/history | `lib/db/src/schema/rahal.ts:23-37`; `garage.ts:104-121`; `account.ts:73-87` | Sale/transfer can misassociate identity or expose authority | Identity and ownership-transfer phase |
| No verified manufacturer knowledge/RAG | CRITICAL | Per-bike source metadata only; no scoped chunks/index/pipeline | `lib/db/src/schema/rahal.ts:39-49`; `artifacts/api-server/src/routes/ai.ts:111-119` | Wrong model/market advice and unverifiable AI output | Knowledge ingestion, verification, and RAG |
| Required background GPS absent | CRITICAL | Foreground watcher is stopped on AppState transition | `artifacts/rahal/app/(tabs)/ride.tsx:41-50,82-91`; `artifacts/rahal/app.json:17-29` | Missing rides/mileage while locked or backgrounded | Native background tracking and recovery |
| No roles/admin/entitlements/payments | HIGH | User ID is the only authorization identity; payment tables are scaffolding | `lib/db/src/schema/rahal.ts:15-21,178-192`; `artifacts/api-server/src/routes/index.ts:9-16` | Unsafe premium/admin expansion and privilege errors | Roles, entitlements, and payments |
| Narrow test evidence | CRITICAL | 34 passing tests in two files and passing repository typecheck; no E2E/native/integration suites | `artifacts/api-server/src/lib/privateHistory.test.ts`; `artifacts/rahal/lib/gps.test.ts`; root `package.json:5-10` | Regressions in auth, data loss, native behavior, and deployment remain undetected | Verification and test strategy |
| No operational recovery evidence | HIGH | No deployment workflow, monitoring, backup, restore, or DR runbook | repository file search; `replit.md:5-43` | Unsafe releases and unrecoverable incidents | Production operations and recovery |

## Data Loss Risk

**Overall finding: Yes. Existing user data could be lost or become inconsistent during future architecture changes.** This is a design risk identified by the audit; no migration was performed.

### Migration

Unauthenticated local IDs are migrated only through explicit `/api/account/migrate` (`artifacts/api-server/src/routes/account.ts:59-187`), while bootstrap does not migrate (`:18-56`). The client’s snapshot/outbox lifecycle and retry UX are local. Migration namespaces IDs as `${userId}:${localId}` (`account.ts:73-87`), so future identity changes must preserve mappings rather than regenerate IDs. Transactional server validation helps, but it does not protect data still stranded in a device outbox or partially uploaded external objects.

### Synchronization

The outbox is AsyncStorage (`artifacts/rahal/lib/historySync.ts`), and uninstall/clear-data destroys unsent operations. `GarageContext.tsx:152-178` merges by ID with remote-first behavior and has no version, cursor, tombstone, or conflict-resolution record. Concurrent edits can therefore overwrite one another, and deleted records can reappear. `clearGarage` only clears local state (`:282-287`), so server data can appear to resurrect.

### Deletion

Account and motorcycle deletion manually order child-row deletion (`artifacts/api-server/src/routes/account.ts:220-249`, `garage.ts:162-181`) without database cascades. Schema drift or newly added child tables can leave partial deletion or failed deletion. Database rows are removed before object cleanup, and `Promise.allSettled` hides object-delete failures. There is no demonstrated re-authentication/confirmation, retention window, tombstone, restore operation, or cleanup reconciliation.

### Storage

Object storage depends on a Replit sidecar (`artifacts/api-server/src/lib/objectStorage.ts:5-29`). A provider migration that changes object paths or URL semantics could strand referenced files. MIME/size checks are route-level only (`artifacts/api-server/src/routes/storage.ts:14-27`); abandoned claims/uploads have no cleanup job. The absence of hashes, inventory reconciliation, and a provider abstraction increases migration and integrity risk.

### Database

No migration files were found under `lib/db`; the schema therefore lacks an evidenced reproducible migration history. Child records depend on application owner predicates rather than owner columns or declared cascades (`lib/db/src/schema/rahal.ts:71-165`). Manual deletion and free-text/application-side validation increase the chance of orphaned, malformed, or incompletely transferred records. Backup, restore, and disaster-recovery procedures were not found.

### Ownership transfer

There is no ownership-history table, immutable motorcycle identity, transfer credential, revocation, sale route, or transfer transaction. Changing `motorcycles.ownerId` in a future phase without a complete event/history model could detach historical records from the right owner, expose private documents/AI context, or make a public identifier grant authority. Transfer credentials must never be reused as public/share IDs, and private owner data must not enter passport/history-share links.

## Do Not Implement

Because this was an audit-only architecture-freeze phase, the following were intentionally **not** built, changed, migrated, refactored, or cosmetically redesigned:

- No production code, schema, configuration, tests, routes, services, UI, or behavior was modified.
- No permanent Motorcycle ID, public share ID, passport/history link, transfer credential, ownership history, sale listing, or transfer workflow.
- No Passport, Health Score, lifecycle aggregation, or immutable event timeline.
- No manufacturer knowledge importer, manual ingestion, verification pipeline, RAG index/chunks/embeddings, or new AI tools.
- No maintenance schedule engine, manufacturer schedule dataset, or verification service.
- No native background GPS, background task, foreground service, termination recovery, or mileage recovery changes.
- No web map, routing, washes, manufacturer-aware dealer search, or hotspot aggregation.
- No communities, moderation, memberships, admin dashboard, roles, permissions, partner/creator/referral/promotion codes.
- No subscriptions, payment provider, webhooks, Plus entitlement enforcement, or garage-lock behavior.
- No storage-provider abstraction, storage migration, cleanup/reconciliation job, virus scanner, or portability work.
- No synchronization redesign, durable queue, conflict resolver, migration execution, backup/restore, deletion redesign, or data recovery.
- No security fixes, CORS changes, rate limiting, headers, re-authentication, or authorization expansion.
- No broad test suite, device test, production build, deployment, monitoring, or operational runbook.

## Next Phase

The exact recommended next implementation phase is **Phase 1 — Durable Cloud Data Integrity and Ownership Foundation**. It should be reviewed and scoped before work begins, and it is not implemented by this report.

That phase should first establish: a reproducible migration process and backup/restore baseline; durable server-backed synchronization with idempotency, cursors, tombstones, versions, conflict policy, and recovery UX; safe deletion/retention/reconciliation; a provider-neutral storage boundary; and the separate immutable Motorcycle ID, ownership-history model, and secure transfer/public-share identifier boundaries. Its acceptance evidence should include database integration tests, route-wide authorization tests, migration/recovery tests, storage failure tests, and executed cross-device scenarios. Only after this foundation is verified should manufacturer knowledge, native background GPS, payments, or broader product phases proceed.