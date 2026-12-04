# D08 final INTERNAL ADVERSARIAL ENGINEERING REVIEW

## 1. Scope

Review gate only, against accepted commit `aaa8fa3` and the supplied D08
adversarial-review brief. This is an internal engineering review, not independent
scientific review. The initial 4/1,154 focused and 61/2,101 combined results were
accepted historical evidence, not assumed proof against new attacks.

Actual defects were found and fixed in D08. No D09/D10, physical calibration,
model selection, production activation, public research route, migration, V9
change or D07/D07.1 redesign was performed. All physical/scientific gates remain
unapproved. This document distinguishes defects, missing tests, documentation
corrections and acceptable bounded limitations.

## 2. Reviewed files

All nine original D08 files were inspected:

| File under `artifacts/api-server/src/`, unless otherwise stated | Review/disposition |
| --- | --- |
| `lib/healthResearchGovernance.ts` | Entry points, schemas, canonical request, boundary adapters, artifacts, result provenance, locks, comparison and streaming; narrowly fixed |
| `lib/healthResearchLeakage.ts` | Data guard, identity registry, graph registration/closure, references, temporal checks, partition and budgets; narrowly fixed |
| `test/healthResearchFixtures.ts` | Synthetic-only inputs, canonical revisions, boundary fixtures and iteration; unchanged |
| `test/healthResearchGovernance.test.ts` | Existing generated/metamorphic/fuzz cases and newly demonstrated attack gaps; extended |
| `test/healthResearchMutations.test.ts` | All 20 source edits and baseline probes; source-identity mutation strengthened |
| `test/healthResearchPerformance.test.ts` | Workload, measurements, digest, yields, retention and timeout; workload/assertions unchanged |
| `test/healthResearchSequencer.ts` | Schedules scale suite first without omitting suites; unchanged |
| `test/health-research.integration.test.ts` | All five real PostgreSQL/API cases, authorization, snapshots, historical input and cleanup; strengthened |
| `docs/health-v2-d08-aggregation-calibration-model-selection.md` | All 40 sections, especially 1 and 35–40; historical evidence retained and current claims reconciled |

Called semantic dependencies inspected, without edits: `candidateModelFramework`,
`candidateSemanticModels`, `canonicalHealthInputManifest`,
`canonicalHealthInputLoader`, `healthTargetDefinitions`,
`healthTargetContributions`, `healthReferenceContract`,
`healthReferenceLeakage`, `healthCalibrationPackage`, `healthMathRational`,
`incidentCausalBoundary`, `sparseEvidenceEligibility`, `usageEvidenceBoundary`
and `mileageEvidenceBoundary`. Supporting D01–D07 paths inspected include
`componentProfilePrimitives`, `componentProfileProjection`,
`usageEvidenceProjection`, `mileageEvidenceProjection`, `healthEligibility`,
`measurementAdjudication` and `odometerAuthority`, plus the disposable
`phase1Harness` and existing V9 integration/snapshot contracts.

This is review of the dependencies used by D08, not a claim to have independently
reaudited every unrelated application route or every transitive third-party
package. The unchanged D01–D07 regression is also present in the combined run.

## 3. Reviewed boundaries

