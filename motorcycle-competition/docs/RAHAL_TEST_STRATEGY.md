# RAHAL Test Strategy — System Integrity Phase

## Scope and evidence rules

This is an inventory and verification plan for the current repository, not a
claim of launch readiness. A test file or package script is **present
testing**; it is not evidence that the test was executed. A result is marked
**run** only where a dated report records the command and outcome. Source
inspection is recorded separately from execution. Browser, Expo Go, simulator,
static export, and unit tests do not constitute physical-device evidence.

No large unchanged suite was run for this phase. Focused AI and primary-photo
checks are recorded below. Only a disposable `phase1_test_*` database was
created and destroyed by the focused integration fixture; no production
database or data, protected mileage API, provider configuration, or native
build was modified.

The current System Integrity phase is not historical Phase 3. Garage Phase 2
remains **READY FOR VALIDATION, NOT SIGNED OFF**. This strategy preserves that
status.

## Test inventory by test class

| Class | Present in repository | Run evidence | Boundary / limitation |
|---|---|---|---|
| Unit | API `src/lib/*.test.ts`; mobile `lib/*.test.ts`; shared `lib/history-sync/src/index.test.ts` | Historical phase reports record focused unit/mobile passes; the current phase did not rerun a broad suite | Pure logic does not prove route, database, provider, OS, or production behavior |
| Domain | Health, maintenance, sync, ride, identity, catalog, map, billing, AI, localization, passport, sale, and workshop tests | Phase reports record focused domain passes (for example Phase 9 health 4/4 and Phase 17 mobile 8/8) | Coverage is uneven; deterministic domains are better covered than lifecycle/provider boundaries |
| API | API route integration tests in `artifacts/api-server/src/test`; route-level tests under `src/routes` | Historical reports record Phase 1–17 and Phase 18 results, but the later production report records the aggregate Phase 1–17 gate failing 26/125 | Real HTTP tests use development/test identities and disposable databases, not production |
| Database integration | `phase1Harness.ts`, phase integration tests, DB migration/recovery tooling and migration verification scripts | Phase 1 sign-off records focused foundation 79/79; Phase 2 report records migration/recovery checks; later aggregate has fixture failures | Must use an explicitly disposable `phase*_test_*` database; hosted backup/PITR remains unverified |
| Mobile | Expo Node test scripts plus `artifacts/rahal/tests` and `lib` tests | Final production report records mobile suite 136/136; Phase 17 report records 89/89 historical full mobile result | UI contract tests are not authenticated browser E2E or native runtime evidence |
| Web | Mobile web startup/server tests; Control Center localization/build checks | Final production report records public signed-out navigation and Control Center build/localization passes | Authenticated rider/admin journeys and production mutations remain unverified |
| E2E | `src/scripts/voiceTranscriptionE2E.ts`; production validation report; API tests that exercise real HTTP | Voice has a live-script entry point, but no execution is claimed here; production E2E report explicitly records blocked authenticated flows | No repository-wide browser E2E harness with disposable two-account UI mutations was found |
| Native device | Native map/navigation and permission contract tests; `PHASE17_MOBILE_TESTING.md`; Expo config/build/export scripts | Static iOS/Android exports are recorded as passing; physical iPhone/Android testing is explicitly unavailable | Camera, location, background ride, navigation SDK, permissions, deep links, and locked-screen behavior require signed native builds/devices |
| Security | Owner-isolation, public credential, privacy/redaction, admin authorization, rate-limit, storage, transfer, and sale tests | Historical reports record focused security/API passes and signed-out admin denial; production report records no live authenticated admin/account evidence | No independent current penetration test or full production threat-model exercise was run |
| Production smoke | `FINAL_PRODUCTION_E2E_VALIDATION_REPORT.md` documents HTTP/browser smoke and release gates | Production liveness `/api/healthz` and public/signed-out pages passed; `/api/readyz` returned 503; release verdict NOT READY | Smoke evidence is environment-specific and does not replace controlled authenticated or device runs |

## Current execution record

