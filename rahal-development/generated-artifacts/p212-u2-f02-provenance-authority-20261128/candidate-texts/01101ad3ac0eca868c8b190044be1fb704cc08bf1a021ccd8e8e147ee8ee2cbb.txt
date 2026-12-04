# Health V9 Final Implemented-Boundary Closure

> **Current decision — snapshot identity policy, 2026-10-03:**
>
> **SNAPSHOT IDENTITY POLICY: PASS — OPTION B ADOPTED.** The user now explicitly rejects generic revision alone as a cause of Health snapshot identity. See §23 and the dedicated policy document. Production behavior has not changed.
>
> **OVERALL ENGINEERING VERIFICATION: unchanged, BLOCKED.** This single gate does not reopen the completed surgical fix or start another remaining gate.
>
> **ENVIRONMENT READINESS: BLOCKED.** No legitimate project build domain is available. This is a separate external prerequisite, not the reason engineering verification fails.
>
> **Section 23 records the latest policy decision. Sections 1–22 remain prior execution/investigation records; their counts are not new runs.**

## 1. Decision and Corrected Scope

**BLOCKED — partial verification of current implemented boundaries.**

This report supersedes the previous gate's scope, not its recorded executions. Unimplemented Regional Context lifecycle and future unit/money/pressure behavior are **not Health defects and not blockers here**. Current blockers are the legitimate build-domain prerequisite and remaining depth gaps in current-operation mutation/concurrency verification.

No application implementation or protected file changed. This gate extends the separate `healthV9DeepClosure.integration.test.ts` and adds this report. No next phase starts.

## 2. Revision and Runtime

Base revision: `4b12eb71dc9d64103afcefc130c1b3f454f041f8`; initial tree clean. Final execution uses that revision plus the separate test changes. Date: 2026-10-03 UTC.

Node v22.22.0; pnpm 10.26.1; Vitest 3.2.4; ICU 76.1; runtime tzdb 2024b; timezone UTC. The new integration suite freezes only JavaScript Date at `2026-10-03T03:00:00.000Z`; network timers and DB transactions remain real.

DB tests use the existing `src/test/phase1Harness.ts`: disposable PostgreSQL databases, guarded against production names, committed migration chain applied and reapplied, HTTP fixture authentication and teardown. No production data is tested or repaired. DB server version was not captured.

## 3. Frozen Hash Verification

Each value below is the **expected approved hash, observed before work and observed after all execution**, identical in all three cases. The test-file hash uses the user's expressly approved correction.

