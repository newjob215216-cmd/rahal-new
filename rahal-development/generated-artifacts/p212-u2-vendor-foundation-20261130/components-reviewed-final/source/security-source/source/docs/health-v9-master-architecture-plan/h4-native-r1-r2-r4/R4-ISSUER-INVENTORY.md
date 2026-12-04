# R4 — Bounded issuer/cutover inventory

**R4 = BLOCKED for the required actual issuer/cutover fact. Source inventory completed within stated search limits.**

## Boundary and acquisition

Identity/timestamps/entry stop: companion R1 report. No process inventory, provider request, app startup, HTTP Health request or database query. Current runtime reachability of **every** row below is unknown unless explicitly described as source-only registration.

Executed source mechanisms:

```text
rg -n 'calculateHealth\(|calculateAndPersist|healthSnapshotsTable|insert into health_snapshots|insert into health_category_results' artifacts/api-server/src lib/db/src scripts --glob '!*.test.ts' --glob '!pnpm-lock.yaml'
rg -n 'router\.(get|post)|handle\(|current\(|calculateAndPersist|export|recalculate' artifacts/api-server/src/routes/healthIntelligence.ts
rg -n 'healthIntelligence|healthRouter|app.use|router.use' artifacts/api-server/src/routes/index.ts artifacts/api-server/src/app.ts
rg -n -i 'insert\s+into\s+health_(snapshots|category_results)|insert\([^\n]*health(Snapshots|CategoryResults)|calculateAndPersist|calculateHealth\(' artifacts lib scripts --glob '*.{ts,tsx,js,sql}'
rg -n 'health_snapshots|health_category_results|healthSnapshotsTable|healthCategoryResultsTable|setInterval|cron|schedule\(' scripts artifacts/api-server/src lib/db/src lib/db/migrations --glob '*.{ts,js,sql}' --glob '!*.test.ts'
```

The third broad search returned 34 matching lines, not 34 issuers. Initial/head and subsequent/tail previews were bounded; results are not claimed exhaustive. Test helpers without `.test.ts` suffix are classified by purpose, not blindly as production. Dynamic SQL/aliases, generated bundles, external jobs and runtime loading may evade text patterns. Candidate scope additionally uses H4's documented inspection, with current tree identity recorded; it is not deployed evidence.

## Production-intended entry points

Prefix for routes below is `/api`, mounted by `artifacts/api-server/src/app.ts:214–219`; router import/registration is `routes/index.ts:14,52`.

| Entry point / module | Operation | Calculate? | Persist? | Create/update history? | Bypass admission? | Background? | Currently reachable? / evidence |
|---|---|---|---|---|---|---|---|
| GET `/motorcycles/:motorcycleId/health`; healthIntelligence.ts:298 | Current result via handleCurrent | Yes | Yes | Can append snapshot/categories; no historical update in this branch | Workspace checks exist; not candidate full C*/Option B boundary | Not a scheduler itself; background caller possible, unobserved | Source registered; live unknown |
| GET `…/health/categories`; same:299 | Current category projection | Yes | Yes | Same append path | Same workspace boundary | Same limitation | Source registered; live unknown |
| GET `…/health/explanation`; same:300 | Current explanation projection | Yes | Yes | Same append path | Same workspace boundary | Same limitation | Source registered; live unknown |
| POST `…/health/recalculate`; same:301 | Explicit recalculation with route quota path | Yes | Yes | Same append path | Normal route checks; not evidence of candidate admission | Caller may automate; no observed job | Source registered; live unknown |
| Exported calculateAndPersist → calculateAndPersistUnshared; same:173–223,281 | Shared persistence implementation, not a fifth independent discovered deployed issuer | Yes | Yes | Snapshot/category insert with conflict winner reuse | Internal invocation can bypass HTTP-only handling; transaction access checks still exist. Actual external importer unknown | No located product job invocation in bounded matches; not proof of absence | Called by above source handlers; live unknown |
| GET `…/health/history`; same:302–339 | Historical reader | No new calculation | No new Health snapshot | No snapshot creation/update; owner/access helper writes possible | Not candidate atomic owned-history path | Not a scheduled job in shown source | Source registered; live unknown |
| Passport helper; same:231 onward | Persisted current-epoch consumer | No | No | No Health history write in helper | Does not authorize new calculation | Caller roster not fully enumerated by these searches | Source helper, live unknown |

Classification for all above: **PRODUCTION_INTENDED**, not confirmed active production. Current/categories/explanation GETs are not harmless read-only acquisition endpoints.

## Other discovered classes and relevant mutators

