# RAHAL Current System Contract

**Document role:** canonical description of the repository as inspected for the
System Integrity and Launch Foundation.  
**Scope:** source and checked-in architecture documentation only. This document
does not assert live configuration, production readiness, or execution of any
test.  
**Phase posture:** Garage Phase 2 is **READY FOR VALIDATION, NOT SIGNED OFF**.
The next phase is not authorized by this document.

## 1. Contract rules

The repository is the source of truth. Server authorization, PostgreSQL
constraints, append-only ledgers, and provider authorization outrank mobile
state, generated clients, cached projections, and text entered by a user.
Generated API output is derived from `lib/api-spec/openapi.yaml` (repository
path; generated package ownership is documented in
`docs/rahal-architecture-cleanup-report.md`); it is not hand-edited authority.

Statuses in this contract are intentionally limited to:

* `IMPLEMENTED`
* `IMPLEMENTED BUT UNVERIFIED`
* `PARTIALLY IMPLEMENTED`
* `BLOCKED — EXTERNAL`
* `CONFLICT / NEEDS REVIEW`
* `NOT IMPLEMENTED`

“Implemented” means an identifiable implementation exists, not that it is
production-ready or verified. No status in this document means “verified.”

## 2. Protected systems

The following are frozen contracts. A change must name its dependency impact
and focused regression coverage before implementation:

* permanent motorcycle identity and catalog identity;
* ownership ledger, ownership epochs, transfer credentials, and public-share
  credentials;
* authoritative mileage, sync revisions, idempotency keys, and operation
  receipts;
* manufacturer provenance and evidence status;
* server maintenance authority and deterministic Health Score calculation;
* AI credit ledger, billing entitlements, and Clerk authorization;
* private storage authorization and cleanup;
* background ride journal, outbox/recovery, and native navigation integration.

Relevant implementations include `artifacts/api-server/src/lib/motorcycleIdentity.ts`,
`artifacts/api-server/src/routes/ownership.ts`,
`artifacts/api-server/src/lib/syncPrimitives.ts`,
`artifacts/api-server/src/lib/maintenanceEngine.ts`,
`artifacts/api-server/src/lib/healthEngine.ts`,
`artifacts/api-server/src/lib/aiCredits.ts`,
`artifacts/api-server/src/lib/objectStorage.ts`, and the mobile ride files
under `artifacts/rahal/lib/`.

## 3. System inventory

Each subsystem below records purpose, authority, persisted data, interfaces,
clients, services/dependencies, mutation boundaries, privacy, status, tests
and blockers. Route names are mounted below `/api` unless stated otherwise.

### 3.1 Authentication, account and authorization

* **Purpose/authority:** Clerk identity authenticates users; server middleware
  and `authenticatedUser` establish the API principal. Client auth gates
  presentation only. Admin authorization is server-side.
* **Tables:** `rahal_users`, plus owner foreign keys throughout motorcycle, history,
  billing, AI, workshop and sharing tables; exact schema is in
  `lib/db/migrations/` and the Drizzle schema exports.
* **Routes/screens:** `POST /account/bootstrap`, `POST /account/migrate`,
  `DELETE /account`; mobile `auth`, `account`, `recently-deleted`, root
  layout; Control Center users and layout.
* **Services/dependencies:** Clerk providers, `clerkProxyMiddleware.ts`,
  `authenticatedUser.ts`, `garageAccess.ts`, PostgreSQL, private storage.
* **Allowed mutations:** bootstrap/link the authenticated database user,
  owner-scoped account deletion request, and explicitly authorized account
  migration. Server-side authorization is mandatory.
* **Prohibited mutations:** client-selected owner IDs; client-only access
  checks; profile PATCH changing protected mileage or identity; deleting
  ownership history merely because a user requests account deletion.
* **Privacy:** database reads and private objects are owner-scoped; admin
  views require server admin authorization and should minimize sensitive data.
* **Status:** `IMPLEMENTED BUT UNVERIFIED`.
* **Production dependencies:** Clerk production instance and deletion API/config,
  social providers, database, signed private storage, retention policy.
