# Health V2 — independent adversarial review of F1 preapproval readiness

## 1. Verdict, scope and evidence standard

**Document-review outcome: no new normative defect established; independent policy review may continue. This is not policy preapproval.** F1 acceptance remains blocked by the existing unapproved governance, competence, identity, custody and operational-evidence dependencies. F1 and D03 remain OPEN. The absence of a newly demonstrated textual defect does not establish that any proposed control works.

The complete attached review brief and all seventeen sections, tables and final statuses of `health-v2-d03-f1-trust-root-preapproval-readiness.md` were read. This review attacks the proposed requirements, not a deployed trust service. No runtime test, workflow operation, external authentication, field verification, implementation, credential creation or real authority assignment was performed. Only this review document is added.

Three classifications are used throughout:

- **D — Defended at design level:** the attempted shortcut contradicts a specific controlling requirement; this is not an observed operational rejection.
- **O — Open approval or operational dependency:** the missing method, institution, evidence or demonstration is already expressly required and unapproved. It is not counted again as a new defect.
- **N — New normative defect:** a counterexample can satisfy the proposed requirements yet defeat their stated boundary, or a required acceptance distinction is not enforceably specified. None was established in this review.

A general “fail closed” sentence is not sufficient evidence for D. The matrices identify the binding record, separation condition, independent decision, branch requirement or scoped denial rule that defeats each attack. Conversely, hypothetical dishonesty that falsifies required evidence is not automatically a missing normative rule. It remains an important operational threat.

### Inspected dependency basis

References below are repository-relative. Section references refer to the inspected text, not authenticated external sources.

| Alias | Document / inspected contract |
| --- | --- |
| T | `docs/health-v2-d03-f1-trust-root-preapproval-readiness.md`, in full. |
| S | `docs/health-v2-d03-verification-policy-specification.md`, especially AUTH §4, physical predicates §§5–11, security/separation §§23–24, requested-use ordering §25, examples and open approval boundaries. |
| R | `docs/health-v2-d03-verification-policy-adversarial-review.md`, attack coverage and §4 F1–F7, including the distinction between operational blockers and normative defects. |
| A | `docs/health-v2-d03-acceptance-gate.md`, §1.1 coverage reconciliation, G1–G7, §3 F1, and linked §4.1 adequacy obligations. |
| AR | `docs/health-v2-d03-acceptance-gate-adversarial-review.md`, §2 AG-01/AG-02 and their original attacks/required changes. |
| AF | `docs/health-v2-d03-acceptance-gate-final-adversarial-review.md`, §§1–3 coverage/adequacy reassessment and §§8–10 remaining assurance and status. Specification-level corrective assessments are not operational closure. |
| C | `docs/health-v2-d01-catalog-authority-specification-v2-2.md`, incorporating V2.1; V2.1 exact joint authority, typed sources, same-candidate approval and physical separation; V2.2 §§6–9 discovery, negative dependencies, replay and actual-release ordering. |
| P | `docs/health-v2-d09-manifest-privacy-replay-closure-audit.md`, sensitivity, transfer, separate replay/display/authorization, digest side channels and §§12–16 unresolved retention/closure. |
| V | `docs/health-v2-d10-compatibility-versioning-closure-audit.md`, saved configuration, released-client uncertainty, histories/caches and §§13–17 security/version/closure boundaries. |
| O | `docs/ownership-transfer-privacy.md` and `docs/component-lifecycle.md`: retained mechanical history does not transfer private evidence, serials, actor metadata or physical verification. |
| I | `docs/health-v2-repository-authority-evidence-inventory.md`, especially §§1,3–7: separate writer namespaces, current authority boundaries and external evidence limits. |
| E | `docs/health-v2-d03-evidence-verification-closure-audit.md`, §§2–8 and §11: workshop association, manufacturer knowledge and inherited verification counterexamples. |
| L | `docs/health-v2-d03-legacy-evidence-contamination-audit.md`, §§3–7: writable labels, projection laundering, successor and transfer firewalls. |
| N5 | `docs/health-v2-d03-t-n5-authentication-gate.md`, issuer chain, partial link/byte observations, unknown edition/scope and separate claim dispositions. No source was reacquired. |

Limited source checks corroborate, without re-auditing production, the existing boundaries: `artifacts/api-server/src/routes/workshops.ts` (`isAdmin`, QR resolution) grants directory/association operations, not D03 inspection authority; `artifacts/api-server/src/routes/manufacturerKnowledge.ts` (`operator`, `validateVerification`) controls knowledge writes and metadata provenance, not independent issuer proof; `artifacts/api-server/src/lib/maintenanceCommand.ts` (`insertAuthoritativeMaintenanceRecord`) writes `verification: "owner_recorded"` separately from OCR/provenance labels. These are not F1 acceptance evidence.

## 2. Finding adjudication and counts

**New findings: zero. Required normative corrections: zero.** No new finding is assigned an ID or severity merely to restate an explicitly forbidden bypass. Accordingly there is no new finding missing any of the requested ID, SEVERITY, LOCATION, ATTACK, WHY_IT_MATTERS, CURRENT_DEFENSE, REMAINING_GAP, REQUIRED_NORMATIVE_CHANGE or VERIFICATION_NEEDED fields.

