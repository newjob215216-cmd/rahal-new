# Health V9 — local H4 engineering qualification

Date: 2026-10-27. Authority: the user's **LOCAL-ONLY H4 PROTECTION QUALIFICATION AND ENGINEERING CLOSURE** build brief. This supersedes the earlier RDS acquisition work **for this engineering scope**, not the original gate criteria.

**Disposition:** the bounded local verification command passed. **H4 protection is NOT CLOSED.** Three adversarial counterexamples remain. No production equivalence, Main transfer, gate advancement or deployment is claimed.

Evidence root, relative to the workspace: `generated-artifacts/h4-local-20261027/`. The final authoritative run is **`final-retained.log`**, not the earlier attempts. `final-summary.json` indexes its actual cases, schema, participants, blocking witnesses and outcomes. `final-integrity.json` compares the pre-edit baseline. Failed and superseded attempts remain retained.

## A. Implemented corrections

### Publication correction

`artifacts/api-server/src/routes/healthIntelligence.ts:179–207` now captures evaluation T once, reloads the existing V9 calculation inputs using the **publication transaction's execute-only interface**, and compares the existing input fingerprint before either persisted-winner reuse or insertion. A changed or missing frame rejects this attempt with `HealthReadUnavailableError`; it does not retry, recalculate for delivery, substitute a cache, create owner state or rewrite a snapshot.

**Invariant:** material already changed between detached capture and protected publication must not publish that detached result. The local `FRESHNESS regression` cases independently commit mileage/maintenance changes while the real route is paused after its initial source reads. Both published stale output before correction (`attempt-3.log`); both now reject with zero snapshots/categories. Their query-count barrier checks prove the route did not advance while the writer committed.

**Why in scope:** the brief explicitly permits a narrow H4 publication freshness regression and correction. This is a check over the **existing** V9 material, not activation of the dormant Option B serializer or a new identity format. The calculator, fingerprint encoding/membership, snapshot uniqueness, timestamps, epochs, formulas and version remain unchanged.

**Limit:** this is cooperating-owner-lock protection only. It is **not** a full canonical admitted C0/C* implementation or an enforceable boundary against arbitrary DML. It increases work while O is held. No production latency, timeout or complete deadlock-safety claim follows.

### Exact implementation inventory

Paths below are workspace-relative.

| File | Change and reason |
|---|---|
| `artifacts/api-server/src/routes/healthIntelligence.ts` | Same-T protected input comparison described above; the sole production-path edit. |
| `artifacts/api-server/src/test/healthPublicationOwner.test.ts` | Its fake transaction now supplies ownership start time and source-read rows required by the new protected reload. No simulated native claim. |
| `artifacts/api-server/src/test/healthProtectedOutput.test.ts` | Shared production still means one producer, now two loader invocations. Corresponding ownership-read/load-count assertions updated, including 10 loads for five explicit recalculations. The atomic insertion control uses the shared GET publication path so unrelated POST quota state does not defeat that control; explicit POST quota coverage remains separately passing. |
| `artifacts/api-server/src/test/health-local-lab/preflight.mjs` | New explicit `--h4-local` disposable mode, clean-child forwarding, callback dispatch, command/exit receipts and current-chain selection for this mode only. Existing V2 report/output paths are not used. |
| `artifacts/api-server/src/test/health-local-lab/schema-qualification.mjs` | Explicit reviewed migration count parameter; old modes retain 64, this current-checkout campaign selects 68. Records the actual migration executable, arguments and exit status. Installed ledger must still match every hash/tag/time. |
| `artifacts/api-server/src/test/health-local-lab/h4-local-qualification.mjs` | New orchestrator: actual installed schema/privilege/settings inventory, source-byte manifest, private child configuration, native/pure combined runner, then unchanged V2 guard implementation on that same cluster. |
| `artifacts/api-server/src/test/health-local-lab/h4-local.fixture.ts` | New migrated-database adapter, real independent Health/writer/observer/maintenance connections, controlled query barriers, synthetic reset, per-case schema/index/settings receipts and native blocking/termination observations. |
| `artifacts/api-server/src/test/health-local-lab/h4-local.guard.ts` | New native connection guard rejects any host/database/role outside the private disposable target. Conditional setup avoids preloading the real driver in suites that own their database-free isolation guards. |
| `artifacts/api-server/src/test/health-local-lab/h4-local.test.ts` | 27 native local cases, including intentional adversarial counterexample characterizations. |
| `artifacts/api-server/src/test/health-local-lab/h4-local.vitest.config.ts` | Nine-file combined suite, single worker, cluster-private compiler/test cache, explicit time bounds. |

