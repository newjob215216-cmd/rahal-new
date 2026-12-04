# Health V2 D08 — aggregation, calibration, validation and model-selection boundary

## 1. Executive status

**PASS:** D08 research software framework and research-only execution, including
the final adversarial-review reruns: **4 focused suites /1,213 tests** and
**61 combined suites /2,160 tests**, each with an executed footer and exit 0.
**PASS:** fresh post-review backend build, API startup and health check.
**OPEN:** physical reference authority and every
scientific release gate. **NOT_ESTABLISHED:** physical calibration, model selection
and production authorization. **NOT_TESTED:** scientific predictive performance.

`SOFTWARE_FRAMEWORK_PASS` and `RESEARCH_EXECUTION_PASS` describe software tests,
not a validated physical model. No winner, physical coefficients, production
endpoint or V2 activation was introduced. The internal adversarial review found
and fixed real D08 defects; it was not a no-defect endorsement of the old counts.
See `health-v2-d08-final-adversarial-review.md` for all 15 findings, evidence and
remaining nonblocking observations. Current verification is in §39; earlier
1,154/2,101 results and build/startup checks are retained as **historical** evidence.

## 2. Scope

**PASS:** research-only D08 after the accepted D07.1 tree and internal review
verification. **OPEN:** independent scientific review. **NOT_ESTABLISHED:**
production release. **NOT_TESTED:** D09/D10.

Both supplied briefs were inspected. Inspection order was existing candidate
framework, target/contribution architecture, reference contract, calibration
foundation, canonical manifest, then D01–D07 boundaries. Only missing
orchestration, full identity leakage indexing, research protocol locks and
verification were added. No accepted D07/D07.1 source, tests or report changed.

Original D08-added files (the review adds its separately requested report):

- `artifacts/api-server/src/lib/healthResearchGovernance.ts`
- `artifacts/api-server/src/lib/healthResearchLeakage.ts`
- `artifacts/api-server/src/test/healthResearchFixtures.ts`
- `artifacts/api-server/src/test/healthResearchGovernance.test.ts`
- `artifacts/api-server/src/test/healthResearchMutations.test.ts`
- `artifacts/api-server/src/test/healthResearchPerformance.test.ts`
- `artifacts/api-server/src/test/healthResearchSequencer.ts`
- `artifacts/api-server/src/test/health-research.integration.test.ts`
- This report.

There are no schema, migration, package, public API, mobile or V9 changes.
The adversarial review edits six of these existing code/test files and this
report; fixtures, sequencer and D01–D07 source remain unchanged.
The standalone test sequencer configuration only starts the long scale test
first; it changes no suite membership, assertions, application configuration or
isolation. It is supplied explicitly to final verification commands.

## 3. Existing candidate models

**PASS:** reuse of `strict_complete`, `domain_conditional`, `bounded_partial`,
`abstention_heavy` at their frozen 1.0.0 versions. **OPEN:** future scientific
candidate eligibility. **NOT_ESTABLISHED:** physical superiority.
**NOT_TESTED:** newly invented candidate families; none were added.

Execution calls the existing `runCandidate`, not a cloned semantic evaluator.
The registry rejects unregistered IDs and versions. Generated complete semantic
cases demonstrate conditional output from the strict candidate while D08 still
abstains from physical output. Abstention-heavy retains its original boundary.

## 4. Target/domain architecture

**PASS:** existing ten target families and seven domain IDs are reused unchanged.
**OPEN:** approved mappings. **NOT_ESTABLISHED:** production domain bindings.
**NOT_TESTED:** field generalization to any mechanical domain.

Target, domain, contribution schema and version are pinned. Reference and
contribution mismatches reject before execution. Target definitions remain
NOT_VALIDATED; domain definitions remain UNAPPROVED_REVIEW_CATALOG. Evidence
quality, coverage, confidence and eligibility never become physical condition.

## 5. Aggregation contract

**PASS:** bounded research result includes candidate output, manifest identity,
target/domain, contribution assessments, reasons, leakage, uncertainty, metrics,
sample diagnostics and independent gate states. **OPEN:** physical aggregation.
**NOT_ESTABLISHED:** weights, lifespan curves or physical scalars.
**NOT_TESTED:** numerical physical aggregation.

`evaluateTargetContributions` remains the admission authority. Primary,
supporting, contextual, duplicate, derived and excluded dispositions retain the
existing dependency semantics; dependent support is not independent support.
Original exclusions require reason and exact ledger correspondence. Results
retain adverse records; leakage is never repaired by deleting them.

## 6. Model execution vs authority

**PASS:** separate execution, calibration, validation, held-out, reference,
scientific and production status fields. **OPEN:** every scientific completion
gate. **NOT_ESTABLISHED:** physical authority. **NOT_TESTED:** production rollout.

Every successful candidate run carries EXECUTED_RESEARCH_ONLY,
CALIBRATION_REQUIRED, VALIDATION_REQUIRED, HELD_OUT_REQUIRED,
SCIENTIFIC_AUTHORITY_NOT_ESTABLISHED and
PRODUCTION_AUTHORIZATION_NOT_ESTABLISHED. Physical value is null and physical
abstention is true even when software metadata is complete.

## 7. Ground-truth/reference contract

