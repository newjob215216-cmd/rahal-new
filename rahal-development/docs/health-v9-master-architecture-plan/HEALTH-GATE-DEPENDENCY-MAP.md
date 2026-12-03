# Health gate dependency map

## 1. Namespace, statuses and authority

**DECIDED:** G11 and G49 remain CLOSED only in their previously approved scopes. G22/G23 OPEN; G24–G35 and G37 retain OPEN; AP01 BLOCKED; G12–G21, G36 and G38–G48 retain their recorded BLOCKED statuses. No status for unenumerated G1–G10 is inferred. See `../health-v9-phase4b-protection-and-roadmap/HEALTH-V9-MASTER-CLOSURE-ROADMAP.md:9–43`. The latest planning brief requires H0–H20 but supplies no complete definitions beyond the next H2 task.

**INFERRED:** H0–H20 below are **proposed work-package identifiers for this master plan**, not renamed G-gates, historical H01/H02/H03 tests, new approvals or automatic gate closures. Only H2's name/next planning task is **DECIDED** by the latest brief. POWER/MAX are role recommendations, not claims about which model executed this turn.

**DECIDED:** No implementation or execution authorization exists today. Gate evidence requirements describe a possible future PASS of that exact package, never a present PASS or overall Health closure.

## 2. Precise hard dependency DAG

**INFERRED:** Each arrow means prerequisite evidence or authorization, not current success.

```text
H0 -> H1 -> H2 -> H3 -> H4 -> H5 -> H6 -> H7 -> H8 -> H9 -> H10 -> H11 -> H12
                                             |       |
                                             +------ H13
                                             |
                                             +------ H14

H2 + H5 + H7 -> H15
H9 + H15 + branch-specific explicit execution authorization -> H16
H12 + H13 + H14 + H16 + population-specific owner authorization -> H17
H17 -> H18
H12 + H13 + H14 + H16 + H17 + H18 -> H19
H19 + disposition of all mandatory inherited G-gate blockers -> H20
```

The complete predecessor table is authoritative for this proposed DAG:

| Package | Hard H predecessors | Additional hard prerequisite |
|---|---|---|
| H0 | none | Current read-only planning scope; approved source/decision authority inventory |
| H1 | H0 | Distinguish actual workspace, documentary candidate and deployed state |
| H2 | H1 | Owner review; no implicit selection from recommendations |
| H3 | H2 | Owner's actual decision record; unresolved selected-branch policy blocks design acceptance |
| H4 | H3 | Complete source protection design; legitimate separately authorized installed-state evidence where required |
| H5 | H4 | Owner-approved exact change boundary and selected dependent policy; cannot waive technical proof |
| H6 | H5 | Explicit backend implementation authorization naming paths/baseline; no Main/deploy |
| H7 | H6 | Candidate diff and source/schema/policy identity |
| H8 | H7 | Owner execution authorization, legitimate environment, exact scopes, terminal/cleanup plan |
| H9 | H8 | Required R1/R2/R4 facts current for accepted execution environment; actual provider/issuer identity |
| H10 | H9 | Unchanged AP01 safety eligibility plus all recovered G22 prerequisites; AP01 remains independently BLOCKED now |
| H11 | H10 | Complete ordinary-writer manifest, independent issuers and G23-specific authorization |
| H12 | H11 | Real HTTP ingress/transport and G24-specific authorization |
| H13 | H7, H8 | Accepted revision/toolchain/environment and each ordinary gate's own authorization/applicability |
| H14 | H7, H8 | Independent approved oracle, uncontaminated inputs and real accepted paths; no G49 scope expansion |
| H15 | H2, H5, H7 | Separate explicit client/cache/UI implementation authorization for selected branch |
| H16 | H9, H15 | Static/adversarial client review and separate offline/device execution authorization; privacy/auth decisions resolved |
| H17 | H12, H13, H14, H16 | All mandatory population-scope blockers disposed, plus distinct population authorization |
| H18 | H17 | Distinct legitimate catalog-audit scope/access; exact entity definition and actual population |
| H19 | H12, H13, H14, H16, H17, H18 | Accepted final revision and final adversarial execution authorization |
| H20 | H19 | All mandatory inherited gate dispositions/receipts; independent final adjudication authority |

