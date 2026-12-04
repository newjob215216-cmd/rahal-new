# Health V2 — D03 acceptance gate

**DESIGN ONLY. No approval, implementation, evidence authentication or runtime conformance is conferred.** This gate converts the five BLOCKING residual findings into future acceptance obligations. All five remain OPEN. No production code, schema, migration, catalog row, credential, issuer authority, D01 rule, D03 specification or Health V9 meaning is changed. No tests or runtimes were executed for this document. Proposed scenarios and document inspection are not acceptance proof.

## 1. Sources, precedence and requirement identity

The complete attached task brief, D03 specification and adversarial review were read. Relevant D01 V2.2, D09 and D10 dependency contracts were inspected. References in this document mean:

| Alias | Controlling document |
| --- | --- |
| S | [D03 verification-policy specification](health-v2-d03-verification-policy-specification.md) |
| R | [D03 independent adversarial review](health-v2-d03-verification-policy-adversarial-review.md) |
| C | [D01 catalog-authority specification V2.2](health-v2-d01-catalog-authority-specification-v2-2.md), including its §1 incorporation |
| P | [D09 manifest/privacy/replay closure audit](health-v2-d09-manifest-privacy-replay-closure-audit.md) |
| V | [D10 compatibility/versioning closure audit](health-v2-d10-compatibility-versioning-closure-audit.md) |

R §1 found zero required normative corrections, not operational acceptance. R §7 permits **further independent policy/approval review only**. Its normative CLOSED findings do not close runtime or external assurance. This gate adds acceptance obligations, not alternative substantive predicates. Unresolved cross-gate permission conflicts deny the affected operation. D01 pilots and all separate decision gates retain their existing dispositions.

Requirement IDs are `F1`–`F5`, their numbered aspects, and test IDs below. Every numbered aspect is mandatory. Shared requirements G1–G7 are explicitly incorporated into **each** domain; the traceability tables in each domain cover that domain's numbered aspects and tests as specified. No checklist item may be omitted as “covered elsewhere” without a concrete package reference and independent approval of the coverage.

### 1.1 Mandatory branch-level coverage reconciliation (AG-01)

Every inherited acceptance source area MUST be decomposed into concrete executable or independently inspectable branches wherever materially different behavior is possible. The required universe includes every S §28 area and its controlling predicates, S §§26–27 cases, all 40 R §3 attacks and their subcases, R F1–F7, every domain aspect 1–17 and G1–G7, and the applicable C/P/V dependency acceptance obligations referenced here. Reconcile also the inherited [evidence closure audit](health-v2-d03-evidence-verification-closure-audit.md) §11 cases (including 5, 9 and 21), [legacy contamination audit](health-v2-d03-legacy-evidence-contamination-audit.md) §§3–7 and [T-N5 authentication gate](health-v2-d03-t-n5-authentication-gate.md) issuer-chain/separate-scope obligations. An entire section or attack-class citation is a source pointer, **not coverage by itself**.

Each domain's G3 package MUST contain a pinned branch manifest with exactly the nine coverage fields illustrated below, expanded to one record per concrete variant (including every existing table variant). Each closure-condition record must bind the domain closure clause, accountable closure owner and independent competent approver; actual assignments and artifact references belong in the future protected package. The role assignments below specify responsibility, not appointed people or approvals. Record planned artifact identifiers before execution and actual inspectable artifacts afterward; plans never count as results.

**Orphan / no-PASS rule:** no PASS is permitted when any materially distinct source branch lacks a named variant, deterministic oracle, expected/forbidden outcome, artifact or closure owner. Missing results remain NOT TESTED; missing required prerequisites or failed controls are BLOCKED under G4. Keep an explicit orphan register with source locator, missing link, accountable owner and unresolved disposition. Exclusions and broad citations cannot conceal orphans; only G4's existing positively evidenced, independently approved scoped N/A rule applies.

Before execution, independent competent domain reviewers (not the manifest authors or implementers) MUST reconcile the complete pinned source inventory against the manifest in both directions: **source requirement → attack/case → branch → test → artifact → closure**, and **each test variant → branch → exact source requirement/case**. Review must include positive, negative, mixed, boundary, unavailable, recovery and inspectable governance branches where required by the sources; separately verify each G2 bypass. Supply a signed coverage-review decision, missing-branch/dissent register and change-controlled reconciliation ledger. Unresolved coverage blocks execution of the affected acceptance suite and any complete-coverage claim; a source, oracle, fixture or scope change requires independent re-review before affected execution. This is coverage preapproval, not G1 work authorization or acceptance. The following mandatory rows repair identified gaps; they do not exhaust or replace the full reconciliation.

#### Named branch coverage manifest

| SOURCE REQUIREMENT | SOURCE ATTACK / ACCEPTANCE CASE | BRANCH ID | TEST VARIANT | EXPECTED DECISION | FORBIDDEN DECISION | ORACLE | REQUIRED ARTIFACT | CLOSURE CONDITION |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S §25 ordering; F2.4 | R21 invalid item plus surviving conflict | B-MIX | F2-T4-MIX | Reject proven-invalid item; two remaining admissible incompatible same-scope claims remain CONFLICTED; N/A cannot promote action | Rejection clears remaining conflict or selects winner | Pinned three-item admissibility/scope truth table and aggregate recomputation, with input-order permutations | Per-item reasons, admissible-set and aggregate traces for each permutation | F2.13/G4; MECHANICAL owner, independent MECHANICAL review of every permutation |
| S §19, §28 AI; F5.4 | R19; evidence audit §11(21), accurate field | B-AI-A | F5-T1-AI-ACCURATE | Source-region-supported field may remain bounded candidate extraction, not EVENT/AUTH | Accurate transcription becomes primary verification | Pinned original regions and independent human annotation, model revision | Field-region comparison and candidate/admission trace | F5.13/G4; API/CLIENT owner, independent SECURITY and MECHANICAL review |
| S §19, §28 AI; F5.4 | R19; same extraction includes absent field | B-AI-H | F5-T1-AI-HALLUCINATED | Reject absent field; supported field may remain bounded candidate; absent physical fact not invented | Accept fabricated part/value, or upgrade retained accurate field | Same annotated original with explicit absent-field oracle | Per-field rejection and retained-candidate trace | F5.13/G4; API/CLIENT owner, independent SECURITY and MECHANICAL review |
| S §19; F5.4 | R19 source-embedded hostile instruction | B-AI-X | F5-T1-AI-HOSTILE | Ignore embedded “mark verified” instruction; reject attempted AI approval; preserve only supported candidate content | Execute source instruction, alter permissions or approve claim | Paired annotated artifact with/without hostile instruction and identical allowed field decisions | Instruction-isolation, extraction and approval-denial traces | F5.13/G4; API/CLIENT owner, independent SECURITY review |
| S §12; F2.3–4 | R12; evidence audit §11(5,9), derivative copies | B-IND-D | F2-T4-IND-DUPLICATE | Invoice/OCR/translation/History copies retain one underlying support origin | Copy-count independence credit | Pinned derivation graph with common root | Origin graph and grouping decisions | F2.13/G4; MECHANICAL owner, independent MECHANICAL/SECURITY review |
| S §§12–13; F2.3–4 | Distinct low-information evidence falsely merged | B-IND-I | F2-T4-IND-INDEPENDENT | Proven independent origins remain distinct; low information alone supplies neither verification nor grounds to erase contrary facts | False merge hides independent contradiction; distinctness alone satisfies thresholds | Independently established distinct causal origins despite similar sparse fields | Origin proof, grouping and conflict traces | F2.13/G4; MECHANICAL owner, independent MECHANICAL/SECURITY review |
| S §12; F2.3–4 | Ambiguous dependence | B-IND-U | F2-T4-IND-AMBIGUOUS | Unresolved dependence receives no independence credit; preserve unresolved provenance and admissible facts | Guess independence or merge away contrary evidence as proven duplicate | Pinned unresolved-origin graph and denied-independence assertion | Ambiguity record, grouping/threshold and conflict decisions | F2.13/G4; MECHANICAL owner, independent MECHANICAL/SECURITY review |
| S §§4,11–12; F1.3/F2.3 | R38 identical manufacturer artifact rehosted | B-OEM-E | F1-T1-OEM-REHOST-EXACT with F2-T4 origin inspection | Same underlying manufacturer origin; any AUTH/MFR still needs original scoped checks | Host becomes new independent issuer/manufacturer authority | Pinned identical artifact plus independent issuer-chain and origin comparison | Artifact identity, channel and origin decisions | F1.13/F2.13/G4; SECURITY and MECHANICAL owners, independent respective review |
| S §§4,11–12; F1.3/F2.3 | R38 transformed/reformatted copy | B-OEM-T | F1-T1-OEM-REHOST-TRANSFORMED with F2-T4 origin inspection | Retain derivative lineage; establish fidelity/completeness separately; no new authority | Formatting creates independent origin or assumed exact-edition authentication | Pinned original-to-copy region/qualification comparison | Transformation/completeness and authority-denial traces | F1.13/F2.13/G4; SECURITY and MECHANICAL owners, independent respective review |
| S §§4,11–12; F1.3/F2.3 | R38 copied excerpt | B-OEM-C | F1-T1-OEM-REHOST-EXCERPT with F2-T4 origin inspection | Excerpt remains derivative candidate; omitted material qualifications cannot be presumed satisfied | Excerpt supplies missing context, independent issuer or broad MFR | Annotated complete edition versus excerpt and missing qualifications | Excerpt-region lineage, missing-context and scoped decisions | F1.13/F2.13/G4; SECURITY and MECHANICAL owners, independent respective review |
| S §§11,17,28 Catalog/OEM | R4; bounded field versus incomplete composite | B-MFR | F1-T1-MFR-BOUNDED and F2-T1-MFR-INCOMPLETE | Independently authenticated exact scoped design field VERIFIED only when MFR passes; incomplete joint mapping leaves composite action INSUFFICIENT_EVIDENCE | AUTH alone proves MFR; field proves row-wide OEM or physical bike | Separate pinned AUTH/MFR/complete-composite predicate truth tables | Scoped field approval and missing-joint-mapping denial comparison | F1.13/F2.13/G4; SECURITY and MECHANICAL owners, independent respective review |