In this System Integrity phase, `aiCapabilities.test.ts` passed **2/2**,
`aiPhase15.test.ts` passed **13/13**, and a focused photo authorization
integration check first reproduced an asset-only primary download returning
404. After the storage authorization fix, the focused photo selection passed
**4/4** (attach/removal, replacement, asset-only/stale/legacy access, provider
delete/explicit retry) against a disposable test database. A focused Phase 15
API selection passed **1/1** for the updated capabilities response, and the
workspace TypeScript check passed. These checks are local, not production
or physical-device verification.

The reports provide both positive and negative history. The most relevant
recorded results are:

- Phase 1 focused API/profile/ownership/sync: **79/79 passed** across four
  files; mobile photo-history continuation: **5/5 passed**; Phase 17:
  **43/43 API** and **10/10 mobile**. Source: `docs/phase1-garage-foundation-signoff.md`.
- Historical focused reports record Phase 8 API 49/49, fast API 39/39, mobile
  22/22; Phase 9 targeted 20/20, full Phase 1–9 65/65; Phase 12 full
  integration 116/116 and mobile 58/58; and Phase 13 full integration 120/120
  and mobile 64/64. These are historical runs, not current-phase verification.
- `FINAL_PRODUCTION_E2E_VALIDATION_REPORT.md` records mobile 136/136, API unit
  43/43, Phase 17 43/43, Phase 18 7/7, startup 10 plus 4, server 7/7,
  typecheck/build/generation checks passing, but the complete Phase 1–17 gate
  failed **26 of 125**. Its recorded failures include canonical evidence
  fixture violations and two additional assertions.
- `docs/rahal-architecture-cleanup-report.md` records an aggregate result of
  **99 passed, 26 failed** across five files because older fixtures violate
  `manufacturer_facts_evidence_columns_match_check`.
- Only the focused checks explicitly named above are fresh. The current phase
  intentionally did not rerun a huge unchanged suite merely for reporting.

## Subsystem verification matrix

Each subsection distinguishes **IMPLEMENTED TESTING** (test exists and/or a
specific historical run is named), **UNVERIFIED TESTING** (a test exists but
the required environment or current result is not established), and
**MISSING TESTING** (a meaningful test boundary is absent).

### 1. Garage, motorcycle identity, ownership, mileage, and sync

**IMPLEMENTED TESTING**

- `phase1-garage-foundation.integration.test.ts` covers plate-bearing create,
  persistence, owner reads, unrelated edits, relogin, cross-account rejection,
  deletion, and restoration.
- API tests cover permanent identity, ownership/transfer credentials, revisions,
  operation receipts, sync, mileage events/corrections, and owner isolation.
- `phase17.integration.test.ts`, `phase17Ride.test.ts`, and mobile active-ride
  tests cover idempotent finalization and authoritative mileage increments.

**UNVERIFIED TESTING**

- Current aggregate status is not green: the historical production validation
  recorded 26/125 failures, including fixture failures outside this boundary.
- Real production account lifecycle, live concurrent devices, and physical
  background ride finalization were not run.
- Garage Phase 2 cold-load and two-disposable-account authenticated UI
  mutation testing were not executed.

**MISSING TESTING**

- A maintained browser E2E path for direct authenticated edit-route cold load,
  hydration, no-op Save disabling, stale-data protection, and two-account
  photo mutation/isolation scenarios.
- A repeatable physical-device matrix proving background GPS through lock,
  offline replay, recovery, and exactly-once server mileage.

### 2. Motorcycle photo and private storage

**IMPLEMENTED TESTING**

- API history/photo integration covers owner-bound claims, completion and
  receipt replay, primary attachment/replay, replacement, old-asset
  unreferencing, removal, stale revision, expired claims, and cross-account
  private-object denial.
- `privateHistory.test.ts`, `historySync.test.ts`, and mobile photo helpers are
  present. Phase 1 sign-off records the focused continuation as 5/5.

**UNVERIFIED TESTING**

- Camera permission configuration and actual capture/upload behavior on iOS and
  Android devices remain unverified; static config/build checks are not runtime
  proof.
- Provider deletion failure and retry have source/test targets in the System
  Integrity requirement, but no current run is claimed for every required
  edge case.

**MISSING TESTING**

- Native camera permission denial, grant, revocation, camera capture, picker
  cancellation, replacement, removal, and provider-failure recovery on both
  platforms.