**INFERRED:** H10→H11 preserves the retained program progression G22-before-G23; it is not a universal mathematical consequence of gate numbers. H17→H18 preserves the retained execution campaign population-then-catalog, not a claim that population logically enables catalog-data inspection. Catalog-method planning can occur earlier; altering execution order requires review.

**BLOCKED:** H4's installed facts may require a separately authorized read-only acquisition before implementation. That is not permission from H8 retroactively, nor a circular dependency: native fact acquisition and later qualification campaigns are different scoped authorizations. H9 still verifies environment identity and relevant facts at execution time. Unknown original blocked-gate release requirements remain blockers.

## 3. Per-package evidence and rejection criteria

**INFERRED:** All package definitions and criteria in this section are proposals. References to DECIDED protected invariants remain mandatory. “PASS” below means an eligible later adjudication, not a current result.

### H0 — authority, baseline and gate inventory
- **Type / model:** PLAN / POWER.
- **Prerequisites:** none beyond the current documentary scope.
- **Outputs:** dated authority hierarchy, current statuses, path inventory, protected baseline and absent deployment facts.
- **Protected assets:** all source/tests/schema/configuration, retained receipts, G11/G49 and original history.
- **Invalidation:** new owner instruction, source drift, superseding policy or incompatible recorded hashes.
- **Evidence required for PASS:** sourced inventory; reconciled current versus historical/candidate baselines; no unrecovered release requirement presented as established.
- **FAIL:** fabricated status/hash equivalence or runtime claim.
- **BLOCKED:** missing essential current-status or protected-baseline authority prevents documentary acceptance. Unrecovered inherited execution-release details may be explicitly inventoried as UNRESOLVED/BLOCKED; they block their later dependent gates, not H2's owner-question review. File hashes alone do not qualify Health.

### H1 — master architecture synthesis
- **Type / model:** PLAN / POWER.
- **Prerequisites:** H0.
- **Outputs:** A–V flow, distinct authority/evidence/cache/history classes, exact-time/disposition boundary.
- **Protected assets:** Option B, frozen calculator, epoch/access/time semantics.
- **Invalidation:** changed canonical membership/decoder/authorization/persistence contract.
- **Evidence required for PASS:** complete consistent synthesis with source/document citations and labelled gaps.
- **FAIL:** calling candidate behavior production, cache authority or distinct-T reuse.
- **BLOCKED:** missing authority needed to state a core invariant. Explicitly unresolved Offline Health choices are inputs to H2, not a reason to prevent its review. These documents are output for review, not a self-awarded PASS.

### H2 — Offline Health owner decision package review
- **Type / model:** PLAN / POWER; owner decides, MAX consultation for authority-sensitive feasibility.
- **Prerequisites:** H1.
- **Outputs:** explicit Q01–Q16 selected/rejected/deferred record and cross-question consistency.
- **Protected assets:** all DECIDED core rules and private-data authority boundaries.
- **Invalidation:** revised privacy/availability/local-computation/admission policy.
- **Evidence required for PASS:** owner-approved exact selected branch; no ambiguous dependent selection.
- **FAIL:** silent selection, invented TTL/lease/legal retention, or owner “approval” of a technical fact.
- **BLOCKED:** unresolved question blocks only its dependent branch; deferment cannot authorize implementing it.

### H3 — policy/architecture adversarial adjudication
- **Type / model:** AUDIT / MAX.
- **Prerequisites:** H2.
- **Outputs:** contradiction analysis, selected-branch feasibility verdict, exact unresolved counterexamples.
- **Protected assets:** deterministic truth, no premium truth/AI authority, current authorization and immutable history.
- **Invalidation:** owner decision or design/source-boundary change.
- **Evidence required for PASS:** no unresolved selected-branch contradiction; attack surfaces mapped to invariants and obligations.
- **FAIL:** recommendations treated as selected policy or unresolved proof waived.
- **BLOCKED:** insufficient selected-branch authority or evidence; no code changes to make an audit look complete.

