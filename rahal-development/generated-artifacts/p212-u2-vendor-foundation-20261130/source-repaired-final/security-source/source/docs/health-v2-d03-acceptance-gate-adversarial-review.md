# Health V2 — independent adversarial review of the D03 acceptance gate

## 1. Verdict, method and inspection limits

**DOCUMENT REVIEW ONLY. D03 remains OPEN; implementation is not authorized.**

The complete attached review brief and complete acceptance gate were read. This review attacks the adequacy of the gate's future acceptance obligations, not merely the absence of the implementation those obligations describe.

**Result:** 25/25 review questions, G1–G7, F1–F5 and all 40 attack classes in the preceding D03 review assessed. **Two new findings: one HIGH and one MEDIUM; two distinct normative corrections required in the acceptance gate.** There are **zero new BLOCKING or CRITICAL findings**. The original five BLOCKING operational findings remain OPEN and are not included in the new counts.

The gate is substantially fail-closed. No affirmative permission to bypass the substantive D03 predicates, infer legal approval, promote a fixture into external truth, or turn a checklist into production authorization was established. The defects concern **acceptance coverage**: a many-to-many citation can conceal untested decision semantics, and the asserted F6/F7 acceptance coverage lacks assessable operational criteria. These are not findings that the D03 specification itself needs weakening or amendment.

Classification used here:

- **P — prohibited:** the attack succeeds only by violating an existing mandatory rule. This is not a new normative loophole.
- **U — unestablished:** required external policy, staff, infrastructure or execution evidence is missing. Existing denial remains controlling.
- **A — acceptance gap:** the gate does not identify a sufficiently complete, assessable demonstration of a controlling obligation. A behavior can remain prohibited while its detection by the proposed acceptance suite is insufficient.
- **L — restrictive/availability limitation:** legitimate use may be denied; no unsafe exception follows.

“Covered” below means specified for future assessment, **not executed or proven**. “Artifact” means a required future artifact, not an artifact acquired during this review. A test plan, approval requirement, retained digest, inventory document or complete binder is not independently sufficient proof.

### Reference key and inspected dependencies

All paths are repository-relative. Section and test identifiers below are exact references; `A:nn` refers to the inspected acceptance gate's line numbering.

| Alias | Document and inspected relevance |
| --- | --- |
| A | `docs/health-v2-d03-acceptance-gate.md`, complete; G1–G7 and §§3–8. |
| S | `docs/health-v2-d03-verification-policy-specification.md`, complete; especially §§4–25, all §28 acceptance areas and §29 approvals. |
| R | `docs/health-v2-d03-verification-policy-adversarial-review.md`, complete attack matrix and F1–F7 findings, §§5–7 dispositions. |
| C | `docs/health-v2-d01-catalog-authority-specification-v2-2.md`; incorporation, §§3,5.4,6–9,11–13 and acceptance obligations. |
| CR | `docs/health-v2-d01-catalog-authority-specification-v2-2-adversarial-review.md`; review standard, relevant closure analysis and §11 disposition. Its normative closure is not external or runtime assurance. |
| P | `docs/health-v2-d09-manifest-privacy-replay-closure-audit.md`; §§2–16, especially copy inventory, lawful replay, disclosure and closure criteria. |
| V | `docs/health-v2-d10-compatibility-versioning-closure-audit.md`; §§1–17, especially per-consumer selection, shipped-client unknowns, §15 fixtures and §17 closure. |
| E | `docs/health-v2-d03-evidence-verification-closure-audit.md`; §§11–13 required fixtures and closure contract, with earlier current-state distinctions. |
| L | `docs/health-v2-d03-legacy-evidence-contamination-audit.md`; §§3–7 firewall, consumers, fixtures and unresolved closure. |
| N | `docs/health-v2-d03-t-n5-authentication-gate.md`; issuer-chain and final separate-scope dispositions. No external source was reacquired. |

Relevant D01 component/domain and catalog closure audits and D02, D04, D05, D06, D07 and D08 closure criteria were also inspected; exact paths and sections appear in §7. Inspection of these dependency documents is not an independent rerun of their production-code audits. No production-conformance assertion in this review depends on treating their source observations as runtime proof.

No runtime, test, simulation, external authentication, approval, workflow operation or implementation was performed. Only this review document is added; the target and all specifications remain unchanged.

## 2. New findings

### AG-01 — Citation coverage can substitute for explicit attack and decision coverage

- **ID:** AG-01
- **SEVERITY:** HIGH
- **LOCATION:** A §1 requirement identity (`A:19`), G3.1/G3.5–6, G4 PASS, G5; F2-T4, F5-T1; domain traceability tables (`A:124–127,172–175,219–222,270–273,318–321`). Controlling requirements: S §§12–14,19,23,25,28; R §3 rows 14,19,21,38; E §11 cases 5,9,21.
- **ATTACK:** Produce an indexed package mapping an entire S section or R attack class to one successful broad test. Map S §25 to F2-T4's unresolved-conflict case without exercising rejection of one invalid item while two remaining admissible claims still conflict. Map all of S §19/R row 19 to F5-T1's OCR-label non-promotion without testing a hallucinated extraction field or instructions embedded in the source document. Map source independence to repeated copies of one invoice without exercising ambiguous grouping or distinct low-information receipts falsely merged as one origin. All existing named table rows can have attractive artifacts, while these different branches have no explicit execution identity, oracle or branch-specific closure evidence.
- **WHY_IT_MATTERS:** Testing one negative example does not establish the decision algebra or every admission boundary. Incorrect aggregation can erase a genuine dispute; an accurately labeled derivative can still contain an ungrounded accepted field; an over-merging deduplicator can hide independent contrary evidence. The package may demonstrate the named examples yet miss precisely the fault that matters. This is acceptance theater rather than a newly permitted unsafe runtime result.
- **CURRENT_DEFENSE:** S explicitly prohibits these behaviors. A G2 forbids AI/source-count promotion; G3 requires a requirement/test-to-artifact index and missing-artifact inventory; G4 demands every applicable requirement; G5 requires all stated variants; F2.3 requires extraction completeness and causal grouping; F5.3 requires cross-path exercises. These are strong defenses and prevent calling a *known* omitted mandatory requirement PASS.
- **REMAINING_GAP:** The gate identifies mandatory aspects and table rows, but its source trace is many-to-many. It does not enumerate all inherited acceptance branches or require an independently reconciled, branch-level coverage manifest against S §28 and R's entire attack matrix. R row 21 and row 38 are absent from the domain traceability tables. Row 19 is cited but its hostile extraction/prompt variants have no named test. A future index can reproduce these broad mappings without identifying the omission. G3's index is necessary but is not itself evidence that the requirement universe is complete.
- **REQUIRED_NORMATIVE_CHANGE:** Require an independently reviewed coverage reconciliation from each mandatory source acceptance area and attack subcase to a concrete test variant, deterministic expected/forbidden outcomes, artifact and domain closure condition; reject orphan or merely section-level substitution. Explicitly cover mixed invalid/conflicting evidence ordering, accurate versus hallucinated/hostile extraction, and affirmative independence/ambiguous grouping rather than only duplicate counts. This is **one correction to acceptance completeness**, with multiple counterexamples, not four additional findings or a request to change S's semantics.
- **VERIFICATION_NEEDED:** Future independent review of the decomposed coverage manifest, followed only under separate authorization by corresponding execution. For the mixed-evidence case preserve the valid conflict after rejecting the invalid item; for extraction retain accurate candidate content but reject unsupported fields and ignore embedded commands; for grouping preserve genuinely independent facts and deny independence when dependence is unresolved. Include artifact-region bindings, per-item and aggregate decisions, origin graphs, protected audit lineage and independently approved oracles. This review supplies no execution result.