Additional outputs: this report; generated logs, manifests, compiler configs/caches, HTML report and evidence archive under the ignored evidence root. A verification-memory note records the native/database-free setup interaction; it is not a gate/status change.

No database migration, schema declaration, grant-installation artifact, V2 guard SQL/issuer implementation, UI, AI, subscription logic, B1 source-detachment implementation or B2 implementation was changed.

## B. R1–R7 qualification matrix

Original authority is `docs/health-v9-master-architecture-plan/h4-protection-readiness/H4-NATIVE-FACT-READINESS-PACKAGE.md`, sections at lines **26, 43, 60, 149, 166, 243 and 318**, respectively. These requirements are retained, not renamed.

`L01`–`L27` below identify exact test names in this section. All 27 passed as **tests**. A passing counterexample-characterization test means the vulnerability was reproduced, not that its protection criterion passed.

| Requirement | Original obligation | Local evidence/result | Scope and remaining gap |
|---|---|---|---|
| **R1** | Installed constraints, FK/index/trigger/function/type facts and effective settings, not source declarations alone. | Actual 68-migration installation/ledger, full public-object metadata inventory, per-case settings/index definitions/filenodes; L01–L03 and L04 exercise complete output, immutability, partial-category rollback, existing/duplicate/missing states. | **Bounded installed facts established locally.** Inventory is for this cluster/public-object scope. V2 adds its own separate schemas afterward. No deployed installation or full transitive production dependency proof. |
| **R2** | Actual eligible missing-state population, complete denominator/exclusions and provenance. | L04: two synthetic live motorcycles with matching CURRENT ownerships, one missing O. Before the second epoch exists, that motorcycle is explicitly excluded and denominator is one. Native duplicate O gives 23505. Every case starts with a recorded reset population. | **Synthetic population established.** O absence is not incorrectly made an eligibility exclusion. No production counts or historical population lineage inferred. |
| **R3** | Independent state-establishment/ordinary-writer schedules, both directions, implicit dependencies, outcomes and complete output. | L05–L08; real unique wait/DO NOTHING loser, uncommitted establishment invisibility, Health NOWAIT rollback while writer commits, and opposite-direction ordinary O wait while publication commits. L09–L10 qualify the bounded freshness correction. | **Listed schedules established.** Consumer authorization is a separate operation and may deny after publication commits. No universal writer-victim/deadlock freedom, legacy-upsert semantic equivalence or all-row-state proof. Health intentionally does not initialize O. |
| **R4** | Actual process/version/job/issuer/storage linkage and compatible/excluded/unknown roster for the observation window. | `h4_candidate_identity`, `H4_TARGET`, `H4_LOCAL_ROSTER`, actual pg_stat_activity rows, private-socket identity and effective role/table grants bind this source candidate and these test processes to this target. L11–L12 reproduce two bypasses. | **Bounded local roster established; protection criterion NOT satisfied.** Not a production roster, drainage or cutover. Same-UID OS owner/admin and intentionally broad-DML writers remain capable; no privilege exclusion is claimed. |
| **R5** | Actual implicit FK/index/unique/REINDEX waits, both participants, bounds/ACKs and complete persisted effects. | L13: U-FK wait then 23503 after parent deletion commits; L14: snapshot unique arbitration; L15: real REINDEX index wait then complete success; L16: observed relation wait, explicit lab lock timeout 55P03, acknowledged rollback/no output while holder commits. L02 proves category-write failure rollback. | **Specific native mechanisms established.** No generalized maintenance exclusion, arbitrary provider equivalence, all ordinary-writer cycles, or qualified production bound. The 400 ms setting is a laboratory injection only. |
| **R6** | One-shot/lease/ACK/late callback/disposal/termination/new-lease behavior with actual provider/driver observations. | L17–L20 plus 58 V2 `lease_case` receipts on the same migrated cluster. Native termination yields UNKNOWN; independent session/OS absence precedes new checkout. ACK suppression leaves complete committed output but denies delivery. V2 passes spent/rollback/loss/shadow/replacement/UNKNOWN/new-lease controls. | **Bounded guard/driver facts established; production integration NOT qualified.** L19 proves late retained production facade execution is not revoked; L20 characterizes queued concurrent SQL. No trusted production issuer/restart-safe state installation or real network-loss proof. V2's suppressed-result fixture is labelled, not promoted to transport proof. |
| **R7** | Effective access/clock/epoch chronology across calculation, authorization, commit ACK, release and delivery, without grace or false rollback. | L21–L27: expiry across real publication ACK/separate consumer, ownership epoch/owner change, revoked/expired/renewed granting rows, exact A ±1 ms. Existing authorization-A/expiry suites also pass. | **Controlled local chronology established.** JS Date is explicitly controlled; PostgreSQL clock observations remain independent. No synchronization, universal release/receive-time guarantee, frozen permission beyond this operation or deployed HTTP transport qualification. |