### H4 — protection design and native-fact readiness
- **Type / model:** AUDIT / MAX.
- **Prerequisites:** H3 plus separately authorized installed-state acquisition where needed.
- **Outputs:** complete narrow source protection proof or explicit broader-scope necessity; R1/R2/R4 fact requirements and R3/R5/R6/R7 schedules.
- **Protected assets:** ordinary-writer safety, ingress/state semantics, canonical projection, timestamp fidelity.
- **Invalidation:** constraints/triggers/issuer roster/cutover/design changes.
- **Evidence required for PASS:** conditional source proof justified by legitimate installed facts; missing/existing/duplicate state branches and implicit dependencies accounted for.
- **FAIL:** timeout-as-proof, assuming existing-row-only admission is semantically neutral, ignoring hidden writes/unique/FK order.
- **BLOCKED:** current Phase 4C graph and missing R evidence. This package does not solve R1–R7 by documentation.

### H5 — exact implementation authorization
- **Type / model:** PLAN / MAX recommendation; owner approval required.
- **Prerequisites:** H4.
- **Outputs:** permitted paths/regions/hashes, selected-branch design, unchanged assets, candidate rollback/cutover obligations and exclusions.
- **Protected assets:** all non-authorized source plus calculator, historical interpretation and accepted policy.
- **Invalidation:** scope expansion, changed baselines, new schema/writer/authority changes.
- **Evidence required for PASS:** explicit owner implementation authorization tied to reviewed technical design.
- **FAIL:** blanket permission, technical waiver by consent or execution inferred from implementation approval.
- **BLOCKED:** any insufficient technical prerequisite or missing owner signature.

### H6 — surgical backend/API candidate implementation
- **Type / model:** BUILD / MAX.
- **Prerequisites:** H5 and named backend implementation authorization.
- **Outputs:** exact candidate diff implementing admitted C0/C*, T, terminal and result contracts; generated contract changes only if specifically authorized.
- **Protected assets:** frozen 9.0.0, Option B encoding/membership, history, unrelated writers/UI/configuration.
- **Invalidation:** any functional/dependency/schema change after candidate acceptance.
- **Evidence required for PASS:** diff matches permission; immutable history; no hidden retry/fallback; integrity manifest.
- **FAIL:** formula/identity drift, Main change, unauthorized writer/schema edit or local result promotion.
- **BLOCKED:** impossible approved scope, unresolved protection mechanism or required new authorization.

### H7 — candidate static and adversarial review
- **Type / model:** AUDIT / MAX.
- **Prerequisites:** H6.
- **Outputs:** accepted/rejected revision and exact residual native obligations.
- **Protected assets:** noninterference, budgets/connection ownership, whole operation and output/category invariants.
- **Invalidation:** candidate/toolchain/schema/policy drift.
- **Evidence required for PASS:** exact authorized diff and complete dependency/terminal/ingress review; no unresolved mandatory source defect.
- **FAIL:** pool escape, hidden transaction, stale C*, incomplete winner, timestamp coercion or inferred terminal success.
- **BLOCKED:** missing source/dependency facts. Static acceptance never substitutes for H9 receipts.

### H8 — execution readiness and authorization
- **Type / model:** PLAN / MAX recommendation; owner approves.
- **Prerequisites:** H7.
- **Outputs:** exact commands/cases, legitimate isolated environment, fixture permissions, bounds, issuer roster and cleanup/disposal/evidence plan.
- **Protected assets:** production/Main data, source and historical fixtures, provider/security identity.
- **Invalidation:** environment/provider/issuer/schema/revision/scenario/bound change.
- **Evidence required for PASS:** separate explicit execution authorization covering each intended campaign and its environment.
- **FAIL:** arbitrary production timeout, guessed provider equivalence, running a stored script merely because it exists.
- **BLOCKED:** environment/access/evidence-plan deficiency. No commands are supplied as permission to run now.

