# RAHAL Full Forensic Repository Audit

**Audit mode:** read-only
**Audit date:** 2026-09-17
**Verdict:** **NOT GENERALLY RELEASE-READY.** A universal process blocker remains around uncontrolled post-merge schema changes. Other blockers are capability-conditional or evidence/release-governance gaps rather than proof that every deployment is unsafe.

This report audits the complete workspace, not only the mobile UI. Current source,
manifests, schema, migration SQL, and executable tests are treated as evidence.
Phase reports, generated files, build directories, screenshots, prompts, and
transcripts are treated as claims or derived evidence and are never treated as
proof of deployed behavior. No production code, schema, route, configuration, or
promotion feature was changed by this audit.

## 1. Scope and evidence boundary

The audit covers the four configured artifacts: API Server (`artifacts/api-server`,
preview `/api`), RAHAL Motorcycle Companion (`artifacts/rahal`, preview `/`),
RAHAL Control Center (`artifacts/rahal-control-center`, preview
`/control-center/`), and Canvas (`artifacts/mockup-sandbox`, preview
`/__mockup`). It also covers the shared database, OpenAPI/client/Zod packages,
history synchronization, OpenAI integration, scripts, workspace configuration,
database migration chain, and all Phase 0–17 reports.

No real device, external map/provider, Apple/Google billing, production
deployment, production database, production object store, live Clerk tenant,
live AI provider, or force-quit/background lifecycle was exercised. A passing
static or fixture test therefore does not establish that capability.

## 2. Repository evidence baseline and authority classification

| Evidence | Classification and use |
|---|---|
| `package.json:5-20`, `pnpm-workspace.yaml`, `pnpm-lock.yaml` | Authoritative workspace orchestration, dependency policy, and test/build entrypoints. |
| `artifacts/api-server/src`, `artifacts/rahal/app` and `src`, `artifacts/rahal-control-center/src`, `artifacts/mockup-sandbox/src`, `lib/*/src` | Authoritative implementation source. |
| Artifact manifests under `artifacts/*/.replit-artifact/artifact.toml` | Authoritative Replit artifact routing/build metadata; environment-dependent at deployment. |
| `lib/db/src/schema`, `lib/db/src/index.ts`, SQL `lib/db/migrations/0000`–`0027` | Current schema and append-only schema-evolution evidence. |
| `lib/db/migrations/meta/0000`–`0017`, `_journal.json` | Optional derived Drizzle snapshots stop at `0017`; the journal is contiguous through `0027` and hashes all journal SQL. Snapshots are an operational warning, not a missing-ledger claim. |
| `lib/api-spec/openapi.yaml`, `orval.config.ts`, `lib/api-zod`, `lib/api-client-react` | OpenAPI is intended contract authority; generated clients/Zod are derived and tracked outputs. |
| `dist/`, `static-build/`, `.expo/`, `*.tsbuildinfo`, `node_modules/`, caches | Derived/environment state. Never patch or use as source truth. `static-build` is consumed by the configured static server but must be regenerated. |
| `RAHAL_PHASE_0_TECHNICAL_AUDIT.md` and `RAHAL_PHASE_1`–`17` reports | Historical snapshots and claims. They are valuable chronology, not current status. |
| `attached_assets/Pasted-*`, screenshots, audit prompts/transcripts | Historical context and unverified claims. The untracked repair prompt is not an implementation report. |
| `.replit`, `scripts/post-merge.sh`, package scripts, app/config manifests | Authoritative operational assumptions, but their injected secrets and target environment remain unproven. |

The workspace has three application deployables and one design/preview
deployable, plus shared libraries. `scripts/src/hello.ts` is a minimal utility
with no observed product consumer. There is no conventional root Dockerfile,
compose file, or provider-neutral deployment manifest; deployment is artifact
and Replit configuration based.

## 3. Architecture and execution traces

### Mobile and web client

`artifacts/rahal/app/_layout.tsx:43-73,93-145` initializes Expo Router,
authentication, query state, garage/maintenance/history/health/passport/sale
providers, and the background ride task. Protected routes require Clerk
identity; unauthenticated surface is effectively `/auth`. On signed-in
bootstrap, `_layout.tsx:241-304` blocks all product routes until
`/api/account/bootstrap` succeeds. This is a sound account boundary but makes
API/bootstrap availability a hard app-availability dependency.

