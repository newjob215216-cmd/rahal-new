# Health V2 — Target & Contribution Architecture

**Internal research foundation only. NOT_VALIDATED / NOT_CALIBRATED /
NOT_PRODUCTION.** No scientific accuracy, sufficient field labels, independent
acceptance or production authorization is claimed. D02, D04, D08, D09 and D10
remain OPEN. **The 100-bike Health model gate has not been run or passed.**

## 1. Target contract structure

`artifacts/api-server/src/lib/healthTargetDefinitions.ts` defines a recursively
frozen internal review registry. Each target declares targetId, targetVersion,
targetFamily, semanticMeaning, unitDomainMeaning, requiredInputs, excludedInputs,
applicableConfigurations, applicableComponents, applicableDomains,
allowedEvidenceTypes, measurementRequirements, eligibilityRequirements,
uncertaintySemantics, abstentionSemantics, explanationContract, knownLimitations
and validationRequirements. Executable admissionRule and conflictHandling are
part of the immutable definition. Every target explicitly says **NOT_VALIDATED**
and **productionInputRequirements: NOT_FINAL**.

Requirements are review proposals, not final production input sufficiency,
calibrated parameters or assurance that the minimized manifest contains all
future required data. Target values remain null. The only admissible primary
record is evidence-quality **metadata**, explicitly not a quality rating,
physical observation, condition score, confidence or production eligibility.
This allows functional admission testing without fabricating mechanical truth.

Inspection covered the candidate framework and semantic policies, canonical
manifest, all five authority/eligibility boundaries, frozen V9 calculator and
loader, current Maintenance rule selection and completion semantics, D02/D04/
D05/D08 audits, calibration gate and seven-domain proposal. The command-boundary,
Health-history-context and mobile-compiler memory notes were read. The current
Maintenance selector uses the saved configuration; older audit descriptions
of request-based identity are historical, not assumed current behavior.

## 2. Target families defined

Ten distinct identities exist under `review_target:`:

| Family | Meaning and separation |
| --- | --- |
| observed_condition | Scoped assessed attribute at a method/time; no service or prediction proxy. |
| predicted_wear | Future validated model estimate with exposure and uncertainty; no wear/lifespan formula here. |
| maintenance_compliance | Actual work relative to an applicable versioned obligation; not health. |
| evidence_quality | Claim-specific provenance/method/authority limitations; metadata admission is not a quality value. |
| evidence_coverage | Supported prerequisites relative to a declared target input set, not document counts. |
| confidence | Justified trust in a particular claim, not physically good condition. |
| uncertainty | Missing knowledge, ambiguity and method limits, not one minus confidence. |
| safety_finding | Prospective scoped finding/constraint semantics, not a risk or condition number. |
| eligibility | Target-specific prerequisite decision, not permission, physical health or truth. |
| overall_condition_target | Separately reviewable whole-subject meaning; other targets do not automatically enter it. |

**Maintenance completed never means healthy. Missing maintenance never means
unhealthy. More documents never mean better condition.** No target is required
to enter an overall score; no overall aggregation is implemented.

## 3. Seven physical-domain definitions

Each domain declares version, scope, included/excluded family IDs, configuration
requirements, evidence/measurement requirements, possible observations,
confounders, dependency risks, abstentions, independence conditions and
validation evidence. Family names below are readable summaries of explicit
`review_family:` IDs, not catalog type/profile bindings.

| Domain | Included review families and scope | Exclusions / key dependencies |
| --- | --- | --- |
| Engine & Drivetrain | Engine assembly, clutch/gearbox, intake/fuel, engine cooling hardware | External final drive and fluid samples excluded; cooling/electrical and fluid/engine common causes. |
| Brakes | Friction hardware, hydraulics, integrated ABS | Fluid itself excluded; ABS electrical and hydraulic/fluid overlap. |
| Tires & Wheels | Tire, rim, wheel bearing by position/generation | Steering bearing excluded; shared impact, braking/steering relationships. |
| Chain / Final Drive | Chain/sprocket, belt, shaft-final-drive assemblies | Internal gearbox excluded; chain/sprocket assembly dependence. |
| Fluids | Engine oil, coolant, hydraulic fluid when the claim concerns fluid | Host-system condition excluded; sampling, mixing, temperature and service confounders. |
| Electrical / Battery | Battery, charging system, harness/starter | Integrated ABS/suspension excluded; charger/battery common cause. |
| Suspension / Steering | Fork/shock, steering bearing, integrated electronic suspension | Wheel bearings excluded; controller and shared-impact dependence. |