* **Tests/blockers:** focused account/ownership behavior is described in
  `docs/phase1-garage-foundation-signoff.md`; aggregate historical fixtures
  have known drift in the cleanup report. Live Clerk lifecycle and production
  configuration are not established here.

### 3.2 Motorcycle identity and Garage

* **Purpose/authority:** a permanent motorcycle identity is owner-scoped and
  resolved from exact catalog identity where available. `GarageContext` is a
  mobile projection; server motorcycles and billing access are authoritative.
* **Tables:** `motorcycles`, `motorcycle_configurations` and catalog source/
  specification tables, `motorcycle_assets`,
  `motorcycle_mileage_events`, deletion/restore records, and audit/sync tables.
* **Routes/screens:** `GET/POST /motorcycles`, `GET/PATCH
  /motorcycles/:motorcycleId`, soft delete/restore/permanent delete,
  `recently-deleted`, generic resource routes, and mileage routes in
  `artifacts/api-server/src/routes/garage.ts`; mobile Garage, add-bike, bike detail, recently deleted,
  account and history screens.
* **Services/dependencies:** `artifacts/api-server/src/lib/motorcycleIdentity.ts`,
  `artifacts/api-server/src/lib/garageAccess.ts`,
  `artifacts/api-server/src/routes/motorcycleCatalog.ts`, `GarageContext`, generated API client, PostgreSQL,
  billing entitlement checks and sync.
* **Allowed mutations:** create an owner-bound identity; edit permitted
  descriptive fields; append mileage events/corrections through protected
  mileage APIs; owner-authorized soft delete/restore under lifecycle rules.
* **Prohibited mutations:** changing permanent identity, owner, VIN or
  current mileage through arbitrary profile PATCH; client-only ownership or
  paid capacity; inferring exact manufacturer/model/year/variant/market from
  freeform text.
* **Privacy:** all private motorcycle and history reads are owner-scoped;
  cross-account access must fail. Public data is composed only through
  Passport/sale credentials.
* **Status:** `IMPLEMENTED BUT UNVERIFIED`; Garage Phase 2 specifically
  remains `READY FOR VALIDATION, NOT SIGNED OFF`.
* **Production dependencies:** PostgreSQL migrations, Clerk identity,
  billing entitlement service, sync durability, catalog population.
* **Tests/blockers:** `phase1-garage-foundation.integration.test.ts`,
  `phase17.integration.test.ts`, and mobile Garage/context tests are relevant
  source evidence. The Phase 11 mismatch below remains a blocker to a clean
  aggregate contract.

#### Primary-photo authority

The current mirror is `motorcycles.image_url`, while binary/private assets and
claims are represented by `motorcycle_assets` and `private_upload_claims`.
The storage claim routes are:
`POST /storage/uploads/request-url`, `POST /storage/uploads/complete`, and
`POST/DELETE /motorcycles/:motorcycleId/photo` in
`artifacts/api-server/src/routes/garage.ts`.
The compatibility contract is: the owner-scoped ACTIVE primary asset is the
private-download authority; `image_url` is a compatibility mirror and a read
fallback only when the bike has no active primary asset. An asset-only primary
remains downloadable, and a stale mirror does not authorize a replaced path.
Existing legacy image URLs are not migrated or deleted. Focused disposable-DB
tests reproduce and cover asset-only/stale/legacy authorization; existing
Garage tests cover attach, replacement, removal and CAS. Provider deletion
failure is surfaced by the cleanup helper and an explicit retry succeeds, but
the Garage/account post-commit best-effort cleanup has no durable retry queue:
that remains **CONFLICT / NEEDS REVIEW** for production operations.

### 3.3 Ownership, transfer and mileage

* **Purpose/authority:** preserve permanent identity, ownership epochs,
  transfer credentials, an auditable ledger, and authoritative mileage.
* **Tables:** `motorcycle_ownerships`, ownership epochs, 
  `motorcycle_transfer_credentials`, `motorcycle_mileage_events`,
  `motorcycle_mileage_corrections`, `sync_operations`, and audit events.