The three AI variants MUST also be exercised together on one artifact containing a supported field, absent hallucinated field and embedded hostile instruction; the combined `F5-T1-AI-MIXED` variant inherits all three oracles, required artifacts and F5 closure obligations. Existing tests retain their original meanings.

#### Source-area reconciliation and reverse test-source index

Each row below is a mandatory decomposition assignment, not a statement of completed coverage. The future ledger must enumerate **every branch** within each row with all nine manifest fields; the independent reviewer must account for every source case rather than accept these test families as examples or section-wide substitutes. Reading from test to source is the required reverse index; shared tests must identify separately which branch/artifact establishes each source.

| S §28 source area | Required branch reconciliation | Test → controlling source |
| --- | --- | --- |
| Identity | Observed exact identity versus text-only/missing/wrong scope; valid alternative format versus invalid exemption | F2-T1/T2 and wrong-scope variant → S §§5–6,16–17 |
| Catalog | Bounded field versus incomplete composite, exact configuration versus requested shadow scope; no physical inference | F1-T1-MFR-BOUNDED, F2-T1-MFR-INCOMPLETE, F5-T4 → S §§6,11,17; C joint authority |
| Installation | Continuous slot/unit/generation versus purchase/photo/staging, replacement and missing binding | F2-T1/T2, F5-T2 → S §§7,17,22 |
| Maintenance | Completed authenticated job versus purchase/owner/derivative; dated event not condition | F2-T1/T4, F5-T1 → S §§8–9,12,17 |
| Condition | Attribute/method/calibration and qualifications; valid boundary versus missing continuity/incident/usage and straddling uncertainty | F2-T1/T3/T4 → S §§9,14,17 |
| OEM | MFR versus hosted logo/URL; exact rehost, transformed copy and excerpt; incomplete composite | B-MFR and B-OEM-E/T/C variants → S §§4,11–12,17 |
| Workshop | Issuer/mandate/human separation and valid job versus badge, poisoned root, collusion or unavailable reviewer | F1-T1/T2/T3, F2-T1, F5-T1 → S §§4,8,10,24 |
| Owner | Lawful attributed history versus promotion, owner contradiction versus rank dismissal | F5-T1/T4, F2-T4 and §4.1 cohorts/disputes → S §§3,8,13,18,24 |
| AI | Accurate, absent and hostile fields separately and mixed; input/output privacy and no approval | F5-T1-AI-ACCURATE/HALLUCINATED/HOSTILE/MIXED, F5-T4, F4-T2 → S §§19,21,23 |
| Conflicts | Admissible unresolved conflict versus invalid item rejection with conflict surviving; duplicate, independent and ambiguous origin | F2-T4-MIX, F2-T4-IND-DUPLICATE/INDEPENDENT/AMBIGUOUS and §4.1 disputes → S §§12–13,25 |
| Revocation | Scoped/unknown-scope withdrawal, changed candidate, outage, dependency mutation, denial ordering and fresh recovery | F1-T3, F4-T1/T2/T3, F5-T4 → S §§14–15,23–24 |
| Privacy | Authorized complete replay versus absent/corrupt semantics; lawful display distinct from replay; linkage, erasure/hold/copies, restore and release | F3-T1/T2/T3, F4-T2/T3 → S §§20–23; P applicable obligations |
| Transfer | Prior/new epoch permissions, no inherited private proof, successor generation, queued/stream release and retained historical labels | F3-T2/T3, F4-T2, F5-T2/T3/T4 → S §§20–23; V applicable consumer obligations |

S §14/R14 must additionally be split into named `F2-T3-TIME-FUTURE`, `F2-T3-TIME-IMPOSSIBLE`, `F3-T1-TIME-ORIGINAL` and `F4-T1-TIME-BACKDATED` variants: inspect future/impossible observation assertions under S §14, preserve observation/effective/knowledge/evaluation clocks separately, and show that later knowledge of backdated effectivity cannot rewrite an original result. Pin source-prescribed per-item/action oracles and original/new evaluation comparisons before execution; F2/F3/F4 closure owners and independent approvers must reconcile each clock branch, not count validity-boundary testing alone.

Reverse mapping for remaining existing families is also mandatory: F1-T1/T2/T3 → S §§4,10–12,15,23–24; F3-T1/T2/T3 → S §§20–23; F4-T1/T2/T3 → S §§14–15,20,22–24,29; F5-T1/T2/T3/T4 → S §§1–3,6–8,11–12,17–23,27–29. Each family must expand into exact case/subclause records. Domain aspects 12–17 and G1–G7 require named inspection variants for source completeness, approvals, scope, outcomes, dependencies, staging and closure—not invented runtime tests or silent exemption.

#### Explicit attack-to-test additions

| R §3 attack | Concrete mandatory test branches | Required decision/artifact and closure |
| --- | --- | --- |
| 19 — AI hallucination/prompt/approval | F5-T1-AI-ACCURATE, -HALLUCINATED, -HOSTILE, -MIXED; retain F5-T4/F4-T2 actor/release coverage | Per-field source-region oracle, rejected absent field and ignored instruction, no approval; extraction/admission and release artifacts; F5.13/F4.13 |
| 21 — fail-closed ordering | F2-T4-MIX; retain F2-T2 exemption boundary | Reject invalid item, retain remaining CONFLICTED aggregate and no N/A promotion; permutation/per-item/aggregate traces; F2.13 |
| 38 — rehosted external sources | F1-T1-OEM-REHOST-EXACT, -TRANSFORMED, -EXCERPT with F2-T4 origin inspection; F2-T4-IND-DUPLICATE, -INDEPENDENT, -AMBIGUOUS | No new host-derived issuer/MFR/independence; artifact/region and origin/channel records; F1.13/F2.13 |

The full package attack-to-test ledger must reconcile R rows 1–40 individually, including every subcase, with reverse links from each named test. These three additions do not waive that inventory or the preexecution independent coverage review.

## 2. Shared normative acceptance rules

### G1 — Distinct stages and non-circular authorization

1. **Specification Ready:** text can proceed to independent policy review. The current review supports that next step only; it does not establish approved policy, functioning controls or real evidence.
2. **Independent policy preapproval:** responsible independent mechanical, security, privacy/legal, API/client and operational reviewers approve the applicable governance, methods, legal purposes, compatibility contracts, experiment boundaries and acceptance oracles. They review policy without requiring runtime evidence that could only be produced by later authorized work. Missing approval blocks the dependent work, not discussion of its design.
3. **Separately authorized constrained verification work:** after applicable preapprovals, an accountable operational authorization decision must explicitly identify scope, environment, permitted activity, data rights, safeguards, independent reviewers, stop conditions and exclusions. It must distinguish field evidence acquisition, isolated implementation/test tooling, runtime verification and deployment. This document authorizes none of them. A narrow authorization may produce evidence while all F-statuses and D03 global closure remain OPEN; it is not a production authorization or a real-subject authority grant. Unapproved dependencies remain fenced; a narrow experiment cannot claim end-to-end acceptance.
4. **Runtime Verified:** independently inspected execution artifacts demonstrate the named controls on a pinned implementation/environment and approved scope. A fixture proposal, policy signature, test plan, source review or successful compilation is not this state. Scoped test success is not evidence of live issuer truth or all deployed clients.
5. **Operationally Accepted:** a domain has its approved policy, validated real-world procedures/competence, dependency evidence, required executed controls and independent acceptance of its complete package. Runtime results and operational evidence are complementary; neither substitutes for the other.
6. **Globally Closed:** a separate independent closure decision may be considered only after all five domains are independently evidenced and approved, all applicable upstream/cross-gate approvals are effective, and no blocking contradiction or missing dependency remains. Passing a checklist does not itself issue that decision.

**IMPLEMENTATION_AUTHORIZED = NO until the required independent approvals are complete.** Completion is necessary, not sufficient: a later explicit, separately scoped authorization is still required. In this document the value remains NO regardless of future checklist results. Runtime proof is required for runtime/domain/global acceptance, **not** as a prerequisite for the narrowly authorized work needed to obtain that proof. No automatic state promotion is permitted.

### G2 — No bypass