| Entry point / boundary | Admission, state and authority conclusion |
| --- | --- |
| `assertResearchData`, `parseResearchRows`, `researchInstant` | Data-only descriptors, no proxies/accessors/custom array prototypes, bounded expanded trees/bytes/depth, strict rows and normalized bounded ISO time |
| `createResearchLeakageIndex` / `add` / `addReference` | Typed identity/dependency data; unknown/conflicting/malformed relations block; rejected additions poison the handle rather than permitting a clean partial graph |
| `bindManifest` | Verifies a canonical envelope and known row bindings, then joins known motorcycle/source identities across stream cases; does not authenticate undeclared aliases |
| `finish` / `partition` | Complete directed dependency closure and connected role checks; invalid graphs cannot issue a usable partition; structural partition is not scientific independence |
| `executeResearch` | Strict envelope, original candidate/target/reference interpreters and D04–D07 adapters; immutable result, null physical value, physical abstention |
| `compareResearch` | Two to four distinct registered candidates; canonical input/protocol equality except candidate identity; differences reject before comparison |
| `modelSelection` | Only locally issued immutable result objects admitted; forged or cloned result-shaped objects rejected; preference/ranking remain null |
| `prepareResearchCalibration` | Calibration roles only, no leakage, private canonical copy; deterministic research-only artifact with no fitted parameters |
| `verifyCalibrationSerialization` | Bounded JSON, canonical byte/hash checks and exact reconstruction; not an origin signature or externally trusted dataset approval |
| `lockResearchProtocol` / `verifyResearchLock` | WeakMap-issued handle pins original serialized input/protocol; copying a handle cannot reproduce its identity |
| `evaluateLockedResearch` | Runtime role restricted to VALIDATION/HELD_OUT as well as locked bytes and matching row/reference roles; completion gates remain incomplete |
| `streamResearch` | Trusted iterable supplies entries; each yielded entry is guarded before property reads; provisional cases are not final global leakage clearance |
| Canonical loader / existing API / SQL | Authorization stays upstream; existing repeatable-read/read-only loader and disposable test server reused; no D08 persistence or production import path |

The iterable itself is executable caller code, not an untrusted JSON DTO; invoking
its iterator is intentional. Arbitrary in-process code/module replacement or a
compromised JavaScript runtime is outside the data-boundary threat model.

## 4. Attack classes

| Required class | Attacks and outcome |
| --- | --- |
| 1. Trust | Unknown/prototype-style fields, proxy reflection, inherited array methods, getters, forged/cloned outputs, rehashed artifacts; F01/F07/F15 fixed, other strict-schema checks retained |
| 2. Canonicalization | Rows, duplicates, identity/key order, dependencies, reference edges, timezone aliases, contribution sets; F03 fixed; meaningful ownership/configuration/model/split changes remain non-invariant |
| 3. Leakage graph | All 18 identity dimensions, shared OCR/receipt/provider/route/component/event, source aliases, cycles/self-loops, missing/repeated edges, transitive chains and disconnected canonical aliases; F05/F10/F11/F15 fixed |
| 4. Temporal | Before/equal/after by one microsecond for eight evidence kinds, old observation/future availability, post-outcome observation, malformed/local/Date timestamps, timezone rollover and raw boundary times; F04 fixed |
| 5. Held-out locks | Original/nested/array mutation, valid clone, modified clone, cloned handle, candidate/version/hash/configuration/target/domain/metric/seed/split/reference changes; lock bytes remain authoritative only in-process; F06 fixed |
| 6. Calibration | Parameters/status/gates, dataset/split/seed/preprocessing/software mutation, rehash/serialization, different roles and caller-input aliasing; F08 fixed; self-consistent new protocols are new research artifacts, not authenticated originals |
| 7. Comparison | All pins plus manifest/hash/serialization/contributions/exclusions/references/metric/uncertainty; same-input equality remains enforced |
| 8. Authority escalation | Searched fixed gate literals, null physical outputs, reference assessments, independent/verified metadata, selection and probability; no physical/scientific/production escalation demonstrated |
| 9. Scientific governance | No branch promotes software, synthetic data, repetition, workshop labels, coverage, mutation success or counts into physical authority |
| 10. Fail-closed | Null/undefined/extra fields, unsupported versions/IDs, malformed references, graph cycles, contradictory declarations, oversize and invalid numerics; F02/F05/F06/F09/F11/F12 fixed |
| 11. Resources | Expanded shared DAGs, cumulative strings/keys, depths, arrays, graph fan-out, reference entry points, contribution path expansion and two actual 10k repeats; F02/F11 fixed; no production-capacity claim |
| 12. Concurrency/determinism | Eight same-input Promise-scheduled synchronous executions, isolated locks/indexes, mutable caller aliases and exported registry mutation; F08/F15 fixed; not a multi-process race campaign |
| 13. Database/API | Five real tests: upstream authorization, actual V9 snapshot preservation, future maintenance, preserved prior manifest, exact ride START and D07 operational mileage, no research endpoint |
| 14. Test quality | Baseline mutation probes, substantive source changes, fixture isolation, exact locked changes and protected-state assertions; F13 strengthened; no random-fuzzer or exhaustive-proof claim |
| 15. Report consistency | Historical vs current counts, original harness-only diagnosis, revised resource ceiling, scope and scientific statuses; F14 corrected |

