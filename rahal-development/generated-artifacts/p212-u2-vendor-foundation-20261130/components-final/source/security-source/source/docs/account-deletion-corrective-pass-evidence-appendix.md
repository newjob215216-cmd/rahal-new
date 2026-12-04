# Account deletion corrective pass — engineering evidence appendix

## Reading rules and scope

This is a new evidence-only appendix to `docs/account-deletion-corrective-pass.md`. That report has not been edited. Its full contents are returned separately in the accompanying response. This collection did not rerun tests, builds, migrations, smoke servers, cache reconstruction or the earlier integrity writer. No implementation, test, application configuration, migration or reconciliation was changed.

**Important qualifications discovered during collection:**

1. The central test/build/integrity results are retrievable. Their limits and command provenance are documented below; a passing suite is not a real-provider or signed-in-UI qualification.
2. Git currently identifies this checkout as `main`, not as a task-named branch. It contains a corrective commit. The original report's claim that Main/Git were not manually modified is a statement about the previous agent's actions, **not independent proof that the local `main` ref contains no corrective changes or that the platform's Main application was untouched**.
3. A prior completion callback returned `reconcile_in_progress`. Native Git has no active rebase/merge markers. These are different state layers; absence of Git markers does not clear a platform reconciliation guard.
4. Recovery capacity checks exist, but the correction fixture supplies 1,000 purchased slots by default. Capacity-exhaustion behavior was not established by the recovery regression.
5. The SDK, late-reply, cleanup and failure tests have specific remaining windows. In particular, there is no dedicated post-commit status-read failure injection.
6. The manifest's 1,206 protected paths are a subset of a 4,208-path correction baseline. Neither means the entire repository was unchanged.
7. The old compiler cache was overwritten, not moved. Its original bytes are not retained as a recoverable preimage here. A hash difference is evidenced; a full before/after cache-content diff is not.

### Evidence notation

- `E` means the exact repository-relative directory `generated-artifacts/account-deletion-corrections`.
- `P` means the exact repository-relative directory `generated-artifacts/account-deletion-review`.
- `T` below abbreviates `artifacts/api-server/src/test/accountDeletionCorrections.integration.test.ts` only for citations; inventory paths are explicit.
- **Raw evidence**: retained logs, exit files, manifests, screenshot and Git objects.
- **Source evidence**: current implementation/test definitions. A test name read from source is not itself a per-case runner event.
- **Conclusion**: a verdict bounded by the raw and source evidence.

The default Vitest reporter retained suite aggregates, not a complete verbose per-case/JUnit event stream. The names below are extracted from the corresponding source, including expansion of parameterized cases. Their run status is supported by the matching all-pass file aggregates; there is no claim of a separately retained individual event for every name.

## A. Change inventory

### A1. Inventory provenance and completeness

`E/integrity.json` is incorporated as the original pass's exact path/hash/size inventory, specifically its `changed`, `extraDeliverables`, `generatedFiles`, `protectedFiles` and `missing` members. Its records were checked against retrievable files with a **new read-only in-memory hash comparison**; the existing writer `E/integrity.cjs` was not rerun.

Current retrievable, attributable footprint:

- 29 tracked file changes in `git diff HEAD^ HEAD --name-status`: 25 modified, four added, no deleted or renamed tracked paths.
- One additional project-memory edit, outside that tracked commit inventory.
- One overwritten older compiler cache.
- 109 files under `E`: 108 individually enumerated in the original manifest's `generatedFiles`, plus the manifest itself.
- 103 current API build files under `artifacts/api-server/dist`, listed in A4. These were omitted from the original generated-file manifest.
- Total: **243 retrievable attributable paths**, counting each once. This appendix is an additional reporting-only file, not a corrective implementation change.

This is not a filesystem-wide write audit. Deleted disposable clusters/databases, transient Metro/Vite caches, temporary shell output and incidental package caches have no complete retained per-invocation inventory. Individual API `dist` preimages were not baselined; current presence plus the build script/log establishes current generated output, not its prior bytes.

### A2. Source, test, migration and documentation records

Authorization labels: **A/B/C/D/E** refer to the corresponding corrections in the BUILD brief; **F** is its focused validation/reporting requirement; **ancillary** is an agent-process addition rather than a requested product feature. “Within scope” is a mapping to the brief, not an independent approval of every implementation choice.

| Exact repository-relative path | Type/class | Relevant symbols and purpose | Authorization/deviation |
|---|---|---|---|
| `artifacts/api-server/src/lib/accountDeletion.ts` | Modified production | `acceptDeletion`, `resumeDeletion`, `deletionStatus`, `ownerLock`: ordering, savepoint, aggregate status, candidate accounting, recovery list | B/D/E and status safeguards; within bounded intent |
| `artifacts/api-server/src/lib/accountDeletionIdentity.ts` | Modified production | `freshDeletionSession`: exact finite two-value tuple and session-ID guard | Additional freshness safeguard; not tenant qualification |
| `artifacts/api-server/src/lib/accountDeletionState.ts` | Added production | `hasDeletionRequest`, `assertDeletionWriteAllowed`, `lockDeletionOwner`, `startAccountDispatch`, `accountFetch` | B/C; shared existing lock, not a reservation table |
| `artifacts/api-server/src/lib/aiCredits.ts` | Modified production | `ensureCreditAccount`, `commitCredits`: protected setup/commit; refund paths retained | B/C; replay text disposition intentionally not implemented |
| `artifacts/api-server/src/lib/aiGrounding.ts` | Modified production | `AIProvider.generateGroundedAnswer` optional dispatch callback | C; interface change, not a scoring/prompt redesign |
| `artifacts/api-server/src/lib/garageAccess.ts` | Modified production | `lockGarageOwner(..., protectedWrite=false)` | B; default avoids blanket recovery/read blocking |
| `artifacts/api-server/src/lib/openAiProvider.ts` | Modified production | `OpenAIProvider.generateGroundedAnswer`: guarded SDK fetch, `maxRetries: 0` | C; actual adapter transport boundary |
| `artifacts/api-server/src/middlewares/accountDeletion.ts` | Modified production | `accountDeletionBoundary`: normalized classifications and explicit restore exception | A/E; conservative family-level read blocking disclosed |
| `artifacts/api-server/src/routes/account.ts` | Modified production | Username and migration transaction deletion checks | B; existing transaction boundaries |
| `artifacts/api-server/src/routes/ai.ts` | Modified production | Conversation creation, message/final persistence, `answerQuestion`, weather/provider dispatch | B/C; targeted conversational race coverage |
| `artifacts/api-server/src/routes/aiMedia.ts` | Modified production | Non-scanner vision/transcription OpenAI fetch options | C; no purpose-specific Scanner authorization replacement |
| `artifacts/api-server/src/routes/components.ts` | Modified production | Protected `lockOwnedBike` | B-related garage writer; individual race not tested here |
| `artifacts/api-server/src/routes/garage.ts` | Modified production | Protected `lockSyncOwner`; POST restore explicit pending-deletion recovery | B/E; original ownership/capacity/revision checks reused |
| `artifacts/api-server/src/routes/history.ts` | Modified production | Manual-event transaction's protected locker | B-related writer; individual race not tested here |
| `artifacts/api-server/src/routes/maintenance.ts` | Modified production | Existing route locker protected | B-related writer; no maintenance formula modification |
| `artifacts/api-server/src/routes/map.ts` | Modified production | Request-scoped authenticated `createMapProvider(accountFetch(...))` | C; anonymous behavior not redesigned |
| `artifacts/api-server/src/routes/passport.ts` | Modified production | Owner preview/share transaction guards | B-related writer; broader owner-call-site surface than directly raced routes |
| `artifacts/api-server/src/routes/ride.ts` | Modified production | Protected non-probe ride transaction | B-related writer; no odometer authority redesign |
| `artifacts/api-server/src/routes/saleListing.ts` | Modified production | Owner create/update/transition transaction guards | B-related writer; individual races not tested here |
| `artifacts/api-server/src/routes/storage.ts` | Modified production | Generic request-url/completion guards; deletion 423 handling | B; ticket issuance race tested, completion race not separately injected |
| `artifacts/api-server/src/routes/sync.ts` | Modified production | Final `/sync/mutate` and `/sync/clear` owner-locked checks | B and real-route safeguard; mutate race tested |
| `artifacts/api-server/src/test/accountDeletion.integration.test.ts` | Modified test | Nonexistent `/sync/push` replaced with `/sync/mutate` | F; mounted-route coverage corrected |
| `artifacts/api-server/src/test/accountDeletionCorrections.integration.test.ts` | Added test | Thirteen correction tests; real database barriers and fake transports | F |
| `artifacts/rahal/app/account.tsx` | Modified production UI | Deletion-panel explicit localized restore action | E; authenticated UX not verified |
| `artifacts/rahal/lib/accountDeletion.ts` | Modified production client | Recovery status type and `recoverDeletionMotorcycle` | E |
| `docs/account-deletion-corrective-pass.md` | Added documentation | Original corrective report; unchanged by this collection | F |
| `lib/api-spec/openapi.yaml` | Modified application contract | Restore flag, 423 and recovery metadata | E/F; generated client regeneration not claimed |
| `lib/db/migrations/0067_deletion_cleanup_candidates.sql` | Added production migration | Candidate set and existing-link backfill | D; additive accounting, not a classification ledger |
| `lib/db/migrations/meta/_journal.json` | Modified migration configuration | Register migration 0067 | D |
| `.agents/memory/api-scoped-typecheck.md` | Modified agent documentation | Explain incremental-cache side effects and separate cache paths | Ancillary process note; not a requested product change |
| `generated-artifacts/account-deletion/api-scope.tsbuildinfo` | Overwritten generated cache | Initial reused scoped config wrote an older cache | Incidental deviation, not an authorized corrective feature; disclosed, not restored |