`lib/runtimeConfig.ts` and `_layout.tsx:109-139` intentionally fail closed when
the production domain, Clerk publishable key, or Clerk proxy configuration is
absent. The mobile build injects Replit and Clerk values through
`artifacts/rahal/package.json:7` and `scripts/build.js:62-109`; the static
server (`server/serve.js:17-22,79-100`) only serves assets and does not provide
authorization. Web Clerk relies on cookies/proxy while native uses a token
getter (`_layout.tsx:205-215`); this split needs deployed browser verification.

Garage state and selected-bike state are cached in AsyncStorage and synchronized
through `GarageContext.tsx` and `lib/historySync.ts`. Maintenance, health,
passport, sale, AI conversations, and related metadata also retain local cache
state. Sensitive workshop credentials are stripped before persistence, but
ordinary garage/history metadata remains readable on a compromised device.

### API and database

`artifacts/api-server/src/app.ts` installs production proxy/CORS/security
assumptions, Clerk middleware, rate limits, body limits, garage access, and
route mounting. `routes/index.ts` mounts garage, account, AI, sync, catalog,
health, map, storage, passport, sale, workshop, billing, and admin surfaces.
Handlers generally derive identity from `authenticatedUserId(req)` and enforce
owner predicates. The database is PostgreSQL/Drizzle (`lib/db/src/index.ts`,
`drizzle.config.ts`) with motorcycle, history, source, AI, billing, workshop,
health, passport, sale, synchronization, deletion, and admin structures.

### Control Center

`artifacts/rahal-control-center/src/App.tsx:24-125` requires
`VITE_CLERK_PUBLISHABLE_KEY`, displays Clerk sign-in, and gates pages on
`useGetAdminIdentity()`. Generated calls target `/api/admin/*`; the definitive
boundary is `routes/admin.ts:35-70,174`, which requires a DB-backed active
`ADMIN` principal. Client navigation is not authorization. Admin responses
include live DB counts and audit access rows, but some status mappings and
health categories are incomplete or misleading (Finding 8).

### Contracts and synchronization

OpenAPI and generated files are not complete representations of registered
routes. `repair-zod3.mjs` performs text surgery after Orval generation, while
generated package exports are manually maintained. `custom-fetch.ts` assigns
typed JSON without runtime Zod response validation. History migration/storage
helpers use local module maps and unguarded JSON parsing; their guarantees do
not span browser tabs or independent JavaScript contexts.

## 4. Comprehensive feature trace

### Identity, auth, authorization, and privacy

Clerk flows cover password, verification, reset, and Google/Apple paths in
`artifacts/rahal/app/auth.tsx`. Server owner checks are substantial for garage,
nested history, AI reads, and storage. Admin authority is DB-backed and does
not trust client metadata. However CORS/proxy deployment assumptions, route
coverage, account deletion re-authentication, and AI applicability/retrieval
require more proof. Public passport/sale/workshop reads and map proxies are
deliberately exposed but need bounded abuse controls and privacy review.

### Catalog and manufacturer knowledge

`app/add-bike.tsx:42-113` calls API catalog manufacturer/configuration/preview
operations. Current source contains catalog/provenance/import migrations and
admin mutation routes. The manufacturer knowledge pipeline is more than the
Phase 0 baseline, but the audit found no complete proof that every answer is
scoped by model/year/variant/market with chunk provenance and verified human
review. `isVerified`-style flags cannot alone prove applicability. AI remains a
constrained chat path rather than a demonstrated production RAG system.

### Maintenance and history

Maintenance schedules/records are owner-scoped in
`MaintenanceContext.tsx`, `utils/maintenance.ts`, and garage routes, with
offline outbox handling and verified-positive-interval checks. History includes
rides, maintenance, fuel, expenses, parts, documents, and audit records.
Ride writes have idempotency and mileage protections, and Phase 17 adds a
durable active-ride journal. There is still no demonstrated immutable
life-cycle event ledger, full VIN/title history, or independently proven
cross-device conflict protocol.

### Health, Passport, Sale/Trust, and workshop

Health routes and context calculate/cache an evidence-based score and expose
staleness/disclaimer behavior; this is not a mechanical diagnosis. Passport and
sale screens/routes provide credentialed public HTML and sanitized private
history, with hashed credentials and escaped output in server paths. The audit
did not find proof that a public passport cannot disclose every newly added
private field without a review boundary. Sale aliases are duplicated across
singular/plural/public paths. Workshop functionality is a QR credential
resolution/completion flow embedded in maintenance add (`app/maintenance/.../add.tsx`);
there is no standalone workshop catalog/route in the mobile client. Server
workshop operator IDs can be granted by environment variable in addition to DB
admin authority.