### Exact native test inventory

All names are in `artifacts/api-server/src/test/health-local-lab/h4-local.test.ts`, reproduced verbatim here:

1. **L01:** `R1 positive: migrated real route publishes all categories and immutable history`
2. **L02:** `R1 publication category failure rolls back the snapshot and all preceding categories`
3. **L03:** `R1 unchanged inputs reuse history without altering V9 fingerprint or evaluation timestamp`
4. **L04:** `R2 synthetic denominator includes eligible missing O; duplicates rejected by native constraints`
5. **L05:** `R3 missing O is not initialized by Health, including concurrent uncommitted ordinary establishment`
6. **L06:** `R3 native concurrent establishment: unique wait, commit winner, DO NOTHING loser`
7. **L07:** `R3 ordinary O holder rejects Health NOWAIT with rollback; ordinary writer commits`
8. **L08:** `R3 Health O holder blocks cooperating writer: native waiter/XID then both commit`
9. **L09:** `FRESHNESS regression: mileage commit after initial capture is withheld`
10. **L10:** `FRESHNESS regression: maintenance commit after initial capture is withheld`
11. **L11:** `R4 adversary: direct writer after final source read BYPASSES cooperating O protection`
12. **L12:** `R4 adversary: ordinary role can insert output directly without API or one-shot authority`
13. **L13:** `R5 native child FK check blocks behind parent deletion, then aborts after parent commit`
14. **L14:** `R5 output uniqueness wait uses real index; loser DO NOTHING after holder commits`
15. **L15:** `R5 native REINDEX conflict: exact waiting relation observed; Health succeeds after maintenance commit`
16. **L16:** `R5 explicit lab timeout rejects implicit wait with rollback ACK, no output, holder unaffected`
17. **L17:** `R6 publication COMMIT acknowledgement suppression: UNKNOWN withheld, complete persisted output retained`
18. **L18:** `R6 native backend termination: UNKNOWN, independent session/process absence before new checkout`
19. **L19:** `R6 adversarial callback boundary: retained facade can issue late SQL (not a one-shot admission)`
20. **L20:** `R6 adversarial concurrent callback SQL is queued, not rejected by production executor`
21. **L21:** `R7 delayed release after publication cannot authorize a new consumer after subscription expiry`
22. **L22:** `R7 CURRENT epoch change after capture withholds without restoring old authority`
23. **L23:** `R7 native granting rows: REVOKED, end=2026-10-28, accessible=false`
24. **L24:** `R7 native granting rows: ACTIVE, end=2026-10-26, accessible=false`
25. **L25:** `R7 native granting rows: ACTIVE, end=2026-10-28, accessible=true`
26. **L26:** `R7 real SQL with fixed A: expiry before/exactly A denies; after A authorizes that operation only`
27. **L27:** `R7 transfer/revocation between capture and publication withholds without writing history`

L15's title says snapshot lookup; its native witness is more precise: an **AccessShareLock on `health_snapshots_pkey`** waited behind REINDEX. The actual relation and lock witness, not the test title, determine the claim.