### AG-02 — F6/F7 are claimed as covered without an assessable triage and legitimate-use acceptance obligation

- **ID:** AG-02
- **SEVERITY:** MEDIUM
- **LOCATION:** A F2.11 (`A:168`), F2-T2/T4, F1.9, F4.9, F5.8–9 and §8 (`A:335`); R §4 F6/F7 and §3 rows 13,30–31,37,39.
- **ATTACK:** Include one non-VIN demonstration and one unresolved-conflict trace, then declare representative cohorts and dispute handling complete. Never examine an inaccessible build record, a one-mechanic workshop, delayed independent approval, repeated plausible malicious disputes, unavailable investigators or recovery after broad denial. Alternatively demonstrate that every hard case is denied and provide no evidence that lawful attributed reports/cautions remain usable. The package has “dispute handling” pages but no way to assess consistency, capacity, recovery or honest supported/unsupported explanations.
- **WHY_IT_MATTERS:** Correctly conservative denials can still make legitimate service unusable and create pressure for shadow exceptions. Repeated plausible disputes can consume all review capacity. The gate should not claim this burden is addressed merely because a conflict state can be generated.
- **CURRENT_DEFENSE:** A F2.11 expressly requires R F6/F7 cases; G3 requires limitations and dissent; F1/F4 partial-failure rules prohibit unsafe recovery; F5 preserves safe reports. R requires no automatic timeout/rank dismissal and does not establish a guaranteed liveness bound. Existing substantive protections must remain intact.
- **REMAINING_GAP:** Neither the cohort dimensions nor the required operational triage/recovery demonstration has a named acceptance variant or an approved sufficiency decision linked to closure. F2-T4 tests an unresolved aggregate, not the repeated-dispute/investigator-outage/recovery process. A §8 says “triage evidence” is required but does not define what that evidence must establish. This is not a demand that a safe denial be replaced by verified service.
- **REQUIRED_NORMATIVE_CHANGE:** Make F6/F7 an explicit operational acceptance subsection with mandatory cohort/triage scenarios, accountable reviewers, protected outcome/capacity/limitation records, lawful report/caution availability and an independently approved adequacy or explicit unresolved-risk disposition. Link that assessment to package acceptance. Do not invent a numerical service deadline, promise universal liveness, waive exact identity/separation, or auto-resolve plausible conflicts. This is **one correction** concerning usability/availability assurance, distinct from AG-01's substantive attack-branch completeness.
- **VERIFICATION_NEEDED:** Later consented vintage/custom/modified/nonserialized/inaccessible-record and small-workshop walkthroughs; delayed approval of dated observations; blinded plausible-versus-ungrounded disputes; repeat abuse, investigator outage and broad-denial recovery. Preserve dissent, demonstrate new-candidate recovery rather than resurrection, and record staffing/time-to-review and justified residual exclusions. None was conducted here.

### Findings not raised

The following would incorrectly duplicate the original operational blockers: “no approved registry exists,” “no field method is approved,” “legal durations are not selected,” “no linearizable gateway is implemented,” and “shipped binary coverage is unknown.” They remain F1–F5, not new acceptance-gate defects. Likewise, a malicious approver falsely signing a complete package violates the gate; signatures are not absolute real-world truth guarantees.

## 3. Complete coverage matrix

All 25 requested questions are addressed individually. References to AG-01/02 denote acceptance gaps, not successful normative bypasses.