### Maps and GPS/background

Native `MapCanvas.native.tsx` renders react-native maps, markers, and polylines;
web `MapCanvas.web.tsx` is a results panel, not a cartographic map. Server map
search/nearby uses bounded Nominatim/Overpass requests for fuel, repair,
dealer, and parts. Wash, routing/polyline service, manufacturer-aware dealer
filtering, and provider abstraction are absent.

Phase 17 source now has module-scope Expo background task registration,
durable active ride journal, filtering, recovery, permissions, and native
configuration (`lib/rideLocationTask.ts`, `activeRide.ts`, `app.json:18-63`).
Web remains foreground geolocation only. Physical locked-screen, weak-signal,
permission-denial, force-quit, and mileage-on-device behavior is unverified.

### Localization

`localization/index.ts` supports locale persistence, Intl formatting, fallback,
web direction, and native RTL settings. Catalog declares many locales and has
English/Arabic/Turkish coverage tests in selected feature areas. Fallback to
English masks missing translations; complete catalog parity, RTL restart,
device formatting, and all native layouts were not demonstrated.

### Payments and entitlements

Schema and client state model subscriptions, provider status, credits, restore,
and entitlements. The mobile billing surface still contains checkout
placeholder behavior (`lib/billingPhase14.ts:22-35`, `app/monetization.tsx:31-57`,
and generated/static output markers). No evidence establishes native Apple/Google
purchase, receipt validation, webhook renewal/refund/reconciliation, or live
entitlement enforcement. A paid launch is blocked pending this loop; a free-only
release is not blocked by monetization.

### Storage and deletion

Upload claims are owner-scoped, expiring, consumed, MIME/size-limited, and
private object downloads validate paths and ownership. Implementation is
provider-specific to the Replit object-storage sidecar
(`objectStorage.ts:5-29`, `routes/storage.ts:6-9`). Deletion removes database
records before best-effort object cleanup and can swallow cleanup failures;
there is no demonstrated abandoned-upload reconciliation, content scanning,
hash/integrity check, or portable provider adapter. Retention and private-history
planning exist, but complete object/child cleanup and restore behavior remain
unproven.

### Operations and recovery

`/healthz` and `/readyz` have useful DB/migration checks but readiness is
intentionally DB/migration readiness rather than full dependency readiness.
Control Center system health reports DB and uses UNKNOWN/hard-coded values for
storage, AI, billing, and jobs. `scripts/post-merge.sh:1-4` automatically runs
`pnpm --filter db push` without an explicit production refusal, target
assertion, approval, backup, or migration review. Depending on deployment
policy, this can mutate whichever `DATABASE_URL` is injected. No complete
backup/restore drill, RPO/RTO evidence,
monitoring, alerting, or provider outage rehearsal was found.

## 5. Consolidated numbered findings

### F-01 — Automatic post-merge database mutation is unsafe (CRITICAL)

**Evidence:** `scripts/post-merge.sh:1-4` runs install and `db push`; `.replit:18-20`
registers the post-merge hook.
**Problem/impact:** A merge can mutate the database selected by injected
`DATABASE_URL`, without an explicit environment guard, target assertion,
backup/approval, or reviewed migration step.
**Production-blocking:** **Yes — universal process-risk blocker unless an
external deployment policy guarantees the intended target and approval gate.**
**Repair/dependencies:** Replace with reviewed append-only migration execution,
environment refusal/allowlist, backup and rollback/recovery gates; coordinate
with deployment ownership and the migration ledger.
**Disposition:** **Refactor; preserve** the hook only as a guarded release tool.

### F-02 — Migration snapshots and readiness scope need operational clarification (MEDIUM)

**Evidence:** SQL and `lib/db/migrations/meta/_journal.json` are contiguous
through `0027`; optional snapshots stop at `0017`.
`lib/db/src/migrationReadiness.ts:29-48` reads every journal entry and hashes
all 28 SQL files, while `:50-63` checks exact applied count and committed head,
intentionally not every historical applied hash.
**Problem/impact:** Snapshot lag can confuse tooling or operator review, and
runtime readiness does not detect every historical hash replacement. It does not
support a claim that the journal is missing entries or that a replaced middle
migration necessarily passes readiness.
**Production-blocking:** **No universal blocker; operational concern for
environments requiring immutable historical migration verification.**
**Repair/dependencies:** Document snapshots versus journal as separate
artifacts, decide whether full ordered checksum verification is required, then
add it if release policy requires it; test fresh and upgraded databases.
**Disposition:** **Preserve** journal/SQL; **refine tooling/documentation** and
optionally extend readiness under an approved integrity policy.

