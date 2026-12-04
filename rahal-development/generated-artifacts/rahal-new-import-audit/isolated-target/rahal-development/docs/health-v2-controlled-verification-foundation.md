# Health V2 — Controlled verification foundation

**Research/evaluation only. TEST_REFERENCE_ONLY / NOT_REAL_WORLD_GROUND_TRUTH /
NOT_PRODUCTION_CALIBRATION.** No physical Health formula, calibration, independent
approval, field validation, or production selection is supplied by this work.

The full continuation brief was read before implementation. Initial authoritative
`git status --porcelain=v1` was clean. Architecture and catalog exploration preceded
implementation; command-boundary compatibility, Health-history context, and mobile
compiler memory notes were read. Existing canonical, target/contribution, reference,
candidate, rational arithmetic, authorization, lifecycle and journal systems are
reused, not replaced.

## 1. Files changed

- `artifacts/api-server/src/routes/sync.ts`: narrow evidence-authority rejection
  using the **existing** guard, before receipt claim/replay for other sync entities.
  Existing maintenance/document branch precedence is preserved. This was authorized
  only after the new integration test demonstrated a real default-deny defect.
- No existing candidate, reference, target, canonicalization, arithmetic, V9, mobile
  production, migration, schema, formula, weight, or existing test file changed.

## 2. Files added

Server paths below are relative to `artifacts/api-server/src/test/`:

- `captureControlledCatalog.mjs`: explicitly opted-in development capture, public
  catalog tables only, one read-only repeatable-read transaction.
- `controlledCatalogSnapshot.json`: 55,204-byte minimized public catalog capture.
- `controlledVerificationCohort.ts`: closed pinned-fixture adapter, controlled
  scenario annotations, whole-set preflight, independent boundary oracle.
- `controlledVerificationRegistry.ts`: all 50 verification levels and bounded
  deterministic iterable/batch generator.
- `controlledVerification.test.ts`: catalog/cohort, property/fuzz/boundary,
  metamorphic, contribution conservation, diagnostic and performance tests.
- `controlledVerificationMutations.test.ts`: isolated actual-source mutants.
- `controlled-verification-lifecycle.integration.test.ts`: real API/DB lifecycle,
  authorization, ownership, receipt and time-travel tests.
- `artifacts/rahal/lib/controlledVerificationSync.test.ts`: actual serialized
  journal/builders/transport and bounded crash/retry tests.
- `docs/health-v2-controlled-verification-foundation.md`: this report.

## 3. Files removed

None. No permanent million-case fixtures, private snapshots, raw evidence, private
source identifiers, real user IDs, credentials, or runtime manifests were added.

## 4. Tests added

The controlled fixture suite contains **8 tests**; the mutation suite contains
**1 test executing 11 actual implementation mutants**; the real API suite contains
**15 tests** and the mobile suite **7 tests**: **31 newly added tests**. A test
count is not a case count or an execution count.

The new `controlled-physical-scenario/1` is an **annotation contract**, not a new
physical model, reference/2, or reinterpretation of target/1 or reference/1. Each
case covers all ten existing target concepts × seven existing domains (70 explicit
state assertions). All carry the three required markers and expect null physical
values and abstention. Supplied states include missing, conflicting, unsupported,
stale, unauthorized, contradictory, late-evidence and previous-epoch scenarios.
They exercise actual admission/eligibility/context boundaries; they are not labels
against which physical prediction accuracy can be calculated.

The annotation remains outside candidate inputs. It is nevertheless pinned by the
closed assignment identity check. No hidden physical labels are fed to one model.
All four candidates receive the **same** canonical input, generation, normalization,
serialization, contribution request and bindings. Original reference/1 and the
seed-only mathematical gate remain untouched and reject catalog assignments.

## 5. Tests executed

Focused controlled suites: **2 files / 9 tests passed**. The frozen mathematical
and all prior relevant suites are retained in the final full command:

