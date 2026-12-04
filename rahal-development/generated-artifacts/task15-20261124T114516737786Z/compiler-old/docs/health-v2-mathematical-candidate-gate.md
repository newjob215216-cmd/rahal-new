# Health V2 — Mathematical candidates and synthetic implementation gate

**Research-only: TEST_ONLY / NOT_CALIBRATED / NOT_PRODUCTION.**
This is a numerical **metadata-functional implementation gate**, not a physical
Health model gate. Existing target/1 and reference/1 meanings are unchanged.

## 1. Candidate mathematical families

Four frozen `research_math:` candidates, each version `1.0.0`:

| Family | Mathematical behavior |
| --- | --- |
| conservative_evidence_aggregate | Minimum of two supported normalized recorded intervals. |
| domain_conditional_aggregate | Harmonic functional of the same two coordinates. |
| bounded_partial_aggregate | Arithmetic functional; optional algebraic enclosure instead of a point when one recorded timestamp is absent. |
| abstention_first_aggregate | Product of the same two coordinates, only with complete support; **not** an independence probability. |

These are genuinely different equations, not renamed record counts. The names
do not grant evidence or physical authority. The new diagnostic identity is
`synthetic_metadata:recorded_interval_functional`, version
`metadata-functional/1`. It summarizes **recorded installation-to-evaluation
timestamp intervals in explicitly synthetic metadata**. It is not actual
component age, wear, physical condition, evidence quality, coverage, confidence,
maintenance compliance, safety, or a production eligibility decision.

Inspection included the reference contract/leakage/package, target/contribution
architecture, candidate framework/semantic models, canonical normalization,
eligibility and measurement adjudication, V9 read-only, D08 audit and calibration
gate. Command-boundary, historical-context and mobile-compiler memory notes
were read. No original V9 configuration is reconstructed from current identity.

The original ten targets remain semantic and null. In particular,
`review_target:evidence_quality` admits metadata but gains **no scalar**.
The new diagnostic consumes that admission ledger; it does not redefine its
meaning. All seven review domain names are declaration scopes, not approved
physical catalog mappings. Maintenance remains a separate unestablished target;
neither service completion nor missing service implies physical condition.

## 2. Exact formulas

For each explicitly declared domain, exactly two named coordinates, `left` and
`right`, bind distinct conserved primary component-metadata contributions.
Let `t = effectiveAt − installedAt` in exact recorded microseconds, with `t ≥ 0`,
and `s = 86400000000`. Normalize each supported coordinate as
`x = t/(t+s)`. Larger values mean only a larger normalized **recorded interval**,
not improvement, deterioration, truth, freshness, or quality.

| Family | Numerator / denominator; normalization and bounds |
| --- | --- |
| Minimum | Select the smaller exact rational by cross multiplication. It retains that fraction's numerator and denominator. |
| Harmonic | `2ab/(a+b)`; if either **supported** coordinate is zero, the defined extension is zero. |
| Arithmetic | `(a+b)/2`; denominator is the fixed two declared coordinates, never number of documents or available records. |
| Product | `ab`; multiply numerators and denominators. No causal or statistical independence benefit. |

All complete outputs lie in `[0,1)` because their normalized inputs do.
For arithmetic only, one admissible source with a missing/unknown/null/unavailable
timestamp permits the **closed outer enclosure**
`[sum_known/2, (sum_known+1)/2]`. The point is still null and the domain still
abstains. Zero and one are possible-coordinate algebraic endpoints, **not**
imputed observations, safety floors/caps or a probability interval. No enclosure
is emitted for unsupported, conflicting, ineligible or unknown-dependent support.
With both coordinates absent, no enclosure is emitted.

Every definition declares its equation, fraction, normalization, bounds,
requirements, parameter version, missing/unknown/unsupported/conflict behavior,
duplicate behavior, eligibility interaction, explanation, uncertainty and
abstention policy. There is no cross-domain or overall Health scalar.