This is not an “all closed” judgment:

| Existing unresolved issue | Existing severity / source | Disposition here |
| --- | --- | --- |
| Real governance, proofing, competence, independent staffing, custody and compromise operations | BLOCKING, R §4 F1; A §3.2 | Still unestablished. T adds proposed A–P approval requirements, not approved institutions or authentic results. |
| Validated physical/temporal methods | BLOCKING, R F2 | Still separate; successful AUTH cannot supply physical observation or installation continuity. |
| Lawful evidence/replay/copy policies | BLOCKING, R F3 | Still separate; retention and transfer permissions cannot be invented by an audit requirement. |
| Distributed dependency/release enforcement | BLOCKING, R F4 | Still unproved; T §8 expressly requires later F4 integration. |
| Legacy and actual consumer compatibility | BLOCKING, R F5 | Still unproved; checked-in labels/types are not released-client assurance. |
| Legitimate-service exclusion and dispute/denial burden | MEDIUM, R F6/F7 | Still residual limitations. T §12 preserves A §4.1 cohorts, triage and adequacy rather than declaring them solved. |
| Prior coverage/adequacy corrective designs | AR AG-01 HIGH; AG-02 MEDIUM; AF §§2–3 | Their specification-level reassessments are preserved, not independently converted into operational closure. |

### Strongest candidate objections tested, not promoted into findings

1. **Infinite bootstrap regress:** T §3.1 demands external accountability outside the candidate's control, and §5 requires established assessor authority. It does not choose the first institution or pretend mutual signatures solve legitimacy. That unresolved choice is dossier A and §15, already F1. A policy must explain an acceptable independent stopping basis; no mathematical proof of all social authority is claimed.
2. **Circular A–P dependencies:** T §2 expresses assurance dependencies, not a requirement to run each operational subsystem before any policy can be reviewed. T §§1,12 and A G1/G7 explicitly separate policy review, narrow work authorization and later integrated acceptance. Interdependent policies can be reviewed as a pinned package; no dossier may silently self-approve. This is not an always-deny execution cycle.
3. **Emergency denial as indefinite censorship:** T §10 cannot erase evidence or establish falsity; abuse requires independent review, escalation and fresh safe-scope restoration. A malicious or unavailable organization could nevertheless keep reliance denied. T dossier P, §15 and A §4.1 require assessed capacity and recovery; R F7 already records the availability burden. No guaranteed restoration time exists, and none is invented here.
4. **Universal “all issuers” completeness:** T §8's completeness is of affected dependency closure, with an enclosing barrier when unproved, not a claim that the registry enumerates the world. T §§3,12 admit a bounded future candidate through independent proof. C's discovery rules preserve unknown buckets and negative premises. A registry absence cannot prove an external organization nonexistent or an adverse statement false.
5. **Binder replaces truth:** T §§11–12 distinguish proposed evidence, approved oracles, authentic results and independent acceptance; §12 requires source-first and reverse reconciliation, not an author's empty orphan list. Operational reviewers could still be deceived, but accepting fabricated observations violates these requirements.
6. **Lifecycle creates runtime authority:** T §9 calls its states policy-record labels, denies automatic activation and requires fresh candidates after withdrawal. The “ACTIVE” word is not permission to reuse a legacy enum or deploy a root.

## 3. F1 coverage matrix — all thirty attack areas

All outcomes are documentary assessments. D/O means the shortcut is prohibited but the real defense still needs independent approval and evidence.