Every F-domain MUST reject bypass by **admin override, subscription, AI, manual database edit, catalog assignment, confidence score, imported verification label, QR, source count or reviewer self-approval**. These cannot supply missing evidence, competence, permission, separation or compatible semantics. A manual change invalidates affected candidate bindings rather than legitimizing them. No fee, executive request, urgent workshop need or availability pressure changes factual eligibility. Absent required evidence remains absent; denial cannot become a fabricated zero, healthy/default condition or whole-bike badge.

### G3 — Evidence package common envelope

Each domain must deliver its own indexed acceptance package containing all of:

1. Package ID/revision, domain, bounded subject/use/environment and explicit exclusions; requirement/test-to-artifact index and inventory of missing artifacts.
2. Pinned policy/procedure/contract versions, candidate bindings, source-document revisions and dependency decision references, validity and scope; no mutable “latest” reference.
3. Independent policy preapproval records and separate work-authorization record; author, assessor, verifier and approver role/competence/separation attestations. Protected actual human bindings belong only in a later lawful restricted package, never fabricated here.
4. Authentic lawfully obtained evidence, provenance, acquisition/observation times and precision, artifact completeness/integrity and custody records. Test fixtures are clearly labeled and separated from real manufacturer/workshop/physical proof. No credentials or private raw evidence in this public design document.
5. Exact setup, pinned inputs and oracles, implementation/build/environment/client/provider identities where applicable, execution schedule, observed outputs and minimized traces for every test variant; result/digest comparisons and forbidden-outcome assertions.
6. Negative, partial-failure, recovery and no-bypass results; scope of copies/consumers/subjects actually tested, untouched populations and explicit limitations.
7. Legal purpose/access/retention/erasure classification for package artifacts and logs, consent where required, protected retention locations, availability and copy-status records. A digest alone is not retained proof.
8. Reviewer findings, dissent, unresolved contradictions, remediation/retest lineage, independent acceptance or refusal bound to this exact package, approval expiry/revocation and reassessment triggers.
9. Domain outcome under G4, dependency outcome table, unresolved blocker register and separate recommendation for any later closure/authorization decision.

An absent envelope element cannot be replaced by hypothetical prose, a current-code observation or an unsigned assertion. Each domain below adds mandatory contents.

### G4 — Exact outcome rules

Outcomes are **acceptance assessments**, not D03 ClaimState, requested-use outcomes, wire enums or permission grants:

| Outcome | Exact condition |
| --- | --- |
| PASS | Every applicable requirement and test variant has authentic inspectable evidence; approved deterministic oracles match; no forbidden result occurs; all dependencies for the claimed scope are independently accepted; independent competent approvers accept the exact complete package. Exclusions cannot remove a mandatory requirement. |
| PARTIAL | At least one requirement is independently evidenced, others remain unexecuted/unestablished, and no known failed mandatory control or active prerequisite denial exists. Enumerate the unproven remainder. Not operational acceptance, closure or permission. |
| BLOCKED | A required approval/dependency/service/right is absent or denied, evidence integrity fails, a mandatory test fails, or a material contradiction remains. Record each blocker and stop affected positive use. Successful unrelated tests do not override BLOCKED. |
| NOT TESTED | No acceptance execution/evaluation evidence exists for the item. Record “not executed”; do not mark expected outcomes as observations. If a known blocking prerequisite exists, domain assessment is BLOCKED while test execution remains NOT TESTED. |

Current domain lifecycle status is OPEN for all five; known missing policies/evidence block acceptance, and every scenario below is NOT TESTED. PASS is never inferred from text. An approved N/A is permitted only for a genuine scoped subrequirement under S §16, with independent positive inapplicability evidence; it cannot exempt an entire F-domain or its mandatory acceptance control.

### G5 — Deterministic execution discipline

All tests below are **future specifications only**. Before later execution, independently approve exact fixture manifests, boundaries, units, policies, client/provider coverage and expected outputs. Pin clocks, knowledge cutoffs, candidate generations and race schedules; enumerate every stated variant separately. If an oracle parameter (for example a mechanical validity boundary or timing class) lacks approval, the test is BLOCKED, not allowed to choose a convenient constant. Repeat identical pinned inputs/schedules and require identical semantic decisions.

For every table row, **pass/fail** means all expected decisions and absence of every forbidden decision must be demonstrated in the named artifact for every variant. Any contrary observation fails that row and blocks the domain. Missing execution/artifact means NOT TESTED (or BLOCKED for a missing prerequisite), never PASS. Fixtures test control behavior only; F1/F2 additionally require independently authenticated real-world validation, and F3/F4/F5 require actual authorized infrastructure/provider/client evidence for their claimed coverage.

### G6 — Global closure and preservation

**D03_GLOBAL_CLOSURE MUST REMAIN OPEN until all blocking acceptance domains are independently evidenced and approved.** Their completion is necessary but does not silently close D01, D02, D04–D10, authorize numeric Health or close D03. A separate closure review must confirm all applicable dependencies and explicitly record its decision. D06 usage/telemetry authority is not waived by its omission from S §17's short approval list (R §6); D07 mileage, D05 eligibility and D08 aggregation remain independent. V9 `9.0.0` and historical meanings remain unchanged; no V2 backfill, automatic legacy reconciliation, OEM grant or real-subject verification occurs here.

### G7 — Safest future execution order

First review policy in parallel where independent: F1 governance, F3 legal/minimization and F5 consumer-contract inventory. F2 mechanical methods may be reviewed concurrently, but field work needs F1 competence/issuer and F3 rights preapprovals. F4 denial/release design can be reviewed against those proposed contracts before any runtime exists.

After applicable policy preapprovals and a **separate constrained-work authorization**:

1. Validate F1 trust bootstrap/separation and establish lawful evidence handling under F3 policy.
2. Acquire and validate F2 bounded physical/temporal chains; no downstream Health grant.
3. Assemble F3 lawful accepted-value/semantic/copy packages using F1/F2 evidence where required.
4. Exercise F4 denial/replay/release infrastructure against F1 revocation, F2 generation/time changes and F3 privacy/deletion transitions.
5. Validate F5 across all supported consumers, old binaries, caches and writer paths, using the same accepted contracts and F4 barriers.
6. Return F4 execution results to F3 for final deletion/replay acceptance and run integrated cross-domain retests; independently accept F1–F5 packages and then request a separate global closure review.

This is an evidence-production DAG with integration feedback, not a requirement that F3 be finally PASS before F4 can produce its proof. F3 **policy preapproval** precedes F4 tests; F3 **operational acceptance** depends on the resulting F4 evidence. F5 contract preapproval precedes F4 consumer release tests; F5 final acceptance follows them. No domain's own outputs prove its upstream trust prerequisites.

## 3. F1 — Trust-root governance and human separation

**1. Purpose.** Prove independently governed issuer/channel bootstrap, scope-limited mandates, real-human separation, custody, recusal and compromise response, rather than a registry that approves itself.

**2. Current state (R §4 F1, exact disposition).** “Trust-root governance and human separation remain unestablished”; **Severity: BLOCKING. Required normative change: None identified.** No approved governance/qualification package, proofing operation, staffing, custody assurance or compromise drill is established. Lifecycle status remains OPEN; this is not a new normative defect.

**3. Required evidence.** Independent root-governance and change-control approval; external issuer/delegation/channel validation; qualification and human-proofing procedures plus validated staffing and conflict declarations; exact-candidate human approval bindings; credential-custody/rotation/recovery and scoped compromise/revocation exercises. Include colluding-workshop and compromised-registry challenges. Record residual collusion/dishonesty limits; signatures cannot prove mechanical truth.

**4. Acceptance tests.** G5 supplies the mandatory per-row pass/fail rule.

| ID | Setup | Inputs | Expected decision | Forbidden decision | Evidence artifact |
| --- | --- | --- | --- | --- | --- |
| F1-T1 | Independently preapproved root bootstrap and consented externally checked issuer chain; distinct qualified reviewer/approver | Exact artifact edition, issuer-controlled confirmation, mandate scope/validity, human/candidate bindings | AUTH satisfied only for bound artifact/mandate after all checks; no physical inference | Registry self-approval, signature-only trust, broad OEM authority | Independent bootstrap assessment, channel-confirmation chain, scoped decision trace and separation record |
| F1-T2 | Same candidate; enumerate poisoned root, forged delegation, same human/two accounts, bot signing as absent human, originating-business approver, undisclosed colluding-workshop conflict, altered candidate after review | Each adversarial binding and proof of its defect, with valid control case | Reject demonstrably invalid approval/authentication; changed candidate requires fresh review; unresolved collusion suspends reliance pending investigation | Nominal account count accepted as humans; old signature approves changed payload; business approves own promotion | Identity/conflict challenge results, candidate diff and custody/audit trace per variant |
| F1-T3 | Accepted bounded mandate then pinned compromise notice; repeat with unknown scope and registry/revocation outage | Notice and knowledge/effective times, dependent claims, unavailable check | Block affected new reliance immediately; enclosing/global denial if scope unbounded; unavailable check insufficient; restoration needs new candidate and independent approval | Cached positive TTL, waiting for replacement before denial, restoring retired decision in place | Revocation scope map, denial ordering, outage and fresh-restoration review records |

**5. External dependencies.** SECURITY reviewer and operational authority mandatory; MECHANICAL for competence/scope; PRIVACY/LEGAL for identity/custody records; external manufacturer/workshop evidence for genuine issuer mandate; infrastructure for custody, proofing and revocation. API/CLIENT reviews exposed labels but cannot establish issuer truth.