| Protected file | Expected = before = after SHA-256 | Result |
|---|---|---|
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` | PASS |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` | PASS |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026` | PASS |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` | PASS |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` | PASS |

`sha256sum` was used on all five paths; `git diff --check` passed. Hash equality alone does not certify behavior.

## 4. Actual Input Boundary

Primary trace: `artifacts/api-server/src/routes/maintenance.ts:60–138` and `artifacts/api-server/src/routes/healthIntelligence.ts:80–165`.

| Input | Actual origin/transformation |
|---|---|
| Configuration | Motorcycle's saved configuration ID → persisted configuration row → applicability tuple; not request-selected replacement |
| Maintenance applicability | Saved tuple, manufacturer source/version/fact applicability, conflicts and recorded completion history via real maintenance loader |
| Evidence | Maintenance schedule state yields system compliance evidence; completed component work contributes only with mapped completion provenance; maintenance records contribute service-history evidence |
| Mileage | Loaded motorcycle `current_mileage`, numerically interpreted by frozen adapter; completion mileage feeds decay |
| Ownership | Current owner/epoch and start time from `motorcycle_ownerships`; epoch is fingerprint/persistence/access context, not a calculator evidence claim |
| Calculation time | Server `new Date()`; explicit `asOf` reaches calculator; fingerprint uses 15-minute bucket |
| Version | Frozen `HEALTH_CALCULATION_VERSION` 9.0.0; client body does not select version |
| Authority/provenance | Frozen adapter maps completion verification, distinguishes system schedule versus actual service; preserved in calculator evidence |
| Uncertainty | Active history DAMAGE/INCIDENT events contribute warning codes and uncertainty count; applicable maintenance conflicts contribute conflict/warning input |
| Limitations | Frozen calculator derives missing evidence, insufficient-evidence statuses, coverage/confidence and bounded explanations; no presentation field supplies scientific certainty |
| Fingerprint | Motorcycle revision/mileage, ownership epoch/start, maintenance excluding volatile asOf, safe evidence, active history event types, version and time bucket |

The calculator receives asOf, currentMileage, evidence, conflicts, warnings and uncertaintyEvents. Configuration and epoch affect loader/fingerprint/access rather than being interchangeable calculator fields.

Unsupported `operatingCountry`, `operatingMarket`, `displayCurrency`, `displayUnit`, locale, formatting locale, displayTimezone and timezone queries are tested as ignored parameters, **not implemented settings**. Full captured loader output, V9 argument object, response and DB manifest remain equal. Combined market/language query includes required variant; saved configuration still controls applicability.

## 5. A — Closed Current Boundaries Within Executed Scope

“Closed” here means the named assertions passed, not that the entire gate passes.

| Boundary | Executed evidence |
|---|---|
| Frozen deterministic calculator | Existing 4-test file unchanged; insufficient/partial evidence and provenance behavior retained |
| Server score/version authority | Existing Phase 9/integrity checks plus new submitted `overallScore=100` / forged-version POST returns exact server baseline |
| Real maintenance→Health chain | Phase 7 and Phase 9 integration; new call-through spies compare complete real loader and calculator arguments |
| Unsupported inputs | Ten independent/joint presentation query cases preserve actual inputs and DB rows; five unsupported context write payloads reject with no calculator call |
| Snapshot integrity | Real immutability triggers, historical/epoch reads, explicit purge checks in existing suites; new full-row manifests |
| Duplicate request behavior | Existing coalesced recalculation; new six concurrent Health reads return same result and snapshot |
| Credit operation isolation | Actual reserve/commit/refund transactions followed by exact Health input/response/row comparisons |
| Current readiness | Actual HTTP healthz/readyz against disposable migrated DB, not a stub |

Full manifests include motorcycles, ownerships, maintenance records, generic history, health snapshots and category rows. Domain-bearing timestamps, IDs, fingerprints, versions and revisions are not removed.

## 6. Maintenance, Mileage and Positive Controls

Phase 7: 12 tests; Phase 9: 17; odometer authority: 14. These exercise existing source applicability, saved tuples, completion/provenance and legitimate mileage/evidence paths. New loader comparisons leave canonical labels, saved market/language and maintenance rows intact.

The new positive control uses the real calculator with empty versus manufacturer-backed brake evidence and obtains different output; existing Phase 9 cases additionally exercise DB-backed maintenance state/provenance changes. The test does not replace Health with a constant mock.

## 7. Snapshots, Ownership and Access

Frozen route persistence (`healthIntelligence.ts:168–222`) uses existing lookup, owner access recheck, owner-locked snapshot insertion and unique-fingerprint convergence. History/Passport have their existing epoch boundaries.

Executed Phase 9, integrity, ownership-transfer privacy and Phase 1 cases cover old-owner access, historical retention, wrong epoch/owner proposals, locked/deleted access, unauthorized snapshot UPDATE/DELETE rejection and explicit purge. The new suite denies another account even with forged presentation and compares full snapshot/category rows after ignored inputs and rejected writes.

These results do not substitute for the outstanding Health-calculation-versus-transfer commit-order race (§11).

## 8. AI, Scanner, Credits and Storage

The existing 18-test integrity integration suite exercises actual AI protected-field rejection, Scanner/OCR acceptance authority, stale proposals, duplicate request replay, credit reservations/terminal transitions and deletion-versus-acceptance locking. Some storage/provider I/O uses existing test adapters; this is not a live external-storage certification.

New credit reserve/commit/refund tests use actual DB/domain functions and compare complete canonical manifests, actual subsequent Health inputs and responses. These operations do not change the observed Health truth.

The existing four-test storage closure selection passed. It is not a full proof that every storage cleanup/generation, downgrade, subscription tier or paid-state transition preserves Health manifests. Prior integrity tests cover retained-value behavior, but not every requested commercial transition with the same full Health oracle. This remains a current-boundary verification limitation.

## 9. Existing Sync and Replay

Executed `phase1.integration.test.ts` (26 tests), Phase 8 (8), integrity replay cases and mobile Health cache tests. Real `/sync/mutate` and `/sync/pull` use DB transactions, operation identity, clear-epoch and expected-revision checks; no context command was added.

This demonstrates existing selected replay/revision/ownership behavior. It does **not** execute every Health-related durable command replay while independently varying locale, timezone, unit and currency. Ignored HTTP Health parameters and cache cleanup tests are not a substitute for that full command-path matrix. The missing matrix is current verification work, not a request to implement future context sync.

## 10. Falsification Controls — Scope and Results

Ten added controls each:

1. Obtain real HTTP/DB observations.
2. Pass the same oracle on the unmodified observation.
3. Inject one named fault into a structured clone of that observation.
4. Require the oracle to throw on the broken observation.

| Controlled fault | Failing assertion |
|---|---|
| Trust submitted score | Exact response versus server baseline |
| Trust submitted version | Exact response/version versus baseline |
| Historical overwrite | Snapshot-row manifest equality |
| Accept wrong owner | Allowed denial status must be 403/404 |
| Accept wrong epoch | Snapshot ownership-epoch row equality |
| Unauthorized deletion | Snapshot manifest cardinality/content equality |
| Presentation changes mileage | Complete calculator-input equality |
| AI accepts protected fields | Actual AI rejection code must remain `AI_DOMAIN_WRITE_FORBIDDEN` |
| Scanner promoted to manufacturer evidence | Complete evidence/input equality |
| Commercial tier alters truth | Exact Health response/confidence equality |

All ten controls passed by detecting their respective corruptions. **They are observation-channel fault controls, not source-code mutants or route-guard bypass tests.** They demonstrate oracle sensitivity, not that all corresponding executable mutations are reachable and killed through the actual operation path. No test-runner failure is hidden: the expected assertion failures are caught by `toThrow()` in those ten named tests.

Therefore this report does **not claim full H03 closure**. In particular, wrong-epoch acceptance, Scanner promotion and tier influence have not been injected into their real command execution paths. Frozen files were not modified, even temporarily.

## 11. Current Concurrency — Partial

Executed real PostgreSQL/HTTP concurrency:

- Existing duplicate recalculations converge to one snapshot.
- New six simultaneous Health reads race an actual forbidden snapshot UPDATE; reads match baseline, UPDATE fails immutable trigger, rows remain identical.
- Existing integrity suite includes credit terminal-operation races, Scanner duplicate operations and deletion-versus-receipt-acceptance with a real lock barrier.
- Existing suite also races unsupported PATCH rejection with a Health read; this is fail-closed input testing, not a context transaction.

Not newly demonstrated with deterministic barriers: Health calculation versus legitimate maintenance mutation, versus ownership transfer, versus deletion/locking, and stale-epoch calculation versus current request. Existing operations are present; these missing race proofs are **current verification gaps**, not future-region gaps and not proven defects.

## 12. Edge Cases

Executed suites cover empty/partial/conflicting evidence, insufficient coverage, zero-mileage behavior, duplicate requests, immutable history, wrong owner/epoch, access locks/deletion and server rejection/ignoring of submitted Health truth. New view cases retain UNKNOWN configuration semantics and unsupported context writes reject.

No new numeric/business policy or pressure semantics was introduced. This report does not claim exhaustive property/fuzz coverage beyond the selected suites.

## 13. Exact Execution

Final combined command (workspace root):

```sh
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/lib/healthEngine.test.ts src/test/phase9.integration.test.ts src/test/healthIntegrityGate.test.ts src/test/healthIntegrityGate.integration.test.ts src/test/healthV9DeepClosure.integration.test.ts src/test/phase7.integration.test.ts src/test/phase8.integration.test.ts src/test/phase1.integration.test.ts src/test/odometer-authority.integration.test.ts src/test/ownership-transfer-privacy.integration.test.ts src/test/storage-closure.test.ts
```

Final output: **11 files passed; 144 tests passed, 0 failed, 0 skipped; exit 0**. Start 03:40:44 UTC, duration 48.97s. No xfail reported. Local log `/tmp/health-final/final-tests.log`.

| File relative to API package | Tests |
|---|---:|
| `src/lib/healthEngine.test.ts` | 4 |
| `src/test/phase9.integration.test.ts` | 17 |
| `src/test/healthIntegrityGate.test.ts` | 8 |
| `src/test/healthIntegrityGate.integration.test.ts` | 18 |
| `src/test/healthV9DeepClosure.integration.test.ts` | 32 |
| `src/test/phase7.integration.test.ts` | 12 |
| `src/test/phase8.integration.test.ts` | 8 |
| `src/test/phase1.integration.test.ts` | 26 |
| `src/test/odometer-authority.integration.test.ts` | 14 |
| `src/test/ownership-transfer-privacy.integration.test.ts` | 1 |
| `src/test/storage-closure.test.ts` | 4 |

Separate mobile command:

```sh
pnpm --filter @workspace/rahal exec node --experimental-strip-types --test tests/health-context.test.ts tests/health-localization.test.ts tests/health-cache-cleanup.test.ts
```

**33 passed, 0 failed/skipped/cancelled/todo; exit 0**, log `/tmp/health-final/mobile.log`. Not added to the API run as a fictional combined count.

| Actual check command | Final exit/result |
|---|---|
| `pnpm run typecheck` | 0 |
| `pnpm run build` | 1; typechecks pass, mobile build domain absent |
| `pnpm --filter @workspace/api-server run typecheck` | 0 |
| `pnpm --filter @workspace/api-server run build` | 0 |
| `pnpm run verify:architecture` | 0; generated artifacts match and 64 migrations verified |
| `pnpm run verify:migrations` | 0; 64 ordered/journaled migrations |

Readiness calls run inside the new integration file: `/api/healthz` → 200 `{status:"ok"}`; `/api/readyz` → 200 `{status:"ready"}`. This certifies that disposable runtime only, not production.

## 14. Failed Attempts and Build Prerequisite

The first current run of the 11-file command also passed 144 tests. Initial workspace/API typechecking then exposed TS2352 in the added test: inferred optional keys were cast to `Record<string,string>`. The test's `views` collection was explicitly typed and the cast removed. No application assertion or production type was weakened.

Initial exits: root typecheck 2; API typecheck command 1; root build 1 at typecheck. After the type-only correction, the full 144-test command and typechecks reran successfully. The final root build progressed to the separate domain failure. Local attempt logs remain `/tmp/health-final/tests.log`, `typecheck.log`, `api-typecheck.log`, `build.log`; final logs use `final-` prefixes.

Final build error:

> No deployment domain found. Set REPLIT_INTERNAL_APP_DOMAIN, REPLIT_DEV_DOMAIN, or EXPO_PUBLIC_DOMAIN

Environment inspection found no configured supported build-domain value. Deployment metadata returned no published URL and `isDeployed:false`. The user confirmed **none** when asked for an existing project domain. No domain was invented, no runtime-managed variable overwritten and no deployment started.

The remaining prerequisite is a legitimate project domain supplied through the supported build environment. It cannot be repaired with code or a fake hostname in this gate.

## 15. B — Future Regional/Global-First Boundaries

The following are neither current Health defects nor current-gate blockers:

- operatingCountry/operatingMarket lifecycle and accepted transactions;
- regional UNKNOWN/CLAIMED/STALE/DISPUTED/SUPERSEDED persistence;
- regional revision, replay identity, successful two-device races, event/job dispatch or cache invalidation;
- full Global-First exact physical-unit and monetary presentation matrix;
- pressure semantics.

Their future gates remain required after separately authorized implementation/policy work. Ignored request fields are not evidence that those features exist and are not labeled PASS.

## 16. Remaining Current-Gate Work

The missing domain alone prevents PASS. Independently, closure still needs:

1. Executable operation-path mutation controls beyond corrupted-observation sensitivity.
2. Deterministic barriers for the current Health/maintenance, transfer, deletion/locking and stale-epoch races.
3. Full current replay-presentation cross-product and Health manifests around commercial/storage transitions.

These are disclosed unexecuted checks, not silently skipped runner tests. No unresolved application defect was established by the selected passing runs, but untested behavior is not certified.

## 17. V2 and Production Status

Health V9 stays 9.0.0. Health V2 is not activated or approved. No scientific model, global foundation, localization, entitlement, catalog expansion or commercial feature was implemented.

Overall project production readiness is **not established**. No production deployment/data/readiness verification occurred.

## 18. Final Gate

**HEALTH V9 IMPLEMENTED-BOUNDARY CLOSURE: BLOCKED.**

Protected files match; the stated regression/input/snapshot/access/credit/readiness subsets passed. Future regional gaps have been removed from the decision. Legitimate build configuration and the specifically identified current verification gaps remain.

Stop after this report; no next product phase starts automatically.

## 19. Remaining-Depth Verification — Current Evidence and Decision

### Scope and preservation

Governing brief: `attached_assets/Pasted-RAHAL-HEALTH-V9-REMAINING-VERIFICATION-DEPTH-The-curren_1790999197308.txt`.

Base revision `e62a08f68609407be42903c15cd08d7cc0222516`. Changes are verification tests and this report only; no production source, migration, deployment setting or protected file changed. All five SHA-256 values in §3 matched again before and after this work. No build domain was requested again, invented or configured.

### HIGH: authorization recheck does not reject missing access

**Evidence:** `artifacts/api-server/src/lib/garageAccess.ts:121–128` returns `undefined` when the motorcycle no longer belongs to the caller or is deleted. `artifacts/api-server/src/routes/healthIntelligence.ts:178–187` awaits that function but discards its return before returning a persisted snapshot. The snapshot-insert transaction repeats the unchecked call at lines 192–195.

The two new regressions pause a real HTTP Health request at its **second** `lockGarageOwner` call, after maintenance loading and calculation and before the persistence access recheck. A controlled promise gate, not a sleep, determines ordering. A real transfer or revision-checked DELETE then commits before the Health request resumes.

Observed:

- **Transfer:** transfer confirmation returns 200; new-owner Health returns 200. Two distinct ownership-epoch snapshots exist, and the original snapshot is byte/value-identical. Nevertheless, the resumed old-owner Health request returns **200**, not the required 404.
- **Deletion:** revision-checked DELETE returns 204; original snapshot rows remain identical. Nevertheless, the resumed request returns **200**, not 404.

These fail without any authorization mutant enabled. They are real regression failures, not expected-failure tests. Neither demonstrates a cross-owner snapshot overwrite; the demonstrated defect is failure to revoke an already-calculated request at the explicitly implemented access recheck. The analogous unchecked insertion branch is a code-grounded risk, not an executed proof of unauthorized insertion.

**Safest proposed remedy, not implemented:** require the recheck to return an accessible motorcycle and validate the loaded ownership epoch against current ownership under the relevant lock before either returning or inserting a snapshot. Add cold-cache insertion races as well as these existing-snapshot races. Do not rewrite existing snapshots or alter the calculator.

That remedy requires a separately authorized change to the frozen `healthIntelligence.ts`; this verification turn leaves it untouched.

### Executable mutation controls

All entries below execute operations against real HTTP and/or disposable PostgreSQL. The old ten captured-observation controls remain labeled separately and are not counted as executable mutants.

`D` below means `artifacts/api-server/src/test/healthV9DeepClosure.integration.test.ts`; `I` means `artifacts/api-server/src/test/healthIntegrityGate.integration.test.ts`.

| Family | Exact test / boundary and injected change | Baseline and observed kill |
|---|---|---|
| A: submitted score | D, `operation mutant: trusts submitted score in real HTTP response`; test-server `res.json` interception on actual recalculation injects submitted score | Same POST normally produces server score; injected HTTP result 100 causes the server-truth oracle to throw |
| B: submitted version | D, corresponding `version` case; same actual response boundary injects client version | Normal version is 9.0.0; injected `client-forged` causes same oracle to throw |
| C: snapshot overwrite | D, `operation mutant: disabled DB immutability guard permits update`; real UPDATE with immutable trigger disabled transaction-locally | Normal UPDATE throws immutable error; broken guard permits changed row, full snapshot comparison throws; transaction rolls back |
| D: wrong owner | D, `operation mutant: authentication resolves the foreign caller as the owner`; intercept actual identity function used by Health request | Foreign caller normally denied; injected identity returns 200 and denial assertion throws |
| E: wrong epoch | I, `operation mutant: ignoring Scanner epoch validation is detected on actual commit`; intercept `resolveScannerAccess`, omit expected epoch | Same stale proposal normally returns 409; bypass commits with 201 and one real maintenance row; 409 oracle throws |
| F: unauthorized deletion | D, `operation mutant: disabled DB immutability guard permits delete`; disable actual snapshot trigger, then execute DELETE without purge authorization | Normal DELETE denied; child rows first removed under explicit test-transaction purge authorization, then that authorization disabled before parent DELETE; parent succeeds only with broken trigger and snapshot manifest comparison throws; rollback restores all |
| G: AI protected field | D, `operation mutant: AI guard bypass reaches the real downstream handler`; registered middleware forwards to actual guard normally, calls `next()` under test-only fault | Actual protected-field POST normally emits `AI_DOMAIN_WRITE_FORBIDDEN`; bypass reaches downstream handler, same rejection-code assertion throws |
| H: Scanner authority | I, `operation mutant: Scanner acceptance mapping promotes a real inserted record`; call real insert helper then alter its inserted row inside actual acceptance transaction to document-verified authority | Real accepted control is owner-recorded/SELF_REPORTED; mutated commit returns 201 and persisted mapping fails the same provenance assertion |
| I: commercial input effect | D, `operation mutant: commercial transaction changes canonical mileage`; wrap actual credit-account reconciliation with a DB mileage side effect | Normal reconciliation leaves manifest identical; injected mileage 1000→1001 causes full canonical manifest equality to throw |
| J: credit input effect | D, corresponding `credit` case; wrap actual reserve/replay transaction with same DB side effect | Normal operation leaves manifest identical; injected committed mileage changes manifest and oracle throws |

These are controlled dependency/transaction/response-path faults, not source mutations of frozen files. The assertion failures are explicitly required with `toThrow`, not `xfail`. Normal controls and injected operations both run.

Limits: A/B prove HTTP result authority, not corrupt-version persistence. E is Scanner epoch validation, not a separate Health-history epoch-guard mutant. G proves protected-field guard bypass detection, not a successful downstream Health write. I/J prove detection of accounting-operation effects on canonical input, not every tier-specific scoring branch or storage implementation. No full production mutation score or complete H03 claim is made.

### Deterministic races

All three new barriers are in D, with actual PostgreSQL transactions and HTTP operations. They pause immediately before the second owner-lock acquisition and call the real lock after release. The first lock is inside maintenance loading; pausing there alone would not exercise the post-calculation recheck.

| Test | Ordered operations and state assertions | Result |
|---|---|---|
| `deterministic barrier: maintenance commit during Health read retains both captured histories` | Baseline snapshot → calculated request paused → real sync maintenance-record commit → release → next Health read. Paused result equals prior result; next result changes; two distinct fingerprints; old snapshot unchanged; exactly one maintenance record | PASS; demonstrates observed capture/order behavior, not a new linearizability policy |
| `deterministic barrier: transfer rejects old loaded calculation and permits new epoch` | Baseline snapshot/epoch → old-owner request paused → real transfer commit → release plus current-owner request → compare both snapshots/epochs and responses | FAIL: old request 200 instead of 404; history preservation and new-owner response assertions pass |
| `deterministic barrier: deleted bike cannot complete an already-loaded Health read` | Baseline snapshot and revision → calculated request paused → legitimate revision-checked DELETE → release → compare snapshot rows and response | FAIL: resumed request 200 instead of 404; deletion and unchanged-snapshot assertions pass |

The transfer case also exercises a stale-epoch request alongside a current-owner/current-epoch read. It remains failed, not independently “closed.” Earlier simultaneous duplicate-request tests and forbidden UPDATE races still pass but do not newly establish deterministic-barrier coverage of duplicate recalculation or legitimate purge-versus-read. Lock-only entitlement races, complete revision/ownership manifests for every race, and cold-cache stale insertion remain unclosed. No accepted policy was invented to make the failed rechecks pass.

### Replay/presentation combinations actually executed

Five parameterized D tests, `real sync replay and Health history ignore presentation %j`:

- locale=ar
- formattingLocale=tr
- timezone=Europe/Istanbul
- displayUnit=mi
- displayCurrency=TRY

Each creates a distinct motorcycle and executes:

1. A real current-clear-epoch, expected-revision nickname mutation without presentation query.
2. Replay and duplicate replay with the listed query: both 200.
3. Same operation identity, changed nickname: 409.
4. New operation identity, stale revision: 409.
5. New operation identity, clearEpoch=99: 409.
6. Current Health GET, historical Health GET and recalculation with query: identical to their baseline.
7. Exact snapshot-row equality after all requests.

All five cases passed. These are **individual presentation dimensions**, not every Cartesian combination. The tested clear epoch is sync reset epoch, not ownership epoch. Initial mutation under every query, every durable command family, complete ownership-row manifests per cell and application preference-store reconstruction were not exercised. Ignored API query parameters are not advertised as persisted presentation preferences.

### Commercial/storage evidence

D adds `retained-value downgrade, recovery and upgrade leave the full Health manifest unchanged`. Real account reconciliation, reserve and abandoned-credit recovery run in actual DB transactions. The fixture changes real entitlement rows to active/revoked/active; this is not a billing-provider webhook test.

After each operation the test compares:

- full motorcycles, ownerships, maintenance records, generic history, snapshot and category rows;
- actual Health response;
- actual calculator input including evidence/authority;
- actual maintenance loader result.

Reserve, initial upgraded reconciliation, downgrade reconciliation, lease recovery and upgrade reconciliation all preserve that manifest. Recovery additionally proves operation status REFUNDED. Earlier reserve/commit/refund checks remain passing.

New Scanner mutants use separate owners and motorcycles so credit use cannot consume the existing suite's shared wallet.

Storage generation/finalization/cleanup has **not** been closed with the same full Health manifest. Existing four storage-adapter tests passed, but use a provider double and are not equivalent to real upload/finalization/cleanup noninterference. Billing-provider transition coverage is likewise not claimed. These are remaining current verification gaps, not future-feature requirements.

### Final executions

Final command:

```sh
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/lib/healthEngine.test.ts src/test/phase9.integration.test.ts src/test/healthIntegrityGate.test.ts src/test/healthIntegrityGate.integration.test.ts src/test/healthV9DeepClosure.integration.test.ts src/test/phase7.integration.test.ts src/test/phase8.integration.test.ts src/test/phase1.integration.test.ts src/test/odometer-authority.integration.test.ts src/test/ownership-transfer-privacy.integration.test.ts src/test/storage-closure.test.ts
```

**Exit 1. 11 files: 10 passed, 1 failed. 163 tests: 161 passed, 2 failed, 0 skipped.** Start 2026-10-03 03:56:19 UTC; duration 39.14s. No xfail, no excluded regression. Local log `/tmp/health-depth/final-isolated.log`.

| API test file | Final passed / failed |
|---|---:|
| `src/lib/healthEngine.test.ts` | 4 / 0 |
| `src/test/phase9.integration.test.ts` | 17 / 0 |
| `src/test/healthIntegrityGate.test.ts` | 8 / 0 |
| `src/test/healthIntegrityGate.integration.test.ts` | 20 / 0 |
| `src/test/healthV9DeepClosure.integration.test.ts` | 47 / 2 |
| `src/test/phase7.integration.test.ts` | 12 / 0 |
| `src/test/phase8.integration.test.ts` | 8 / 0 |
| `src/test/phase1.integration.test.ts` | 26 / 0 |
| `src/test/odometer-authority.integration.test.ts` | 14 / 0 |
| `src/test/ownership-transfer-privacy.integration.test.ts` | 1 / 0 |
| `src/test/storage-closure.test.ts` | 4 / 0 |

The pre-existing selected tests are green; the two newly added access-race assertions are intentionally retained as ordinary failing regression tests. This is not an overall passing execution.

`pnpm run typecheck`: exit 0 after final code changes; includes API and mobile checks. Log `/tmp/health-depth/final-isolated-types.log`.

Separate unchanged mobile command from §13: 33 passed, 0 failed/skipped, exit 0, log `/tmp/health-depth/mobile.log`; not aggregated with API results.

API build, architecture and migration verification passed in the prior execution recorded above; they were not rerun for these test-only changes. Real disposable DB readiness is still included in D and passed in the final command. Workspace build was not retried against the known unavailable legitimate domain. No runtime application workflow or UI changed.

### Failed attempts retained

- First 39-test run: 37 passed / 2 failed. AI spy installed after Express registration did not replace the registered handler; parent snapshot DELETE met a separate category FK. Corrected test registration and explicitly authorized child cleanup, with transaction rollback.
- Second 39-test run: 39 passed, exit 0. This preceded broader replay/race additions; it is not final gate evidence.
- 46-test run: 45 passed / 1 failed. Frozen Date made transfer expiry precede DB-created time. Fixture clock aligned to DB time for transfer only.
- Two-file 66-test run: 64 passed / 2 failed. Scanner workshop promotion met a real workshop-reference constraint; changed mutant to document verification. Transfer closure timestamp still preceded DB-started ownership; advanced fixture clock at confirmation.
- First 163-test combined run: 162 passed / 1 failed. Barrier was initially before maintenance loading; corrected it to the second lock, **without weakening the expected capture-order assertion**.
- Two-file 69-test run: 67 passed / 2 failed. Correct barrier exposed the transfer/deletion access failures.
- Next 163-test run: 158 passed / 5 failed. Two access failures plus three shared-wallet exhaustion failures caused by added Scanner mutants. Isolated the new mutant fixtures instead of changing credit policy or assertions.
- Final 163-test run: 161 passed / 2 failed, exactly the access regressions above.

Attempts are stored locally under `/tmp/health-depth/`; those temporary logs are not a durable published artifact. Before/after rows are captured and asserted inside the tests, not exported as a full standalone manifest bundle.

### Separate final statuses

**ENGINEERING VERIFICATION: BLOCKED.** A reproducible current Health authorization defect remains, and the explicitly listed depth gaps are not certified. Fixing the defect requires permission to change frozen production code. Full completion of the requested verification matrix is not claimed.

**ENVIRONMENT READINESS: BLOCKED.** Workspace build requires a legitimate project domain that is unavailable. This prerequisite remains separate even if the engineering defect is later fixed.

No Regional Context, Global-First, unit/money/pressure semantics, entitlement policy, V2 activation, deployment or next phase was implemented.

## 20. CONFIRMED DEFECT AND SURGICAL FIX

### Authorization and exact scope

Governing brief: `attached_assets/Pasted-RAHAL-AUTHORIZE-SURGICAL-FIX-FOR-CONFIRMED-HEALTH-V9-AU_1791000069437.txt`.

Base revision: `d5e04975047b76042f58b0abb5838322024cb1da`.

The user authorized a controlled exception for **only** `artifacts/api-server/src/routes/healthIntelligence.ts` among protected production files. That is the only production file changed. Separate nonprotected test files and this report were updated. `healthEngine.ts`, `healthEngine.test.ts`, `HealthContext.tsx` and `healthPhase9.ts` remain byte-for-byte unchanged.

### Confirmed defect, race sequence and detection

The affected shared path serves current Health GET and POST recalculation. Before this fix it awaited access resolution but ignored the missing result, both before a cached snapshot lookup and before snapshot insertion. Its preliminary recheck and lookup were also outside the insertion transaction.

The unchanged-intent regressions detected this sequence:

1. Old-owner request loads and calculates Health.
2. A promise barrier pauses it before the final owner-lock/access check.
3. Real ownership transfer or revision-checked deletion commits.
4. Request resumes.
5. Pre-fix behavior returned HTTP 200 instead of the expected 404.

For GET requests the first intercepted owner-lock call comes from **garage access middleware**, not maintenance loading. The second belongs to the Health calculation/persistence path. This corrects the earlier descriptive attribution in §19; it does not change the ordering the original tests executed. POST recalculation explicitly bypasses that preliminary middleware lock, so its final-check barrier is the first call.

The tests retain ordinary rejection assertions; no `skip`, `xfail`, replacement successful status or timing sleep was introduced.

### Exact production fix

In `healthIntelligence.ts:173–207`, the calculated result is still produced by the unchanged V9 loader/calculator. The final snapshot path now executes one transaction:

1. Acquire existing `lockGarageOwner(tx, tables, ownerId)`.
2. Resolve accessible motorcycle. If missing, return `null` immediately.
3. Query the caller's CURRENT ownership row and require its ID to equal the ownership epoch loaded for this calculation. Missing/mismatched epoch returns `null`.
4. Read and return a matching existing snapshot **inside the same locked transaction**.
5. If absent, insert using the unchanged V9 snapshot/category schema, fingerprint and values, then read the response inside that transaction.

This removes the check/use gap between access validation and snapshot lookup/insertion. The transaction is the authorization ordering boundary: lifecycle operations serialize on the same existing lock. This is not a claim that an HTTP response already authorized and committed can be revoked after its transaction finishes.

Returning `null` uses existing `handleCurrent` semantics: **404** with `{ "error": "Not found", "code": "MOTORCYCLE_NOT_FOUND" }`. Existing `GarageLockedError` still maps to 423. No new status code, authorization model, scoring formula, evidence model, calculation version or historical mutation was introduced.

No valid historical snapshot is rewritten or deleted by this fix.

### Pre-fix frozen hash versus post-fix approved hash

| File | Hash status | SHA-256 |
|---|---|---|
| `artifacts/api-server/src/routes/healthIntelligence.ts` | **PRE-FIX FROZEN HASH** | `d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026` |
| Same route | **POST-FIX APPROVED HASH**, recorded under this explicit authorization | `226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de` |
| `artifacts/api-server/src/lib/healthEngine.ts` | Unchanged before/after | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | Unchanged before/after | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/rahal/context/HealthContext.tsx` | Unchanged before/after | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | Unchanged before/after | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

