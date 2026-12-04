# Health V2 candidate-model framework — controlled evaluation foundation

**Engineering infrastructure only. NOT_PRODUCTION / NOT_CALIBRATED / TEST_ONLY.**
No scientific validation, independent acceptance, production authorization,
field validation or model-quality claim is made. **D08, D09 and D10 remain OPEN.
The 100-bike Health model gate has NOT passed.**

## 1. Candidate interface

New internal files:

- `artifacts/api-server/src/lib/candidateSemanticModels.ts`: versioned trusted
  definitions, strict semantic output schema and four pure policy implementations.
- `artifacts/api-server/src/lib/candidateModelFramework.ts`: input verification,
  execution, comparison, controlled sensitivity and first-divergence utility.
- `artifacts/api-server/src/lib/candidateModelFramework.test.ts`: focused tests
  and complete in-memory 100-fixture framework capture/rerun.
- The separately implemented
  `artifacts/api-server/src/test/candidateManifestFixtures.ts` and its test file
  supply the synthetic fixture infrastructure consumed here.

`CandidateDefinition` uses `candidate-definition/1`. Every definition declares
`candidateId`, `candidateVersion`, `modelFamily`, `requiredSemanticInputs`,
`excludedInputs`, explicit missing/unknown/unsupported/conflict/ineligible/
unavailable handling, `normalizationAssumptions`, `deterministicOutputContract`,
`explanationContract`, `abstentionBehavior`, `physicalAuthorityRequirement` and
versioned `parameters`. Definitions are recursively frozen. The runner accepts
only the exact built-in declarative contract for the named family and version;
undeclared parameters, changed requirements and executable callbacks fail.
Adding a future implementation requires reviewed internal code and a versioned
contract, not a dynamically loaded plugin or an arbitrary network callback.

Required coordinates are executable, not documentation-only:

- All families require present `configuration.id` and `scope.epoch` for any
  conditional semantic output.
- Configuration requires `configuration.revision` and `configuration.support`.
- Each contributing component requires its configuration, profile, immutable
  profile version, state and fitment; configuration must match, state must be
  CURRENT and fitment CONFIRMED. These remain **recorded** facts, not physical
  installation verification.
- Each contributing maintenance record requires rule, completion time/mileage,
  ownership epoch and source version; its epoch must match.
- Mileage requires the current application mileage cell; observation conflicts
  and eligibility remain blockers, never accepted corrections.
- Each contributing evidence record requires bounded provenance and recorded
  creation time. This is metadata presence, **not independent proof authority**.
- Semantic eligibility blockers/unknowns are retained. A supplied synthetic
  `eligible` decision never establishes production eligibility.
- Abstention-heavy additionally declares an established-measurement requirement;
  the canonical boundary establishes no such authority, so it abstains.

Missing collections are not vacuously complete. `[]` requirements mean every
named coordinate for each contributing record and at least one record for a
complete domain. Bounded partial never lets a record bypass its requirements.

Inspection covered the actual six boundaries and loader, V9 engine/routes,
snapshot/fingerprint construction, ten V9 categories, seven proposed physical
domains, D08 aggregation audit, D09 manifest/privacy/replay audit, D10
compatibility/versioning audit, calibration gate and existing synthetic exporter.
The command-boundary, Health-history-context and mobile-compiler memory notes
were read. No inspected production boundary or V9 source was changed.

## 2. Candidate families created

These are distinct **semantic policy candidates**, not four invented physical
formulas. D08 §§13–14,19,30–31,39–40 explicitly motivate completeness gates,
domain-conditional presentation, bounded partial/no-forced-scalar alternatives
and legitimate abstention. Numerical weighted/risk-oriented candidates await
approved mathematical targets and calibrated inputs.

| Family / ID suffix | Executable behavior |
| --- | --- |
| `strict_complete` | Withholds all semantic values unless every required semantic domain and record is complete under the declared prerequisites. |
| `domain_conditional` | Independently retains complete domains; withholds a domain if any of its required records fails. |
| `bounded_partial` | Retains only records satisfying all declared prerequisites; explicitly identifies partial domains and withheld records, without renormalizing to a whole-bike value. |
| `abstention_heavy` | Withholds values pending established physical measurement authority; still reports the scoped prerequisite/absence reasons. |

IDs are `research_<family>`, currently candidate version `1.0.0`. Controlled
test inputs distinguish all four behaviors, including a mixed component domain
where one independently identified record lacks its required profile.

