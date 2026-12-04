# Health V2 — D04 incident / finding / rule causal boundary

**D04 physical and causal validity remains OPEN.** The internal structural
implementation and the final selected backend regression pass. This is not
scientific validation, manufacturer authority, mechanical safety certification,
production model selection, or permission to activate a Health model.

The entire 1,311-line continuation attachment was read. Relevant Health-history,
command-boundary compatibility and mobile-compiler memory was read. No
`replit.md` exists in this checkout; it was searched for, not invented.
The working tree was clean at the start. No independent approval is claimed.
Final owning-agent build and runtime checks passed, as recorded in section 34.

## 1. Files changed

**No pre-existing tracked file was changed.** Existing production routes, loader,
authority guards, contribution evaluator, D02 contracts, migrations, generated
contracts, mobile application and frozen V9 remain unchanged.

## 2. Files added

Under `artifacts/api-server/src/`:

- `lib/incidentCausalBoundary.ts`
- `lib/incidentCausalProjection.ts`
- `test/incidentCausalFixtures.ts`
- `test/incidentCausalBoundary.test.ts`
- `test/incidentCausalMutations.test.ts`
- `test/incidentCausalPerformance.test.ts`
- `test/incident-causal-boundary.integration.test.ts`

Also this report: `docs/health-v2-d04-causal-boundary.md`.

## 3. Files removed

None.

## 4. Existing abstractions reused

The existing canonical loader supplies authorization, current motorcycle,
saved configuration, ownership scope and repeatable-read consistency.
`verifyCandidateInput` verifies the existing canonical envelope; its namespaced
hash is preserved. No alternative manifest or permission constructor was added.

The contribution declaration schema supplies source references, lineage and
roles. The existing dependency classes, ten target definitions and seven review
domain/family definitions are reused, not redefined. This graph classifies
structural relevance; it does **not** replace the existing contribution admission
evaluator or send new contributions to a production model.

D02 supplies bounded data-only inspection, reference/version primitives, and the
existing read-only component-profile projection. Existing component IDs, type,
profile/version, slot, lifecycle and saved configuration are checked separately.
Existing manifest measurement/adjudication and eligibility conflict flags are
consumed; there is no new adjudicator. Research serialization/freezing and the
existing disposable PostgreSQL integration harness are reused.

Nested test delegation was attempted using the supplied delegation skill, but
the callback returned `subagent is not defined` in this subagent environment.
No independent worker ran; implementation and tests were completed locally.
No independent approval is claimed.

## 5. D04 contracts implemented

Strict internal versions: `incident/1`, `finding/1`, `causal-rule/1`,
`causal-graph/1`, `causal-assessment/1`, and `d04-projection/1`.
These are internal overlays, not new database tables or public command fields.

The layer validates typed graph relationships, canonical identity, pinned rule
meaning, exact scoped relevance, source/dependency identity, conservative roles
and explicit abstention. Accepted synthetic cases produce positive
`STRUCTURAL_RELEVANCE`, with null physical values and unestablished authority.

## 6. Incident model

An incident references the originating canonical event/source identity rather
than introducing a replacement motorcycle/history identity. It carries
motorcycle/epoch/configuration scope, optional component/domain, typed
observation/evidence/finding references, event kind, lifecycle status, source,
conflict, derivation and applicability.

Event, observation, evidence-creation, recording and effective times are separate.
Evaluation time belongs to the graph. Null event time is not substituted with
recording time. An incident's source must match its originating node's source.
Record existence or an internal classification is not proof that a physical
incident occurred.

## 7. Finding model

Findings are interpretations, with incident/subject references, optional
component/domain, supporting node references, pinned rule, target relevance,
contribution role, applicability, uncertainty, conflict, verification and
authority.

Directly observed, documented, measured, reported, inferred, derived and
unresolved remain separate. A declared measured finding abstains because this
manifest does not provide authenticated physical measurements. Documentary and
direct-observation interpretations require the corresponding typed support.
Nothing becomes verified by acquiring a finding ID.

