# Existing Offline Health implementation audit

## 1. Authority and scope

Authority: `attached_assets/Pasted-MAX-HEALTH-V9-FINAL-CLOSURE-OFFLINE-HEALTH-EXISTING-IMP_1791288229308.txt`. This is source inspection, not runtime, device, HTTP, database or security qualification. No application, SQL, PostgreSQL, test, fixture or runner was executed. The original Health-specific offline planning transcript is **not fully recovered**. No prior approval for offline calculation is inferred.

**OFFLINE HEALTH = PARTIALLY IMPLEMENTED — CONTRACT INCOMPLETE**

Health V9 OPEN; engineering IN_PROGRESS; G11/G49 CLOSED in their retained scopes; G22/G23 OPEN; AP01 BLOCKED; implementation/execution UNAUTHORIZED; population NOT STARTED. Phase 4C remains **PROTECTION GRAPH STILL RUNTIME-BLOCKED**. This audit does not solve R1–R7, release a gate or complete Health V9.

Classification vocabulary throughout:

- **A — RECOVERED PRODUCT PRINCIPLE:** “Other apps know the rider. RAHAL knows the motorcycle.” “AI explains, Core decides. Evidence proves, History remembers, Catalog defines, Algorithms calculate.” RAHAL is local-first, not merely cache-first; authorized basic local operations should not universally require a server. Ownership epochs matter; no generic last-write-wins for important records; local state is not security authority. AI remains read-only for Health, motorcycle identity, installed components and core history. These are product constraints, not evidence that every current path complies.
- **B — EXISTING IMPLEMENTED BEHAVIOR:** generic local journals, caches and command replay found in source.
- **C — CURRENT HEALTH BEHAVIOR:** server-response caching and presentation described below.
- **D — PROPOSED FUTURE OFFLINE HEALTH BEHAVIOR:** a possible future contract or engineering surface, explicitly not implemented or approved.
- **E — OWNER DECISION REQUIRED:** unresolved product semantics; no selection made here.
- **F — RUNTIME EVIDENCE REQUIRED:** facts unavailable from static inspection.

Unless fully qualified, client paths below are relative to `artifacts/rahal/`; API paths are relative to `artifacts/api-server/src/`. Line citations name current workspace source, not documentary candidate behavior.

## 2. Active implementation versus legacy/reference paths

The current executable client is `artifacts/rahal`: its package uses Expo Router, and `app/_layout.tsx:248–260` mounts Garage → Maintenance → History → Health → Passport providers. There is **no `mobile/` directory or tracked `mobile/*` implementation** in this checkout. Requested `mobile/context/HealthContext.tsx`, `mobile/lib/healthCacheLifecycle.ts`, `mobile/lib/healthPhase9.ts`, `mobile/lib/accountStorage.ts` and `mobile/lib/historySync.ts` therefore cannot be audited as active duplicates. Their counterparts exist under `artifacts/rahal/`; do not create or assume a second implementation.

`lib/history-sync/src/index.ts` is an active shared library imported by `lib/historySync.ts:1–7`, not an independent Health engine. Its `dist/` is a build artifact, not separate product authority. Legacy global Garage/Rides/Maintenance caches enter an account-owned migration snapshot through `lib/history-sync/src/index.ts:12–49,73–83`. That migration does **not** migrate an offline Health calculator or Health result journal.

`docs/health-v9-final-temporal-implementation/b/` is a documentary candidate, not installed client behavior. The approved future C0/C* and exact-time contracts must not be described as already fulfilled by the workspace endpoint.

## 3. Exact Health cache representation and scope