```sh
NODE_ENV=test LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/lib/canonicalHealthInputManifest.test.ts src/lib/healthEligibility.test.ts src/lib/measurementAdjudication.test.ts src/lib/odometerAuthority.test.ts src/lib/evidenceAuthority.test.ts src/lib/configurationTruth.test.ts src/lib/privateHistory.test.ts src/lib/clientHistorySync.integration.test.ts src/lib/healthEngine.test.ts src/test/odometer-authority.integration.test.ts src/test/component-response-contract.integration.test.ts src/test/component-lifecycle.integration.test.ts src/test/component-override-policy.integration.test.ts src/test/ownership-transfer-privacy.integration.test.ts src/test/phase1-garage-foundation.integration.test.ts src/test/phase7.integration.test.ts src/test/phase8.integration.test.ts src/test/phase9.integration.test.ts src/test/phase17.integration.test.ts src/routes/rideState.integration.test.ts src/routes/aiReceipt.test.ts src/test/ocr-assurance-presentation.integration.test.ts src/lib/candidateModelFramework.test.ts src/test/candidateManifestFixtures.test.ts src/lib/healthTargetContributions.test.ts src/test/targetContributionFixtures.test.ts src/lib/healthReferenceContract.test.ts src/lib/healthCalibrationPackage.test.ts src/test/referenceCalibrationFixtures.test.ts src/lib/healthMathEvaluation.test.ts src/lib/healthMathGate.test.ts src/test/controlledVerification.test.ts src/test/controlledVerificationMutations.test.ts src/test/controlled-verification-lifecycle.integration.test.ts src/test/phase1.integration.test.ts
```

Full command result: **35 files / 486 tests passed**, final run **102.89 seconds**.
This retains all 31 previous files / 436 tests, adds the three new backend suites /
24 tests, and executes the additional existing phase-1 suite / 26 tests.

Executed successfully:

```sh
pnpm --filter @workspace/api-server run typecheck
pnpm --filter @workspace/api-server exec tsc --version
pnpm --filter @workspace/rahal exec tsc --version
pnpm --filter @workspace/rahal run typecheck
pnpm --filter @workspace/history-sync run typecheck
pnpm run verify:generated
pnpm --filter @workspace/history-sync test
(cd artifacts/rahal && pnpm dlx tsx --test lib/historySync.test.ts)
pnpm --filter @workspace/rahal run test:history
pnpm --filter @workspace/rahal run test:maintenance
pnpm dlx tsx --test artifacts/rahal/lib/controlledVerificationSync.test.ts artifacts/rahal/lib/historySync.test.ts artifacts/rahal/lib/historySyncPhase8.test.ts
git diff --check
```

API compiler **5.9.3**, mobile package-local compiler **6.0.3**. Shared history-sync
**14**, existing actual mobile outbox **11**, mobile history **5**, maintenance
**13** tests passed. The final combined mobile command passed **23/23** (7 new +
11 existing outbox + 5 existing history, not additional distinct tests beyond those
same suites). Generated clients/validators match OpenAPI; no generated
changes retained. Existing Node module-type warnings are nonfatal.

Final owning-agent checks passed: backend build, mobile preview export
(`EXPO_PUBLIC_APP_ENV=preview pnpm --filter @workspace/rahal run build`),
API restart with clean startup logs and `/api/healthz` returning `{"status":"ok"}`.
All five separate pre-work session hashes matched; zero temporary integration-test
databases remain. The existing React Native DevTools missing-`libglib-2.0.so.0`
warning was nonfatal and export completed. No deployment or independent approval
is claimed.

## 6. Number of 100-bike catalog cases

**100 cases / 100 distinct real catalog configurations / 0 repeated configurations /
0 physically inspected motorcycles.** No private motorcycle rows were queried.