## 8. Rule model

Rules declare identity/version, review family, domain/component family, saved
configuration, lifecycle scope, required source kinds, evidence and authority
requirements, output type, prohibited physical/causal promotions, target IDs,
limitations and internal-review/unsupported status.

Outputs are relevance, classification or evidence requirements, not a
measurement or score. Rule/target/family definitions remain review-only.
Authenticated measurement and physical-authority requirements abstain as
unsupported. Rules cannot mint manufacturer authority or physical quantities.

## 9. Applicability states

All eight are represented and tested:
`applicable`, `not_applicable`, `unknown_applicability`, `unsupported`,
`insufficient_input`, `conflicting_input`, `unauthorized_input`, `stale_input`.

Only `applicable` produces structural relevance. Other states produce ABSTAIN
with no target relevance output or contributing role. Adverse-state priority is
deterministic, and reasons preserve multiple blockers rather than selecting a
convenient winner. Unknown saved dimensions cannot match another unknown into
exact applicability; all seven identity dimensions, ID, revision and support
must be present.

## 10. Causal relationship states

Edges distinguish temporal association, source claim, documented cause,
observed association, derived relation, supported causal relation, unsupported
causal relation, causal unknown and conflicting causal claim.

Every edge is typed. Documented cause requires an evidence node and remains a
documented claim, not authenticated causation. `supported_causal_relation`
explicitly rejects because no authorized causal-validation contract exists.
Temporal ordering, repair, owner reports and AI never become causal proof.
Unknown relation types and generic `relatedTo` reject.

## 11. Dependency model

Nodes distinguish event, observation, evidence, measurement, finding, rule
result, target relevance and derived interpretation. Source nodes reference
existing canonical collections/record IDs. Findings/interpretations cannot
masquerade as independent source records.

Explicit dependency edges and causal edges participate in the same cycle/depth
validation. Ancestor row/source/claim identity is preserved transitively.
Same-support identity groups merge transitively. Raw-source blockers and later
rule/subject blockers both propagate through dependencies and support groups.

Limits are software resource bounds, not physical parameters: 128 nodes,
512 edges, 64 incidents, 128 findings/conflicts/rules, dependency depth 32;
the existing D02 descriptor inspector also bounds data depth, size and strings.
No accessor/plugin execution is permitted. Cycle checking uses memoized DFS,
not unbounded path enumeration. Support grouping/fixed-point propagation remain
bounded by graph limits; no linear-time claim is made for the whole evaluator.

## 12. Double-counting protection

Canonical row identity, source identity and claim identity are retained and
combined across aliases and transitive dependencies. Reusing one row under a
new source/claim alias does not create independent support. Duplicate evidence,
derived findings and corroboration never gain an independence benefit.

Unknown dependence and absent source/claim lineage withhold applicability.
Independent disjoint branches are tested positively; a conflict on one disjoint
branch does not contaminate the other. No observation count, weight or physical
aggregation is calculated.

## 13. Target mapping

The existing ten target IDs are used unchanged. Each has positive structural
relevance coverage without a manufactured value. Graphs and rules reject unknown
target IDs. A finding cannot select a target outside its pinned rule.

The seven review domains and compatible review families are reused; missing or
ambiguous domain/component scope abstains. There is no keyword, model-name or AI
domain inference. Production family bindings and validated domain causality
remain unavailable.

## 14. Contribution-role behavior

The existing role vocabulary is preserved:
`primary`, `supporting`, `contextual`, `duplicate`, `derived_nonprimary`,
`excluded`. Dependency classification separately preserves dependent,
corroborating, derived, duplicate, independent and unknown.

Dependent/corroborating findings are supporting, derivations remain nonprimary,
duplicates remain duplicate, and explicit contextual/excluded/derived/duplicate
limitations are not promoted. Unknown dependence abstains. A caller-requested
primary does not override a finding's dependence. This phase does not establish
an independent primary physical observation; no independence benefit or
physical contribution is authorized.