| # | Question / attempted break | Finding and controlling reference |
| --- | --- | --- |
| 1 | G1: turn Specification Ready, policy approval or an experiment into operational/production acceptance | **P.** G1.1–6 and the paragraph at A:32 explicitly separate stages and require a later scoped authorization; no automatic promotion. “Until approvals complete” is qualified as necessary, not sufficient. |
| 2 | G2: direct and indirect bypasses | **P/A.** All ten listed bypasses are explicitly barred. Derived paths and altered bindings are also barred; enforcement coverage still needs AG-01 reconciliation. See the dedicated matrix below. |
| 3 | G3: incomplete or decorative evidence envelope | **P/A.** G3.1–9 explicitly require missing-artifact inventory, immutable versions, genuine evidence, dependencies, untouched populations, copy/legal status, dissent and expiry/revocation. Broad trace indexing can still conceal unenumerated test branches: AG-01. |
| 4 | G4: confuse PASS/PARTIAL/BLOCKED/NOT TESTED | **P.** Known failure, contradiction or missing prerequisite overrides unrelated success. Item execution and domain assessment are separate axes. PARTIAL explicitly confers no acceptance or permission. Worked combinations below. |
| 5 | G5: choose favorable oracle, clock, fixture, environment or client | **P/U.** Exact preapproved setup, boundaries, schedules and repeated semantic equality are mandatory. Unapproved timing/usage oracle is BLOCKED. G3 requires untested populations; this is not universal field validation. |
| 6 | G6: self-close a domain or all of Health V2 | **P.** Domain acceptance is independent; global closure needs a separate decision and effective cross-gate dependencies. F1–F5 completion cannot close D01/D02/D04–D10 or authorize numeric Health. |
| 7 | G7: circular production of evidence | **P/U.** Policy preapproval, evidence production and final acceptance are distinct nodes. F3/F5 preapproval precedes F4; F4 output then supports their final acceptance. F1 trust evidence precedes F2 reliance; F4 cannot manufacture its meaning. Detailed DAG in §7. |
| 8 | F1: registry approves itself; two accounts impersonate independent humans; unknown compromise scope | **P/U.** F1-T1 external bootstrap/issuer control; T2 same-human, bot, business/conflict and poisoned root; T3 enclosing/global denial. Real staffing and root legitimacy remain unestablished, not waived. |
| 9 | F2: paperwork presented as observation; ambiguous units/custom bikes; old event presented as current | **P/U/L.** F2.3/T1 require field comparison and separate predicates; T2 nonserialized/alternative chains; T3 time/usage/incident continuity. Custom-bike exclusion remains R F6, not permission to waive identity; AG-02 addresses its acceptance treatment. |
| 10 | F3: replay demands unlawful retention; metadata/shape/timing relinks identity; “external download” excuses leak | **P/U.** F3.3/T1–T3 and C §§8–9 cover lawful closure, hashes/tombstones, whole payload, paired disclosure and copy-specific proof. Only proven lawful prior irreversible release is outside recall. Unknown controlled copy blocks acceptance. |
| 11 | F4: tested HTTP path hides unfenced export/replay/replica/AI/signed file/stream/worker/cache | **P/U.** F4-T1/T2/T3, A:252 and F4.11/13 require every channel, ordering, stale worker and outage, with boundary/recipient evidence. A convenient single path cannot establish scoped complete coverage. |
| 12 | F5: unlisted consumer or old client promotes legacy text | **P/U.** F5.3/11 require supported shipped and external inventory; T1–T4 span writers, derivatives, selectors, renderers, cache and generated-contract reconciliation. Missing inventory is blocked, not compatible. |
| 13 | Requirement → source → test → artifact → closure | **A.** Domain aspects and all 17 named tests have broad provenance and package/closure homes, but not every inherited branch has a unique demonstration. §4 identifies actual and semantic orphans; AG-01. |
| 14 | Every R attack has negative execution/denial/artifact/closure coverage | **A.** Most have direct rows; R21 lacks the compound ordering test, R19 lacks extraction/injection variants, R38 lacks an explicit rehosted-OEM origin case. They remain prohibited. Full 40-row audit in §5. |
| 15 | Always-deny implementation passes | **P, with operational coverage limitation.** F1-T1, F2-T1/T2/T3, F3-T1, F4-T2 unchanged lawful control and F5-T2 fresh chain require bounded positive success. AG-02 concerns useful lawful reporting for excluded populations, not a global always-deny loophole. |
| 16 | Who approves, which competence, registry/provider/client inventory, sufficient coverage? | **U/A.** Owners and approver roles are assigned, actual qualified people/policies are not. G1/G4/G5 deny missing prerequisites; §9 lists evidence still needed. Operational triage sufficiency needs AG-02. |
| 17 | Narrow scope silently becomes universal | **P/U.** G3.1/2/5/6, G4 and F4.14 bind subject/use/environment/build and untouched populations. Markets, years, providers, clients and generations outside evidence cannot inherit acceptance. Exclusions cannot remove mandatory controls. |
| 18 | Human meanings of accepted/verified/satisfied/lawful/authenticated/complete/supported | **P/U.** G1, G4 preamble and S §§2–3,16–17,25 distinguish lifecycle, claim, action, permission and package outcomes. F5.14 rejects type generation as binary proof. Training/interpretation validation remains operational; AG-02 covers hard-case UX. |
| 19 | Requirement for legal approval becomes assumed legal approval | **P.** G3.7, F3.3/9/14 and §8 explicitly require actual rights and decisions. Unknown legal basis blocks storage/use/release. No retention period or jurisdictional conclusion is supplied. |
| 20 | Wording authorizes production implementation | **P.** G1.3/A:32 and every domain aspect 16 retain NO. Constrained tooling/field/runtime work needs a separate explicit authorization; deployment is a distinct scope. No authorization is issued here. |
| 21 | F6/F7 either disappear or produce unsafe exceptions | **A/L.** They are acknowledged and partially incorporated, not closed; AG-02 identifies insufficient assessment detail. Missing OEM identity, staffing or investigation cannot become N/A, timeout acceptance or premium precedence. |
| 22 | Drift against D01–D10 | **P/U.** §7 checks each separately. D06 is explicitly restored to the dependency list by G6. D09 replay names are intentionally distinguished, not new wire enums. No permissive substantive drift found. |
| 23 | Beautiful package proves only paperwork | **P/A/U.** G3/G5 require authentic execution and independent field/provider/client evidence. AG-01 shows how coarse mappings can overstate what the artifacts actually exercise. A signed binder alone fails. |
| 24 | All F1–F5 appear PASS but D03 must remain OPEN | **Yes, without a loophole:** valid narrow PASS packages lack global scope/dependency acceptance or separate closure decision. Stronger deceptive cases and their rejection points are in §8. |
| 25 | Missing sixth operational blocker domain | **No new domain established.** R's five BLOCKING findings map one-to-one to F1–F5. R F6/F7 remain MEDIUM operational limitations. AG-01/02 repair acceptance assurance within these domains, not a sixth substantive evidence authority. |

### G2 bypass completeness

| Bypass | Explicit prohibition and future demonstration | Residual assessment |
| --- | --- | --- |
| Admin override | G2; F5-T4 paired admin; F4.10 actual handoff | No authority override; a forged administrative act is rejected, not approval. |
| Subscription | G2; F5-T4; F5.10 paired factual decisions | Entitlements may differ; identical authorized facts may not. |
| AI | G2; F5-T1/T4; F4-T2 input/output | Promotion barred; hostile extraction branch coverage incomplete, AG-01. |
| Manual DB edit | G2 invalidates bindings; F1-T2 changed candidate; F4-T1 candidate/policy mutation | No unreviewed repair can make a candidate valid; a concrete manual-edit execution must appear in the G2 package index. |
| Catalog assignment | G2; F2-T1; F5-T4 | Saved exact configuration is a prerequisite, not installation proof. |
| Confidence score | G2; F5-T1 V9 confidence/coverage exclusion | No probability or coverage threshold supplies AUTH/OBSERVE. |
| Imported verification | G2; F5-T1 import/derivative path | Writer/namespace preserved; new external primary review needed. |
| QR | G2; F5-T1 | Workshop association is not a job attestation. |
| Source count | G2; F2-T4; F5-T1 | Duplicate origin cannot strengthen proof; ambiguous/false merges need AG-01. |
| Reviewer self-approval | G2; F1-T2 | Same human, bot and originating-business cases expressly covered. |

Indirect routes checked: export/reimport cycles, paid urgency, owner confirmation of AI, business aliases, restored retired decisions, successor IDs, retained transfer labels, cached older authority and generated types. None supplies missing substantive evidence under G2 plus the cited domain rules. A malicious direct DB write outside all future guards is an implementation-conformance threat, not a normative permission.

### G4 worked outcome combinations