The existing contribution evaluator validates full manifest context, source
class, target/domain versions, all eligibility fields/policies, measurement
state, source variants, lineage, primary attribution and dependency graph.
Unknown dependence earns no benefit; dependent/derived/duplicate roles are not
new primary coordinates. Shared-source/claim/row conservation applies before
arithmetic. Conflicts withhold the affected domain; neither time nor ordering
selects a winner. Physical uncertainty remains `UNKNOWN_PHYSICAL_UNCERTAINTY`.

## 3. Parameters and TEST_ONLY status

`metadata-math-parameters/1` contains four immutable entries. Every entry has
stable name, version `1`, units, deterministic default, role, and the three
markers **TEST_ONLY / NOT_CALIBRATED / NOT_PRODUCTION**:

| Name | Default | Units / mathematical role |
| --- | --- | --- |
| recorded_interval_scale | `86400000000` | Microseconds; arbitrary synthetic normalization scale `s`, not a freshness/decay parameter. |
| declared_coordinate_count | `2` | Fixed named coordinates; harmonic numerator/arithmetic denominator. |
| coordinate_lower_bound | `0` | Dimensionless; additive algebraic lower endpoint. |
| coordinate_upper_bound | `1` | Dimensionless; closed outer endpoint for absent normalized coordinates. |

No V9 calculator, constants, weights, tolerances or decay functions are imported
or copied. Altered parameters, versions, equations, target meanings or registries
fail closed. There is no runtime parameter fitting, registration or plugin API.

## 4. Numerical precision and rounding policy

Fractions use BigInt arithmetic internally and reduced, nonnegative base-10
**strings** for numerator/denominator in output. Denominators must be positive.
Integer strings/intermediates are bounded to 256 digits; malformed, unreduced,
negative, exponential, over-bound or zero-denominator inputs are rejected.
Coordinates outside `[0,1]` are rejected by the arithmetic entry point.
No rounding, floating accumulation or comparison tolerance exists.

Canonical UTC timestamp seconds are decoded as exact safe integer milliseconds;
the six-digit fractional microseconds are added separately with BigInt. No
current clock is read. The microsecond regression yields exactly
`1/86400000001`, not zero. Negative recorded intervals abstain, never clamp.

Hand-computed independent examples (columns minimum / harmonic / arithmetic /
product):

| Recorded days | Normalized coordinates | Exact expected outputs |
| --- | --- | --- |
| 1, 3 | `1/2`, `3/4` | `1/2`, `3/5`, `5/8`, `3/8` |
| 2, 6 | `2/3`, `6/7` | `2/3`, `3/4`, `16/21`, `4/7` |
| 0, 4 | `0/1`, `4/5` | `0/1`, `0/1`, `2/5`, `0/1` |
| 3, 7 | `3/4`, `7/8` | `3/4`, `21/26`, `13/16`, `21/32` |
| 1, missing | `1/2`, unknown | All points null; arithmetic enclosure `[1/4,3/4]`. |

The oracle is a separately maintained frozen literal specification, not output
snapshots, candidate execution or autoapproved regenerated answers.

## 5. Synthetic 100-fixture gate results

Seed **20260719**: 100 fixtures, all four frozen models, **400 executions per
complete run**, full output capture and independent expected-contract comparison.
Each typed scenario has ten distinct synthetic identities: asymmetric intervals,
larger intervals, supported zero, missing, unknown, unsupported, conflict, unknown
dependence, exact duplicate, changed contributor. All seven review domains occur.
The seed namespaces deterministic identities; it is not a random data sample.

Each fixture retains its original reference/calibration baseline unchanged and
adds a separately identified, explicitly eligible **synthetic metadata experiment**.
No original missing input or authority is silently repaired. The supplemental
experiment is not a new reference observation for the baseline motorcycle.
Before any execution, the runner verifies the whole regenerated set, all
definitions, reference packages, parameters, canonical identities, generations
and normalization. All candidates receive exactly the same supplemental input
and original reference contract in each comparison. Isolated deep-frozen JSON
copies prevent candidate mutation. The existing same-candidate calibration gate
is unchanged; the new runner composes canonical, reference and leakage validation.