**PASS:** existing strict `parseReference` and `assessReference` reused.
**OPEN:** qualified physical reference collection. **NOT_ESTABLISHED:**
REFERENCE_AUTHORITY_NOT_ESTABLISHED. **NOT_TESTED:** actual field labels.

References preserve target/domain, subject/owner/configuration/component scope,
event, ordinal observation/effective coordinate, method, source, provenance,
uncertainty, conflict/adjudication and reference version. The existing contract
admits only built-in synthetic semantic records with null physical values.
Instrument qualification and real verifier acts remain unavailable, not invented.
Workshop/manufacturer-looking metadata, OCR, repetitions and “verified” labels
cannot promote authority. Real API inputs are tested without injecting synthetic
reference records into their missing-reference state.

## 8. Reference roles

**PASS:** CALIBRATION, VALIDATION, HELD_OUT and AUDIT_ONLY remain distinct.
**OPEN:** approved dataset-role protocol. **NOT_ESTABLISHED:** independent
physical observations. **NOT_TESTED:** real cohort assignments.

Calibration preparation rejects any non-calibration role in either ledger.
Validation and held-out research execution require the matching locked role.
Reference identity edges are joined to source-ledger edges, including shared
physical events across the two ledgers; isolated checks cannot hide that leak.

## 9. Leakage prevention

**PASS:** indexed transitive graph, all 18 identity classes and dependency checks.
**OPEN:** authentication of declared real-world identity. **NOT_ESTABLISHED:**
scientific independence. **NOT_TESTED:** malicious real-world identity aliases.

Classes: motorcycle, owner group, VIN, physical event, failure, repair, document,
receipt, OCR extraction, telemetry session, ride, route session, component
instance, service event, repeated measurement, provider feed, configuration
family and source. Union-find joins all connected support; role sets are checked
after full dependency closure. Missing references, cycles, contradictory IDs,
unknown dependence and malformed dependency declarations fail closed.

The graph is conservative: configuration-family overlap is always grouped in
this software protocol. Same-motorcycle temporal overlap is already grouped by
motorcycle. Dependency edges cover dependent components and transformed copies.
Exact duplicate rows coalesce but gain no independence. No protocol claims to
discover undeclared aliases or authenticate IDs from labels alone.
The review additionally binds verified canonical motorcycle/source identities
across streamed cases so caller ledger aliases cannot erase known overlap.
The identity registry is runtime-frozen. Rejected index additions poison the
handle; a caller cannot catch an error and obtain a clean partial partition.

## 10. Temporal leakage

**PASS:** evaluation-time pinning, future and post-outcome checks, canonical
manifest timestamp scan and microsecond-adjacent test. **OPEN:** any approved
retrospective/forecast-window protocol. **NOT_ESTABLISHED:** such an exception.
**NOT_TESTED:** physical forecasting.

All declared observation, availability, interval-end and configuration-availability
times must not exceed evaluation time. Observation or availability after outcome
fails closed, as does availability preceding observation.
Tests cover future maintenance, repair, failure, owner event, configuration,
component revision, mileage and telemetry. Future canonical evidence remains
blocked even if omitted from the caller's research ledger. D04/D06/D07 execution
coordinates must match the pinned evaluation coordinate. Raw boundary transport
timestamps are also scanned at microsecond precision. Expanded-year timezone
rollovers are rejected rather than compared as ordinary fixed-width years.

Existing synthetic reference ordinals are not calendar instants. Their identity
edges are reused without manufacturing ISO timestamps or temporal authority.

## 11. Configuration leakage

**PASS:** immutable canonical manifest and exact hash checks; configuration and
ownership changes alter input identity and fail existing protocol locks.
**OPEN:** originally recorded historical semantic pins.
**NOT_ESTABLISHED:** reconstruction from present catalog state.
**NOT_TESTED:** recovered historical component semantics.

Missing declared historical configuration availability blocks ledger admission.
Current canonical manifests still explicitly say
`present_catalog_not_historical_pin`; D08 does not upgrade that basis. D02 profile
and D04 rule semantics remain owned by their existing interpreters. The real API
integration preserves an earlier manifest rather than silently refreshing it.

## 12. Calibration contract

**PASS:** deterministic research artifact preparation and strict serialization
verification. **OPEN:** authorized parameter fitting. **NOT_ESTABLISHED:**
CALIBRATION_PHYSICAL_AUTHORITY_NOT_ESTABLISHED. **NOT_TESTED:** physical fitting.

Pins include package identity/version, manifest/reference versions, target,
domain, candidate/version, parameter schema and empty parameter values,
calibration dataset, split, seed, preprocessing, canonicalization, contribution
schema, exclusion/leakage/calibration protocols, generated timestamp, software
version and environment. Existing `calibrationProtocol`, candidate parameter
declarations and `splitSemantics` are embedded unchanged.

Identical inputs give byte-identical canonical artifacts. Deserialization verifies
hash AND reconstructs the complete artifact; a caller-rehashed forged status is
not authority. Artifact status is RESEARCH_ARTIFACT_ONLY_NOT_FITTED, not physically
calibrated. Seeded partition proposals are explicit software assignments, not
approved sampling ratios or sample-size requirements.
Preparation freezes a private canonical transport copy, not caller-owned input.
A consistently reauthored protocol has a different identity and remains only a
research artifact; reconstruction/hash checks do not authenticate an origin or
replace the original in-process held-out lock.

## 13. Synthetic-data boundary