- Authenticated browser E2E for upload/replacement/removal with two isolated
  users.

### 3. Maintenance, health, history, and authoritative evidence

**IMPLEMENTED TESTING**

- `maintenanceEngine.test.ts`, `maintenancePhase7.test.ts`,
  `healthEngine.test.ts`, `health-context.test.ts`, history sync tests, and
  Phase 7/8/9 integration files exist.
- Historical reports record deterministic maintenance/Health and history
  suites passing, including Phase 9 health 4/4 pure and 20/20 targeted.
- Ride/history tests exercise server authority, outbox, recovery, replay, and
  mileage boundaries.

**UNVERIFIED TESTING**

- The later Phase 1–17 aggregate failed before intended maintenance assertions
  for many fixtures due to the canonical evidence constraint.
- Live manufacturer evidence population, production maintenance records, and
  production Health snapshots were not exercised.

**MISSING TESTING**

- A current focused regression set proving AI cannot calculate or override
  maintenance intervals, mileage, Health Score, ownership, or evidence status.
- A production-like evidence fixture contract that cannot drift from
  `evidence_layer = evidence_level`.

### 4. Manufacturer catalog and knowledge

**IMPLEMENTED TESTING**

- Catalog, metadata, curated migration, importer, quality, and knowledge
  integration tests are present.
- Historical cleanup report records the manufacturer knowledge suite as 30
  passing tests.

**UNVERIFIED TESTING**

- The aggregate gate has known manufacturer-fact fixture failures; that is a
  test/schema contract problem, not evidence that all knowledge behavior works.
- Source trust hierarchy (manufacturer, secondary, owner-reported, general,
  no-evidence) has not been demonstrated end-to-end against production data.

**MISSING TESTING**

- A compact current regression matrix for exact catalog identity versus
  free-form identity and for preventing unverified facts from being presented
  as manufacturer-verified.

### 5. AI capability, media, credits, and conversations

**IMPLEMENTED TESTING**

- API AI, AI media vision/voice, receipt, title, credit, cleanup, and
  pre-beta tests exist; mobile AI policy/localization/voice tests exist.
- A focused registry test passed 2/2 and the mobile capability-source test
  passed within a focused 13/13 mobile AI policy run in this phase.
- Tests cover context, citations, media authorization, credit policy, safe
  failure/refund behavior, and conversation-related contracts where exercised.

**UNVERIFIED TESTING**

- The legacy voice capability mismatch has been corrected in the API registry
  and mobile feature gate. End-to-end voice behavior is still unverified;
  streaming remains explicitly `COMING_LATER`, not a supported chat path.
- Live provider/model availability, production key, quota/rate limits, provider
  failure refund, and live conversation persistence were not run.
- Generic document and sound analysis are not available and must not be
  inferred from existing media tests.

**MISSING TESTING**

- Live end-to-end capability detection across devices and provider failures.
- End-to-end streaming verification if/when streaming is implemented.
- Live-provider smoke tests with controlled credits and idempotent retry.

### 6. Billing, entitlements, and account deletion

**IMPLEMENTED TESTING**

- `billingProviders.test.ts`, mobile billing Phase 14 tests, account storage,
  account routes, and entitlement-related integration tests are present.
- Historical Phase 14/16 reports record focused billing and account contract
  passes.

**UNVERIFIED TESTING**

- Apple/Google products, receipts, renewals, expiry, restore, notifications,
  and sandbox-to-production transitions were not live-tested.
- Full account deletion lifecycle across Clerk, database records, ownership
  history, shares, sale pages, workshops, private files, AI media, and billing
  has not been proven as one executed scenario.

**MISSING TESTING**

- A deletion lifecycle integration test with explicit retention assertions and
  external Clerk deletion marked as an external dependency where unavailable.
- Controlled Apple and Google restore/expiry/renewal smoke tests.

### 7. Passport, sale, public share, QR, and transfer credentials

**IMPLEMENTED TESTING**

- `phase10.integration.test.ts`, `phase11.integration.test.ts`,
  `passport-context.test.ts`, `salePhase11.test.ts`, and localization tests
  cover credential separation, privacy, transfer, public read-only behavior,
  provenance, and owner boundaries.