* **Routes/screens:** `GET /motorcycles/:id/ownership`, transfer credential
  create/list/revoke, `/ownership/transfers/validate`, confirm transfer in
  `artifacts/api-server/src/routes/ownership.ts`; Garage/bike detail and transfer UI.
* **Services/dependencies:** `motorcycleIdentity.ts`, `garageAccess.ts`,
  sync primitives, Clerk and PostgreSQL transactions.
* **Allowed mutations:** append ledger entries, issue/revoke transfer
  credentials, confirm a valid transfer once, append trusted mileage events
  with idempotent receipts.
* **Prohibited mutations:** reuse transfer credentials as public QR tokens,
  overwrite history, accept client final mileage, or mutate current mileage
  through profile PATCH.
* **Privacy:** transfer secrets and owner history are private; public shares
  use different credentials and a privacy-filtered composition.
* **Status:** `IMPLEMENTED BUT UNVERIFIED`.
* **Production dependencies:** transactional PostgreSQL, Clerk, secure
  credential storage/hashing, retry-safe clients.
* **Tests/blockers:** ownership and mileage tests are listed in
  `phase1-garage-foundation.integration.test.ts`; exact legacy Phase 11
  mismatch is `CONFLICT / NEEDS REVIEW` and must not weaken this contract.

### 3.4 History, maintenance, fuel, expenses, parts, documents, incidents and notes

* **Purpose/authority:** history is the durable event/journal domain;
  maintenance is the deterministic service domain. These are related but not
  one generic mutable resource.
* **Tables:** `maintenance_records`, `maintenance_schedules`,
  `motorcycle_history_events`, `sync_changes`, `sync_operations`,
  `fuel_logs`, `expenses`, `parts`, and `motorcycle_documents`; incident and
  note records are only present where defined by the Garage generic-resource
  contract and migrations.
* **Routes/screens:** history summary/event read and event/correction writes in
  `artifacts/api-server/src/routes/history.ts`; maintenance
  overview/upcoming/due/history/item/complete in
  `artifacts/api-server/src/routes/maintenance.ts`; Garage history, ride-history detail,
  MaintenanceContext and maintenance screens. Generic Garage resource routes
  in `artifacts/api-server/src/routes/garage.ts` must not be confused with history event routes.
* **Services/dependencies:** `privateHistory.ts`, `maintenanceEngine.ts`,
  `maintenanceCommand.ts`, `HistoryContext`, `MaintenanceContext`,
  `history-sync`, manufacturer evidence and sync.
* **Allowed mutations:** append event records and corrections through
  owner-authorized APIs; complete maintenance through deterministic command
  and receipts; sync retries preserve revisions and epochs.
* **Prohibited mutations:** rewriting append-only history, treating a generic
  resource as an event without its contract, or allowing AI/client state to
  set intervals, mileage or evidence.
* **Privacy:** all records are owner-scoped; attachments use private storage
  authorization.
* **Status:** `PARTIALLY IMPLEMENTED` (the routes and split exist, while
  exact ownership of every generic resource/history representation needs
  validation).
* **Production dependencies:** PostgreSQL, evidence catalog, storage, offline
  journal/outbox and conflict resolution.
* **Tests/blockers:** maintenance engine and Phase 7/8 suites are the relevant
  tests; historic fixtures/evidence constraint drift is documented in the
  cleanup report. The resource-by-resource contract matrix follows; its
  actual route execution remains unverified.

#### Garage generic-resource versus history ownership matrix

This matrix is the boundary; a generic Garage resource route is not a second
history authority.