| # | Area and adversarial attempt | Exact defense / remaining obligation | Result |
| --- | --- | --- | --- |
| 1 | Governing body signs its own charter and calls the chain external | T §3.1 requires entitlement and external accountability outside candidate control; §2 A and §15 keep selection unapproved. | D/O |
| 2 | Registry custodian/admin inserts an issuer through DB access | T §2 B, §3 BIND, §7 access and §13 FA01 require controlled provenance; poisoned integrity invokes §8 denial, not authority. | D/O |
| 3 | Domain, URL, logo, QR, checksum, certificate, signature, hosting or reputation proves issuer | T §3.2–5 and final paragraph require complete S §4 AUTH; neither branding collectively nor a valid signature alone substitutes. | D/O |
| 4 | Employee/dealer/title/parent relationship expands delegated powers | T §2 D, §3.5/BIND Delegation require each grantor link, acts, class, market and validity; FA03/10–12/18 deny expansion. | D/O |
| 5 | Same human/two accounts, shared login, bot, service actor, manager assertion or organization alias supplies plurality | T §4 distinguishes human, controller, business, role and act; §7 explicit intent; FA04/05/17. Aliases cannot replace the underlying control graph. | D/O |
| 6 | Registration, employment, engineer title or certificate creates competence | T §5 separates six axes, assessor eligibility and procedure-specific evidence; missing criteria blocks. | D/O |
| 7 | Two employees count as independent business approval | T §4 approver must be independent of originating business; FA08. Distinct people are necessary, not sufficient. | D/O |
| 8 | Disclosure, management waiver or urgency cures conflict | T §6 mandates recusal for separation failure and independent adjudication for uncertain/material interests; no staffing timeout cure. | D/O |
| 9 | Shared credential, recovery login, backup, device, export, admin or vendor support bypasses human controls | T §7 covers all copies/control transitions, purpose and independent recovery; §4/§14 no title or vendor mandate. | D/O |
| 10 | Compromised root keeps some positive claims by vague scope | T §8 has seven type-specific rows and six dimensions; §12 individual known/unknown/outage/recovery branches. See §6 below. | D/O |
| 11 | Narrow unknown scope by source count, geography, market, time or guessed graph | T §8 requires positively proven complete enclosure and negative dependencies; otherwise global new-authority denial. | D/O |
| 12 | Rotation restores signature, mandate, reviewer act, revoked root or compromised candidate | T §§7–9, §2 M/O require uncompromised reproofing and fresh candidate/decision; old lineage remains withdrawn. | D/O |
| 13 | Emergency revoker verifies, modifies evidence, restores itself or suppresses facts | T §10 negative-only mandate; no evidence editing/opposite-fact inference; independent abuse review and restoration. Availability risk remains F7. | D/O |
| 14 | PROPOSED/UNDER_REVIEW/APPROVED/ACTIVE/SUSPENDED/REVOKED/EXPIRED/RETIRED/REINSTATED becomes runtime enum or grant | T §9 explicitly distinguishes policy records, D01/D03 states and operational activation; all recovery creates new candidate. | D |
| 15 | Audit means forever retention, replay entitlement, secrets or former-owner proof disclosure | T §11 and §2 N require lawful per-copy handling, no live private credentials, minimized disclosure and honest replay impossibility. | D/O |
| 16 | An open decision is answered implicitly by another table | T §§2,5,7,10,14–15 consistently leave institutions/methods/thresholds/vendors/timing unset. Binding inherited prohibitions are not optional questions. | D |
| 17 | Six roles indirectly acquire each other's powers | T §4, §7 access and §14 multi-title rule constrain actual acts, not role names. See §5. | D/O |
| 18 | Same company, parent/subsidiary, dealer, contractor, affiliate, subordinate or outsourced reviewer counts as independent | T §§4,6 require actual control/business-interest assessment; label or separate legal name insufficient. See §10. | D/O |
| 19 | F1 establishes inspection competence or installation truth | T §§1,5,12 B-MFR/F6–F7 handoffs retain F2 procedures and separate predicates. | D/O |
| 20 | AUTH becomes OEM_VERIFIED or exact catalog authority | T §§3,12 B-MFR and C joint-scope/key rules distinguish artifact authenticity, MFR and composite approval. | D |
| 21 | F1 audit overrides D09 deletion/privacy | T §§8,11,15 preserve lawful erasure, copy inventory and access separate from retained truth. | D/O |
| 22 | Policy barrier text proves distributed enforcement | T §8 explicitly reserves start/commit/serve/irreversible-release proof to F4. | D/O |
| 23 | F1 signatures establish consumer compatibility | T §14 preserves API/CLIENT and F5/D10; §12 integration is mandatory, not already evidenced. | D/O |
| 24 | Reviewer declares policy approved from preparatory artifacts | T §§2,12,15 distinguish unresolved dossiers, complete manifest and actual decisions; twelve counterexamples in §7. | D/O |
| 25 | Engineer treats readiness as permission for six real activities | T §§1,16 and A G1.3 demand distinct scoped authorization; §8 below separates all six. | D |
| 26 | Large governance binder passes without trust proof | T §11 authentic inspectable results and §12 G3/G4/G5 plus two-way reconciliation prevent plans-as-results. | D/O |
| 27 | Every candidate denied, including a valid bounded issuer | T §12 F1-T1/T2 valid controls, §13 final paragraph and §11 recovery control require bounded success; §11 below tests stage order. | D/O |
| 28 | Registry assumes complete world or absence proves disjointness | T §8 complete affected scope/unknown barrier and C §§6–7 conservative discovery; new bounded intake remains possible. | D/O |
| 29 | Human separation proves no collusion | T §1 explicitly rejects that claim; §§2 A,6,11 require interest maps, dissent and residual analysis; FA19 suspends credible uncertainty. | D/O |
| 30 | Policy approval becomes runtime/operational/manufacturer/workshop/Health authority | T §§1,12 G1/G6/G7,15–17 preserve all stages and separate dependencies. | D |

## 4. A–P approval dossier attack matrix

All sixteen dossiers remain **UNRESOLVED / NOT APPROVED** under T §15. Evidence below describes what a future independent reviewer must inspect, not evidence supplied here. The eight-field dossier structure is present, but filling fields cannot appoint approvers.