No tracked deletion or rename is shown in the corrective commit. API build output was nevertheless removed/rebuilt as part of the authorized build: `artifacts/api-server/build.mjs:14–15` removes `dist` recursively before generating output. This is different from deleting tracked source.

### A3. Per-file generated/evidence inventory

The exact full-path rows for all 108 originally inventoried generated files are retained in **`generated-artifacts/account-deletion-corrections/integrity.json`, member `generatedFiles`**. This machine-readable path table is a deliverable component of this appendix, not an assertion that those files are source. The 109th file is `generated-artifacts/account-deletion-corrections/integrity.json` itself, excluded from its own hash recursion.

For **each** full-path record in that member, the following most-specific rules supply its change type, purpose, relevant producer, class, authorization and deviation:

| Matching record(s) | Type, purpose, relevant producer | Class / authorization / deviation |
|---|---|---|
| `api-auth-boundary.jpg` | Added browser capture of disposable API's unauthenticated boundary | Evidence / F / not a UI test |
| `baseline.json` | Added pre-edit named-path hash map | Evidence / F / timing provenance is report plus consistency checks, not signed attestation |
| `integrity.cjs`, `integrity.json` | Added comparison/reporting writer and its retained output | Evidence tooling and evidence / F / not rerun in this collection |
| `lock-callers.txt` | Added discovery output for owner-lock call sites | Evidence / B/F / not a test result |
| `tsconfig-api.json` | Added external scoped compiler config, including app and correction tests | Validation configuration / F / not application configuration |
| `api-corrections.tsbuildinfo` | Added and regenerated incremental cache for this pass | Generated output / F / only latest bytes retained |
| `api-types.log`, `api-types.exit`, `api-types-final.log`, `api-types-final.exit`, `types-first.log`, `types-first.exit` | Added compiler output/exit records | Evidence / F / empty successful logs do not independently record argv |
| `mobile-types.log`, `mobile-types.exit`, `mobile-types-final.log`, `mobile-types-final.exit` | Added mobile compiler output/exit records | Evidence / F / no `mobile-final.tsbuildinfo` file exists |
| `api-build.log`, `api-build.exit`, `mobile-build.log`, `mobile-build.exit` | Added build/export output and terminal exit records | Evidence / F |
| Every full-path record inside `mobile-web/` ending in `.ttf`, `.png`, `.jpg`, `.ico` | Added copied font/image asset from Expo export; exact source association is present in each full path or asset name | Generated build output / F / not newly designed UI/assets |
| The exact `mobile-web/_expo/static/css/...css` record | Added bundled web CSS | Generated output / Expo export / F |
| The exact two `mobile-web/_expo/static/js/web/...js` records | Added main/Clipboard web JavaScript bundles | Generated output / Expo export / F / build, not runtime qualification |
| `mobile-web/index.html`, `mobile-web/metadata.json` | Added Expo web entry/metadata | Generated output / Expo export / F |
| `pg-first.command`, `pg-first.log`, `pg-first.exit` | Added first two-suite run records; one failed fixture | Evidence / F / not counted as final pass |
| `pg-second.log`, `pg-second.exit` | Added earlier two-suite 14-pass records | Evidence / F / earlier correction revision |
| `pg-third.command`, `pg-third.log`, `pg-third.exit` | Added earlier four-suite 48-pass records | Evidence / F / not added to final counts |
| `pg-combined.log`, `pg-combined.exit` | Added five-suite run with one failed image-column fixture | Evidence / F / not final success |
| `pg-final.log` | Added empty file from a failed launcher attempt | Evidence / F / no runner outcome or exit file, not a passing run |
| `pg-verified.log`, `pg-verified.exit` | Added final five-suite 50-pass output/exit | Evidence / F |
| `pg-retention.log`, `pg-retention.exit` | Added separate 3-pass/23-skip targeted output/exit | Evidence / F |
| `restore-cache.cjs` | Added virtual pre-edit compiler-host reconstruction attempt | Evidence tooling / ancillary recovery of incidental cache change / not rerun |
| `reconstructed-cache.tsbuildinfo`, `cache-restoration.json` | Added reconstruction candidate and final nonmatching result | Evidence/generated cache / not original preimage; final candidate overwrote earlier same-pass candidate bytes |
| `smoke.ts`, `smoke.sh` | Added disposable test-app server/cluster launcher | Test tooling / F / not deployed application configuration |
| `smoke.log` | Added failed first launcher output, missing `tsx` | Evidence / F / terminal code 254 comes from prior execution observation, not an existing `.exit` file |
| `smoke-second.log` | Added corrected launch/migration/authentication HTTP output | Evidence / F / intentionally stopped, no successful terminal exit record |

All listed records were retrievable and matched their manifest hashes at collection. This table is exhaustive over the manifest's file types/suffixes; no generic `*.log` wildcard is used to assert unobserved results. Existing review/probe records in `P` were inherited evidence, **not newly generated corrective tests**. Their comparison rows are in `protectedFiles`, not counted among the 109 new generated files.

### A4. Additional exact API build-output paths

Each line below is an individual generated/rebuilt file. All are **generated production build output**, authorized by F, produced by `artifacts/api-server/build.mjs`; none is a new source implementation. `.map` files are source maps; `index.mjs` is the API bundle; the three `lib/*.mjs` bundles are the existing catalog/import/provision entry points; Pino/thread-stream files are bundled logging workers. Every `migrations/` entry is a copied runtime migration/metadata file, not evidence that the migration ran against production. Individual pre-build `dist` hashes were not retained.