### F-03 — Local synchronization remains vulnerable to loss/conflict boundaries (CRITICAL)

**Evidence:** `artifacts/rahal/context/GarageContext.tsx:159-248`,
`lib/history-sync/src/index.ts:16-23,27-57,126-133`; AsyncStorage outbox and
local module claims.
**Problem/impact:** Device uninstall/clear-data loses unsent work; concurrent
tabs/contexts can duplicate claims; malformed JSON rejects sync; staged path
read/merge/write can overwrite parallel changes. Remote/local merge cannot be
treated as an end-to-end conflict protocol.
**Production-blocking:** **Conditional — yes only when durable offline,
cross-device conflict, or lossless history is a product promise; no universal
blocker for the current authenticated app.**
**Repair/dependencies:** Server-durable queue, compare-and-set/Web Locks or
server claims, version/tombstone/conflict records, corruption quarantine,
replay telemetry, and tested recovery.
**Disposition:** **Refactor; preserve** current outbox as migration compatibility.

### F-04 — Manufacturer knowledge is not yet proven as scoped verified RAG (HIGH)

**Evidence:** catalog/provenance source tables and routes exist, but current
source evidence does not establish complete model/year/variant/market chunk
retrieval and review pipeline; compare `lib/db/src/schema/rahal.ts` source
structures and AI context loading.
**Problem/impact:** Production safety claims remain unproven without authoritative
ingestion/review, complete variant/market coverage, and end-to-end retrieval
tests; this is not evidence that wrong-market advice currently occurs. The
server positively rechecks `ownedBike()`/`resolveAccessibleMotorcycle` and the
creation transaction rebuilds core bike fields rather than trusting client
context (`artifacts/api-server/src/routes/ai.ts:116-121,527-535`).
**Production-blocking:** **Conditional — yes for safety-critical AI/maintenance
claims; no universal blocker.**
**Repair/dependencies:** Versioned catalog identity, authoritative source
ingestion, chunk provenance, embeddings/index, reviewer/audit identity,
applicability checks, retrieval tests, and explicit unknown responses.
**Disposition:** **Refactor/extend; preserve** current source metadata.

### F-05 — Provider-specific object storage and cleanup guarantees are incomplete (HIGH)

**Evidence:** `artifacts/api-server/src/lib/objectStorage.ts:5-37`,
`routes/storage.ts:6-42`, `routes/account.ts:219-251`, `routes/garage.ts:157-186`.
**Problem/impact:** Provider-specific credentials/path semantics make migration
direct, while
DB-first best-effort deletion can orphan private objects, and failed cleanup is
not surfaced or reconciled.
**Production-blocking:** **Conditional — yes for portability/recovery promises;
no universal ordinary-feature blocker.**
**Repair/dependencies:** `StorageProvider` interface, migration/inventory tool,
durable deletion jobs, retention/tombstones, cleanup metrics, content
verification/scanning, and provider-specific integration tests.
**Disposition:** **Refactor; preserve** claim/ownership boundary.

### F-06 — Monetization UI has no proven checkout or live entitlement loop (HIGH)

**Evidence:** `lib/billingPhase14.ts:22-35`, `app/monetization.tsx:31-57`,
static/generated placeholder markers, and no demonstrated native billing
implementation/webhook route.
**Problem/impact:** Paid purchase, restore, receipt validation, renewal, refund,
and server entitlement reconciliation are not implemented/proven; the evidence
does not establish that users are falsely shown an entitlement.
**Production-blocking:** **Conditional — yes for paid launch; no for a free-only
release.**
**Repair/dependencies:** Store SDKs, server receipt validation, signed webhook
processing, idempotency, restore/refund/expiry reconciliation, entitlement
locks, sandbox/live tests, and store credentials.
**Disposition:** **Replace placeholder; preserve** data model only after review.

### F-07 — Native background ride behavior is implemented but not verified (HIGH)