**PASS:** all new generated references remain semantic-only with null physical
value. **OPEN:** lawful actual datasets. **NOT_ESTABLISHED:** synthetic-to-physical
validity. **NOT_TESTED:** brake wear, lifespan, diagnostic accuracy or failure risk.

Complete fixtures mean the established test-only semantic prerequisites are
present; they are not complete physical measurements. No numerical physical
labels, weights, probability estimates or calibration truth were added.

## 14. Model comparison

**PASS:** controlled exact same-input runner. **OPEN:** scientifically comparable
physical outputs. **NOT_ESTABLISHED:** preferred production model.
**NOT_TESTED:** accuracy ranking.

The only varying axis is the registered candidate identity. Canonical manifest
and hash, source/contribution set, target/domain, coordinate, exclusions,
preprocessing, split, references, seed, metric, uncertainty and all protocol pins
must match. Any differing/invalid entry rejects with MODEL_COMPARISON_INVALID.
Rows/references/exclusions and contribution sets canonicalize their declared set
ordering; the canonical manifest itself is verified, never repaired. A comparable
research input does not establish evaluable physical reference metrics.

## 15. Metrics

**PASS:** versioned applicability contract, exact software abstention accounting.
**OPEN:** approved target-specific metric protocols.
**NOT_ESTABLISHED:** numerical physical metric values.
**NOT_TESTED:** calibration error, discrimination or predictive accuracy.

Abstention accounting is SOFTWARE_ACCOUNTING_ONLY. Absolute/squared error and
interval-coverage declarations are representable but NOT_EVALUABLE with null
physical values. No physical error is calculated against synthetic labels.
Metric changes alter the comparison identity and are rejected after lock.

## 16. Abstention quality

**PASS:** cases, eligible cases, abstained cases, missing/conflicting/unsupported
cases and explicit reasons are reported. **OPEN:** scientific abstention utility.
**NOT_ESTABLISHED:** production preference from coverage.
**NOT_TESTED:** coverage optimization.

Exact rational accounting is reused; no floating-point confidence policy or
ranking is introduced. Semantic eligibility is kept separate from actual output:
even a semantically eligible case can and does abstain physically.

## 17. Uncertainty

**PASS:** missing evidence, disagreement, unsupported target/domain, measurement,
model, prediction interval, epistemic and aleatoric states remain separate.
**OPEN:** validated uncertainty characterization.
**NOT_ESTABLISHED:** prediction interval or confidence probability.
**NOT_TESTED:** empirical interval coverage.

The uncertainty schema rejects arbitrary confidence/probability additions.
Prediction interval and confidenceProbability remain null. Unsupported target
and domain diagnostics preserve the existing registry's status.

## 18. Calibration vs confidence

**PASS:** artifact creation does not change confidence state.
**OPEN:** claim-specific validation and interpretation.
**NOT_ESTABLISHED:** CONFIDENCE_SEMANTICS_NOT_ESTABLISHED.
**NOT_TESTED:** calibrated probability interpretation.

The confidence-as-probability source mutation is killed by an unchanged baseline
probe. Calibration, reference, validation and held-out state are not collapsed.

## 19. Model selection

**PASS:** explicit selection record with reasons and null candidate preference and
metric ranking. **OPEN:** independent scientific selection protocol.
**NOT_ESTABLISHED:** MODEL_SELECTION_NOT_ESTABLISHED.
**NOT_TESTED:** production authorization or ranking.

Reasons retain insufficient reference/sample, incomplete calibration, validation,
held-out and external validation, scientific review requirement, and leakage when
present. Only locally issued immutable execution results are admitted;
result-shaped forgeries and clones are rejected. PRODUCTION_AUTHORIZED is never populated. First-candidate and
automatic-best-metric mutations are killed. No “best” or “winner” claim is made.

## 20. Held-out validation

**PASS:** trusted in-process lock handle pins the entire input/protocol before
research evaluation. **OPEN:** actual locked held-out dataset.
**NOT_ESTABLISHED:** HELD_OUT_NOT_COMPLETED.
**NOT_TESTED:** held-out physical model performance.

WeakMap-held original canonical bytes cannot be replaced by a caller-supplied
hash. Changes to parameters, features, thresholds, exclusions, references,
metrics, rows, versions, split and configuration fail lock verification.
Unchanged matching-role inputs may execute research only. No tuning, exclusion
of an inconvenient outlier or reuse of held-out outcomes in calibration occurs.
Locks are intentionally in-process, not a newly invented persistent workflow.

## 21. External validation

**PASS:** independent external-validation state preserved.
**OPEN:** actual external source/organization/process dataset.
**NOT_ESTABLISHED:** EXTERNAL_VALIDATION_NOT_COMPLETED.
**NOT_TESTED:** external validation.

No internal split is labeled external validation. The contract cannot promote
this gate from software checks or caller declarations.

## 22. Data/sample sufficiency

**PASS:** structured eligible cases, motorcycle/event counts, target/domain and
configuration coverage, outcome absence, missingness, conflict ratio, temporal
coordinates and cohort-diversity status. **OPEN:** approved sufficiency policy.
**NOT_ESTABLISHED:** SAMPLE_SUFFICIENCY_NOT_ESTABLISHED.
**NOT_TESTED:** scientific minimum sample size.

Counts describe software input, not independently authenticated observations.
No minimum sample size, class balance threshold or confidence probability is
invented. Identity grouping explicitly reports scientific independence unavailable.