## C. Adversarial review

### Demonstrated counterexamples

**HIGH — noncooperating source writer bypass.** L11 pauses the actual route after its last source comparison and persisted lookup while O is held. A separate ordinary-role connection updates mileage to `4444.000` without O and commits. Health then commits one snapshot and all ten categories based on the old input. The route's trace count is checked not to advance during that write. Adding another comparison cannot exclude a later arbitrary writer. No universal protection is claimed.

**HIGH — direct output bypass under broad DML.** L12 inserts a Health snapshot using `qual_app` without API invocation or one-shot authority. It commits one snapshot and zero categories. The installed immutability trigger rejects later updates/deletes but does not authorize the original INSERT or require all categories. These are deliberately configured **local laboratory grants**, not a claim about installed production grants.

**HIGH — retained production SQL facade.** L19 retains the existing execute-only facade from a successfully committed/released production transaction executor, then calls it afterward. Mileage becomes `9876.000` outside the owned transaction. `lib/db/src/transactionDisposition.ts:125–134` binds raw Drizzle query methods; its documented cooperative callback restrictions are not a revoked-capability enforcement mechanism. L20 additionally shows simultaneous callback SQL gets queued rather than denied. These are deliberate violations of the executor's caller contract, not claims that an identified current route does this.

The 58-case V2 experiment protects its **own controlled `lease_guard` functions/effects**, not current public Health tables or the production leased SQL facade. A V2 PASS is therefore not a remedy for these three counterexamples.

### Source writer inventory and local admission mapping

The following is source enumeration, not a live deployment census. Prefix `API` means `artifacts/api-server/src`.

| Family / exact source anchors | Mutable resources / authority boundary | Local treatment |
|---|---|---|
| Health current/categories/explanation/recalculate; `API/routes/healthIntelligence.ts:179–251,298–337` | Reads root/configuration/catalog/maintenance/history/access/epoch; appends snapshots/categories; O plus separate consumer authorization, now same-T comparison. | Actual exported operation, real SQL/calculator/transactions. HTTP principal extraction is stubbed, not Clerk-qualified. |
| Owner state / classification reconciliation; `API/lib/garageAccess.ts:60–129,178–182` | O INSERT/row lock, U-FK/uniqueness, owner motorcycle classification updates. | Real O SQL and implicit U-FK competition. Full resolver/settlement route family is not executed or certified. |
| Root/legacy garage, purge and legacy ride; `API/routes/garage.ts:47–84,303–312,802–850,865–943` | Root/access population, trash/child teardown, Health deletion, legacy ride/mileage and receipts. | Ordinary root DML simulated directly. B1/B2 code unchanged; purge workflows not claimed qualified. |
| Sync root/child/clear; `API/routes/sync.ts:143–171,220–327,343–533,549–608` | Root/child/mileage, ownership/lifecycle/access population, sync state/receipts/claims. | Cooperating O and noncooperating DML schedules; not every sync HTTP branch. |
| Ride state machine/workers; `API/routes/ride.ts:143–191,436–470,525–593` | Sessions/rides/root mileage/sync/audits; final/probe distinctions matter. | Direct mileage schedule covers consumed input, not complete ride semantics. |
| Maintenance command and manual history; `API/routes/maintenance.ts:348–419`; `API/routes/history.ts:334–373`; `API/lib/maintenanceCommand.ts` | Workshop/credential/receipt/source records, manual history/corrections and root dependencies. | Real maintenance input change; underlying FK/index mechanisms; not workshop/auth/receipt end-to-end execution. |
| Components; `API/routes/components.ts:129–148,457–565` | Component/evidence/transition/profile links; O/access checks and wider resource graph. | Not activated as Health inputs or executed as a lifecycle campaign. |
| Billing/ownership; `API/routes/billing.ts:200–257,296–345`; `API/routes/ownership.ts:214–240,332–415` | Entitlements/subscriptions, owner membership and ownership epochs; can affect access without score authority. | Real granting/epoch/owner SQL and fixed-A checks; provider callbacks/complete transfer not executed. |
| Passport/sale GET composition; `API/routes/passport.ts:299–309,486–490`; `API/routes/saleListing.ts:359–365` | Persisted Health consumers can still initialize O/reconcile through their broader request. | Not used as no-mutation acquisition endpoints; no live public-share calls. |
| AI/OCR, account/bootstrap/import/deletion; `API/routes/ai.ts:122–123,660–697`; `API/routes/account.ts:110,199,255`; retained production-readiness review §3 | Indirect confirmed maintenance/receipt/access/history dependencies and user/owner lifetime. AI is not a Health calculation authority. | Not executed; account-deletion tests are not counted toward H4. |
| Scheduled trash/ride/media/private-object/credit/discard work; `API/index.ts:32–99` | Background teardown/recovery and indirect writer resources. | Application boot/schedulers not started. Their source existence is not evidence of local active processes. |
| Catalog/import/admin, migrations and tests | Catalog sources/facts/configurations and privileged structural/data changes; broader than owner O. | Existing migrations run only on the new cluster. No catalog importer/admin app invoked. Test-only actors are named separately; arbitrary direct SQL is intentionally simulated. |
| Old/external/provider actors, DBA, same-UID owner | Potential bypasses outside cooperating entry points. | No production roster claim. Local TCP disabled/HBA restricted/private directory; same-UID/admin remains capable. No process search is used to assert universal exclusion. |