**Evidence:** `lib/rideLocationTask.ts`, `activeRide.ts`, `app.json:18-63`,
`RAHAL_PHASE_17_COMPLETION_REPORT.md:140-167`. Web explicitly remains
foreground-only.
**Problem/impact:** Locked-screen, background, weak GPS, force-quit, and OS
permission behavior can lose routes or mileage; source/configuration is not
device proof.
**Production-blocking:** **Conditional — yes only if background riding is
promised; no proof that the implementation fails.**
**Repair/dependencies:** Physical iOS/Android matrix, native build, telemetry,
recovery/termination acceptance, battery/privacy review, and documented
platform limitations.
**Disposition:** **Preserve** implementation; add verification, not speculative
fallbacks.

### F-08 — OpenAPI/generated client route parity is materially incomplete (HIGH)

**Evidence:** server `/readyz`, AI, catalog, health, admin, workshop, passport,
public aliases, and other routes are absent or incomplete in
`lib/api-spec/openapi.yaml`; route inventories are in `artifacts/api-server/src/routes`.
`lib/api-spec/repair-zod3.mjs:1-54` text-edits generated files.
**Problem/impact:** Generated consumers cannot reliably call current features;
aliases drift; generator formatting changes can silently retain sensitive hooks
or delete the wrong blocks.
**Production-blocking:** **Conditional — yes for consumers that depend on
generated contracts; no server-runtime blocker.**
**Repair/dependencies:** Route/spec parity CI, one canonical route family,
stable generator configuration, generated freshness diff, and assertions for
credential-bearing operations.
**Disposition:** **Merge/remove aliases; refactor codegen; preserve** OpenAPI
as the intended source.

### F-09 — Runtime contract validation and client local-state serialization are weak (MEDIUM)

**Evidence:** `lib/api-client-react/src/custom-fetch.ts:371-421` does not run
response Zod schemas; `lib/api-zod/src/index.ts:1-38` manually exports types;
`lib/history-sync/src/index.ts:27-57,129-133` parses and writes local state
without recovery/serialization.
**Problem/impact:** Malformed server data is accepted as compile-time `T`;
manual exports drift; corrupt/concurrent local state blocks migration or loses
attachments.
**Production-blocking:** **No for the current typed happy path; conditional
for strong integrity/data-recovery claims.**
**Repair/dependencies:** Runtime validation at security/data boundaries,
single export authority, corruption quarantine, serialized/CAS writes.
**Disposition:** **Refactor; preserve** generated client architecture.

### F-10 — Web map capability is not equivalent to native map capability (MEDIUM)

**Evidence:** `components/MapCanvas.web.tsx:9-21` renders a static result panel;
native `MapCanvas.native.tsx:11-23` renders map markers/polyline.
**Problem/impact:** Web users receive no interactive map, markers, route geometry,
or focus location while product language may imply maps.
**Production-blocking:** **Yes only if web map parity is a launch requirement.**
**Repair/dependencies:** Add a web provider with key/CSP/rate policy or
explicitly narrow/label web capability.
**Disposition:** **Refactor or remove promise; preserve** native variant.

### F-11 — Public share origin can be malformed (MEDIUM)

**Evidence:** `artifacts/rahal/app/passport/[bikeId]/share.tsx:171-183` builds
from raw `EXPO_PUBLIC_DOMAIN`, not validated runtime configuration.
**Problem/impact:** Missing or divergent environment values can create
`https://undefined/...` or links to the wrong API/origin.
**Production-blocking:** **Conditional — yes for public sharing when
configuration is not guaranteed/validated; no universal blocker.**
**Repair/dependencies:** Derive a validated canonical origin and test dev,
preview, and production base paths.
**Disposition:** **Refactor; preserve** credential hashing/privacy boundary.

### F-12 — Workshop operator break-glass authority needs governance (MEDIUM/HIGH)

**Evidence:** `routes/workshops.ts:49-50,97-99` uses
`RAHAL_WORKSHOP_OPERATOR_IDS` and treats listed users as admin before DB lookup.
**Problem/impact:** The environment list is an intentional break-glass/operator
mechanism if deployment controls it, but secret compromise or misconfiguration
grants QR mutation authority outside DB lifecycle, revocation, and audit records.
**Production-blocking:** **Conditional — yes where DB-only authority and
revocation are required; no if a governed break-glass policy is accepted.**
**Repair/dependencies:** Bootstrap-only, time-bounded break-glass path with
explicit audit, or remove bypass and use active DB principals.
**Disposition:** **Refactor/remove bypass; preserve** workshop flow.

### F-13 — Public rate limiters are process-local and key maps can grow (MEDIUM)