- Phase 11 includes real PostgreSQL tests for random one-time sale
  credentials, hashed storage, public redaction, escaped HTML, transfer
  invalidation, and authoritative live mileage.

**UNVERIFIED TESTING**

- Valid production Passport/QR issuance, scan, revoke, expiry, and second
  device inspection were blocked by absent disposable production accounts and
  devices.
- Public browser behavior was observed only for invalid credentials in the
  production report.

**MISSING TESTING**

- A physical QR scan and authenticated-to-public privacy E2E matrix covering
  Basic/Full/revoked/expired shares without reusing transfer credentials.

### 8. Workshop association and verification

**IMPLEMENTED TESTING**

- `phase12.integration.test.ts`, `workshopPhase12.test.ts`, and workshop
  localization tests are present; historical Phase 12 reports record focused
  API/mobile passes.
- API boundaries cover association, profile/admin/QR/maintenance relationships,
  and authorization contracts.

**UNVERIFIED TESTING**

- No live workshop identity, association, or verification workflow was
  exercised in production.
- Association versus verified status has not been evidenced by a current
  end-to-end run.

**MISSING TESTING**

- Explicit negative tests proving association alone cannot create a
  `WORKSHOP VERIFIED` claim, including admin and QR paths.

### 9. Maps, navigation, location, and rides

**IMPLEMENTED TESTING**

- Map provider tests, map domain/integration/phase tests, navigation machine,
  settings, native availability/policy tests, GPS/location controller tests,
  and Phase 13 integration tests are present.
- Historical reports record provider and mobile map contract passes; Phase 17
  records background ride contracts and native permission/configuration checks.

**UNVERIFIED TESTING**

- Google Cloud keys, quotas, provider restrictions, native SDK invocation,
  location permissions, route preview, and navigation fallback were not
  validated on physical iOS/Android devices.
- Production map search/nearby/route calls were blocked by environment setup.

**MISSING TESTING**

- A signed-build device matrix for permission changes, native navigation,
  background ride, lock-screen recovery, weak GPS, offline outbox replay, and
  exactly-once mileage.

### 10. Control Center and web

**IMPLEMENTED TESTING**

- Control Center build and localization script exist; pages include users,
  motorcycles, audit logs, subscriptions, AI, QR Passport, and system health.
- Production report records signed-out admin denial (`401`) and public
  Control Center/deep-link rendering; localization recorded 213 keys and 209
  references with EN/AR/TR parity.

**UNVERIFIED TESTING**

- Ordinary-user denial, provisioned admin UI, audit-log mutations, sensitive
  redaction, and promotion placeholder behavior were not executed with live
  principals.
- Authenticated rider web routes and production mutations remain unverified.

**MISSING TESTING**

- Browser E2E for ordinary user, active/inactive admin, audited action, and
  sensitive-data redaction across every Control Center page.

### 11. Security and production smoke

**IMPLEMENTED TESTING**

- Security-oriented API suites cover auth, owner isolation, transfer/public
  credential handling, storage privacy, rate limits, admin authorization,
  HTML escaping/security headers, and idempotency.
- Production smoke recorded `/api/healthz` 200, public pages rendering, signed
  out `/api/admin/me` 401, and invalid Passport 404.

**UNVERIFIED TESTING**

- `/api/readyz` returned 503 in the production validation, so production
  readiness is not established.
- No current independent penetration test, dependency/SAST rerun, backup
  restore drill against the production provider, or live alerting test is
  claimed.

**MISSING TESTING**

- Release-gated production smoke with readiness, authenticated rider/admin,
  storage signed access, AI/map provider, billing entitlement, and degraded
  states.
- Security regression for every protected-system mutation after any future
  change.

## Explicit conflicts and blockers

### Phase 11 mismatch — `CONFLICT / NEEDS REVIEW`