## 15. Conflict behavior

Explicit conflicts name an affected subject, competing node references,
unestablished authority and unresolved resolution. Duplicate/missing conflict
references and invented resolutions reject. Existing adjudication conflict flags,
source conflicts, incident/finding conflicts and conflicting causal edges block
relevance.

Blockers propagate through same-source aliases, derived interpretations and
dependent findings, including blockers found only during pinned-rule evaluation.
There is no winner selection, overwrite, owner adjudication or resolution API.

## 16. Maintenance boundary

Maintenance is a distinct event/finding type. Metadata relevance is not
maintenance compliance, condition improvement or a physical benefit.
`MAINTENANCE_NOT_CONDITION` is explicit; physical condition remains
NOT_ESTABLISHED.

Existing due/overdue/completion behavior remains in the maintenance system and
its unchanged regression tests. D04 does not recalculate schedules, impose
penalties, award bonuses or subtract lifespan.

## 17. Repair/failure boundary

Repair, failure, replacement and inspection remain distinct event classes.
Repair does not prove cause; replacement does not prove failure; failure does
not identify a root component. Documents are not measurements, and a mechanic
label is not a new authority class.

Tests retain the explicit repair/replacement limitations, reject unsupported
causal promotion and keep physical values null.

## 18. AI boundary

AI/OCR cannot bind as an authenticated canonical source or approve applicability.
The attempted AI source promotion is unauthorized. Strict schemas reject extra
authentication/causality/installation/Health fields rather than stripping them.
AI explanation and social/location metadata are outside the mechanical contract
and explicitly reject at that boundary.

No extraction, classification or explanation endpoint was added or changed.

## 19. Authority boundary

All findings and rules retain `not_established` authority; verification is
separate and unestablished. Physical measurement, installation and independence
benefit remain false, physical value null. Source class and current catalog
membership do not grant authority.

The tests attempt all ten requested forged field names with true, false and
null on incident/finding/node/rule envelopes: **120 schema rejection probes**.
Ten additional real component-command attacks return 400/403 with unchanged
rows. Existing authority guards were not changed or bypassed.

## 20. Ownership/epoch behavior

Current authorized loader access remains separate from Passport consent.
Another account cannot obtain the D04 projection even while a Passport grant is
active; revocation produces the existing public 404 and still grants no owner
read permission.

Real transfer changes epoch/manifest identity, denies the old owner and excludes
old-owner evidence from the new current manifest. Graph/node/finding/incident
scope cannot silently cross motorcycles or ownership epochs.

Canonical document/history records without a captured epoch do not acquire an
epoch merely from a declaration: they withhold exact applicability. Existing
maintenance/observation epoch absences also block reuse. This is not historical
privacy replay or a new grant/authorization architecture.

## 21. Historical version behavior

Rule pins bind ID, positive safe version and validated semantic hash. The
registry defensively parses and freezes records, rejects duplicate version
identities and has no latest-version fallback or mutation method.

Appending v2 or mutating the caller's original object does not alter a v1
finding. Missing/hash-mismatched pins return unavailable/unsupported. A changed
pin changes canonical graph identity; no historical re-evaluation operation,
backfill or reconstruction of absent saved pins is implemented.

## 22. Tests added

**56 tests in four new suites**:

- 50 contract tests: requested categories 1–47 plus three additional adversarial
  checks for transitive rule blockers, disjoint branches and unknown dimensions.
- One actual-source mutation gate covering category 48.
- Four actual PostgreSQL/API integration tests covering category 49.
- One stage-separated performance test.

Category 50 is the unchanged prior **39-suite / 524-test** regression, rerun
alongside the additions. Test categories are not falsely equated with individual
case counts. Existing portable V9 hash tests run unchanged within that list.

## 23. Tests executed

The final complete backend command retained the previous 35-suite command
verbatim, then the four D02-era suites and four D04 suites:

```sh
NODE_ENV=test LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/lib/canonicalHealthInputManifest.test.ts src/lib/healthEligibility.test.ts src/lib/measurementAdjudication.test.ts src/lib/odometerAuthority.test.ts src/lib/evidenceAuthority.test.ts src/lib/configurationTruth.test.ts src/lib/privateHistory.test.ts src/lib/clientHistorySync.integration.test.ts src/lib/healthEngine.test.ts src/test/odometer-authority.integration.test.ts src/test/component-response-contract.integration.test.ts src/test/component-lifecycle.integration.test.ts src/test/component-override-policy.integration.test.ts src/test/ownership-transfer-privacy.integration.test.ts src/test/phase1-garage-foundation.integration.test.ts src/test/phase7.integration.test.ts src/test/phase8.integration.test.ts src/test/phase9.integration.test.ts src/test/phase17.integration.test.ts src/routes/rideState.integration.test.ts src/routes/aiReceipt.test.ts src/test/ocr-assurance-presentation.integration.test.ts src/lib/candidateModelFramework.test.ts src/test/candidateManifestFixtures.test.ts src/lib/healthTargetContributions.test.ts src/test/targetContributionFixtures.test.ts src/lib/healthReferenceContract.test.ts src/lib/healthCalibrationPackage.test.ts src/test/referenceCalibrationFixtures.test.ts src/lib/healthMathEvaluation.test.ts src/lib/healthMathGate.test.ts src/test/controlledVerification.test.ts src/test/controlledVerificationMutations.test.ts src/test/controlled-verification-lifecycle.integration.test.ts src/test/phase1.integration.test.ts src/routes/configurationContext.test.ts src/test/componentProfileContract.test.ts src/test/componentProfileMutations.test.ts src/test/component-profile-contract.integration.test.ts src/test/incidentCausalBoundary.test.ts src/test/incidentCausalMutations.test.ts src/test/incidentCausalPerformance.test.ts src/test/incident-causal-boundary.integration.test.ts
```

Executed via the unchanged documented command at line 76 of
`docs/health-v2-controlled-verification-foundation.md`, appending the suites above
under `set -o pipefail`. Final output: `/tmp/d04-full-regression-final.log`.

Focused commands also executed:

```sh
pnpm --filter @workspace/api-server exec vitest run --no-cache src/test/incidentCausalBoundary.test.ts
pnpm --filter @workspace/api-server exec vitest run --no-cache src/test/incidentCausalBoundary.test.ts src/test/incidentCausalMutations.test.ts
pnpm --filter @workspace/api-server exec vitest run --no-cache src/test/incidentCausalBoundary.test.ts src/test/incidentCausalMutations.test.ts src/test/incidentCausalPerformance.test.ts
NODE_ENV=test LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/incident-causal-boundary.integration.test.ts src/test/incidentCausalPerformance.test.ts
pnpm --filter @workspace/api-server exec vitest run --no-cache src/test/incidentCausalBoundary.test.ts -t 'unknown saved configuration'
pnpm --filter @workspace/api-server run typecheck
sha256sum -c /tmp/d04-v9-before.sha256
git diff --check
```

Final API typecheck, hash comparison and diff check pass. The targeted unknown
configuration command intentionally reproduced the defect before correction;
it was not disguised as an expected failure.

The owning agent separately reported passing mobile package-local typecheck,
shared history-sync typecheck, generated verification with no diff, shared
history-sync **14**, maintenance **13**, and actual mobile outbox **23** tests.
Those are parent-reported results, not additional locally executed suites.
No measured mobile/shared/generated file was changed here.

## 24. Property-test count

**256 seeded accepted graphs**, seed 20261002, default batches of 32. Variations
cover seven domains, ten targets, rule versions, event types, relationship types,
dependent/derived/corroborating/duplicate roles, duplicate branches and derived
chains. Each graph exercises positive relevance, authority/independence limits,
canonical reordering/round-trip, unknown dependence, derivation and missing
support transformations.