**Evidence:** `routes/passport.ts:14-15,49-60` and `workshops.ts:16-17,35-43`;
bounded pattern exists in `map.ts` with `RATE_MAX_KEYS=10,000`.
**Problem/impact:** Rotating identities can exhaust memory; multiple replicas
bypass limits.
**Production-blocking:** **No for single-instance tests; yes at public scale.**
**Repair/dependencies:** bounded eviction, trusted proxy configuration, shared
limiter/gateway, and abuse tests.
**Disposition:** **Refactor; preserve** endpoint limits.

### F-14 — Control Center health/read models can mislead operators (MEDIUM)

**Evidence:** `routes/admin.ts:271` emits `garageCount: 0` while the query result
includes `motorcycleCount`; `:498-523` reports API/DB while storage/AI/billing/
jobs remain UNKNOWN.
**Problem/impact:** Operators may infer healthy integrations or an inaccurate
garage/readiness state.
**Production-blocking:** **No auth bypass; yes for operational reliance.**
**Repair/dependencies:** Preserve full DB status, fix count mapping, implement
real dependency probes with explicit stale/unknown semantics.
**Disposition:** **Refactor; preserve** server-side admin boundary.

### F-15 — Admin authentication evidence is fire-and-forget (LOW/MEDIUM)

**Evidence:** `routes/admin.ts:38-66` updates `lastAuthenticatedAt` with
`void ...catch(() => undefined)` before allowing the request.
**Problem/impact:** Audit evidence can be silently lost during DB failure/race.
**Production-blocking:** **No authorization bypass; yes if timestamp is compliance evidence.**
**Repair/dependencies:** Await update or durable audit queue and define fail-open/
fail-closed policy.
**Disposition:** **Refactor; preserve** DB role gate.

### F-16 — Readiness is intentionally narrower than the product dependency graph (LOW/MEDIUM)

**Evidence:** `routes/health.ts:9-20` checks `select 1` and migration count/head,
not all tables, storage, auth, AI, billing, jobs, or provider dependencies.
**Problem/impact:** `/readyz` can pass while external dependency paths fail; it
is not defective as a shallow DB/migration endpoint, but it must not be read as
full dependency health.
**Production-blocking:** **No universal blocker; conditional for release health
claims that require dependency readiness.**
**Repair/dependencies:** Non-mutating schema contract probes and separately
classified dependency readiness, with alerting.
**Disposition:** **Extend; preserve** shallow liveness endpoint.

### F-17 — Complete deletion recovery/cleanup guarantees are not demonstrated (HIGH)

**Evidence:** manual deletion in `routes/account.ts:219-251` and
`routes/garage.ts:157-186`; prior data model and current retention migrations
must be reconciled with object cleanup and restore paths.
**Problem/impact:** It is not proven that every object/child cleanup is durable
and reconciled or that restore is complete; this is not proof that deletion is
necessarily irreversible.
**Production-blocking:** **Conditional — yes for a high-value history
retention/restore promise; no universal blocker.**
**Repair/dependencies:** Transactional/tombstoned deletion, retention window,
restore operation, child FK/cascade policy, cleanup reconciliation, re-auth and
confirmation.
**Disposition:** **Refactor; preserve** explicit user controls.

### F-18 — Test evidence is broadening but still not production evidence (HIGH)

**Evidence:** package scripts and phase tests; no route-wide E2E, provider,
native device, live billing, or deployed production suite. `RAHAL_PHASE_17...`
explicitly requires physical devices.
**Problem/impact:** Security, data-loss, external-provider, and deployment
regressions remain undetected.
**Production-blocking:** **Conditional release-governance gate — required before
claiming production readiness, not evidence of a code-path defect.**
**Repair/dependencies:** Contract/security matrix, DB upgrade/restore tests,
provider sandboxes, native matrix, E2E, observability, and release gates.
**Disposition:** **Extend; preserve** focused unit tests.

### F-19 — Documentation and report state are stale/incomplete (MEDIUM)

**Evidence:** no Phase 18 report; Phase 17 says Phase 18 was not started
(`RAHAL_PHASE_17_COMPLETION_REPORT.md:169-174`) while current admin/Control Center
and Phase 18 tests exist. `replit.md:5-43` lacks a complete deployment,
backup/restore, and migration runbook.
**Problem/impact:** Operators can mistake historical snapshots for current
status and deploy without recovery procedures.
**Production-blocking:** **Operational release-evidence gap; not a universal
code-path blocker.**
**Repair/dependencies:** Maintain one current audit/release report, label
historical reports, add environment/backup/restore/DR runbooks.
**Disposition:** **Merge/revise documentation; preserve** chronology.