Five **semantic input domains**—configuration, components, maintenance, mileage
and evidence—are not substitutes for the seven proposed physical domains.
The seven physical domain outputs (Engine & Drivetrain, Brakes, Tires & Wheels,
Chain / Final Drive, Fluids, Electrical / Battery, Suspension / Steering) all
abstain with null values and
`DOMAIN_MAPPING_AND_CONDITION_MODEL_NOT_ESTABLISHED`. No regex, text label,
component type guess or V9 category weight supplies an unapproved primary map.

Conditional values mean only
`required_coordinates_present_not_physical_health`. Counts describe inspected,
prerequisite-supported and withheld records; they are not independent evidence
counts, confidence or quality. Unknown, absent, unsupported, ineligible,
not-applicable and conflicted states remain distinct bounded reasons.
Uncertainty, physical condition and production eligibility are explicitly
`NOT_ESTABLISHED`. Every semantic domain has a scoped explanation reference.

## 3. Parameters and TEST_ONLY status

There are **no numerical model parameters**, weights, confidence values, physical
thresholds, evidence-count gates, recency cutoffs or V9 constants. Parameters
declare `no-numerical-parameters/1` and the classifications `TEST_ONLY`,
`NOT_CALIBRATED`, `NOT_PRODUCTION`. Fixture seed, array cardinalities and
structural format versions are engineering coordinates, not calibration.

No parameters enter catalogs, production snapshots, API contracts or mobile.
A changed candidate version is present in every output and in comparison refs,
even if its semantic result is unchanged. Definition/behavior changes require a
new version; this code cannot approve calibration or enforce future release
discipline outside its reviewed built-in definitions.

## 4. Comparison engine behavior

`runCandidateComparison(input, candidates, expectedGeneration)` takes one
canonical `{manifest, serialization, hash}` envelope and two or more definitions.
`compareCandidateInputs(assignments, expectedGeneration)` additionally checks
independently prepared candidate/input assignments. **All input identities and
definitions are verified before any candidate executes.**

Verification recomputes the existing canonical representation only as a check:
exact manifest representation, SHA-256, serialization, generation, manifest
version, complete normalization descriptor and replay metadata must agree.
Different hashes or serializations, even with spoofed equal digests, fail closed.
Malformed or noncanonical inputs are never repaired, deduplicated, re-ordered or
replaced inside comparison. Upstream canonicalization remains the sole
normalization step. Unknown fields, accessors, callbacks and JSON-dropped values
are rejected. An expected generation is explicit, not read from a clock.

Implementations receive separate frozen copies of the **same** serialization.
Strict output validation rejects added raw fields/physical scores, domain-order
errors, inconsistent coverage and malformed abstentions. Crashes return a bounded
`CANDIDATE_EXECUTION_ERROR`, not exception text, fallback output or partial success.
Malformed output similarly fails the complete comparison.

The result contains sorted candidate outputs and pairwise structural,
reason-code and abstention differences with a disagreement flag. Version
differences are explicit. It always declares `NO_RANKING_OR_WINNER`.
There is no sorting by performance, inferred best candidate or selection metric.

Ordinary comparisons mark sensitivity `NOT_RUN`.
`runControlledSensitivity` performs **two separately verified comparisons**,
each giving every candidate identical inputs for that run. One explicit
top-level coordinate (mileage, evidence, components, eligibility, configuration
or scope) may differ; all others must agree, including motorcycle and generation.
Undeclared/multiple-coordinate changes or unchanged inputs fail. Its report is
explicitly `DIFFERENT_BY_DESIGN_NOT_A_SAME_INPUT_COMPARISON`. Configuration/epoch
variation does not assert historically comparable physical values.

Research results do not contain manifest hashes, raw record/source/evidence/
actor IDs, private narratives, artifacts or deleted values. Explanation refs are
bounded semantic domain names, not stable cross-owner identities. Candidate and
generation identifiers refer to trusted code, not user text. Inputs remain
internal and linkable; this is **not** an anonymization or authorization API.
No persistent copies, routes, schemas, queues or new global HTTP guards exist.

## 5. 100-fixture generation behavior

`generateCandidateManifestFixtures(stableSeed)` returns exactly 100 fixtures.
Version 1 combines ten semantic strata with ten fictional catalog cases:
sparse, missing, conflict, unsupported, duplicate evidence, configuration,
profile-version, mileage, ownership-scope and eligibility variations.
Saved catalog dimensions are deliberately fictional; identities are under
`SEMANTIC_TEST_ONLY`. The seed namespaces identities without random sampling.
No database, private record, network, clock or filesystem input is accepted.