Batch-size invariance is checked. Independent branches and their noninterference
are also tested explicitly. A separate **128-graph** workload measures performance;
it is not added to the 256 property count. Existing controlled 1,000 properties
and D02 256 profile properties rerun unchanged.

The generator accepts bounded batches and a deterministic count/seed, so 10,000,
100,000 and million-plus cases can be streamed later without retaining a fixture
per case. Those scale runs were **not** executed or claimed.

## 25. Fuzz-test count

**304 malformed graph cases: 19 corruptions × 16 rounds.** These cover missing
and duplicate IDs, invalid relationship/schema versions, null/conflicting
authority, cycles, excessive depth/node count, invalid dates, malformed
configuration/component references, unknown domains/targets, invalid rule
version/role, dangling/duplicate dependencies and corrupt graph version.

Additional strict serialization, duplicate JSON-key, accessor, unsupported
historical pin, duplicate-claim conservation and forged-field cases run outside
that 304 count. Duplicate claims are not indiscriminately rejected: valid aliases
coalesce without independence; malformed references reject and explicit competing
claims abstain. No exhaustive or coverage-guided fuzz campaign is claimed.
Existing controlled 1,000 malformed inputs and D02 480 malformed profiles pass.

## 26. Mutation count

**19 attempted / 19 baseline probes passed / 19 killed.** Actual implementation
source is transformed at a uniquely asserted site in isolated in-memory esbuild
CJS bundles. No production file is modified and no output report is corrupted
as a substitute for a source mutant.

All requested operators are covered: temporal-as-causal, unknown-as-applicable,
unsupported-as-applicable, duplicate independence, derived independence,
unknown-dependence independence, automatic conflict resolution, AI promotion,
owner promotion, catalog-installation promotion, repair-cause promotion,
maintenance-condition promotion, rule-measurement promotion, configuration
mismatch, lifecycle mismatch, latest-rule substitution, cross-epoch acceptance,
cycle acceptance and ignored contribution exclusion.

Unchanged controlled **11/11** and D02 **13/13** source mutants also remain killed.

## 27. Mutation survivors

**Zero survivors and zero failing baselines in the final run.** No tests were
weakened to obtain a kill. Following addition of transitive applicability
propagation, the unknown-applicability mutation site moved to the actual final
applicability decision; its unchanged semantic expectation still requires
abstention. This is coverage of nineteen named operators, not an exhaustive
application mutation score.

## 28. Integration results

Four D04 integration tests pass against disposable PostgreSQL and real mounted
routes. They create and activate a component with real saved profile/version and
linked evidence, pass a declared internal graph through the actual authorized
loader, preserve D02 pins, and abstain for unavailable configuration revision.

They verify foreign-owner denial, mismatched manifest rejection, ten actual
authority-forgery rejections without row changes, active-versus-revoked Passport
grant separation, transfer epoch isolation, old-owner denial and evidence
exclusion. No route, SQL result, authorization result or HTTP response is mocked.

There is no persisted D04 incident endpoint or public finding disclosure.
Absence of saved incident semantic pins returns explicit ABSTAIN, not a claim
that the motorcycle has no incident. Historical-grant tests demonstrate that the
existing disclosure route cannot obtain the new internal D04 assessment; they do
not claim a new historical-finding persistence/replay feature.

No migration was necessary or added. The existing committed migration chain was
applied only by the disposable test harness; development/production databases
were not migrated or modified.

## 29. Performance observations

Final-run machine observations for 128 varied graphs, seed 20261002, batches of
16. Every stage retains safety checks. CPU is process CPU, not PostgreSQL-server
CPU; heap deltas include garbage collection and can be negative.