Previously retained expanded writer roster and production-readiness source review remain contextual evidence, not deployed-build attestations. No cutover, old-process drainage, privilege activation or issuer migration occurred.

## D. Verification results

### Final target and isolation

- PostgreSQL **17.11 / 170011**, existing verified Nix binary `/nix/store/75j5gfpk6889ziq91cx86pvkicq18khs-postgresql-17.11/bin`.
- Final system identifier **7701314809946423266**, postmaster PID **4074**, fresh private directory `/tmp/rhp-oI9ATB`, disposable database `phase2_test_qualification`.
- SCRAM authentication; socket directory/data directory mode 0700; TCP listeners `[]`; `listen_addresses=''`. No inherited database URL/configuration is forwarded.
- Native guard validates the private socket, exact database and permitted fixture roles before every pg Client connection. Parent validates the actual data/socket/system identity. Migration URL is generated and validated locally, never selected from workspace/RDS variables.
- The bootstrap `schema_target` receipt samples `postgres`; `H4_TARGET` independently samples the actual migrated **phase2_test_qualification** database and matches the same system identifier. These are not confused.
- Actual API PostgreSQL driver/executor are used for native cases, with the existing supported local pg package recorded by candidate dependency/lockfile hashes. Dependency binding and authenticated principal are replaced; no app startup, actual Clerk authentication or production role equivalence is claimed.
- Source-byte manifest is in `h4_candidate_identity`. It identifies local file contents/dependencies, not a Git revision, deployed artifact or unrecovered E1 manifest.
- Native observation window starts with postmaster start **2026-10-27T11:54:45.063Z** and ends with recorded stop/cleanup completion. Final log filesystem mtime, recorded in the summary, is an artifact upper-bound observation, not an invented server stop timestamp. Per-case `clock_timestamp()` is real PostgreSQL time; JS `H4_LOCAL_ROSTER.at` is controlled test time and must not be used as a wall-clock receipt.

### Results, not summed campaigns

| Check | Actual completed result |
|---|---|
| Final retained combined run | **239 passed, 0 failed, 0 skipped; 9 files.** Includes **27 native** cases and **212 database-free/pure/fake-driver** tests. |
| V2 guard regression immediately afterward, same cluster | **58 case records, PASS, issues=[]**. Separate from the 239 Vitest count, not represented as 297 Vitest tests. |
| Scoped production API types | `typecheck-scoped.log`: exit **0**. Real app import graph, package type roots, unique incremental cache; not an unscoped all-project typecheck. |
| Scoped harness types | `typecheck-harness-3.log`: exit **0**. Includes native suite/config/guard and real app graph; explicit installed pg declaration mapping is disclosed. |
| Relevant API build | `build.log`: exit **0**, actual existing API build; no application start or deployment. |
| New/changed MJS syntax | `syntax.log`: exit **0**. |
| Prior V2 report/log/baseline/integrity SHA-256 index | `prior-evidence-check.log`: all four **OK**, exit **0**. |
| During final run | Parent protected-file comparison: **650 files unchanged**. |
| Before-to-after edit integrity | **1,651 pre-existing files**; **1,646 unchanged**, precisely the five declared modified files, no unauthorized difference. See `final-integrity.json`; new harness files listed with hashes. |
| Cleanup | `serverStopped=true`, `backendsStopped=true`, `directoryRemoved=true`, failures=[]; native V2 fixture separately checks its pool/backend disposal. No non-disposable cluster is stopped or cleaned. |