The separate `healthIntegrityGate.test.ts` guard now checks the authorized route hash and all four unchanged protected hashes. The old route hash is retained here as evidence, not incorrectly expected to remain equal.

### Regression coverage and before/after outcomes

All new/expanded races live in `artifacts/api-server/src/test/healthV9DeepClosure.integration.test.ts`, using real HTTP and disposable PostgreSQL transactions.

| Test case | Deterministic sequence and required assertions | Final outcome |
|---|---|---|
| Transfer, existing snapshot | GET paused after calculation; actual transfer commits; resume; old request 404; snapshot rows exactly equal pre-transfer rows before new-owner read; new owner gets 200 and new-epoch snapshot | PASS; formerly the old request returned 200 |
| Deletion, existing snapshot | GET paused after calculation; actual revision-checked DELETE commits; resume; pending and fresh GET both 404; old snapshot rows unchanged | PASS; formerly pending request returned 200 |
| Cold-cache transfer | Fresh motorcycle with no Health rows; pause calculated GET; real transfer commits; resume; 404 and still zero snapshots before legitimate new-owner GET; new owner succeeds | PASS |
| Cold-cache deletion | Fresh motorcycle, no snapshots; pause calculated GET; real DELETE commits; pending/fresh GET both 404; still zero snapshots | PASS |
| Stale epoch with access restored | Existing snapshot; old request paused; actual transfer away and actual transfer back to original owner; resume; old calculation 404 despite matching current owner identity; old rows unchanged; fresh same-owner/new-epoch GET succeeds | PASS; verifies epoch identity, not merely owner identity |
| Six duplicate cold recalculations | First POST held at final owner-lock boundary; five actual HTTP POSTs arrive; test-server request barrier confirms all six arrivals; release; six identical 200 results, one snapshot, only one final-check owner-lock invocation | PASS |
| Health versus legitimate maintenance/evidence mutation | Calculated GET paused; real `/sync/mutate` maintenance-record commit; resume; captured old result preserved, next GET changes; one authoritative maintenance record and two distinct fingerprints, old snapshot unchanged | PASS |

