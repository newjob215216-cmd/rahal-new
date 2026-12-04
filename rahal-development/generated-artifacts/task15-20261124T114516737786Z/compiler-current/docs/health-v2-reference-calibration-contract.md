# Health V2 — Measurement, Reference & Calibration Contract

**Internal research infrastructure only. NOT_VALIDATED / NOT_PRODUCTION /
REFERENCE_AUTHORITY_NOT_ESTABLISHED.** No independent approval is claimed.
The final production-model gate has **NOT RUN**; no actual dataset is approved.

## 1. Reference/outcome contract

`artifacts/api-server/src/lib/healthReferenceContract.ts` defines the private
strict parser and recursively frozen reference-definition registry for all ten
existing target families. Each record declares reference/target/domain versions;
typed subject/configuration/component scope; observation and effective coordinates;
method, unit, semantic value and unknown uncertainty; source/provenance, authority,
unavailable assessor role, evidence class; conflict/adjudication/applicability;
population and inclusion/exclusion criteria; validation role/cohort; event identity
and dependency declarations. Tokens are synthetic, internal research grouping
references, **not private actor or external provider IDs**.

`reference/1`, `reference-package/1`, `reference-split/1`,
`reference-fixture/1`, `calibration-package/1` and
`reference-comparison-protocol/1` are separate from `target/1`, `domain/1`,
candidate versions and `no-numerical-parameters/1`. Definitions state
APPEND_VERSION_NEVER_REINTERPRET; published semantics must remain available under
their original version. The runner accepts only exact current trusted definitions,
not a changed meaning under an unchanged version or a fabricated new version.

| Target family | Theoretical reference requirements, not supplied facts |
| --- | --- |
| observed_condition | Qualified scoped inspection/instrument; authenticated method, units, time and uncertainty. |
| predicted_wear | Longitudinal outcome, exposure and time, independent reference outcome. |
| maintenance_compliance | Authoritative versioned obligation and actual scoped service completion. |
| evidence_quality | Source/provenance adjudication. |
| evidence_coverage | Approved target prerequisite set. |
| confidence | Justified claim-specific calibration and verification evidence. |
| uncertainty | Measurement/model uncertainty characterization. |
| safety_finding | Qualified scoped safety observation, supported severity and adjudication. |
| eligibility | Approved prerequisite judgment. |
| overall_condition_target | Independently defined whole-subject semantics and independent validation. |

All are conditionally possible only after future review. Physical values remain
null. A required physical unit is represented as REQUIRED_NOT_ESTABLISHED and
can never support a physical comparison; arbitrary/unknown unit strings and
missing semantics are rejected. No physical method or unit has been invented.

Inspection covered target/contribution, candidate, canonical-input, eligibility,
measurement and evidence boundaries; the current maintenance/component semantics;
D01–D08 closure audits and calibration gate; existing 100-fixture wrappers; and
V9 categories read-only. Command compatibility, Health-history context and mobile
compiler memory notes were read before implementation. Existing authority flags
remain response semantics, not persisted commands or physical verification.

## 2. Measurement types

Eight distinct types have enforced kind/source/unit cross-checks:

| Measurement type | Permitted record kind in this metadata-only phase |
| --- | --- |
| Direct mechanical | Reference measurement metadata; required unit not established. |
| Laboratory/instrument | Reference measurement metadata; required unit not established. |
| Qualified inspection | Reference measurement or explicitly synthetic-adjudicated observation. |
| Documented service | Maintenance event, scoped to maintenance_compliance. |
| Repair/failure | Repair/failure outcome, contextual to predicted_wear requirements, never a measurement. |
| Owner observation | Contextual exposure only, not an outcome label. |
| AI/OCR extraction | Contextual exposure only; distinct AI/OCR extraction metadata. |
| Telemetry/device | Contextual exposure only; GPS is not mechanical truth. |

The five reference/outcome kinds remain distinct: reference measurement,
adjudicated observation, repair/failure outcome, maintenance event and contextual
exposure. These types do not form an authority ladder. Service completion does
not establish physical condition; repair does not automatically measure anything.
No class gains real-world authority through schema acceptance.

Six conflict states are preserved: consistent, conflicting, unresolved,
adjudicated, rejected and unavailable. Each requires its exact corresponding
adjudication state. The immutable SYNTHETIC_SEMANTIC_CONTRACT/1 applies only to
explicit built-in metadata expectations, has no assessor and grants no physical
authority. There is no automatic winner, newest-wins rule or approved real-world
adjudication process.