Every catalog entry is **UNAPPROVED_REVIEW_CATALOG**, with an empty
productionFamilyBindings array. Other review families are explicitly excluded
from each domain. No model name, free text, V9 category, OEM label or component
type spelling supplies a binding. A declaration selects an explicit review ID
only; even a valid choice cannot approve physical mapping.

Common future physical prerequisites are exact saved configuration/revision,
identified instance/slot/generation and immutable profile, authenticated subject,
scoped method/time, unit/uncertainty and authority/conflict review. Additional
domain facts are explicit: engine/transmission/cooling layout; brake/wheel/ABS
layout; tire specification/wheel assembly; final-drive architecture/generation;
fluid specification/circuit/fill generation; battery chemistry/charging layout;
suspension/steering layout and position. These facts are not inferred from
current catalogs. Unapproved mapping, absence, unknown, mismatch, conflict and
unknown dependence abstain.

All seven require parts/replaceability and qualified mechanical review,
annotated scoped measurements, duplicate/common-cause examples and disjoint
held-out field validation. Independence is conditional on explicit claim,
source and causal review, never on domain separation alone.

## 4. Contribution semantics

`healthTargetContributions.ts` implements strict declaration parsing and pure,
deterministic admission. A sensitive internal declaration records exactly one
domain/version, target/version, canonical manifest hash/version, declared source
class and manifest row reference, evidence/measurement state, eligibility
decision and calculation generation. It also pins full configuration/scope/
evaluation context, source/claim lineage, role and primary attribution.

The envelope is verified using the existing canonical verifier, including exact
serialization, normalization, generation and digest. Definitions must equal the
trusted immutable registry. No callback/plugin or caller-defined rule executes.
Every declaration must identify a real source row and match manifest context,
source class, evidence/measurement state and eligibility snapshot. Source
variants are all examined: a favorable row cannot hide an adverse same-ID row.
Missing/unknown/null/unavailable/unsupported context remains distinct.

Metadata admission requires configuration ID/revision/support, scope epoch and
effective coordinate; current, confirmed component records also require type,
slot, profile/version and matching configuration. Maintenance records require
rule, completion anchors, epoch and source version. Provenance is required;
document, mileage and history coordinates are checked by their source class.
Manifest and row eligibility blockers, unknowns and conflicts are retained.
Exact context equality does **not** turn an unknown dimension into physical
applicability; no physical target is admitted at all.

No declaration means no contribution even when the manifest has records.
Admissible evidence-quality records can be primary_metadata, supporting,
contextual, duplicate, derived_nonprimary or excluded. All emit
physicalContribution=false and independenceBenefit=false. The metadata primary
is not an independent mechanical signal, evidence rating or target value.

Exact duplicate declarations coalesce. Semantic support groups are the
transitive union of equal declared source identity, claim identity **or manifest
source-row identity**, across contribution IDs, domains and targets. A group
must identify one explicit primary declaration. Other equivalent primary
representations become duplicates; the algorithm never elects a winner by
order, timestamp or source label. Competing primary attributions block the
group. Conservative cross-target conservation can withhold otherwise usable
metadata; it does not assert that all shared-source claims are physically equal.

Declared assertions differing for the same claim remain conflicted. Blockers
propagate over the shared-support group and dependent descendants until stable.
This conservative policy is versioned research semantics, not conflict
adjudication or a final causal model.

Outputs contain bounded codes, trusted target/domain names and run-scoped
contribution/primary-attribution references. They omit manifest hashes,
motorcycle/record/source/claim/actor identifiers, artifacts, narratives and
exception text. Input declarations remain internal and linkable; they are not
an anonymization or authorization boundary. The trusted caller must authorize
the canonical projection first. The declaration-basis marker documents that
assumption and is **not an authentication credential or approval**. No function
allows that caller to enable production/physical eligibility.