For transfer cases, the test explicitly waits for the stale response and verifies zero new stale rows **before** making the legitimate current-owner request. This strengthens attribution of any inserted row. The ownership-return case exercises stale epoch without deletion using real transfer routes rather than inventing an epoch policy.

Earlier duplicate GET/forbidden snapshot UPDATE concurrency, access/locking tests, ownership privacy, maintenance, Scanner, credit and immutability regressions also reran in the combined suite. The forbidden UPDATE race still uses simultaneous requests rather than a new deterministic mutation barrier.

**Coverage not newly certified:** standalone lock-only transition versus paused Health calculation, legitimate authorized purge versus snapshot read, every possible interleaving/commit order. Existing status/lock tests passing is not a substitute for those missing deterministic races. The maintenance case also covers snapshot reading alongside a legitimate source mutation, not an authorized snapshot purge.

### Final combined API execution

```sh
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/lib/healthEngine.test.ts src/test/phase9.integration.test.ts src/test/healthIntegrityGate.test.ts src/test/healthIntegrityGate.integration.test.ts src/test/healthV9DeepClosure.integration.test.ts src/test/phase7.integration.test.ts src/test/phase8.integration.test.ts src/test/phase1.integration.test.ts src/test/odometer-authority.integration.test.ts src/test/ownership-transfer-privacy.integration.test.ts src/test/storage-closure.test.ts
```