## 3. Ground-truth separation rules

There is **no authenticated ground-truth dataset**. The closed provenance contract
excludes all model outputs and all real-world records. A parser can check shape,
not authenticate origin: a forged synthetic label can be structurally parseable.
The comparison gate therefore additionally requires exact regeneration from the
built-in seed-only fixtures before any candidate/reference assessment.

Owner claims, AI/OCR, GPS, maintenance and repair are not promoted to mechanical
truth. Even an explicitly synthetic-adjudicated record remains NOT_VALIDATED /
NOT_PRODUCTION / REFERENCE_AUTHORITY_NOT_ESTABLISHED. Unknown uncertainty is
explicit, not zero uncertainty. Physical results and condition labels are absent.

Unknown fields, private fields, arbitrary callbacks/plugins, hidden properties,
accessors, cyclic values and non-JSON values fail closed. Rejection returns
bounded codes, not validation exceptions or input text. The synthetic exporter
accepts only a nonnegative safe integer seed; it cannot export an arbitrary
manifest, parameter object, document or private record.

## 4. Split/leakage rules

`healthReferenceLeakage.ts` is pure graph analysis over declared synthetic
identities. CALIBRATION, VALIDATION, HELD_OUT and AUDIT_ONLY are separate roles.
Motorcycle, pseudonymous owner group and configuration-generation identities must
be disjoint across all roles. Market is an explicitly shared stratification
dimension, **not independence evidence**; undeclared split semantics are rejected.

Equal record/event identities, or equal subject/generation/component observation
coordinates despite changed record and event IDs, conservatively group repeats.
Dependency edges and identity links are transitively closed across cohorts and
roles. Dependent repairs cannot count as independent outcomes. Missing or
ambiguous dependency references, cycles, unknown dependence, empty reference
sets and inconsistent independent declarations block analysis. Exact repeats
and same-role dependencies remain visible as bounded codes, never independent
label counts. All reports state independenceBenefit=false and actualDataset=NONE.

This detects declared/structurally visible leakage, not undeclared real-world
identity aliases. Pseudonymous tokens do not authenticate a person or event.
There is no population coverage or real independence claim.

## 5. Calibration package structure

`healthCalibrationPackage.ts` builds packages containing the exact canonical
manifest/hash/serialization and generation; target/domain/reference definitions;
reference set or explicit absence; candidate/parameter versions; split role and
semantics; seed; evaluation protocol; synthetic adjudication contract; and the
existing target/contribution request.

The gate accepts two **complete, already ordered 100-member sets**. Before any
evaluation it checks:

1. Exact normalized manifest, canonical serialization and recomputed hash.
2. Exact target/domain definitions and versions.
3. Exact reference definitions, identities, versions and record set.
4. Same declared split role and split protocol.
5. Same trusted candidate definition/version.
6. Same parameter-version contract, with no new parameters.
7. Deterministic fixture/reference ordering; no silent sorting or dedup repair.
8. No disallowed split/dependency leakage.
9. Closed synthetic origin and no extra private input/output fields.
10. No model output used as reference.

Any mismatch rejects the whole comparison before candidate/reference evaluation;
even two identically forged packages fail against independently regenerated
built-in fixtures. This is intentionally not an arbitrary real-dataset importer.
Canonical equivalence remains current-input equivalence, not historical replay.

Successful reports contain trusted candidate/target research outputs, per-domain
semantic differences, actual abstention states, reference assessment codes, first
semantic-divergence ordinal and leakage codes. Contradictory expected assertions
are reported as semantic differences; both physical sides still abstain, so they
do not falsely become physical answers or actual abstention differences.
Complete-capture first divergence exposes only fixture/character coordinates.
No grouping identifiers or manifest digests leave comparison output.

Missing, conflict, comparison, negative-result and abstention counts are
**STRUCTURAL_PLACEHOLDER** metrics, not acceptable tolerances or model-quality
metrics. There is no ranking, candidate selection or production gate execution.

## 6. 100-fixture reference extension

`src/test/referenceCalibrationFixtures.ts` is an additive seed-only wrapper over
the existing target/contribution and candidate fixtures. Every existing member
and original source output is preserved. Each fixture may carry optional
synthetic references; ten deliberately have none. Other cases cover all eight
measurement types, five reference kinds, six conflict states, ten targets and
seven domains, including deliberately contradictory semantic assertions.