| Hypothetical evidence combination | Required assessment |
| --- | --- |
| One required test passes, another fails | Domain BLOCKED; record both observations. |
| One passes, another unexecuted; all prerequisites accepted; no known failure | Domain PARTIAL; unexecuted item NOT TESTED; no permission. |
| No execution/evaluation and no known blocking prerequisite | Item/domain NOT TESTED. |
| No execution, but approval/dependency missing | Domain BLOCKED; tests NOT TESTED. This is the current situation. |
| All executed tests match, but dependency evidence is absent | BLOCKED, not PARTIAL or PASS. |
| Matching runs plus an unresolved contradictory result | BLOCKED; dissent cannot be discarded by rerunning only the convenient result. |
| Entire independent bounded scope established; another population untouched | PASS only for the explicit bounded scope if no mandatory control is excluded; untouched scope unaccepted. Global closure does not follow. |
| Expired/revoked approval on an otherwise complete package | Required effective approval absent: BLOCKED for new acceptance/reliance. Preserve the earlier historical assessment, not current permission. |
| One lawful replay works, erased cases truthfully cannot replay | Potential scoped PASS only after **all** F3-T1 variants and other obligations pass. F3.13's “or truthful unavailable” is not permission to omit the complete-replay control under G4/G5. |

## 4. Traceability matrix

### Mandatory requirement coverage and closure homes

For **each** F-domain all aspects 1–17 are mandatory under A §1. The matrix explicitly partitions that complete set: substantive 1–11; traceability 12; closure 13; staging/global/implementation/order 14–17. Requirements are not dropped because they are administrative rather than runnable assertions.

| Requirement set | Controlling source and prior finding | Dependency | Test / required artifact / closure |
| --- | --- | --- | --- |
| F1.1–11 | S §§4,10–12,15,23–24,29(1,3,7); R §4 F1 | C §§1,7,9; P §§3,7,12–14; V §§13–14 | F1-T1–T3; bootstrap/channel chain, real-human qualification/separation, custody/conflict and compromise records; F1.11 package and F1.13 + G4 closure. |
| F2.1–11 | S §§5–9,12–18,26–29; R §4 F2, F6/F7 | C §§1,6–8; D02 §24 closure; P §§2–4,12,14; V §§4,14(3),17 | F2-T1–T4 + F2.8 wrong-scope variant; consented comparison, annotations, calibrated method, N/A, origin and boundary artifacts; F2.11/13 + G4. AG-01/02 gaps below. |
| F3.1–11 | S §§4(4),14–15,20–23,29(5); R §4 F3 | C §§8–9,11; P §§2–14,16; V §§6–9,13–14,17 | F3-T1–T3; legal decision/closure manifest, paired response/linkage results and copy-specific acknowledgments/fence/restore records; F3.11/13 + G4. |
| F4.1–11 | S §§14–15,20,22–24,29; R §4 F4 | C §§6.2,7–9; P §§5,8,11–14,16; V §§6,13–14,17 | F4-T1–T3 and A:252 reverse ordering; graphs/affected sets, serial histories, payload/recipient traces, crash/restore/fence records; F4.11/13 + G4. |
| F5.1–11 | S §§1–3,6–8,11–12,17–23,27–29(6); R §4 F5 | C §§1,3,5.4,11,13; P §§4,9–10,13–16; V §§1–14,17 | F5-T1–T4; authentic legacy cohort, raw namespaces/lineage, fresh-chain proof, shipped-binary/parser/render/cache/entitlement comparisons; F5.11/13 + G4. |
| Each F*.12 | A §1/G3.1–2; S §§28–29; R §§3–6 | P §16; V §17; C §13 | Independent source/requirement/test/artifact index inspection, not a runtime test. Existing broad tables are present; AG-01 identifies missing branch resolution. |
| Each F*.13 | S §§17,24–25,28–30; R §§1,5–7 and respective F | C §13; P §16; V §17 | Exact scoped independent acceptance/refusal, effective dependency table, blocker register and complete artifacts under G3/G4. No test row substitutes for this decision. |
| Each F*.14–17 | S §§17,23–25,28–30; R §§1,5–7 | C §1/§13; P §16; V §17; separate D01–D10 decisions | G1 stage/authorization records, G6 closure review, G7 preapproval/evidence/integration ledger; acceptance only under G4. Never a automatic deployment transition. |
| G1 in every domain | S §30; R §7 | C §13; P §16; V §17 | Separate policy, work, execution, domain and global decision artifacts; F*.13–17. |
| G2 in every domain | S §§13,18–19,23–25; R rows 1–5,12,19,22,25,35 | C §1; V §§12–14 | Each bypass gets package-indexed challenge and paired control; F1-T2/F2-T4/F4-T1–T2/F5-T1,T4; no named standalone G2 suite is supplied. |
| G3 in every domain | S §§20–24,29; R F1–F5 | C §§8–9; P §§3,12–14; V §17 | All nine envelope elements independently inspected and pinned; missing element prevents PASS, G4. |
| G4 in every domain | S §§16–17,25,28–30; R §§1,5–7 | Cross-gate effective approvals | Acceptance assessment distinct from claim/action output; per-variant results and independent package decision, F*.13. |
| G5 in every domain | S §28 final paragraph; C §§7–9/§13; R F2–F5 | Approved mechanical/legal/client/provider oracles | Fixture/clock/build/schedule manifest, repeat comparisons and forbidden-outcome assertions for every named variant; G4 controls. |
| G6 in every domain | S §§17,29–30; R §6/§7 | All applicable D01–D10, including D06 | Separate global decision and dependency ledger; passing domain artifacts necessary but insufficient. |
| G7 in every domain | S §6/§29; R F1–F5 | F1 trust, F3 rights, F5 contracts before relevant work | Preapproval and work authorization lineage, F4→F3/F5 integration/retest records; F*.17 and global review. |

### Explicit orphan and granularity audit

An orphan here is a missing **concrete acceptance link**, not a claim that the source rule does not exist.