**Exit 0. 11 files passed. 167 tests passed, 0 failed, 0 skipped.** Start: 2026-10-03 04:08:15 UTC. Duration: 42.21s. Log: `/tmp/health-fix/verified.log`.

File counts, in command order: **4, 17, 8, 20, 53, 12, 8, 26, 14, 1, 4**. These sum to the actually executed single-run 167; no mobile tests are included in that number.

All DB integration fixtures start disposable databases and apply the migration chain. The final deep-closure file includes actual `/api/healthz` → 200 `{status:"ok"}` and `/api/readyz` → 200 `{status:"ready"}` against that disposable runtime.

### Other required checks

| Exact command/check | Result |
|---|---|
| `pnpm run typecheck` | Exit 0, rerun after final test edits |
| `pnpm --filter @workspace/api-server run typecheck` | Exit 0; subsequent final root typecheck includes API again |
| `pnpm --filter @workspace/api-server run build` | Exit 0 |
| `pnpm run verify:architecture` | Exit 0 |
| `pnpm run verify:migrations` | Exit 0; 64 ordered, journaled migrations |
| `pnpm --filter @workspace/rahal exec node --experimental-strip-types --test tests/health-context.test.ts tests/health-localization.test.ts tests/health-cache-cleanup.test.ts` | Separate run: exit 0, 33 passed, 0 failed/skipped/cancelled/todo |
| `git diff --check` | Passed |
| RAHAL API workflow | Restarted after build; log confirms server listening on port 5000 |
| Running API visual check | `/api/healthz` displays `{"status":"ok"}` |

Supporting logs are local under `/tmp/health-fix/`. No signed-in UI was changed or verified. Unrelated mobile preview logs report a missing React Native DevTools shared library; the API startup is clean and the requested mobile test command passes. No toolchain/library change was made for that unrelated preview warning.

Workspace build was not retried with a fabricated domain. Its previously confirmed legitimate-domain prerequisite remains unavailable.

### Intermediate failures, not hidden

1. First post-fix full run: 166 tests, 165 passed / 1 failed, exit 1. The only failure was the separate hash guard still requiring the pre-fix route hash. Updated it to the explicitly authorized post-fix hash, preserving all other hash expectations.
2. Next full run: 167 tests, 166 passed / 1 failed, exit 1. The new duplicate POST barrier waited for a second lock that does not exist on recalculation because its preliminary garage middleware is bypassed. Corrected the test barrier to the actual first/final lock, retained all six HTTP requests and all result/row assertions, and used no sleeps.
3. Final run: 167 passed, exit 0, as recorded above.

### Remaining current-gate criteria and final decision

**Confirmed authorization defect: FIXED AND REGRESSION-VERIFIED.**

**ENGINEERING VERIFICATION: BLOCKED.** The specific authorization failure is resolved, but this report does not silently remove the remaining mandatory current-scope criteria:

- full storage generation/finalization/cleanup operations with complete before/after Health manifests;
- full billing-provider transition verification rather than entitlement-fixture changes alone;
- replay/presentation combinations and command families not actually executed in §19;
- remaining concurrency paths/interleavings, including lock-only and legitimate purge/read barriers identified above.

These are still current verification requirements, not reclassified as future features.

**ENVIRONMENT READINESS: BLOCKED.** A legitimate workspace build domain is still unavailable. No domain was invented, deployment configuration changed or deployment published.

No production-readiness claim, Health V2 activation, Global-First implementation or next phase. Stop after this report.

## 21. STORAGE × HEALTH NONINTERFERENCE VERIFICATION

### Scope and decision

**THIS STORAGE GATE: BLOCKED.**

Governing brief: `attached_assets/Pasted-RAHAL-HEALTH-V9-REMAINING-VERIFICATION-NEXT-SINGLE-GATE_1791000959916.txt`.

Base revision: `c0619ec42126e7aeb16308769448e997b772b807`.

Only a new verification file, this report and synthetic evidence output were added/changed. No production code, configuration or schema migration changed. The completed authorization fix was not reopened. The four protected file hashes and the post-fix route hash remain identical to §20.

The final passing run establishes noninterference for the explicitly tested primitives below, **not every reference-consuming domain path**. The photo lifecycle characterization also demonstrates fingerprint changes; it is not counted as a strict fingerprint-invariance success.