```text
artifacts/api-server/dist/index.mjs
artifacts/api-server/dist/index.mjs.map
artifacts/api-server/dist/lib/catalogQuality.mjs
artifacts/api-server/dist/lib/catalogQuality.mjs.map
artifacts/api-server/dist/lib/provisionAdmin.mjs
artifacts/api-server/dist/lib/provisionAdmin.mjs.map
artifacts/api-server/dist/lib/vpicCatalogImporter.mjs
artifacts/api-server/dist/lib/vpicCatalogImporter.mjs.map
artifacts/api-server/dist/pino-file.mjs
artifacts/api-server/dist/pino-file.mjs.map
artifacts/api-server/dist/pino-pretty.mjs
artifacts/api-server/dist/pino-pretty.mjs.map
artifacts/api-server/dist/pino-worker.mjs
artifacts/api-server/dist/pino-worker.mjs.map
artifacts/api-server/dist/thread-stream-worker.mjs
artifacts/api-server/dist/thread-stream-worker.mjs.map
artifacts/api-server/dist/migrations/0000_baseline.sql
artifacts/api-server/dist/migrations/0001_sync_foundation.sql
artifacts/api-server/dist/migrations/0002_motorcycle_identity.sql
artifacts/api-server/dist/migrations/0003_identity_reservations.sql
artifacts/api-server/dist/migrations/0004_slow_patriot.sql
artifacts/api-server/dist/migrations/0005_cuddly_boom_boom.sql
artifacts/api-server/dist/migrations/0006_handy_nomad.sql
artifacts/api-server/dist/migrations/0007_wild_apocalypse.sql
artifacts/api-server/dist/migrations/0008_clammy_silver_samurai.sql
artifacts/api-server/dist/migrations/0009_flat_squirrel_girl.sql
artifacts/api-server/dist/migrations/0010_shiny_naoko.sql
artifacts/api-server/dist/migrations/0011_omniscient_vance_astro.sql
artifacts/api-server/dist/migrations/0012_phase9_health_snapshots.sql
artifacts/api-server/dist/migrations/0013_chilly_sheva_callister.sql
artifacts/api-server/dist/migrations/0014_third_reavers.sql
artifacts/api-server/dist/migrations/0015_compat_health_snapshot_ownership.sql
artifacts/api-server/dist/migrations/0016_phase12_workshop_network.sql
artifacts/api-server/dist/migrations/0017_phase12_hardening.sql
artifacts/api-server/dist/migrations/0018_phase14_billing.sql
artifacts/api-server/dist/migrations/0019_phase15_ai_credits_media.sql
artifacts/api-server/dist/migrations/0020_phase15_general_knowledge.sql
artifacts/api-server/dist/migrations/0021_phase16_api_rate_limits.sql
artifacts/api-server/dist/migrations/0022_phase18_admin.sql
artifacts/api-server/dist/migrations/0023_motorcycle_knowledge_library.sql
artifacts/api-server/dist/migrations/0024_catalog_provenance.sql
artifacts/api-server/dist/migrations/0025_motorcycle_identity_repair.sql
artifacts/api-server/dist/migrations/0026_motorcycle_deletion_retention.sql
artifacts/api-server/dist/migrations/0027_catalog_import_checkpoints.sql
artifacts/api-server/dist/migrations/0028_exact_knowledge_identity.sql
artifacts/api-server/dist/migrations/0029_canonical_fact_evidence.sql
artifacts/api-server/dist/migrations/0030_silver_gold_credit_cycles.sql
artifacts/api-server/dist/migrations/0031_passport_public_share_id.sql
artifacts/api-server/dist/migrations/0032_production_billing_entitlements.sql
artifacts/api-server/dist/migrations/0033_simplify_add_motorcycle.sql
artifacts/api-server/dist/migrations/0034_curated_motorcycle_catalog.sql
artifacts/api-server/dist/migrations/0035_clean_global_motorcycle_catalog.sql
artifacts/api-server/dist/migrations/0036_authorized_health_snapshot_purge.sql
artifacts/api-server/dist/migrations/0037_expanded_motorcycle_catalog.sql
artifacts/api-server/dist/migrations/0038_motorcycle_catalog_requests.sql
artifacts/api-server/dist/migrations/0039_phase2_credit_maintenance_foundation.sql
artifacts/api-server/dist/migrations/0040_phase2_receipt_proposals.sql
artifacts/api-server/dist/migrations/0041_phase22_vision_messages.sql
artifacts/api-server/dist/migrations/0042_phase22_remove_unused_vision_attachment_columns.sql
artifacts/api-server/dist/migrations/0043_ai_media_cleanup_reconciliation.sql
artifacts/api-server/dist/migrations/0044_phase23_image_credit_costs.sql
artifacts/api-server/dist/migrations/0045_ai_conversation_titles.sql
artifacts/api-server/dist/migrations/0046_development_mock_credit_cap.sql
artifacts/api-server/dist/migrations/0047_phase1_garage_data_foundation.sql
artifacts/api-server/dist/migrations/0048_private_object_cleanup_jobs.sql
artifacts/api-server/dist/migrations/0049_golden_roads.sql
artifacts/api-server/dist/migrations/0050_golden_roads_hardening.sql
artifacts/api-server/dist/migrations/0051_golden_road_region_codes.sql
artifacts/api-server/dist/migrations/0052_public_usernames.sql
artifacts/api-server/dist/migrations/0053_ride_state_machine.sql
artifacts/api-server/dist/migrations/0054_ride_distance_precision.sql
artifacts/api-server/dist/migrations/0055_ride_trash_retention.sql
artifacts/api-server/dist/migrations/0056_offline_saved_ride_deletion_events.sql
artifacts/api-server/dist/migrations/0057_component_lifecycle.sql
artifacts/api-server/dist/migrations/0058_component_lifecycle_hardening.sql
artifacts/api-server/dist/migrations/0059_component_profile_override_scope_fix.sql
artifacts/api-server/dist/migrations/0060_component_override_layers_and_transfer_privacy.sql
artifacts/api-server/dist/migrations/0061_component_transfer_free_text_redaction.sql
artifacts/api-server/dist/migrations/0062_component_historical_profile_lifecycle.sql
artifacts/api-server/dist/migrations/0063_credit_retained_value.sql
artifacts/api-server/dist/migrations/0064_scanner_consent.sql
artifacts/api-server/dist/migrations/0065_scanner_upload_acceptance.sql
artifacts/api-server/dist/migrations/0066_account_deletion_lifecycle.sql
artifacts/api-server/dist/migrations/0067_deletion_cleanup_candidates.sql
artifacts/api-server/dist/migrations/meta/0000_snapshot.json
artifacts/api-server/dist/migrations/meta/0001_snapshot.json
artifacts/api-server/dist/migrations/meta/0002_snapshot.json
artifacts/api-server/dist/migrations/meta/0003_snapshot.json
artifacts/api-server/dist/migrations/meta/0004_snapshot.json
artifacts/api-server/dist/migrations/meta/0005_snapshot.json
artifacts/api-server/dist/migrations/meta/0006_snapshot.json
artifacts/api-server/dist/migrations/meta/0007_snapshot.json
artifacts/api-server/dist/migrations/meta/0008_snapshot.json
artifacts/api-server/dist/migrations/meta/0009_snapshot.json
artifacts/api-server/dist/migrations/meta/0010_snapshot.json
artifacts/api-server/dist/migrations/meta/0011_snapshot.json
artifacts/api-server/dist/migrations/meta/0012_snapshot.json
artifacts/api-server/dist/migrations/meta/0013_snapshot.json
artifacts/api-server/dist/migrations/meta/0014_snapshot.json
artifacts/api-server/dist/migrations/meta/0015_snapshot.json
artifacts/api-server/dist/migrations/meta/0016_snapshot.json
artifacts/api-server/dist/migrations/meta/0017_snapshot.json
artifacts/api-server/dist/migrations/meta/_journal.json
```

### A5. Overwritten compiler-cache evidence

Previous path and current path are identical: **`generated-artifacts/account-deletion/api-scope.tsbuildinfo`**. No rename or relocation occurred.

- Pre-edit SHA-256: `faacc19af9165e622dc3c3990dc09e6396719b751415e4dd65cf8790606d0a52`.
- Current SHA-256: `a559f21d1bbeb6d399e1f3d5439386038190e66e4ad4a6c42707334970e4bedd`.
- Sources: correction baseline and the cache's `changed` record in `E/integrity.json`; the read-only collection comparison confirmed the current bytes still match the recorded post-edit hash.
- Cause asserted in original report: initial `tsc --noEmit` reused `generated-artifacts/account-deletion/tsconfig-api-scope.json`.
- New pass cache: `generated-artifacts/account-deletion-corrections/api-corrections.tsbuildinfo`.
- Reconstruction candidate: `generated-artifacts/account-deletion-corrections/reconstructed-cache.tsbuildinfo`.
- Final attempt result: `generated-artifacts/account-deletion-corrections/cache-restoration.json` contains `{"matches":false,"diagnostics":0}`.
- Current reconstruction script uses TypeScript 6.0.3; the overwritten cache reports TypeScript 5.9.3. The original before-cache bytes and every earlier attempt's candidate are not independently retrievable. The last reconstruction overwrote its earlier same-pass candidate/result; this is not preservation of all attempt preimages.
- The mobile command's requested `mobile-final.tsbuildinfo` **does not exist**. A command-line cache option is not proof of an emitted file.

Earlier review/probe logs still match the correction baseline. No original before-cache was guessed or reinstated, and no reconstruction was run during this evidence task.

## B. Exact test evidence

### B1. Final five-suite command and working directories

Command recorded in the unchanged report §4:

```sh
CLERK_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1 bash scripts/test-scanner-consent-local.sh \
  src/test/accountDeletionCorrections.integration.test.ts \
  src/test/accountDeletion.integration.test.ts \
  src/test/ownership-transfer-privacy.integration.test.ts \
  src/test/scannerConsent.integration.test.ts \
  src/test/scannerUpload.integration.test.ts
```

Launch directory: `/home/runner/workspace`. The runner changes to the repository root and invokes:

```sh
pnpm --filter @workspace/api-server exec vitest run --no-cache \
  --testTimeout=30000 --hookTimeout=120000 \
  src/test/accountDeletionCorrections.integration.test.ts \
  src/test/accountDeletion.integration.test.ts \
  src/test/ownership-transfer-privacy.integration.test.ts \
  src/test/scannerConsent.integration.test.ts \
  src/test/scannerUpload.integration.test.ts
```

Vitest's actual package working directory is `/home/runner/workspace/artifacts/api-server`, explicitly printed in `E/pg-verified.log:2`. All five file results belong to this **one execution**, exit **0** in `E/pg-verified.exit`. There was no separate final command for each file. A standalone `pg-verified.command` file does not exist; exact argv provenance is the original report plus runner source, not a captured process-argv audit.

| Exact suite file | Passed | Failed | Skipped | Raw aggregate location |
|---|---:|---:|---:|---|
| `artifacts/api-server/src/test/accountDeletionCorrections.integration.test.ts` | 13 | 0 | 0 | `E/pg-verified.log:2106` |
| `artifacts/api-server/src/test/accountDeletion.integration.test.ts` | 5 | 0 | 0 | `E/pg-verified.log:2672` |
| `artifacts/api-server/src/test/ownership-transfer-privacy.integration.test.ts` | 1 | 0 | 0 | `E/pg-verified.log:2331` |
| `artifacts/api-server/src/test/scannerConsent.integration.test.ts` | 15 | 0 | 0 | `E/pg-verified.log:1985` |
| `artifacts/api-server/src/test/scannerUpload.integration.test.ts` | 16 | 0 | 0 | `E/pg-verified.log:2673` |
| **Single-command total** | **50** | **0** | **0** | `E/pg-verified.log:2676–2679` |

Retained raw summary:

```text
 Test Files  5 passed (5)
      Tests  50 passed (50)
   Start at  18:31:34
   Duration  37.32s (transform 1.48s, setup 0ms, collect 3.38s, tests 55.41s, environment 1ms, prepare 372ms)
```

Toolchain recorded by the original pass: Node v22.23.4, pnpm 10.26.1, Vitest 3.2.7, PostgreSQL 16.10. The Vitest version is directly in the raw runner header. Not every other version has a dedicated retained `.version` file; those version statements also rely on the original execution observations/report.

All suites used real disposable PostgreSQL through `scripts/test-scanner-consent-local.sh:8–26` and `phase1Harness.ts:createPhase1Database`. The runner creates an isolated socket cluster and unsets ambient external database/OpenAI targets. Fixtures create random named databases, migrate them and destroy them afterward. Authentication uses test-scoped identity headers. Scanner suites use fake extraction/storage operations; correction tests mock deletion freshness, knowledge retrieval, AI provider methods and generic ticket creation, and instantiate a genuine SDK with a synthetic key/origin plus intercepted fetch. Real Clerk tenant behavior and physical external storage deletion are not tested.

The Scanner/lifecycle/privacy test definitions partly predate this pass, but their **50-suite execution is from this correction pass**, not an inherited earlier execution result.

### B2. Exact test names

#### Correction suite — 13 executed cases

Source `T:70–355`:

1. `matches actual case/trailing/query route forms, blocks effectful GETs, preserves pure status and pull reads`
2. `serializes deletion acceptance against an already-admitted conversation through the real route`
3. `serializes deletion acceptance against an already-admitted upload through the real route`
4. `serializes deletion acceptance against an already-admitted sync through the real route`
5. `denies conversational provider invocation after paused retrieval and deletion acknowledgement`
6. `a transport started before acceptance does not hold the lock for its response or imply recall`
7. `the production adapter fences the genuine SDK's fetch after async preparation`
8. `an actual chat request already dispatched before acceptance cannot save a late reply`
9. `accounts for invalid/missing/scoped/pending/terminal/success cleanup receipts exactly`
10. `invalid and wrong-owner candidates remain blocked even if claim metadata later disappears`
11. `an existing live reference prevents worker deletion and category completion`
12. `explicit recovery restores only a pending current owner's recoverable trashed bike and never transfers ownership`
13. `serializes failed processing and a retry; single-statement status and duplicate acceptance remain nonterminal`

Cases 2–4 expand the `kind` loop at lines 87–125. They are three cases, not one additional case plus three.

#### Original lifecycle suite — 5 cases, rerun here

Source `artifacts/api-server/src/test/accountDeletion.integration.test.ts:43–148`:

1. `requires real authenticated identity, a final typed/versioned confirmation and recent first-factor verification`
2. `accepts once, blocks new optional processing and offline writes, reports current ownership without removing bikes`
3. `historical ownership is not current ownership; shared history and personal data remain explicit blockers`
4. `schedules expired unused private objects, waits for provider evidence, then reconciles cleanup idempotently`
5. `processing failure after durable acceptance is FAILED and safely resumable without erasing audit or pretending Clerk succeeded`

The first name is the existing test's name, not a claim that its mocks constitute real-Clerk verification.

#### Ownership privacy suite — 1 case, rerun here

Source `artifacts/api-server/src/test/ownership-transfer-privacy.integration.test.ts:96`:

- `retains mechanical facts while excluding previous-owner private data from all recipient views`

#### Scanner consent suite — 15 cases, rerun here

Source `artifacts/api-server/src/test/scannerConsent.integration.test.ts:82–268`:

1. `missing consent is ABSENT and blocks direct HTTP and upload admission; forged true grants nothing`
2. `explicit refusal persists; repeated or forged requests cannot dispatch`
3. `read/dismiss is not a decision, and unauthenticated or forged-purpose decisions cannot grant`
4. `valid grant dispatches receipt extraction once, not for another account`
5. `withdrawal persists with prior evidence intact and blocks repeated subsequent requests`
6. `the downstream duplicate image handler also fails closed if mounted independently`
7. `old or superseded disclosure fails closed and cannot be granted through HTTP`
8. `withdrawal between reservation/storage read and dispatch is rechecked`
9. `garage/ownership/authority failures still block a granted caller`
10. `invalid media and exhausted credits cannot invoke the provider even after a grant`
11. `provider failure never echoes protected payload or arbitrary provider errors`
12. `a concurrent withdrawal waits for admitted work, then excludes subsequent dispatch`
13. `concurrent decisions serialize; a later explicit grant is new authority, not a retry`
14. `unrelated core reads and generic uploads remain usable after refusal`
15. `this single purpose cannot persist training or other-AI authorization`

#### Scanner upload suite — 16 cases, rerun here

Source `artifacts/api-server/src/test/scannerUpload.integration.test.ts:77–200`:

1. `ABSENT consent rejects forged direct acceptance before provider writes`
2. `DENIED consent rejects forged direct acceptance before provider writes`
3. `WITHDRAWN consent rejects forged direct acceptance before provider writes`
4. `OLD consent rejects forged direct acceptance before provider writes`
5. `issues no signed capability, accepts exactly once and independently dispatches AI`
6. `a foreign account, unauthenticated caller and malformed claim cannot accept`
7. `rejects EXPIRED claims and never finalizes them again`
8. `rejects COMPLETED claims and never finalizes them again`
9. `rejects REJECTED claims and never finalizes them again`
10. `rejects CONSUMED claims and never finalizes them again`
11. `rejects wrong MIME, too many bytes, wrong size and malformed images without writes`
12. `generic/legacy tickets cannot become scanner authority; unrelated generic issuance is unchanged`
13. `withdrawal waits for admitted upload; after acknowledgement neither old nor new claims accept`
14. `provider failure after a partial write leaves terminal claim and durable cleanup, not a retry`
15. `client cancellation during a partial body cannot finalize or reuse the claim`
16. `the absolute deadline cancels provider work before the lock is released`

Cases 1–4 and 7–10 are expanded `it.each` cases, not additional tests beyond the 16-file aggregate. The default reporter individually printed the longer deadline test; it did not print all 16 per-case events.

### B3. Three separately targeted regressions

Exact command, from unchanged report §4:

```sh
CLERK_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1 bash scripts/test-scanner-consent-local.sh \
  src/test/phase1.integration.test.ts \
  -t 'covers the real PostgreSQL ownership transfer lifecycle and retention guard|retains immutable source history|replays a reloaded offline outbox'
```

Root launch and package working directories are the same as B1. The runner invokes the same Vitest flags and forwards the file and `-t` expression. One command selects these three source names:

| Exact name | Source location | Result attribution |
|---|---|---|
| `replays a reloaded offline outbox against the real API without duplicates, including delete` | `artifacts/api-server/src/test/phase1.integration.test.ts:593` | One of the selected 3 passing cases |
| `covers the real PostgreSQL ownership transfer lifecycle and retention guard` | Same file, line 721 | One of the selected 3 passing cases |
| `retains immutable source history and exposes lifecycle, citation, fact, conflict, and provenance reads` | Same file, line 943 | One of the selected 3 passing cases |

All use the existing real PostgreSQL fixture and test authentication; no live Clerk/provider qualification is implied. Retained output `E/pg-retention.log:16–21`:

```text
 ✓ src/test/phase1.integration.test.ts (26 tests | 23 skipped) 4529ms
 Test Files  1 passed (1)
      Tests  3 passed | 23 skipped (26)
   Start at  18:32:13
   Duration  5.19s (transform 1.16s, setup 0ms, collect 454ms, tests 4.53s, environment 0ms, prepare 52ms)
```

`E/pg-retention.exit` is **0**. No standalone `pg-retention.command` exists. The three case names are source/selector mapping, not separate raw per-case event lines.

**Reconciliation:** `13 + 5 + 1 + 15 + 16 = 50` in the final five-suite command. The three Phase 1 cases are not in those five files, so they do not overlap that 50. Across two disjoint commands there are 53 passed cases, but there was **no single 53-test run**. Earlier 14-, 48- and failed 14-/50-case attempts are not added to these totals.

### B4. Earlier execution evidence, not final regressions

| Record in E | Observed disposition | Use |
|---|---|---|
| `pg-first.log`, `.exit`, `.command` | 13 passed, 1 failed; missing `clearEpoch` prevented intended sync lock schedule | Failed fixture history, not proof of correction |
| `pg-second.log`, `.exit` | 14 passed in earlier two-file scope | Earlier revision only |
| `pg-third.log`, `.exit`, `.command` | 48 passed in earlier four-file scope | Earlier revision only |
| `pg-combined.log`, `.exit` | 49 passed, 1 failed; new fixture used nonexistent motorcycle `photo_url` | Fixture corrected to `image_url`; worker not changed |
| `pg-final.log` | Empty; no terminal runner/exit file | No usable passing evidence |
| `P/probe-run2.log`, `.exit` | Prior independent seven-probe execution | Reproduction evidence; assertions intentionally demonstrated defects |
| `P/conversation-race.log`, `.exit` | Prior one-case conversation reproduction, seven skipped | Inherited reproduction, not a regression against corrected code |

The default-reporter aggregates and terminal exit files are retained. Missing verbose traces are not reconstructed as if executed.

## C. Adversarial defect-by-defect verification

### C1. Case variants — FIXED AND TESTED

Original: `P/probe.test.ts:89–99` asserted lower-case 423 but upper-case 200 and fake provider invocation. Its successful probe execution therefore proved a bypass, not a fix.

Current fix: `artifacts/api-server/src/middlewares/accountDeletion.ts:8–34`, mounted at `artifacts/api-server/src/app.ts:226` before the API router at line 230. Lowercase/trailing-slash normalization is classification only; the actual resource ID is not rewritten. Optional families are checked for GET/HEAD too.

Regression: T's `matches actual case/trailing/query route forms...` at 70–85 checks `/api/map/search?q=test`, `/api/MAP/search/?q=test`, mixed-case routing, HEAD, query and trailing-slash forms for 423; status/pull remain 200. Evidence: `E/pg-verified.log:2106` and exit 0. The test does not separately count map-provider calls, but the required HTTP denial is asserted on the mounted app.

Gap: family-level blocking is conservative; no exhaustive matrix of every mounted alias, pure GET, OPTIONS or encoding form was retained.

### C2. Admitted conversation and upload writes — FIXED AND TESTED

Original: `P/probe.test.ts:139–173` demonstrated late ticket/claim creation; `P/conversation-race.log` documented a late conversation invalidating a completed category.

Fix: owner-lock checks in `routes/ai.ts:697–701,845–847,973–977` and `routes/storage.ts:17–85`; acceptance/processing use the same owner boundary before account/request locks, `lib/accountDeletion.ts:37–64`. `lockGarageOwner` provides the optional protected-write mode.

Regression: T's three `serializes deletion acceptance...` cases at 87–124, including conversation and upload, use real HTTP and database locks. Acceptance is queued before the writer; both are observed waiting. Assertions: 202 acceptance, failed writer, zero signer calls, no conversations or claims, completed conversation category. Raw aggregate: `E/pg-verified.log:2106`.

Gap: writer-first scheduling, generic upload completion, other protected route families, lock timeout/commit-loss/multi-process variants are not directly raced here. The writer assertion accepts any HTTP status >=400, not exclusively 423.

### C3. AI after async retrieval — FIXED AND TESTED

Original: `P/probe.test.ts:101–136` retained history and deliberately asserted provider invocation after deletion acknowledgement.

Fix: `routes/ai.ts:809–811,855–896` fences after history/retrieval preparation; final message/reply writes recheck. `lib/accountDeletionState.ts:23–36` fences transport invocation. `lib/openAiProvider.ts:18–34` places the SDK's actual fetch behind this boundary and sets retries to zero.

Regressions: T at 126–148 (late retrieval, 423 and provider call count zero); 165–199 (genuine SDK, intercepted fetch, zero native transmissions and one permission check); 150–164 and 201–224 (dispatch begun earlier, acceptance does not wait, late reply cannot persist). Same retained final correction-suite aggregate/exit.

Gap: this proves logical fetch invocation ordering with installed SDK and fake transports, not physical wire-byte timing or real-provider deletion. Future/custom adapters must honor the actual transport callback, not just the high-level wrapper.

### C4. Disappearing cleanup candidates — FIXED AND TESTED

Original: `P/probe.test.ts:174–200` deliberately asserted invalid references could yield `COMPLETED` with zero evidence.

Fix: `lib/db/migrations/0067_deletion_cleanup_candidates.sql:1–12` and `lib/accountDeletion.ts:85–125`. Candidate paths survive claim deletion; invalid/unlinked/wrong-scope/terminal/malformed-success cases block. Metadata deletion requires a scoped completed job with timestamp and a valid path.

Regressions: T at 226–264, 266–280 and 282–296. Missing-job trigger, completed-without-timestamp, terminal/pending/success cases, wrong-owner job, lost metadata and live image reference are asserted. `E/pg-verified.log:2106`, exit 0.

Gap: storage removal is fake. There is no concurrent re-reference/provider-removal race test, comprehensive historical backfill qualification or policy for manually resolving invalid candidates.

### C5. Explicit trash recovery — FIXED BUT INSUFFICIENTLY TESTED

Fix: `routes/garage.ts:754–790`, `middlewares/accountDeletion.ts:14–16`, `lib/accountDeletion.ts:21–23`, client/UI records in A2. Scope is POST restore, pending request, authenticated current owner, actual trash, correct revision, unexpired purge window, existing capacity logic, existing sync/audit.

Regression: T at 298–326 tests current/historical/non-owner/unrelated-owner cases, omitted flag, no pending request, general PUT bypass, stale revision, expiry, already-restored behavior and successful existing transfer credential issuance. Owner remains the same and the unrelated bike stays trashed.

**Why not fully tested:** `createPhase1Database()` is called without `enforceBillingCapacity:true`. `phase1Harness.ts:100–115` injects 1,000 purchased garage slots. Thus code reuse of `assertGarageCapacity` is evidenced, but real exhausted-capacity and subscription combinations are not tested here. Signed-in UI and complete subsequent transfer confirmation are not established by this recovery case.

### C6. Failure/retry/status — split verdict

**Stale FAILED overwrite and mixed row generations: FIXED AND TESTED for the retained schedule.**