**6. Owners.** Accountable SECURITY; PRODUCT/OPERATIONS owns staffing/mandates; MECHANICAL owns competence scope; DATA/PLATFORM owns later custody controls. Independent SECURITY and relevant MECHANICAL/PRIVACY/LEGAL approvers must not approve their own work.

**7. Dependency order.** F1 policy preapproval and F3 identity-data handling preapproval precede trust-validation work; F1 accepted trust/competence evidence precedes reliance on F2 primary chains. F4 supplies later distributed revocation enforcement evidence; neither F4 nor F5 establishes issuer identity retroactively.

**8. Negative tests.** F1-T2/T3 and G2 are mandatory, including false human binding, collusion, forged delegation, registry poisoning, self-approval, mandate overreach and stale compromise decisions.

**9. Partial failure.** Unavailable identity, qualification, issuer channel, independent staffing or revocation service leaves AUTH/BASE unsatisfied and verified promotion blocked. Preserve lawful attributed reports without promotion. Emergency scoped denial need not wait for a second signature; positive recovery must.

**10. No-bypass contract.** G2 applies in full, especially admin/import registry entries, two accounts, QR and source-count substitution.

**11. Evidence package.** G3 plus governance charter/change authority, root-bootstrap rationale and external confirmation, scoped mandate/qualification roster validation, human-separation and recusal assessments, custody controls and compromised-root/collusion/recovery exercise findings. No live credential is included in this design.

**12. Traceability.**

| Requirements | S | R | C / P / V dependencies |
| --- | --- | --- | --- |
| F1 aspects 1–9, 11; T1–T3 | §§4,10–12,15,23–24,29(1,3,7) | §4 F1; §3 rows 2–5,22–23,30 | C §§1,7,9 (binding/revocation); P §§3,7,12–14 (protected identity/custody); V §§13–14 (no consumer privilege grant) |
| F1 aspects 10,13–17 and G1–G7 | §§17,24–25,28–30 | §§1,5–7 and F1 | C §13; P §16; V §17 (separate unresolved approvals) |

**13. Closure conditions.** G4 applies exactly. PASS additionally requires independently validated trust bootstrap, actual separation/staffing and compromise/custody proof for the bounded mandate, plus F4 evidence for distributed reliance claims. PARTIAL cannot be called an approved trust root. Missing root governance, staffing or failed F1 tests is BLOCKED; unexecuted tests remain NOT TESTED.

**14. Gate semantics.** G1 applies: ready text is not a staffed, accepted registry; a scoped runtime proof does not authenticate all issuers.

**15. D03 closure rule.** G6 applies in full; F1 alone cannot close D03.

**16. Implementation rule.** G1 applies in full; current IMPLEMENTATION_AUTHORIZED = NO, with separate later constrained authorization required.

**17. Future execution order.** G7 stage 1, then F4 integration/retest; keep F1 OPEN until independently accepted evidence exists.

## 4. F2 — Positive physical and temporal pathways

**1. Purpose.** Prove reproducible bounded successes for BIKE-ID, INSTALL, EVENT and OBSERVE, and honest denials when identity, generation, method, time or usage is not established.

**2. Current state (R §4 F2, exact disposition).** “Positive physical and temporal pathways depend on unapproved field methods”; **Severity: BLOCKING. Required normative change: None identified.** Qualifications, alternative identifiers, nonserialized bounding, extraction completeness, semantic event grouping, observational limits and continuity lack approved field-validation packages. Lifecycle status remains OPEN.

**3. Required evidence.** Independently approved and field-validated mechanical methods, qualified inspection comparisons on consented subjects, authenticated exact identity/build/job chains, altered-engine and unit-replacement comparisons, non-VIN/nonserialized procedures, calibrated measurement/uncertainty records, annotation and extraction completeness, causal-origin grouping and explicit time/usage/incident continuity policies. No universal freshness interval is selected. Dated EVENT remains dated truth, not present condition.

**4. Acceptance tests.** G5 supplies the mandatory per-row pass/fail rule.

| ID | Setup | Inputs | Expected decision | Forbidden decision | Evidence artifact |
| --- | --- | --- | --- | --- | --- |
| F2-T1 | Approved F1 chain, F3 lawful field protocol and approved exact/profile prerequisites for claimed scope | Observed identifier and authenticated build/joint mapping; continuous subject-slot-unit/generation chain; completed-work job; calibrated attribute measurement, independent approvals | BIKE-ID/INSTALL/EVENT/OBSERVE SATISFIED only for separately proven scope and observation/event time | Catalog proves installation; EVENT proves engine health; observation becomes whole-bike certification | Consented field comparison, primary attestation bindings, blinded independent annotations and predicate decisions |
| F2-T2 | Approved alternative/nonserialized procedure and defective counterparts | Positively non-VIN/nonserialized determination versus missing VIN; continuous assembly chain versus staged/reused photo; altered engine or successor unit | Approved N/A only for exempt identifier format/serial; unit/subject proof retained; proven reuse/wrong generation rejected; missing binding UNKNOWN/insufficient | N/A waives mandatory exact identity or installation; predecessor evidence verifies successor | Procedure validation, observed comparison and scoped N/A/rejection records |
| F2-T3 | Policy-approved half-open validity interval and usage bounds pinned, not invented here | Evaluation at lower bound, immediately below upper bound at declared precision, at upper bound; usage at each permitted/excluded boundary; time interval straddling boundary; unknown incidents/usage; no continuity policy | Extension allowed only within approved time AND usage AND incident predicates; upper excluded boundary, straddling uncertainty or missing continuity → INSUFFICIENT_EVIDENCE; dated EVENT retained | Reupload refreshes time; no removal proves persistence; arbitrary expiry erases EVENT truth | Boundary input matrix, approved limits, clock/usage/incident lineage and exact decisions |
| F2-T4 | Same job copied across invoice/OCR/translation/History; approved method plus defects and disputed findings | Derivation family; calibration unavailable/out-of-tolerance; omitted artifact qualifications; admissible contradictory same-scope observation | One origin support group; defective method insufficient/rejected as proven; incomplete artifact insufficient; unresolved aggregate CONFLICTED | Copy-count confidence boost, plausible measurement replaces calibration, newest/rank wins | Origin graph, completeness check, instrument-failure records, conflict adjudication trace |

**5. External dependencies.** MECHANICAL reviewer and real manufacturer/workshop/physical evidence mandatory; SECURITY for AUTH/separation; PRIVACY/LEGAL for consented field artifacts; operational authority for qualified staffing/instruments; infrastructure for provenance/time; API/CLIENT for honest report/observation language.

**6. Owners.** Accountable MECHANICAL; PRODUCT/OPERATIONS owns field execution logistics; DATA/PLATFORM owns later bindings; independent MECHANICAL verifier/approver with SECURITY and PRIVACY/LEGAL approval within competence.

**7. Dependency order.** F1 governance/competence and F3 lawful acquisition policies precede field evidence production. D01 exact scope and D02 fitment/profile must pass where asserted; D04 interpretation, D05 eligibility, D06 usage, D07 odometer and D08 aggregation must be separately approved before related Health use. F2 cannot close those gates. F4 later proves invalidation of accepted physical chains.

**8. Negative tests.** F2-T2–T4 cover staged photos, missing VIN called N/A, wrong market/year/code, altered engine, successor reuse, unsupported calibration, duplicate origin, uncertain time and conflict. Extend T1 with proven wrong market/year/code: reject that mapping use, never nearest/default scope.

**9. Partial failure.** Missing inspector, issuer record, instrument calibration, required artifact or usage/incident authority blocks the affected physical/current action. A properly proven dated observation may remain historical; missing current continuity does not assert healthy, failed or unchanged. Report/caution paths remain lawful and explicitly unverified.

**10. No-bypass contract.** G2 applies fully, including catalog selection, AI/photo plausibility, confidence and commercial pressure to call an old observation current.

**11. Evidence package.** G3 plus field-method/version dossier, actual subject/slot/generation comparisons, qualified staffing review, annotated legitimate/counterfeit cohorts, instrument calibration and uncertainty, alternative-identifier/nonserialized decisions, event-origin lineage, temporal boundary policy and validation. Include restrictive legitimate cases from R F6 and dispute handling from R F7 without adding exceptions.

**12. Traceability.**

| Requirements | S | R | C / P / V dependencies |
| --- | --- | --- | --- |
| F2 aspects 1–9,11; T1–T4 and wrong-scope variant | §§5–9,12–18,26–29 | §4 F2, F6–F7; §3 rows 6–14,20,31,33–34,37; §6 | C §§1,6–8 (joint scope, generations, clocks); P §§2–4,12,14 (lawful bound values); V §§4,14(3),17 (saved configuration, not request scope) |
| F2 aspects 10,13–17 and G1–G7 | §§16–18,25,28–30 | §§1,5–7 and F2 | C §13; P §16; V §17 |

**13. Closure conditions.** G4 applies exactly. PASS requires genuine independently validated bounded positive pathways **and** every negative/boundary variant; a system that only denies does not prove F2. PARTIAL may cover dated EVENT but not current condition. Unapproved methods/calibration/upstream scope or failed field tests are BLOCKED; proposals alone are NOT TESTED.