Do not modify the protected mileage API or make `currentMileage` editable
through profile PATCH. The mismatch is a stale legacy expectation versus the
current protected contract. The Phase 11 integration test
`artifacts/api-server/src/test/phase11.integration.test.ts` exercises mileage
through the authoritative motorcycle/mileage path, including
`PATCH /motorcycles/:id` with `currentMileage` at lines 224–227. In contrast,
the Garage profile contract test
`artifacts/rahal/tests/phase2-garage-ui.test.ts` asserts at lines 23–28 that
the edit screen must not expose mileage editing
(`assert.doesNotMatch(edit, /onChangeText=\{set(?:Mileage|Manufacturer|Model|Year|Market|Variant)/)`).
Any legacy test expecting profile PATCH to accept or mutate
`currentMileage` is therefore stale. The exact failing expectation must be
captured by an isolated run before changing either test or implementation; the
mismatch must not block unrelated Garage work.

### Garage Phase 2

Phase 2 is **READY FOR VALIDATION, NOT SIGNED OFF**. The attached historical
readiness reports explicitly leave cold-load authenticated E2E, two-account
browser mutations, and physical camera/device validation open. This strategy
does not convert source inspection or passing contracts into sign-off.

### Aggregate fixture drift

The recorded 26 failures include `manufacturer_facts_evidence_columns_match_check`
violations where fixtures omit canonical evidence fields. This is an open
test/schema contract issue requiring focused repair and rerun; it is not
evidence to silently mark all affected subsystems verified.

## Focused next tests (not run in this phase)

1. Isolate the Phase 11 legacy profile expectation and record status without
   changing mileage authority.
2. Repair or explicitly align canonical evidence fixtures/defaults, then run
   only the affected knowledge/maintenance integration files.
3. Add/run a development-only authenticated browser test for Garage cold load
   and two disposable owners, without weakening production auth.
4. Execute the camera, location, background ride, navigation, QR, and deep-link
   matrix on signed physical iOS and Android builds.
5. Execute production smoke only with approved disposable accounts/providers,
   including `/api/readyz`, account deletion, entitlements, and recovery.

## Exact sources used

### System Integrity requirements

- `attached_assets/Pasted-RAHAL-SYSTEM-INTEGRITY-LAUNCH-FOUNDATION-This-is-a-new-_1790134367850.txt`

### Historical reports and decisions

- `docs/phase1-garage-foundation-signoff.md`
- `RAHAL_PHASE_1_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_2_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_3_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_4_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_5_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_6_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_7_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_8_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_9_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_10_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_11_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_12_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_13_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_14_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_15_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_16_IMPLEMENTATION_REPORT.md`
- `RAHAL_PHASE_17_COMPLETION_REPORT.md`
- `FINAL_PRODUCTION_E2E_VALIDATION_REPORT.md`
- `docs/rahal-architecture-cleanup-report.md`
- `attached_assets/Pasted-Good-Keep-Phase-2-NOT-SIGNED-OFF-The-current-report-is-_1790131548508.txt`
- `attached_assets/Pasted-Good-Keep-Phase-2-NOT-SIGNED-OFF-The-current-report-is-_1790132090475.txt`
- `attached_assets/Pasted-Stop-repeating-the-previous-readiness-report-The-report_1790132165724.txt`

### Test scripts and test files inspected

- `package.json`
- `artifacts/api-server/package.json`
- `artifacts/rahal/package.json`
- `artifacts/api-server/src/test/README.md`
- `artifacts/api-server/src/test/phase1-garage-foundation.integration.test.ts`
- `artifacts/api-server/src/test/phase10.integration.test.ts`
- `artifacts/api-server/src/test/phase11.integration.test.ts`
- `artifacts/api-server/src/test/phase12.integration.test.ts`
- `artifacts/api-server/src/test/phase13.integration.test.ts`
- `artifacts/api-server/src/test/phase14.integration.test.ts`
- `artifacts/api-server/src/test/phase15.integration.test.ts`
- `artifacts/api-server/src/test/phase16.integration.test.ts`
- `artifacts/api-server/src/test/phase17.integration.test.ts`
- `artifacts/api-server/src/test/phase18.integration.test.ts`
- `artifacts/api-server/src/lib/*test.ts`
- `artifacts/api-server/src/routes/*test.ts`
- `artifacts/rahal/lib/*test.ts`
- `artifacts/rahal/tests/*test.ts`
- `artifacts/rahal/PHASE17_MOBILE_TESTING.md`
- `scripts/verify-generated.mjs`
- `scripts/verify-migrations.mjs`