| Resource | Generic Garage resource owner | History/event owner | Contract |
|---|---|---|---|
| Maintenance | `maintenance_records`/`maintenance_schedules`, `artifacts/api-server/src/routes/garage.ts` generic access and `artifacts/api-server/src/routes/maintenance.ts` commands | `motorcycle_history_events` only when an event is explicitly recorded | Schedule/completion authority stays Maintenance Engine; do not duplicate completions as arbitrary resources. |
| Fuel | `fuel_logs`, generic Garage resource route | History event only for an explicit logged event | Fuel log is the structured record; history is append-only projection/event, not a replacement. |
| Expenses | `expenses`, generic Garage resource route | No implicit history event | Expense mutation cannot rewrite history. |
| Parts | `parts`, generic Garage resource route | No implicit history event | Part/photo ownership remains the parts record and private storage policy. |
| Documents | `motorcycle_documents`, generic Garage resource route | No implicit history event | Document metadata/object claim remains document authority. |
| Incidents | Generic resource only where the route/schema exposes it | `motorcycle_history_events` for explicit incident events | No invented table or automatic conversion is permitted. |
| Notes | Generic resource only where the route/schema exposes it | No implicit history event | Freeform note text is not evidence or catalog identity. |
| Mileage corrections | **Not a generic resource**; protected `artifacts/api-server/src/routes/garage.ts` mileage-correction route | `motorcycle_mileage_corrections` and authoritative mileage events | Server mileage API is sole authority; profile PATCH is prohibited. |

### 3.5 Catalog identity and manufacturer knowledge

* **Purpose/authority:** catalog supplies exact selectable identity;
  manufacturer knowledge supplies versioned evidence and provenance.
* **Tables:** `motorcycle_configurations`, `motorcycle_configuration_specs`,
  `motorcycle_configuration_sources`, `motorcycle_catalog_requests`,
  `catalog_sources`; `motorcycle_knowledge_profiles`,
  `motorcycle_knowledge_profile_sources`, `motorcycle_knowledge_aggregates`,
  `manufacturer_source_versions`, `manufacturer_extracted_chunks`,
  `manufacturer_facts`, `manufacturer_fact_conflicts`, and evidence links.
* **Routes/screens:** catalog routes in `motorcycleCatalog.ts`; knowledge
  profiles/sources/versions/facts/conflicts and motorcycle aggregates in
  `manufacturerKnowledge.ts`; add-bike catalog flow, AI/maintenance/health
  consumers and Control Center knowledge/system-health pages.
* **Services/dependencies:** catalog importer/quality modules,
  `manufacturerKnowledgeRetriever.ts`, `manufacturerMetadata.ts`,
  localization and PostgreSQL.
* **Allowed mutations:** controlled catalog/knowledge ingestion and
  explicitly authorized status, verification and conflict operations with
  provenance.
* **Prohibited mutations:** promote owner text to exact identity; silently
  label secondary, owner-reported, general or unevidenced facts as
  manufacturer-verified.
* **Privacy:** catalog is broadly readable; owner-linked aggregates remain
  authorized; operator mutations require admin authorization.
* **Status:** `IMPLEMENTED BUT UNVERIFIED`.
* **Production dependencies:** populated source data, source availability,
  provenance retention, operator review and migrations.
* **Tests/blockers:** manufacturer metadata/knowledge, catalog quality and
  importer tests exist; the cleanup report records 30 knowledge tests and
  historical fixture failures, without treating that as production proof.

Evidence hierarchy is explicit: manufacturer-verified evidence, authoritative
source/secondary source, owner-reported data, general knowledge, and unknown/no
evidence. Unknown is exact, not a wildcard.

### 3.6 Maintenance Engine and Health Score

* **Purpose/authority:** Maintenance Engine is deterministic,
  manufacturer/evidence-driven and server authoritative. Health Score is
  deterministic, evidence-based and versioned.
* **Tables/routes/screens:** maintenance tables and routes above; health
  projections/inputs in health tables and `artifacts/api-server/src/routes/health.ts` plus
  `healthIntelligence.ts`; mobile Maintenance/Health contexts and bike,
  Passport screens.
* **Services/dependencies:** `maintenanceEngine.ts`, `healthEngine.ts`,
  `maintenanceCommand.ts`, evidence retrieval, mileage and sync.
* **Allowed mutations:** append evidence, completion and versioned deterministic
  projections through server commands.
* **Prohibited mutations:** AI silently calculating/overriding service
  intervals, mileage, score, ownership or evidence status; clients inventing
  insufficient evidence.