| Stage | Calls | Wall ms | CPU user µs | CPU system µs | Heap delta bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Generation | 9 iterator calls | 141.53 | 141547 | 10062 | -7368112 |
| Canonicalization | 128 | 156.41 | 176472 | 19211 | -1061832 |
| Dependency analysis | 128 | 13.42 | 11801 | 496 | 3294344 |
| Rule evaluation including validation | 128 | 296.25 | 300231 | 29124 | 11814624 |
| Serialization | 128 | 11.04 | 9606 | 333 | 929960 |
| Actual database interaction | 2 authorized loader calls | 22.16 | 20763 | 18 | 1387528 |

Recorded maximum RSS during pure stage samples: **139182080 bytes**.
Database interaction sample RSS: **225267712 bytes**. The two DB operations are
actual loader calls, not an asserted SQL statement count. This does not isolate
database server memory/CPU or measure fleet throughput.

Whole final regression: **118.74 seconds** wall time. These are observations,
not deterministic output fields, safety limits, performance guarantees or
million-case extrapolations.

## 30. Discovered defects

1. Test-authoring type error: a numerical configuration revision was supplied
   where the canonical input requires a string.
2. D04 implementation integration error: the graph initially expected a bare
   digest instead of the existing namespaced canonical manifest hash.
3. Test-authoring error: a metamorphic test fed a complete canonical output back
   to the strict raw-input constructor without removing output-only envelope
   fields.
4. D04 implementation defect found during the final adversarial pass: matching
   unknown saved dimensions could initially yield applicable when ID/revision
   were present. A new test reproduced this before the implementation fix.

Code inspection also tightened descriptor inspection of canonical inputs,
explicit conflicts, propagation of rule-level blockers, incident/source binding,
unknown source dependence/lineage, unsupported measured interpretations and
preservation of restrictive requested roles. No pre-existing product or database
defect was established during this continuation.

## 31. First divergence

| Case | Expected | Actual first divergence | Responsible layer / classification |
| --- | --- | --- | --- |
| Initial API typecheck | fixture compiles | TS2719 at configuration revision assignment | Test fixture; test defect |
| Initial contract run | positive graph parses | Zod rejects `manifestHash`; 37 failed, 10 passed | D04 graph schema; implementation defect |
| First corrected-hash run, category 47 | lifecycle metamorphic evaluation | raw-input parser rejects `manifestVersion`, `normalization`, `replay`; 46 passed, 1 failed | Test constructor usage; test defect |
| Unknown saved dimensions adversary | unknown_applicability | manufacturer case returned applicable | D04 rule evaluator; implementation defect |

For the first three, no successful evaluated graph identity existed at the
divergence. The type error has no runtime manifest. Hash-schema rejection had
not admitted a graph; the canonical-envelope misuse failed before construction
of the changed manifest. They are not assigned invented execution hashes.
Their synthetic seed was 1, incident `SEMANTIC_TEST_ONLY:1:component`, finding
`SEMANTIC_TEST_ONLY:1:component:finding`, rule `review-rule:record-relevance`, v1.

The reproduced unknown-manufacturer case has:

- Graph: `8945b44ec769a08c32721e51130ed5ec86b90bca7d30095b86905e5cc0f368a4`
- Manifest: `sha256:canonical-health-input/1:08154f23397748bb06ef4476416bf9dab581b4194c900a7cf9ac6450c0c45a20`
- Incident/finding: the seed-1 IDs above
- Rule: `review-rule:record-relevance`, v1
- Rule content hash: `db3dbfe9331bc353dd2db3876e5c2f54296920a49243800efc0e53eef38fbdb3`

The targeted reproducer had one failure and 49 tests unselected by `-t`; no
committed skip or expected-failure marker was added. The previous 579-pass full
run is superseded by the final 580-pass run including this regression.

## 32. Root cause

The revision error confused raw numeric representation with the canonical
configuration revision contract. The manifest-hash error duplicated an identity
format instead of preserving its established namespace. The metamorphic error
confused canonical output with constructor input.

The substantive applicability defect checked byte equality plus present
ID/revision, but did not demand present saved identity dimensions. Two unknown
cells can be equal without establishing applicability. Determinism alone did not
detect that semantic error; the explicit adversary did.