## 23. Rare events

**PASS:** no-authenticated-outcome state remains visible instead of declaring
successful performance on zero outcomes. **OPEN:** reviewed rare-event protocol.
**NOT_ESTABLISHED:** rare-failure reliability.
**NOT_TESTED:** all-positive/all-negative real splits.

Missing outcomes, single-subject/configuration scope, unsupported configurations
and sparse inputs retain explicit diagnostics. Zero authenticated events cannot
justify a reliability estimate. Real class labels and rare-event thresholds are
not invented merely to populate a metric.

## 24. Confounding

**PASS:** named confounding concerns retained.
**OPEN:** scientifically justified adjustment protocol.
**NOT_ESTABLISHED:** causalAdjustment.
**NOT_TESTED:** causal identification.

Mileage, age, configuration, component revision, maintenance, usage, environment,
owner behavior, workshop selection, geography and reporting remain concerns.
D04 dependency/causal interpretation is reused, never converted to measured
condition or a new causal coefficient.

## 25. Missing data

**PASS:** D05 integration and canonical absence states preserved.
**OPEN:** scientific handling policy.
**NOT_ESTABLISHED:** physical imputation.
**NOT_TESTED:** imputation models.

Missing, unknown, unavailable and unsupported values are not silently filled.
Preprocessing is pinned to identity-no-imputation/1. Sparse requirements continue
to be evaluated by the existing D05 adapter.

## 26. Outliers/anomalies

**PASS:** observed, suspicious, conflicting, invalid and excluded_by_protocol
states represented; exclusions require matching reasons.
**OPEN:** approved outlier protocol.
**NOT_ESTABLISHED:** automatic physical outlier thresholds.
**NOT_TESTED:** robust physical estimation.

Suspicious rows remain in the ledger; invalid rows block rather than disappear.
Conflicts affect diagnostics. Removing held-out rows violates the full protocol
lock, including removal of a flagged outlier after inspection.

## 27. Robustness

**PASS:** complete/sparse/adverse, duplicates, ordering, future evidence,
ownership/configuration changes and malformed inputs tested.
**OPEN:** wider field distributions.
**NOT_ESTABLISHED:** robustness of any physical model.
**NOT_TESTED:** exhaustive adversarial coverage.

Resource budgets are explicit software limits: bounded per-entry ledgers,
reference sets, depth and traversal work; the streaming identity index retains
global groups rather than silently evicting inconvenient history.
The review counts expanded shared-object trees and cumulative UTF-8 bytes,
rejects proxies/accessors/custom prototypes before execution, and preflights
legacy contribution path expansion. These are software ceilings, not scientific
sample policies. Exact ceilings and limitations are in the review report §8–9.

## 28. Numerical safety

**PASS:** existing exact decimal/rational helpers reused and exercised.
**OPEN:** future approved numerical model.
**NOT_ESTABLISHED:** physical numerical thresholds.
**NOT_TESTED:** arbitrary unbounded arithmetic.

Tests include 200-digit magnitudes, bounded multiplication overflow, 1e-128,
unsupported exponents/underflow, divide-by-zero, malformed/NaN/Infinity/negative
inputs, 100 exact repeated additions, values beyond Number's safe integer
precision and serialization round trip. No Number conversion of physical
decimals, hidden rounding tolerance or probability policy was introduced.

## 29. Property tests

**PASS:** 1,024 separately executed generated test cases.
**OPEN:** more diverse lawful real datasets.
**NOT_ESTABLISHED:** population representativeness.
**NOT_TESTED:** exhaustive state space.

Exactly 256 complete synthetic, 256 sparse/adverse, 256 leakage and 256
split/partition cases execute under deterministic seeds. Complete cases execute
all four candidates twice, compare canonical outputs and calibration bytes, and
assert semantic conditional output with physical abstention. Leakage cases cycle
through all identity dimensions, including reordered evidence. Partition cases
prove connected grouping and order-independent assignment.

## 30. Metamorphic tests

**PASS:** all 20 A–T transformations execute with explicit expected outcomes.
**OPEN:** additional domain-specific transformations.
**NOT_ESTABLISHED:** scientific validity from metamorphic checks.
**NOT_TESTED:** exhaustive transformations.

| Transformation | Expected outcome |
| --- | --- |
| A reorder; B same-source duplicate; C derived duplicate; D irrelevant evidence | Research-only, physically abstained |
| E conflict | Research-only, conflict count preserved, physically abstained |
| F remove required evidence | Research-only, physically abstained |
| G move after evaluation | LEAKAGE_DETECTED |
| H move before evaluation | Research-only, physically abstained |
| I ownership epoch; J configuration revision | New identity; prior lock rejects; physical abstention retained |
| K candidate version; L calibration version | Rejected |
| M split identity change | New identity; prior lock rejects |
| N calibration–holdout leak | LEAKAGE_DETECTED |
| O remove reference authority; P add synthetic physical label | Rejected |
| Q physical metric declaration | NOT_EVALUABLE, null physical value |
| R probability-like uncertainty | Rejected |
| S suspicious outlier | Retained and physically abstained |
| T remove held-out outlier | LOCK_REJECTED |

## 31. Fuzz/adversarial