Current `lib/accountDeletion.ts:56–64,146–155` keeps owner/account/request locks while rolling back to a savepoint and recording FAILED. `deletionStatus:14–28` uses one aggregate SQL statement. T at 328–350 uses a real trigger/sequence to fail exactly one deletion and concurrent `Promise.all` retries. Final assertions require BLOCKED, null error, completed conversation operation, stable duplicate request ID and database rejection of account `COMPLETED` (23514).

Limit: the failure/retry test is concurrent but does not expose a deferred failure-update barrier or isolate every possible scheduler order. The final assertions and retained locks, not a captured full SQL timeline, support the conclusion.

**Post-commit read/response failure: NOT FIXED as an availability/acknowledgement gap; untested.**

`resumeDeletion` returns `deletionStatus(t.db,userId)` after its transaction. `routes/accountDeletion.ts:28–33` can therefore return 503 after durable acceptance/progress if the later status read fails. The new failure-update catch is inside the transaction work and cannot label that later read FAILED, but no injected post-commit-read fault verifies this distinction. There is no evidence that the overall acknowledgement ambiguity was eliminated. Do not turn the concurrency test into proof of that absent scenario.

### C7. Actual sync endpoint and epoch — FIXED AND TESTED

`routes/sync.ts:136–162` requires integer nonnegative `clearEpoch` for ordinary envelopes, then rechecks deletion after the real final owner lock. `/sync/clear` checks likewise at line 565.

The original lifecycle test now uses `/sync/mutate`. T at 107–111 supplies `clearEpoch:0` to the actual admitted mutation and reaches the lock barrier. The first correction attempt omitted it and failed early; `E/pg-first.log` records that failure. Final correction suite passes. The separate offline-outbox test supports normal replay invariants, not an all-H2 qualification.

Gap: a separately raced `/sync/clear`, every replay receipt branch and all malformed epoch combinations are not covered by this correction suite.

### C8. Freshness tuple — FIXED AND TESTED locally

`lib/accountDeletionIdentity.ts:5–10` requires nonempty string session ID, array length exactly 2, finite numeric values, first value 0–10, second >=-1.

T at 351–354 rejects `[0]`, `[0,"bad"]`, `[0,Infinity]`, `[0,-2]`, `[0,0,0]` and accepts `[0,-1]`. The HTTP suites mock `deletionIdentity.verify`; they do not validate a real Clerk session, tenant reauthentication flow, or every age/session boundary. Missing/empty session-ID checking is source-supported, not directly asserted in these five tuple examples.

### C9. Credit replay response data — NOT FIXED, explicitly deferred

`routes/ai.ts:821–824` can return committed replay responses, and `1027–1028` persists response payloads in AI credit operations. `lib/aiCredits.ts:commitCredits` and schema storage retain that capability.

Deletion processing removes raw conversations/messages but not these credit replay payloads. `lib/accountDeletion.ts:137–143` keeps profile/audit/consent/billing and other required dispositions BLOCKED. The brief explicitly requested classification rather than unauthorized blanket deletion. No regression proves replay-response erasure, because none was implemented. This is an unresolved personal-data disposition, not “no personal data remains.”

### C10. Gate versus background/billing/Health/offline — split verdict

- **Optional HTTP and actual sync-mutate gating: FIXED AND TESTED**, C1/C2/C7.
- **Every protected writer/helper call site: FIXED BUT INSUFFICIENTLY TESTED.** Source checks are added, but the new concurrency suite directly races only conversation, upload and sync. Account, ride, component, history, maintenance, passport and sale call sites do not each have a deletion-race test here.
- **Background jobs/webhook blanket stopping: NOT APPLICABLE, WITH EVIDENCE.** `accountDeletionBoundary` runs on HTTP and passes anonymous callers through (`middlewares/accountDeletion.ts:22–23`). Billing notifications verify provider notification authority and apply their existing transaction under the owner lock without the protected-write flag (`routes/billing.ts:318–360`). Existing refunds/cleanup/recovery are not universally disabled. Their retained records remain unresolved; this is not blanket erasure.
- **Already-admitted Health publication cancellation: NOT FIXED/out of scope.** New authenticated Health GET admission is blocked by the family gate (T:75), but Health internals/queued snapshot calculations do not acquire this new deletion fence. No such cancellation was tested.
- `GET /sync/pull` remains allowed and tested 200. Its implementation still uses existing owner/state initialization; it should not be described as universally free of attempted state-initialization SQL. Acceptance already ensures a pending account's sync-owner row exists.

## D. Concurrency and ordering evidence

| Schedule | Locks/order and transaction boundaries | Barrier/observed result | Remaining window |
|---|---|---|---|
| Acceptance versus conversation/upload/sync | Acceptance: sync-owner FOR UPDATE, account FOR NO KEY UPDATE, insert request/withdrawal, commit. Protected writer: existing sync-owner lock, deletion SELECT, protected writes, commit. Processing separately acquires sync owner, account and request FOR UPDATE. | T:98–112 holds sync row, queues acceptance, waits for one lock waiter, starts writer, waits for two, rolls back holder. T:115–123 requires 202, writer failure, no signer/rows/nickname commit. | No writer-first, pool-starvation, timeout, commit-loss or independent-process schedule |
| History retrieved, provider not started | Retrieval outside transaction; short dispatch transaction acquires sync owner, rechecks authoritative request, invokes start callback; if deleted, callback never runs. | T:133–147 pauses retriever, awaits deletion response, resumes and asserts 423 and provider zero calls. | Fake provider and finite retrieval scenario; no wire-level/provider test |
| SDK async preparation | Dynamic SDK preparation precedes guarded SDK fetch. Guard itself acquires owner lock and checks deletion immediately before `fetch` invocation. No await of response inside DB transaction: plain promise envelope. | T:185–198 pauses at callback before guard, accepts deletion, resumes; zero transmissions, one permission check. | Proves application transport invocation, not DNS/socket/body completion. COMMIT loss after start cannot recall transmission. |
| Dispatch starts first | Start callback runs under sync-owner lock, envelope permits COMMIT while response promise is unresolved; acceptance then acquires lock and commits. | T:150–164 uses unresolved response and 2.5s acceptance bound. T:201–224 starts actual chat fake provider, accepts before releasing response, then asserts no late messages. | Prior provider copies remain; high-level helper alone cannot fence arbitrary asynchronous future adapters that ignore the supplied transport callback. |
| Failed processing versus retry | Sync owner -> account -> request row; savepoint after retained locks. Work failure rolls back to savepoint, writes FAILED before outer commit; queued retry cannot be overtaken by an unlocked stale failure writer. | T:333–344 sequence/trigger fails first deletion once, two concurrent resumes finish with BLOCKED/null error/completed conversations. | No dedicated post-commit status-read/connection-loss fault; no raw complete lock timeline |
| Cleanup receipt refresh | Processing holds existing account boundary while selecting/persisting candidates, enqueueing, aggregating and removing eligible metadata. Existing worker has its own leases/reference checks. | T:236–264 job omission/terminal/success updates and worker execution; T:266–296 lost claims and live reference. | Worker reference check and external deletion are not newly made globally atomic with all future references. |

`waiters(n)` is real SQL against `pg_stat_activity`, filtered by database/lock wait/query text (`T:44–51`). It does not capture exact backend PID-to-operation mapping; fixture isolation and queue order establish the intended schedule. Tests also use in-memory deferred promises to position retrieval/provider phases, but those promises do **not** replace the PostgreSQL locks.

`startAccountDispatch` guarantees invocation ordering only when `start()` actually initiates transport synchronously, or when the adapter supplies an additional guarded real-fetch callback as the current OpenAI adapter does. The helper's generic function type cannot enforce that discipline for every conceivable future implementation.

## E. Cleanup and recovery state evidence

### E1. Cleanup flow

1. Candidate selection: `private_upload_claims.owner_id=userId`, `consumed_at IS NULL`, `expires_at < now()`.
2. Persist `(request_id,object_path)` with conflict-ignore in `account_deletion_cleanup_candidates`; select the entire durable set on each explicit retry.
3. Existing enqueue filters do not grant deletion of arbitrary keys. Invalid paths remain in the candidate table even if no job can be enqueued.
4. Job links require candidate path equality and `job.owner_scope=userId`.
5. Aggregation checks linked jobs plus every unlinked candidate; invalid candidates are independently detected.
6. WAITING: legitimate pending/processing work. BLOCKED: invalid/unlinked/wrong-scope/terminal/missing timestamp. COMPLETED: every selected path accounted for by linked scoped terminal success with timestamp.
7. Metadata removal additionally requires a valid upload path, matching owner/path, completed timestamp, and still-expired/unconsumed claim.
8. Existing worker `privateObjectCleanup.ts` checks live references, leases and retries; `LIVE_REFERENCE` keeps removal from running and may eventually exhaust to a terminal outcome. The worker was not rewritten.