Actual availability in the captured development snapshot: **383 configurations,
383 supported, 383 distinct normalized keys**. All 383 specs are empty/UNAVAILABLE;
zero catalog component assignments and zero knowledge profiles. The selected
cohort spans 25 manufacturers, 48 manufacturer/model pairs, 49 model/variant pairs,
years 2000–2025, all GLOBAL market, and Standard/Tour/Adventure Sports variants.
Four selected engine-size fields are explicitly UNKNOWN and remain unknown. No
engine size is inferred from a model name.

Selection: `model-variant-round-robin/1`, supported records ranked within
manufacturer/model/variant by year and code-unit ID, then by round, normalized key
and ID; limit 100. Availability exceeded 100, so no repeat policy was needed.
The explicit capture command was:

```sh
NODE_ENV=development CAPTURE_PUBLIC_CATALOG=1 node artifacts/api-server/src/test/captureControlledCatalog.mjs
```

Capture metadata:

- Captured at `2026-10-01T06:21:05.880Z`.
- Code commit `a37b7d478317f3d7d5ea32fb40872a199d187d42`.
- Payload SHA-256
  `57bb55bf166fdc6835c9497911ac30d33d310432d54dbead6dc650d11a403eef`.
- **6 actually counted SQL calls**: begin, availability, records, source links,
  source metadata, rollback. No migration, write, or private table read.
- 106 selected provenance links, two RAHAL sources: `global-2026.1` and
  `curated-expansion-2026.1`, both IMPORTED, license UNKNOWN.
- Source-provided placeholder checksums are not used as authenticated payload
  digests. The new digest is over the actual captured public payload.

Catalog identity/support fields are facts from this capture, not authenticated
OEM truth. Configuration generation is unavailable: source version is **not** a
configuration generation. No fitment, installation, part profile, mechanical
eligibility, maintenance rule or manufacturer measurement is invented. Lifecycle,
component instances, mileage, history, evidence and ownership epochs are separately
marked synthetic. Component fitment remains UNCONFIRMED; missing profile/version
remains unavailable. The evaluation coordinate is fixed at **2024-01-01 UTC** and
is unrelated to capture time. This deliberately synthetic coordinate is not a
claim that the current catalog was historically valid at that date.

## 7. Number of candidate executions

Designated repeated catalog gate: **400 per complete capture × 2 = 800**. A separate
cost-isolation probe executes another **400** candidate evaluations; it is not
counted as an additional full gate capture. The property test makes **12,000 exact
functional calls**, not 12,000 catalog candidate executions. Mutation probes and
the existing synthetic math gate are separate regression workloads; no inflated
all-tests aggregate or model ranking is reported.

All catalog candidate executions succeed with expected abstention. Each complete
capture has 4,000 physical-target abstentions, 2,800 physical-domain abstentions and
2,800 metadata-domain abstentions. Missing catalog revision/profile/authority cannot
be repaired merely to obtain numbers. Exact arithmetic is **NOT_APPLICABLE** for
withheld catalog metadata; its nonvacuous verification remains in the frozen
mathematical fixtures/oracle, generated rational properties and source mutants.

## 8. Number of repeated runs

**Two complete independently generated catalog captures** in each invocation of
the designated repeated-run test. Both contain all 100 cases and all four models.
Focused development reruns also executed this entire pair; they are not additional
distinct catalog motorcycles. Final rerun status is recorded in section 24.

## 9. Determinism results

PASS for the executed focused captures: exact serialized output equality, zero
tolerance, no drift, no hidden time or randomness. Every fixture produces a valid
canonical manifest. Whole-set preflight occurs before the first candidate executes.
Tampering the final assignment's hash, bytes, normalization, generation, catalog
identity, version, side input or physical annotation yields zero executions.

Capture comparison uses independent boundary expectations, not a rerun as an
accuracy oracle. A controlled output corruption at case 73 / arithmetic candidate
reports the correct first field, candidate, ordinal and trusted synthetic/public
manifest hash without echoing injected content. First diagnostics are bounded to
16; total mismatches are counted separately. These hashes are internal research
diagnostics only, not access permission or public/private history exports.