* **Privacy:** owner-scoped details; Passport receives only policy-approved
  composition.
* **Status:** `IMPLEMENTED BUT UNVERIFIED`.
* **Production dependencies:** evidence freshness, deterministic version
  pinning, database and mileage authority.
* **Tests/blockers:** `healthEngine.test.ts`, `maintenanceEngine.test.ts` and
  Phase 7/9 suites identify boundaries; fixture/evidence drift remains a
  blocker to broader confidence.

### 3.7 AI capability and media

* **Purpose/authority:** contextual text AI explains, summarizes and answers
  questions using bounded owner-authorized motorcycle context, manufacturer
  grounding and citations. It does not become domain authority.
* **Tables:** `ai_conversations`, `ai_messages`, `ai_media_requests`,
  `ai_receipt_proposals`, `ai_credit_accounts`, `ai_credit_costs`,
  `ai_credit_ledger`, `ai_credit_operations`, and private object references.
* **Routes/screens:** `GET /ai/capabilities`, conversation/credits and chat
  routes in `artifacts/api-server/src/routes/ai.ts`, media vision and voice in
  `artifacts/api-server/src/routes/aiMedia.ts`, receipt routes in
  `artifacts/api-server/src/routes/aiReceipt.ts`; mobile
  `artifacts/rahal/app/(tabs)/ai.tsx`
  and `useVoiceTranscription`; Control Center AI page.
* **Services/dependencies:** `openAiProvider.ts`, `aiGrounding.ts`,
  `aiCredits.ts`, `aiMediaCleanup.ts`, object storage, provider/model keys,
  citations, idempotency and conversation persistence.
* **Allowed mutations:** authorized conversation/media requests, one
  idempotent credit charge, provider result persistence, and refund on
  provider failure where the ledger contract permits.
* **Prohibited mutations:** client-supplied trusted evidence, unauthorized
  media access, AI changes to mileage/maintenance/health/ownership, duplicate
  credit deductions, or advertising unsupported modes.
* **Privacy:** motorcycle context, conversations and media are private;
  object claims and owner checks precede analysis.
* **Status:** `IMPLEMENTED BUT UNVERIFIED`.
* **Production dependencies:** OpenAI/provider key and model availability,
  quotas/rate limits, object storage, credit/billing ledger.
* **Tests/blockers:** `aiCapabilities.ts` is the authoritative registry
  served by `/ai/capabilities`; mobile `ai.tsx` gates voice on the server's
  `available` value, and documentation/feature detection consume this
  registry. Text, image/receipt, vision and voice are
  `AVAILABLE_BUT_UNVERIFIED`; generic document and sound are
  `NOT_AVAILABLE`; streaming is `COMING_LATER`. The remaining blocker is live
  provider/device voice verification, not a registry conflict. Do not create a
  second transport.

### 3.8 Billing, entitlements and promotions

* **Purpose/authority:** one billing foundation maps Free/Plus capability
  entitlements, garage capacity and AI credits across Apple/Google/provider
  events, restore, expiry and receipts.
* **Tables:** `billing_subscriptions`, `billing_entitlements`,
  `billing_purchases`, `billing_events`, `subscriptions`, `garage_slots`, and
  the AI credit ledger tables.
* **Routes/screens:** `artifacts/api-server/src/routes/billing.ts`, mobile monetization and account
  screens, Control Center subscriptions and promotion-codes pages.
* **Services/dependencies:** `billingProviders.ts`, `aiCredits.ts`, Clerk,
  Apple/Google purchase infrastructure, provider webhooks.
* **Allowed mutations:** provider-authorized receipt/event processing,
  idempotent entitlement transitions and capability checks.
* **Prohibited mutations:** scattered plan checks, client-granted capacity or
  credits, inventing a Pro plan, or treating promotion UI as operational.
* **Privacy:** subscription/receipt data is owner or admin-authorized; no
  public billing exposure.