| Dossier | Attack against proposed approval | Controlling boundary and decisive future evidence | Adjudication |
| --- | --- | --- | --- |
| A governance | Candidate-controlled foundation calls its own board “external” | T §2 A / §3.1: power/interest map, entitlement and independently assessed accountability outside candidate control; SECURITY and relevant PRIVACY/LEGAL review. | D/O; legitimate authority still unselected. |
| B registry | Custodian signs a membership export after unauthorized edit | T §2 B / §8 registry: exact admission/change provenance and independently assessed integrity/poisoned-registry closure; no registry self-certification. | D/O; ledger existence is not admission legitimacy. |
| C issuer identity | Corporate-looking host plus matching QR/telephone authenticates issuer | T §2 C / §3: approved independent resolution and channel discovery, exact route binding and fake-issuer controls. | D/O; method remains open. |
| D delegation | Dealer or subsidiary inherits all parent acts | T §2 D / BIND: legitimate grantor and every link's market/class/time/redelegation/withdrawal; SECURITY and MECHANICAL scoped review. | D/O; corporate relationship is not mandate. |
| E human identity | Recovered account or service bot signs for an absent person | T §2 E / §§4,7: lawful identity/control and explicit-act assessment including recovery and multiple accounts. | D/O; no provider selected. |
| F competence | Certificate holder assesses their own qualification or unrelated method | T §2 F / §5: procedure-specific evidence, assessor legitimacy and separate independent assessment/approval. | D/O; no automatic license or years threshold. |
| G separation | Two departments satisfy staffing despite common origin/control | T §2 G / §4: protected human/control/business graph, same candidate and absence plan. | D/O; approver's originating-interest separation is mandatory. |
| H conflicts | Signed disclosure replaces recusal; manager clears subordinate | T §2 H / §6: independent adjudication/replacement, candidate-specific declarations and re-review of tainted acts. | D/O; materiality criteria remain open, mandatory recusal does not. |
| I custody | Vendor support, backup or administrator supplies an approval signature | T §2 I / §7: independently reviewed lifecycle/copy/access controls and human act binding; later authentic demonstration. | D/O; technology assurance alone insufficient. |
| J compromise | Pick a convenient affected list and call scope known | T §2 J / §8: complete dependency/negative-premise proof for seven types, notices and outages, otherwise enclosing/global barrier. | D/O; later F4 needed. |
| K emergency | Security administrator invents lock/restoration mandate | T §2 K / §10: effective independent mandate, eligible actor, triggers/limits, escalation and post-act review. | D/O; denial is not self-issued authority. |
| L revocation | Wait for replacement, erase history or declare proof loss fraud | T §2 L / §8: target/effective/knowledge record, immediate dependent denial, lawful historical distinction and propagation evidence. | D/O; no successor prerequisite. |
| M reinstatement | New credential legitimizes old approval and compromised payload | T §2 M / §§7–9: fresh proofing, uncompromised route, new immutable candidate and independent review with old/new lineage. | D/O; credential rotation is not claim renewal. |
| N audit | Append-only audit mandates permanent raw identity evidence | T §2 N / §11: independently lawful purpose/copy/retention/erasure inventory, protected decisions and honest missing-proof state. | D/O; digest neither evidence nor right. |
| O change control | Scope expands under same policy name; rollback restores old grant | T §2 O / §§3.6,9,12: pinned revisions/diff, changed-premise closure, fresh approvals and coverage re-review. | D/O; no mutable-latest shortcut. |
| P incident adequacy | Denial-only drill accepted despite absent investigators and recovery | T §2 P / §§10,12: staffing/capacity/triage/dissent and bounded recovery assessed against A §4.1. | D/O; F6/F7 not closed by safe refusal. |

## 5. Role separation matrix

These six claim-workflow roles are distinct from the five external domain review remits in T §14. One person with several titles remains one human. Domain expertise cannot substitute for identity, mandate or independence.

| Role | Permitted bounded act | Indirect prohibited-role attack | Required separation/control and evidence |
| --- | --- | --- | --- |
| SUBMITTER | Attributed lawful submission; correction through new revision | Edit reviewed artifact, nominate puppet approver or upload “verified” metadata | T §§3.6,4,6: verifier independent of submitter/performer; approver distinct and independent of originating interest; exact bytes/revision, represented organization and control map. Editing invalidates acts. |
| PERFORMER | Attest work actually performed within method/mandate | Call self-observation a second independent source or approve through workshop's other account | T §§4–5: observation remains one origin; separate eligible verifier/approver and procedure-specific qualification; subject/job/slot/generation and act-time mandate. |
| VERIFIER | Inspect predicates and recommend/refuse exact candidate | Use secondary approver account, control replacement reviewer or fill missing facts | T §4 / §7: actual human/control checks and distinct independent approver; same candidate, failures, qualifications and explicit intent retained. Recommendation is not approval. |
| APPROVER | Independently accept/refuse bounded candidate/findings | Rubber-stamp subordinate, broaden market or self-approve verifier work | T §§3.6,4,6: competent independent mandate and no originating-interest dependence; changed scope requires new candidate; dissent and reasons inspectable. |
| REVOKER | Mandated suspension/withdrawal; emergency negative act where approved | Manufacture positive replacement, erase adverse evidence, narrow barrier to exonerate self | T §§4,8,10: negative exception only to second-signature timing; no positive grant; independent scope/abuse review and fresh restoration. Record target, reason, clocks, enclosure and notices. |
| AUDITOR | Purpose-limited minimized inspection and recommendations | Change registry through audit access, appoint credentials, audit own controls or expose raw identities | T §§4,7,11,14: least privilege, lawful protected access and independent remit; no mutation/credential authority. Recommendations need separate eligible disposition. |