## 5. Causal-dependence semantics

Every contribution requires one dependency declaration:

| Class | Functional rule |
| --- | --- |
| independent | No dependency edges allowed; still no physical independence benefit. |
| corroborating | Named support required; supporting only, not another primary. |
| derived | Named antecedents required; derived_nonprimary, never independent. |
| dependent | Named causal/support antecedents required; cannot be primary. |
| duplicate | Named original required; duplicate, never another primary. |
| unknown | Explicit abstention; cannot earn independence. |

Missing references, repeated/ambiguous dependency declarations, invalid role/
class combinations, cycles and unknown dependence fail closed. Ancestor blockers
propagate; changing a dependent variant to a new ID does not create independent
support. Shared-source/claim conservation also operates without graph edges.
An asserted independent primary cannot hide a dependent same-support variant.

GPS/ride distance/telemetry is not mechanical truth. AI/OCR is extraction or
interpretation, not verification. Neither class can bind a manifest row as an
authenticated physical measurement; the actual canonical boundary explicitly
has measurement authority not established.

## 6. Safety constraint semantics

The frozen safety contract requires all six requested dimensions:
authenticated subject, scope, method, severity, applicable configuration and
conflict handling. Qualified authority, exact instance/slot/generation, effective
time, reviewed method, supported qualitative severity and unresolved-conflict
policy would be necessary before a future finding could constrain presentation
or eligibility.

There is no accepted finding input, fabricated finding, numerical severity
threshold, safety score, floor or cap. `finding` and `numericalConstraint` are
null; productionRuleAuthorized is false. The present manifest cannot establish
this authority. This is a semantic review contract, not a production safety rule.

## 7. Versioning rules

Target semantics (`target/1`), domain semantics (`domain/1`) and contribution
semantics (`contribution/1`) are separate from candidate-model versions,
canonical manifest format, normalization, calculation generation and wrapper
fixture version (`target-fixture/1`). Definitions and vocabularies are frozen.
The evaluator accepts only the exact built-in registry; altered meaning under
the same version and undeclared new versions are rejected, not reinterpreted.

**Immutable registry release rule:** future changes must append a separately
reviewed target/domain/contribution version and retain the old definition and
corresponding evaluator for its original meaning. Do not edit a published
version's meaning or simply accept arbitrary version strings. This phase
contains only the initial registry; it does not mint a fake second meaning to
simulate approval. No persistent registry or arbitrary runtime registration is
introduced. Existing candidate interfaces and outputs are unchanged.

## 8. Tests and results

New files:

- `src/lib/healthTargetDefinitions.ts`
- `src/lib/healthTargetContributions.ts`
- `src/lib/healthTargetContributions.test.ts`
- `src/test/targetContributionFixtures.ts`
- `src/test/targetContributionFixtures.test.ts`
- This document (the `src` paths above are within `artifacts/api-server`).

The focused suite contains all **19 explicitly numbered brief checks**, plus
nine adversarial tests: graph/cycle/reference validation; mandatory declarations;
immutable definition and plugin/private-key rejection; absence/conflict state
preservation; OCR/GPS authority rejection; output minimization; same-ID
adverse manifest variants; distinct-row source/claim dedup; and cross-target
support conservation. Fixture tests additionally execute all 100 and all
four existing candidate policies twice.

Focused command:

```sh
pnpm --filter @workspace/api-server exec vitest run --no-cache src/lib/healthTargetContributions.test.ts src/test/targetContributionFixtures.test.ts src/lib/candidateModelFramework.test.ts src/test/candidateManifestFixtures.test.ts src/lib/healthEngine.test.ts
```

Passed **5 files / 78 tests**: 28 target, 2 wrapper, 30 candidate-framework,
14 original fixture and 4 frozen V9 engine tests. Initial test-helper aliasing
and malformed-registry expectation errors were corrected, then the complete
focused run was repeated, including every fixture; not a one-bike rerun.

Full relevant backend regression extends the previous canonical-boundary
command, retaining its unit and real PostgreSQL integration tests:

```sh
LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/lib/canonicalHealthInputManifest.test.ts src/lib/healthEligibility.test.ts src/lib/measurementAdjudication.test.ts src/lib/odometerAuthority.test.ts src/lib/evidenceAuthority.test.ts src/lib/configurationTruth.test.ts src/lib/privateHistory.test.ts src/lib/clientHistorySync.integration.test.ts src/lib/healthEngine.test.ts src/test/odometer-authority.integration.test.ts src/test/component-response-contract.integration.test.ts src/test/component-lifecycle.integration.test.ts src/test/component-override-policy.integration.test.ts src/test/ownership-transfer-privacy.integration.test.ts src/test/phase1-garage-foundation.integration.test.ts src/test/phase7.integration.test.ts src/test/phase8.integration.test.ts src/test/phase9.integration.test.ts src/test/phase17.integration.test.ts src/routes/rideState.integration.test.ts src/routes/aiReceipt.test.ts src/test/ocr-assurance-presentation.integration.test.ts src/lib/candidateModelFramework.test.ts src/test/candidateManifestFixtures.test.ts src/lib/healthTargetContributions.test.ts src/test/targetContributionFixtures.test.ts
```

Passed **26 files / 354 tests** in the final full rerun after the last code/test
changes, including complete regeneration and rerun of all 100 target fixtures
and existing candidate-framework regressions.