**Implementation result: PASS, 100/100 for every candidate.** Each candidate has
50 defined scoped metadata points, 50 scoped point abstentions, and 600
out-of-scope metadata-domain abstentions: **650/700 metadata-domain abstentions**.
Arithmetic additionally reports 20 partial enclosures, still with null points.
Each candidate abstains on all **1,000 existing target results** and all
**700 physical-domain results**.

There are **zero numerical reference/1 values available**. The original 100
reference records span 90 fixtures; ten fixtures have none. All 100 reference
assessments abstain. Ten deliberately contradictory semantic assertions remain
visible in `referenceComparisons`; they are not repaired, resolved or promoted
to physical answers. Their expected assessment is an unresolved-conflict
abstention, not a numerical model answer. This metadata implementation PASS is
**not** a physical-reference accuracy PASS. The physical model gate is **NOT_RUN**.

Complete capture reruns are byte-identical; same-model determinism is checked
separately from oracle correctness. Captures are in-memory, synthetic-only,
without raw artifacts, actor/location data, source identifiers or manifest
digests. No private importer, external dataset or DB read generates these cases.

## 6. Mismatch count per candidate

| Candidate | Expected cases | Unexpected mismatch fields | Result |
| --- | ---: | ---: | --- |
| conservative_evidence_aggregate | 100/100 | 0 | Implementation PASS |
| domain_conditional_aggregate | 100/100 | 0 | Implementation PASS |
| bounded_partial_aggregate | 100/100 | 0 | Implementation PASS |
| abstention_first_aggregate | 100/100 | 0 | Implementation PASS |

Final unexpected numerical, abstention, explanation, structural and reference
assessment mismatch counts are each **zero**. Known contradictory reference
assertion differences: **10**, with **zero actual abstention differences**.
These are explicitly distinct from unexpected implementation errors.

Intentional pairwise numerical differences across the 100 cases:
minimum/harmonic 40; minimum/arithmetic 50; minimum/product 40;
harmonic/arithmetic 50; harmonic/product 40; arithmetic/product 50.
Pairs involving arithmetic have 70 enclosure differences (50 complete numeric
differences plus 20 partial enclosures); other pairs have 40. Point abstention
differences are zero. None of these intentional mathematical differences is
treated as a gate failure, quality comparison or model recommendation.

## 7. First-divergence behavior

Every unexpected field difference is retained with actual candidate/version,
parameter version, target/version, domain where applicable, fixture ordinal,
bounded expected-schema field path, and error category. Reference mismatches use
their reference target/domain, not the diagnostic target. Unknown/private field
names and values are never echoed.

The report separates first overall divergence from first numerical divergence.
An injected one-field numerical corruption gives **99/100 and FAIL** for that
candidate; the other three remain 100/100. Explanation and abstention injections
are separately categorized. A deliberate index-73 corruption identifies that
index, its candidate, target and domain. A 99-member capture or an extra member
fails. Identically wrong reruns pass only the byte-determinism check and **fail**
the independent oracle check. No candidate callback or fixture-specific
exception is permitted.

## 8. Metamorphic results

Passed deterministic properties:

- Same frozen input/definitions produce byte-identical output without mutation.
- Reordering and exact duplicates normalize upstream to the same canonical
  identity; they do not change output.
- Exact duplicate evidence and irrelevant excluded documents cause no metadata
  or physical improvement. Irrelevant-data manifests can have different hashes;
  they are separate controlled comparisons with the same meaning-output.
- Changing both declared recorded intervals changes all four mathematical
  outputs to the independently hand-calculated values above, nonvacuously.
- Conflict, unknown dependence, shared-source competing primaries, missing graph
  ancestors and cycles cannot yield a point or an independence benefit.
- Required missing input abstains; unknown remains distinct from supported
  numerical zero; unsupported never means healthy.
- Generation/normalization/reference/parameter/target/contribution/domain
  identity mismatch rejects the complete comparison **before any execution**.
- Every eligibility state and policy is consumed; adverse same-ID variants
  cannot hide behind a favorable row. Physical/maintenance/safety meanings remain
  separate, with no numeric safety penalty.