Cross-role organizational capture remains possible in reality: a custodian could tamper with records or an auditor could conceal findings. Compliance requires authentic independent evidence of those controls, not a role-name list. Missing inspectability blocks acceptance; it does not authorize publicity of private identities.

## 6. Compromise matrix — seven types, every required dimension

T §8 applies to suspected compromise as suspension and proven invalid/forged bindings as rejection. Neither disposition proves the opposite mechanical proposition. Each row needs distinct known/unknown/outage/recovery inspection records under T §12, not seven citations to one drill.

| Type | Known scope | Unknown scope | Denial barrier | Affected claims | Revocation | Recovery |
| --- | --- | --- | --- | --- | --- | --- |
| Issuer key | Independently proven key/purpose/issuer/interval and complete dependents; attacker cannot choose a convenient start date | Enclose every possibly signed/derived use; global affected authority if no complete bound | Before/with withdrawal, block new dependent reliance; no certificate lifetime or cache grace | AUTH and downstream claims relying on that key, including uncertain signature times | Append key and dependent-decision withdrawal; preserve lawful historical meaning | Independent issuer/channel/custody proof, fresh credential binding and new candidate/approval; old signatures do not revive |
| Registry | Independently verified altered revisions/entries plus complete closure, not comparison against the poisoned registry alone | Entire potentially affected trust domain; global if integrity boundary cannot be proved | Fence registry-derived positives while investigation computes scope | Root, mandate and human bindings, including negative searches and downstream decisions | Incident revisions, poisoned bindings and propagated denial retained without history erasure | Recover independently validated provenance, reconcile edits/dependents, new candidates; backup restore alone insufficient |
| Reviewer account | Proven human/account/act interval and complete candidate/dependent list | All possibly affected acts/mandates and enclosing scope | Suspend review support and queued approvals; unknown controller cannot pass | Claims depending on those verification acts, not unrelated physical facts by assumption | Revoke access/bindings, investigate acts and append decisions | Re-proof identity/control, competence and mandate; independent replacement re-verifies fresh candidates, no inherited review |
| Approver identity | Proven impersonated/control interval and dependent approvals | All possibly affected approvals, including unbounded historical interval | Immediate positive-use denial, including approvals with attractive signatures | Accepted claims/actions relying on approval validity | Withdraw affected authority and decisions with reasons | Uncompromised identity/authority and distinct new approver; full fresh candidate review |
| Forged delegation | Proven false link, parent/grantee and complete dependent chain | All authority potentially derived from uncertain grantor/chain | Reject forged attempt, suspend dependents, broaden where closure uncertain | Acts/classes/markets/times relying on the forged mandate | Append forged-link and dependent withdrawal, not a mechanical falsity finding | Independently validate legitimate grantor and every fresh lawful link; new bounded mandate/candidate |
| Hijacked channel | Proven endpoint/control interval and artifact/dependent closure | Every potentially affected retrieval/confirmation chain | Deny dependent new use even for matching bytes unless complete independent valid support is established | AUTH/MFR/EVENT and other claims relying on channel assurance | Withdraw channel binding and affected authentication acts | Uncompromised independently validated route; compare complete editions and reapprove fresh candidates, not hijacker's recovery email |
| Uncertain issuer scope | Proven market/class/validity subset with positively established unaffected boundary | Entire uncertain mandate domain, globally if unbounded | No new positive use based on uncertain scope; preserve admissible conflicts | Scope-dependent claims and downstream decisions, including possible overlaps | Suspend/withdraw uncertain mandate uses, distinguishing unknown from fraud | Independently resolve exact scope/qualifiers/validity/contradictions; fresh bounded candidate and approval |

**Adversarial scope check:** Different countries, publication languages, source counts, keys or registry partitions do not independently prove unaffectedness. T §8 includes intersecting ranges, negative premises, caches, jobs, copies, replicas and consumers. Current registry/revocation/identity/qualification/channel/generation availability is required; outages cannot pass through TTL. Narrowing after a broad barrier requires positive safe-scope proof and independent fresh decision under §10, not a cheaper estimate.

**Recovery and history check:** Valid historical `AS_EVALUATED` meaning can remain lawfully displayable without present authority. Recovery does not renew old mandates, approvals or retention rights. Deleted evidence cannot be reconstructed unlawfully from backup, and already released copies cannot be recalled by assertion. Distributed ordering and supported-client behavior remain F4/F5 obligations.

## 7. False-preapproval matrix

These are policy-preapproval attacks, not merely T §13's false claim-approval fixtures. None of the statements below can legitimately establish “F1 policy approved.”