Additional executed checks:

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
sha256sum -c /tmp/target-architecture-health-before.sha256
git diff --check
```

Backend and mobile package-local typechecks passed; API compiler **5.9.3**,
mobile compiler **6.0.3** (not a substituted root compiler). History-sync
package-local typecheck also passed.
Generated verification passed, including library typechecks; no generated wire
change. Shared migration/journal **14**, real mobile transport/journal **11**,
mobile history **5**, mobile maintenance **13** tests passed. The V9 hash test
contains five explicit expected SHA-256 constants copied from the owning agent's
independently captured pre-work baseline. Fresh checkouts need no session file;
the test never captures current values or silently falls back. The separate
owning-agent `/tmp` baseline check remains an additional independent check.
Final owning-agent checks passed: backend build, mobile preview export
(`EXPO_PUBLIC_APP_ENV=preview pnpm --filter @workspace/rahal run build`),
API workflow restart and `/api/healthz` returning `{"status":"ok"}`.
The existing React Native DevTools missing-`libglib-2.0.so.0` warning was
nonfatal; export completed. Zero temporary integration-test databases remain.
No deployment, independent review or scientific/model-gate approval is claimed.

## 9. 100-fixture extension status

The additive seed-only `generateTargetContributionFixtures(stableSeed)` wrapper
preserves every original fixture member. All **100** carry complete target and
domain definitions, contribution semantics, explicit contribution/dependency
declarations and expected abstention reasons. All seven domain IDs occur.
Missing component references stay explicitly absent; no ground truth is made up.

Seed **20260719** regenerates both complete captures in memory. Each contains
the full wrapped fixture, target evaluation and existing four-candidate
comparison. Both 100-entry captures are byte-identical; the first-divergence
utility also detects a deliberate change at index 73. Physical values remain
null; fixture expectations require TARGET_NOT_VALIDATED,
UNAPPROVED_DOMAIN_MAPPING and UNKNOWN_DEPENDENCE.

No raw-input/file/database import, private user record, real-world external
source, persistent export or physical outcome label exists in this wrapper.
These are static synthetic engineering fixtures, not representative real
motorcycles, validated multi-year trajectories or the final model gate.
**The 100-bike Health model gate has not passed.**

## 10. Health V9 byte-identical confirmation

All five baseline files are checked by the focused test and explicit
`sha256sum -c /tmp/target-architecture-health-before.sha256`:
backend `healthEngine.ts`, `healthEngine.test.ts`,
`routes/healthIntelligence.ts`, mobile `context/HealthContext.tsx` and
`lib/healthPhase9.ts`. No V9 or existing candidate-framework source was edited.

V9 remains **9.0.0** with unchanged categories/formulas, snapshots/fingerprints
and history interpretation. New modules do not import its calculator, copy its
weights or map its category text to targets. Missing original V9 configuration
is not reconstructed from present saved identity or synthetic UNKNOWN.

## 11. Remaining D02/D04 blockers

**D02 is component profile families and input calibration**, not adding more
registry entries. [D02](health-v2-d02-component-profile-input-closure-audit.md)
still requires physical part/slot/fitment and generation identity, justified
family reuse across exact configurations, source-authenticated units/ranges/
baselines, installation/exposure anchors, owner-override validity, uncertainty,
representative longitudinal evidence and domain/statistical validation.
Structural immutable profiles and a catalog join do not establish calibrated
wear/lifespan or independently measured condition. D06 operating-context and
D07 odometer authority remain prerequisites.

**D04 is rule/incident/inspection attribution**, not merely source dedup.
[D04 §25](health-v2-d04-rule-incident-mapping-closure-audit.md) still requires
reviewed typed subject/epoch/generation/time/verification/resolution semantics,
exact versioned maintenance-rule/work mapping, scoped incident and inspection
evidence, supported severity, causal identity/conflict annotation and field/
adversarial validation. Completion, correction/tombstone and replacement are
not repair verification. Multi-system service requires one reviewed primary
or separately justified claims; no universal catalog binding is approved here.
Prior-owner narratives, sync tombstones, public/AI exposure and source deletion
still require the audit's privacy/security review, not an assertion that this
internal ledger closed them.

## 12. Remaining D08 blockers

**D08 is aggregation policy and contribution architecture.**
[D08 §§49–50](health-v2-d08-aggregation-policy-closure-audit.md) still requires
independently reviewed physical target meaning, D01–D07 subject/profile/source/
usage eligibility, causal attribution validated against actual cases, complete
identical authorized versioned inputs, D09/D10 replay/compatibility, formal
candidate mathematical contracts, appropriate missing/conflict/monotonic/
sensitivity simulation, independent mechanical/statistical review and disjoint
held-out field validation.

This symbolic admission ledger supplies no aggregator, calibrated confidence,
wear model, safety rule, physical outcome metric or winning model. The
calibration gate's broader **at least 500 timelines** and field-evidence
requirements are not met by 100 static manifests. Passing deterministic
engineering tests does not close D08 or prove target accuracy.

## 13. Remaining D09/D10 blockers

**D09 is manifest/privacy/replay.**
[D09 §16](health-v2-d09-manifest-privacy-replay-closure-audit.md) still needs
approved per-required-input retention/access/transfer/redaction/erasure/replay
rules; executable/transform/profile/configuration/source/authority pins or
explicit unavailability; lawful same-/cross-epoch interpretation; corruption,
missing-input and deletion simulations; privacy/security/legal review; least
privilege; and actual external provider/backup/device-copy verification.
No new retention copy is authorized. Hashes and internal references are
sensitive and cannot restore deleted proof. Canonical input equivalence is not
complete historical replay.

**D10 is compatibility/versioning across every reader.**
[D10 §§16–17](health-v2-d10-compatibility-versioning-closure-audit.md) still needs
approved V9/future-version negotiation, omitted/unsupported-version and saved-
configuration/unknown/mismatch semantics; reviewed OpenAPI/generated/mobile/
Passport/sale/AI contracts; version/configuration/epoch cache and history
isolation; actual shipped-client inventory/telemetry and offline/rollback
behavior; D09/D07-compatible exposure/replay; and mixed-version adversarial
tests with old binaries and cross-owner protection. A version field is not
compatibility approval. No future result is persisted for an old latest-result
reader to misinterpret, and no incompatible receipt/history is rewritten.

## 14. Explicit confirmation that no production Health V2 formula/score was implemented

**No production Health V2 formula or score was implemented.** No numerical
weights/parameters, physical thresholds, wear/lifespan/failure formulas,
confidence calibration, condition values, safety floors/caps, automatic
conflict winner, production family bindings, public target/manifest/mobile API,
database schema, background job, persistent result, history rewrite or active
production Health generation was introduced.

Only pure internal definitions/admission utilities, additive synthetic fixtures,
tests and this report were added. Existing candidate outputs and V9 are
unchanged. No model was selected, no independent review performed, no gate
closed and no scientific or field-validation claim made.