Each fixture carries fixture version, seed, index, scenario, exact canonical
manifest, hash, serialization, expected semantic eligibility, generation and
synthetic motorcycle/configuration identities. Same-ID adverse variants remain;
only identical full-record duplicates normalize away. Different variants of one
identity cannot furnish a surviving “good” record while the same claim's adverse
version is withheld.

The fixture lattice is limited synthetic engineering coverage, not exhaustive
factorial coverage, representative motorcycles, labeled mechanical ground truth,
100 real bikes, multi-year trajectories or production-model validation.

## 6. Determinism results

The focused framework test fixes seed **20260719**, regenerates all 100 fixtures,
executes all four candidates per fixture, and captures the complete fixture,
frozen definitions and comparison output as stable strings **in memory**.
The full process runs again: all 100 captures match byte-for-byte.
`firstResearchDivergence` returns null for that pair, identifies an intentionally
altered fixture at index 73 and detects a shortened capture at index 99.
Offsets are character coordinates into the captured string; no private differing
bytes are echoed. No output capture is persisted.

Repeated candidate runs, candidate-order permutations, upstream record
reordering and exact duplicate evidence are deterministic. Required absence,
version change and controlled variation are checked separately. All fixtures
were rerun after framework/test corrections; no one-bike-only rerun is acceptance
evidence. Pure execution has no time, randomness, network or mutable registry.

**This proves framework reproducibility only. The 100-bike model gate remains
NOT PASSED**, including after these successful runs. A later gate still needs
reviewed target models, sufficient lawful inputs, frozen mathematical contracts
and parameters, complete approved capture, first-divergence investigation and
full-suite reruns, mechanical/statistical review and held-out field validation.

## 7. Tests and results

Focused command:

```sh
pnpm --filter @workspace/api-server exec vitest run --no-cache src/lib/candidateModelFramework.test.ts src/test/candidateManifestFixtures.test.ts src/lib/healthEngine.test.ts
pnpm --filter @workspace/api-server run typecheck
sha256sum -c /tmp/candidate-framework-health-before.sha256
git diff --check
```

Latest completed focused run: **3 files / 48 tests passed** (30 framework,
14 fixture infrastructure, 4 frozen V9 engine tests); API typecheck passed.
All five Health baseline hashes and whitespace checks passed.
After corrections the complete focused command was rerun, not a selected
single fixture. Final owning-agent validation also passed:

- Full relevant backend regression: **24 files / 324 tests**, including the
  complete framework/fixture tests and the previous canonical-manifest phase's
  unit and PostgreSQL integration suites.
- Shared migration/journal tests: **14**; actual mobile outbox transport: **11**;
  mobile history: **5**; mobile maintenance: **13**.
- Backend and mobile package-local typechecks, generated-contract verification
  (including library typechecks), backend build and mobile preview export.
- All five Health baseline hashes and `git diff --check`; zero remaining
  temporary integration-test databases.
- Rebuilt API workflow started cleanly; `/api/healthz` returned `{"status":"ok"}`.

Mobile export used `EXPO_PUBLIC_APP_ENV=preview`. The existing React Native
DevTools missing-`libglib-2.0.so.0` warning was nonfatal. No deployment occurred.
These checks establish engineering behavior, not scientific acceptance,
independent approval, production authorization or passage of the model gate.

Requested acceptance coverage:

| Brief check | Coverage |
| --- | --- |
| 1–2 same candidate/comparison outputs | Byte comparison, no input mutation, candidate-order permutations. |
| 3 different manifest | Valid distinct envelopes and spoofed equal hashes reject before execution. |
| 4 candidate version | Changed output envelope and explicit pairwise version difference. |
| 5 generation | Expected-generation mismatch and normalization-version rejection. |
| 6–9 missing/unknown/unsupported/conflict | Explicit per-domain withholding/reasons, global prerequisites, null/unavailable, ineligible/not-applicable and contradictory states. |
| 10 duplicate evidence | Canonical identical dedup; adverse variants retained without favorable selection. |
| 11 reordered records | Canonicalize upstream, then byte-identical complete comparison. |
| 12–13 100-fixture determinism | Two complete independent regenerations and complete four-candidate capture/rerun. |
| 14 privacy | Synthetic-only generator and output minimization, strict malformed/private-field rejection. |
| 15 V9 | Existing frozen engine tests and exact original five-file SHA-256 verification; owning-agent integration tests verify persisted behavior. |

Additional guards cover malformed/noncanonical metadata, serialization/hash
mismatches, removed required coordinates, hidden executable properties, invalid
definitions, unsupported parameters/plugins, crash/error sanitization, invalid
outputs, four distinct family behavior, first divergence and controlled
sensitivity isolation. No auth behavior is inferred from pure-unit tests:
existing authenticated loader and command guards remain the real boundary.