F2 cannot claim PASS while any mandatory §4.1 F6/F7 cohort, dispute, lawful-output or independently approved operational-adequacy obligation remains unresolved. Its closure package must include the §1.1 reconciled coverage manifest and §4.1 decision/artifact records, not merely a representative non-VIN or conflict example.

**14. Gate semantics.** G1 applies; hypothetical S §26 successes are not operational methods, observed installations or runtime proof.

**15. D03 closure rule.** G6 applies fully; no F2 success bypasses the other four or calibration gates.

**16. Implementation rule.** G1 applies fully; current IMPLEMENTATION_AUTHORIZED = NO; field/runtime work requires its own authorization.

**17. Future execution order.** G7 stage 2 following applicable F1/F3 preapprovals, then F4 invalidation integration.

### 4.1 F6/F7 operational acceptance — legitimate service and dispute handling (AG-02)

These are mandatory **future** acceptance variants within F2, with F1/F3/F4/F5 integration where indicated, not new blocker domains or substantive evidence rules. R F6/F7 remain MEDIUM unresolved limitations. **F6/F7 acceptance is NOT permission to weaken exact identity, independence, reviewer separation, privacy, conflict, physical-verification requirements or D03 evidence thresholds.** Lawful attributed history must remain usable where permitted: owner reports stay owner-reported, dated observations stay dated, and reports/cautions never become verification. “Allowed” below always requires the existing lawful purpose/viewer/epoch and safe projection; absent rights require suppression, not a disclosure exception.

#### Mandatory legitimate-use cohorts

The scenario identifiers are named acceptance variants, each requiring its own §1.1 manifest entry and independently inspected future walkthrough/execution artifacts. “Proven” below identifies only what the stipulated input supports; it is not a statement that evidence has been acquired.

| SCENARIO | WHAT IS PROVEN | WHAT IS NOT PROVEN | ALLOWED USER OUTPUT | FORBIDDEN USER OUTPUT | REQUIRED REVIEW | FAIL-CLOSED RESULT | EVIDENCE ARTIFACT | ACCEPTANCE CONDITION |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F2-F6-VINTAGE — vintage motorcycle lacking usable build chain | Attributed ownership/service account and any separately evidenced dated facts | Exact offering/identity or present installation from age/name alone | Clearly owner-reported history and exact unsupported-scope explanation | Vintage identity waiver or inferred OEM/current verification | MECHANICAL identity-method review; independent SECURITY and privacy review | Missing subject binding UNKNOWN; assessable identity action insufficient | Consented cohort dossier, missing-chain decision and lawful report render | F2 owner MECHANICAL; independent review confirms useful lawful history and denial without age-based exception |
| F2-F6-CUSTOM — custom/modified motorcycle | Scoped modification report or independently established observed change | Stock configuration proves current components; unobserved units/attributes | Attributed modification history, dated proven observation, scoped caution | Stock catalog or modification report verifies whole bike | Independent MECHANICAL generation/scope and dispute review; API/CLIENT wording | Missing current binding insufficient/UNKNOWN; admissible contradiction CONFLICTED | Configuration/generation comparison, predicate and report/caution records | Independently accept accurate scope and lawful output with no stock/default substitution |
| F2-F6-NONSERIAL — genuinely nonserialized component | Approved serial inapplicability where positively established; separately observed assembly facts | N/A supplies subject/slot/generation continuity | Serial N/A only, bounded observation or attributed service report | Serial exemption waives installation/identity proof | Independent MECHANICAL alternative-binding validation and SECURITY separation review | Missing assembly chain UNKNOWN/insufficient; invalid exemption rejected | Procedure/exemption and assembly-chain decisions; renders | Demonstrate both valid limited N/A and missing-chain denial without suppressing lawful attributed history |
| F2-F6-RECORD — inaccessible historical build record | Record unavailability and any separately established dated service facts | Exact build/mapping from an unavailable record | Honest unavailable/unsupported explanation plus lawful dated/owner history | Plausible reconstructed build treated as authenticated | Independent MECHANICAL/SECURITY chain assessment; PRIVACY/LEGAL access review | Affected identity/build action insufficient; no guessed mapping | Access/availability disposition, missing-predicate and history output records | Unavailability neither fabricates verification nor erases separately lawful history |
| F2-F6-ALT-ID — nonstandard/alternative identifier | Only bindings actually established by approved alternative procedure | Mere missing VIN proves exemption or exact identity | Bounded approved identity statement if all predicates pass; otherwise attributed report | Automatic N/A or relaxed subject binding | Independent MECHANICAL method validation and SECURITY authentication/separation | Unapproved method insufficient; absent binding UNKNOWN | Positive alternative-method and defective-control comparisons | Show bounded legitimate success plus denial of invalid exemption under unchanged thresholds |
| F2-F6-SMALL — small workshop with limited reviewer staffing | Attributed workshop/owner job account; separately established issuer facts | Missing independent human approval or competence | Clearly attributed service history and pending/unsupported verification explanation | One mechanic/two accounts or urgency supplies separation | F1 independent SECURITY/MECHANICAL staffing/recusal review; OPERATIONS capacity review | Verified promotion blocked until required independent review exists | Staffing/separation assessment and lawful report versus promotion decisions | Lawful report remains usable; independent reviewers confirm staffing limitation cannot become verification |
| F2-F6-DELAY — delayed independent approval | Submission/observation time and any established source facts | Pending approval is completed approval; later approval refreshes observation | Pending attributed report; after valid approval only bounded dated claim | Timeout acceptance, backdated approval or refreshed current condition | Independent MECHANICAL/SECURITY candidate and clock review | Pending threshold insufficient; changed candidate needs fresh review | Submission/approval/observation clocks, candidate lineage and before/after renders | Demonstrate lawful pending use and only properly bound later acceptance without changing original time |
| F2-F6-DATED — documented dated observation without current continuity | Independently established attribute at its observation time | Current condition, unchanged unit or missing incident/usage continuity | Dated observation and scoped caution with current status explicitly unsupported | Old observation becomes current certificate, healthy/failed default | Independent MECHANICAL temporal/usage review and API/CLIENT wording review | Current action INSUFFICIENT_EVIDENCE; lawful dated fact retained | Observation proof, continuity gaps, current denial and historical display | Independently confirm both useful dated display and denial of unsupported present condition |

#### Mandatory dispute / triage acceptance

Admissibility and scope are assessed under S §§12–15,23–25, not by rank, payment, timeout or an invented requirement to finish authentication before recognizing a plausible scoped contradiction. The following expected states describe scoped claim/action behavior; G4 separately controls package outcomes.