| Dimension | Existing behavior / evidence |
|---|---|
| Durable namespace | `@rahal/health-phase9/v2/<accountId>`; literal, unencoded account suffix (`lib/healthCacheLifecycle.ts:2–3`). `v2` is the **cache namespace revision**, not Health calculation version 2. |
| Payload | One JSON object keyed by motorcycle ID; each cell is `{snapshot: HealthSnapshot \| null, cachedAt: string, stale: boolean}` (`lib/healthPhase9.ts:3–7`; `context/HealthContext.tsx:76–95`). One latest cached response per bike, not an append-only snapshot history. |
| Account | Account scope is in the storage key and in-memory request identity. No embedded account assertion is validated by Health hydration. No-account execution returns before cache reads/writes (`HealthContext.tsx:69–70,196–202`). The unscoped fallback expression is not a demonstrated active unauthenticated Health reader. |
| Motorcycle | Hydration admits null cells or snapshots whose `motorcycleId` matches the object key; merge rejects a non-null mismatch (`healthPhase9.ts:18–42`). Not a full schema validator. |
| Calculation version | Response has `calculationVersion`; generated type declares `'9.0.0'` (`lib/api-client-react/src/generated/api.schemas.ts:4491–4525`). No version namespace partition, runtime version rejection or version-based eviction in Health hydration/merge. |
| Ownership epoch | **Not a cache-key dimension, validated cell field or request guard.** The public DTO withholds snapshot/source IDs and does not expose epoch (`API routes/healthIntelligence.ts:56–66`). A same-account cache generation is not an ownership epoch. |
| Configuration | No configuration-ID key or equality guard. Current response may contain variant/market/language/severe-use context (`healthIntelligence.ts:50–66`); Health merely stores the returned object. `buildHealthParams` forwards optional variant/market/language, not a configuration ID (`healthPhase9.ts:63–71`). |
| Timestamps | `snapshot.calculatedAt` is server result time; `cachedAt` is device wall time when handling a response. No TTL, expiry instant, clock-quality proof or exact-evaluation freshness rule uses either timestamp. |
| Staleness | Hydration sets every admitted cell `stale: true`. Successful refresh/recalculate sets false. Refresh failure except 404/409 marks only in-memory existing cells stale. Recalculation failure does not mark an old cell stale (`HealthContext.tsx:96–121,150–160`). |
| Generations | `{userId,generation}` plus process-local account cleanup epoch. Both are local lifecycle guards, not server authority (`HealthContext.tsx:54–63`; `healthCacheLifecycle.ts:5–18`). |
| Serialization | Per-account promise queue drains writes/reads and cleanup; it is not per-motorcycle request ordering or a database transaction (`healthCacheLifecycle.ts:21–29`). |

Health's hydration checks neither the complete DTO shape nor original epoch/configuration/identity lineage. TypeScript annotations do not validate persisted JSON. No cryptographic integrity, encryption or device-storage security guarantee is established at this AsyncStorage boundary.

**Query cache is separate:** this Health provider calls the generated imperative GET/POST/history functions, not their React Query hooks (`HealthContext.tsx:4–9,75,130,169`). Its durable cache is not populated or invalidated by a Health `queryClient` operation. Generated Health query keys are route plus optional parameters, without account/epoch/version/configuration-ID partition (`lib/api-client-react/src/generated/api.ts:11639–11663,12049–12053`). The application has a shared `QueryClient` and clears it at transport identity transitions (`app/_layout.tsx:72,374–385,401–406,427–432`); this clearing does not itself remove AsyncStorage Health data. No durable React Query Health persister or Health-specific hook retry override was found in the inspected consumer path. Do not attribute the screen-effect retry behavior to React Query.

## 4. Lifecycle, failures and overwrites