## 10. Property-test results

**1,000 seeded cases, batches of 100**, seed 20260803. Canonical round-trip,
full-record duplicate collapse, reordered records, unchanged hash, strict rejection
of forbidden side fields, exact rational commutativity and boundedness are tested
against the actual implementations. **1,000 malformed-side-field inputs rejected**;
12,000 exact functional calls across all four frozen families.

The iterable keeps constant generator state; batches are bounded to 1–1,000.
Future 10k/100k/1m runs require explicit invocation and resource budgets. None are
claimed executed. This is deterministic bounded fuzzing, not coverage-guided
fuzzing, exhaustive state-space search, physical monotonicity or statistical sampling.

## 11. Metamorphic-test results

PASS in focused suites:

- Normalized reordering and exact duplicates preserve canonical identity.
- Serializing/deserializing canonical inputs preserves bytes/hash.
- Owner narrative, social/community, GPS/location and AI explanation fields are
  rejected by the strict manifest boundary, not allowed to create authority.
- Existing math tests retain irrelevant excluded-document invariance and missing
  versus supported-zero behavior.
- Current contribution evaluator conserves same-row/source/claim support and
  transitive A(source1,claim1)–B(source1,claim2)–C(source2,claim2) chains.
- An actual document invoice, owner history and normalized maintenance record are
  bound to their distinct manifest collections. Dependent/derived roles yield one
  primary metadata admission, never independent physical observations. An OCR
  source-class promotion is rejected and adverse support propagates.
- Cross-target duplication, conflicting representations and competing primaries
  withhold support. Corroborating, dependent, derived and duplicate representations
  do not inflate mathematical points. Unknown dependence/cycles remain covered by
  unchanged existing suites.

No test claims a physical accuracy improvement, confidence metric, causal
independence, location authority, maintenance penalty or validated wear relation.

## 12. Mutation-test results

**11 attempted / 11 killed / 0 survivors** in the focused execution. Mutants change
actual implementation source **in memory**, bundle into isolated test modules,
and exercise frozen independent numerical expectations or explicit boundary
assertions. No production file is patched and no expected report is corrupted to
manufacture a mutation score.

Operators exercised: comparison, aggregation, ordering, contribution inclusion,
provenance, duplicate collapse, conflict, abstention, null/unknown absence enclosure,
exact arithmetic and version selection. Each unmutated baseline must pass before
the mutant is considered. A future surviving mutant must block the suite and be
investigated, not “fixed” by weakening expectations. This bounded eleven-site result
is not an exhaustive mutation score for the application.

## 13. Time-travel results

Controlled timelines use explicit event/effective/evaluation coordinates. Existing
reference meanings and past V9 snapshots are not rewritten or reconstructed from
today's catalog. New integration tests exercise historical maintenance insertion,
late evidence, replaced components, transfer and current authorized manifest reads.
Pure replay guarantees canonical equivalence, **not** recovery of unavailable
historical source versions or deleted proof. Date/timezone equivalence,
microseconds, invalid leap dates and absent timezones are checked.

The new real API lifecycle suite passed **15/15** in the full rerun; no physical
observation or historically pinned catalog claim is inferred.

## 14. Mileage results

Passing new real API timelines exercise equal, small, normal, large and decreased mileage
reports and correction proposals without silently promoting them to current
authoritative mileage. Current, reported, proposed, observed and ride-derived
contexts remain separate. Existing odometer authority/ride suites are preserved.
The catalog fixture mileage is explicitly synthetic and has no physical authority.
Component replacement and ownership epochs do not authorize mileage rollback.

## 15. Maintenance lifecycle results

Existing actual phase-7 integration covers due/approaching/overdue and recurring
completion semantics; mobile maintenance suite **13/13 passed**. New tests cover
backdated records and late evidence without rewriting prior records or promoting
verification. Applicable versioned catalog rules are absent from the captured
catalog and remain unavailable; fixture maintenance is owner-reported synthetic
context, not manufacturer compliance.