| Classification | Source location / provenance | Capability and limitation |
|---|---|---|
| TEST_ONLY | `artifacts/api-server/src/test/phase15.integration.test.ts:514,577,700`; `test/healthV9Oracle/databaseBoundary.test.ts:292` | Direct snapshot insertion; tests can bypass product admission. Not run, not promoted to production. |
| TEST_ONLY | `lib/healthEngine.test.ts`; `test/phase9.integration.test.ts:92`; `test/healthV9DeepClosure.integration.test.ts:141–142`; `test/healthIntegrityGate.test.ts` | Pure calculator uses in tests, distinct from native persistence issuers. |
| TEST_ONLY | `test/healthV9Oracle/mappingBoundary.test.ts`; `test/replayPresentationR2Allocation*`; `test/replayPresentationReset.ts` | Invocation/instrumentation/reset helpers; some are source-string observations, not actual issuers. Never executed. |
| COMPATIBILITY_ONLY | `lib/db/src/phase2.ts:481–629`, notably 570,613; `lib/db/package.json:15–19` | Compatibility test/rewind routines insert and intentionally alter/delete snapshots. Explicit test-only rewind comment; not a product background issuer. CLI existence does not prove current invocation. |
| MIGRATION_REPAIR | `lib/db/migrations/0015_compat_health_snapshot_ownership.sql:8,54–78` | Temporarily disables immutability, updates ownership context, restores trigger; historical migration source, not recurring authority or proof of installation. |
| MIGRATION_REPAIR | migrations `0012_phase9_health_snapshots.sql`, `0036_authorized_health_snapshot_purge.sql` | Structural/immutability declarations, not newly calculated current results. No migration run. |
| DOCUMENTARY | `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/lib/healthPhaseActions.ts:65–145`, healthRuntime.ts:20–29 | Candidate capture/current/history, canonical insertion and LIVE_ONLY branch. Not active production merely because it is executable-looking source. |
| PRODUCTION_INTENDED | `artifacts/api-server/src/routes/garage.ts:780–842`, snapshot deletion at 803 | Authorized deleted-root purge, not score calculator/new result issuer; may delete history under dedicated guards. Live execution unknown. |
| PRODUCTION_INTENDED | `routes/account.ts:511–591` as traced in H4/Phase4C | Account cleanup guarded by ownership-history rejection; not unconditional active Health writer. Retained source provenance, not newly run. |
| PRODUCTION_INTENDED | `routes/ai.ts:213–226` | Snapshot SELECT consumer, not direct Health writer; confirmed OCR can alter maintenance dependencies via separate guarded path described by H4. No AI Health authority inferred. |
| UNKNOWN | Old replicas, administrative SQL, external services, dynamic/background jobs, scheduled CLI, generated deployed bundles | No native inventory obtained; no absence or exclusivity claim. |

Client-trigger provenance: `artifacts/rahal/app/health/[bikeId]/index.tsx:64–68,93` has refresh/recalculation call sites documented in H4 and source search. A screen effect is not proof of an OS background job or approved reconnect trigger. P1 remains unresolved. Any actual caller/job roster requires native/deployment evidence.

## Cutover disposition

Workspace persistence and documentary canonical storage contracts differ. No installed cutover, issuer exclusivity, actual release/version roster, job schedule or storage linkage was observed. No issuer stopped/restarted, no cutover changed. A source route registration is not a running-process receipt. R4 cannot PASS on this inventory.

## Source-only supplement — Passport caller chain

Observation: **2026-10-12T07:46:23Z**, current workspace filesystem only. The preceding inventory retains its original observation window and source citations. This supplement completes its explicitly unenumerated Passport-helper caller chain within a bounded direct-symbol scope; it does not refresh the other historical inventory rows or attest a running release.

Requirement: the original R1/R2/R4 acquisition brief, `attached_assets/Pasted-RAHAL-HEALTH-V9-R1-R2-R4-NATIVE-FACT-ACQUISITION-POWER-_1791294828139.txt:178–229`, requires discovered production-intended entry paths, capabilities, classifications and provenance. The source obligation addressed here is the Passport helper row's missing caller enumeration, including indirect access/state mutators. Actual R4 deployment/storage/issuer completeness remains BLOCKED.

### Acquisition and source identity

Only source text and file hashes were read. No application module, collector, test fixture, database, credential or provider runtime was invoked. Mechanisms:

```sh
rg -n '\b(loadCurrentPersistedHealthForPassport|composePassport)\b' artifacts/api-server/src --glob '*.ts'
rg -n 'composeSale\(' artifacts/api-server/src/routes/saleListing.ts
rg -n '\bcompose\(' artifacts/api-server/src/routes/passport.ts
```

Exact source bytes inspected, identified by local SHA-256:

| Workspace source | SHA-256 |
|---|---|
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `b65f9aa5cea8192a5884838d45eb2d9a664bf7cd0370149708fe3b3e3ff91438` |
| `artifacts/api-server/src/routes/passport.ts` | `3811aa0edf4995f1373b1ebdf552a56b0d1aa2247227d4ed03333efe867859be` |
| `artifacts/api-server/src/routes/saleListing.ts` | `a49193ea28c03e78ae031527f58531564d84ccfc24d35785c52ffc1ccd042931` |
| `artifacts/api-server/src/lib/garageAccess.ts` | `b020b52fdb3bebbc424fd0a06170d37f17800d9bff63539822062f3175b1b5e2` |