The migration backfills existing cleanup links. It does not reconstruct previously unrecorded candidates already lost before the durable table existed. No personal-data classification/disposition ledger was implemented. Invalid/unclassifiable paths can remain blocked indefinitely pending separately authorized policy; the current slice has no magic terminal classification.

T:226–264 proves a suppressed enqueue cannot complete; retry can enqueue it, terminal/missing-timestamp outcomes block, and worker-written fake success permits completion. T:266–280 proves invalid/wrong-scope candidates survive claim metadata disappearance. T:282–296 proves live `motorcycles.image_url` blocks fake removal and preserves the claim.

A current successful receipt is database evidence of the worker's callback result. In this test run that callback is fake. It is not proof of physical provider erasure, backups or absence of all copies.

### E2. Recovery validations

| Validation | Code/test evidence | Limit |
|---|---|---|
| Authenticated actor | Existing `user(req,res)` and mounted identity middleware | Test identity is synthetic, not real Clerk |
| Same account has pending request | Restore transaction's `hasDeletionRequest`; no-pending flag attempt rejected at T:308 | No real-session expiry race |
| Explicit intent | Gate requires POST restore and exact boolean `deletionRecovery:true`; omitted flag 423 | No signed-in UX test |
| Current owner and requested trashed row | Query filters motorcycle ID and actor `owner_id`; checks deletedAt | Historical/non-owner/unrelated-owner attempts 404 |
| Revision | Existing check, T:315–316 stale revision 409 | Not all concurrent restore/update schedules |
| Recovery period | Existing purgeAt check, T:317–319 expired attempt 404 | Global purge/restore race not injected |
| Capacity | Existing `assertGarageCapacity` retained | Fixture grants 1,000 slots; exhaustion not tested |
| Minimal mutation | Clear deletedAt/purgeAt, existing access classification, revision/update time, sync change and audit | Not a new transfer protocol |
| Ownership/transfer | T:323–326 owner unchanged; existing transfer credential can be created after restoration | Full subsequent confirmation and UI flow not tested in this recovery case |
| No general bypass | T:314 ordinary PUT with flag still 423; unrelated bike still trashed | Not every arbitrary endpoint/payload permutation |

Manufacturer sources and shared history are not detached by this restore handler. Retained-contract tests independently check existing transfer/source/history boundaries; they are not a blanket assertion about every new owner-guard call site.

## F. Builds, types, integrity and smoke

### F1. Exact commands and records

Launch directory for all commands below: `/home/runner/workspace`, unless noted. pnpm-filtered commands execute in their package directory. These are historical commands **inspected**, not rerun by this appendix.

| Check | Exact command | Exit/raw evidence |
|---|---|---|
| API build | `pnpm --filter @workspace/api-server run build` | 0, `E/api-build.exit`; `E/api-build.log` prints package cwd `/home/runner/workspace/artifacts/api-server`, bundler outputs and Done |
| Mobile web export | `CI=1 EXPO_NO_TELEMETRY=1 DO_NOT_TRACK=1 pnpm --filter @workspace/rahal exec expo export --platform web --output-dir ../../generated-artifacts/account-deletion-corrections/mobile-web` | 0, `E/mobile-build.exit`; `E/mobile-build.log` ends with three bundles and Exported target |
| Scoped API types | `pnpm --filter @workspace/api-server exec tsc -p ../../generated-artifacts/account-deletion-corrections/tsconfig-api.json --noEmit` | 0, `E/api-types-final.exit`; corresponding log exists and is empty |
| Mobile types | `pnpm --filter @workspace/rahal exec tsc -p tsconfig.json --noEmit --tsBuildInfoFile ../../generated-artifacts/account-deletion-corrections/mobile-final.tsbuildinfo` | 0, `E/mobile-types-final.exit`; corresponding log exists and is empty |
| Original integrity check | `node generated-artifacts/account-deletion-corrections/integrity.cjs` | Historical tool output reported success; `E/integrity.json` contains results. No dedicated retained integrity `.exit` or raw stdout log exists. |
| Missing baseline files | Same original integrity invocation | `missing:[]` in `E/integrity.json`; independently confirmed by read-only comparison in this collection |
| Disposable API smoke | `bash generated-artifacts/account-deletion-corrections/smoke.sh` | First attempt missing tsx, terminal observation 254 in prior session; corrected second app intentionally stopped, no exit-0 terminal qualification. `E/smoke.log`, `E/smoke-second.log`, `E/api-auth-boundary.jpg` |

API compiler version in original execution observation: 5.9.3; mobile: 6.0.3. The API scoped config preserves inherited strict options, supplies package type roots and includes the real app graph plus correction tests. This is not the full unscoped repository check. Quiet output plus a stored zero exit supports that invocation's success, not a verbose per-file diagnostic history.

The exact final command strings are in the unchanged report. Standalone final command files are absent. Build logs independently reveal the producer/package and output; compiler logs are empty and cannot authenticate argv alone. The latest same-pass final compiler log/exit pair is not a complete record of all repeated compiler invocations.

API dist generation is not an API runtime start. Expo export is not an iOS/Android device build, a signed-in screen test, the custom deployment build script, or a production publish.

### F2. Baseline/protected-set reconciliation

| Scope | Exact artifact | Meaning |
|---|---|---|
| Earlier 4,292 paths | `generated-artifacts/account-deletion/baseline.json` | Baseline from the first lifecycle pass, not this correction |
| Earlier seven changes | `P/original-baseline-comparison.json` | Prior review's comparison to that older baseline; not a current 7-change claim |
| Correction 4,208 paths | `E/baseline.json` | Before-correction named-file hash coverage |
| Protected subset 1,206 | `E/integrity.json` -> `protectedFiles` | Regex/explicit-path selected subset of the correction baseline |
| Changed correction paths 26 | `E/integrity.json` -> `changed` | 25 modified source/spec/journal/test paths plus the old cache |
| Extra added/agent-doc records | `E/integrity.json` -> `extraDeliverables` | New module/test/migration/report plus project-memory document |

The 1,206 selection is exactly implemented in `E/integrity.cjs`: path contains health/odometer/scanner consent/upload acceptance/private cleanup/maintenance engine or command (case-insensitive), or is under the independent-review directory, or is the first-lifecycle report, or is an existing numbered SQL migration. It is **not** “all repository files.”

Read-only collection results:

- Current correction baseline: 4,208 entries, **zero missing**, 26 different from pre-edit hashes.
- Current protected set: 1,206, **zero mismatches**.
- Every retained original `generatedFiles`/`extraDeliverables` hash matched its current file.
- The 25 changed non-generated baseline paths' pre-edit hashes all match their `HEAD^` versions. This supports pre-edit content provenance; it is not a signed timestamp for baseline capture.
- Earlier baseline still has 4,292 retrievable paths, zero missing, **23 currently changed** versus that earlier pre-lifecycle state. It must not be called currently unchanged.
- Older/newer baseline intersection: **4,129** paths; **163 only older**, **79 only newer**.
- The 163 older-only paths are earlier evidence groups: scanner-consent 24; scanner-consent-verification-20261025-nRr4z4 5; scanner-security-f01-f03 60; scanner-ui-completion 37; scanner-upload-adversarial-review 13; scanner-upload-correction 24. Their omission from the correction baseline is a coverage difference, not proof of deletion. The older baseline comparison found no missing paths.

Current retained-manifest identifiers:

- `E/baseline.json` SHA-256: `5b50ce7f7efd5b6679ee2389f8d1c2a41d4443e96f7eaba57e122fdf733c2d95`.
- `E/integrity.json` SHA-256: `a7f975c106fc33158e4b8000bfa996a38d8c213477924153e31d4ac5f36aff70`.

Original reports/review logs are still matching protected bytes. The compiler-cache exception is A5. No integrity writer was rerun or historical manifest overwritten during collection.

### F3. Unauthenticated smoke evidence

`E/smoke.sh` provisions another socket-only disposable cluster; `E/smoke.ts` creates a fixture and imports the actual app without injecting a login bypass. The corrected launcher uses installed `vite-node`, not an installed new tsx package.