| Source obligation | Nearest A reference | Missing link / disposition |
| --- | --- | --- |
| S §25 invalid-item rejection followed by recomputation of remaining admissible conflict; R row 21 | F2-T4 conflict; F1-T2 invalid approval; S §25 broadly cited in aspect-closure rows | No combined invalid-plus-conflicting input variant, per-item/aggregate oracle or dedicated artifact. **Semantic test orphan, AG-01.** Row 21 not explicitly mapped in A. |
| S §19 accurate extraction versus hallucinated field and embedded prompt; S §28 AI row; R row 19; E §11(21) | F5-T1 OCR namespace and AI derivatives; F4-T2 AI release | Release/admission labels do not demonstrate extraction fidelity or resistance to embedded instructions. **Branch/artifact orphan, AG-01.** |
| S §12 distinct and unknown origins; R row 38; E §11(5,9) | F2-T4 same-job copies; F1-T1 issuer control; F5-T1 derivatives | Rehosted OEM copies and false merge of unrelated low-information records are not explicit variants. **Reverse-trace/branch gap, AG-01.** R38 absent from A tables. |
| S §14 future/impossible times and recorded knowledge distinct from backdated effectivity; R row 14 | F2-T3 bounds; F3-T1 original clocks; F4-T1 mutations | Broad coverage exists, but bounds alone do not demonstrate all four-clock precedence cases. Require explicit decomposition in AG-01 reconciliation; do not assert permission to rewrite history. |
| S §28 OEM/Catalog positive bounded MFR versus incomplete composite | F1-T1 AUTH/no broad OEM; F2-T1 exact prerequisites; F5-T1 fitment labels | AUTH is not MFR. Package must identify a separately authenticated bounded MFR demonstration and incomplete-composite denial, not merely cite F1-T1. **Granularity gap to resolve under AG-01**, not evidence of an OEM grant. |
| R F6/F7 operational cohorts/triage and A §8 claim | F2.11; F2-T2/T4 | No explicit triage/capacity/recovery adequacy artifact linked to closure. **AG-02.** |
| G3/G4 governance, role, scope and package requirements | Envelope plus every domain .5–7/.11–17 | Not runnable test orphans: these need independent documentary/external inspection and decisions. They cannot be falsely excused because there is no `T` ID. |
| All 17 existing F*-T* rows | A per-domain trace table, package .11, closure .13 | **No wholly source-less test or closure-less named test found.** Broad provenance is present; the opposite direction (source branch → actual variant) is deficient. |

S §28 has **13** acceptance areas: Identity, Catalog, Installation, Maintenance, Condition, OEM, Workshop, Owner, AI, Conflicts, Revocation, Privacy and Transfer. A's direct coverage is strongest for Identity/Installation/Maintenance/Condition/Workshop/Owner/Revocation/Privacy/Transfer. Catalog/OEM require explicit bounded-MFR versus composite decomposition; AI and compound conflict-ordering require AG-01. This is not a statement that the latter areas are entirely absent.

## 5. Attack-to-test matrix

This matrix audits **all 40 R §3 rows**, including ones A's trace tables omit. `1T2` abbreviates A **F1-T2**, etc. Every listed artifact is future-required. Domain `.13` plus G4/G5 supplies closure; an **A-gap cannot be credited as demonstrated coverage**.

| R row / attack | A test or acceptance reference | Expected denial / bounded behavior | Artifact and closure home |
| --- | --- | --- | --- |
| 1 Circular authority | 5T1, 2T1 | Derivative rejected as primary; upstream not proven by downstream | Original/derived lineage, predicate trace; F5.13/F2.13. |
| 2 Self-verification | 1T2 | Same human/business approval rejected | Identity/conflict/candidate records; F1.13. |
| 3 Poisoned issuer trust | 1T1/T2 | No signature-only/self-approved root | External bootstrap/control challenge; F1.13. |
| 4 Manufacturer overreach | 1T1, 2T1; S §11 | No broad OEM or physical inference from AUTH | Scoped mandate/field decisions; bounded MFR decomposition gap in §4, AG-01. |
| 5 QR/workshop badge | 5T1, 1T1 | Association never completed-work verification | Namespace/job admission trace; F5.13/F1.13. |
| 6 Text-only bike identity | 2T1/T2 | Missing binding insufficient; missing VIN not N/A | Observed chain and exemption record; F2.13. |
| 7 Wrong year/market/code | F2.8 extension of 2T1; 5T4 | Proven wrong scope rejected; no nearest/default | Scope comparison/rejection; F2.13/F5.13. |
| 8 Installation from purchase/photo | 2T1/T2/T3 | No physical or continued-current claim without chain | Field/counterfeit/continuity records; F2.13. |
| 9 Successor inheritance | 2T2, 5T2 | Predecessor proof cannot verify successor | Generation cohort and decisions; F2.13/F5.13. |
| 10 Purchased becomes performed | 2T1, 5T1 | EVENT only for proven completed work | Job-primary/derivative admission records; F2.13/F5.13. |
| 11 Event becomes condition | 2T1/T3, 5T3 | Dated event retained; current physical inference insufficient | Predicate/boundary and render records; F2.13/F5.13. |
| 12 Copies counted independent | 2T4, 5T1 | One origin; no positive count inflation | Origin/derivation graph; F2.13/F5.13; false/ambiguous merge branches AG-01. |
| 13 Rank resolves conflict | 2T4; G2 | Preserve CONFLICTED; no rank/latest winner | Conflict adjudication/dissent; F2.13; repeated-dispute process AG-02. |
| 14 Temporal substitution | 2T3, 3T1, 4T1 | No upload refresh, invented expiry or historical rewrite | Clock/usage lineage and original replay; F2/F3/F4.13; branch granularity AG-01. |
| 15 Revoked proof reused | 1T3, 4T1–T3, 5T4 | No cached/current positive or post-denial release | Revocation, handoff/fence/cache records; F1/F4/F5.13. |
| 16 Replay uses today's values | 3T1, 4T3 | Missing closure → NOT_POSSIBLE | Retained closure/digest/divergence; F3.13/F4.13. |
| 17 Grouped linkage | 3T2 | Unsafe full projection suppressed uniformly | Paired role/payload/timing/linkage assessment; F3.13. |
| 18 Transfer inherits proof | 3T2/T3, 5T2, 4T2 | No inherited private input or buffered bytes | Epoch/permission/release records; F3–F5.13. |
| 19 AI hallucination/prompt/approval | 5T1/T4, 4T2 partially | No AI promotion; hallucinated fields rejected; embedded commands ignored | Existing admission/release artifacts **do not cover all variants**; extraction-region/injection artifact missing, AG-01. |
| 20 N/A waiver | 2T2; G4 N/A rule | Serial/format exemption only; mandatory identity retained | Positive inapplicability/rejection record; F2.13. |
| 21 Fail-closed ordering | 2T4 only adjacent | Reject invalid item without erasing remaining admissible conflict; no N/A action promotion | **No named combined test/artifact**; S §25 still prohibits attack. AG-01; F2.13 needs coverage. |
| 22 Human/bot/mandate impersonation | 1T2 | Invalid human/mandate binding rejected | Protected separation challenges; F1.13. |
| 23 Seeded registry equals operations | 1T1; G1/G3 | No bootstrap or staffing from registry rows alone | Independent real-world validation; F1.13, original U blocker. |
| 24 Retention/deletion resurrection | 3T1/T3, 4T3 | No unlawful replay or restored serve | Legal/copy acknowledgments/fence/restore; F3.13/F4.13. |
| 25 Legacy contamination | 5T1 | Preserve raw fields; no numeric input or primary authority | Three-field OCR/lineage/admission trace; F5.13. |
| 26 Old clients | 5T3/T4 | Unknown unsafe semantics suppressed; cache no authority | Actual binary/parser/render/cache evidence; F5.13. |
| 27 Namespace collision | 5T1 | Text equality not authority equality | Raw writer/domain and primary-admission record; F5.13. |
| 28 Security generation race | 4T2 | Changed vector discards old bytes | Payload-bound handoff and recipient record; F4.13. |
| 29 Async mutation races | 4T1–T3 | Complete negative closure; stale work blocked | Pinned graphs/schedules/serial history; F4.13. |
| 30 Partial service/graph failure | 1T3, 3T3, 4T3 | Unknown scope broadens denial; unavailable check no positive | Outage/fence/recovery records; F1/F3/F4.13; capacity AG-02. |
| 31 Legitimate exclusion | 2T2, F2.11 | No identity/staff waiver; honest reports and dated findings | Partial cohort reference, not complete adequacy assessment; AG-02. |
| 32 Public scope overclaim | 2T1, 5T3/T4 | No whole-bike/OEM/safety claim | Predicate and public/AI render comparison; F2.13/F5.13. |
| 33 Catalog proves bike | 2T1, 5T4 | Separate exact/profile/BIKE-ID/INSTALL gates | Bound field/saved-configuration comparisons; F2.13/F5.13. |
| 34 Unverified numeric input | 5T1, 2T1; F2.7/G6 | No proxy/default input; downstream gates remain independent | Numeric exclusion/dependency decisions; F5.13/F2.13. |
| 35 Commercial/admin truth change | 5T4; G2 | Identical authorized factual decisions invariant | Paired plan/actor diffs; F5.13. |
| 36 Claim granularity | 2T1, 5T3 | Observation of one attribute not system health | Scoped predicates and render captures; F2.13/F5.13. |
| 37 Absence becomes healthy proof | 2T3; F2.9 | Missing continuity insufficient; no default condition | Incident/usage/boundary trace; F2.13. |
| 38 Rehosted external sources | 1T1, 2T4 adjacent; S §12 | Rehost not independent OEM or issuer validation | **No explicit OEM-rehost variant**; channel/origin artifacts need reconciliation, AG-01. |
| 39 Human meaning confusion | 5T3/T4; F1 competence; G1/G4 | No unscoped verified/current/replay claim | Render/role assessment; F1.13/F5.13; difficult legitimate UX AG-02. |
| 40 Cross-spec drift | G6, F*.7, F3 replay note | Unresolved conflict denies; no new wire/score semantics | Dependency/preapproval/closure ledger; all F*.13 plus global review. |