### H9 — Phase 4C native protection/terminal qualification
- **Type / model:** QUALIFICATION / MAX.
- **Prerequisites:** H8 and current R1/R2/R4 facts.
- **Outputs:** scoped R1–R7 receipts, native statement/constraint/subphase/SQLSTATE/terminal/victim/disposal matrix.
- **Protected assets:** original ordinary-writer outcomes, no partial categories, unchanged authority.
- **Invalidation:** issuer/schema/provider/operation/clock/bound changes.
- **Evidence required for PASS:** actual full runner completion and all mandatory schedules, including both conflict directions and controls; no UNKNOWN treated as known success.
- **FAIL:** writer deadlock victim, stale insert/reuse, category partial write, output on unknown terminal.
- **BLOCKED:** missing installed facts, legitimate provider evidence or unresolved clock/lease/ACK outcomes.

### H10 — G22 current calculation-path qualification
- **Type / model:** QUALIFICATION / MAX.
- **Prerequisites:** H9 and unchanged AP01 entry eligibility plus full original G22 prerequisites.
- **Outputs:** exact current-path/admission/reuse/insertion/denial/path-count reconciliation.
- **Protected assets:** real loader/calculator/persistence, historical oracle and AP01 safety contract.
- **Invalidation:** any current path/ingress/identity/evaluation/admission change.
- **Evidence required for PASS:** every mandatory eligible path on accepted revision, full real-operation outcomes, no skipped path and independent expected result.
- **FAIL:** fixture replacement masquerading as actual path, leakage to substitute path, wrong T/identity/auth.
- **BLOCKED:** AP01 today; native protection closure alone does not release it. G23 cannot stand in for G22.

### H11 — G23 ordinary-writer concurrency qualification
- **Type / model:** QUALIFICATION / MAX.
- **Prerequisites:** H10 plus complete writer/issuer inventory and specific execution authorization.
- **Outputs:** all ordinary-writer races with Health and both parties' outcomes.
- **Protected assets:** writer semantics, source selection/phantoms, complete snapshot transactions.
- **Invalidation:** added/changed writer, FK/index/receipt order, issuer or source dependency.
- **Evidence required for PASS:** full scenario manifest, barrier schedules, terminal evidence, no unexpected writer victim and no stale authority.
- **FAIL:** claiming Health timeout alone proves safety, treating rejected generic history as the real dedicated history writer.
- **BLOCKED:** missing writer/implicit dependency/issuer cases. G22 path success does not close G23.

### H12 — G24 HTTP current-result qualification
- **Type / model:** QUALIFICATION / MAX.
- **Prerequisites:** H11 and real ingress/HTTP scope.
- **Outputs:** duplicate/independent exact-T requests, categories/explanation/recalc/history responses, delivery/expiry/ACK behavior.
- **Protected assets:** no distinct-T promise sharing, domain/quota semantics, private ID non-disclosure.
- **Invalidation:** route/middleware/transport/quota/DTO/release change.
- **Evidence required for PASS:** actual HTTP receipts correspond to acknowledged operation, T/disposition, fresh access and no multiple/late response.
- **FAIL:** cached/other-T response misrepresented current; LIVE_ONLY fabricated history; UNKNOWN success.
- **BLOCKED:** absent authorized HTTP environment or unresolved R6/R7.

### H13 — ordinary G25–G37 verification bundle
- **Type / model:** QUALIFICATION / POWER for ordinary checks; MAX for architecture/migration/security-sensitive adjudication.
- **Prerequisites:** H7/H8; individual gate applicability and authorizations.
- **Outputs:** G25 API suites; G26 mobile suites; G27/G28 full correct-toolchain typechecks; G29/G30 builds; G31 architecture; G32 migrations; G33 generated/cache; G34 signed-in UI; G35 storage; G37 replay/command correspondence. G36 retains its independent blocker.
- **Protected assets:** actual package-local compiler provenance, all storage/replay/consumer behavior, schemas and private signed-in data.
- **Invalidation:** affected source/generated/schema/toolchain/dependency/client changes, including H15.
- **Evidence required for PASS:** full applicable scopes and real completion on the final accepted revision; authenticated UI verification separately evidenced.
- **FAIL:** focused scopes/counts promoted to full suites, root-compiler artifact called regression, skipped storage/replay/UI cases.
- **BLOCKED:** original gate/environment prerequisites or inherited blockers. Each gate retains separate results.