`E/smoke-second.log` records actual GET `/api/account/deletion` with status 401; it also contains earlier redirect responses, so it should not be described as every smoke request returning 401. `E/api-auth-boundary.jpg` shows `{"code":"AUTHENTICATION_REQUIRED"}`. HTTP status comes from the log, not solely the screenshot. The test server was stopped afterward. This is evidence of an unauthenticated API boundary only.

## G. Remaining limitations and unresolved issues

1. Signed-in account recovery UI, navigation, localization, accessibility and complete restore-to-transfer interaction were not visually/interactively verified.
2. Real Clerk session freshness, tenant token semantics, reauthentication and identity deletion were not qualified. HTTP deletion freshness is mocked in the new suite.
3. Live AI, map, weather and storage transport behavior was not qualified. Fake callbacks and intercepted SDK fetches do not establish provider erasure or actual network-byte ordering.
4. Previously initiated provider work cannot be recalled; external copies/retention/deletion APIs remain unresolved.
5. Whole-account erasure remains unimplemented and database account-level `COMPLETED` remains prohibited.
6. AI credit replay payloads can retain assistant text. Grounding audit, profile, consent, billing, ownership and shared-data dispositions remain open, not silently erased.
7. Backups, logs outside the selected coverage and device/local/offline copies were not erased or verified absent.
8. No production/workspace existing database or production runtime qualification/migration/rollout was performed for this evidence task.
9. No store readiness, Main authorization, H4 closure or production readiness follows from these results.
10. Recovery capacity exhaustion, global purge races, historical candidate backfill edge cases, batch scale, multi-process concurrency, lock timeouts/pool starvation and connection loss around commit are not established.
11. Post-commit status-read failure can produce 503 after durable acceptance/progress. There is no dedicated fault-injection regression.
12. Reference checking and external object removal are not globally atomic with every possible future re-reference; the worker was not redesigned.
13. Other protected route families and authenticated map/weather/media transport fences are source-inspected but not each subjected to the deterministic deletion race matrix.
14. Family-level effectful-read blocking is conservative and may deny an otherwise-pure subroute. Sync pull's existing initialization SQL means “pure read” requires care.
15. No complete verbose per-case execution export, shell-argv audit, per-invocation compiler chronology, physical database lock trace or global deployment/Git audit is retained.
16. The 243-file attributable inventory is not an exhaustive transient filesystem-write history. API build preimages and the overwritten compiler-cache preimage are not recoverable from these artifacts.
17. Formal reconciliation status is a platform guard, not inferred from local Git marker absence. Its earlier denial is a blocker, not permission to repair it.

These limitations are not new implementation requests. No corrective code was changed to improve a verdict.

## H. Git, task isolation and reconciliation

### H1. Current read-only observations before creating this appendix

```text
git branch --show-current
main

git status --porcelain=v1
[no output]

git status --short --branch
## main...origin/main [ahead 353]

git rev-parse HEAD
60b46f2f2be76692fea92f73063c5888fa820c7c

git show-ref --verify refs/heads/main
60b46f2f2be76692fea92f73063c5888fa820c7c refs/heads/main

git show-ref --verify refs/remotes/origin/main
f53eabb3c6a552b603d9d169a146281a765d2f86 refs/remotes/origin/main
```

`git worktree list --porcelain` identifies `/home/runner/workspace`, that same HEAD, and `refs/heads/main`. Native `rebase-merge`, `rebase-apply`, `MERGE_HEAD`, `REBASE_HEAD` and `CHERRY_PICK_HEAD` paths are absent.

`git log -6` includes:

```text
60b46f2 2026-10-26 Refactor account deletion logic and update AI service routes
6eabe75 2026-10-26 Refactor account route logic and update related client components
dd60782 2026-10-26 Implement smart scanner consent logic and UI updates
10f1144 2026-10-26 Refactor object storage adapters and update associated tests
cdc056a 2026-10-26 Add documentation for health smart scanner adversarial review
1179652 2026-10-25 Update storage adapter implementations and expand API specifications
```

`git diff HEAD^ HEAD --name-status` lists the 29 tracked correction paths in A2; `git show --stat HEAD` reports 809 insertions and 62 deletions. Reflog records HEAD at `60b46f2` on `2026-10-26 18:38:32 +0000`, with no explanatory action text in the retrieved formatted entry.

These observations establish **a corrective commit exists on the local main ref**. They do not establish who created it, whether a platform automatic checkpoint did so, whether it was pushed, whether the remote-tracking ref is current, or whether the platform Main application was updated. No fetch, remote connection, push or platform reconciliation was performed to investigate further.

Therefore:

- This task is identified by the supplied task assignment as #8; the Git branch name alone does not prove task isolation.
- “No commits occurred” is **not supported** by current history. “The earlier agent did not issue a manual commit command” is a narrower action claim, not a Git-state claim.
- “Main was untouched” cannot be certified from this checkout. Local main has the corrections; platform Main application isolation is not independently proven here.
- No commit, push, reset, rebase, deployment, publish or task-history manipulation was executed by this evidence collection. A local observation cannot prove that no other actor/platform action occurred.
- Creating this permitted new appendix introduces a documentation-only working-tree addition after the initial clean observation. The initial clean observation is not represented as the final tree state.

### H2. Completion guard

The preceding task-completion call returned:

```text
kind: markTaskComplete
outcome: reconcile_in_progress
text: A rebase onto main is in progress or pending retry. Call continueMergeResolution
      (or abandonMergeResolution) through CodeExecution before marking the task complete.
```

This is platform callback evidence in the prior conversation; no raw equivalent status file exists in `E`. The present task-state update says IN_PROGRESS. Neither means the pending reconciliation was resolved. The completion callback required by task instructions is the final reporting action, not permission to continue/abandon a merge. If it again refuses completion, formal completion remains blocked. No reconciliation helper is called.

## I. Final verdict summary

| Defect/scope | Verdict | Evidence | Remaining qualification gap |
|---|---|---|---|
| Case-variant gate | FIXED AND TESTED | C1; T:70–85; `E/pg-verified.log` | Exhaustive alias/pure-read matrix |
| Conversation/upload admitted-write races | FIXED AND TESTED | C2; T:87–124 | Other schedules/completion route/other writers |
| Post-retrieval AI start | FIXED AND TESTED | C3; T:126–224 | Real provider, commit ambiguity, prior transmissions |
| Cleanup candidate accounting | FIXED AND TESTED | C4/E1; T:226–296 | Physical erasure, re-reference/backfill/scale |
| Trashed-bike recovery | FIXED BUT INSUFFICIENTLY TESTED | C5/E2; T:298–326 | Capacity exhaustion and authenticated full UI/transfer |
| Failure/retry and aggregate status | FIXED AND TESTED for retained schedule | C6; T:328–350 | Full scheduling/connection-loss matrix |
| Post-commit status-read availability | NOT FIXED; no dedicated regression | `resumeDeletion` after transaction; route catch | 503 after durable acceptance/progress |
| Real sync mutate / epoch | FIXED AND TESTED | C7; T:107–111; separate offline replay | Clear route and all receipt/epoch branches |
| Freshness tuple shape | FIXED AND TESTED locally | C8; T:351–354 | Real Clerk and all age/session boundaries |
| Credit-replay payload disposition | NOT FIXED, deliberately deferred | C9; AI response persistence | Authorized precise disposition |
| Universal worker/webhook stopping | NOT APPLICABLE, WITH EVIDENCE | C10; billing notification code | Not an erasure guarantee |
| All owner-writer/transport call sites | FIXED BUT INSUFFICIENTLY TESTED | A2/C10 source guards | Individual deletion races |
| Already-admitted Health cancellation | NOT FIXED/out of scope | Gate versus unchanged Health internals | Snapshot/background work not retroactively stopped |

**Are all reported results directly evidenced?** The 50-case aggregate, separate 3-case aggregate, retained zero exits, builds/export, protected hash set, missing-file check and expected unauthenticated response are retrievable and mutually consistent. **Not every broader claim is independently evidenced**: exact final argv relies partly on the report, per-case names rely on source expansion, original compiler-cache bytes and intermediate reconstruction attempts are missing, the inventory is not a transient-write audit, Git history contradicts any literal “no commits/local-main changes” reading, platform Main isolation is unproven, and real-Clerk/UI/provider/production/erasure qualifications are absent. This appendix reports those gaps instead of manufacturing additional passing evidence.