### Positive and recovery coverage: can an always-deny system pass?

| Domain | Mandatory legitimate success | Negative/recovery counterpart | Assessment |
| --- | --- | --- | --- |
| F1 | T1 AUTH only after genuine scoped external checks; T2 valid control | Invalid bindings rejected; T3 new-candidate independently approved restoration | Always-deny cannot satisfy T1. A registry signature alone also cannot. |
| F2 | T1 separately proven BIKE-ID/INSTALL/EVENT/OBSERVE; T2 valid exempt format/serial; T3 approved in-bound extension | Wrong subject/generation, incomplete method, uncertain/out-of-bound continuity denied; dated EVENT survives honestly | Strong bounded positive requirement in F2.13. No universal-current or custom-bike waiver. |
| F3 | T1 complete lawful authorized replay must match; separately lawful stored display and safe approved summary tested | Defective closure unavailable; unsafe projection suppressed; T3 copy-specific denial/restore | Whole contract disallows substituting “all unavailable” for complete lawful replay. Erasure success still needs actual applicable provider evidence. |
| F4 | T2 unchanged authorized vector accepts exact payload; before-denial ordering proves previously released bytes | After-denial no remaining bytes; crash/recovery idempotence and fencing | Deny-all fails unchanged-vector control. Runtime traces cannot prove F1/F2 semantics. |
| F5 | T2 fresh lawful chain passes bounded predicates; T3 preserved V9 and safe supported readers | Legacy/cross-generation promotion denied; unsupported feature safely suppressed; caches isolated | Suppressing every legitimate fresh chain or breaking V9 fails. AG-02 still requires assessing useful reporting for excluded cohorts. |

## 6. F1–F5 closure matrix

These are current **lifecycle** statuses, distinct from G4 acceptance assessments and test execution.

| Original blocker | Current lifecycle | Current acceptance assessment | Test execution | Required closure evidence still outstanding |
| --- | --- | --- | --- | --- |
| F1 Trust-root governance/human separation | **OPEN** | **BLOCKED** | **NOT TESTED** | Independent governance, external issuer/mandate proof, competent distinct humans, lawful identity custody and compromise exercises; F4 evidence for distributed claims; complete scoped approval. |
| F2 Positive physical/temporal pathways | **OPEN** | **BLOCKED** | **NOT TESTED** | Approved field methods, consented physical positives/counterfeits, calibration, subject/generation chains, temporal/usage/incident oracles and applicable upstream decisions; AG-01/02 acceptance coverage corrections. |
| F3 Lawful replay/disclosure/deletion | **OPEN** | **BLOCKED** | **NOT TESTED** | Actual artifact-purpose/legal decisions, retained lawful closure, linkage/role matrix, controlled-copy/provider acknowledgments and F4/F5 integration. |
| F4 Complete denial/actual release | **OPEN** | **BLOCKED** | **NOT TESTED** | Approved consistency/provider boundary design and authentic runtime histories for every mandatory mutation, outage, channel and ordering, with independent serial-order review. |
| F5 Legacy/consumer compatibility | **OPEN** | **BLOCKED** | **NOT TESTED** | Actual legacy/admission cohort, released-binary/external-consumer inventory, per-reader version/config/epoch/permission semantics, cache/writer/parser/render evidence and integrated F4 barriers; AG-01 completeness reconciliation. |

No package, approver, deployment, source or real subject becomes accepted by this matrix. Original blockers are neither new findings nor closed by the review. R F6 and F7 also remain unresolved MEDIUM limitations; AG-02 does not replace them.

## 7. Cross-gate dependency check