| Event | Current source behavior and limit |
|---|---|
| Hydration/restart | Account queue reads AsyncStorage, parses JSON, admits matching-bike/null cells, sets stale, displays them; malformed JSON reports `durable-save-failed` (`HealthContext.tsx:193–226`). There is no authorization recheck before accepting the bytes into Health state. Startup access to the app is a separate prerequisite, not Health freshness proof. |
| Account switch / logout | `switchAccount` increments generation and clears Health memory; cleanup subscription also advances it (`173–191`). Garage's identity subscriber schedules previous-account quarantine/removal (`GarageContext.tsx:176–214`). Transport bridge publishes/nulls the sync user and clears React Query (`app/_layout.tsx:364–432`). |
| Durable cleanup | `accountStorage.ts:51–80,389–400` invalidates Health synchronously, quarantines pending generic work, drains Health's queue, removes its current account key. Already-issued writes are serialized before removal. Failure can reject cleanup; successful physical removal is not presumed. It is not forensic erasure or an all-historical-namespace purge. |
| Transfer | Garage recognizes `ownershipTransferred` tombstones and quarantines matching generic operations (`GarageContext.tsx:374–377`). It invalidates **Passport**, not Health, on motorcycle pull observations (`359–367`). No corresponding Health per-resource epoch invalidator was found. |
| Deletion | Garage deletes through the server then removes the bike from its local collection and invalidates Passport (`738–752`). Health bytes remain until a Health 404/409 or account-wide cleanup. Health screen's missing-Garage-bike guard hides the ordinary screen (`app/health/[bikeId]/index.tsx:77–87`), but is not cache eviction or epoch validation. |
| Access loss / 401 / 403 / 423 | Refresh retains an existing Health cell, marks it stale, records the status and throws. It does not blank or remove it as an authorization denial (`HealthContext.tsx:96–121`). Screen presence depends on the Garage collection, not a fresh Health access decision. |
| 404 / 409 | Refresh replaces that bike's cell with null, writes it durably and resolves rather than rethrowing; only 409 sets the corresponding error. **Every** 409 is treated this way, not classified by conflict code. Recalculation has a different catch: returns `error` and retains old cache (`96–115,150–161`). |
| Network failure | A statusless error is called offline, old refresh cache is marked stale in memory, and the promise rejects. HTTP 5xx/429/denials record an error but set `isOffline: false`. `isOffline` is provider-wide, not a per-bike connectivity fact. Successful history can clear it while another current request failed (`163–172`). |
| Recalculation failure | Statusless failure returns `offline`; HTTP failure returns `error`; no Health command is queued. Old `stale:false` data can remain and the stale-only badge need not show. The screen awaits but does not interpret the returned outcome (`HealthScreen:90–98`). |
| Reconnect / background | Health imports AppState and `shouldRefreshHealth` but registers no AppState, online/offline or network listener (`HealthContext.tsx:1–245`). No dedicated reconnect reauthorization or refresh queue exists. A screen effect requests missing/stale state (`HealthScreen:64–68`). This is not a reconnect protocol. |
| Overwrite | Merge replaces the bike's entire cell. Generation/cleanup checks reject old-account work, not older same-account/bike requests (`HealthContext.tsx:66–95,124–149`). A delayed older response can arrive after a newer one and win the storage queue. No per-request sequence or server-time comparison chooses the newest result. |

**Source counterexamples, not device observations:**

1. A cached cell is hydrated stale; each failed refresh of an existing cell creates a new stale cell object (`120`). The screen effect depends on that object (`64–68`), permitting repeated automatic GETs while failures continue. With no prior cell the update may preserve the same state object; do not generalize the loop to every empty-cache failure.
2. Both refresh and recalculate callbacks read `motorcycles` but omit it from their dependency lists (`HealthContext.tsx:74,122,129,162`). Within a stable account they can retain an earlier Garage tuple. Saved configuration enforcement is server-side; the stale client closure is still a context-selection defect, not permission to rewrite historical context.
3. The screen owns a separate `history` array, uses `.then(setHistory)` without an effect cancellation guard, and does not reset it on account/bike changes (`HealthScreen:56,70–75,206–219`). Provider guards stop some obsolete completions, but previously resolved values/delayed continuations and retained screen state need their own identity boundary. Whether navigation remounting prevents a visible leak requires device/render evidence.

The explicit sign-out button awaits Clerk sign-out and settles navigation (`app/account.tsx:350–363`); it does not synchronously await a Health-specific erase operation there. Health memory reset/removal is driven by the transport identity publication and Garage/account cleanup chain above. Account transfer acceptance also invalidates Passport and refreshes generic history, not Health (`app/account.tsx:338–344`). Neither a successful sign-out promise nor a transfer message is proof of completed device Health erasure.

## 5. What the Health screen actually shows offline

The screen reads the Health context's cached snapshot; it does not run formulas (`HealthScreen:54–62`). If the Garage still contains the bike, cached score, confidence, coverage, categories, warnings and missing-evidence labels can render. The badge appears **only when stale is true** and chooses offline versus cached from a provider-global flag (`153–164`). It shows server `calculatedAt` and version, not `cachedAt`, authorization age, ownership epoch, local pending inputs or exact evaluation instant.

Category scores/status/confidence/coverage and translated warnings/missing-evidence are cached explanatory content (`166–202`), not an independently generated offline AI explanation. Detailed new AI explanation capability was not found in this Health path.

History is fetched from the server through `loadHistory`, not read from a durable Health-history key (`HealthContext.tsx:163–172`). Already loaded trend entries can remain in screen memory and render without a stale-history label (`HealthScreen:206–219`). Cached history in **HistoryContext** is motorcycle event history, not Health score snapshots.

## 6. Capability classification

The companion capability JSON is the complete 15-capability inventory, with evidence, limitations and runtime status. Summary:

- **EXISTS:** read a previously cached server Health response; show cached categories. This is result presentation, not current-authority proof.
- **PARTIAL:** view Health (requires prior data/usable app session/Garage); view explanation (cached codes only); view Health history (online fetch or retained memory, no durable score-history cache); invalidate (account lifecycle and refresh 404/409 only); refresh after reconnect (an incidental missing/stale screen effect, no reconnect contract).
- **NOT FOUND:** calculate/recalculate Health locally, create a locally calculated snapshot, persist a locally calculated result, queue Health calculation, upload a local Health result, reconcile a local Health calculation with server identity.
- **EXISTS, separately distinguished:** persist a server result locally in AsyncStorage. That is not the requested locally calculated result capability.

No local Health engine import/invocation or Health outbox command was found in the inspected production client/shared-sync paths. Backend `lib/healthEngine.ts:8,164–182` is a server calculator, not an offline bundle. Generic command replay must not be counted as queued Health.

## 7. Generic sync and Health-input interaction

| Domain | Transport/authority boundary | Cached Health interaction |
|---|---|---|
| Maintenance | Generic schedules/legacy records via `lib/historySync.ts:199–237`; separate Phase 7 completion outbox in MaintenanceContext. Server protects linked Phase 7 mutations and strips/rejects authority fields (`API sync.ts:199–272`). | Accepted evidence/occurrence writes can invalidate a cached score without any Health-specific invalidation notification. Schedule edits alone are not automatically numerical V9 inputs. |
| Mileage | Client motorcycle serializer includes `currentMileage` (`historySync.ts:148–165`); server existing-root guards reject changed mileage/identity, new roots require validated saved configuration (`API sync.ts:335–479`). Ride commands use separate serialization (`historySync.ts:193–197`). | Local pending-ride reconciliation adds distance to displayed mileage (`lib/history-sync/src/index.ts:362–386`); successful ride completion can change authoritative root mileage. Do not use optimistic mileage to certify Health. The serializer's “consecutive offline mileage writes” comment (`187–190`) does not override server rejection. |
| History | Generic sync child history is explicitly rejected (`API sync.ts:210–218`). Active HistoryContext replays create/correct against dedicated endpoints (`HistoryContext.tsx:196–242`) from `@rahal/history-phase8-outbox/v1/<account>`. | Dedicated history mutations can change V9 evidence. A generic allowlist is not evidence that `/sync/mutate` accepts history. |
| Ownership | Not a generic outbox kind (`lib/history-sync/src/index.ts:165–174`). Ownership API emits transfer tombstones (`API ownership.ts:165–177`); Garage consumes them/quarantines pending work. | Changes accessible bike/ownership epoch; account scope alone does not invalidate the old epoch's Health cell. |
| Configuration | Creation carries `configurationId`; existing motorcycle sync cannot change catalog identity. Current serializer/request context and saved server configuration are different boundaries. | No cache configuration guard. Future catalog/profile changes need explicit Health freshness handling; no new sync configuration authority is inferred. |
| Evidence | Legacy receipt staging/private uploads and owner-recorded command projections (`historySync.ts:207–237`). No arbitrary verified provenance is promoted. Other generic child kinds exist server-side but are not all offered by the shared client `HistoryOperation` union. | Accepted owner evidence can change Health inputs; upload bytes/proposal text alone are not verified condition. Phase 4C's owner-confirmed OCR path is an indirect maintenance write, not autonomous AI Health authority. |
| Deletion / tombstones | Server revision/receipt/clear-epoch guards and recoverable deletes (`API sync.ts:181–198,335–514,540–575`); Garage excludes tombstones from pending overlays (`381–382,483–500`). | Hides some ordinary screens, but no Health-specific durable resource purge was found. Restore/same-ID epoch reuse needs a policy and explicit guards. |
| Commands | Receipt IDs, expected revisions, clear epochs, permanent-error blocking and account queues, not blind server last-write-wins (`lib/history-sync/src/index.ts:203–249,265–331`). | Commands can change inputs while cached Health survives. Health is neither an outbox kind nor a command payload accepted as an authoritative result. |

The shared generic outbox **coalesces one pending entry per kind/entity**, replacing its value and assigning/reusing operation IDs based on request equality (`index.ts:233–247`). This is not a claim that every important offline record is preserved append-only, nor is it generic authoritative last-write-wins: server revisions and conflict guards still apply. Unsent-intent retention and ambiguous replay require separate policy/engineering review; this audit does not design conflict resolution.