## 5. Findings

All fixed findings below remain disclosed. “Fixed” means an engineering correction
and regression evidence, not scientific approval.

| ID | Classification / kind | First divergence or code evidence; root cause | Fix and disposition |
| --- | --- | --- | --- |
| F01 | HIGH — actual trust-boundary defect | Custom array prototype executed inherited `map`; Proxy reflection/read traps were allowed; stream read `request` before descriptor validation. Initial attack log reproduced all three failures. | Reject proxies before reflection, require exact array prototype, guard stream entry first. Regression asserts attacker callbacks are never invoked. FIXED. |
| F02 | HIGH — actual resource/fail-closed defect | Guard bounded individual strings but not cumulative bytes; repeated object aliases entered an unbudgeted recursive fallback. Reference registration lacked the row-entry ceiling; child-list construction repeatedly copied arrays. | Iterative ancestor-aware expanded-tree traversal, cumulative UTF-8/key budget, shared row/reference/manifest limits, linear child accumulation. Repeated DAG/cycle and cumulative-string regressions. FIXED. |
| F03 | MEDIUM — actual determinism defect | Reordering identical row dependency edges changed calibration serialization; reference edges were likewise not normalized. | Sort edge lists without deleting repeated edges. Duplicate-edge invalidity remains detectable; row/reference ordering regressions pass. FIXED. |
| F04 | HIGH — actual temporal correctness gap | Availability before observation and post-outcome observation returned no temporal code. Raw D04/D06/D07 transport times were outside the canonical-cell scan. Offset rollover can produce an expanded year unsuitable for lexicographic comparison. | Clock-order and both outcome checks, microsecond ISO scan of boundary transports, four-digit normalized-year guard. Before/equal/after, timezone, malformed/Date and raw-source regressions. FIXED. |
| F05 | HIGH — actual graph entry-point/fail-closed gap | Direct `addReference` accepted dependent-with-no-parents; graph methods could throw yet leave a caller able to finish a clean partial graph. | Validate contradictory/repeated reference edges; sticky `INDEX_INPUT_REJECTED` on rejected additions/bindings. Finish blocks and partition throws after rejection. FIXED. |
| F06 | HIGH — actual runtime role bypass | `evaluateLockedResearch(lock, entry, "CALIBRATION" as any)` did not throw. The TypeScript union was the only restriction on the role argument. No scientific completion was granted. | Runtime VALIDATION/HELD_OUT allowlist before lock/evaluation. FIXED. |
| F07 | MEDIUM — actual result-boundary weakness | `modelSelection` accepted arbitrary result-shaped objects or cloned outputs. Fixed gate literals prevented promotion, but purported result provenance was unchecked. | Private WeakSet of issued immutable results; maximum four; forged/cloned outputs rejected. This is execution provenance, not scientific trust. FIXED. |
| F08 | MEDIUM — actual caller-state mutation | Preparing calibration froze caller-owned canonical input through artifact aliases. The initial non-mutation test observed `Object.isFrozen(f.input) === true`. | Freeze a private canonical JSON copy; reuse the same serialization as SHA-256 preimage instead of serializing twice. Caller stays unfrozen and byte-identical. FIXED. |
| F09 | HIGH — actual coordinate mismatch | A sparse boundary for another target was accepted under the D08 target pin. The adapter result was not checked against D08 target/domain. | Require both coordinates to match; original D05 interpretation unchanged. FIXED. |
| F10 | HIGH — actual cross-case leakage evasion | Two streamed cases reused the same canonical motorcycle input, but caller-relabeled ledger identities concealed CALIBRATION/HELD_OUT overlap; final codes were empty. | Bind verified canonical motorcycle and known source identities into retained stream graph. Cross-role alias attack now blocks. Undeclared real-world aliases remain unknown. FIXED. |
| F11 | HIGH — actual resource amplification gap | A compact 16-node fully connected dependency DAG passed without a work-bound rejection; the called legacy evaluator enumerates paths. A node/edge ceiling alone does not bound expanded paths. | D08 preflight memoized path/work guard before unchanged evaluator: 128 contributions/declarations, 128 parents each, 10,000 expanded-work ceiling; cycles reject. FIXED. |
| F12 | MEDIUM — actual misleading accounting | A favorable canonical eligibility label with `contradictory_input=true` still counted one eligible case. | Require consistency of the existing eligibility result: flags, policy, blockers and undecided reasons. Does not establish new eligibility/scientific requirements. FIXED. |
| F13 | MEDIUM — missing/weak tests | Original duplicate-independence mutant merely injected an extra output marker; protected-state test compared the motorcycle but not populated V9 snapshots/categories/history. Several hostile object/role/temporal paths lacked regressions. | Mutate actual source-identity union behavior and probe connected grouping. Real existing API seeds nonempty V9 snapshots; compare all protected rows before/after research and check other-owner API denial. 59 targeted cases added, no count padding. FIXED. |
| F14 | LOW — documentation inconsistency | Original report's “all failures were test harness” narrative and two-million-node ceiling became false after review. Historical counts were not current-tree counts. | Preserve original logs/history explicitly; reconcile current findings, stricter budgets, performance, counts and scope in both reports. FIXED. |
| F15 | HIGH — actual shared-registry integrity gap | Exported `researchIdentityKinds` was TypeScript-readonly but not runtime-frozen; callers could remove a dimension from every graph's union loop. Late adversarial probe observed `Object.isFrozen(...) === false`. | Runtime-freeze the registry; strengthen the existing concurrency test to reject mutation before checking deterministic runs and state isolation. Existing dependency registries were already frozen. FIXED. |