Completed maintenance is not physical condition. Missing maintenance is not
physical failure. No “overdue = −X” penalty, lifespan curve, physical coefficient
or completion-to-health conversion was introduced. Full all-subcase status is
bounded by the actual suites, not asserted for every possible timeline.

## 16. Offline/sync results

Existing actual outbox **11/11**, shared journal **14/14**, mobile history **5/5**
and new mobile suite **7/7** passed. New tests use the actual serialized journal, actual production builders
and sender: duplicate/out-of-order operations, durable acknowledgement crash,
byte-identical retry identity, permanent stale/server rejection, account switch,
transfer quarantine and corrupt persisted journal. No replacement journal or
simulated reimplementation of the production serializer was introduced.

Crash injection is a controlled storage-boundary failure, not an OS process kill.
Network partitions, repeated process restarts, arbitrary partial filesystem writes
and fleet-scale reconnect storms remain future tests.
The mobile transport is its existing injected test seam, not a claimed live
mobile-to-API end-to-end bridge. Both legacy `isVerified=false` and `true` pass
through the actual builder and existing production authority guard without
rotating operation IDs or rehashing old receipts.

## 17. Ownership/privacy results

Only disposable generated owner A/B and test motorcycles are used by integration
tests. Catalog capture does not query owners, motorcycles, evidence or private
history. Tests exercise transfer, prior/current owner, different motorcycle,
revoked prior access and epoch-scoped replay. No permanent private ID, narrative,
artifact, source identity or real user dataset is persisted.

Existing privacy/deletion suites provide bounded projection, clear/tombstone and
upload-expiry coverage. Full deleted-user/provider-backup/device erasure, arbitrary
expired Passport grants, all partner disclosures and all private-history side
channels are **not** certified by this cohort; broader deletion/disclosure matrices
remain prepared work under D09.

## 18. Authorization/security results

The new integration test found a real default-deny gap: a maintenance-schedule sync
command with explicit `evidenceAuthority` was accepted and persisted although that
field was discarded. It did **not** establish verified evidence, but acceptance
violated the required explicit-rejection contract. The existing guard is now called
before receipt claim/replay for other sync entities; canonical serializers and
receipt hashes are not rewritten.

Tests cover anonymous/foreign-owner requests, odometer/configuration/verification
claims, and explicit evidence-authority fields including envelope/data/delete and
old-receipt paths. Existing route tests retain AI extraction boundaries, component
verification, evidence, ownership, Passport and health behavior. Missing complete
partner/Passport/AI route authorization permutations remain **prepared**, not
claimed as a comprehensive security review. No test bypass was added.

## 19. Performance results

Observed final integrated rerun on this machine (not deterministic results or guarantees):

| Measurement | Observed value |
| --- | ---: |
| Full 35-file backend regression wall time | 102.89 s |
| Two complete catalog captures, preflight/oracle/diagnostic assertion included | 8,339.21 ms |
| Candidate throughput for those 800 executions | 95.93 executions/s |
| Process CPU user / system during that window | 7,900.53 / 400.97 ms |
| RSS before / after | 129,175,552 / 227,241,984 bytes |
| Heap used before / after | 37,909,880 / 97,566,936 bytes |
| Process maximum RSS | 226,216 KiB |
| 100 raw fixtures | 4.07 ms |
| 100 canonical manifests | 69.63 ms |
| Serialization probe | 12.04 ms / 1,644,094 bytes |
| Isolated 400 candidate executions | 1,686.73 ms |
| 1,000 property/fuzz cases | 3,919.73 ms |
| 11 source mutants | 957.55 ms |
| Catalog capture SQL calls | 6 |
| Pure fixture/gate replay SQL calls | 0 |

These observations include process/JIT/GC/parallel-work effects and are emitted
outside pure output captures. They are not asserted equal across runs. Integration
SQL volume is **not instrumented or guessed**; six is only the actual capture count,
and zero is only the DB-free replay path. No optimization was made from these
single-machine observations.