**PASS:** 24 named malformed/adversarial injection tests plus separately executed
duplicate, dependency, temporal and identity cases.
**OPEN:** additional randomized campaigns.
**NOT_ESTABLISHED:** exhaustive fuzz coverage.
**NOT_TESTED:** a random-fuzzer runtime campaign.

The 24 deterministic injection cases cover registry, candidate config, package,
reference, split, cyclic object graph, metric, parameter schema, uncertainty,
ID/version/hash/dataset, invalid role, NaN, Infinity, negative, oversized dataset,
forged validation/calibration/ground-truth/production authority, getter and
undefined. Contradictory duplicate rows, directed dependency cycles, missing
dependency references and invalid partition graphs have dedicated tests.
Nothing is silently repaired or promoted.

## 32. Mutation tests

**PASS:** 20 named actual implementation-source mutations killed, 20 unchanged
baseline probes passed, zero survivors.
**OPEN:** broader mutation coverage.
**NOT_ESTABLISHED:** exhaustive mutation testing.
**NOT_TESTED:** all possible source mutations.

The mutations are calibration leakage; holdout leakage; shared physical-event
leakage; future evidence; duplicate independence; synthetic physical truth;
uncalibrated-to-calibrated; research-to-production; first-candidate preference;
automatic metric ranking; sample insufficiency bypass; missing-reference
suppression; target, domain, model-version, calibration-version and split
mismatch bypasses; confidence probability; abstention suppression; post-hoc lock
bypass. Esbuild applies exact uniquely matched edits only in isolated in-memory
bundles. Repository source is never mutated. Full per-mutant results are emitted
as `D08_MUTATIONS` in the focused and combined logs.
Review correction: the duplicate-independence mutant now changes actual
source-identity union behavior, rather than merely adding an output marker.

## 33. Integration

**PASS:** 5 PostgreSQL/API tests and pure existing-boundary integration.
**OPEN:** actual authorized scientific datasets.
**NOT_ESTABLISHED:** physical authority from database rows.
**NOT_TESTED:** new public research endpoints; none exist.

Real disposable PostgreSQL plus the existing Express API exercise authorized
canonical loading, no-write research evaluation, other-owner rejection, forged
loader context rejection, future maintenance, historical manifest preservation,
START/STOP/SAVE, exact START timestamp persistence, D07 operational mileage and
absence of a V2 research endpoint. D01 configuration and D03 source authority
arrive through the original canonical loader; D02/D04/D05 semantic boundaries
and D06/D07 evaluators are reused unchanged. Temporary test schemas run existing
migrations; no application migration or historical rewrite occurs.
The review strengthened existing tests without changing the five-case count:
an existing V9 API call first creates nonempty snapshots/categories; all such
rows, history and motorcycle state are compared before/after D08 execution.
Other-owner denial is checked through both loader and real API.

## 34. Performance observations

**PASS:** two actual 10,000-case runs, each including separate 10,000-package
preparation and 10,000-node split/leakage workloads.
**OPEN:** measured larger runs and optimization.
**NOT_ESTABLISHED:** production throughput.
**NOT_TESTED:** 100,000 or 1,000,000-case execution.

Adversarial-review final focused measurements (milliseconds; raw logs retain
full precision in `/tmp/d08-review-focused-final.log`):

| Operation | Repeat 1 | Repeat 2 |
| --- | ---: | ---: |
| Streamed execution including validation/accounting/serialization | 78082.64 | 76344.08 |
| Calibration artifact preparation | 54961.35 | 57531.52 |
| 10,000-node leakage indexing/check | 525.07 | 590.35 |
| Deterministic partition generation | 23.04 | 21.78 |
| Metric accounting inspection/assertion subset | 536.86 | 511.97 |
| Result serialization subset | 1608.99 | 1572.22 |
| Process CPU user /system | 141144.31 /1901.39 | 143134.10 /1680.13 |
| Heap before /after bytes | 41018800 /108946232 | 108966304 /303335808 |
| RSS before /after bytes | 127143936 /428679168 | 428679168 /610349056 |

Each repeat serialized 90,410,000 result bytes and prepared 609,286,710 calibration
characters. Both result digests were
`9a1db980ea5e62c993c2577d0c520bcfda4903b820ebca04bd7a41f839dd73ec`.
Metric and serialization subsets are included in execution time, not additive.
Physical metric evaluation remains NOT_EVALUABLE; the metric timing is software
accounting inspection, not a benchmark of a physical error function. CPU/heap/RSS
are process observations, not isolated per-candidate costs or heap peaks.

Generation is incremental and results are not retained. Identity indexing uses
O(unique identities/dependency edges) memory, not constant memory. Streamed case
outputs are explicitly provisional until the final global leakage result; later
chunks can reveal earlier cross-role leakage. The former two-million-node ceiling
was replaced during review: at most 100,000 total graph nodes, 250,000 dependency
edges and 64 MiB of accounted fingerprints/canonical keys, with a separate
canonical-key ceiling. Manifest binding nodes consume the node budget. These
limits do not establish heap peaks or successful execution at the ceiling.
Tests yield to the event loop every 100 cases.

## 35. Discovered defects

**PASS:** initial failures retained rather than hidden.
**OPEN:** future independent external/scientific review.
**NOT_ESTABLISHED:** scientific approval from fixes.
**NOT_TESTED:** no new deployment in this subtask.