## 9. Root-cause fixes

The first focused run had **one failing test, 23 passing**. All 400 model/oracle
evaluations already matched. The fault was in the mismatch-injection harness:
`structuredClone` preserved the minimum point's shared rational identity with
its selected coordinate and exact enclosure. Mutating its numerator corrupted
four fields, while the test expected one.

The harness now replaces the point object, isolating the intended one-field
corruption. The central mathematical minimum function was inspected and was
correct; no equation, oracle label or fixture was patched to hide a discrepancy.
Exact-zero, microsecond, future-interval, dependency and eligibility regressions
were added/retained. Complete all-100/all-four runs and the full relevant backend
suite were rerun after the correction, not a one-fixture-only acceptance run.
No unexpected numerical model divergence was encountered.

A later full run had **one failing test, 435 passing** after strengthening
reference-target attribution assertions. The central `differingPaths` function
prepended a dot to root-array indices, making a reference path `reference..0`
instead of `reference.0`; the diagnostic then incorrectly fell back to the
metadata target. Root-array path construction was corrected centrally. The
regression now requires the actual reference target and domain. No candidate
equation, reference meaning or expected numerical value changed. The complete
31-file suite, all 100 fixtures/all four models and auxiliary checks were rerun
after this correction.

## 10. Complete regression results

New focused files (relative to `artifacts/api-server`):

- `src/lib/healthMathRational.ts`
- `src/lib/healthMathDefinitions.ts`
- `src/lib/healthMathEvaluation.ts`
- `src/lib/healthMathGate.ts`
- `src/test/healthMathFixtures.ts`
- `src/test/healthMathOracle.ts`
- `src/lib/healthMathEvaluation.test.ts`
- `src/lib/healthMathGate.test.ts`
- This document at repository `docs/health-v2-mathematical-candidate-gate.md`.

The two new suites contain **26 tests**, including all 13 explicitly numbered
brief checks and adversarial parsers/invariants. Focused command:

```sh
pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/lib/healthMathEvaluation.test.ts src/lib/healthMathGate.test.ts
```

Full relevant backend command retains all 29 prior files, adding the two new
suites; **31 files / 436 tests passed**, including real PostgreSQL integrations:

```sh
LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/lib/canonicalHealthInputManifest.test.ts src/lib/healthEligibility.test.ts src/lib/measurementAdjudication.test.ts src/lib/odometerAuthority.test.ts src/lib/evidenceAuthority.test.ts src/lib/configurationTruth.test.ts src/lib/privateHistory.test.ts src/lib/clientHistorySync.integration.test.ts src/lib/healthEngine.test.ts src/test/odometer-authority.integration.test.ts src/test/component-response-contract.integration.test.ts src/test/component-lifecycle.integration.test.ts src/test/component-override-policy.integration.test.ts src/test/ownership-transfer-privacy.integration.test.ts src/test/phase1-garage-foundation.integration.test.ts src/test/phase7.integration.test.ts src/test/phase8.integration.test.ts src/test/phase9.integration.test.ts src/test/phase17.integration.test.ts src/routes/rideState.integration.test.ts src/routes/aiReceipt.test.ts src/test/ocr-assurance-presentation.integration.test.ts src/lib/candidateModelFramework.test.ts src/test/candidateManifestFixtures.test.ts src/lib/healthTargetContributions.test.ts src/test/targetContributionFixtures.test.ts src/lib/healthReferenceContract.test.ts src/lib/healthCalibrationPackage.test.ts src/test/referenceCalibrationFixtures.test.ts src/lib/healthMathEvaluation.test.ts src/lib/healthMathGate.test.ts
```