Each reference carries TEST_REFERENCE_ONLY, deterministic ordinal metadata,
explicit unknown uncertainty and expected semantic target state. No new numeric
physical values, physical-condition labels, calibration parameters or fabricated
reviewer identities were added. Existing synthetic manifest coordinates remain
unchanged; they are not newly acquired measurements.

Seed 20260719 is regenerated twice in memory. Complete captures include every
wrapped fixture, complete package, comparison and all four existing candidate
policies plus target/contribution evaluation. All 100 entries are compared
byte-for-byte; deliberate divergence at index 73 and shortened capture at 99 are
detected. Nothing loads a private record, database, network, file or external
artifact. These are static synthetic engineering fixtures, not 100 measured bikes
or the calibration gate's at least 500 longitudinal timelines.

## 7. Tests/results

New files (paths below are within `artifacts/api-server`):

- `src/lib/healthReferenceContract.ts`
- `src/lib/healthReferenceLeakage.ts`
- `src/lib/healthCalibrationPackage.ts`
- `src/lib/healthReferenceContract.test.ts`
- `src/lib/healthCalibrationPackage.test.ts`
- `src/test/referenceCalibrationFixtures.ts`
- `src/test/referenceCalibrationFixtures.test.ts`
- This document.

The contract suite explicitly numbers all **20 brief tests**, plus eight
adversarial tests. The package suite has 26 invariant/adversarial tests; the
wrapper has two tests including full 100-member double capture. Total new tests:
**56**. No existing production or fixture source file was edited.

Focused command (also included in the final full run):

```sh
pnpm --filter @workspace/api-server exec vitest run --no-cache src/lib/healthReferenceContract.test.ts src/lib/healthCalibrationPackage.test.ts src/test/referenceCalibrationFixtures.test.ts src/lib/candidateModelFramework.test.ts src/test/candidateManifestFixtures.test.ts src/lib/healthTargetContributions.test.ts src/test/targetContributionFixtures.test.ts src/lib/healthEngine.test.ts
```

Final focused rerun passed **8 files / 134 tests**, including complete 100-fixture
regeneration rather than a selected fixture.

Final full relevant backend command retains all previous 26 files and adds the
three new suites:

```sh
LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/lib/canonicalHealthInputManifest.test.ts src/lib/healthEligibility.test.ts src/lib/measurementAdjudication.test.ts src/lib/odometerAuthority.test.ts src/lib/evidenceAuthority.test.ts src/lib/configurationTruth.test.ts src/lib/privateHistory.test.ts src/lib/clientHistorySync.integration.test.ts src/lib/healthEngine.test.ts src/test/odometer-authority.integration.test.ts src/test/component-response-contract.integration.test.ts src/test/component-lifecycle.integration.test.ts src/test/component-override-policy.integration.test.ts src/test/ownership-transfer-privacy.integration.test.ts src/test/phase1-garage-foundation.integration.test.ts src/test/phase7.integration.test.ts src/test/phase8.integration.test.ts src/test/phase9.integration.test.ts src/test/phase17.integration.test.ts src/routes/rideState.integration.test.ts src/routes/aiReceipt.test.ts src/test/ocr-assurance-presentation.integration.test.ts src/lib/candidateModelFramework.test.ts src/test/candidateManifestFixtures.test.ts src/lib/healthTargetContributions.test.ts src/test/targetContributionFixtures.test.ts src/lib/healthReferenceContract.test.ts src/lib/healthCalibrationPackage.test.ts src/test/referenceCalibrationFixtures.test.ts
```

Passed **29 files / 410 tests**, after the final code changes, including real
PostgreSQL integration regressions and complete regeneration/rerun of all 100
fixtures. No one-bike-only rerun is used as acceptance evidence.