Generic transport replay, dedicated maintenance/history replay and Health refresh are distinct mechanisms. History and Maintenance have AppState replay (`HistoryContext:379–389`; `MaintenanceContext:307–317`); Garage has bounded sync retries (`GarageContext:506–520`). None establishes automatic Health recalculation after all accepted mutations.

## 8. Existing behavior versus the future V9 authority contract

| Required boundary | Existing implementation / conflict |
|---|---|
| Frozen calculator | Server `healthEngine.ts:8,164–182`; cache copies outputs, not formulas. Do not port or modify it under this audit. |
| Option B canonical identity | Public DTO/cache omits private fingerprint and original canonical material (`healthIntelligence.ts:56–66`). Local request fingerprints in generic sync are not Option B identity. No admitted local canonical serializer/loader was found. |
| C0 → fresh C* | Workspace loads/calculates before persistence and only rechecks access/current epoch inside persistence (`healthIntelligence.ts:173–204`). It does not reload/compare complete fresh canonical material there. Local cache guards do not fix this existing core gap. |
| Ownership/current access | Server epoch check exists; cached output is not current permission. Health cache lacks epoch/resource generations and denial eviction. |
| Deletion/access loss/expiry | Garage presence and past session/billing state do not establish present Health authority. No Health expiry timer or offline revocation protocol was found. |
| Exact evaluation instant | Cache has result time, but no requested pinned instant/admission proof. Current backend reuse matches stored fingerprint, without the future exact-time delivery distinction (`167–195`). Never relabel cached timestamps as a fresh evaluation. |
| STORED versus LIVE_ONLY | Existing DTO/generated Health type lacks delivery disposition (`healthIntelligence.ts:56–66`; schemas `4491–4525`). `recalculateHealth` returns `'saved'` for an accepted response and even after obsolete identity (`130–149`); this is not an acknowledged future storage receipt or LIVE_ONLY classification. |
| Historical immutability | Client stores a replaceable copy of the latest result. Backend history reads epoch-scoped saved rows (`healthIntelligence.ts:325–339`); no cached-result upload/history mutation is found. Do not infer original configuration from today's Garage or retrofit old snapshots. |
| No stale persistence | No client-local result upload exists; caching an old response is not DB snapshot persistence. Server stale-input protection remains independently incomplete. |
| No automatic retry | Transport has one fetch (`custom-fetch.ts:403–418`), but cached Health failure can retrigger the screen GET effect; that GET calls calculate-and-persist (`healthIntelligence.ts:268–283`). Do not treat this as an approved retry protocol or invent a future one. |
| No false verification | Server projection confidence/status remains copied display content; command serializers do not forward read-only verified provenance (`historySync.ts:22–30,222–231`). Cache authenticity/currentness is not re-established. |

**Important distinction:** current cache behavior is B/C. The stronger pinned-time, current authorization and acknowledged-terminal contracts are retained future working direction D, not evidence that this client or candidate has been qualified.

## 9. Security findings and limits

| ID / severity | Source-grounded finding | Impact / boundary |
|---|---|---|
| O01 HIGH | Epoch/configuration/version not validated at cache admission (section 3). | Same-account old-epoch/mismatched-context bytes can survive; do not call them current Health. Does not itself grant server access. |
| O02 HIGH | 401/403/423 retain stale Health; resource deletion/transfer invalidates Passport only (section 4). | Privacy/authorization-uncertainty display gap, especially before fresh Garage observation or after same-ID restore. Actual visible device sequence remains unmeasured. |
| O03 HIGH | Same-account responses lack request ordering; screen history lacks a local identity/reset boundary. | Old current result can overwrite newer cache; old trend may survive in a retained screen. Generation isolation is narrower than epoch/response isolation. |
| O04 MEDIUM | Cached-failure effect can repeatedly GET; no reconnect coordinator. | Unapproved repeated server calculation/persistence attempts and inconsistent offline/reconnect UX; source-permitted, not measured traffic. |
| O05 MEDIUM | Recalculation failure does not mark the old cell stale; offline flag shared across bikes/history. | Cached score can appear without the cached/offline badge or misrepresent another bike's failure. |
| O06 MEDIUM | Context callbacks can retain old Garage tuple; partial JSON validation. | Wrong contextual selector and malformed-cache rendering risk; neither typed JSON nor bike ID proves configuration integrity. |
| O07 MEDIUM | Generic one-entry coalescing and multiple outboxes are not a complete Health invalidation/reconciliation contract. | Accepted maintenance/history/mileage mutations can coexist with outdated cached scores and unresolved local intents. |
| O08 MEDIUM | Future delivery/identity fields and local-result authority contract absent. | A copied response or `'saved'` return must not be presented as a qualified canonical/local result receipt. |
| O09 LOW | No durable Health score-history, no Health TTL, no inspected Health storage encryption/integrity wrapper. | Utility/retention/security guarantees must be explicitly scoped; cannot promise complete offline history or secure device storage. |