**Current adversarial review:** 15 findings were recorded, including actual
HIGH trust-boundary, resource, temporal, graph, role, coordinate and mutable
registry defects. All have corrections. The review report §5–8 records exact
divergences, classifications, retained failing logs and fixes. Two new attack
fixture mistakes are disclosed separately; they are not implementation defects.
**The table and closure-reconciliation narrative below are historical
implementation/closure evidence predating this review**, not current totals.

| Attempt/log | Initial outcome |
| --- | --- |
| `/tmp/d08-first-contract.log` | 1 suite /1143 tests passed, 27.87 s |
| `/tmp/d08-first-typecheck.log`, `/tmp/d08-second-typecheck.log` | Passed |
| `/tmp/d08-third-typecheck.log` | TS2339 nonexistent fixture.stop; TS2783 duplicate recordedAt |
| `/tmp/d08-first-mutation-integration.log` | 5 tests passed /1 failed; integration suite teardown also failed; 20/20 mutations killed |
| `/tmp/d08-first-performance.log` | Test body passed but runner exit failed: one unhandled onTaskUpdate timeout; not a passing run |
| `/tmp/d08-fourth-typecheck.log` | Passed after fixture fixes |
| `/tmp/d08-second-contract-integration.log` | 3 suites /1151 tests passed, 28.87 s |
| `/tmp/d08-focused-prior.log` | 4 suites /1153 tests passed, 239.80 s; zero errors/skips/xfails |
| `/tmp/d08-combined-incomplete.log` | Background launch ended without a completion footer or exit record; NOT a completed or passing run |
| `/tmp/d08-combined-sequencer-failure.log` | Zero tests executed; CLI sequencer path was not a constructor; one runner error |
| `/tmp/d08-combined-final.log` | 61 suites /2101 tests passed, 252.84 s |
| `/tmp/d08-focused-final.log` | 4 suites /1154 tests passed, 229.77 s |
| `/tmp/d08-final-typecheck.log` | Package-local backend typecheck passed |

Additional assertions strengthened cross-ledger identity leakage, boundary-time
pinning, complete semantic execution, invalid-partition rejection and canonical
manifest conflict/unsupported-component accounting. The held-out outlier
transformation explicitly starts with a suspicious HELD_OUT row before locking.

Closure reconciliation: **1,153 is the prior result, not the final focused
result.** The prior log records 1,146 governance tests; the final focused and
combined logs each record 1,147 governance tests. The added test is
`manifest conflicts and unsupported components survive research accounting`
in `healthResearchGovernance.test.ts`. It checks unresolved-conflict and
unsupported-component accounting. Strengthening the existing held-out
metamorphic case did not add a test. The other three focused suite counts are
unchanged. The final executed focused footer is **4 suites /1,154 tests**.
No test was added, removed or edited during this closure reconciliation.

## 36. First divergence

**PASS:** exact observable divergences recorded.
**OPEN:** independent review of scope.
**NOT_ESTABLISHED:** any D07 defect from these D08 test failures.
**NOT_TESTED:** hypothetical unexecuted failures.

Typecheck first reported TS2339: fixture.stop does not exist. Runtime teardown
likewise reported `fixture.stop is not a function`.
The integration timestamp assertion expected
`2026-10-01T13:38:49.416Z`, received `2026-10-01T13:38:49.431Z`.
The first scale test ran its assertions successfully but Vitest then reported
`[vitest-worker]: Timeout calling "onTaskUpdate"` and exited unsuccessfully.
The detached combined attempt produced no result footer and no exit record;
its process was no longer running when inspected. No counts are claimed from it.
The subsequent scheduling attempt failed before any test with
`TypeError: Sequencer is not a constructor`.

Those are the original implementation divergences. The later review's first
divergences include invoked hostile callbacks, accepted CALIBRATION runtime role,
changed artifact bytes after edge reorder, frozen caller input, empty leakage
codes for known canonical overlap, misleading eligibility counts and a mutable
exported identity registry. Exact evidence is in the review report §7.

## 37. Root cause

**PASS:** original implementation failures traced to new D08 harness code;
later review failures traced to the actual D08 boundary defects listed above.
**OPEN:** code-review feedback.
**NOT_ESTABLISHED:** a physical inference issue.
**NOT_TESTED:** unrelated product refactoring.

For the historical implementation failures: the database harness exposes
`destroy`, not `stop`. The START fixture supplied a
transport `recordedAt`, not an explicit ride `startedAt`; the existing API
correctly chose its own START instant. A synchronous 228-second workload starved
the Vitest reporting callback. No D07/D07.1 implementation fix was needed.
The background shell launch did not survive its enclosing execution boundary.
Vitest expects a sequencer constructor supplied through configuration, not the
CLI path string used in the first scheduling attempt.
This historical harness diagnosis does not apply to the later trust, graph,
temporal, runtime-role, aliasing, resource and registry defects.

## 38. Fix

**PASS:** exact harness corrections and unchanged assertions rerun.
**OPEN:** independent review of the bounded research framework.
**NOT_ESTABLISHED:** independent scientific approval.
**NOT_TESTED:** native/mobile UI.

Current review fixes are documented individually in the new review report:
data-only/budget guards, canonical edges, temporal scans, poisoned graph handles,
runtime role and coordinate checks, result provenance, private artifacts, known
canonical stream bindings, contribution work limits, coherent accounting and
registry freezing. No D01–D07 or scientific interpreter was replaced.
The following paragraph preserves original harness fixes; the review subsequently
raised only the scale timeout to 420 seconds for reporting headroom, retaining
all workloads, digest assertions and yields.