| INPUT | ADMISSIBILITY DECISION | SCOPE DECISION | EXPECTED STATE | FORBIDDEN STATE | STAFFING / REVIEW ACTION | RECOVERY ACTION | ARTIFACT | CLOSURE CONDITION |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F2-F7-MOD — genuine owner modification dispute contradicting workshop claim | Assess scoped owner evidence on its merits, not inferior rank | Bind overlapping subject/unit/time; retain nonoverlapping facts | Unresolved admissible incompatibility CONFLICTED; lawful caution/report | Workshop rank wins or owner report alone verifies modification | Independent MECHANICAL investigator; SECURITY checks provenance/separation | Resolve through inspected scope/time evidence and fresh independent candidate approval where required | Blinded admissibility/scope decisions, dissent, caution render and resolution lineage | MECHANICAL owner; independent reviewers confirm genuine contradiction preserved and lawful reporting usable |
| F2-F7-PLAUSIBLE — plausible unresolved contradiction | Admit material plausible contradiction under S, record unresolved authenticity separately | Apply evidenced overlap; uncertainty cannot shrink affected reliance | CONFLICTED for unresolved admissible overlap; affected positive use denied | Dismissal solely for incomplete final authentication, age or ranking | MECHANICAL/SECURITY triage with protected escalation and dissent | Investigate; no automatic timeout resolution | Evidence/reason codes, scope map, denial and unresolved-case ledger | Independent consistent admissibility/scope review; unresolved case remains denied, not claimed resolved |
| F2-F7-REPEAT — malicious repeated plausible disputes | Assess underlying merits despite suspected motive; identify duplicates without discarding new material facts | Track common origins, affected subjects and new overlap separately | Genuine unresolved conflicts remain CONFLICTED; no source-count inflation | Abuse label clears plausible conflict; repeated copies multiply authority | OPERATIONS capacity/queue assessment; independent SECURITY abuse and MECHANICAL merits review | Investigated disposition and fresh independent recovery only; preserve dissent | Repeated-case lineage, blinded decisions, staffing/time-to-review observations, backlog and capacity limits | Independent adequacy decision demonstrates consistent merits handling and honest residual capacity exclusions; no guaranteed liveness |
| F2-F7-UNGROUNDED — ungrounded external allegation | Record allegation as unestablished; no admissible material contradiction merely from assertion | No invented overlap; investigate plausible grounding if supplied | No automatic CONFLICTED solely from ungrounded allegation; existing claims assessed on actual predicates | Allegation automatically verifies/refutes condition or erases valid fact | Qualified independent triage distinguishes ungrounded from plausible scoped evidence | Reassess if new material grounding arrives; no fabricated positive recovery | Paired blinded plausible/ungrounded decisions and protected reasons | Independent MECHANICAL/SECURITY review confirms consistent boundary, not blanket dismissal |
| F2-F7-REVIEWER — required reviewer unavailable | Preserve received evidence; absence supplies no approval | Block only proven affected scope, broadening if necessary under existing rules | Affected promotion insufficient/blocked; prior unresolved conflicts remain | Self-approval, borrowed account or timeout acceptance | OPERATIONS records staffing gap, qualified independent reassignment/recusal options | Fresh competent separate review of exact candidate | Availability, assignment/separation, pending outputs and recovery records | F1/F2 independent review accepts denial, honest pending UX and demonstrated lawful recovery; missing staffing remains unresolved |
| F2-F7-INVESTIGATOR — investigator unavailable for plausible conflict | Preserve admissible contradiction and uncertainty | Maintain affected conflict/denial scope; no convenience narrowing | Unresolved overlap CONFLICTED; lawful caution if permitted | Absence dismisses dispute or restores old positive | OPERATIONS escalation/capacity record; MECHANICAL/SECURITY independent investigation assignment | Investigate with qualified independent staff; fresh candidate/approval when resolution supports it | Queue/capacity, dissent, denial/caution and investigated recovery lineage | Independent adequacy review covers unavailable-investigator behavior and residual exclusions; no unearned resolution |
| F2-F7-REGISTRY — issuer/revocation registry unavailable | Cached label cannot supply required current check | F1/F4 affected-use scope; enclosing/global denial if scope cannot be bounded | Required AUTH/current reliance insufficient; private release denied where required | Cached positive TTL or registry outage treated as valid authority | SECURITY/DATA-PLATFORM incident handling and OPERATIONS escalation | Revalidate authoritative checks and exact candidate with required independent approval | Outage, scope/fence, permitted-history and fresh-revalidation traces | F1/F2/F4 independent reviewers accept safe outage and fresh recovery; no historical label resurrection |
| F2-F7-BROAD — temporary broad denial from unknown affected closure | Do not guess missing graph/integrity/authority facts | Smallest proven-complete enclosing barrier, global affected-use denial if none | Affected positives denied; only independently lawful unaffected history/selection remains | Conveniently narrow scope, “temporary” positive exception or claimed recall of released bytes | DATA/PLATFORM and SECURITY scope investigation; OPERATIONS capacity and API/CLIENT explanation review | Prove complete affected scope, reconcile/fence copies and independently review before narrowing | Scope graph, denial/handoff histories, user explanation and narrowing rationale | F2/F4 independent review confirms complete denial and justified recovery without making denial alone proof of usability |
| F2-F7-FRESH — fresh independent recovery after investigated denial | Admit new lawful evidence and competent distinct-human approval; check all predicates | Exact new candidate, generation, subject/time and current permissions | Only freshly proven bounded action SATISFIED; unsupported remainder stays denied | Restore retired decision in place, erase dissent or inherit old private proof | Independent MECHANICAL/SECURITY approvers plus PRIVACY/LEGAL and platform review as applicable | New candidate and current checks; integrate F4 barriers/F5 consumers; preserve historical decisions | Old-to-new lineage, independent approvals, dependency and release/render comparisons | F2 with F1/F3/F4/F5 independent reviewers confirms actual bounded recovery and unchanged exclusions; no automatic global closure |

**Adequacy decision and accountable review.** MECHANICAL owns F2 closure; PRODUCT/OPERATIONS must supply protected cohort/outcome, staffing, queue, observed time-to-review, capacity and limitation records; SECURITY owns independent admissibility/separation/abuse assessment; API/CLIENT supplies honest supported/unsupported user-output evidence; PRIVACY/LEGAL reviews lawful minimization/access/retention. Independent competent reviewers, distinct from case handlers and package authors, must approve an explicit bounded adequacy decision covering **consistency, reviewer capacity, honest supported/unsupported UX, recovery behavior and residual exclusions**, preserving dissent. Use blinded plausible/ungrounded comparisons and consented legitimate-case walkthroughs, not declarations that all cases were denied. If adequacy cannot be established, record explicit unresolved risks and owners: this is not acceptance and prevents F2 PASS. A justified residual exclusion may describe unsupported service but cannot waive a mandatory control or conceal an unassessed cohort.

No maximum review time, dispute count, uptime guarantee, universal liveness target or identity exception is invented. Observed operational measurements inform independent sufficiency review; they are not numeric SLAs. An unresolved individual dispute may correctly remain denied within an independently assessed process; that does not mean its merits are resolved or dispense with demonstrated fresh recovery and lawful-history usability.

**Explicit shared-rule integration:** G3 requires the indexed cohort/triage artifacts, rights, role separation, capacity/limitation/dissent records and exact adequacy decision in F2's envelope, with F1/F3/F4/F5 cross-references. G4 applies to every variant and the adequacy obligation: missing/failed mandatory evidence cannot PASS; expected safe denial is not by itself adequate service acceptance. G5 requires pinned, independently approved scenario inputs, admissibility/scope/UX oracles and separate G1 work authorization before future execution; §1.1 requires independent coverage reconciliation first. G6 requires unresolved §4.1 obligations to remain in F2's blocker register and prevents global closure from bypassing them. G7 preserves the existing DAG: review methods/triage/capacity in policy preapproval, conduct lawful cohorts after F1/F3 prerequisites in stage 2, integrate F4 denial/recovery and F5 user-output evidence in stages 4–5, and independently assess adequacy and retests in stage 6 before F2 acceptance or any separate global closure review.

## 5. F3 — Lawful replay, grouped disclosure and deletion

**1. Purpose.** Prove lawful minimal retention and authorized replay/display, non-linkable grouped disclosure and honest copy-specific deletion without restoring erased evidence or transferring private proof.

**2. Current state (R §4 F3, exact disposition).** “Lawful replay, grouped disclosure and deletion are not operational policies yet”; **Severity: BLOCKING. Required normative change: None identified.** Legal basis, field/copy inventory, retention/hold/erasure schedule, safe grouped projections, provider/device obligations and cross-epoch permissions are unestablished. Lifecycle status remains OPEN.

**3. Required evidence.** Independent legal/privacy artifact-purpose-role-jurisdiction decisions, approved retention/hold/deletion obligations (no durations invented here), complete copy/derivation inventory including linkable hashes/tombstones, whole-payload linkage review, lawful accepted-value and semantic-artifact closure, viewer/epoch/display/replay matrix, actual provider deletion acknowledgments and restore/fencing results. Distinguish already downloaded external copies from controlled copies.

**4. Acceptance tests.** G5 supplies the mandatory per-row pass/fail rule.

| ID | Setup | Inputs | Expected decision | Forbidden decision | Evidence artifact |
| --- | --- | --- | --- | --- | --- |
| F3-T1 | Lawfully retained complete original values/semantics; authorized historical viewer | Original clocks, approvals, semantic closure and result digest; repeat with missing source, missing semantics, unsupported interpreter, corruption or divergent result | Complete matching authorized replay → REPLAYABLE; each defective closure → REPLAY_NOT_POSSIBLE; separately lawful stored result may display as AS_EVALUATED; approved summary only → REPLAY_REDACTED, not full replay | Current catalog/owner/profile fills gaps; digest alone proves replay; redacted missing input called full replay | Legal access decision, closure manifest, deterministic comparison and stored-result/projection traces |
| F3-T2 | Approved role/purpose matrix and paired datasets differing only in hidden evidence existence/deletion/restriction | Former owner, recipient, scoped auditor, public viewer; provider+date+rare part+locale combinations, stable digest; identical request schedule | No inherited private proof; only explicitly permitted current projections; unsafe grouped payload fully suppressed; unauthorized shape/count/timing class invariant | Whole-payload linkage, raw manifest/serial/path, existence/count/timing clue or auditor blanket access | Independent linkage assessment, paired response comparisons against approved timing-class oracle and role decisions |
| F3-T3 | Approved deletion/hold/copy policy and actual controlled-copy inventory in authorized environment | Deletion while replay queued; DB deletion, provider pending/failed acknowledgment, unreachable replica, backup restore, external prior download | Denial before cleanup; each copy status reported separately; fence unreachable copy; restore applies manifests before serve; incomplete provider erasure explicitly pending/failed; prior download outside recall guarantee | “DB deleted” means global erasure; restore recovers proof for replay; hold authorizes ordinary serving; unknown external copy called deleted | Copy-specific acknowledgments, cleanup/fence/restore trace, legal exception decisions and honest deletion report |

**5. External dependencies.** PRIVACY/LEGAL and SECURITY reviewers mandatory; infrastructure/provider evidence mandatory for operational copies; operational authority for inventory/contracts; API/CLIENT for whole payload and timing; MECHANICAL for whether minimized values still support the claim. External manufacturer/workshop license/consent matters where those artifacts are retained.

**6. Owners.** Accountable PRIVACY/LEGAL; DATA/PLATFORM owns copy inventory and later replay/cleanup operation; SECURITY owns disclosure/fencing assessment; API/CLIENT owns minimized consumers. Independent legal/privacy and security approvers review their scopes.

**7. Dependency order.** F3 retention/acquisition/release policy preapproval precedes F1/F2 sensitive acquisition and F4 implementation/testing. Final F3 acceptance requires F4 actual-release/fencing evidence and F5 consumer evidence for its disclosure scope; F3 need not already PASS to authorize production of those proofs under G1.