* **Status:** `PARTIALLY IMPLEMENTED`.
* **Production dependencies:** Apple/Google products and receipts, provider
  events, restore/renewal/expiry configuration. `POST
  /billing/plus/subscription-codes` unconditionally returns `501` with
  `PLUS_SUBSCRIPTION_CODES_NOT_ENABLED`; there is no issuance path behind
  it. The Control Center promotion-codes screen displays unavailable/soon
  copy rather than a working form, and purchase-type mapping in
  `billingProviders.ts` recognizes only `GARAGE_SLOT` and
  `PLUS_SUBSCRIPTION`, not Pro. These are `NOT IMPLEMENTED`/`BLOCKED —
  EXTERNAL` boundaries, not promises of pricing. Future plans/promotions
  must resolve to server-verified capability entitlements within this billing
  foundation, not a second purchase or client-side plan-check system.
* **Tests/blockers:** `billingProviders.test.ts` and billing integration
  coverage exist; live stores, products, notifications and commercial policy
  are not established.

### 3.9 Passport, public QR, sale and sharing

* **Purpose/authority:** separate motorcycle identity, transfer credential,
  Public Share ID, Passport share and sale listing. Server composes privacy-safe
  evidence/provenance.
* **Tables:** `motorcycle_passport_shares` and share epochs; 
  `motorcycle_sale_listings`, `motorcycle_sale_listing_operations`, and
  hashed public credentials; motorcycle, health, maintenance and provenance
  projections (`health_snapshots`, `health_category_results`).
* **Routes/screens:** `artifacts/api-server/src/routes/passport.ts`,
  `artifacts/api-server/src/routes/saleListing.ts`, public
  `/passport`, `/public/passports`, `/sale` compatibility pages; mobile
  Passport and Sale contexts/screens, QR/passport Control Center page.
* **Services/dependencies:** passport/sale composition and privacy policy,
  ownership epochs, health/maintenance evidence, raw public fetch boundary.
* **Allowed mutations:** owner-authorized share/listing create, revoke/update
  through distinct credentials and epoch checks.
* **Prohibited mutations:** transfer credential reuse as QR token; public
  declaration of “excellent” without evidence; leaking private history or
  bearer tokens into authenticated caches.
* **Privacy:** public response is deliberately minimized; owner/admin views
  differ from public pages.
* **Status:** `IMPLEMENTED BUT UNVERIFIED`.
* **Production dependencies:** stable public domain/TLS, credential secrecy,
  epoch invalidation, storage and evidence composition.
* **Tests/blockers:** Phase 10/11 integration and security tests are the
  relevant source; public production smoke and privacy review remain
  unverified.

### 3.10 Workshops

* **Purpose/authority:** current implementation covers workshop identity,
  profile, admin, QR association and maintenance association; it is not a
  full workshop network.
* **Tables/routes/screens:** `workshops`, `workshop_admins`,
  `workshop_qr_credentials` and association/verification fields in migrations;
  `artifacts/api-server/src/routes/workshops.ts` (including QR and page routes); mobile
  `workshopPhase12.ts` and tests; Control Center administrative surfaces where
  present.
* **Services/dependencies:** Clerk/admin authorization, QR credentials,
  motorcycle ownership and maintenance association.
* **Allowed mutations:** authorized workshop profile/admin actions and
  owner/workshop association flows.
* **Prohibited mutations:** association alone creating a verification claim,
  unauthorized maintenance edits, or marketplace/network expansion.
* **Privacy:** association and maintenance records are private to authorized
  parties; public pages expose only policy-approved fields.
* **Status:** `PARTIALLY IMPLEMENTED`.
* **Production dependencies:** admin provisioning, QR credential security,
  explicit verification review and external workshop operations.
* **Tests/blockers:** `phase12.integration.test.ts` and mobile workshop tests
  cover the existing boundary; **WORKSHOP ASSOCIATED** is not **WORKSHOP
  VERIFIED**. Full network is `NOT IMPLEMENTED`.

### 3.11 Map, navigation and location

* **Purpose/authority:** provider-neutral server map services support web map,
  nearby search and route preview; native Google navigation remains native;
  fallback and permissions remain platform-specific.