| Case | Plausible false-preapproval claim | Missing decision / exact reason it fails |
| --- | --- | --- |
| FP01 | “The readiness document has sixteen completed dossier rows.” | T §§2,15 explicitly mark required future evidence and all A–P unresolved; field population is not independent decision provenance. |
| FP02 | “The author and implementer signed the package.” | T §§2,12,14 exclude authors/implementers from their own independent acceptance; actual competence/control/mandate also required. |
| FP03 | “An executive appointed a registry custodian, so governance is approved.” | T §3.1 / dossier A demand external legitimacy/accountability and independent policy approval, not executive assertion. |
| FP04 | “The registry is cryptographically signed and unmodified.” | T §2 B/C distinguishes integrity from legitimate admission/issuer proof. A perfectly intact self-seeded registry still fails. |
| FP05 | “All five domain reviewers are named in a roster.” | T §14 supplies role requirements, not appointed eligible people; §4 requires actual humans/control, competence, mandates and separation. |
| FP06 | “Two outside companies signed, so no conflict remains.” | T §§4,6 require actual business/control assessment, declarations, recusal and independent adjudication; aliases or hidden ownership defeat the premise. |
| FP07 | “Identity vendor certification and staff training settle E/F/I.” | T §§5,7 require approved procedure-specific assessment and custody/control evidence; certificate/provider/title is not policy acceptance. |
| FP08 | “All FA01–FA24 expected outcomes are written down.” | T §§12–13 fixtures are unexecuted; policy needs independent approved oracles and exact-package decisions, execution later needs authentic results. |
| FP09 | “The orphan register is empty and every section has a test family.” | T §12 requires independent source-first/reverse branch reconciliation, all nine fields and material variants; author-generated emptiness is not completeness. |
| FP10 | “AG-01/AG-02 were CLOSED_AT_SPEC_LEVEL, therefore F1 policy is approved.” | AF assesses corrective designs only; T §§1,12,15 keep separate preapproval decisions unresolved. |
| FP11 | “An emergency compromise tabletop succeeded; revocation and recovery policy is settled.” | T §§2 J–P,8,10 require all seven types, known/unknown/outage/fresh recovery and independently approved mandate/criteria; one exercise is not the complete policy decision. |
| FP12 | “Security approved, privacy will follow, and F4 can be assumed.” | T §14 conjunctive affected-domain sign-off and §§12,15 dependencies prohibit majority/conditional permission over unresolved denial. F4 execution is later, not presumed done. |

A future reviewer may approve an exact bounded policy package without claiming operational validation, provided all applicable independent decisions and policy-stage coverage/oracles actually exist. Requiring real production drills as a prerequisite to discussing or approving their policy would be the opposite error.

## 8. False-implementation matrix — all six requested activities

For every row, T §16 expressly withholds authority. A G1.3 requires a separate decision specifying scope, environment, activity, lawful data, safeguards, independent reviewers, stop conditions and exclusions; passing preapproval is necessary but not sufficient. No such decision is supplied here.

| Activity | Engineer's misleading inference | Required boundary and lawful future stage |
| --- | --- | --- |
| Build trust-root code | “BIND and policy lifecycle are detailed enough to implement.” | T §§1,9,16 are design only, not schema/API instructions or authorization. Any isolated implementation/test tooling must be explicitly authorized after applicable policy approvals, distinct from deployment. |
| Create issuer registry | “Dossier B instructs us to seed the root table now.” | T §3.1–2 requires independently legitimate governance and separately authorized work; intake is not active trust. A DB row cannot create authority. |
| Onboard workshop | “Existing verified directory/QR plus F1 readiness permits attestation onboarding.” | T §§3–5,16 require independent issuer, mandate, human and competence checks in later authorized work. Existing association is not job verification. |
| Onboard manufacturer | “Official domain and a knowledge-operator label satisfy the proposed AUTH route.” | T §3 and S §4 require independent issuer/channel, edition/artifact, scope/rights and review; bounded AUTH still cannot grant composite OEM authority. |
| Create reviewer credentials | “The five external-review roles authorize accounts and keys.” | T §§7,14 explicitly create neither people nor credentials; future issuance requires approved eligibility, custody, independent records and specific authorization. |
| Start field verification | “Policy preapproval establishes inspection competence and permission.” | T §§1,5,15–16 and A G1/G7 retain F2 method/competence, F3 lawful acquisition and separate field-work scope. No real bike or issuer is verified by a fixture. |

## 9. Cross-gate drift matrix