## 8. Health V9 byte-identical confirmation

`sha256sum -c /tmp/candidate-framework-health-before.sha256` passes for the exact
baseline files: backend `healthEngine.ts`, `healthEngine.test.ts`,
`routes/healthIntelligence.ts`, mobile `context/HealthContext.tsx` and
`lib/healthPhase9.ts`.

No V9 weights, formulas, version, categories, snapshots, fingerprints or history
were changed. Candidate modules do not import the V9 calculator. The unchanged
engine still reports **9.0.0**; this framework introduces no active production
Health calculation generation.

## 9. Legacy compatibility limitations

No new wire, client, receipt, outbox, migration or persisted field was introduced,
so no new legacy command compatibility requirement was added. Existing guards
retain their denial/replay precedence; old incompatible receipt hashes are not
rewritten or acknowledged.

V9 stored results cannot recover original configuration tuples. Today's saved
configuration and explicit UNKNOWN are not substitutes for historically absent
data. Existing latest-history/Passport/AI readers and mobile caches are not
thereby safe for future mixed-version results. No candidate result is written
where those readers could accidentally consume it.

The canonical manifest remains a minimized **current authorized read**:
`canonical_input_equivalence_only`, not complete historical replay. Configuration
revision, complete source selection, historical authority and private overrides
can be unavailable. Strict candidates consequently abstain on many actual
manifests; the framework never fills those gaps from V9/current catalogs.
No replay worker, lawful retention policy or throughput guarantee is supplied.

## 10. Remaining D08 blockers

**D08 is aggregation policy and contribution architecture**, not merely fixture
count or an implementation checklist. The actual
[D08 §§49–50](health-v2-d08-aggregation-policy-closure-audit.md) still require
reviewed model target meaning; sufficiently complete identical authorized
versioned inputs; D01–D07 physical identity/profile/evidence/incident/
sparse-evidence/usage/odometer prerequisites; causal independence, primary-domain
attribution and contribution conservation; D09/D10 replay/version safety;
independent mechanical/domain/statistical review; appropriate deterministic,
monotonic, missing/conflict-aware simulation; and disjoint held-out field
validation. These symbolic policies implement no causal physical aggregator,
wear model, safety constraint, calibrated confidence or outcome-quality metric.

The calibration gate's broader ≥500 timelines and field-validation requirements
are not satisfied by the 100 static semantic manifests. No reviewer sign-off is
claimed, and there is no evidence here that any model predicts physical
motorcycle condition accurately.

## 11. Remaining D09 and D10 blockers

**D09 is manifest, privacy and replay**, not candidate determinism alone.
[D09 §16](health-v2-d09-manifest-privacy-replay-closure-audit.md) remains open:
approved minimized per-required-input retention/access/transfer/redaction/
erasure/replay rules; executable/transform/profile/configuration/source/authority
pinning or explicit unavailability; lawful same-/cross-epoch behavior; corruption,
erasure and missing-input simulations; privacy/security/legal review; least
privilege; and actual external backup/provider/device-copy verification.
This in-memory runner does not establish retention periods, historical selection
or a complete replay bundle.

**D10 is compatibility and versioning across all readers**, not just a candidate
version field. [D10 §§16–17](health-v2-d10-compatibility-versioning-closure-audit.md)
still require approved V9/future-version negotiation and omitted/unsupported
version semantics; saved-configuration/unknown/mismatch handling; reviewed
OpenAPI/generated/mobile/Passport/sale/AI contracts; version/configuration/epoch
cache and history isolation; shipped binary inventory, release telemetry,
offline/rollback behavior; D09/D07-compatible exposure/replay; and mixed-version
adversarial tests with old clients and cross-owner/epoch protection.
No API/version selector is created as a shortcut around those decisions.

## 12. No production model selected

**No production model, preferred family, winning model, best/worst ranking,
production candidate or scientifically validated model has been selected.**
Differences are engineering observations about declared symbolic policies.
Four implementations and reproducible execution provide neither independent
acceptance nor evidence that any family is correct for production.

## 13. No production Health V2 score implemented

**No production Health V2 score or formula was implemented.** No physical
condition/safety number, confidence calibration, production weights/thresholds,
automatic conflict resolution, new active Health version, user-facing candidate
output, V9 snapshot contamination or production V2 history exists.
Only internal pure framework utilities, semantic research candidates, synthetic
fixtures, tests and this report were added.