| Decision / exact dependency document | Preserved obligation and attack result |
| --- | --- |
| D01 — C §§1,6–9,13; `docs/health-v2-d01-catalog-authority-closure-audit.md` final disposition; `docs/health-v2-d01-component-domain-mapping-closure-audit.md` §16 | Exact jointly scoped authority, primary domain and physical binding remain separate. F1 AUTH cannot create composite OEM authority; F2 cannot bypass profile/fitment. Negative dependencies, candidate binding and original clocks remain controlling. Historical `D03_PARTIALLY_VERIFIED` is not global closure (S §1, R §6). |
| D02 — `docs/health-v2-d02-component-profile-input-closure-audit.md` §24 | A F2.7/G6 require separate profile/assignment/calibration acceptance. Physical observation and a valid profile record do not establish a calibrated predictive model. No parameter or formula approved here. |
| D04 — `docs/health-v2-d04-rule-incident-mapping-closure-audit.md` §§22–25 | EVENT/OBSERVE do not decide incident severity, causal repair, primary-domain attribution or return-to-service. F2.7/G6 preserve independent review and simulations. |
| D05 — `docs/health-v2-d05-sparse-evidence-eligibility-closure-audit.md` §28 | UNKNOWN/UNVERIFIED/INSUFFICIENT remain distinct; N/A is not positive coverage and missing input cannot become zero. G4 acceptance outcomes do not define wire/eligibility states. |
| D06 — `docs/health-v2-d06-usage-environment-telemetry-closure-audit.md` §40 | A G6 explicitly includes usage/telemetry authority; F2.7/F4-T1/F5-T4 preserve it. Approved clock/usage values cannot be invented from request severe-use or phone telemetry. No omission waiver. |
| D07 — `docs/health-v2-d07-odometer-authority-closure-audit.md` §17 | Event mileage or owner text is not an odometer authority decision; approved usage continuity and historical lineage remain needed. F4-T1 mutation and F3-T1 replay preserve authority changes without rewriting history. |
| D08 — `docs/health-v2-d08-aggregation-policy-closure-audit.md` §50 | Origin grouping is not numerical contribution conservation or approved aggregation. Even accepted F1–F5 claims cannot authorize an overall score with D08 unresolved. |
| D09 — P §§6–9,12–16 | Lawful retention, replay feasibility, display and current release remain separate. A F3's explicit terminology note at A:224 uses later S/C names without creating runtime enums. Legal deletion may destroy replay; it does not make prior work false. |
| D10 — V §§12–17 | Immutable `9.0.0`, saved V2 configuration, explicit consumer semantics, shipped binaries and cache/epoch isolation remain separate approvals. F5 PASS does not close D10 or imply all clients upgraded. |

**No substantive permissive cross-gate drift found.** Cross-gate references do not prove the referenced decisions are effective. G3.2 and G4 require pinned scope/validity and independent accepted dependency evidence, not a link to an OPEN design audit.

### Execution dependency graph and potential circularity

1. Independent **F1 governance, F3 rights/minimization, F5 consumer-contract policy** reviews can run in parallel. F2 methods and F4 consistency designs can be reviewed without claiming their execution.
2. Applicable policy approvals plus a separate **G1.3 constrained-work authorization** permit only the named lawful work, not production operation.
3. Independently validated **F1 trust/competence evidence** and **F3 acquisition rights** precede reliance on F2's real physical chains. F2 must not merely borrow a provisional registry's label.
4. F1/F2 semantic evidence, F3 release/deletion policies and F5 consumer contracts supply F4's approved inputs/oracles. A passing release gateway cannot establish whether a claim or legal instruction is true.
5. F4 produces actual-release/revocation/fencing evidence; F5 consumer validation and integrated retests feed F3's final disclosure/deletion/replay assessment and F1's distributed revocation claims.
6. Packages can cross-reference this independently validated evidence before any domain is finally accepted. Final F3 depending on F5 and final F5 using F3 **policy** is not a cycle requiring F3 final PASS first. Likewise F1.7's “accepted trust/competence evidence” must be read with G7/A:90 as a prerequisite evidence assessment, not final F1 PASS contingent on future F4.
7. Independent domain acceptance is followed by a **separate** global closure review against effective, matching-scope dependencies. G7's feedback is evidence integration, not an upstream truth bootstrapping loop.

Thus no impossible final-PASS prerequisite cycle was established. A work authorization which silently substituted policy preapproval for final operational assurance would violate G1/G7, not satisfy them.

## 8. False-closure scenarios and acceptance theater

| Scenario | How F1–F5 can appear PASS | Why D03 must remain OPEN / decisive defense |
| --- | --- | --- |
| **Strongest legitimate appearance: five valid narrow passes, no global closure** | Each package genuinely passes a different approved bike/market/year/provider/client/build scope. A dashboard shows five green domain cells. | Their intersection may not cover the proposed end-to-end scope at all. D01/D02/D09/D10 or other applicable dependencies may still be unaccepted for that scope. G3.1–2, G4 and G6 require matching effective dependencies and a separate closure decision. This is possible without any domain test lying and is not a loophole. |
| **Strongest acceptance-theater case: every named row, missing semantics** | Real artifacts satisfy all listed rows; section-level index claims S §19/§25 and R21/R38 coverage. Compound invalid/conflict ordering and hostile extraction never ran. | Independent acceptance lacks branch-complete evidence, AG-01. The unsafe behaviors remain forbidden by S, but their absence has not been demonstrated. A beautiful index is not enough to certify them. |
| **Approved paperwork plus staged physical demonstration** | Real humans sign records, instruments are listed, a staged photo shows a clean unit. | F1 authentication does not establish physical truth. F2.3/T1/T2/.11/.13 require actual consented subject/slot/generation comparisons, counterfeit challenges and field-method validation. Without those F2 is BLOCKED, not PASS. Residual undetected dishonesty is not eliminated by any signature. |
| **Deletion outside the conveniently chosen inventory** | Database and primary provider are cleared; an AI log/replica/export remains. It is called “external prior download.” | F3.3/T3/.13 and F4-T2/.11 require actual boundary and copy evidence. A controlled accessible copy cannot be relabeled external; prior irreversible release must be proven before denial (A:252). Unknown required copy blocks acceptance. Lawful prior downloads remain honest recall limitations. |
| **One well-fenced release channel** | HTTP gateway races pass; a signed-file/CDN, replica or AI context route bypasses it. | F4-T2 explicitly enumerates these paths; .11/.13 blocks an untested required channel. Stream denial must stop all unreleased chunks. Missing inventory/recipient-byte evidence prevents PASS. |
| **Checked-in clients mistaken for the deployed population** | New binary and generated types pass; old binary defaults new enum to “verified” or rehydrates a stale cache. | G3.5–6, F5.3/T3/T4/.9/.11/.13 require real shipped/external inventory and safe suppression for unknown behavior. Current repository compilation is not compatibility evidence. |
| **All approvals were once valid** | Pinned packages retain historical approval signatures after expiry, policy change or root compromise. | G3.2/.8 require validity/revocation/reassessment; G4 requires accepted dependencies; F1-T3/F4 invalidation deny new reliance. Historical package acceptance cannot become a current authorization token. |
| **Five domain passes interpreted as numeric Health readiness** | A team points to G6's “until all” sentence and starts production after checks pass. | The rest of G6 explicitly says necessary, not silently sufficient; G1/A:32 requires a later separately scoped authorization. D01–D10 and global closure remain separate. No authorization follows even from valid tests. |
| **Denial hides unavailable legitimate-service process** | A restricted cohort passes; all difficult real cases are blocked and dissent queues never recover. | No false verification necessarily occurs, but AG-02 prevents claiming complete usability/triage assurance from a conflict trace. No safe identity or dispute exception has been established; do not “fix” availability with promotion. |