## 6. Explicit contradictions and stale claims

1. Phase 0 says migrations were absent (`RAHAL_PHASE_0_TECHNICAL_AUDIT.md:29`);
   current SQL runs `0000`–`0027`. Phase 0 is superseded on migration and
   feature inventory.
2. Phase 0 calls identity, transfer, passport, health, knowledge, payments, and
   admin missing (`:9`, `:63-147`); later source/reports implement portions.
   The old report remains valid as a historical baseline, not current truth.
3. Phase 0 says only two test files/34 tests exist (`:177-183`); current tree
   has phase API/mobile suites. Current coverage is larger, but still not live
   production proof.
4. Phase 0 says background GPS/task/recovery is absent (`:113-119`); Phase 17
   source/config adds it. Phase 17 itself correctly says physical-device proof
   is still required (`:140-167`).
5. Phase 16 says Phase 17/later features are not implemented; Phase 17 exists.
   Phase 15 says Phase 16 was not started; Phase 14/13 similarly defer later
   phases. These are temporal snapshots and must not be read as current status.
6. Phase 17 says Phase 18 was not started (`:169-174`), but current
   `routes/admin.ts`, migration `0022`, `phase18.integration.test.ts`, and
   Control Center pages exist. No Phase 18 completion report reconciles them.
7. Reports claim successful historic test counts and builds, while the current
   aggregate run fails at the Phase 16 mobile metadata assertion (F-20 below).
   Historic “passed” statements are not current verification.

### F-20 — Current aggregate mobile tests fail on store metadata (MEDIUM)

**Evidence:** `pnpm run test:phase1-17` reaches mobile suite and fails
`artifacts/rahal/tests/phase16-production.test.ts:25-26`: expected app name
`RAHAL Motorcycle`, actual `app.json:3` value `RAHAL`; mobile result is **95
passed / 1 failed (96 total)**. API portions ran before the failure, but this
command is not a pass.
**Problem/impact:** Release metadata and production test contract disagree.
**Production-blocking:** **Conditional release-gate failure; no authorization or
data-integrity blocker.**
**Repair/dependencies:** Product decision on canonical store name, then align
source/test and rerun all aggregate suites.
**Disposition:** **Preserve** whichever name product approves; do not edit during
this audit.

## 7. Safe verification performed

- `pnpm run typecheck`: **PASS**. Shared TypeScript build and typechecks for API,
  mockup, RAHAL, Control Center, and scripts completed.
- `pnpm run test:phase1-17`: **FAIL** at
  `artifacts/rahal/tests/phase16-production.test.ts` because expected
  `RAHAL Motorcycle` differs from `app.json` `RAHAL`; mobile reported **95/96**
  with one failure. Prior API portions ran, but the aggregate is not green.
- `pnpm run test:phase18`: **PASS, 3/3**. Its harness invoked `db:migrate`
  twice against an isolated test DB. This exceeded the intended no-migration
  audit boundary and provides **no production database evidence**.
- No build, deployment, promotion, live-provider, native-device, or production
  verification was claimed by this audit.

## Critical blockers

- **Universal process blocker:** F-01 post-merge schema push lacks explicit
  environment/target and approval gates; deployment policy may mitigate it but
  source does not prove that policy.
- **Conditional release blockers:** F-03 durable history guarantees, F-04
  safety-critical AI claims, F-05 storage portability/recovery, F-06 paid
  launch, F-07 promised background rides, and F-18 production-readiness
  evidence are blockers only when those capabilities are promised or a release
  policy requires the evidence. They are not proof of universal runtime failure.

## High issues

- F-08 OpenAPI/server/generated-client route drift (conditional on generated
  contract consumers).
- F-17 deletion/retention/restore completeness (conditional on high-value
  history promises).
- F-12 workshop break-glass governance (conditional on DB-only authority).
- F-19 missing current Phase 18 and operational release report (operational
  evidence gap, not a code-path blocker).
- F-20 current aggregate test failure (conditional release gate).

## Medium issues

- F-09 runtime contract validation and client local-state serialization.
- F-10 web/native map mismatch.
- F-11 malformed public share origin risk.
- F-13 process-local public rate limits.
- F-14 limited Control Center read models/health.
- F-15 fire-and-forget admin authentication evidence.
- F-16 intentionally narrow DB/migration readiness.
- Localization completeness and encrypted-cache threat model remain unproven.

## Low issues