### H14 — independent oracle reconciliation
- **Type / model:** QUALIFICATION / MAX.
- **Prerequisites:** H7/H8 and approved independent oracle.
- **Outputs:** real-path expected/actual canonical/numerical/time/category/storage/outcome reconciliation.
- **Protected assets:** oracle independence, frozen calculator and G49's retained local closed scope.
- **Invalidation:** oracle definition, admitted input semantics or affected runtime path change.
- **Evidence required for PASS:** all approved boundary/unknown/decimal/mileage/maintenance/evidence/context/version/epoch/time cases with no mismatch; oracle not adapted to outputs.
- **FAIL:** contamination, normalization hiding domain differences or revising V9 to fit an oracle.
- **BLOCKED:** missing oracle authority, input lineage or actual path access. No rerun/reopening of G49 scheduled.

### H15 — selected Offline Health client candidate
- **Type / model:** BUILD / POWER for bounded cache/UI plumbing; MAX for any calculation/admission/authority-sensitive branch.
- **Prerequisites:** H2/H5/H7 and separate named client implementation approval.
- **Outputs:** approved availability/label/cache/order/epoch/invalidation/reconnect implementation; only selected branches.
- **Protected assets:** server authority, Passport protections, frozen calculator/history, unselected offline policies.
- **Invalidation:** policy/API/result/identity/storage/lifecycle change.
- **Evidence required for PASS:** exact permitted diff; guarded active consumers and generated contracts; no implicit local score promotion.
- **FAIL:** adopting Passport policy without choice, inventing TTL/lease, implementing deferred local computation or byte retention.
- **BLOCKED:** undecided branch or unapproved source/API changes. Offline planning is not inserted into G22.

### H16 — offline/native-device qualification
- **Type / model:** QUALIFICATION / MAX for auth/races/privacy; POWER for approved ordinary UI cases.
- **Prerequisites:** H9/H15 plus static/adversarial client review and explicit branch/device execution authorization.
- **Outputs:** cold/warm offline, denial/unknown/expiry, account A→B→A, ownership reacquisition, delete/restore, reversed responses, cleanup failure, pending-input replay and reconnect receipts.
- **Protected assets:** private data, epoch/access boundaries, no upload/promotion or false verified/current labels.
- **Invalidation:** client/provider/storage/auth/navigation/generated/selected-policy change.
- **Evidence required for PASS:** legitimate signed-in native/web/storage scenarios matching the selected contract, no unauthorized flashes or stale overwrite.
- **FAIL:** source helper tests substituted for device privacy/durability, private-denial exposure against selected policy, cached authority.
- **BLOCKED:** unresolved owner/privacy/clock/provider/platform facts. A policy-forbidden local-calculation branch is tested as rejected, not quietly skipped.

### H17 — population qualification
- **Type / model:** QUALIFICATION / MAX.
- **Prerequisites:** H12/H13/H14/H16 and all mandatory intended-scope blockers, plus **distinct population authorization**.
- **Outputs:** cumulative 14→28→56→112→224→448, then additional 100 and 1000 runs with seeds/membership/hashes/schedules.
- **Protected assets:** independent oracle, real Health paths, deterministic multi-year inputs and original history.
- **Invalidation:** candidate/schema/policy/input/oracle/issuer changes affecting the run.
- **Evidence required for PASS:** all stages with exact executed counts/footer/exit, zero unexpected violations, unresolved infrastructure failures or skipped mandatory cases.
- **FAIL:** summed selections presented as an executed combined run, prior-revision counts reused or injected oracle behavior.
- **BLOCKED:** any unresolved mandatory prerequisite. Population remains NOT STARTED.