* **Tables/routes/screens:** map provider routes in `artifacts/api-server/src/routes/map.ts`; mobile
  map tab, `LocationContext`, `RahalMapView.web.tsx` and native variants;
  ride/navigation screens.
* **Services/dependencies:** `mapProviders.ts`, Google Maps/Navigation SDK,
  Open-Meteo where used, web/native keys, location permissions and physical
  devices.
* **Allowed mutations:** location requests and route/search reads subject to
  consent; ride location writes only through ride journal contract.
* **Prohibited mutations:** replacing provider architecture, treating a route
  preview as navigation, collecting location without permission, or making
  client map state mileage authority.
* **Privacy:** location is sensitive, consented and owner/session scoped;
  background tracking is opt-in and lifecycle-bound.
* **Status:** `IMPLEMENTED BUT UNVERIFIED`.
* **Production dependencies:** Google Cloud credentials (web/iOS/Android),
  restrictions/billing, native builds, physical-device permissions and
  fallback behavior.
* **Tests/blockers:** `mapProviders.test.ts`, platform map files and GPS tests
  are source evidence; live keys, native builds and device behavior remain
  `BLOCKED — EXTERNAL` or unverified.

### 3.12 Ride tracking and authoritative mileage

* **Purpose/authority:** GPS task → durable ride journal → filtering →
  recovery → outbox → server → authoritative mileage. No duplicate authority.
* **Tables/routes/screens:** `rides`, sync operations and ride records, and
  `motorcycle_mileage_events`; sync routes
  (`artifacts/api-server/src/routes/sync.ts`) and mileage routes in Garage;
  mobile Ride tab, `rideLocationTask.ts`, `activeRide.ts`, `rideOutbox.ts`,
  `ride-history/[id].tsx`.
* **Services/dependencies:** GPS/location permission, `history-sync`,
  `syncPrimitives.ts`, server mileage transaction, background task support.
* **Allowed mutations:** append raw journal points locally, filter/recover,
  enqueue idempotent outbox records, and server-authorized mileage events.
* **Prohibited mutations:** client-only final mileage, duplicate mileage
  authority, deleting unacknowledged journal data, or bypassing revisions.
* **Privacy:** location and ride history are owner-private; sync keys are
  account scoped.
* **Status:** `IMPLEMENTED BUT UNVERIFIED`.
* **Production dependencies:** native background execution, OS permissions,
  device reliability, network retry and server storage.
* **Tests/blockers:** `phase17Ride.test.ts`, GPS, active ride/outbox and sync
  tests exist; physical-device/background execution remains unverified.

### 3.13 Control Center and localization

* **Purpose/authority:** operator UI for authorized admin observability and
  bounded actions; mobile and Control Center each own their artifact-specific
  localization catalogs.
* **Tables/routes/screens:** server `artifacts/api-server/src/routes/admin.ts` and audit logs; Control
  Center dashboard, motorcycles, garages, users, subscriptions, AI,
  audit-logs, system-health, QR-passport and promotion-codes pages.
  Mobile localization is `artifacts/rahal/localization/`.
* **Services/dependencies:** server admin authorization, audit logging,
  i18n module, API client and Clerk.
* **Allowed mutations:** explicitly audited admin operations permitted by
  server policy; localized visible copy through the correct catalog.
* **Prohibited mutations:** client-only admin authorization, default exposure
  of sensitive data, destructive protected-system edits, or presenting
  promotion placeholders as working.
* **Privacy:** least privilege and redacted defaults; audit records are
  restricted.
* **Status:** `IMPLEMENTED BUT UNVERIFIED`.
* **Production dependencies:** admin role provisioning, secure deployment,
  localization parity, monitoring and audit retention.
* **Tests/blockers:** admin, localization and build checks are documented in
  the cleanup report; no live production admin/config claim is made.

## 4. Account deletion lifecycle (current, not redesigned)

`DELETE /account` in `artifacts/api-server/src/routes/account.ts` is the
current server entry point. Its actual transaction is:

| Subject | Current outcome |
|---|---|
| Clerk identity | No Clerk deletion call exists in this route; identity deletion is `BLOCKED — EXTERNAL`. |
| Database user (`rahal_users`) | Deleted after the transaction plan succeeds. |
| Motorcycles | Owner motorcycles and identity reservations are handled in the transaction; retained ownership rows are checked first. |
| Ownership history | If any `motorcycle_ownerships` row remains for the user, deletion stops with **409** (`AccountDeletionBlockedError`). The ledger is not destroyed. |
| Transfer/public references | The route does not claim a separate public-credential purge; retained references must be audited before policy changes. |
| Passport/sale pages | No explicit Passport-share or sale-listing deletion operation appears in this route; public-reference lifecycle remains a blocker and must not be inferred as erased. |
| Workshop association | `workshop_admins` rows for the user are deleted; `workshop_qr_credentials.createdBy` is nulled. Workshop identity, QR history and maintenance evidence are kept. |
| Private files | Paths from `private_upload_claims`, `motorcycle_assets`, documents, maintenance receipts and part photos are collected; database rows are deleted, then `cleanupObject` is attempted with `Promise.allSettled` (best effort). |
| AI conversations/media | `ai_messages` and `ai_conversations` are deleted. Media paths are covered only where present in the collected upload/asset paths; provider/object cleanup remains best effort. |
| Billing | `billing_events`, `billing_purchases`, `billing_entitlements`, `billing_subscriptions`, `garage_slots` and `subscriptions` rows are deleted. External store/provider records are not deleted by this route. |
| Sync/audit/identity mappings | Owner sync rows and motorcycle legacy mappings are deleted; user audit rows are deleted; permanent identity reservations are retained. |

Thus retained ownership references and permanent identity reservations are
intentional safety boundaries. A successful response is `204`; storage
failure after the transaction is not converted into a false rollback, while
transaction/storage setup failure returns `503`. This is the current lifecycle,
not a deletion-policy recommendation. Its status is `PARTIALLY IMPLEMENTED`;
the Clerk portion is `BLOCKED — EXTERNAL`, and explicit Passport/sale
reference handling remains `CONFLICT / NEEDS REVIEW`.

## 5. Phase 11 legacy contract

The protected mileage API must not be modified, and `currentMileage` must not
become editable through profile PATCH. The known Phase 11 test mismatch is
`CONFLICT / NEEDS REVIEW`; it does not block unrelated Garage architecture.
See `docs/phase11-sale-trust-layer-architecture.md`,
`artifacts/api-server/src/test/phase11.integration.test.ts`, and the explicit
foundation notes in `docs/phase1-garage-foundation-signoff.md`.

## 6. Verification and production blockers

No live configuration or test execution is claimed here. Existing checked-in
reports may describe prior checks, but those reports are evidence of repository
history, not a current production sign-off. Major open blockers are:

1. durable retry/reconciliation for failed Garage/account object deletion;
2. runtime verification of the Garage resource-versus-history ownership matrix;
3. Clerk deletion and complete account-retention lifecycle;
4. live AI/voice provider and device verification; streaming is absent;
5. document and sound AI modalities;
6. Apple/Google products, receipts, renewals, restore, provider events,
   Plus-code 501, promotions and absent Pro;
7. manufacturer evidence fixture drift and operator verification;
8. workshop verified state versus association;
9. map keys, native builds, physical permissions and background ride testing;
10. public sharing privacy smoke and production storage cleanup guarantees.

## 7. Files changed, tests, and intentionally unchanged systems

**This document's scope:** contracts only; the accompanying integrity report
lists all code and test changes and actual focused test results. No
production migration or data conversion was made.  
**Intentionally not changed:** protected identity, ownership, transfer,
mileage, sync, evidence, maintenance, Health Score, AI credits, billing,
Clerk authorization, ride journal, navigation, Garage write paths,
public Passport/sale UI, and all large future features
(communities, group rides, hotspots, campaigns, marketplace payments, full
workshop marketplace, new social systems, new AI modalities, major navigation
UI and new monetization UI).

This contract is ready for review and Phase 2 validation; it is not a
production-readiness claim or a Phase 2 sign-off.