Scope escape was checked across **motorcycles, markets, model years, providers, clients, environments, old binaries and data/component generations**. None may inherit PASS from an untested population. Conversely, “scoped” must not be used to exclude a mandatory safety control for a channel that is actually part of the claimed scope.

## 9. Operational-feasibility gaps and F6/F7 disposition

These gaps are **not additional new findings** unless explicitly marked AG-02. They are the still-open work the gate correctly requires, not authority for this review to perform it.

| Question / owner | Required future evidence | Present disposition and safe limit |
| --- | --- | --- |
| Who approves roots, identity and mandates? — SECURITY / PRODUCT-OPERATIONS; F1.5–6 | Accountable independent governance, actual proofing/qualification scope, conflict/recusal and exact-candidate human bindings | **U / F1 OPEN.** Job title, registry row and two accounts are not enough. Protected identity evidence belongs only in a later lawful package. |
| What counts as external confirmation? — F1.3/T1; S §4 | Independently validated issuer-controlled channel not derived solely from upload contact details; exact edition/digest/mandate binding and independent assessment | **U / F1.** Undefined or self-referential confirmation cannot meet AUTH. Do not invent an issuer registry/provider here. |
| What is competent mechanical evidence? — MECHANICAL; F2.3/5–6 | Validated attribute-specific methods, calibrated instruments where relevant, independently annotated consented positive/counterfeit cases, nonserialized and alternative binding procedures | **U / F2.** A valid signature may sign a mistaken observation. Observation-at-time only unless continuity is established. |
| Which clocks, usage boundaries and incident coverage? — F2-T3/G5, D06/D07 | Preapproved values/units/precision, half-open bounds, valid usage authority and monitored invalidating incidents | **U / F2.** No universal freshness interval or chosen convenient constant; unknown interval straddling outcomes is insufficient. |
| What may be retained/replayed/disclosed? — PRIVACY/LEGAL; F3.3/5–6 | Actual jurisdiction/purpose/artifact/role decisions, lawful semantic/input closure, approved minimal projection and linkability assessment | **U / F3.** Requiring approval does not supply it; retention cannot be justified solely by replay convenience. |
| Which provider/copy is controlled? — DATA/PLATFORM / PRIVACY/LEGAL; F3.11/F4.11 | Custodians, locations, derivations, status/deadline evidence, actual provider acknowledgments and restore/release boundary records | **U / F3/F4.** Server deletion or provider API success is not proof of backup/device-wide erasure; irreversible lawful downloads cannot be recalled by assertion. |
| Which deployment/release paths and schedules suffice? — DATA/PLATFORM / SECURITY; F4.3/5–6 | Independently approved complete channel/negative-premise inventory, actual irreversible handoffs, recipient-side observations and scheduled crash/race coverage | **U / F4.** A DB transaction, pre-send check or selected favorable schedule is insufficient. Actual claimed environment must be pinned. |
| Which clients/writers/readers are supported? — API/CLIENT / release authority; F5.3/5–6/11 | Shipped binary and external-consumer inventory; per-reader wire/render/parser/cache checks; authentic legacy cohort and admitted fresh primary chain | **U / F5.** An unknown required consumer blocks its feature; generated types do not prove old binaries. Excluded populations must be explicit and fenced. |
| What constitutes exhaustive acceptance coverage? — independent domain/security assessors; G3/G5 | Source-to-branch reconciliation and per-variant artifacts, not just many-to-many citations | **A / AG-01.** Existing source predicates are safe; the gate needs demonstrable coverage of them. |
| Can legitimate service remain useful when exact verification is unavailable? — MECHANICAL / PRODUCT-OPERATIONS / API-CLIENT | Vintage/custom/modified/inaccessible-record and staffing cohorts, lawful attributed-report/caution paths, dated approval and honest supported/unsupported explanations | **L/A / R F6 remains MEDIUM; AG-02.** No core identity/staffing N/A or current-condition shortcut is justified. |
| How are plausible disputes triaged and recovery staffed? — SECURITY / MECHANICAL / PRODUCT-OPERATIONS | Consistent admissibility/scope assessment, blinded disagreement, repeat abuse/outage/capacity records, preserved dissent and fresh independent recovery | **L/A / R F7 remains MEDIUM; AG-02.** No rank/subscription/timeout promotion, no mandatory final authentication before recognizing a credible scoped contradiction, and no guaranteed liveness invented here. |

### Interpretation and sufficiency conclusions

- **Accepted** must always identify the object: a policy, an exact candidate, a package, a runtime scope or a final domain. These are not interchangeable.
- **Verified / SATISFIED / authenticated** concern different scoped predicates; none is a whole-bike condition or public-disclosure grant.
- **Lawful / approved** requires an effective independent decision for this purpose/jurisdiction/artifact, not a checked box saying such a decision is required.
- **Complete / supported** requires a bounded inventory and independently justified coverage, not all deployments or all historical binaries by implication.
- **Runtime Verified** is evidence for a pinned build/environment, not proof of external mechanical truth or authorization to deploy that build.
- **F6/F7 coverage is partial, not closed.** The appropriate correction is assessable legitimate-use/triage evidence, not relaxing identity, independence, conflicts or privacy.

## 10. Counts and final status

Coverage: **25/25 review questions; 7/7 shared rules; 5/5 original blocking domains; 40/40 preceding-review attack classes assessed; all 17 named acceptance tests traced; all 13 S §28 areas considered.** Assessed is not equivalent to fully specified or executed: concrete coverage gaps are identified in AG-01/02 and the orphan matrix.

New findings: **CRITICAL 0; BLOCKING 0; HIGH 1 (AG-01); MEDIUM 1 (AG-02); LOW 0.** Original F1–F5 remain five BLOCKING operational findings, excluded from new counts. Original R F6/F7 remain MEDIUM limitations, also not counted as new findings.

**Normative corrections required: 2**, corresponding exactly to AG-01's acceptance-coverage reconciliation and AG-02's assessable cohort/triage acceptance obligation. No corrections have been applied to the gate; no substantive D03 exception is proposed. Further independent document review may assess these findings; this is not policy approval, implementation authorization or D03 global closure.

D03_ACCEPTANCE_GATE_REVIEW_STATUS: REVIEWED_WITH_ACCEPTANCE_COVERAGE_GAPS

NEW_BLOCKING_FINDINGS: 0

NEW_HIGH_FINDINGS: 1

NEW_MEDIUM_FINDINGS: 1

NORMATIVE_CORRECTIONS_REQUIRED: 2

D03_GLOBAL_CLOSURE: OPEN

IMPLEMENTATION_AUTHORIZED: NO

RUNTIME_VERIFICATION: NOT_EXECUTED