## 20. Any failures

Two implementation-phase failures are tracked:

1. Mutation harness execution initially failed because Vitest's VM lacked a dynamic
   import callback for an isolated ESM data URL. No candidate mutation result could
   be counted from that failed run.
2. Real API lifecycle authority test initially returned 200 and committed one
   schedule row plus one receipt, where 403/no writes was required.

No unexpected catalog candidate numeric/physical result was encountered. Deliberate
tamper cases, oracle-corruption diagnostics and killed mutants are expected negative
tests, not undisclosed production failures.

## 21. First divergence for each failure

| Case | First divergence | Candidate / manifest | Layer / category |
| --- | --- | --- | --- |
| First comparison-operator mutant module load | Missing VM dynamic-import callback before probe | No candidate executed; manifest not consumed | Test harness / implementation |
| Controlled schedule evidence-authority forgery | HTTP status 200 vs 403; row=1 vs 0; receipt=1 vs 0 | No research candidate; API command rejected before any authorized Health manifest should be produced | Sync command admission / authorization |

The API failure has no research manifest hash; inventing one would misstate the
failure coordinate. For actual cohort divergences the checker supplies trusted
case ordinal/hash/candidate/versioned output field and bounded expected code.
No raw private request or value is reproduced in this report.

## 22. Root cause

- Test harness: native dynamic import inside Vitest's VM did not have the required
  callback. The production evaluator and equations were not implicated.
- Sync route: non-maintenance/document entity paths lacked the existing evidence
  authority guard before receipt processing; permissive command selection discarded
  the supplied authority key rather than rejecting the request.

## 23. Fix applied

- Bundle each single-site mutant as isolated CJS in memory and instantiate a fresh
  module with Node builtin resolution. Production source and oracle untouched.
- Reuse `assertEvidenceAuthorityInput` on both envelope and data for the affected
  sync entities before `claimSyncOperation`. Retain established maintenance/document
  precedence and reject forged old-receipt replay without modifying saved request
  hashes, valid legacy rows or legitimate acknowledgements.

Affected focused tests are rerun before final cohort/regression acceptance. No
equation, physical label, authorization rule, expected contract or test bypass is
weakened to obtain a pass.

## 24. Full rerun result

After the mutation harness correction, both new controlled suites passed:
**2 files / 9 tests**, including the entire 100-case/four-model/two-capture run and
11 killed actual implementation mutants. API/mobile typechecks, generated-contract
verification and auxiliary 14/11/5/13 suites passed.

After both root-cause fixes and bounded preflight diagnostics were integrated,
the final complete backend regression passed **35 files / 486 tests**, including
all prior 31 files, all three new suites, extra existing phase-1 integration, both
full catalog captures and the frozen original synthetic math gate. All **11 mutants
were killed; zero survived**. New mobile suite **7/7**; combined mobile invocation
**23/23**. API/mobile/shared package-local typechecks, generated verification and
`git diff --check` passed again. No final unexpected failure remains.

## 25. Remaining unresolved Health V2 gates

**D02/D04/D08/D09/D10 remain OPEN.** No approved physical profiles, units/methods,
domain mappings, causal attribution, calibration datasets, longitudinal field
reference, independent mechanical/statistical review, privacy/legal approval,
retention/erasure guarantees, shipped-client version negotiation or selected
production mathematical model is supplied. The ≥500 longitudinal-timeline
calibration requirement is not satisfied by 100 static catalog cases.

Synthetic testing checks software under controlled assumptions; catalog testing
checks identities already recorded in RAHAL; field/beta evidence supplies real
observations; ground truth requires defined measurement authority; calibration and
validation require appropriate independent protocols/data. None substitutes for
the others. Numerical physical-target candidate predictions would require new
reviewed/versioned models/contracts and conflict with the frozen current candidates;
therefore that gate is **NOT_RUN**, not silently approximated.