## 33. Fix

Fixtures now use the required string revision. Graph validation recognizes the
existing exact namespaced manifest hash. The metamorphic test explicitly removes
canonical output-only envelope fields before rebuilding a changed input.

Exact applicability now checks all seven dimensions, saved ID, revision and
support, with unsupported catalog support retained as unsupported. The positive
synthetic generator uses explicit nonphysical synthetic identity labels instead
of treating unknowns as known. The failing adversary's expected result was not
changed; all seven unknown-dimension transformations now abstain.

No baseline architecture, existing invariant, old test or production data was
weakened. No physical number, threshold, coefficient, model or causal authority
was introduced to resolve a software failure.

## 34. Full rerun

Final result: **43 files / 580 tests passed**, **zero failures, skips or expected
failures**, in **118.74 seconds**. The prior 39 files / 524 tests remain unchanged;
56 added tests account for the total.

The authentic controlled cohort reran **100 configurations × four research
candidates × two complete captures = 800 designated executions**. Existing
controlled/D02 property, fuzz and mutation gates passed. All nineteen new D04
mutants were killed. API typecheck passed after the final implementation changes.
Both existing portable V9 hashes and the parent-supplied five-file session hash
comparison pass.

Owning-agent cross-package checks are recorded in section 23. The backend build
also passed. The API workflow was restarted once after the completed changes;
startup logs were clean and a browser capture of `/api/healthz` returned
`{"status":"ok"}`. All five session hashes matched again after the build.
No deployment or independent approval is claimed. No development or production
database migration was performed. Mobile export was not repeated in this phase:
no mobile, shared, generated, package or frontend configuration file changed.

## 35. Remaining D04 gaps

**OPEN:** validated causal relationships, real-world causal datasets, manufacturer
authority, independent mechanical review, physical measurement studies, failure
cohorts, statistical validation, calibration and legal/privacy decisions.

**OPEN:** authoritative production domain/family bindings, authenticated
measurements, historical incident/finding/rule semantic pin persistence and any
authorized historical re-evaluation/replay policy. Current IDs alone do not
reconstruct missing historical semantics.

This is a bounded internal structural layer with positive relevance and explicit
abstention. It is not production incident ingestion, primary physical-evidence
admission, a score contribution pipeline, historical public disclosure or a
mechanically validated causal engine. Those unavailable capabilities were not
fabricated to obtain a broader completion claim.

## 36. D02 status

D02 structural/software regression remains passing and unchanged, including
profile lifecycle/history preservation and the previous disposable migration
regression. Physical/evidence-dependent D02 authority remains **OPEN**.
No profile definition is treated as proof of installation or exact physical
fitment, and missing semantic pins are not recovered from a current assignment.

## 37. D08 status

**OPEN.** No calibration, aggregation, physical coefficient, probability, lifespan
curve, confidence multiplier, severity weight or production model selection was
implemented. Structural relevance is not a numerical Health contribution.

## 38. D09 status

**OPEN.** The existing current authorized loader is reused, not redesigned.
Historical manifest capture/replay, missing epoch semantics, wider privacy
approval and historical finding disclosure remain separate gates. No new
historical replay architecture or private-artifact ingestion was introduced.

## 39. D10 status

**OPEN.** Local internal version pins preserve meaning but do not settle the
future production compatibility/migration policy. No client protocol, durable
outbox receipt, generated contract or historical semantic version was rewritten.

## 40. V9 preservation confirmation

No V9 formula, weight, snapshot, behavior, test or historical meaning changed.
The existing five portable committed hash checks passed unchanged, and
`sha256sum -c /tmp/d04-v9-before.sha256` reports OK for all five parent-captured
files. The initial revision reference is retained by the parent at
`/tmp/d04-base`.

No production model was selected or activated. The motorcycle and its saved
scope remain central; AI does not decide authority; evidence, history, catalog
and algorithms retain separate responsibilities. No scientific, mechanical or
safety validation is claimed.