Final command, working directory `/home/runner/workspace`:

```sh
node artifacts/api-server/src/test/health-local-lab/preflight.mjs \
  --bin /nix/store/75j5gfpk6889ziq91cx86pvkicq18khs-postgresql-17.11/bin \
  --h4-local > generated-artifacts/h4-local-20261027/final-retained.log 2>&1
# exit 0
```

The runner records the exact Vitest executable/config/arguments, current working directory, migration command/status, PostgreSQL utility commands/statuses, complete public installed-object definitions, per-file hashes, native wait/resource observations and final cleanup. Build/type commands and all attempt outcomes are indexed in `commands.md`.

### Failed/superseded attempts retained

- `attempt-1.log`: stopped before migration because the historical harness expected 64 entries; the checkout has 68. Reviewed all four additions before explicitly selecting 68 for this new mode. Not a database safety escape or a product test failure.
- `attempt-2.log`: 18 fixture setup failures, missing required permanent motorcycle identifier. No case reaches its intended production boundary. Corrected synthetic seed, not schema.
- `attempt-3.log`: 12 passed/6 failed. Includes two genuine stale-publication regressions, plus fixture/oracle problems: numeric-string mismatch, maintenance attempted as a role lacking REINDEX authority, allowed null versus undefined, and separate consumer NOWAIT outcome. These are distinguished rather than counted as six product defects.
- `attempt-4.log`: focused 18-case post-correction pass.
- `combined-1.log`: 104 passed/1 failed. Native setup's pre-imported real pg conflicted with an existing database-free guard self-test. Retained as runner failure; native setup made conditional rather than removing the self-check.
- `combined-2.log`: 116 passed plus 58 guard cases.
- `combined-3.log`: 235 passed/4 failed. Old fake-loader query counts and an atomicity control inheriting POST quota state needed fixture alignment. Quota behavior itself remains unchanged and separately tested.
- `combined-4.log`, `final-clean.log`, `final-clean-2.log`: 239 passed plus 58 guard cases. Later harness provenance refinements are included in **final-retained.log**, the accepted final-byte run.
- Earlier harness type attempts fail on declaration resolution/root scope, then on native pg's undocumented PID typing. They remain retained. Explicit declaration mapping plus validated runtime PID extraction resolves those typing issues without changing the driver.

### Native witnesses

`final-summary.json` extracts six independently observed blocker/waiter schedules: owner-state unique establishment; Health O versus ordinary O; O's implicit U-FK check; snapshot unique arbitration; REINDEX versus snapshot index acquisition; and the deliberately bounded relation wait. Each includes pg_blocking_pids, wait event, PID, transaction ID/resource and granted/waiting locks. SQLSTATEs actually exercised include 23505, 23503 and 55P03. **No 40P01 or general deadlock-freedom claim is inferred.**

The acknowledged-rollback tests inspect persisted state after both actors settle. ACK loss is explicitly injected **after real COMMIT**; complete persisted output remains while response value is withheld. Native backend termination is distinguished from that simulated lost acknowledgement. Pool release alone is never accepted as termination proof.

No application workflow was restarted and no signed-in UI/HTTP transport was verified: this scope isolates qualification from existing application processes and non-disposable databases. Build success is not a runtime startup claim.

## E. H4 disposition

1. **Design/readiness review:** retain **CLOSED AS DESIGN/READINESS REVIEW**, exactly the scope of `h4-protection-readiness/H4-CLOSEOUT.md:1–30`. This historical closure is not renamed protection closure.
2. **Bounded local verification:** **PASS for the listed tests and guard cases**, including reproducible counterexample characterization. This is not a claim that all local protection invariants passed.
3. **Bounded local protection sufficiency:** **NOT PROVEN / demonstrated bypasses remain.**
4. **Full production protection closure:** **OPEN, NOT QUALIFIED.**
5. **Original R1–R7 gates:** local facts/schedules have the bounded dispositions in section B. Their canonical matrix/gate statuses were not edited or globally closed. R4 exclusion/compatibility, production R6 integration/disposition and complete R3/R5 safety remain unestablished.