### Implemented operation inventory

| Current operation | Actual implementation | Verification status here |
|---|---|---|
| Request signed staging upload URL/claim | `routes/storage.ts:17–35`, `ObjectStorageService.uploadUrl`, `storage/replitAdapter.ts:46–62` | Real HTTP and DB claim path, double signer; normal and provider/DB failure |
| External upload / overwrite staging bytes | Provider PUT URL, outside API | Controlled provider state simulates bytes/replacement; no live signed PUT claim |
| Finalize a generation into a server-only path | `routes/storage.ts:37–81`; metadata validation, `seal`, completed claim, staging cleanup enqueue | Real HTTP/DB path with generation-aware provider double |
| Completion replay | Same endpoint, COMPLETED unconsumed claim branch | Real HTTP replay by saved claim ID, exact saved response |
| Authenticated private download | `routes/storage.ts:83–123` | Real HTTP authorization/reference lookup and streaming; bytes from double |
| Photo-reference attach/replacement/removal | `routes/garage.ts:602–708` | Real HTTP profile operations, complete before/after Health characterization |
| Direct physical cleanup | `routes/storage.ts:124–157`; tracked identity, owner locks, reference and usable-claim guards | Real domain/DB path; double deletion, including idempotency and failures |
| Queue enqueue/dedup/deadline | `lib/privateObjectCleanup.ts:34–63` | Real PostgreSQL scheduling and dedup; invalid path ignored |
| Queue work/retry/lease recovery/exhaustion | `lib/privateObjectCleanup.ts:78–190` | Real worker and DB transitions, with actual `cleanupObject` default callback |
| AI-media cleanup recovery | `lib/aiMediaCleanup.ts` | Real recovery worker and cleanup path; no AI/provider model invocation |
| Resource reference deletion/replacement | Generic resource routes in `routes/garage.ts:856–1060`, sync attachment consumption | Identified, but not all paired with this full manifest |
| Account/motorcycle purge or retention enqueue | `routes/account.ts:538`; garage retention/permanent-purge paths at `garage.ts:172,795` | Identified callers of shared queue; their complete domain deletion flows not run in this single gate |

There is no invented general API overwrite endpoint, no new storage policy and no new recovery job. Here “generation” means provider object-version identity and staging URL issuance, not AI image generation.

### Fixture and complete manifest

New file: **`artifacts/api-server/src/test/storageHealth.integration.test.ts`**.

The existing disposable PostgreSQL harness applies/reapplies current migrations. The fixture creates a catalog-backed motorcycle through HTTP, a real current ownership row, a maintenance record through `/sync/mutate`, a referenced receipt object, nonempty real Health evidence and an initial persisted snapshot. Only JavaScript Date is fixed for comparable explicit Health reads; database transactions and network operations remain real.

Each storage-primitive test captures:

- complete motorcycle row, including revision and mileage;
- complete ownership rows/epoch;
- maintenance schedules and records, including verification/provenance and receipt reference;
- generic history rows;
- complete Health snapshot rows, including fingerprint, version, timestamps, factors and sources;
- complete category rows;
- upload claims, document/asset/part references, cleanup jobs, AI-media cleanup receipts and profile-change rows;
- full actual calculator input/evidence, real maintenance-loader output and actual Health HTTP response.

No domain-bearing values are removed, rounded, redacted or ignored to achieve equality. JSON evidence serializes timestamps normally; in-process assertions compare the original values.

For the primitive tests:

1. Compare baseline Health rows to the original canonical fixture.
2. Execute real route/domain operation.
3. Assert no calculator invocation occurred during the storage operation.
4. Require exact unchanged Health rows and document/asset/part reference rows.
5. Permit operation-specific upload-claim/cleanup receipt changes, asserting their relevant statuses/attempts/generation/rollback outcomes.
6. Make a separate explicit Health GET and compare its full response, calculator inputs and maintenance output.
7. Confirm that GET created no replacement/additional snapshot or category row.

Thus no implicit calculation, new maintenance evidence, epoch change, revision change, fingerprint change or historical rewrite is observed for these primitive operations.

**Durable evidence:** `docs/evidence/storage-health-manifests.json` contains **24 before/after records** from the final run: 21 primitive test records plus attach/replace/remove records from the one photo characterization test. The file is approximately 1.64 MB, containing only synthetic fixture data. Each record identifies its test. It is evidence, not a frozen input fixture.

### Exact tested cases

The 22 new tests comprise:

1. URL/claim creation, successful finalization, saved provider generation, deferred staging cleanup, exact completion replay.
2–9. Eight parameterized faults: signing, metadata lookup, copy, failure after copy, stale generation, missing provider object, size mismatch and MIME mismatch. Real claim rollback and successful retry are checked.
10. Missing/noncanonical object completion and missing request fields.
11. Staging replacement leaves sealed bytes intact; changed canonical generation is rejected by the actual storage service's expected-generation check.
12. Authenticated HTTP download of the actual referenced receipt.
13. Direct cleanup refuses usable claims, live evidence and untracked objects; invalid path is a no-op; durable worker defers the live reference.
14–15. Expired staging and sealed objects delete; repeating cleanup on the missing object is idempotent.
16. Provider delete failure records PENDING/DELETE_FAILED; expired PROCESSING lease is reclaimed, completes on retry, and does not complete twice.
17. Live evidence at retry exhaustion records TERMINAL/LIVE_REFERENCE without physical deletion.
18–19. Test-only disposable DB triggers reject claim INSERT or UPDATE after provider work; claims and cleanup receipts roll back exactly; retry succeeds after removing the trigger.
20. Actual AI-media cleanup worker retries deletion and completes; missing object-path metadata at exhaustion records FAILED.
21. Queue scheduling deduplicates paths, ignores invalid paths and records TERMINAL/DELETE_FAILED on provider retry exhaustion.
22. Actual photo attach/replace/remove characterization described below.

The four existing `storage-closure.test.ts` tests separately execute the real Replit adapter against a mocked Google storage client: generation-pinned seal, copy failure, generation-conditional delete/idempotency, and pinned-read replacement rejection. Those four tests are **not** misrepresented as HTTP/full-Health-manifest cases.

No concurrency claim is made from the sequential retry/lease tests. Expired lease state and expired claim deadlines are established explicitly in the disposable fixture; no timing sleeps or changed production policy are used.

### Photo-reference behavior: not strict fingerprint invariance

The real POST/DELETE photo routes explicitly update the motorcycle's image reference and revision and record profile/asset changes. Tests retain and assert those exact changes rather than removing revision from the manifest.

Observed final evidence:

| Operation | Motorcycle revision | Snapshot count before / after next explicit Health GET |
|---|---:|---:|
| Attach | 1 → 2 | 1 → 2 |
| Replace | 2 → 3 | 2 → 3 |
| Remove | 3 → 4 | 3 → 4 |

During each photo operation:

- zero Health calculator invocations;
- old snapshot/category rows remain identical;
- ownership, maintenance evidence, provenance and generic history remain identical;
- the exact motorcycle changes are image URL, revision +1 and updated-at;
- the next explicit Health GET returns the same result and calculator inputs, but persists a distinct input fingerprint/snapshot.

The current fingerprint includes revision context, so this is explained existing behavior rather than silent history rewriting. However, **this gate does not invent approval to exempt it from the brief's no-fingerprint-change requirement**. Whether that existing revision-bearing photo operation is an accepted domain exception must be explicit before calling the entire storage boundary PASS. No Health or photo implementation was changed.

### Repository evidence versus provider evidence

**A. Repository operations actually executed:** Express routes, authentication/authorization, PostgreSQL transactions, metadata checks, claim finalization, cleanup scheduling, cleanup reference guards, retry status/lease handling, actual maintenance loader/calculator and persisted Health responses.

**B. Doubles:** The new integration file replaces only the external `ReplitObjectStorageAdapter` with an in-memory generation-aware provider. Signed URL issuance and copy/delete failure timings are controlled. `ObjectStorageService`, routes and DB logic are unchanged. The separate adapter tests replace Google's storage client rather than the adapter itself.

**C. Externally unverified:** live sidecar signing, actual cloud PUT behavior, network retry ambiguity, real provider copy/delete generation guarantees and live object retention. No cloud credentials were requested and no live object was uploaded/deleted. Passing local doubles is not a cloud-provider certification.

### Partial failure observation