These hashes identify this supplement's source observations only. They neither replace nor extend the original E1 planning manifest, establish a complete release/dependency identity, or bind these files to the existing RDS instance. The unrecovered original E1 manifest remains an **external custody blocker**; no recovery, reconstruction or checker verification is part of this supplement.

### Direct and indirect consumer paths

Paths below are router-relative source registrations, not observations of live HTTP reachability. Each group is **PRODUCTION_INTENDED**. None of the shown chains calculates Health, inserts Health snapshots/categories or creates/updates Health history. They bypass the calculation path because they consume already-persisted output, not because they authorize a new Health result. No scheduled/background invocation is established; possible external callers remain UNKNOWN.

| Entry group | Source chain and operation | Non-Health mutation boundary | Reachability / limitation |
|---|---|---|---|
| Owner Passport preview: GET `/motorcycles/:motorcycleId/passport/preview` | `routes/passport.ts:299–309` → `compose` (`202`, `263–265`) → `loadCurrentPersistedHealthForPassport` (`routes/healthIntelligence.ts:250–274`), only when `settings.health` is enabled | Preview first calls `lockGarageOwner` and `resolveAccessibleMotorcycle` (`passport.ts:307–308`); the reader helper is not a read-only certificate for the whole request | Source registered; live caller/process/storage identity UNKNOWN |
| Public Passport: eight GET registrations at `routes/passport.ts:500–507` | Credential and public-share-ID aliases → `publicPassport` (`468`, `485–490`) → `compose` → the same persisted-Health helper when the share enables Health | After a valid share lookup, owner locking and access reconciliation precede composition (`488–489`) | Source registered; share validity/settings and actual reachability not observed |
| Public sale listing: seven GET registrations at `routes/saleListing.ts:374–380` | Credential aliases → `publicSale` (`348`, `359–365`) → `composeSale` (`158–160`) → exported `composePassport` (`passport.ts:509`, import at `saleListing.ts:6`) → the same helper when listing settings enable Health | After a valid listing lookup, owner locking and access reconciliation precede composition (`saleListing.ts:363–364`) | Source registered; listing validity/settings and actual reachability not observed |

The aliases are:

- Public Passport: `/passport/:credential.json`, `/passport/:credential/page`, `/passport/:credential`, `/public/passports/:credential`, `/public/passport/:credential`, `/passport/s/:publicShareId.json`, `/passport/s/:publicShareId/page`, `/passport/s/:publicShareId`.
- Public sale: `/sale/:credential.json`, `/sale/:credential/page`, `/sale/:credential`, `/sale-listings/:credential.json`, `/sale-listings/:credential/page`, `/sale-listings/:credential`, `/public/sale-listings/:credential`.

**Read/write separation:** the Health helper selects a CURRENT ownership, then its newest persisted snapshot and categories (`healthIntelligence.ts:251–271`); it returns null when ownership or snapshot is absent. It does not invoke `calculateAndPersist`, establish owner state, or prove snapshot freshness. However, each of the three request groups calls `lockGarageOwner`, whose source inserts missing `sync_owner_state` before locking it (`lib/garageAccess.ts:178–181`). Their access check can also update motorcycle classifications: `resolveAccessibleMotorcycle` → `assertGarageBikeAccessible` → `reconcileGarageClassifications` (`122–129`, `109–110`, with updates at `82–83,93–94`). Therefore these GET routes must not be used as no-mutation R1/R2/R4 acquisition tools merely because the Health adapter itself reads persisted output.

### Test classification and completeness limits

The bounded direct-symbol scan also found helper import/call sites in `artifacts/api-server/src/test/phase9.integration.test.ts:510–511` and `artifacts/api-server/src/routes/configurationContext.test.ts:6,93`. Both are **TEST_ONLY**, not deployed issuers; neither was executed.

Within the literal-symbol API TypeScript scope, the helper's production direct caller is Passport composition; the exported composition's additional production caller is sale-listing composition. This is a bounded source result, not an absence proof for aliases, generated JavaScript, dynamic loading, external applications, jobs or old deployments. Three entry groups and sixteen GET registrations do not imply sixteen distinct deployed issuers or sixteen Health writers.

**Disposition:** the listed Passport source-caller enumeration gap is filled. Native R4 roster/cutover compatibility, R1/R2, Native Acquisition Eligible = NO, H5 = NOT STARTED and the H0–H20 dependencies are unchanged. The independent next evidence dependency is an authenticated, already legitimately obtained RDS release/process-to-storage issuer roster, including inactive-capable/old/external actors and observation-window limitations. Its submission permits documentary review only, not native collection or gate PASS.