No authority-escalation BLOCKER was demonstrated. HIGH findings blocked review
acceptance while unresolved; they were not relabeled limitations to preserve
closure.

## 6. Severity

- **BLOCKER:** none demonstrated for physical/scientific/production authority.
- **HIGH:** F01, F02, F04, F05, F06, F09, F10, F11, F15; fixed.
- **MEDIUM:** F03, F07, F08, F12, F13; fixed.
- **LOW:** F14; corrected.
- **OBSERVATION:** declared identity is not authenticated identity; hashes are
  not signatures; streaming clearance is final-only; resource ceilings are
  software limits; synchronous Promise tests are not distributed concurrency.
- **NO ISSUE found within reviewed evidence:** fixed scientific gates, physical
  null/abstention, exact comparison pins, opaque WeakMap lock identity, absence
  of D08 production imports/writes, upstream owner checks and frozen V9 hashes.

“NO ISSUE” is scoped evidence, not proof of absence of all possible defects.

## 7. Evidence

Retained failure history:

| Log | Exact result / interpretation |
| --- | --- |
| `/tmp/d08-review-initial-attacks.log` | 1 failed suite; 12 failed, 1,147 filtered/skipped; exit 1. Eleven were implementation divergences; the initial future-source fixture also created an invalid interval and was corrected as described below. |
| `/tmp/d08-review-first-fix.log` | 2 passed suites /1,160 passed; exit 0. Initial 12 regressions plus baseline and 20-mutant runner. |
| `/tmp/d08-review-second-attacks.log` | 1 failed suite; 2 failed, 1,159 filtered/skipped; exit 1. Canonical cross-case alias and contribution-work attacks. |
| `/tmp/d08-review-second-fix.log` | 1 failed /2 passed suites; 5 failed /1,202 passed; exit 1. One genuine eligibility divergence and four artifact-test aliasing mistakes described below. |
| `/tmp/d08-review-registry-attack.log` | 1 failed suite; 1 failed, 1,205 filtered/skipped; exit 1. Runtime registry immutability check, before F15 fix. |
| `/tmp/d08-review-focused-prior.log` | Earlier review checkpoint: 4 suites /1,209 passed, 292.11 s; exit 0. Not final. |
| `/tmp/d08-review-focused-abandoned.log` | Detached scheduling attempt retained only command text, no footer or numeric exit; NOT a completed or passing run. Final verification uses foreground commands. |
| `/tmp/d08-review-integrity-parser-prior.log` | Verification-script error, exit 1: line-anchored parsing missed four passing suite records prefixed by migration progress. Corrected parsing checks every requested path and the unchanged full footers; no test result was changed. |