If provider copy succeeds but its response/metadata step fails, or claim persistence fails after sealing, the database transaction rolls back while the provider double retains the copied object. Health and the claim/cleanup DB state remain unchanged; retry succeeds. This establishes Health isolation, **not absence of orphaned storage objects**.

No implemented orphan-discovery sweep was found in the inspected storage paths, and none was invented. An unknown copied destination cannot be claimed as successfully cleaned up by these tests. This is a separate storage recovery limitation, not evidence of Health mutation.

### Final execution

```sh
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/storageHealth.integration.test.ts src/test/storage-closure.test.ts
```

**Exit 0. Two files passed. 26 tests passed, 0 failed, 0 skipped.** Counts: 22 new full-path/characterization tests + 4 existing adapter tests in this **one actual run**. Start: 2026-10-03 04:22:07 UTC. Duration: 10.34s. Local log: `/tmp/storage-health/final.log`.

`pnpm --filter @workspace/api-server run typecheck`: **exit 0** after final test changes; `/tmp/storage-health/final-types.log`. `git diff --check` passed.

No broader Health, surgical-fix or mobile suite was reopened/rerun for this test-only storage gate. No runtime service changed, so no workflow restart or UI verification was needed.

### Failed attempts retained

- Initial two-file run: 20 tests, 18 passed / 2 failed, exit 1. The provider double emitted strings instead of byte chunks, and the simulated expired PROCESSING job lacked its required lease token. Fixed the test double and fixture; no production constraint or assertion was relaxed.
- Expanded two-file run: 24 passed, exit 0, before adding sealed-delete and photo characterization.
- Next run: 26 tests, 25 passed / 1 failed, exit 1. The photo test expected 200 on POST, but the existing route's documented code returns 201. Corrected the exact method-specific expectation to 201 for POST and 200 for DELETE.
- Final run: 26 passed, exit 0.

### Exact unresolved storage-specific criteria

1. **Photo-reference fingerprint coupling:** the evidence above is not strict fingerprint invariance. No implicit exception or policy change is assumed.
2. **Remaining reference-consumer manifests:** generic document/receipt/part reference replacement/deletion, sync attachment consumption, and purge/retention-origin cleanup scheduling have not each been exercised with this complete paired manifest. Shared helper coverage does not prove every caller's domain effects.
3. **Layer composition:** real-adapter stale-generation/delete-race tests run separately from the real HTTP/Health manifest suite. They do not constitute one end-to-end provider-interleaving proof.

External-provider limits and orphan recovery are separately disclosed above; they are not presented as tests that passed.

**Final storage decision: BLOCKED**, with the precise executed coverage and unresolved evidence listed here. The successful primitive invariance tests are useful evidence but do not justify “all currently implemented storage operations” PASS.

Overall Health closure remains unchanged. No next gate, product phase, domain configuration, deployment, surgical-fix change, V2 or Global-First work was started.

## 22. PHOTO × HEALTH FINGERPRINT COUPLING AUDIT

### Single decision

**PHOTO COUPLING POLICY-UNRESOLVED**

The implementation demonstrably uses **generic motorcycle revision** in snapshot identity, even when real calculator inputs and results are unchanged. That establishes behavior, not approval of a contract permitting all cosmetic revisions to create Health snapshots. The inspected current code, existing tests and prior closure decisions do not resolve whether that behavior is intended Health policy or an unwanted consequence of broad revision tracking.

No implementation change is established as required or authorized by this audit. The next decision, if separately authorized, is the snapshot-identity contract—not a convenient code change to make an equality assertion pass.

Governing brief: `attached_assets/Pasted-RAHAL-STORAGE-HEALTH-NEXT-SINGLE-GATE-PHOTO-REFERENCE-H_1791001642626.txt`.
Base revision: `4a1f73f747ee4e681de6f0758be339b4f9963997`.

### Exact source path and causal chain

Paths below are under `artifacts/api-server/src/` unless otherwise stated.

1. **Attach and replace:** `routes/garage.ts:602–653`, POST `/motorcycles/:motorcycleId/photo`. Existing owner/sync locking, saved command receipt/hash and expected-revision checks precede reference mutation. A COMPLETED, unconsumed, unexpired claim with allowed image MIME is required. Replacement retires the old asset and schedules its retained object for cleanup. The new primary asset is recorded; line 643 updates `imageUrl`, `updatedAt` and **`revision: bike.revision + 1`**. The claim is consumed, a `photoAsset` profile-change event is saved and `recordSyncChange` publishes the new motorcycle revision.
2. **Remove:** `routes/garage.ts:662–708`, DELETE on the same photo path. The command has its own replay receipt and expected-revision check. The old asset is retired/scheduled for cleanup. Line 692 clears `imageUrl`, updates the timestamp and increments the same generic revision. Profile-change and sync records follow.
3. **Why revision increments, as demonstrated by code:** it is the revision used to reject stale motorcycle/profile commands and publish synchronized profile state. It is not a separate Health-input revision. Nickname PATCH uses the same revision field and profile/sync recording at `routes/garage.ts:458–508`. These mechanisms explain its role in concurrency/sync; they do not establish a Health-policy requirement.
4. **Health reads that field:** `routes/maintenance.ts:60–68` loads the motorcycle including `revision`; Health's `loadCalculation` uses that actual loader in `routes/healthIntelligence.ts:80–97`. The real calculator call at lines 144–148 receives asOf, mileage, evidence, conflicts, warnings and uncertainty—not photo path or motorcycle revision.
5. **Fingerprint construction:** `routes/healthIntelligence.ts:47,149–159` SHA-256 hashes JSON with `{motorcycle:{revision,currentMileage}}`, epoch/start, maintenance state excluding volatile asOf, safe evidence, safe history types, calculation version and UTC 15-minute bucket. Revision is explicitly present; private image bytes/path are not. The comment explains the time-bucket treatment, **not why every generic profile revision should define a distinct Health identity**.
6. **Lookup and convergence:** `routes/healthIntelligence.ts:167–172,173–207`. Calculation happens before lookup. The current owner/epoch is rechecked under the existing lock. Lookup requires motorcycle, epoch, version and fingerprint. A different fingerprint therefore does not reuse the previous row; insertion converges on the unique `(motorcycle_id, calculation_version, input_fingerprint)` key. A repeated same-fingerprint request returns the saved result.
7. **Historical semantics:** `lib/db/migrations/0012_phase9_health_snapshots.sql` defines snapshot/category rows, the unique fingerprint key and immutability triggers. Current epoch is an independent identity/access boundary, not a physical-condition claim. Prior snapshots are retained, not overwritten by photo changes.

Thus the code implements broad revision-based snapshot identity, but is **not a log of every motorcycle revision**: a Health read must occur, multiple intervening revisions may be unseen, and time/evidence/epoch can create additional identities without a motorcycle revision increment.

### What the repository establishes about the two candidate contracts

| Evidence | What it establishes | What it does not establish |
|---|---|---|
| Explicit generic revision in fingerprint | Current implementation matches the broad-revision mechanism in Option A | Product approval that every cosmetic revision ought to create Health history |
| Calculator excludes revision/photo fields | Physical/quality result computation is independent of those fields in the observed cases | That snapshot identity must be exactly a hash of calculator arguments |
| Epoch, time bucket, version and maintenance also participate | Snapshot identity is broader than the numeric calculator result | A rule permitting every unrelated profile field to participate indirectly |
| `test/phase9.integration.test.ts:324–344` | Same-state GET/recalculation converge; legitimate mileage creates history; saved rows are immutable | Approved photo/nickname-only identity semantics |
| Prior integrity closure reports and this report §§19–20 | Evidence, epoch, access and immutable-history boundaries were verified/preserved | Approval of a broad cosmetic-revision exception |
| This report §21 | Explicitly left photo-revision coupling unresolved | Permission to accept or remove revision from the hash |

There is no basis to infer a design mandate from “input fingerprint” naming, or to elevate an executable characterization into approval. Conversely, identical scores do not alone prove an identity defect: epoch and calculation-version boundaries can legitimately distinguish equal results. Neither candidate contract is adopted here.

### Executable evidence and fixture scope

New file: **`artifacts/api-server/src/test/photoHealthCoupling.integration.test.ts`**.