### H18 — actual catalog and context coverage
- **Type / model:** QUALIFICATION / POWER for controlled inventory; MAX for authority/ambiguity adjudication.
- **Prerequisites:** H17 under retained campaign sequencing plus separately legitimate catalog scope.
- **Outputs:** actual entity definition/count, exclusive valid/defect partition and overlapping duplicate/ambiguity/missing/provenance/orphan/applicability tags.
- **Protected assets:** catalog/source/profile lineage, historical context and unknown provenance.
- **Invalidation:** catalog/source population, version/applicability or audit method change.
- **Evidence required for PASS:** full actual population coverage and authoritative counting; no assumed “12K,” no converted unknown verification.
- **FAIL:** sample presented as exhaustive, current context retrofitted to history.
- **BLOCKED:** unavailable legitimate catalog evidence, unknown entity population or unresolved authority.

### H19 — final integrated adversarial closure review
- **Type / model:** AUDIT / MAX; its underlying rerun requires separate qualification authorization.
- **Prerequisites:** H12/H13/H14/H16/H17/H18.
- **Outputs:** complete attack-register dispositions and final accepted revision/evidence reconciliation.
- **Protected assets:** all DECIDED invariants, raw receipts/fixtures and remaining mandatory G-gates.
- **Invalidation:** any relevant later change or new contradicting evidence.
- **Evidence required for PASS:** no unresolved mandatory attack, scope omission, regression or unexplained evidence gap.
- **FAIL:** controlled failure generalized to overall PASS, unknown outcomes erased, offline/core gates substituted.
- **BLOCKED:** incomplete final receipts or mandatory original blocked-gate requirements.

### H20 — independent final Health adjudication
- **Type / model:** AUDIT / MAX.
- **Prerequisites:** H19 and disposition of every mandatory inherited G-gate.
- **Outputs:** accept/reject complete Health closure against owner criteria; explicit remaining exclusions or blockers.
- **Protected assets:** G11/G49 scope, history, accepted hashes and owner permissions.
- **Invalidation:** contradictory evidence or subsequent relevant changes; reopen only affected evidence by explicit adjudication.
- **Evidence required for PASS:** all required correctness/freshness/identity/auth/atomicity/concurrency/terminal/storage/replay/API/mobile/typecheck/build/migration/architecture/oracle/population/catalog/adversarial/integrity receipts.
- **FAIL:** code/task bookkeeping alone used as closure or Main/deploy inferred.
- **BLOCKED:** any mandatory unresolved scope/authority/environment/evidence. Main/apply/deploy remains a separate later owner action even if closure is adjudicated.

## 4. Safe parallelism, invalidation and current boundary

**INFERRED:** Read-only case inventories/oracle specifications/catalog methods can proceed in parallel. After H7/H8, H13 and H14 may run in isolated authorized scopes alongside H9–H12; they need not wait for population. H15 may proceed separately once its own approved inputs/design/authorization exist. H15 invalidates affected H13 results; the H13 output consumed by H17 is the **reconciled final revision**, not an earlier first run.

**DECIDED:** Evidence follows source/schema/policy/environment identity, not its historical gate number. Unaffected G11/G49 stay closed; changed scope is not silently inherited. H17 cannot start from a topological path alone while an external mandatory blocker remains.

**BLOCKED:** H2 review is the next authorized planning action. H3 onward are future proposals and not authorized execution. H4/H9 protection, AP01/G22, ordinary writer/HTTP coverage and unresolved policy branches remain open.

**DECIDED — FINAL STATUS**

HEALTH = OPEN  
OFFLINE HEALTH = POLICY INCOMPLETE  
IMPLEMENTATION = NOT AUTHORIZED  
EXECUTION = NOT AUTHORIZED

**DECIDED — NEXT AUTHORIZED TASK:** H2 — OFFLINE HEALTH OWNER DECISION PACKAGE REVIEW