Filtered attack probes intentionally ran only selected tests; their skipped
counts are not full-regression passes. Final full runs have no skips or xfails.

Two new attack-fixture errors are disclosed rather than counted as defects:

1. Moving D06 `observedAt` past its unchanged `endedAt` triggered the existing
   `D06_NEGATIVE_INTERVAL` first. The attack was corrected to move `recordedAt`
   one microsecond beyond evaluation with old observation. The assertion still
   requires D08 `LEAKAGE_DETECTED`; no D06/D07 check was weakened.
2. `structuredClone` preserved shared artifact/request pin aliases. Altering a
   top-level pin also altered the embedded request, creating a consistently new
   protocol rather than an inconsistent serialized artifact. The attack now
   uses actual JSON transport before alteration/rehash; unchanged rejection
   assertions test inconsistency. A separate regression explicitly proves that
   consistently reauthored research data has a different identity, no production
   authorization, and cannot pass the original held-out lock.

Later F02/F05 extensions and the expanded-year guard were code-inspection
findings with passing targeted regressions; no fabricated pre-fix failing run is
claimed for every individual subcase. F11's test reproduces admission without
the work bound, not a deliberately process-killing large-graph benchmark.

## 8. Fixes

Only six existing D08 code/test files changed, plus the original D08 report and
this requested review report. Fixtures, sequencer, old candidates, all D01–D07
interpreters, V9 and production routes remain unchanged.

Important safety details:

- Data guard: depth 64; 250,000 expanded nodes/queued work; individual string
  limit 1,048,576 characters; cumulative string/key UTF-8 limit 8,388,608 bytes.
  Repeated aliases consume work again; genuine cycles reject.
- Per-entry rows remain at most 2,048, references 256, comparisons four.
  Persistent graph ceiling is 100,000 total internal nodes, 250,000 dependency
  edges and 67,108,864 accounted fingerprint/canonical-key bytes. Canonical-key
  growth also checks a 1,000,000-key ceiling. These are not total-RSS guarantees.
- Manifest binding nodes count toward graph resource ceilings, but reported
  research-row counts exclude those implementation nodes. No silent eviction.
- The contribution guard bounds expanded legacy traversal; it does not
  implement another contribution-admission/scientific interpreter.
- Calibration freezes only a private canonical transport copy. Fixed statuses,
  empty parameters and existing calibration/reference contracts remain intact.
- Source mutation #5 now breaks actual union behavior; the mutation count stays
  20. All probes run on the unchanged baseline before testing isolated bundles.
- Scale timeout was raised from 300 to 420 seconds for reporting headroom after
  the real guarded checkpoint took about 291 seconds. Both 10,000-case repeats,
  all stages, exact digest, workload counts and yield frequency are unchanged.
  This is a software test timeout, not a scientific threshold or weakened
  correctness assertion.

## 9. Remaining limitations

1. IDs/labels do not authenticate motorcycles, owners, real-world aliases or
   independent observations. Known canonical identities are conserved across
   streaming cases; omitted/undisclosed external relations cannot be discovered.