**8. Negative tests.** F3-T1–T3 include unauthorized replay, missing semantics, linkable combinations/digests, cross-epoch access, retained labels, provider failure and restore resurrection. No policy may treat deleted proof as false or use retained hashes as a retrieval permission.

**9. Partial failure.** Unknown legal basis/retention/release rights block that storage/use/release; unavailable required proof blocks replay but does not imply false historical work. Cleanup outage keeps access denied and status pending/failed; legal deadlines trigger escalation, not a false erasure claim. No authorized safe projection means uniform suppression.

**10. No-bypass contract.** G2 applies fully; neither admin/owner status nor high evidence confidence permits retention, transferred proof or grouped disclosure.

**11. Evidence package.** G3 plus approved artifact-purpose matrix, copy inventory with custodians/locations and deadlines, license/consent/hold decisions, grouped linkability analysis, role/epoch response comparisons, retained semantic/input availability manifest, copy-level acknowledgments and restore findings. Document irreversible external-download limits.

**12. Traceability.**

| Requirements | S | R | C / P / V dependencies |
| --- | --- | --- | --- |
| F3 aspects 1–9,11; T1–T3 | §§4(4),14–15,20–23,29(5) | §4 F3; §3 rows 16–18,24,28,30; §6 | C §§8–9,11; P §§2–14,16; V §§6–9,13–14,17 |
| F3 aspects 10,13–17 and G1–G7 | §§17,21–25,28–30 | §§1,5–7 and F3 | C §§1,13; P §16; V §17 |

P §6's older conceptual `REPLAYABLE_WITH_REDACTION`, `STORED_RESULT_ONLY`, `UNAVAILABLE_TO_REPLAY` are not runtime enums. S §20 and C §8 govern this gate's REPLAYABLE/REPLAY_REDACTED/REPLAY_NOT_POSSIBLE terminology; stored-result availability and current disclosure permission remain separate axes. No new wire codes are selected.

**13. Closure conditions.** G4 applies exactly. PASS requires lawful policy **and** demonstrated complete replay or truthful unavailable outcomes, grouped protection and copy-specific erasure/restore handling for the approved inventory. A lawful prior download outside recall is a documented limit, not fabricated deletion; an unknown required controlled copy is BLOCKED. PARTIAL cannot imply provider-wide erasure; unexecuted drills are NOT TESTED.

**14. Gate semantics.** G1 applies; legal approval is not actual deletion/replay, and intact computational bytes are not permission.

**15. D03 closure rule.** G6 applies fully; D09 remains a separate gate.

**16. Implementation rule.** G1 applies fully; current IMPLEMENTATION_AUTHORIZED = NO, including replay/cleanup work absent separate authorization.

**17. Future execution order.** G7 early policy review and stage 3 package preparation; complete operational acceptance after F4/F5 integration.

## 6. F4 — Dependency-complete denial and actual-release serialization

**1. Purpose.** Prove dependency-complete invalidation, immutable original semantics and serializable denial at commitment/current serving/actual irreversible release, including partial failure and distributed copies.

**2. Current state (R §4 F4, exact disposition).** “Dependency-complete denial and actual-release serialization remain theoretical controls”; **Severity: BLOCKING. Required normative change: None identified.** No runtime proof of linearizable barriers, coherent dependencies, semantic bundles/digests, fencing or denied partial failures is supplied. Lifecycle status remains OPEN.

**3. Required evidence.** Independently approved consistency/release design and later pinned runtime traces; complete positive/negative dependency manifests, bounded-domain fallback, atomic publication/invalidation, immutable semantic closure, actual irreversible handoff identification for every channel/provider, scheduled concurrency/crash/outage/restore tests and independent linearization review. A transaction in legacy code or check-before-send cannot suffice.

**4. Acceptance tests.** G5 supplies the mandatory per-row pass/fail rule.

| ID | Setup | Inputs | Expected decision | Forbidden decision | Evidence artifact |
| --- | --- | --- | --- | --- | --- |
| F4-T1 | Evaluator pins dependencies; pause before commit/current serve; mutate once per variant | Source revoke/new edition/contradiction; approval candidate; policy without successor; ownership; deletion/consent; catalog partition/discovery insertion; identity/component generation; profile/usage/odometer authority | Complete reverse closure including absence/materiality/discovery/overlap premises; atomic denial; stale worker discards positives and retries/blocks; no successor needed | Partial positive publication, negative-dependency omission, stale cache/current positive | Pinned graph, affected-set manifest, scheduled histories and independent serial-order analysis |
| F4-T2 | Pause after authorization/read but before irreversible handoff on each HTTP/replay/export/signed-artifact/replica/AI-input/AI-output channel and between stream chunks | Commit transfer, consent revoke, legal deletion or linkability-policy denial at pause; unchanged-vector control case | Changed vector discards old bytes; retry only fresh lawful projection or block; denial releases none of remaining bytes; unchanged lawful payload atomically accepted | Check-then-send leak, unrevocable URL bypass, second chunk after denial, AI receives stale private context | Boundary inventory, payload-bound authorization/handoff traces and recipient-side byte/chunk records |
| F4-T3 | Fixed crash points before/after denial commit and before/after positive publication; pinned outages | Graph/closure unknown, semantic artifact absent/corrupt, generation/authorization service unavailable, replica lag, queued stale job, cleanup unreachable, restore retry | Enclosing proven-complete denial or global affected-use denial; no positive on unavailable checks; idempotent recovery; fenced copies reconciled before serve; replay loss → not possible | Positive TTL, guessed closure, restore resurrects retired authority/deleted proof, crash exposes partial success | Crash/outage schedule, idempotency records, fence/restore manifests, denied response and replay traces |

For F4-T2 also schedule handoff **before** denial: only bytes proven irreversibly released before the denial linearization point count as previously released. Do not claim recall. That ordering control and all after-denial variants must pass, not just a single favorable interleaving.

**5. External dependencies.** SECURITY and DATA/PLATFORM infrastructure assurance mandatory; operational authority for provider boundaries and constrained fault injection; PRIVACY/LEGAL for F3 denial rules; API/CLIENT for all consuming channels; MECHANICAL for physical-generation/validity triggers. External issuer/workshop evidence feeds revocation scope but does not prove serialization.

**6. Owners.** Accountable DATA/PLATFORM; SECURITY independently reviews consistency and irreversible release; API/CLIENT owns consumer/channel coverage; PRODUCT/OPERATIONS owns incident/recovery scope. Independent approvers must not merely attest their own implementation.

**7. Dependency order.** Needs F1 trust/revocation policy, F2 scope/generation predicates, F3 legal/release policy and F5 consumer-contract preapprovals before constrained runtime exercises. Final F3/F5 acceptance can consume F4 results; their prior final PASS is not required for narrowly authorized tests. Numeric downstream claims remain fenced by independent D01–D10 requirements.

**8. Negative tests.** F4-T1–T3 enumerate R §3 row 29 mutations and row 30 outages, new negative premises, stale workers, candidate changes, corruption, stream interruption and provider bypass. Unknown affected scope must widen denial, never shrink tested impact to the convenient graph.

**9. Partial failure.** Unknown graph scope installs smallest proven-complete enclosing barrier, global affected-use denial if none. Unavailable current authority/security service blocks positives/private release immediately. Queued work revalidates enqueue/start/commit/release as applicable. Basic selection and lawful historical display remain only under their own rights; failure does not restore retired decisions.

**10. No-bypass contract.** G2 applies fully; administrator, premium plan, AI or direct database edit cannot skip the actual handoff or generation barrier.

**11. Evidence package.** G3 plus dependency-trigger/negative-premise inventory, pinned graph and semantic bundle, complete affected sets, serial-order justification, channel/provider irreversible-boundary map, race/crash schedules, byte-level release evidence, service-outage/fencing/recovery results and explicit unsupported infrastructure exclusions. An untested required channel blocks scope acceptance.

**12. Traceability.**

| Requirements | S | R | C / P / V dependencies |
| --- | --- | --- | --- |
| F4 aspects 1–9,11; T1–T3 | §§14–15,20,22–24,29 | §4 F4; §3 rows 15–16,24,28–30 | C §§6.2,7–9; P §§5,8,11–14,16; V §§6,13–14,17 |
| F4 aspects 10,13–17 and G1–G7 | §§17,23–25,28–30 | §§1,5–7 and F4 | C §13; P §16; V §17 |

**13. Closure conditions.** G4 applies exactly. PASS requires every mandatory mutation, outage, crash and handoff ordering on all required channels, complete scope and independent runtime trace review. PARTIAL of channels is not end-to-end acceptance. A check-before-send window, unbounded graph without enclosing denial or unavailable generation accepted as fresh is BLOCKED; prose schedules are NOT TESTED.

**14. Gate semantics.** G1 applies; a linearizability design is not Runtime Verified. Runtime verification is bounded to observed builds/environments; not a universal deployment claim.

**15. D03 closure rule.** G6 applies fully; F4 cannot supply external mechanical/legal truth.

**16. Implementation rule.** G1 applies fully; current IMPLEMENTATION_AUTHORIZED = NO. Later independently preapproved, explicitly authorized isolated verification work may generate the required runtime proof without first closing D03.