This follows actual acceptance language, not a generic disclaimer: `HEALTH-GATE-DEPENDENCY-MAP.md:104–112` requires **“conditional source proof justified by legitimate installed facts; missing/existing/duplicate state branches and implicit dependencies accounted for.”** Original R4 requires an actual roster with compatibility/storage linkage; R5 requires safe participant/outcome behavior, not timeout alone; R6 requires actual lease/disposal authority.

The final cluster supplies legitimate **local** installed facts, but the source proof is still insufficient: L11/L12 bypass protection and L19 escapes callback lifetime enforcement. Therefore even substituting this legitimate local environment for fact acquisition does not satisfy the original complete H4 protection criterion. Separately, no claim is made about a production runtime roster, installed grants or production transport. No need to return to RDS to understand or continue designing the local defect remedies.

H0–H20 remain unchanged; no H5/H6 advancement is made. H2 policy, F1 non-authorizing, B1 PARTIAL and separately unauthorized B2 remain preserved. Calculator **9.0.0**, Option B decisions, canonical motorcycle identity, timestamp/odometer/source-history authority and immutability remain unchanged.

## F. Specific remaining blockers

| Kind | Evidence-supported blocker | Smallest next decision/work boundary |
|---|---|---|
| Code/design | L11: non-O writer changes consumed source between comparison and output. | Approve a bounded design for a common enforceable source/publication admission boundary, enumerating affected writer families and exclusions. No silent global lock, new role model or all-writer rewrite. |
| Code/design | L12: ordinary broad-DML role can bypass controlled complete publication. V2 protects a separate experiment, not current Health tables. | Separately approve the exact API-controlled function/privilege integration contract and its compatibility obligations before any production-role or migration artifact change. |
| Code/design | L19/L20: production callback facade is cooperative, not revoked/one-shot; late/concurrent callers are outside its supported contract. | Decide the exact executor/adapter scope permitted for lifetime enforcement, including shared-writer compatibility. Do not change the common D1 executor under a Health-only correction without that scope. |
| Qualification | No universal ordinary-writer victim/deadlock proof, all catalog/membership schedules or qualified production timing bound. | After the protection boundary is selected, extend this disposable harness to its exact admitted writer graph and accepted failure contract. No arbitrary timeout-as-safety conclusion. |
| Qualification | No trusted production one-shot issuer, restart-safe ACTIVE/UNKNOWN authority, real transport-loss or installed cutover proof. Existing restart/purge experiments do not prove this Health issuer contract. | Specify accepted restart/disposition and exclusive-lease integration before claiming those tests; persistent new authority bookkeeping is a reserved decision, not an inferred fixture. |
| Scope limit | Actual deployed schema/roles/issuer roster/HTTP transport and provider equivalence remain unobserved. | Needed only for a future production-equivalence claim under separate authority; **not a reason to stop already authorized local engineering**. No external access requested here. |

No local isolation failure, wrong-target incident, unexplained integrity difference or flaky final case was observed. The listed fixture/runner failures were corrected and retained. All legitimate local work for the present cooperative boundary was executed; stronger common-boundary implementation stops at the brief's reserved architecture/privilege decision boundary.

## G. Authority confirmation

- No RDS/external database, production infrastructure or production credentials were accessed/requested.
- No cloud resource/security-group/production diagnostic/migration/cutover action occurred.
- Database creation, migration, synthetic writes, fault injection, REINDEX and shutdown were confined to fresh private disposable clusters created by this launcher.
- No Git mutation, commit/amend/fetch/rebase/reset/branch/remote operation, deployment, publication or transfer to Main occurred.
- No formal task-completion retry, task metadata change or reconciliation action occurred. The overall Health task remains incomplete because the protection blockers above remain.
- The user retains exclusive authority over Agent Task → Main transfer. Local evidence is not transfer authorization.