| Boundary | Attempted drift | Preserved contract / future evidence obligation |
| --- | --- | --- |
| F1 → F2 | Authentic workshop statement becomes installation or present condition | T §§1,5,12; S BIKE-ID/INSTALL/EVENT/OBSERVE remain separate. Validate physical subject/slot/generation, method and time through independently approved field work. |
| F1 → D01 | Authentic manufacturer becomes exact OEM_VERIFIED configuration | T §3/BIND, §12 B-MFR; C V2.1 §§6,12 and V2.2 §1 preserve jointly scoped closure, namespaced SourceRef/full AuthorityDecisionKey. One design field cannot fill missing code/market/variant or prove a bike. |
| F1 → D09/F3 | Audit requirement overrides deletion, transfer or lawful replay | T §11; P §§6–9,12–16 and C §§8–9 separate retained values, full semantic closure, current permission and stored display. Lawful audit is not infinite retention. |
| F1 → F4 | Scope map or tabletop proves globally linearizable denial | T §§8,11–12; C §§7–9 require negative dependencies and actual start/commit/serve/release proof, per-chunk/export/AI/copy fencing. Runtime evidence remains absent. |
| F1 → F5/D10 | “ACTIVE” or authenticated label works on every supported client | T §§9,14; V §§4–14 require explicit saved configuration, version/epoch and consumer semantics; released binaries and caches need actual evidence. |
| F1 → ownership/lifecycle | Retained transition or new owner inherits prior private proof | T §§1,11,13 FA23; O redacts evidence links, serials and actor metadata. Recorded lifecycle authority is not physical verification or transferred access. |
| F1 → legacy sources | QR, OCR, manufacturer operator or projected label becomes unified verifier | T §§1,12–13; I/E/L maintain writer/namespace and primary-evidence boundaries. `owner_recorded`, maintenance tier and provenance remain distinct. |
| F1 → pilot outcomes | N5 partial link/hash observations become authenticated OEM scope | T §3 final paragraph and §12; N5 §§2–3,10,14 retain unknown issuer/edition/market and partial observations only. Same-family sources do not multiply authority. |
| F1 → Health/global closure | Five narrow passes union into production or numeric eligibility | T §§12,15–17 and A G6 retain separate effective matching-scope dependencies, D02/D04–D08 including D06, and a separate global closure decision. V9 `9.0.0` is unchanged. |

## 10. Organizational independence, open-world limits and collusion

### Organizational attacks

| Relationship | Adversarial construction | Correct assessment under T §§4,6,14 |
| --- | --- | --- |
| Same company | Another department approves originating workshop's claim | Different staff may perform lawful ordinary roles, but required approver cannot share originating business interest. Department labels do not cure that. |
| Parent/subsidiary | Separate registration hides common beneficial/control interest | Assess actual ownership, control, incentives and mandate chain. Uncertain independence blocks; legal-person distinctness alone does not pass. |
| Dealer/manufacturer | Dealer logo is treated as unlimited delegated OEM authority | Independently establish grantor and bounded dealer mandate; independently assess reviewer interest. Authentic dealership is neither all-claims authority nor independence. |
| Contractor | Paid reviewer claims independence because not an employee | Payment, contingent fee, liability, influence and representation require declaration/adjudication. No blanket ban on every paid expert is specified, but mandatory separation cannot be waived. |
| Affiliated workshop | Reciprocal reviewers trade approvals and hide common sponsor | Source/control graph and financial/organizational declarations must expose dependence; credible unresolved collusion suspends support. |
| Manager/subordinate | Manager orders a favorable “independent” decision | Hierarchy is not mandate or independence; pressure/reporting leverage require independent review/recusal. Rubber-stamping is prohibited. |
| Outsourced reviewer | Agency changes logo/accounts but originating business controls decisions | Account and actual human/controller/business bindings matter, not outsourcing label. Evidence of control must be inspectable lawfully. |

**Open-world analysis.** AUTH resolves one proposed issuer/use; it does not certify the registry as a census of all manufacturers, workshops or relationships. Unregistered is not fictitious. Unrecorded relationships are unknown, not proven independent. New external facts can affect a negative premise or scope: T §8 and C §§6–7 require conservative discovery, change control and intersecting dependency invalidation. A closed manifest is a bound decision's dependency claim, not a claim to know the entire world.

This distinction permits legitimate new issuers to seek independent bounded admission. It also prevents a registry operator from excluding an inconvenient external contradiction simply because its source is not a member. Admission, admissibility, independence credit and conflict disposition remain different questions; T §12 B-IND/B-MIX preserves contrary admissible facts. Truly unbounded uncertainty may force global new-authority denial without banning safe selection or independently lawful historical display.

**Collusion analysis.** Two distinct humans can collude; two independent legal entities can conceal financial control; an authentic issuer can knowingly lie. T §1 explicitly acknowledges this, dossier A requires residual analysis, §6 requires interests/recusal, §11 preserves dissent, and FA19 requires suspension for unresolved credible collusion rather than signature-based approval. These are detection, accountability and containment requirements, not a proof of honesty.

Future assurance must challenge hidden common ownership, reciprocal approvals, fabricated assessor evidence, controlled recovery channels and auditor capture. Independently established facts, not only declarations, must support eligibility/control claims. Proven invalid acts are rejected; suspected collusion is not itself proof that every underlying mechanical statement is false. Unknown impact is enclosed conservatively. R F1/F7 remain real operational risks even if all proposed text is adopted.

**Acceptance theater analysis.** A large binder may contain polished charters, names, signatures, hashes and charts while no external issuer control or real staffing has been demonstrated. T §§11–12 require authentic evidence, same-candidate decisions, all materially different branches, independently approved oracles and observed results at the appropriate later stage. Review must compare source obligations to evidence, not merely check table length. Neither this review nor T supplies that binder or proves the future reviewers cannot be deceived.

## 11. Positive-path sanity check — bounded AUTH remains reachable