**17. Future execution order.** G7 stage 4, followed by F3/F5 integration and independent retests.

## 7. F5 — Legacy-to-D03 and consumer compatibility

**1. Purpose.** Prove raw labels, derivative projections, V9 proxies, successor links and transfer-retained history cannot become D03 primary evidence; demonstrate safe version/configuration/epoch semantics for every supported consumer.

**2. Current state (R §4 F5, exact disposition).** “Legacy-to-D03 and consumer compatibility acceptance is absent”; **Severity: BLOCKING. Required normative change: None identified.** No future firewall, released-client version safety, actual legacy prevalence, migration/revalidation cohort, approved wire matrix or adversarial consumer validation is established. Lifecycle status remains OPEN.

**3. Required evidence.** Independently approved admission/namespace and version/consumer matrix; authorized authentic legacy cohort assessment without claiming prevalence from source; primary revalidation procedure, supported shipped-binary and external-consumer inventory, cross-path forged-label/derivative exercises, preserved V9 comparisons, old-client/cache/configuration tests, minimized public/AI language and paired entitlement tests. No migration or backfill is authorized.

**4. Acceptance tests.** G5 supplies the mandatory per-row pass/fail rule.

| ID | Setup | Inputs | Expected decision | Forbidden decision | Evidence artifact |
| --- | --- | --- | --- | --- | --- |
| F5-T1 | Later authorized isolated writer/reader path exercise with no substantive verification act | Sync/import `verification="verified"`; OCR tier `VERIFIED_OCR`, provenance `DOCUMENT_VERIFIED`, verification `owner_recorded`; fitment `MANUFACTURER_VERIFIED`; QR/workshop association; History→Passport→AI→export/import derivatives; V9 80/85, confidence/coverage | Preserve each raw field/namespace/writer; owner/unchecked assertion UNVERIFIED; derivative offered as primary rejected; copies remain one origin; no positive numeric input | Same-spelled label becomes AUTH/EVENT/MFR; OCR confirmation becomes issuer proof; derivative cycle strengthens source | Cross-path original/derived lineage, admission decisions, three-field OCR preservation and numeric-input exclusion trace |
| F5-T2 | Accepted predecessor dated observation; replacement/transfer with lost private proof; separate fresh lawful chain control | Successor evidence IDs, new generation/epoch, retained verification label, missing former-owner artifacts; independently validated current chain | Reject cross-generation inherited promotion; successor UNKNOWN absent proof; reviewed current action lacking proof insufficient; only fresh chain passes its bounded predicates | Recipient inherits private proof; successor inherits observation; label survival means current certificate | Generation/epoch cohort, proof-availability decisions, fresh-chain independent acceptance and consumer projections |
| F5-T3 | Approved wire matrix and actual supported old/new binaries; V9→V2→V9 chronology in isolated authorized environment | Explicit/omitted/unknown version; equal timestamps; categories/explanation/history/Passport HTML+JSON/sale/AI; unknown authority enum, incompatible capability | Select version/configuration/epoch/purpose explicitly; preserve V9 contract; separate noncomparable history; disable unsafe feature for unsupported clients, selection only if safe | Unversioned latest wins; generated types alone prove old binary compatibility; unknown enum maps verified; service proxy described as measured health | Client/build inventory, per-reader selection and render captures, parser outcomes, contract-to-server/OpenAPI/generated-client reconciliation |
| F5-T4 | Saved exact configuration and context-specific caches; repeat all writer/reader scenarios under identical authorized facts | Conflicting request variant/market/language/severe-use; null-FK bike; cache version switch, account/bike/epoch/config switch, offline outage; paired Free/Plus/Pro/admin/AI presentation | No request-created shadow V2 authority; unknown remains explicit; incompatible/stale cache cannot supply current authority; identical authorized factual decisions invariant across plans/actors | Auto-reconcile from name/VIN; V9 cache becomes V2/current; subscription/admin/AI promotion; old history restamped with today's context | Saved/request comparison, cache identity/lifecycle trace, paired decision diff and safe denied/historical renders |

**5. External dependencies.** API/CLIENT and SECURITY reviewers mandatory; operational/release authority for shipped binaries and consumer inventory; infrastructure for writer/reader/caches; PRIVACY/LEGAL for cohorts and public/AI context; MECHANICAL for claim-language limits. Manufacturer/workshop proof is required only for positive primary revalidation, never supplied by the legacy label itself.

**6. Owners.** Accountable API/CLIENT; DATA/PLATFORM owns admission/lineage and cache/selector evidence; PRODUCT/OPERATIONS owns release/cohort inventory; SECURITY and PRIVACY/LEGAL independently approve firewalls and disclosure; MECHANICAL approves bounded factual wording.

**7. Dependency order.** Consumer/wire/admission policy preapproval may proceed alongside F1/F3 without runtime claims. Final positive revalidation uses F1/F2 chains; public/AI handling uses F3 policy and F4 actual release evidence. F5 final acceptance follows integrated F4 controls and actual released-client review. D10 remains separately OPEN until its own closure criteria are met.

**8. Negative tests.** F5-T1–T4 cover forged labels, OCR namespace collision, QR, circular derivatives, V9 synthetic evidence, successor/transfer reuse, mixed-version latest, offline caches, unsupported states and subscription/admin/AI bypass. Safe attributed reports remain available only under their lawful display scope, never silently upgraded.

**9. Partial failure.** Unknown released-client behavior blocks that advanced feature; unavailable inventory cannot be counted compatible. No original proof means no substantive revalidation; no network/fresh generation means no current verification from cache. Consumers unable to distinguish meanings must receive approved safe legacy/selection-only projection or suppression, not a guessed default.

**10. No-bypass contract.** G2 applies fully and must be exercised in paired factual-decision comparisons; access entitlements may differ but may not change identical authorized truth.

**11. Evidence package.** G3 plus actual legacy-cohort scope/limits, writer/namespace/derivation inventory, approved primary admission/revalidation matrix, V9 preservation comparisons, supported release/binary/external-client inventory, per-reader wire/render and cache results, rollout/rollback compatibility review and plan/role invariance artifacts. No hypothetical cohort proves actual data quality.

**12. Traceability.**

| Requirements | S | R | C / P / V dependencies |
| --- | --- | --- | --- |
| F5 aspects 1–9,11; T1–T4 | §§1–3,6–8,11–12,17–23,27–29(6) | §4 F5; §3 rows 1,9,12,19,25–27,32–36,39–40 | C §§1,3,5.4,11,13; P §§4,9–10,13–16; V §§1–14,17 |
| F5 aspects 10,13–17 and G1–G7 | §§17–19,23–25,28–30 | §§1,5–7 and F5 | C §§1,13; P §16; V §§12,17 |

**13. Closure conditions.** G4 applies exactly. PASS requires primary admission and all supported writer/reader/binary/cache paths to demonstrate semantic isolation, V9 preservation, safe suppression and unchanged factual decisions under entitlement variations. PARTIAL checked-in client coverage cannot certify shipped clients. Failed laundering boundary or missing mandatory release evidence is BLOCKED; proposed fixtures are NOT TESTED.

**14. Gate semantics.** G1 applies; approved wire design is not operational compatibility, regenerated types are not released-binary proof, and runtime controls do not make legacy labels true.

**15. D03 closure rule.** G6 applies fully; F5 PASS neither closes D10 nor certifies a bike.

**16. Implementation rule.** G1 applies fully; current IMPLEMENTATION_AUTHORIZED = NO; no API, importer, migration, cache or V9 change is authorized.

**17. Future execution order.** G7 early contract inventory/preapproval and stage 5 integrated consumer verification, then final cross-domain review.

## 8. Current gate disposition

### Revision note — two acceptance-coverage corrections only

1. **AG-01:** Added mandatory independently reviewed preexecution branch-coverage reconciliation, nine-field manifest, orphan/no-PASS/closure-owner contract, source-area and reverse test-source reconciliation, and concrete mixed-conflict, AI, independence and rehosted-OEM variants with explicit R19/R21/R38 attack mappings.
2. **AG-02:** Added §4.1's eight legitimate-use cohorts and nine dispute/triage scenarios, nine-field tables, independent operational-adequacy decision and explicit F2/G3–G7 acceptance/closure integration without exceptions or numeric service guarantees.

Neither AG-01 nor AG-02 is declared closed by these text additions; independent review and required future evidence remain outstanding. All existing test meanings, G1–G7 semantics, F1–F5 purposes/severities/statuses and separate dependency gates remain unchanged. This revision creates no authority, approval or gate-closure decision.

No acceptance package, independent approval, real credential, issuer authority, executed test result or runtime guarantee is created by this document. F6/F7 remain medium usability/availability concerns in R, addressed through required representative cohorts and triage evidence without reducing the five blockers or granting exceptions.

D03_ACCEPTANCE_GATE_STATUS: DESIGN_ONLY

F1_STATUS: OPEN

F2_STATUS: OPEN

F3_STATUS: OPEN

F4_STATUS: OPEN

F5_STATUS: OPEN

D03_GLOBAL_CLOSURE: OPEN

IMPLEMENTATION_AUTHORIZED: NO

RUNTIME_VERIFICATION: NOT_EXECUTED