- Real migrated disposable PostgreSQL; real app HTTP for Health, photo commands, nickname PATCH and maintenance `/sync/mutate`.
- Real V9 calculator with call-through observation, never a constant mock.
- Fixed JavaScript Date keeps all reads in one time bucket. PostgreSQL and sockets remain real.
- Completed image claims are **seeded fixtures** with identical MIME/size/checksum representing equivalent content. No live upload, image comparison or provider-interleaving guarantee is claimed. The photo route consumes those real DB claims.
- Provenance-only, mileage-only, epoch-only, image-only and revision-only **DB controls** deliberately isolate fields. They are not advertised as authorized user APIs, a mileage correction procedure or the ownership-transfer workflow.
- The epoch control ends the old interval and starts a new one at the same instant, preserving the database non-overlap constraint; same owner isolates epoch from owner identity.
- Every observation captures full motorcycles, ownerships, maintenance schedules/records, generic history, snapshots/categories, assets, profile events and claims, plus complete real calculator arguments and the complete HTTP result. Old snapshot/category rows are required to remain equal.

**Before/after manifests:** `docs/evidence/photo-health-causal-manifests.json` contains **16 paired observations**. IDs, timestamps, epochs, provenance, revision and full SHA-256 fingerprints remain intact. Nothing domain-bearing is normalized away.

### Causal matrix — actual final-run observations

`F0…F11` denote successive distinct persisted fingerprints in this fixture, not shortened or altered stored values. Full fingerprints and associated snapshot IDs are in each record's snapshot rows and `newSnapshots`. “Same result” means the entire HTTP response, not only the overall score.

**Every row:** 0 calculator calls during the mutation/control; **1 real calculator call on the explicit after-state Health GET**, including rows that reuse an existing snapshot. Cache convergence is not absence of calculation.

| Operation/control | Revision | Calculator inputs | Full result | Fingerprint | Snapshot count | Health meaning |
|---|---:|---|---|---|---:|---|
| No mutation | 1→1 | Same | Same | F0→F0 | 1→1 | Unchanged |
| A: attach | 1→2 | Same | Same | F0→F1 | 1→2 | No physical/quality change |
| A: exact command replay | 2→2 | Same | Same | F1→F1 | 2→2 | Unchanged; saved receipt |
| A: same consumed reference, new command | 2→2 | Same | Same | F1→F1 | 2→2 | 409; no mutation |
| A: equivalent-content fresh canonical reference | 2→3 | Same | Same | F1→F2 | 2→3 | No physical/quality change |
| A: remove | 3→4 | Same | Same | F2→F3 | 3→4 | No physical/quality change |
| A: restore consumed original reference | 4→4 | Same | Same | F3→F3 | 4→4 | 409; no mutation |
| A: restore equivalent content with fresh claim | 4→5 | Same | Same | F3→F4 | 4→5 | No physical/quality change |
| C: real maintenance record creation | 5→5 | Changed | Changed | F4→F5 | 5→6 | Service evidence added; coverage 0→3 |
| B: saved service verification → DOCUMENT_VERIFIED, DB control | 5→5 | Changed | Changed | F5→F6 | 6→7 | Authority/weight changes; confidence 0→67, coverage 3→5 |
| D: canonical mileage 1000→12000, DB control | 5→5 | Changed | Changed | F6→F7 | 7→8 | Mileage relevance changes; confidence 67→0, coverage 5→2 |
| A: photo replacement with nonempty saved verified evidence | 5→6 | Same | Same | F7→F8 | 8→9 | No physical/quality change |
| E: new current epoch, same owner, DB control | 6→6 | Same | Same | F8→F9 | 9→10 | Ownership-period identity changes, not physical result |
| F: nickname-only real PATCH | 6→7 | Same | Same | F9→F10 | 10→11 | No physical/quality change |
| Counterfactual: image URL alone, no revision | 7→7 | Same | Same | F10→F10 | 11→11 | Unchanged |
| Counterfactual: revision alone, no image/input change | 7→8 | Same | Same | F10→F11 | 11→12 | No physical/quality change |

The sparse fixture remains `INSUFFICIENT_EVIDENCE` with null overall score throughout. That is not a constant result: genuine evidence/provenance/mileage changes alter full results, including category/coverage/confidence values. The additional photo test with saved verified evidence prevents the photo conclusion relying solely on an empty-evidence baseline.

### Falsification and equivalent-reference findings

1. Real photo changes preserve exact calculator inputs while creating distinct stored fingerprints.
2. No-change reads and command replay preserve fingerprint and snapshot count.
3. Genuine service evidence, provenance and mileage changes produce different inputs, fingerprints and full results; no forced numerical-score expectation was invented for insufficient evidence.
4. An **exact same canonical reference is not a fresh completed claim**: claim object paths are unique and consumed claims cannot be reused. Original command replay is accepted through its saved receipt; a different operation using the consumed claim returns 409. Equivalent fixture content under a fresh canonical path changes revision/fingerprint.
5. Remove/restore does not recover the earlier snapshot identity, even with equivalent content; successful restoration uses a fresh claim and another generic revision.
6. The image-only DB control preserves identity; the revision-only DB control changes it. These isolate revision causally without modifying production photo or fingerprint behavior.

The last two controls intentionally bypass normal command coupling only inside the disposable test fixture. They are not proposed alternate write paths or permanent model changes.

### Exact final execution and attempts

```sh
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/photoHealthCoupling.integration.test.ts
```

**Exit 0; 1 file passed; 10 tests passed, 0 failed, 0 skipped.** Start: 2026-10-03 04:31:15 UTC. Duration: 8.16s. Local log: `/tmp/photo-causal-final.log`. Sixteen observations are contained inside those ten tests; they are not sixteen separately executed tests.

`pnpm --filter @workspace/api-server run typecheck`: **exit 0**, `/tmp/photo-causal-final-types.log`. `git diff --check` passed. All four protected hashes and the post-fix route hash remain identical to §20.

Earlier attempts:

- First run: 7 tests, 5 passed / 2 failed. Attempting a second claim for the exact same path correctly hit uniqueness; mixing frozen-JS epoch start with live-DB end time caused interval overlap. The tests were corrected to exercise actual consumed-claim rejection/replay and use one instant for the isolated epoch boundary. No uniqueness or epoch constraint was removed.
- Second run: 7 tests, 6 passed / 1 failed. The equivalent-content fixture used a non-SHA checksum rejected by the database; replaced it with the actual SHA-256 of the synthetic four-byte content.
- Expanded counterfactual run: 9 passed, exit 0.
- Final run after adding verified-evidence photo control and old-category preservation: 10 passed, exit 0.

No other storage sub-gate, generic document/receipt/part-reference test or provider-interleaving test was run. No production source, photo behavior, fingerprint construction, protected file, schema migration or deployment configuration changed.

### Boundary impact and implementation disposition

Observed impact is **snapshot identity/history cardinality**, not forged evidence, altered calculator output, historical rewriting or a new authorization model. Cosmetic revision changes can add result-equivalent historical rows on later explicit reads. Maintenance/provenance/mileage/epoch can also create new identities without changing generic motorcycle revision.

The repository evidence does not establish whether result-equivalent cosmetic snapshots are an approved feature or a defect against a narrower canonical-input contract. If broad revision identity is explicitly approved later, changing it would be wrong; if a narrower contract is approved, any future design must preserve saved V9 identities/history and separately address valid epoch/time/version distinctions. This investigation neither selects that contract nor authorizes implementation.

**PHOTO COUPLING POLICY-UNRESOLVED.** Overall Health and storage closure are not declared PASS. Stop after this decision.

## 23. Snapshot identity policy — Option B adopted

**SNAPSHOT IDENTITY POLICY: PASS — OPTION B ADOPTED.**

The user's subsequent policy brief explicitly resolves §22's ambiguity. The authoritative policy is [Health V9 Snapshot Identity Policy](health-v9-snapshot-identity-policy.md).

Generic motorcycle/profile/sync revision retains its command and concurrency authority but must not independently cause a new Health snapshot identity. Future identity must follow admitted Health canonical inputs and approved ownership/time/version boundaries. All existing snapshots, fingerprints and history remain immutable.

The policy document includes the A–H convergence matrix, causal specification examples, authorization separation, RAHAL-principle evaluation and compatibility analysis for constraints, lookup, caches/coalescing, idempotency, history, Passport, epochs, sync and API consumers. Legacy-row equivalence and future identity-format transition remain explicit implementation questions; equal results do not prove safe legacy reuse.

This documentation-only gate does not implement Option B, close Storage, declare Health engineering PASS or authorize implementation. Earlier test counts are unchanged historical evidence; no runtime suite was rerun or new runtime behavior claimed. All five protected files and photo/schema/migration paths remain unchanged.