No source path was found in this audited Health client that grants server authorization, submits cached scores as authoritative, resurrects server ownership/deleted access, or promotes local evidence into verified provenance. **This negative source finding is not comprehensive security qualification.** Local stale private display is a separate concern from a server write/security bypass. Account switching clears Health memory and schedules durable removal, but cleanup failure/remount/session behavior require evidence before claiming no exposure.

## 10. What to preserve and what not to trust

Preserve account-specific keys; generation/cleanup checks around asynchronous cache work; serialized cleanup after already-issued writes; mismatch rejection; hydrated stale marking; server-side saved-configuration/epoch/access checks; receipt IDs/revisions/clear epochs/conflict visibility; owner-recorded evidence boundaries; unsynced ride recovery rather than destructive blanket deletion.

Preserve Passport's **separate** controller contract: durable bytes hydrate `unknown`, private state is withheld unless `available`, requests have resource/request generations, denial removes data, and resume requires network checking (`lib/passportPhase10.ts:20–39`; `passportCacheLifecycle.ts:192–295`; `PassportContext.tsx:144–161`). Do **not** infer this contract applies to Health or choose it as Offline Health policy without owner review. Passport's server Health adapter reads existing epoch-scoped results without calculating (`API healthIntelligence.ts:225–254`).

Do not trust a local key/generation as epoch; cached billing as fresh Health authorization; `stale:false` as exact-time freshness; device `cachedAt` as trusted time; a server response cached locally as continuing authority; generic request fingerprint as Option B; local optimistic mileage as authoritative odometer; local cache as verified evidence; a current tuple as original historical context; documentary tests/candidates as executed evidence.

## 11. Owner decisions and engineering gaps

`OFFLINE-HEALTH-CONTRACT-GAPS.md` records all 16 required truth-model questions individually, with SOURCE-ESTABLISHED/CURRENTLY-IMPLEMENTED/MISSING-CONTRACT/OWNER-DECISION-REQUIRED/RUNTIME-EVIDENCE-REQUIRED distinctions. No owner alternative is selected.

The engineering gaps are not solved by agreeing a product principle: versioned cache lineage, resource/epoch invalidation, denial/unknown-state rendering, ordered request commits, separate history lifecycle, explicit reconnect reauthorization, result disposition, pending-input treatment and local-result transport/admission (only if approved) need separately authorized implementation. Encryption/storage retention is a specific security decision and evidence boundary, not an implied current feature.

## 12. Runtime/native/device evidence required

Future evidence must include, without executing it now:

1. Cold offline launch with/without existing auth token, billing snapshot, Garage and Health cache; token expiry and interrupted bootstrap. The transport bridge waits for a token (`_layout:390–418`); account bootstrap may permit same-account cached billing only for non-authorization failure (`550–570`). Cache availability alone does not promise every offline launch.
2. Airplane mode after fresh data versus after hydration; current/category/explanatory/trend labels and recalc outcomes; existing-cache GET failure-loop behavior and empty-cache control.
3. A→B→A logout/account switch, pending responses and storage operations, cleanup rejection, remount/navigation and no private flashes. Actual AsyncStorage durability/removal and backing-store privacy are device facts.
4. Transfer-away/return/new epoch, deletion/restore, access denial and entitlement expiry while online/offline; same-bike identity retention and Garage screen guards.
5. Reversed arrival of GET/POST/history requests, delayed `.then` continuations, old denial after new success, malformed JSON/version/configuration cells, concurrent cleanup and app termination.
6. Separate generic/Phase 7/Phase 8/ride replay, revision and clear-epoch rejection, ambiguous acknowledgement, pending mileage versus authoritative mileage, and Health invalidation after each accepted mutation.
7. Native/web reconnect/background/foreground and exact-time STORED/LIVE_ONLY decoding on a future accepted implementation. R1–R7 receipts remain separately necessary for core claims.