### All 50 verification levels

“Implemented” means new bounded executable coverage, “existing” means retained
coverage in the executed regression set, and “prepared” means not executed. A
level does not certify all possible subcases or future scale. The executable
registry additionally identifies a responsible suite and limitation.

| # | Verification level | Foundation coverage / limitation |
| ---: | --- | --- |
| 1 | Deterministic regression | Implemented: two complete captures |
| 2 | Property-based | Implemented: 1,000 seeded cases |
| 3 | Fuzz | Implemented: bounded malformed fields; coverage-guided prepared |
| 4 | Boundary-value | Implemented: exact rational, absence, version/time |
| 5 | Metamorphic | Implemented: only contract-valid relations |
| 6 | Mutation | Implemented: eleven actual-source sites |
| 7 | Time-travel | Implemented: bounded real lifecycle/history coordinates |
| 8 | Mileage progression | Implemented: report/proposal/current separation |
| 9 | Maintenance lifecycle | Implemented: no physical penalties |
| 10 | Evidence lifecycle | Existing: authority/projection; full provider erasure prepared |
| 11 | Conflict/adjudication | Existing: no winner or truth promotion |
| 12 | Eligibility | Implemented: synthetic adverse states |
| 13 | Offline mutation/replay | Implemented: actual journal/transport |
| 14 | Idempotency | Implemented: real receipts/history |
| 15 | Concurrency/race | Existing + new bounded duplicate requests; high contention prepared |
| 16 | Ownership transfer | Existing + new generated owners |
| 17 | Ownership epoch isolation | Implemented: old epoch rejection |
| 18 | Privacy isolation | Implemented: disposable A/B, not production records |
| 19 | Deletion/erasure | Existing bounded deletion; full backup/device proof prepared |
| 20 | Version compatibility | Implemented skew rejection; shipped old-binary matrix prepared |
| 21 | Snapshot/replay | Implemented canonical equivalence, not lost-history recovery |
| 22 | Canonicalization | Implemented identical four-way inputs |
| 23 | Serialization/deserialization | Implemented actual persisted journal |
| 24 | Crash/retry recovery | Implemented storage fault; process-kill/soak prepared |
| 25 | Partial failure | Implemented bounded acknowledgement/rejection |
| 26 | Database transaction failure | **Prepared / NOT_RUN** fault-injection campaign |
| 27 | Duplicate event | Implemented receipt/history conservation |
| 28 | Out-of-order event | Implemented actual queue ordering |
| 29 | Clock/timezone boundary | Implemented UTC/microsecond/calendar tests |
| 30 | Mileage rollback/correction | Implemented no proposal promotion |
| 31 | Due/overdue/completed/late/early/unknown maintenance | Existing phase-7 + mobile; bounded, not exhaustive |
| 32 | Evidence provenance | Implemented actual invoice/history/event collections |
| 33 | Verification authority | Existing + new explicit guard tests |
| 34 | Configuration truth | Existing saved-configuration boundary |
| 35 | Component lifecycle | Existing + new replacement/history |
| 36 | Configuration change | Existing context/version/lifecycle contracts |
| 37 | Modified motorcycle lifecycle | Existing override-policy boundaries |
| 38 | Health abstention | Implemented ten targets/seven domains |
| 39 | Uncertainty propagation | Existing unknown physical uncertainty, not calibrated intervals |
| 40 | Confidence/coverage separation | Implemented no scalar/condition conversion |
| 41 | Double-counting | Implemented transitive source/claim conservation |
| 42 | Dependency cycles | Existing actual contribution graph |
| 43 | Unknown dependence | Existing no benefit/enclosure |
| 44 | Contribution-role correctness | Implemented dependent/derived/corroborating/duplicate |
| 45 | Production/research boundary | Implemented closed public fixture adapter |
| 46 | AI write boundary | Existing extraction/authority suites; complete route matrix prepared |
| 47 | Security authorization | Implemented bounded denies; comprehensive review separate |
| 48 | API contract | Existing real routes/generated verification |
| 49 | Backend integration | Implemented actual disposable PostgreSQL |
| 50 | Mobile serialization/sync | Implemented actual builders and package-local checks |