Cleanup calls `fixture.destroy()`. START supplies `startedAt: at`, retains exact
DB equality, and avoids duplicate transport property declarations. The scale
test yields with `setImmediate` every 100 cases and retains both 10,000-case runs,
all workload stages and identical digest assertion. Its explicit 300-second
software test budget is not a scientific threshold. No skip, expected failure,
weakened assertion or removal of an inconvenient case was added.
Final runs execute in the foreground. A dedicated test-only configuration passes
the actual sequencer constructor and starts the long scale workload first.
Every original suite still executes under normal isolation; no filtering,
sharding or expected-failure exemption is used.
A final formatting assertion found a missing EOF newline in a newly added source
file. New-file EOF terminators were normalized; no executable statement changed.

## 39. Full rerun + scientific gate status

**PASS:** final post-fix focused and single-command combined regression,
fresh backend build and API startup/health checks.
**OPEN:** scientific authority and independent scientific review.
**NOT_ESTABLISHED:** all scientific completion and release gates below.
**NOT_TESTED:** mobile/history reruns (neither package was touched).

**Current adversarial-review executed results, not arithmetic sums:**

| Scope | Suites / tests | Start UTC | Duration | Exit | Log |
| --- | --- | --- | --- | --- | --- |
| Final focused D08 | 4 /1213 passed | 14:54:40 | 269.65 s | 0 | `/tmp/d08-review-focused-final.log` |
| Final combined D01–D08 | 61 /2160 passed | 14:59:20 | 289.33 s | 0 | `/tmp/d08-review-combined-final.log` |

Both complete footers have zero failures, skips or xfails. The focused scope is
1,206 governance tests, one mutation-runner test (20/20 baseline probes and
20/20 killed source mutations), one two-repeat 10k scale test and five real
SQL/API tests. The combined command retains the exact 57-suite baseline and
adds exactly the four D08 paths; it is not an arithmetic reconstruction.
There are 59 new governance cases, plus strengthened existing assertions.
Final commands retain their expanded command text and explicit numeric exits.
Final typecheck and integrity checks passed (explicit exit 0); details are in the
new review report §11–12. Fresh build passed with exit 0 in
`/tmp/d08-review-build-final.log`. After one API restart, the server reported
listening on port 5000 at 15:08:58.898 UTC
(`/tmp/logs/RAHAL_API_20261001_150909_685_d7d20eec.log`). Proxied `/api/healthz`
returned `{"status":"ok"}` with exit 0 (`/tmp/d08-review-health-final.log`),
also confirmed by a fresh browser capture.
Final internal engineering status:
`D08_ENGINEERING_REVIEW_PASS_WITH_REMAINING_NONBLOCKING_OBSERVATIONS`.
All scientific gates below remain unchanged.

**Historical accepted D08 closure results below (before adversarial review):**

| Scope | Suites | Tests | Duration | Log |
| --- | --- | --- | --- | --- |
| Unchanged full D01–D07/D07.1 | 57 passed | 947 passed | 134.73 s | `/tmp/d08-d01-d07-regression.log` |
| D08 focused | 4 passed | 1154 passed | 229.77 s | `/tmp/d08-focused-final.log` |
| Single-command combined D01–D08 | 61 passed | 2101 passed | 252.84 s | `/tmp/d08-combined-final.log` |

No combined count is inferred by adding separate scopes. The single combined
command's own final footer proves 61/2101, with zero failures, skips or xfails.
The focused suite contains 1147 contract tests, one mutation-runner test, one
scale test and five real PostgreSQL/API tests. Within the 1147 contract tests are
1024 property cases, 20 A–T metamorphic cases and 24 named fuzz injections.
These are overlapping scope descriptions, not additional totals.

Exact baseline command is the expanded `EXECUTED COMMAND:` first line in
`/tmp/d08-d01-d07-regression.log`, identical to the accepted D07.1 command in
`/tmp/d07-cleanup-combined.log`. The executed combined command appends exactly
the four D08 test paths below to that same baseline, with the test-only
`--config=./src/test/healthResearchSequencer.ts` scheduling configuration:

```sh
NODE_ENV=test LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache --config=./src/test/healthResearchSequencer.ts --testTimeout=300000 --hookTimeout=120000 src/test/healthResearchGovernance.test.ts src/test/healthResearchMutations.test.ts src/test/healthResearchPerformance.test.ts src/test/health-research.integration.test.ts
pnpm --filter @workspace/api-server run typecheck
git diff --check
git diff --name-only -- lib/db/migrations
git status --short
sha256sum artifacts/api-server/src/lib/healthEngine.ts artifacts/api-server/src/lib/healthEngine.test.ts artifacts/api-server/src/routes/healthIntelligence.ts artifacts/rahal/context/HealthContext.tsx artifacts/rahal/lib/healthPhase9.ts
```

The first command is the standalone focused command; it is not the 57-suite
baseline command. Both final test logs retain their fully expanded actual command.
Backend package-local typecheck passed (`/tmp/d08-final-typecheck.log`).
The owning agent ran `pnpm --filter @workspace/api-server run build` successfully
after the final D08 changes, then restarted the API workflow once. Fresh logs
showed the server listening on port 5000; a browser capture of `/api/healthz`
returned `{"status":"ok"}`. These checks were executed for D08, not reused from
D07. All five frozen hashes were also independently compared directly on disk
against the constants in §40 and matched. The five integration tests start only
their disposable test server. Mobile and shared history/sync sources did not
change; their typechecks/regressions are not claimed newly executed.
Migration diff is empty; all five direct V9 hashes match §40.