Existing Health tests (`tests/health-context.test.ts`, `tests/health-cache-cleanup.test.ts`) and Passport tests (`tests/passport-cache-reauthorization.test.ts`) were inspected as source only. Their presence is not a current successful run, native device evidence or permission to transplant Passport policy.

## 13. Exact future implementation surface

The companion surface JSON separates CORE V9 BACKEND, CLIENT HEALTH, CACHE, SYNC, AUTHORIZATION, STORAGE, UI, TESTS and DOCUMENTATION. It identifies actual paths, why a later change may be needed and what must remain frozen. Entries are **future conditional modifications or inspection dependencies**, not authorization to edit every listed module. Missing `mobile/` paths remain absent. No schema/migration or new numerical formula is prescribed.

## 14. Master roadmap input and explicit A–J answers

| Question | Answer |
|---|---|
| A. Already implemented? | Partially: cached server-result presentation and local lifecycle safeguards; not a complete Offline Health feature. |
| B. Exactly what exists? | Section 3 cache, section 4 account lifecycle/failure handling, section 5 cached UI, section 7 separate generic/dedicated offline commands. |
| C. Sufficient for trustworthy Offline Health? | No. Cache freshness, current authorization/epoch, reconnect, local calculation and result authority contracts are incomplete. |
| D. Preserve? | Section 10's account/lifecycle, command and provenance boundaries; frozen calculator and immutable history. |
| E. Must not be trusted? | Cache/local generations/pending inputs as canonical, current or verified authority; historical context reconstruction. |
| F. Missing? | Section 11 and the contract/capability inventories. |
| G. Owner decision? | All 16 truth-model decisions; local-first principle does not select their answers. |
| H. Runtime/device evidence? | Section 12 plus applicable core R1–R7; no execution here. |
| I. Depends on core closure? | Any claim of canonical offline upload/admission, exact-time current result, acknowledged persistence or fresh server authority depends on the accepted future C0/C* and relevant native gates. Existing informational cached display is separately auditable, not thereby qualified. |
| J. Where enter roadmap? | Add a **proposed Offline Health contract/admission dependency** in the future master plan, then owner decisions → implementation design → separate authorization → client/cache/sync work → qualification. Do not start or insert unapproved Offline Health work into G22 now. |

Retained gate meanings (`docs/health-v9-phase4b-protection-and-roadmap/HEALTH-V9-MASTER-CLOSURE-ROADMAP.md:22–38,126–136`):

- **Future C0/C***: server admission/freshness cannot be replaced by a client cache generation; any eventual local candidate needs a separately defined authority boundary.
- **R1–R7**: installed constraints, eligible population, insert/victim behavior, issuer/cutover roster, implicit/index conflicts, terminal provider receipts and access expiry. This audit does not attempt to settle any.
- **G22**: future current calculation path correspondence. Offline calculation is not an existing approved new G22 path.
- **G23**: full writer concurrency; replayed commands may be writers, while cached display is not.
- **G24**: HTTP current-result/authorization and concurrent delivery; client response ordering/disposition must correspond.
- **G37**: replay/presentation and command coverage across generic and dedicated outboxes; local pending changes versus displayed Health must be accounted for.
- **Account/ownership authority**: prerequisite to release/retain private data; account identity, epoch, access and expiry are distinct.
- **G33/G34/G35**, and ordinary mobile gates: generated-client/cache compatibility, signed-in UI, storage noninterference and package-local mobile checks remain necessary. No statuses are changed.

This audit is an input to that plan. The existing master roadmap and Phase 4C documents are not edited.

## 15. Preservation, accounting and conclusion

A before/after SHA-256 comparison is used for tracked implementation, tests, schema/migrations, configuration, candidate and prior report files. It establishes only this audit turn's preservation, not deployment identity or device correctness. Only the four audit deliverables and agent-maintained historical-authority notes are authored; no protected Health/Option B implementation is modified. Document structure/JSON checks are documentary checks, not qualification.

```text
source_changes = 0
production_changes = 0
database_operations = 0
tests_qualification = 0
fixtures = 0
runner_implementation = 0
configuration_changes = 0
commit_push_Main_deploy = 0
```

OFFLINE HEALTH = PARTIALLY IMPLEMENTED — CONTRACT INCOMPLETE