- `scripts/src/hello.ts` is likely unused utility code.
- Node module-type warnings occur in mobile test execution.
- Historical screenshots, prompts, and report counts can be mistaken for current
  evidence unless clearly labeled.
- API aliases increase maintenance burden even where behavior is currently
  equivalent.

## Duplicate and dead code

- Sale handlers are exposed through singular/plural/public route families in
  `saleListing.ts:188-246,292-378`; passport has parallel public aliases in
  `passport.ts:474-478`. Choose one canonical route family and retain explicit
  compatibility redirects only where needed.
- `repair-zod3.mjs` and manual Zod exports create duplicate code-generation
  authorities; replace text surgery with generator configuration/assertions.
- `dist/`, tracked generated client/Zod source, `static-build/`, timestamped
  nested static output, `.expo/`, and tsbuildinfo are derived duplicates. Never
  hand-edit them; regenerate and add freshness checks.
- Native and web map files are intentional platform variants, not duplicate
  implementations, but their capabilities are materially different.
- Canvas is a design/demo artifact, not a production feature surface.

## Production configuration gaps

- Explicit API `PORT`, `DATABASE_URL`, Clerk keys/proxy, trusted proxy hops/IPs,
  CORS origins, object-store sidecar/provider, AI credentials, billing store
  credentials, Control Center `VITE_CLERK_PUBLISHABLE_KEY`, `PORT`, and
  `BASE_PATH` must be provisioned and tested in the target environment.
- `.replit` defines autoscale/post-build pruning but does not itself prove
  application build, migration approval, backup, or runtime dependency injection.
- `scripts/post-merge.sh` must not be allowed to target an arbitrary injected
  production database.
- Replit object storage, Expo dev domains, and Replit Vite plugins prevent a
  provider-neutral migration without adapters and deployment contracts.
- No production backup/restore, WAL/PITR, RPO/RTO, monitoring, alerting, or
  disaster-recovery evidence was found.

## Runtime verification gaps

- No physical iPhone/Android locked-screen/background/weak-signal/force-quit
  matrix; Expo Go and web do not prove native background behavior.
- No live Clerk cookie/proxy/CORS validation across mobile web and native.
- No production object-store upload/download/delete/expiry/reconciliation test.
- No external Nominatim/Overpass/map-provider reliability or rate-limit test.
- No Apple/Google purchase, restore, refund, renewal, webhook, or entitlement
  reconciliation test.
- No live AI provider, prompt-injection, cost/rate, source-isolation, or
  manufacturer applicability test.
- No deployed Control Center/admin operational workflow test.
- Phase 18 test passed only in an isolated harness that ran migrations; it is not
  evidence for production schema readiness.

## Dependency-aware repair order

1. **Freeze release and promotion work.** Decide canonical app/store metadata,
   label reports historical, and keep this audit as the current baseline.
2. **Secure schema operations.** Guard/remove automatic `db push`; document the
   contiguous SQL/journal through 0027 versus optional snapshots through 0017;
   decide whether full ordered checksum validation is required, then implement
   it if policy demands it, alongside fresh-upgrade tests, backup, restore, and
   release approval.
3. **Establish data safety.** Implement durable sync/conflict/CAS semantics,
   corruption quarantine, deletion tombstones/retention/restore, object cleanup
   jobs, inventory reconciliation, and a portable storage interface.
4. **Close capability boundaries.** Prove every route/spec pair, retain and
   test the positive `ownedBike`/transaction recheck and server-built core bike
   fields, add applicability/prompt-injection tests, constrain workshop
   break-glass authority where required, verify public passport/sale privacy,
   and add cross-tenant tests.
5. **Make contracts authoritative.** Align OpenAPI with registered routes,
   remove or formally version aliases, eliminate fragile generator surgery,
   validate security-sensitive responses at runtime, and enforce generated
   freshness in CI.
6. **Finish paid and knowledge products only with evidence.** Implement store
   checkout/receipt/webhooks/reconciliation and manufacturer-scoped knowledge
   ingestion/retrieval/review before marketing those capabilities.
7. **Verify native and provider behavior.** Run the Phase 17 physical-device
   matrix, provider sandboxes/live checks, map/storage/AI tests, and explicit
   web/native capability acceptance.
8. **Build release operations.** Add contract/security/E2E suites, real
   dependency readiness probes, Control Center correctness, monitoring/alerts,
   runbooks, RPO/RTO drills, deployment manifests, and a current Phase 18+
   completion report. Only after these gates pass should a production release
   or promotion work begin.