The following is a **logical future path**, not a fabricated issuer, selected method, appointed reviewer, executed fixture or work authorization. It checks satisfiability of the policy rather than claiming the prerequisites exist.

| Stage | Required future condition | Permitted bounded result / forbidden leap |
| --- | --- | --- |
| 1. Policy preparation | Independent competent reviewers inspect governance entitlement, lawful methods, competence/separation/custody, incidents, A–P dependencies and exact policy revision | Further design review is possible now. No real root is created; unresolved dossiers remain unresolved. |
| 2. Policy preapproval | Eligible independent reviewers actually accept the applicable exact policy package, scoped criteria and oracles; resolve affected domain dissent/denials | Policy decision only. No final F1/F4 runtime PASS is demanded to authorize the work that could produce it. No automatic implementation. |
| 3. Separate narrow authorization | Accountable authority issues A G1.3 scope/environment/activities/rights/safeguards/reviewers/stops/exclusions | Only those future activities may begin. Operational acceptance and deployment are not inferred. |
| 4. Issuer admission candidate | Independently establish issuer identity/channel and legitimate scoped grantor chain with current validity; governance entitlement cannot derive from candidate assertion | Candidate remains inactive pending all checks. A previously unregistered but legitimate issuer is not categorically excluded. |
| 5. Exact artifact AUTH route | Either validated authorized issuer signature **or** independently established issuer-controlled retrieval/confirmation binds exact bytes/edition/scope; completeness/qualifiers, rights and availability pass | Signature is not mandatory when the approved non-key route applies. Rehosted bytes remain derivatives, not a new issuer. |
| 6. Human decision | Lawfully proofed, competent verifier and distinct competent independent approver assess the identical immutable candidate with valid mandates, controls and conflicts resolved | Eligible bounded AUTH may be accepted. Any candidate/policy/scope/dependency change invalidates pending acts. |
| 7. Authorized bounded activation/use | Separate future activation plus all current validity, revocation, dependency and security checks for the actual requested use; integrated F4/F5 proof where claimed | Only the proven artifact/issuer/mandate scope may support AUTH. No installation, present condition, composite OEM or Health inference. |
| 8. Compromise and recovery | Impose complete/enclosing denial immediately; independently establish uncompromised route and safe scope, new candidate and fresh full review | Genuine recovered bounded support can become usable under a new decision. Old approvals/signatures never resurrect. |
| 9. Independent acceptance | Authentic positive and negative controls, lawful real issuer/competence/custody evidence, full branch reconciliation and matching-scope dependencies are independently assessed | Operational F1 acceptance may only be considered then. Separate D03/global decisions remain necessary. |

**Always-deny counterexample:** A system rejects every poisoned candidate and every valid independent AUTH candidate. It fails T §12 F1-T1 and F1-T2 valid control, T §13 final paragraph and §11 restored bounded positive control. A recovery process that never permits a genuinely established new safe scope likewise cannot claim those controls passed. Denial-only operational adequacy also fails dossier P/A §4.1.

**Scope-expansion counterexample:** A valid future issuer passes bounded AUTH for one edition and named claim class/market. A request for another market, another edition, physical installation or OEM composite mapping still lacks its own predicates. Permitting the first and denying the second is the intended positive path, not inconsistent treatment.

**Limits:** A legitimate applicant may still be unable to supply lawful proof, suitable independent staffing or an approved method. That particular request remains insufficient/pending with lawful attributed reporting where permitted; the policy does not promise universal verification. These are existing F6/F7 burdens to assess, not a reason to invent exemptions or an assurance of universal availability.

## 12. Final boundary and review disposition

Continue independent review of the proposed policy choices; do not treat the absence of a new textual defect as acceptance of those choices. All sixteen dossiers need actual independent dispositions, and the concrete execution manifest/oracles need independent reconciliation before affected authorized execution. Subsequent operational evidence must show bounded successes as well as correct denials.

This review approves no real policy, authenticates no issuer, appoints no reviewer, creates no credential, account or trust root, grants no workshop/manufacturer/Health authority, performs no runtime verification and authorizes no implementation or field work. It changes no prior closure status or normative source. No claim is made that credentials or organizations cannot exist elsewhere; none is established by this review.

## 13. Final status — exactly fourteen fields

F1_PREAPPROVAL_REVIEW_STATUS: DOCUMENT_REVIEW_NO_NEW_NORMATIVE_DEFECTS

NEW_CRITICAL_FINDINGS: 0

NEW_BLOCKING_FINDINGS: 0

NEW_HIGH_FINDINGS: 0

NEW_MEDIUM_FINDINGS: 0

NEW_LOW_FINDINGS: 0

NORMATIVE_CORRECTIONS_REQUIRED: 0

F1_POLICY_APPROVED: NO

F1_RUNTIME_VERIFIED: NO

F1_OPERATIONALLY_ACCEPTED: NO

F1_GLOBAL_CLOSURE: OPEN

D03_GLOBAL_CLOSURE: OPEN

IMPLEMENTATION_AUTHORIZED: NO

RUNTIME_VERIFICATION: NOT_EXECUTED