2. `STRUCTURAL_ONLY`, case counts and seeded partitions are not scientific
   independence/sufficiency. Configuration-family grouping is intentionally
   conservative and can reject related cohorts.
3. Stream results are provisional until the final global check. A consumer that
   stops early has no completed dataset clearance. Generation is incremental;
   identity retention is O(unique identities and edges), not constant memory.
4. Lock/result handles are process-local identities, not persistent signed
   approvals. Cloned/deserialized locks or result objects cannot impersonate
   issued handles. Serialized calibration verification establishes internal
   consistency, not creator authenticity or an externally trusted original.
   Locks deliberately pin original serialized arrays/timestamp representations;
   even a semantically equivalent post-lock reorder can reject. Calibration
   canonicalization invariance is not permission to modify a locked protocol.
5. Distinct transport/resource bounds are explicit rejection conditions, not
   production sizing recommendations. Larger-than-10k operation and sustained
   peak-memory stability are not established. No million-case claim remains.
6. No random-fuzzer campaign, multi-worker race test, exhaustive mutation
   analysis or independent external security audit was performed. Generated
   tests share fixture construction; 1,024 seeded cases are not 1,024 independent
   scientific populations.
7. Legacy nested D04–D07 interpreters remain unchanged. D08 adds its own exact
   temporal/resource admission guard rather than claiming it repaired every
   historical interpreter or reconstructed missing historical semantics.

## 10. Scientific-governance limitations

| Gate | Unchanged status |
| --- | --- |
| Software framework | SOFTWARE_FRAMEWORK_PASS, scoped to executed engineering checks |
| Research execution | RESEARCH_EXECUTION_PASS, not physical output |
| Artifact | RESEARCH_ARTIFACT_ONLY_NOT_FITTED |
| Physical calibration | CALIBRATION_PHYSICAL_AUTHORITY_NOT_ESTABLISHED |
| Reference authority | REFERENCE_AUTHORITY_NOT_ESTABLISHED |
| Validation | VALIDATION_NOT_COMPLETED |
| Held-out validation | HELD_OUT_NOT_COMPLETED |
| External validation | EXTERNAL_VALIDATION_NOT_COMPLETED |
| Independent scientific review | INDEPENDENT_REVIEW_NOT_COMPLETED |
| Confidence semantics / probability | CONFIDENCE_SEMANTICS_NOT_ESTABLISHED; probability null |
| Model selection | MODEL_SELECTION_NOT_ESTABLISHED; preferred candidate/ranking null |
| Scientific authority | SCIENTIFIC_AUTHORITY_NOT_ESTABLISHED |
| Production authorization | PRODUCTION_AUTHORIZATION_NOT_ESTABLISHED |

Passing engineering tests/mutations, this internal review, synthetic semantic
fixtures, workshop labels, repeated observations, coverage or counts cannot
change those states. Physical values remain null and physical abstention true.

## 11. Test reruns

Final post-F15 reruns completed from the final source:

| Scope | Suites / tests | Start UTC | Duration | Exit |
| --- | --- | --- | --- | --- |
| Focused D08 | **4 /1,213 passed** | 14:54:40 | 269.65 s | 0 |
| Single-command combined D01–D08 | **61 /2,160 passed** | 14:59:20 | 289.33 s | 0 |

Both have zero failed/skipped/xfail tests and zero runner errors. The preceding
pre-F15 full checkpoints remain in `/tmp/d08-review-focused-pre-registry.log`
and `/tmp/d08-review-combined-pre-registry.log`; they are not substituted for
post-fix runs. The unchanged historical D01–D07 run was 57/947; no fresh
standalone 57-suite run is claimed because its exact membership is included
in the new combined run.

Final log paths:

- `/tmp/d08-review-focused-final.log`
- `/tmp/d08-review-combined-final.log`
- `/tmp/d08-review-typecheck-final.log`

The executed focused command was:

```sh
NODE_ENV=test LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache --config=./src/test/healthResearchSequencer.ts --testTimeout=420000 --hookTimeout=120000 src/test/healthResearchGovernance.test.ts src/test/healthResearchMutations.test.ts src/test/healthResearchPerformance.test.ts src/test/health-research.integration.test.ts
```

The combined log's first line contains the complete expanded 61-path command:
the accepted combined command's exact membership/configuration, with only
`--testTimeout=420000` replacing `--testTimeout=300000`. The integrity check
compared its explicit path set to the unchanged 57-path baseline plus the four
D08 paths, rejected duplicates, and found a passing record for every path.
`pnpm --filter @workspace/api-server run typecheck` passed with explicit exit 0
after the final registry fix.

Each final test log records its full expanded command, own suite/test footer and
numeric exit code. Combined counts must come from that combined execution, not
addition of separate scopes. Current focused membership is 1,206 governance
tests, one 20-mutant runner, one two-repeat scale test and five real API/SQL tests.
The 1,024 generated, 20 A–T metamorphic and 24 original fuzz cases are subsets,
not extra totals. There are 59 added cases over the accepted 1,147 governance
baseline; strengthened existing cases do not increase the count.

Performance observations from the final post-F15 focused run, not production
capacity (milliseconds, rounded):

| Operation | Repeat 1 | Repeat 2 |
| --- | ---: | ---: |
| Streamed execution | 78082.64 | 76344.08 |
| Calibration preparation | 54961.35 | 57531.52 |
| 10k-node leakage check | 525.07 | 590.35 |
| Partition | 23.04 | 21.78 |
| Metric inspection subset | 536.86 | 511.97 |
| Serialization subset | 1608.99 | 1572.22 |

Each repeat serialized 90,410,000 result bytes and 609,286,710 calibration
characters, with identical digest
`9a1db980ea5e62c993c2577d0c520bcfda4903b820ebca04bd7a41f839dd73ec`.
Metric/serialization subsets are included in execution time. RSS observations
were 127,143,936 → 428,679,168 → 610,349,056 bytes; these are process observations,
not heap peaks or per-candidate allocation guarantees. Raw logs retain CPU,
heap, stage timings and precision. Both final logs also show 20/20 baseline
mutation probes and 20/20 killed actual source mutants, zero survivors.

## 12. Integrity verification

Final review verification found backend typecheck exit 0, `git diff --check`
exit 0, empty migration diff and these exact direct frozen-file hashes:

| Frozen file | SHA-256 |
| --- | --- |
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

`/tmp/d08-review-integrity-final.log` records explicit exit 0, direct equality
against every hash constant, empty migration diff, whitespace check, exact
focused/combined path and footer verification, 20/20 mutation evidence, 13/40
report section counts, complete git status and an eight-file scope allowlist.
Only six D08 source/test files and the two D08 reports are changed.
Fresh owning-agent backend build passed with explicit exit 0 in
`/tmp/d08-review-build-final.log`. The API workflow was restarted once after the
review fixes. Startup at 15:08:58.898 UTC reported listening on port 5000 in
`/tmp/logs/RAHAL_API_20261001_150909_685_d7d20eec.log`. A proxied health request
returned `{"status":"ok"}` with exit 0 in `/tmp/d08-review-health-final.log`;
a fresh browser capture confirmed the same response. These are new post-fix
checks, not historical D08 evidence.

## 13. Final D08 engineering status

**D08_ENGINEERING_REVIEW_PASS_WITH_REMAINING_NONBLOCKING_OBSERVATIONS**

All 15 identified findings have corrections. Final post-registry regressions,
typecheck, integrity reconciliation, fresh build and API startup/health checks
passed. No identified BLOCKER or HIGH remains unresolved. The bounded limitations
in §9 remain explicit; this is not exhaustive assurance or an external audit.

This status cannot close independent scientific review, physical calibration,
physical validation, production model selection or production authorization.
**STOP after this review. Do not open D09 or D10 without explicit acceptance.**