Additional successful checks:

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
git diff --check
```

API compiler **5.9.3**, mobile package-local compiler **6.0.3**; no root compiler
substitution. Generated contracts match OpenAPI, including library typechecks.
Shared history-sync **14**, actual mobile outbox/transport **11**, mobile history
**5**, maintenance **13** tests passed. Existing Node module-type warnings and
Clerk development telemetry notices were nonfatal.

Final owning-agent checks passed: backend build, mobile preview export
(`EXPO_PUBLIC_APP_ENV=preview pnpm --filter @workspace/rahal run build`),
API workflow restart with clean startup logs, and `/api/healthz` returning
`{"status":"ok"}`. All five separate pre-work session hashes also matched.
The existing React Native DevTools missing-`libglib-2.0.so.0` warning was
nonfatal; export completed. Zero temporary integration-test databases remain.
No deployment or independent approval is claimed.

## 11. V9 byte-identical confirmation

Portable regression checks explicit SHA-256 constants already recorded in the
prior reference-contract regression, not freshly captured expected values.
All five pass: backend `healthEngine.ts`, `healthEngine.test.ts`,
`routes/healthIntelligence.ts`; mobile `context/HealthContext.tsx`,
`lib/healthPhase9.ts`. CI does not depend on `/tmp`.

V9 stays **9.0.0**, with unchanged formulas, weights, categories, snapshot/history
semantics and loader. New code has no production import site, public/mobile
endpoint, worker, queue, cache integration, migration, DB schema, snapshot write,
historical reconstruction or external data intake.

## 12. Remaining D02/D04/D08 blockers

**D02 — component profile families/input calibration** still requires exact
part/slot/generation/configuration identity, approved primary domains, justified
family reuse, authenticated methods/units/ranges, installation/exposure anchors,
source provenance, override validity, D06 usage and D07 odometer authority,
representative longitudinal measurements, and independent mechanical/statistical
review and held-out calibration.

**D04 — rule/incident/inspection attribution** still requires reviewed typed
subject/epoch/generation/time/resolution semantics, exact versioned obligation/work
mapping, scoped inspections/damage/repair, supported severity, causal/conflict
annotation, field/adversarial validation and privacy review. Completion,
replacement, correction and timestamp presence are not repair verification.

**D08 — aggregation policy/contribution architecture** still requires independently
reviewed physical targets and domain mappings, D01–D07 valid measured inputs,
causal attribution on actual cases, appropriate physical-domain sensitivity and
monotonicity, expert/statistical review, disjoint field validation, and D09/D10
replay/compatibility. This phase supplies test-only metadata equations, not a
physical aggregator or calibrated numerical acceptance criteria. The calibration
gate's **at least 500 longitudinal timelines** and independent field evidence are
not supplied by 100 static synthetic experiments. All three decisions remain OPEN.

## 13. Remaining D09/D10 blockers

**D09 — manifest/privacy/replay** needs reviewed retention/access/transfer/redaction/
erasure rules for every actual required input, lawful version pins or explicit
unavailability, same-/cross-epoch interpretation, deletion/corruption simulations,
least privilege, privacy/security/legal review and actual provider/backup/device
verification. Canonical equivalence is not complete historical replay; an
internal digest is not authorization or recovery of deleted proof. No retention
copy is authorized here.

**D10 — compatibility/versioning** needs approved V9/future negotiation and absent/
unsupported-version semantics, saved-context mismatch policy, reviewed OpenAPI/
generated/mobile/Passport/sale/AI contracts, epoch/version/cache isolation,
shipped-client inventory, offline/rollback behavior, and mixed-version old-binary/
cross-owner testing. No new version field constitutes compatibility approval.
Both decisions remain OPEN.

## 14. No production model selected

**No production model was selected, recommended, ranked or enabled.**
The four functionals are different research behaviors over one synthetic
metadata target. There is no production Health number, real-world model-quality
claim, safety floor/cap, automatic conflict winner, private result exposure,
authority promotion, V9 change or production history write.

## 15. Synthetic PASS does not equal scientific validation

**Synthetic PASS does NOT equal scientific, field or physical-world validation.**
It demonstrates deterministic implementation agreement with explicit mathematical
and semantic test specifications. It cannot establish actual condition, real
ground truth, calibrated uncertainty, representative accuracy, independent
acceptance, production authorization or closure of D02/D04/D08/D09/D10.
The physical Health model gate and final production-model gate remain **NOT_RUN**.