Additional executed checks, all passed:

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
sha256sum -c /tmp/reference-contract-health-before.sha256
git diff --check
```

API compiler: **5.9.3**; mobile package-local compiler: **6.0.3**.
Generated verification includes library typechecks and reports no wire change.
History-sync shared tests: **14**; actual mobile transport tests: **11**; mobile
history: **5**; mobile maintenance: **13**. Existing Node module-type warnings
and Clerk development telemetry notices were nonfatal.

Final owning-agent checks also passed: backend build, mobile preview export
(`EXPO_PUBLIC_APP_ENV=preview pnpm --filter @workspace/rahal run build`),
API workflow restart and `/api/healthz` returning `{"status":"ok"}`.
The existing React Native DevTools missing-`libglib-2.0.so.0` warning was
nonfatal; export completed. Zero temporary integration-test databases remain.
No deployment, independent approval or scientific/model-gate validation is claimed.

## 8. V9 byte-identical confirmation

All five pre-work owning-agent hashes passed: backend `healthEngine.ts`,
`healthEngine.test.ts`, `routes/healthIntelligence.ts`; mobile
`context/HealthContext.tsx` and `lib/healthPhase9.ts`. The new portable test copies
the five explicit expected SHA-256 constants from that baseline; it never
captures current hashes as expectations and does not require `/tmp` in CI.
The separate baseline check above provides an additional session check.

V9 remains 9.0.0. No weights, formulas, categories, snapshots, fingerprints or
history interpretation changed. Absent original V9 configuration is not
reconstructed from today's saved configuration or synthetic UNKNOWN.

## 9. Remaining D02/D04/D08 blockers

**D02 — component profile families/input calibration** ([§24](health-v2-d02-component-profile-input-closure-audit.md)):
actual part/slot/generation and approved primary domain from D01; authenticated
applicability, methods, units/ranges and provenance from D03; justified family
reuse, override/profile validity and installation/exposure anchors; attributable
D06 context and D07 odometer authority; D09/D10 reconciliation; independently
held-out longitudinal field calibration and mechanical/statistical review.
An immutable metadata registry supplies none of those measurements.

**D04 — rule/incident/inspection attribution** ([§25](health-v2-d04-rule-incident-mapping-closure-audit.md)):
reviewed typed subject/epoch/generation/time/verification/resolution semantics;
exact versioned obligation/work mapping; scoped inspection, damage and repair
evidence with causal/conflict annotation and field/adversarial validation;
privacy/security review of prior-owner narratives, tombstones, public/AI exposure
and deletion. Completion, replacement and correction are not repair verification.

**D08 — aggregation policy/contribution architecture** ([§§49–50](health-v2-d08-aggregation-policy-closure-audit.md)):
independently reviewed physical targets; D01–D07 identity/profile/source/sparse/
usage/odometer eligibility; causal attribution validated against actual cases;
identical authorized versioned input and D09/D10 replay/compatibility; formal
candidate mathematical contracts; appropriate monotonic, missing/conflict and
sensitivity simulation; mechanical/statistical review and disjoint held-out
field validation. The calibration gate's ≥500 timelines and field evidence are
not supplied by 100 static metadata fixtures. These decisions remain OPEN.

## 10. Remaining D09/D10 blockers

**D09 — manifest/privacy/replay** ([§16](health-v2-d09-manifest-privacy-replay-closure-audit.md)):
approved per-input retention/access/transfer/redaction/erasure/replay rules;
executable/transform/profile/configuration/source/authority pins or explicit
unavailability; lawful same-/cross-epoch behavior; corruption, missing-input and
deletion simulations; privacy/security/legal review and least privilege; actual
provider, backup and device-copy verification. An internal hash is linkable,
not authorization, anonymization or recovery of deleted proof. No new retention
copy is authorized.

**D10 — compatibility/versioning across readers** ([§§16–17](health-v2-d10-compatibility-versioning-closure-audit.md)):
approved V9/future-version negotiation and omitted/unsupported-version semantics;
saved-configuration/unknown/mismatch handling; reviewed OpenAPI/generated/mobile/
Passport/sale/AI contracts; version/configuration/epoch cache and history isolation;
shipped-client inventory/telemetry and offline/rollback behavior; D09/D07-compatible
exposure/replay; old-binary mixed-version adversarial and cross-owner tests.
A reference-version field does not close compatibility. Neither decision closes
through these internal synthetic tests.

## 11. Exact things intentionally NOT established

No production Health V2 score, physical-condition formula, weights, calibrated
thresholds, new numerical parameters, production candidate selection, numerical
physical metric/tolerance, real measurement, real ground truth, validated
reference authority, reviewer identity, actual dataset population, model accuracy,
scientific/field validation or independent acceptance.

No public API, database schema/migration, research worker, external data intake,
private record export, production V2 history, V9 modification, historical-context
backfill, automatic conflict winner, permission grant or approved production
family mapping. All outputs remain bounded internal research semantics.

## 12. Explicit statement that this phase does not validate any Health model

**This phase does not validate any Health model.** Passing tests establishes
deterministic structural engineering behavior only. It does not establish
physical truth, representative field evidence, scientific validity, independent
approval or production authorization. No model was selected. The final
production-model gate has NOT RUN; the 100-bike Health model gate has NOT PASSED.