### Escalation plan, explicitly not executed

1. Run 10k, then 100k, then 1m generated cases in bounded batches with fixed seeds,
   versioned oracles, resource limits and no permanent per-case fixture files.
   Preserve first failure coordinates, stop, diagnose, fix the responsible layer,
   then rerun the affected slice and complete 100×4 cohort before escalation.
2. Add deterministic massive histories, evidence sets, long ownership timelines,
   many replacements, repeated corrections/maintenance, version skew, corrupted
   partial/null inputs, clock skew and old-client deserialization. State exactly
   which input collections are supported; never infer missing historic pins.
3. In disposable databases only, inject transaction rollback/connection loss,
   interrupted commits, contention and concurrent duplicate/transfer/deletion
   writes. Record actual query counts, invariant violations and receipt/history
   conservation. No production DB stress or migrations are authorized here.
4. Exercise real devices/process restart, network partitions, reconnect storms,
   partial sync, repeated crash recovery and account/epoch changes. Add Passport,
   partner, revoked/expired grants, deleted-user and backup/device erasure matrices
   under the approved disclosure/retention policy. Do not preserve forbidden proof
   merely to make replay possible.
5. After the **entire** design/calibration/validation/version/production-selection
   gates close, run independent review plus API/load/concurrency/race/failure
   injection/DB/sync/offline/transfer/deletion/version/replay/extreme-history stress,
   resource exhaustion and long soak campaigns, millions of synthetic motorcycles
   and longitudinal timelines where useful. Check cross-version reproducibility,
   exact arithmetic/numerical stability and production/research separation.
6. Record machine runtime, CPU, memory, throughput, query volume, fixture,
   serialization, manifest and candidate costs outside deterministic results.
   Do not infer correctness from throughput or optimize away safety checks.

These future runs may be expensive and long. They are not rejected because of
cost, nor claimed to have passed because the harness can generate inputs. Even a
million passing simulations would not establish real-world physical validity.

## 26. Confirmation that V9 remained byte-identical

No V9 file was edited. Portable regression checks retain the five pre-existing
committed SHA-256 constants in `healthMathEvaluation.test.ts`, including backend
engine/test/route and mobile context/phase9. They do not depend on `/tmp`.
All five portable byte-identity assertions passed in the final full suite. The
separate parent pre-work session-baseline comparison also passed. V9 remains 9.0.0 with unchanged formula, weights, snapshot/history meaning,
production behavior and historical results.

## 27. Confirmation that no production Health model was activated

**No model selected, ranked, recommended, exposed or activated.** The new runner
lives under test infrastructure, has no production import, route, worker, queue,
cache, migration, snapshot write or UI. The physical-model and production-selection
gates remain **NOT_RUN**. Catalog support is not fitment, mechanical condition,
configuration revision, installation or manufacturer authority.

## 28. Confirmation that no unauthorized Health writes were introduced

No Health write path was added or changed. The only production adjustment rejects
previously accepted explicit evidence-authority commands at the existing sync
boundary. It does not grant authority, change receipt hashes or mutate Health.
AI continues to explain/extract, not decide or authenticate. No social/location/
GPS input becomes mechanical truth.

## 29. Confirmation that all four candidates remain research-only

All four frozen `research_math:*` version 1.0.0 definitions and their exact
metadata-recorded-interval equations are unchanged:
conservative evidence minimum, domain-conditional harmonic, bounded-partial
arithmetic/enclosure, and abstention-first product. They consume the same canonical
manifest and remain server-side research/evaluation candidates—not four production
engines or user-facing Health scores. Original physical concepts stay null and
separate. **A controlled software PASS is not scientific, field, safety or physical
Health validation.**