**Final closure reconciliation (2026-10-01):** the actual committed report already
contained the final 1,154/2,101 results and successful D08 build/startup wording
when inspected; the pending/1,153 description referred to an earlier state.
The logs, rather than a completion message, establish the counts above.
Their first lines preserve exact expanded commands. Comparing their explicit
test paths proves the combined command is precisely the 57-suite baseline plus
the four D08 paths, without duplicates. Each of those 61 paths has a passing
suite record in the combined log, whose own footer reports 2,101 passed tests.
No arithmetic sum substitutes for this executed result.

| Existing executed log | Start time UTC | Duration | Final pass/fail/skip/xfail |
| --- | --- | --- | --- |
| `/tmp/d08-d01-d07-regression.log` | 13:44:57 | 134.73 s | 57 suites /947 passed; 0 failed/skipped/xfail |
| `/tmp/d08-focused-final.log` | 14:03:12 | 229.77 s | 4 suites /1154 passed; 0 failed/skipped/xfail |
| `/tmp/d08-combined-final.log` | 13:58:48 | 252.84 s | 61 suites /2101 passed; 0 failed/skipped/xfail |

Exit-code evidence: these original logs do not print a numeric exit-code trailer.
Successful tool execution corroborates their passing footers. The retained
combined shell command propagated the captured exit status; the focused command
checked the captured status before continuing to typecheck. Both succeeded,
corroborating exit 0, but this is not a separately persisted numeric exit record.
The existing completed logs are sufficient; no regression rerun was performed
merely to duplicate these results.

Fresh closure commands and evidence:

- `pnpm --filter @workspace/api-server run build`: **PASS**, explicit
  `EXIT_CODE=0` in `/tmp/d08-reconcile-build.log`.
- `pnpm --filter @workspace/api-server run typecheck`: **PASS**, explicit
  `EXIT_CODE=0` in `/tmp/d08-reconcile-typecheck.log`; the original
  `/tmp/d08-final-typecheck.log` was also inspected.
- Existing API workflow restarted successfully; startup at **14:14:59.652 UTC**
  reported listening on port 5000 in
  `/tmp/logs/RAHAL_API_20261001_141508_415_b0ff9b40.log`.
- `curl --fail --silent --show-error https://$REPLIT_DEV_DOMAIN/api/healthz`:
  **PASS**, `{"status":"ok"}`, explicit `EXIT_CODE=0` in
  `/tmp/d08-reconcile-health.log`.
- `git diff --check`: **PASS**. Migration diff: **empty**. All five SHA-256
  values were compared directly again and match §40. Before the report edit,
  git status was clean; the sole reconciliation edit is this report.
- Comparison with the accepted pre-D08 tree confirms only the nine intended
  additive D08 implementation/report files; no D07/D07.1, V9, migration, public
  API, mobile or unrelated product changes. This reconciliation changes no
  source, test assertion or scientific gate.

**Historical pre-review closure status: CLOSED for bounded software/research-framework verification.**
The current adversarial-review status is recorded in the new review report;
the historical build/startup checks below/above are not reused for changed source.
All scientific gates below retain their separate, unupgraded statuses.

| Independent gate | Final scientific status |
| --- | --- |
| Software framework | SOFTWARE_FRAMEWORK_PASS |
| Research execution | RESEARCH_EXECUTION_PASS |
| Calibration artifact | RESEARCH_ARTIFACT_ONLY_NOT_FITTED |
| Physical calibration | CALIBRATION_PHYSICAL_AUTHORITY_NOT_ESTABLISHED |
| Validation | VALIDATION_NOT_COMPLETED |
| Held-out | HELD_OUT_NOT_COMPLETED |
| External validation | EXTERNAL_VALIDATION_NOT_COMPLETED |
| Independent review | INDEPENDENT_REVIEW_NOT_COMPLETED |
| Model selection | MODEL_SELECTION_NOT_ESTABLISHED |
| Production authorization | PRODUCTION_AUTHORIZATION_NOT_ESTABLISHED |

Passing tests, source mutations, database integration and another coding agent
are not independent scientific review or authenticated physical reference data.

## 40. V9 preservation + next-gate status

**PASS:** all five direct SHA-256 values match accepted constants; no old source
or migration modified. **OPEN:** report and independent code review.
**NOT_ESTABLISHED:** physical model or production selection.
**NOT_TESTED:** D09/D10 and all unrelated product phases.

| Frozen file | Direct SHA-256 |
| --- | --- |
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

The original implementation scope was the nine additive D08 files in §2.
This review changes six existing D08 code/test files and this report, and adds
only `docs/health-v2-d08-final-adversarial-review.md`.
A separate project-memory note records the verification-evidence lesson;
D07/D07.1, frozen candidates, V9, existing schemas, migrations and historical data
semantics remain unchanged. No production model, release, endpoint, physical
coefficient, weight, probability or winner was introduced.

**STOP after D08. No D09/D10 or unrelated maintenance, QR, website, billing,
Admin Center, social or marketplace implementation. Await report review.**
