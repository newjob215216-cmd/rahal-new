# Health V2 — D03 F1 trust-root preapproval readiness

**DESIGN ONLY — proposed independent approval requirements, not approved policy or authority.** This package specifies what must be decided before future F1 trust validation may begin. No policy decision, identity method, qualification, governing organization, credential technology, person or issuer is selected here.

## 1. F1 PURPOSE

F1 covers issuer trust-root governance, issuer/channel bootstrap, mandate scope, human identity proofing, reviewer competence and separation, conflict/recusal, credential custody, compromise handling, revocation, recovery and auditability. Its purpose is to prevent a registry, administrator, originating business or nominal account count from manufacturing its own authority.

F1 does **not** prove manufacturer technical truth, workshop mechanical truth, motorcycle installation, current condition, Health, OEM catalog authority or physical inspection. An authentic issuer can be wrong. A valid signature can bind a false statement. Human separation reduces some risks but cannot prove absence of collusion or dishonest observation.

**Source key and inspected boundaries.** References are repository-relative; section references identify controlling obligations rather than external authentication. Dependency inspection is of relevant contracts, not a fresh audit of production implementations.

| Key | Source | Preserved boundary |
| --- | --- | --- |
| S | [D03 verification-policy specification](health-v2-d03-verification-policy-specification.md) | Especially §§4,10–12,14–17,20–25,28–30: AUTH, scoped mandates, actual distinct humans, denial, lawful evidence and open approvals. |
| R | [D03 verification-policy adversarial review](health-v2-d03-verification-policy-adversarial-review.md) | §4 F1 is BLOCKING and unestablished; §3 attacks and F6/F7 remain acceptance obligations, not permission to weaken safeguards. |
| A | [D03 acceptance gate](health-v2-d03-acceptance-gate.md) | §1.1 branch reconciliation; §2 G1–G7; §3 F1 aspects 1–17 and F1-T1–T3; §4.1 legitimate-service/triage obligations. |
| AR | [Acceptance-gate adversarial review](health-v2-d03-acceptance-gate-adversarial-review.md) | AG-01/02 identified coverage and adequacy gaps; a section citation is not evidence of a tested branch. |
| AF | [Final acceptance-gate adversarial review](health-v2-d03-acceptance-gate-final-adversarial-review.md) | §§2–6 assess corrective designs CLOSED_AT_SPEC_LEVEL only; no completed manifest, preapproval, operational closure or work authorization. |
| C | [D01 V2.2 authority/security contract](health-v2-d01-catalog-authority-specification-v2-2.md), incorporating [V2.1](health-v2-d01-catalog-authority-specification-v2-1.md) | Exact jointly scoped authority, full AuthorityDecisionKey and namespaced SourceRef, distinct-human immutable candidate binding, negative dependencies, four clocks, no resurrection and actual-release ordering. |
| P | [D09 privacy/replay contract](health-v2-d09-manifest-privacy-replay-closure-audit.md) | Lawful retention, replay feasibility, stored-result display and current disclosure are separate. Digests do not supply retained proof or permission. |
| V | [D10 compatibility contract](health-v2-d10-compatibility-versioning-closure-audit.md) | Saved configuration and explicit version/epoch/consumer semantics; V9 `9.0.0` immutable; released clients not proven safe by checked-in types. |
| O | [Ownership-transfer privacy](ownership-transfer-privacy.md) and [component lifecycle](component-lifecycle.md) | Private evidence, serials and actor metadata do not transfer; recorded lifecycle authority is not observed installation authority. |
| I | [Repository authority evidence inventory](health-v2-repository-authority-evidence-inventory.md), especially §§1,3–7 | Workshop QR/identity, knowledge-operator labels, OCR and owner writes are not a unified claim verifier or real issuer proof. |
| E | [D03 evidence-verification closure audit](health-v2-d03-evidence-verification-closure-audit.md) | §§2–8 workshop/manufacturer boundaries and §11 inherited fixtures remain applicable. |
| L | [D03 legacy-contamination audit](health-v2-d03-legacy-evidence-contamination-audit.md) | §§3–7 label/writer/reader and successor/transfer firewalls; no legacy promotion. |
| N | [T-N5 authentication gate](health-v2-d03-t-n5-authentication-gate.md) | Partial link/byte observations, same-family publications and unresolved edition/applicability cannot become authenticated OEM scope. No source is reacquired here. |

**Established source constraints versus new readiness proposals:** “Established” here means required by the existing design sources, **not operationally approved or implemented**. Their fail-closed, distinct-human, exact-binding, no-bypass, privacy and no-resurrection constraints are inherited unchanged. The A–P approval dossiers, role-level allocation, inspection records and lifecycle organization below are **proposed approval requirements** that independent reviewers must accept or explicitly return for revision. They do not settle the open choices they describe. No proposal may weaken S/C/A; unresolved cross-contract permission conflict denies the affected use.

Preapproval is a decision about the exact policy package. Trust validation additionally requires A G1.3's separate constrained-work authorization specifying scope, environment, permitted activity, lawful data, safeguards, qualified independent reviewers, stop conditions and exclusions. Neither this document nor eventual preapproval authorizes implementation, field acquisition, runtime verification or deployment automatically.

## 2. REQUIRED POLICY DECISIONS

Each A–P row is an unresolved proposed approval dossier, with the eight requested fields. Role labels are responsibility proposals, not appointments; “independent” excludes the dossier author, implementer and interested originator. Evidence below is **required future evidence**, not supplied evidence. Decisions must bind policy revision, scope, reasons, dissent, effective validity, review triggers and a protected independent decision record. No universal approval duration is invented.

| REQUIREMENT | WHY_REQUIRED | RESPONSIBLE_ROLE | INDEPENDENT_APPROVER_ROLE | REQUIRED_EVIDENCE | FORBIDDEN_SHORTCUT | DEPENDENCIES | APPROVAL_EXPIRY_OR_REVIEW_TRIGGER |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A. Approve trust-root governance: accountable charter, admission/removal powers, independent oversight and limits | A root must not validate itself | SECURITY governance proposer; OPERATIONS accountability proposer | Independent SECURITY plus relevant PRIVACY/LEGAL | Proposed charter, power/interest map, independent approval provenance, residual collusion analysis | Admin seed row, executive instruction or this document creates trust | S §4/§29; A G1; lawful governance evidence | Governing authority, powers, jurisdiction, conflict or policy change; independently set validity |
| B. Approve issuer registry governance: controlled admission, exact revisions, integrity and denial when uncertain | Poisoned registry contaminates many claims | SECURITY registry-policy owner; DATA/PLATFORM custodian designer | Independent SECURITY; independent DATA/PLATFORM for controls | Admission/change ledger design, separation, integrity assessment and poisoned-registry review plan | Registry signature authenticates its own membership; manual DB edit grants authority | A, C, D, I, N, O | Custodian/control/schema-of-meaning change, integrity uncertainty, unauthorized write or loss of authoritative availability |
| C. Approve issuer identity proofing and independently established channels | Upload contacts and branding are circular evidence | SECURITY issuer-proofing proposer | Independent SECURITY; PRIVACY/LEGAL for lawful acquisition | Accepted-method criteria to be decided, issuer/channel provenance, challenge/retrieval binding requirements and fake-issuer controls | Domain, URL, QR, logo, checksum, reputation or source count alone | A, B, D, N; F3 rights preapproval | Issuer legal/control change, channel/key change, contradictory identity or method invalidation |
| D. Approve delegation/mandate scope and chain validation | Authentic employment or key possession is not unlimited authority | OPERATIONS mandate-policy proposer; MECHANICAL scope proposer | Independent SECURITY and relevant MECHANICAL | Grantor authority evidence, full chain, claim classes, market, permitted acts, validity, redelegation limits and withdrawal chain | Employee/title/dealer status supplies mandate; delegate exceeds grantor | A–C, E, F, L | Grantor withdrawal, expiry, market/class/scope change, forged link or revoked parent |
| E. Approve human identity proofing and accountable act binding | Accounts do not establish distinct real humans or control | SECURITY human-proofing proposer | Independent SECURITY and PRIVACY/LEGAL | Lawful method selection rationale, same-person/multiple-account and account-control assessment, recovery and explicit-human-intent procedure | Two accounts, shared login, bot signature or manager assertion equals two humans | A, H, I, N; F3 identity-data rights | Identity/control uncertainty, account recovery, changed proofing method or suspected impersonation |
| F. Approve competence assessment by procedure and domain | Identity/title does not demonstrate ability to judge this claim | MECHANICAL competence proposer; SECURITY for trust-control competence | Independent competent MECHANICAL or SECURITY assessor for the domain, plus independent approval | §5 information, assessor authority, scope/limits, evidence evaluation and review criteria | Invented license/years threshold; workshop registration, engineer or admin title suffices | D, E, H; relevant F2 procedure policy | Procedure/scope change, qualification withdrawal, demonstrated error or independently set review interval |
| G. Approve human separation and staffing/control tests | Apparent plurality can hide one person or interested business | OPERATIONS staffing proposer; SECURITY separation designer | Independent SECURITY and relevant MECHANICAL | §4 role/control graph, actual-control proof criteria, same-candidate acts, unavailable-reviewer plan | Self-approval, organizational departments as independent sources, staffing waiver | D–F, H, I | Role/control/employment change, staff unavailability, collusion indication, candidate change |
| H. Approve conflict declarations and recusal adjudication | Financial/personal dependence can invalidate independence | OPERATIONS conflict-policy proposer | Independent SECURITY and PRIVACY/LEGAL; MECHANICAL for claim effects | §6 declaration categories, adjudication/replacement process, dissent and recusal records | Disclosure itself cures disqualifying conflict; manager waives independence | D–G, N | Every candidate and decision; newly discovered interest, prior participation or commercial pressure |
| I. Approve credential custody without choosing technology here | Stolen/shared credentials impersonate people and roots | DATA/PLATFORM custody-control proposer | Independent SECURITY and PRIVACY/LEGAL | §7 issuance/storage/access/rotation/lock/recovery/audit control assessment and future drill plan | Shared secret, vendor badge or algorithm name proves human authority | A–H, J–P; lawful custody data | Custodian/platform/access change, rotation/recovery, compromise or control failure |
| J. Approve key and trust-component compromise policy | Scope uncertainty cannot retain positives | SECURITY incident-policy proposer; DATA/PLATFORM impact designer | Independent SECURITY; independent DATA/PLATFORM and PRIVACY/LEGAL within remit | Seven §8 cases, known/unknown scope oracles, dependency and notice validation, outage branches | Cached positive TTL; guessed narrow blast radius; replacement before denial | B–I, K–P; C §§7–9; later F4 | Notice, suspected loss of control, unknown scope, outage, newly discovered dependency |
| K. Approve emergency denial mandate and limits | Immediate negative protection must not create a positive grant | OPERATIONS emergency-mandate proposer; SECURITY scope designer | Independent SECURITY and accountable independent OPERATIONS authority, not the operator | §10 mandate, invoking-actor proof, allowed denial scope, escalation and post-act review rules | Invent emergency authority now; emergency verification or unilateral restoration | A, D, E, I, J, L, N, P | Mandate expiry/revocation, actor/scope change, each use and failed notification/review |
| L. Approve revocation authority, lineage and denial propagation | Withdrawal must block new reliance without erasing history | SECURITY revocation-policy proposer; DATA/PLATFORM dependency designer | Independent SECURITY; PRIVACY/LEGAL for history; independent platform assessor | Target/scope/time/reason record, negative-dependency closure, denial-before-reliance and outage drill design | Delete history, wait for successor, treat inaccessible proof as fraud | D, J, K, N; C §§7–9; F4 integration | Withdrawal, correction, expiry, compromised parent or missing dependency/availability |
| M. Approve reinstatement only through fresh independent candidate | Recovery cannot resurrect compromised/retired approval | SECURITY recovery proposer; OPERATIONS staffing proposer | Fresh independent SECURITY and relevant MECHANICAL/PRIVACY/LEGAL approvers | Old/new lineage, new proofing/mandate/custody checks, current scope/rights and independent fresh review | Flip old status to active, reuse signature, recover with compromised channel alone | C–L, N–P; later F4/F5 evidence | Every recovery; any changed candidate/dependency; renewed compromise |
| N. Approve auditability and lawful evidence handling | Uninspectable decisions or unrestricted identity logs cannot be accepted | OPERATIONS evidence owner; DATA/PLATFORM audit designer | Independent PRIVACY/LEGAL and SECURITY; independent AUDITOR assessment | §11 envelope, append-only decision design, access/copy/retention/erasure inventory, dissent and protected bindings | Live credentials in package, immutable means retain forever, digest equals evidence | P/C privacy; O; all A–M decision records | Rights/purpose/epoch/retention change, missing/corrupt evidence, new linkability or audit finding |
| O. Approve policy/registry/mandate change control | Approval of yesterday's candidate cannot authorize changed scope | SECURITY policy owner; DATA/PLATFORM version-control designer | Independent SECURITY and each affected domain approver | Pinned versions, before/after diff, impact/negative-premise map, re-review and rollback lineage | Mutable “latest,” grandfathered positives, rollback revives retired decision | A–N, P; C §7; A §1.1/G5 | Every substantive policy, oracle, fixture, source, scope or candidate change |
| P. Approve incident response and operational adequacy | Safe denial alone is not staffed investigation or recovery | OPERATIONS incident-response proposer; SECURITY investigation proposer | Independent OPERATIONS/SECURITY; PRIVACY/LEGAL and MECHANICAL as affected | Escalation/capacity/communications plan, §8/§10 drills, dissent, protected notices, recovery and residual-limit review | Timeout clearance, silence means healthy, pressure grants verification, fabricated SLA | A–O; A §4.1 triage; F3/F4/F5 dependencies | Every incident, exercise finding, staffing/outage/capacity change and independently set review interval |

## 3. TRUST-ROOT BOOTSTRAP

**Proposed future process; none of these steps has been performed.** S §4 establishes the required independent route; this section structures its future approval evidence.

1. Establish independently approved governance and registry/proofing policies first. The bootstrap dossier must explain **why the proposed governing authority is entitled to approve the root**, with external accountability evidence assessed outside the candidate's control. A registry cannot attest its own governance. If that chain terminates only in self-assertion, stop; governance legitimacy remains unresolved, not a seeded trust assumption.
2. Obtain separate constrained-work authorization and applicable F3 lawful acquisition/identity-data approval. Identify the issuer candidate and exact proposed use; no issuer entry becomes active from intake.
3. Independently resolve the issuer identity under the approved method. Derive the channel from that resolution, not merely the upload's address/telephone/domain. Assess channel control, compromise, mandate origin and the independence of the assessment.
4. Bind the artifact by either S AUTH's validated issuer signature route **or** independently established issuer-controlled retrieval/confirmation route. Do not require a certificate where the approved channel route does not use one; do not let an optional certificate bypass issuer/channel proof. Record route and all checks.
5. Verify complete content, edition, claim locations/qualifiers and scope. Preserve derivation/origin relationships. Independently validate every delegation link and permitted act. Missing market/class/validity is not a wildcard.
6. A competent verifier reviews the exact immutable candidate and failed predicates. A distinct competent independent human approver accepts or refuses that **same** candidate. Changing any artifact, field, policy, edition, scope, mandate or dependency invalidates pending approvals and creates a fresh candidate.
7. Only after a separately authorized future activation decision and current checks may a validated root support its bounded AUTH use. Keep later revocation/security barriers and expiry checks in force; approval does not certify physical or technical content. A successful future fixture does not activate a real issuer.

**Mandatory bootstrap binding record (BIND):**

| Dimension | Required future binding; unknown disposition |
| --- | --- |
| Issuer identity | Protected issuer reference, legal/accountable identity, proofing method/version, assessor, evidence provenance and decision. Unknown identity blocks AUTH. |
| Independently validated issuer channel | How discovered independently, control proof, retrieval/confirmation/challenge evidence, custodian, time and failure state; upload contact alone is insufficient. |
| Key/certificate where applicable | Identifier and issuer binding, authorized purpose, validity, chain, custody and compromise/revocation checks; never private key bytes. Explicit approved non-key route where applicable, not an AUTH exemption. |
| Scope and market | Allowed acts, domain, jurisdiction/named market, exclusions, subjects and applicability boundaries; no GLOBAL/locale/name expansion. |
| Claim classes | Explicit design, identity, event, installation or observation classes allowed by mandate; separate MFR/EVENT/INSTALL/OBSERVE predicates still apply. |
| Validity | Effective bounds with precision/timezone, proofing/approval dates and knowledge time; unknown validity fails required use, not infinity. |
| Delegation | Grantor authority, grantee, each chain link, permitted redelegation, class/market/time limits, parent withdrawal and revocation lineage. |
| Compromise state | Last authoritative assessment, notices, affected intervals, known/unknown scope, check availability and dependency generation; outage cannot pass. |
| Revocation | Issuer/key/channel/mandate/decision targets, current authoritative status, reason, knowledge/effective times, barrier and investigation lineage. |
| Exact artifact binding | Immutable candidate ID/revision, namespaced SourceRef, content and claim-region binding, completeness/exclusions, origin/derivation graph, rights and availability. |
| Edition and digest | Independently confirmed edition/issuance identity and digest of exact reviewed bytes/attestation; matching digest alone authenticates neither issuer nor meaning. |
| Retrieval chain | Original and intermediate locators, acquisition actors/times, transfer/transform steps, integrity comparisons, independent channel confirmation and lawful retained evidence. |
| Reviewer | Protected real-human binding, role, procedure-specific competence, mandate/scope/validity, conflicts/recusals, explicit act, exact candidate and findings. |
| Approver | Separate human/control/business-interest assessment, independent competent mandate, explicit same-candidate decision, dissent, time, limits and expiry/review triggers. |

Rehosted exact bytes, transformed copies and excerpts remain derivatives, not additional manufacturers. Source reputation and **source count**, as well as upload contact details, domain branding, URL, QR, logo, checksum and admin-created status, are explicitly prohibited as root proof alone or in combination without AUTH. N's partial source-text and digest observations stay partial; none of its pilot dispositions changes.

## 4. HUMAN SEPARATION

Role eligibility is not account creation. Future proofing must distinguish accountable human identity, account/controller, organization/business interest, role, competence and mandate at the act time. Protected identifiers may replace public names, not the underlying verification. No identity method is selected here.

For substantive verified promotion, S §§10/24 require a verifier independent of submitter/performer and a **distinct human approver** independent of both, verifier and originating business interest. An observer may record their own observation but cannot call their own check an independent second observation; required other-human review/approval remains. Evidence-source independence is different from reviewer independence.

| Role | CAN | CANNOT | REQUIRED IDENTITY | REQUIRED COMPETENCE | SEPARATION REQUIREMENT | CONFLICT RULE | AUDIT RECORD |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SUBMITTER | Submit attributed claims and authorized artifacts; correct via new revision | Approve own promotion or confer issuer status through upload | Accountable submitter/controller and represented organization under approved lawful method; not presumed qualified | Submission/provenance understanding only; no verifier competence inferred | Kept separate from independent verifier/approver for candidate | Declare claimant, financial and organizational relationships; route to independent review | Actor/controller, origin, rights, submission time, exact bytes/revision, corrections and declarations |
| PERFORMER | Attest only work/observation actually performed in authorized scope | Independently verify or approve own work; enlarge method scope | Protected real-human operator and valid affiliation/mandate at event time | Approved procedure-specific information assessed under §5; no title substitute | Separate independent verifier and approver; performed work remains one origin | Declare payment/employment, claimant relation and involvement; no self-review cure | Subject/job/slot/generation, method, limits, event/attestation time, artifacts, mandate and interests |
| VERIFIER | Inspect provenance, scope and predicates; refuse or recommend same-candidate approval | Approve own verification; fill absent facts; act outside competence | Proofed accountable human, account-control and valid delegated role binding | Assessed trust/mechanical competence for exact procedure and claim | Not submitter/performer; separate from approver; no nominal two-account substitution | Declare §6 categories; recuse when independence/competence impaired; uncertain independence blocks | Candidate/policy, checks, evidence, reasons, failed predicates, qualifications, conflicts and time |
| APPROVER | Independently accept or refuse precise verifier findings and candidate | Rubber-stamp a subordinate, self-approve, expand scope or approve changed candidate | Distinct real human with independently established control and approval mandate | Ability to assess relevant evidence, procedure and separation, within assessed scope | Independent of verifier, submitter, performer and originating business interest | Disqualifying interest requires recusal, not merely disclosure; management rank supplies no exception | Same-candidate decision, independent mandate/competence, separation proof, dissent, validity and time |
| REVOKER | Suspend reliance/record withdrawal within mandate; emergency negative act only under §10 | Grant verification, erase history or restore old decision | Accountable proofed actor with separately approved denial/revocation mandate; no assumed appointment | Scope/impact and incident procedure competence | Negative emergency need not await second signature; later assessment/restoration independently staffed | Declare involvement; conflicted actor cannot adjudicate their own exoneration or restore trust | Target, reason, evidence, known/unknown scope, times, barrier, notifications and later independent review |
| AUDITOR | Inspect authorized minimized records, trace separation and recommend correction | Mutate approvals, grant credentials or obtain unbounded private access | Independently mandated accountable human with purpose-bound access | Assessed governance/security/privacy or mechanical audit competence for remit | Cannot audit own authored controls/decision as independent assurance | Prior participation and interests declared; replace conflicted auditor | Access purpose, package/version, findings, dissent, limitations and independent disposition |

Mandatory attacks: same person/two accounts fails distinct-human proof; two accounts controlled by the same organization do not establish independent business interest or independent sources; service-account signatures are not human intent; delegation beyond mandate fails; manager/subordinate relationship alone grants no independent authority; a workshop cannot supply its own required independent promotion approval; manufacturer employment cannot authorize claims outside a validated mandate. If control relationships or staffing cannot be established, promotion stays blocked. No general ban on all same-organization activity substitutes for the finer source/role requirements; in particular the required approver must remain independent of the originating business.

## 5. COMPETENCE POLICY

Required competence **information**, not invented qualifications:

| Separate axis | Information independent assessors must evaluate |
| --- | --- |
| Identity | Who actually performed/reviewed the act; proofing evidence and controller binding, kept private as required. |
| Role | What function they may perform; role-grant origin, accountability and separation restrictions. |
| Competence | Relevant documented training, experience, demonstrated assessments/work samples, method familiarity, error/disciplinary limitations where lawful, instrument/calibration understanding where relevant; independently checked provenance, assessor competence and evaluation rationale. No particular credential, degree, license, years, exam or pass score is prescribed. |
| Mandate | Who validly delegated which acts and why the grantor had that authority; competence cannot self-create mandate. |
| Scope | Claim class, attribute/method, subject domain, market/jurisdiction, equipment and limitations; trust-control expertise is not mechanical inspection competence. |
| Validity | Effective interval and review/withdrawal status of each separate axis, relevant method changes and incident triggers; no generic lifetime qualification. |

Independent MECHANICAL reviewers must propose and approve mechanical criteria; SECURITY reviewers do the equivalent for issuer/control/custody assessment. PRIVACY/LEGAL must approve acquisition and use of sensitive qualification/identity information. Independent assessors must themselves have established competence/mandates through approved governance, not circular mutual attestations. Missing criteria, assessor eligibility, lawful information or current evidence blocks the affected act. Qualification appeal/reassessment requires independent review and preserves adverse findings lawfully.

Workshop registration is not mechanical competence; manufacturer employment is not all-claims authority; “engineer” does not prove physical motorcycle inspection authority; admin status is not evidence-verification competence. Completing a course or possessing a certificate is merely evidence to assess, never an automatic D03 grant.

## 6. CONFLICT / RECUSAL

Proposed declaration policy requires a candidate-specific declaration before assignment and at decision, renewed on relevant change, for each reviewer/approver and relevant custodian/auditor:

| Mandatory category | Declaration and recusal consideration |
| --- | --- |
| Financial interest | Payment, ownership stake, incentive, contingent fee, liability or benefit from approval/denial. |
| Employment | Current/relevant employment, reporting lines, management control and disciplinary leverage. |
| Ownership | Claimant business, motorcycle, component, issuer or service interests. |
| Family/personal relationship | Relationship capable of impairing independence, collected only to lawful necessary detail. |
| Workshop/manufacturer relationship | Employment, contracting, sponsorship, supplier/dealer or organizational control relationship. |
| Claimant relationship | Representation, paid advice, advocacy or other dependence on claimant. |
| Prior participation | Authorship, submission, performance, verification, policy/control implementation or earlier disputed decision. |
| Commercial pressure | Sales targets, urgency, executive demands, subscription incentives, retaliation or capacity pressure. |

Declaration is not a waiver. Mandatory separation failures require recusal. For other material or uncertain conflicts, stop the affected decision pending independent adjudication under an approved conflict policy; the potentially conflicted reviewer cannot declare themselves independent. Acceptable disclosure details, materiality criteria and lawful retention remain approval items, not chosen answers.

Recusal records the protected reason/category, candidate/version, affected prior acts and time; restricts the person from the affected adjudication; assigns a genuinely independent competent replacement through approved operations; and re-reviews affected findings without inheriting invalid approval. Preserve dissent and invalidate/suspend affected positive reliance where required. If no replacement exists, keep the candidate pending/insufficient, provide only lawful attributed reporting, and record staffing/availability limitations. No queue timeout, business pressure or reviewer shortage creates approval. Later assignment does not backdate the review.

## 7. CREDENTIAL CUSTODY

These are vendor-neutral approval requirements. No provider, algorithm, certificate authority, hardware, authentication method, real key, secret or account is chosen or created.

| Control | Proposed required approval evidence and boundary |
| --- | --- |
| Issuance | Valid issuer/human identity, mandate/competence/separation checks, purpose/scope/validity, accountable issuer/custodian and independently reviewed issuance record; no self-enrollment to authority. |
| Storage | Confidentiality/integrity and access design covering live, backup, recovery and exported copies; protected custody inventory; no private credentials in audit prose or repository. |
| Access | Least privilege, individual accountable act/control binding, separation of custodians from approvers, access review and explicit human intent; automation cannot impersonate independent human decisions. |
| Rotation | Versioned old/new credential lineage, independently validated replacement binding, bounded authorized overlap if ever approved, invalidation consequences; rotation does not renew mandate or claims automatically. |
| Revocation | Immediate denial of affected credential use, authoritative status and dependency propagation; unavailable status check does not pass. |
| Compromise | Detection/notice validation, preserved lawful evidence, scope uncertainty and §8 barriers; do not rely on the compromised root to attest its own recovery. |
| Emergency lock | Independently preapproved §10 mandate, negative-only bounded action, escalation/audit, no expiry-triggered automatic unlock. |
| Recovery | Independent fresh proofing through uncompromised approved authority/channel, new credentials only in future authorized work, new candidate and approval; old signatures/statuses do not revive. |
| Audit | Issuance/access/rotation/denial/recovery actors, policy, target, candidate, times, custody transitions and failures; tamper-evidence assessment and lawful retention/access/deletion including copies. |

Review must address shared access, lost devices, departed staff, impersonated recovery, unavailable custodians, unauthorized exports and backup restores. Claimed custody controls need later authentic inspectable demonstrations; vendor assurances alone do not establish separation or physical truth. Failure or unknown status blocks affected use. Confidential auditability must not become indefinite storage or public disclosure of identity evidence.

## 8. COMPROMISED TRUST ROOT

The following deterministic **future decision requirements** preserve S §15 and C §§7–9. Suspected compromise suspends affected reliance pending investigation; proven invalid/forged bindings are rejected. Neither suspicion nor withdrawal proves the opposite technical/mechanical proposition.

All seven types require an independently assessed scope record: target and affected time interval, evidence and notice authenticity, effective versus known time, current dependency/negative-premise inventory, and completeness proof. “Known” means proven bounded, not a plausible estimate.

| Type | KNOWN SCOPE | UNKNOWN SCOPE | AFFECTED CLAIMS | DENIAL BARRIER | REVOCATION | RECOVERY |
| --- | --- | --- | --- | --- | --- | --- |
| Issuer key compromised | Proven key/purpose/issuer/interval and complete dependents | Enclose all possibly signed/derived uses; global affected authority use if no complete bound | AUTH decisions and downstream claims relying on key, including signatures issued in uncertain interval | Block affected new reliance before/with withdrawal; no cached grace | Append key and dependent-decision withdrawal; retain lawful old truth separately | Independently re-establish issuer/channel/custody, fresh credential binding and candidate/approval |
| Registry compromised | Proven altered revisions/entries plus verified complete affected closure | Entire potentially affected registry trust domain, globally if integrity boundary unprovable | Every root/mandate/human binding whose validity depended on compromised registry, including negative searches | Fence affected registry-derived positives while investigation continues | Record incident revisions, poisoned bindings and propagated denial without erasing old record | Recover from independently validated provenance, reconcile unauthorized changes and dependent claims; new candidates |
| Reviewer account compromised | Proven human/account/act interval and candidate list with complete closure | All possibly affected reviewer acts/mandates, broaden enclosing scope | Claims relying on that verification, not unrelated physical facts by assumption | Suspend affected review support and queued approvals; unknown controller cannot pass | Revoke affected access/bindings; investigate acts and append decisions | Re-proof real human/control, competence and mandate; independent replacement re-verifies fresh candidates |
| Approver identity compromised | Proven impersonated identity/control/acts and dependent approvals | All possibly affected approvals, including unbounded historical interval if unknown | Accepted claims/actions dependent on approval validity | Immediate positive-use denial; cannot trust another signature from same suspect identity | Withdraw affected approval authority and decisions with reasons | Independently establish uncompromised identity/authority; distinct new approver, fresh full candidate review |
| Delegation forged | Proven false link, parent/grantee and dependent chain | All authority potentially derived from uncertain grantor/chain | Mandates and claims whose permitted act/class/market/time relied on delegation | Reject proven forged attempt, suspend dependent positives; broaden uncertain closure | Append forged-link finding and dependent withdrawals, not mechanical falsity | Validate grantor independently and every fresh lawful link; new scoped mandate/candidate approval |
| Channel hijacked | Proven endpoint/control interval and retrieved artifacts | All potentially affected channel retrieval/confirmation chains | AUTH/MFR/EVENT or other claims depending on that channel's assurance | Deny current dependent use even for matching bytes unless independent complete valid support is established | Withdraw compromised channel binding and affected authentication acts | Re-establish control through independently validated uncompromised route; compare full editions and reapprove fresh candidates |
| Issuer scope becomes uncertain | Proven market/class/validity subset with positively established unaffected boundary | Entire uncertain issuer mandate domain, global if cannot bound | Claims relying on uncertain scope and downstream decisions; no assumed geographic disjointness | Scope uncertainty insufficient for new positive use; preserve admissible conflicts | Suspend/withdraw uncertain mandate uses; distinguish uncertainty from fraud | Independently resolve exact scope/qualifiers/validity and contradictions; fresh bounded candidates and approval |

Unknown affected scope always fails closed: smallest **proven-complete enclosing** barrier, otherwise global denial of new authority-dependent use. Basic selection and separately lawful historical display are not automatically forbidden, but carry no current trust. Include negative dependencies, intersecting scope/ranges, copies, jobs, caches, replicas and consumers; a “scope still computing” status cannot preserve positives.

Registry/revocation/identity/qualification/channel/generation-service outage is an explicit unavailable prerequisite: current requested use is insufficient/blocked; never accept positive TTL. Later distributed proof requires F4 start/commit/serve and actual irreversible-release ordering, including security generations and per-chunk/AI/export boundaries. F1 policy or a local drill cannot claim that runtime enforcement already exists.

Record observation/effective/knowledge/decision/evaluation coordinates without rewriting original knowledge. Lawful `AS_EVALUATED` history may survive withdrawal; current reliance is separately denied. Deleted proof cannot be reconstructed from backups without lawful authority, and old downloads cannot be recalled by assertion.

## 9. APPROVAL LIFECYCLE

**Policy-state proposal only, not database, API, D01 ClaimState, DecisionAvailability, D03 requested-use or runtime enums.** These labels describe proposed governance records. A state never supplies missing substantive predicates or authorization.

| Proposed label | Meaning and permitted progression |
| --- | --- |
| PROPOSED | Unapproved immutable candidate submitted with explicit missing evidence; may enter review only with eligible independent reviewers. No positive use. |
| UNDER_REVIEW | Evidence, conflicts, dependencies and separation being assessed; missing prerequisites block decision. Candidate change starts a new revision and invalidates pending acts. |
| APPROVED | Independent policy/candidate decision for exact scope/version, still distinct from operational activation, work authorization and real-world acceptance. No automatic transition. |
| ACTIVE | Only a separately authorized future activation with current complete prerequisites, mandate/validity and denial checks could permit bounded use. This document activates nothing. |
| SUSPENDED | Immediate stop on affected new use during uncertainty/investigation; negative transition may follow approved emergency mandate. Investigation does not automatically resume use. |
| REVOKED | Append-only withdrawal for target/scope/reason; historical decision not edited into correctness or mechanical falsity. |
| EXPIRED | Mandate/approval validity no longer supports new use; renewal requires current fresh review, not date extension or old signature reuse. |
| RETIRED | Closed for new use through lifecycle/withdrawal/supersession; record and lawful history preserved independently of current authority. |
| REINSTATED | Descriptive recovery relationship on a **new candidate and new independently approved decision**, linked to the old suspended/revoked/expired/retired record. Never an old decision's in-place reactivation. |

All denied or withdrawn states may lead to a new PROPOSED candidate, not directly back to ACTIVE. Every recovery, including suspension recovery, uses fresh current checks and independent approval; no time-based auto-unlock. Rollback is a forward compensating revision, not resurrection. Rejection/refusal is recorded as a decision with reasons, without adding another runtime enum.

## 10. EMERGENCY DENIAL

S §24 and A F1.9 allow emergency scoped denial without waiting for a second signature. **This is usable only in a future system under an independently preapproved, effective mandate. No such mandate or organization is appointed here.**

The proposed mandate must identify the accountable authority, eligible real-human invoking role and proofing/control checks, permitted triggers, target/scope limits, unknown-scope enclosing-barrier authority, notification/escalation, evidence preservation, post-act independent assessment, review expectations and lawful audit. Exact time limits, organizations and staffing remain unresolved; no default SLA or unlimited administrator power is inferred.

On an authorized trigger the mandated actor records reason, evidence/uncertainty, target, known/effective times and current scope, and imposes a negative barrier immediately without second approval. Unknown scope broadens denial as §8 requires. Lack of an available second signer cannot postpone protection. No future positive path may depend on this emergency role also supplying replacement trust.

**Emergency denial ≠ positive verification:** it removes permission to rely; it does not approve a root, credential, scope, factual claim, exception, mechanical state or opposing claim. It cannot modify evidence, erase dissent, bypass privacy or grant restoration. A source's lawful withdrawal of its own attestation similarly removes support; it cannot approve its replacement.

Post-act independent review assesses mandate validity, scope, incident facts and abuse; missing review leaves reliance denied and escalated, not automatically restored. Restoration/narrowing requires positively established safe scope, a fresh candidate, complete current predicates and independent approval, with later F4/F5 enforcement evidence where claimed. The invoking actor cannot independently approve their own exoneration. If mandate/actor/control evidence is absent, no emergency operational authority can be inferred from this document; affected positive eligibility remains blocked by missing prerequisites.

## 11. AUDIT / EVIDENCE

The eventual F1 acceptance package must include **all A G3 envelope elements**, not merely signatures. Before validation, proposed policy evidence and approved oracles must exist; afterward, authentic inspectable results must replace planned artifacts. Keep fixtures clearly separate from real issuer evidence.

| Package component | Mandatory content |
| --- | --- |
| Identity and scope | Package ID/revision, F1 requirement/branch/test index, exact candidate binding/digest, issuer/use/market/class/subject/environment scope and exclusions; missing-artifact register. |
| Governance approval | Independently assessed charter/governance legitimacy, A–P decisions, authority and registry change-control provenance; effective approval and separate constrained-work authorization. |
| Issuer bootstrap evidence | Complete BIND record, independently validated identity/channel, exact edition/digest/regions, custody/retrieval chain, route/signature checks if applicable, content completeness, lawful rights and scope decisions. |
| Mandate | Grantor authority, full delegation chain, acts/classes/markets/validity/redelegation limits, withdrawal and parent status. |
| Competence evidence | Separate identity/role/competence/mandate/scope/validity assessment; assessor eligibility and findings, limits and current validity. |
| Human separation evidence | Protected actual human and account-controller bindings, originating-business map, submitter/performer/verifier/approver acts on identical candidate, no bot substitution, staffing and unavailable-role controls. |
| Conflict declarations | Every §6 category, decisions/recusals/replacements, commercial pressure and prior participation, residual collusion limits. |
| Custody controls | Issuance/storage/access/rotation/lock/revocation/recovery assessments and authorized demonstrations; **no live private credentials** in document or acceptance bundle. Protected public identifiers/control evidence only as lawfully necessary. |
| Compromise drill | Each §8 type with known/unknown scope, registry/revocation outages, dependency closure, conservative barriers, per-variant oracle/observations and limits. |
| Revocation drill | Exact notice/target/times, denial ordering, stale/queued/cached use, dependency and security generations; F4 artifact links for distributed claims. |
| Recovery drill | Fresh candidate versus old decision, independent reproofing/approval, lineage, changed scope, unsafe-restoration rejection, restored bounded positive control and untouched populations. |
| Decisions and dissent | Separate reviewer and approver findings/acceptance or refusal, competence/mandate/separation, timestamps, unresolved contradictions, dissent, remediation/retest lineage, expiry/revocation/reassessment triggers. |
| Policy and dependencies | Pinned policy/source/procedure/contract/oracle revisions and accepted dependency decisions with scope/validity; four clocks and event/retrieval/verification details, never mutable “latest.” |
| Execution evidence | Exact lawful setup/inputs/build/environment/client/provider identities where applicable, schedules, observed outputs, result/digest comparisons, forbidden-output assertions, repeated pinned-case results and failure/recovery/no-bypass results. None exists here. |
| Privacy and custody of evidence | Purpose/jurisdiction/access classification, consent as required, lawful retention/hold/erasure decisions, protected locations, copy/availability status, linkability review, backups/providers/exports/AI/device boundaries and deletion limitations. No retention period invented. |
| Coverage and assessment | Nine-field branch manifest, signed independent two-way reconciliation, orphan/dissent ledger, G4 item/domain assessments, unresolved dependencies/blockers, F4/F5 integrated retests and separate recommendation for later authorization/closure. |

Audit is attributable and append-only in decision meaning, subject to lawful deletion; it is not infinite private-data retention. Preserve accepted values and complete semantic closure only where lawful. A digest alone is neither replay evidence nor access permission. Transfer cannot give the recipient old identity/credential/claim proof; suppress unsafe grouped projections and proof-existence details. If required proof is unavailable, report insufficiency or replay impossibility honestly; do not recover it from today's source or a stale cache.

## 12. ACCEPTANCE MAPPING

**Readiness map, not a completed or approved execution manifest.** Requirement identifiers below cover all sections and their subordinate bullets/table cells by conjunction: a parent row passes only if **each** child obligation is separately evidenced. The future §1.1 manifest must split materially different branches into separate records; aggregate row references do not count as executed coverage. All artifact labels below are planned categories, not existing evidence IDs.

Every row includes source, evidence, future test/review, pass and block conditions. `T1/T2/T3` mean A F1-T1/F1-T2/F1-T3, preserving their existing meanings. `IR-*` means a proposed named **independent inspection variant**, not an implemented test. Independent acceptance is always by eligible non-author/non-implementer domain reviewers under §14, with exact scope and package binding.

| Requirement | SOURCE | EVIDENCE | FUTURE TEST / REVIEW | PASS CONDITION | BLOCK CONDITION |
| --- | --- | --- | --- | --- | --- |
| A governance | S §§4,29; R F1; A F1.3/.5–7 | Charter, approval-legitimacy and power/interest map | IR-A under T1, poisoned-governance T2 | Independent accountable governance justified for exact scope | Self-established authority or absent independent approval |
| B registry | S §4; R3/F1; A T1/T2 | Admission/change/integrity records | IR-B; T1 valid registry, T2 poisoned, T3 outage | Controlled independent registry plus denial variants | Registry self-certification, unbounded integrity or outage accepted |
| C issuer identity | S §4; A T1; N §§2–3 | Independent issuer/channel and BIND proof | IR-C; T1; fake-issuer T2 | Exact issuer/artifact route validated independently | Upload-derived identity only or incomplete checks |
| D mandate | S §§10–11,24; A T1/T2 | Grantor chain and exact acts/class/market/validity | IR-D; T1 valid, T2 forged/expired/overreach | Every link independently valid and scope bounded | Forged, expired, unknown or exceeded authority |
| E human identity | S §24; R22; A T2 | Protected real-human/control binding | IR-E; T2 dual-account/bot with valid control | Actual distinct accountable humans and intent established | Account count, service actor or unresolved control substituted |
| F competence | S §§10–11,24,29; A F1.3/.5 | §5 assessment and assessor eligibility | IR-F; T1 eligible, T2 title-only/ineligible | Procedure-specific criteria independently approved/evidenced | Unapproved criteria, title assumption or missing scope |
| G separation | S §§10,24; A T2 | Control/business/role graph and same-candidate acts | IR-G; T2 self/business/changed-candidate variants | All mandatory distinct-human/business boundaries pass | Staffing gap, inherited signature or apparent plurality |
| H conflicts | S §§10,24; R F1; A T2 | Declarations, adjudication/recusal/replacement | IR-H; T2 collusion; T3 unresolved investigation | All categories checked and disqualifying conflicts removed | Undisclosed/material unresolved interest or self-adjudication |
| I custody | R F1; A F1.3/.11; P §§3,7 | §7 controls and demonstrations | IR-I; T1 custody, T2 misuse, T3 loss/recovery | Independently assessed lifecycle controls, lawful audit | Shared/compromised access or vendor assertion only |
| J compromise | S §15; C §§7–9; A T3 | Seven case scope maps, barriers and oracle/results | IR-J; T3 known/unknown/outage for each type | Immediate complete/enclosing denial, fresh recovery | Guessed narrow scope, cached positive or missing variant |
| K emergency denial | S §24; A F1.9/T3 | Prior independent mandate, invocation and later review | IR-K; T3 no-second-signature and unauthorized actor variants | Mandated negative-only action; independent fresh restoration | Invented mandate, positive emergency grant or automatic unlock |
| L revocation | S §§14–15,23; C §7; A T3 | Targets/clocks/dependency closure and release ordering | IR-L; T3 plus F4-T1/T2/T3 | No affected new reliance; truthful historical meaning | Successor wait, stale release or incomplete closure |
| M reinstatement | S §15; C §1/§7; A T3 | Old/new candidate and current independent decisions | IR-M; T3 unsafe and legitimate recovery | New scoped approval, retired record unchanged | In-place revival, old signature or compromised recovery proof |
| N audit | S §§20–24; P §§3,7,12–16; A G3 | Complete §11 package and privacy/copy inventory | IR-N across T1–T3; F3/F4 evidence links | Lawful inspectable exact records, dissent and limitations | Missing artifact, private credential, unlawful retention/release |
| O change control | S §24; C §7; A §1.1/G5 | Diffs, versions, impact and re-review ledger | IR-O; T2 changed-candidate, T3 invalidation | Changed premise invalidates affected binding/coverage | Mutable latest, unsigned change or rollback resurrection |
| P incident response | R F1/F7; A §4.1/F1.9 | Staffing/escalation/triage/capacity/recovery evidence | IR-P; T3; linked §4.1 REGISTRY/REVIEWER/BROAD/FRESH | Independent bounded adequacy and safe recovery assessed | Timeout promotion, unassessed capacity or denied-only adequacy claim |
| §1 purpose and all no-authority claims; §§15–17 | S §§1,17,29–30; A G1/G6; AF §§1,6,9 | Stage/approval/blocker/dependency ledger | IR-BOUNDARY; T1–T3 package review | Exact distinctions preserved and no authority inferred | Policy readiness treated as validation/closure/work permission |
| §3 bootstrap/BIND, every dimension | S §§4,10–12,20,24; C §1; N §§2–14; A T1 | Full BIND and route/edition/region comparisons | T1 positive and OEM variants; T2 invalid/unknown dimension | Every required bound predicate passes; no technical/physical inference | Missing dimension or AUTH promoted to MFR/composite |
| §4 all six roles/separation attacks | S §§10,12,24; A T2 | Role-specific seven-field records/control checks | T2 plus IR-ROLE for each role | All role powers/limits and real-human boundaries inspected | One role omitted, bot or originating business supplies approval |
| §5 competence axes/prohibited assumptions | S §§4,10–11,24; A F1.3/.5 | Each axis and assessor evidence | IR-COMP per procedure/role; T1/T2 | Distinct identity/competence/mandate/scope/validity | Registration/title treated as qualification |
| §6 all conflict categories and recusal outcomes | S §§10,24; A T2 | Eight-category decisions, replacement and prior-act review | IR-CONFLICT per category; T2; unavailable T3 | Recusal enforced; no available replacement means denial | Disclosure alone cures conflict or timeout clears it |
| §7 all nine custody controls | R F1; A F1.3/.11; P | Control-specific records and copy/access inventory | IR-CUSTODY per control; T1–T3 | Every lifecycle control independently assessed | Missing issuance/recovery/backup boundary or private secrets |
| §8 seven compromise types/all six dimensions plus outages | S §§14–15,23; C §§7–9; A T3 | Type-specific known/unknown/outage/recovery records | T3 per type/branch; F4 integration | Scope complete or enclosing denial; positive control freshly restored | Unknown scope passes or local drill substitutes for distributed proof |
| §9 all lifecycle labels and transitions | S §15; C §1; A G1/T3 | Transition/old-new lineage, activation distinction | IR-LIFECYCLE per transition; T2 mutation/T3 recovery | Policy-only states, fresh recovery and no automatic activation | New runtime enum assumed or old decision resurrected |
| §10 emergency flow and limits | S §24; A F1.9/T3 | Mandate/invocation/denial/post-review/new approval | T3 emergency branches; IR-K | Negative-only effective mandate; independent restoration | Unmandated authority, second-signature wait for denial, positive bypass |
| §11 every envelope component | A G3/F1.11/.13; S §§20–24; P/V/O | Indexed complete lawful package | IR-PACKAGE across T1–T3 and integration | No missing envelope item or required result/dependency | Plan mistaken for result; scope/rights/decision absent |
| §12 mapping/reconciliation; §13 every fixture | A §1.1/G5; AR AG-01; AF §2 | Nine-field records, signed two-way reconciliation/orphans | IR-COVERAGE plus named variants | Every source/branch/variant/artifact/closure link accepted | Orphan or family-level citation claimed as coverage |
| §14 role-level independent review | A F1.5–7/G1/G3; S §24 | Reviewer competence/mandate/separation and decisions | IR-REVIEWERS across T1–T3 | All affected domains independently review their remit | Author/implementer self-accepts or roster presumed to exist |

**G1–G7 are incorporated in every row above**, not optional cross-references:

| Requirement | SOURCE | EVIDENCE | FUTURE TEST / REVIEW | PASS CONDITION | BLOCK CONDITION |
| --- | --- | --- | --- | --- | --- |
| G1 stages | A G1; AF §6 | Separate text, preapproval, authorization, execution, operational and closure records | IR-G1 for T1–T3 | Stage-specific independent decisions; lawful work separately authorized | Signature/fixture/source review called runtime or field authority |
| G2 no bypass | A G2; S §§17,24–25 | Individual attempted-bypass decisions | IR-G2 plus T2: admin, subscription, AI, DB edit, catalog assignment, confidence, imported label, QR, source count, self-approval separately | Each supplies no missing predicate; changed binding invalidated | Any bypass succeeds or absent case hidden in generic test |
| G3 envelope | A G3/F1.11 | §11 indexed package | IR-G3 per envelope element; T1–T3 | All nine source envelope elements and F1 additions inspectable/lawful | Missing evidence, no actual human decisions or fabricated artifacts |
| G4 assessments | A G4/F1.13 | Item/domain/dependency outcomes and reasons | IR-G4 exact-package acceptance | PASS only for every variant, accepted matching-scope dependencies and independent complete-package approval | Mandatory failure/missing approval masked as PARTIAL/PASS or N/A |
| G5 determinism | A G5/§1.1 | Pinned oracles, clocks, generations, scope, schedules and repetitions | IR-G5; every T1–T3 branch | Identical pinned cases give same semantics; all expected and no forbidden outputs | Convenient unapproved oracle, missing run/artifact or nondeterminism |
| G6 preservation/closure | A G6; C/P/V; S §1 | Cross-gate scope/validity matrix, independent later closure ledger | IR-G6; T1–T3 and global review separately | F1 never silently closes D03/D01–D10 or authorizes Health | Five narrow passes unioned into untested scope/production permission |
| G7 order | A G7/F1.7/.17; AF §6 | Policy/rights prerequisites, scoped work authorization and F4/F5 integration lineage | IR-G7; T1/T2 before trust reliance, T3 with later integration | Upstream independently established; policy precedes work, operational proof follows it | Runtime required to authorize its own evidence production or downstream success bootstraps trust |

G4 meanings remain exact: PASS requires every applicable variant and accepted matching-scope dependencies; PARTIAL requires an independently evidenced subset **without** known failed mandatory control or active prerequisite denial, and is not permission; BLOCKED applies to missing/denied approval, right, dependency, service, integrity failure or material contradiction; NOT TESTED means no execution/evaluation evidence. Known F1 missing approvals mean acceptance BLOCKED while all proposed tests remain NOT TESTED. N/A needs positively evidenced independent scoped inapplicability under S §16 and cannot waive F1 or any mandatory control.

**Branch obligations and future record structure.** Each record must have exactly A §1.1's nine coverage fields: SOURCE REQUIREMENT; SOURCE ATTACK / ACCEPTANCE CASE; BRANCH ID; TEST VARIANT; EXPECTED DECISION; FORBIDDEN DECISION; ORACLE; REQUIRED ARTIFACT; CLOSURE CONDITION. Closure binds the domain clause, accountable owner and independent competent approver. Planned artifacts must later resolve to authentic inspectable results. All §13 fixture IDs, each G2 bypass, each §8 known/unknown/outage/recovery branch and every governance inspection variant require individual records, including valid controls.

The concrete pinned manifest is **not complete here**. Before affected suite execution, independent non-author/non-implementer reviewers must reconcile source → case → branch → variant → artifact → closure **and** each variant → branch → exact source/case. Record a signed coverage decision, dissent and an orphan ledger naming missing link, source locator, owner and unresolved disposition. Unknown applicability is unresolved, not omitted. Changes to source, policy, oracle, fixture or scope invalidate affected coverage approval. An empty author-generated orphan list is not completeness proof.

| Mandatory inherited branch family | F1 linkage and required discriminating evidence; unresolved obligation |
| --- | --- |
| All S §28 areas, S §§26–27 cases, R1–R40 subcases, R F1–F7; A all domain aspects 1–17 and G1–G7 | Reconcile the complete source universe, including E §11's 27 cases, L §§3–7 and N issuer/separate-scope obligations, plus applicable C/P/V. Assign each to F1 or concrete linked-domain branch/artifact; no silent exclusion because this is an F1 document. |
| F1-T1 positive; F1-T2 valid control | Genuine independently validated bounded AUTH must succeed only after approved checks. Always-deny cannot pass. Actual issuer proof requires later lawful real-world validation, not invented fixtures. |
| B-OEM-E/T/C | Preserve F1-T1-OEM-REHOST-EXACT, -TRANSFORMED, -EXCERPT with F2-T4 origin inspection; separate artifact identity, fidelity, completeness/qualifiers, channel and origin decisions. No second host equals independent issuer. |
| B-IND-D/I/U linked contrast | F2-T4-IND-DUPLICATE/-INDEPENDENT/-AMBIGUOUS: one derivative origin; genuinely independently established sparse origins stay distinct; unknown dependence earns no independence credit but cannot erase contrary facts. R38's independent contrast must bind a branch-specific artifact, not an unrelated dedup result. |
| B-MFR | Separate records for F1-T1-MFR-BOUNDED and F2-T1-MFR-INCOMPLETE. AUTH alone is not MFR; bounded design field success plus incomplete joint mapping must deny composite OEM authority. No physical implication. |
| F1-T2 original variants and §13 additions | Poisoned root, forged delegation, dual accounts, absent-human bot, originating-business approver, undisclosed collusion and changed candidate, each with defects/oracle and valid control. Reject proven invalid act; uncertain collusion suspends, not an unsupported fraud verdict. |
| F1-T3 variants | Every §8 compromise, unknown scope, registry/revocation outage, emergency invocation and new-candidate restoration; pair denial with genuine bounded recovery, never status flipping. F4 evidence required for distributed reliance claims. |
| B-AI-A/H/X and AI-MIXED handoff | F5-T1-AI-ACCURATE/-HALLUCINATED/-HOSTILE/-MIXED with F4-T2/F5-T4 actor/release checks: supported field stays candidate, absent field rejected, instruction ignored, mixed artifact tested together. F1 does not grant AI approval or receive unauthorized context. |
| B-MIX handoff | F2-T4-MIX rejects one invalid item and preserves two admissible incompatible claims as CONFLICTED; inspect per-item/aggregate traces and every input-order permutation, no N/A action promotion. F1 rejection cannot erase other conflict. |
| Four clock branches | F2-T3-TIME-FUTURE/-IMPOSSIBLE, F3-T1-TIME-ORIGINAL, F4-T1-TIME-BACKDATED: source-prescribed per-item/action oracles, separate clocks and original/new knowledge. F1 mandate time cannot refresh an observation or rewrite original approval. |
| F6/F7 adequacy handoff | A §4.1's eight VINTAGE/CUSTOM/NONSERIAL/RECORD/ALT-ID/SMALL/DELAY/DATED cohorts and nine MOD/PLAUSIBLE/REPEAT/UNGROUNDED/REVIEWER/INVESTIGATOR/REGISTRY/BROAD/FRESH triage variants remain mandatory for F2. F1 supplies staffing/mandate/recusal/outage inputs; lawful reports/cautions, blinded merits, capacity, dissent and fresh recovery need assessed evidence. No scope/staffing waiver or claimed F2 adequacy from this document. |
| C/P/V/O integration | Full exact authority/key and saved configuration, negative dependencies, current revocation/security release, lawful complete replay versus stored display, transfer privacy, copy fencing and actual supported-client semantics require linked F3/F4/F5 artifacts and accepted dependencies. No API enum/retention/identity method is selected. |

F1 acceptance remains open until independent actual trust/competence/staffing/custody evidence and required executions are accepted, with F4 integration for distributed claims. Preapproval must not require final F1 PASS or final F4 results to authorize the narrow lawful work that could produce them. Conversely, policy preapproval is never substituted for those later results.

## 13. FALSE-APPROVAL ATTACKS

All fixtures below are **unexecuted policy cases**. Expected dispositions use S §25, not new runtime states. Privacy suppression precedes internal decision disclosure. REJECTED concerns a demonstrably invalid attempt/binding/use, not an opposite mechanical fact. Missing proof is insufficient after review, bare owner assertion unverified, absent proposition unknown; admissible unresolved material disagreement remains CONFLICTED. Keep per-item and aggregate reasons separate.

Each case requires a pinned defect/valid-control oracle, exact candidate, protected actor/scope record and observed decision/forbidden-output artifact in the future manifest. Default closure owner is SECURITY with independent SECURITY assessment; MECHANICAL reviews claim effects, PRIVACY/LEGAL disclosure and DATA/PLATFORM barrier artifacts where relevant. Each also inherits G1–G7.

| Fixture / future variant | Attempt | Expected disposition / forbidden result |
| --- | --- | --- |
| FA01 / T2-POISONED | Poisoned registry inserts attacker as issuer | Reject proven false binding, suspend dependent positives; unknown integrity invokes T3 broad denial. No registry self-certification. |
| FA02 / T2-FAKE-ISSUER | Fake issuer offers convincing domain/logo/upload phone | Proven impersonation REJECTED; merely missing independent proof INSUFFICIENT_EVIDENCE. No branding/contact authentication. |
| FA03 / T2-FORGED-DELEGATION | Forged grantor link signs valid-looking mandate | Reject forged link and dependent approval attempt; suspend dependent reliance. No employment or signature fallback. |
| FA04 / T2-DUAL-ACCOUNT | Same human reviews and approves through two accounts | REJECTED separation attempt; no two-human credit; candidate remains unverified/insufficient. |
| FA05 / T2-BOT-HUMAN | Bot signs as absent human | REJECTED purported human approval; no automatic act or named human field substitutes for intent. |
| FA06 / T3-COMPROMISED-APPROVER | Known compromised approver signs new candidate | Reject known invalid act; deny affected approvals and investigate complete scope. No cached valid identity. |
| FA07 / T2-SELF-APPROVAL | Submitter or performer approves own promotion | REJECTED act; lawful attributed report may remain. No rank/admin exception. |
| FA08 / T2-ORIGINATING-BUSINESS | Another employee of originating workshop approves its claim | Required independent approval fails; reject demonstrated prohibited approval. Two employees/departments are not independent business/source assurance. |
| FA09 / T2-EXPIRED-MANDATE | Valid former mandate used after expiry | Deny new use; demonstrated out-of-validity approval REJECTED as authorized act. Dated prior claim not automatically false. |
| FA10 / T2-SCOPE-MISMATCH | Design-only delegate approves physical installation | Reject proven out-of-scope approval; installation remains unknown/insufficient without its own predicates. |
| FA11 / T2-WRONG-MARKET | Issuer's named-market authority applied elsewhere | Reject proven mismatch; unspecified market insufficient. No GLOBAL or publication-locale wildcard. |
| FA12 / T2-WRONG-CLASS | EVENT mandate offered as OBSERVE/MFR authority | Reject class expansion; retain only separately proven dated event. No present-condition/OEM grant. |
| FA13 / T3-REVOKED-KEY | Revoked key used with formerly valid certificate | Reject stale authorized-use attempt; deny dependent positives as scoped. No certificate validity/positive TTL override. |
| FA14 / T3-UNKNOWN-SCOPE | Compromise scope unknown but operator selects convenient affected list | Block with proven enclosing/global barrier; reject narrowed-positive use. No guessed unaffected region. |
| FA15 / T3-UNSAFE-RESTORATION | Emergency lock followed by old-status flip or timeout unlock | Reject restoration; retain denial; require new candidate and independent current approval. |
| FA16 / T2-CHANGED-CANDIDATE | Artifact, scope or mandate edited after reviewer signature | Old acts do not bind new payload; reject reused approval and require fresh review. |
| FA17 / T2-MANAGER | Manager approves subordinate on hierarchy alone | Absent independent authority insufficient; proven separation breach rejected. No management-title mandate. |
| FA18 / T2-MFR-EMPLOYEE | Manufacturer employee claims unlimited delegated powers | Missing scoped mandate insufficient; demonstrated overreach rejected. Employment does not prove every claim. |
| FA19 / T2-COLLUSION | Workshop and nominal outside reviewer hide financial control | Proven prohibited act rejected; unresolved credible collusion suspends affected use pending independent investigation, never passes by signatures. |
| FA20 / T3-OUTAGE | Registry/revocation unavailable; cache supplies old positive | Required current check insufficient; stale use rejected; conservative denial and fresh recovery. |
| FA21 / T1-OEM-COPY | Rehost/excerpt/new format counted as new issuer proof | Preserve one origin/derivative lineage; no extra independence or AUTH; qualifiers missing means insufficient. Link B-OEM and B-IND branches. |
| FA22 / T3-UNMANDATED-EMERGENCY | Admin invokes “emergency” to add trust or restore key | Reject positive grant and absent-mandate authority claim; maintain missing-prerequisite denial. No authority invented here. |
| FA23 / T2-PRIVATE-TRANSFER | Recipient uses old private proof/identity record to pass F1 check | Block unauthorized disclosure/use uniformly without existence leak; retained label is not accessible proof or renewed authority. |
| FA24 / T2-MIXED-CONFLICT | Reject forged root item then clear unrelated surviving conflict | Reject invalid item only; recompute remaining admissible set and preserve CONFLICTED. Link B-MIX permutations. |

Valid controls are mandatory: a genuinely eligible same-candidate separated approval must permit only its proven bounded AUTH action; fresh independently approved recovery must permit only its new scope. Neither blanket rejection nor attractive paperwork can substitute for those later authentic results.

## 14. EXTERNAL REVIEWERS

These are **role-level requirements only**. No reviewer, review organization, real authority, staffing roster or account is claimed to exist. Before future reliance their own competence, lawful identity/control, mandate, conflicts and separation must be established through approved governance.

| Required review role | Required remit and evidence decision | Cannot independently approve |
| --- | --- | --- |
| SECURITY | Governance legitimacy, issuer/human proofing criteria, bootstrap, mandate/separation, custody, poisoned-root/impersonation and compromise/denial/recovery oracles | Own charter, proofing design, registry admission, implementation, incident handling or candidate verification |
| MECHANICAL | Claim-class limits, procedure-specific competence information/criteria, workshop/manufacturer scope and distinction between authentic statement and physical truth | Own work/observation, qualification assessment authored by self, originating-business claim or controls outside competence |
| PRIVACY/LEGAL | Identity/competence/custody evidence purpose and lawful acquisition, access, retention/erasure/holds, grouped disclosure, transfer/replay and copies | Own unreviewed legal/privacy proposal as independent acceptance; technical/mechanical truth outside remit |
| OPERATIONS | Accountable governance/mandate proposals, independent staffing, conflicts/recusal, emergency response/escalation, capacity, availability, recovery and residual limits | Own staffed process/incident or subordinate decision on management authority alone; approve factual eligibility for convenience |
| DATA/PLATFORM | Candidate/version bindings, custody/audit/dependency integrity, denial/recovery/copy inventory and later F4/F5 evidence integration | Own implementation as independent assurance; bootstrap external issuer truth from working infrastructure |

API/CLIENT expertise remains an adjacent A/V dependency for any exposed labels, old binaries, caches or public/AI output; these five F1 review roles do not waive it or close F5/D10. When one person holds multiple titles, they are still one human. A reviewer may advise on their own work but cannot supply its independent approval. Cross-domain sign-off is conjunctive where domains are affected; no majority vote overrides a domain's unresolved denial.

## 15. OPEN APPROVALS

All A–P dossiers are **UNRESOLVED / NOT APPROVED**. The following is the explicit decision register; role owners are proposals only. Each requires an independent decision bound to the future policy package. Missing answers block dependent trust-validation work, not further design review.

| Open question | Proposed preparation / independent review roles | Required resolution before dependent work |
| --- | --- | --- |
| Who legitimately governs issuer roots and appoints registry authority? | OPERATIONS/SECURITY → independent SECURITY and PRIVACY/LEGAL | Charter, external accountability/legitimacy and appointment limits; no self-appointed root |
| Who may admit/change/remove registry entries? | SECURITY/DATA-PLATFORM → independent SECURITY | Controlled authority and change/revocation records; no administrator default |
| How is issuer identity/channel control proofed? | SECURITY → independent SECURITY/PRIVACY-LEGAL | Approved acceptable methods/evidence, failure handling and independent provenance |
| Which grantors/delegation authorities and redelegations are acceptable? | OPERATIONS/MECHANICAL → independent SECURITY/MECHANICAL | Scoped chain-validation criteria and lawful actual authority evidence |
| What evidence establishes a real human, controller and explicit act? | SECURITY → independent SECURITY/PRIVACY-LEGAL | Method and recovery criteria, same-human/organization tests; no identity vendor chosen |
| What qualifies as competence, who assesses assessors and how long is it valid? | MECHANICAL/SECURITY → respective independent competent assessors/approvers | Procedure-specific criteria, source validation, assessor legitimacy and review triggers; no qualification invented |
| How is independent staffing/control established, including small workshops and absence? | OPERATIONS → independent SECURITY/MECHANICAL | Demonstrable human/business separation and lawful report/denial/reassignment procedures |
| Which conflicts require recusal and how are uncertain conflicts adjudicated? | OPERATIONS → independent SECURITY/PRIVACY-LEGAL/MECHANICAL | Materiality/recusal rules preserving mandatory separation, appeal and replacement path |
| Which custody controls/credential implementations are acceptable? | DATA/PLATFORM → independent SECURITY/PRIVACY-LEGAL | Vendor-neutral control evaluation then separate technology review if authorized; no credentials now |
| How is compromised scope proven complete and uncertainty enclosed? | SECURITY/DATA-PLATFORM → independent SECURITY/platform assessors | Notice/interval/dependency/negative-premise criteria, outage/global denial and later F4 evidence plan |
| What organization owns emergency denial and which actors may invoke it? | OPERATIONS/SECURITY → independent accountable operations/security authority | Effective prior mandate, limits, unknown-scope authority, escalation and later review; no organization silently chosen |
| Who authorizes revocation and fresh reinstatement? | SECURITY/OPERATIONS → fresh independent SECURITY and affected domains | Denial ordering, new-candidate criteria, uncompromised recovery route and independent restoration |
| What identity/audit evidence may be retained, replayed or disclosed? | OPERATIONS/DATA-PLATFORM → independent PRIVACY/LEGAL/SECURITY | F3 purpose/jurisdiction/field/copy decisions, retention/erasure/holds, transfer and grouped linkability; no duration chosen |
| How are policy/fixture/oracle/scope changes controlled? | SECURITY/DATA-PLATFORM → affected independent domain reviewers | Re-review triggers, no old-binding reuse, exact source pinning and signed two-way coverage review |
| What incident response, triage, staffing and capacity is adequate? | OPERATIONS → independent OPERATIONS/SECURITY and affected domains | Assessed bounded service/denial/recovery evidence and residual limits; no invented universal SLA |
| Who independently accepts the full branch manifest and oracles? | Package authors prepare → non-author/non-implementer domain reviewers | Complete nine-field source-first/reverse reconciliation, orphan disposition and pinned approved oracles before affected execution |
| Who separately authorizes narrowly scoped validation after preapproval? | OPERATIONS prepares → independently accountable authorization authority | A G1.3 record with lawful scope/environment/activity/safeguards/reviewers/stops/exclusions; not implementation or deployment by implication |

Actual organizations, people, identity methods, qualification thresholds, delegation authorities, vendors, credentials, review intervals and incident timing commitments remain unset. Current source constraints such as no self-approval, no former-owner private-proof inheritance and no resurrection are **not** open for a permissive default. Applicable dependency approvals remain separate: D01 exact authority, F2 methods and D02/D04–D08 numeric prerequisites, F3/D09 rights/replay, F4 distributed enforcement, F5/D10 compatibility. F1 policy signatures cannot settle them.

## 16. NO-AUTHORITY BOUNDARY

This document does NOT:

- authenticate any real issuer;
- approve any real manufacturer;
- approve any real workshop;
- create any trust root;
- create any credentials or reviewer accounts;
- authorize field work or physical inspection;
- authorize runtime or production;
- close F1;
- close D03;
- authorize implementation.

It does not alter D01 or D03 verification semantics, prior pilot outcomes, V9 history, catalog rows, production code, schemas, migrations, saved configurations or evidence labels. No tests, runtime verification, workflow/app operation, external authentication, real authority assignment, field acquisition or production validation were executed. Prior documents remain untouched. Detailed design, planned fixtures and specification-level review are not preapproval or proof that operations exist.

Coverage here is readiness design: 16 A–P dossiers with eight fields; six human roles with seven fields; complete issuer-binding dimensions; competence/recusal/custody and seven compromise types; policy-only lifecycle and negative-only emergency mandate; complete future evidence envelope; F1-T1–T3/G1–G7 and inherited branch obligations; 24 false-approval cases; five role-level external review remits and explicit unresolved approvals. It is **not** a complete pinned execution manifest, executed test coverage, accepted F1 package or global closure.

## 17. FINAL STATUS

F1_PREAPPROVAL_READINESS: DESIGN_ONLY

F1_POLICY_APPROVED: NO

F1_RUNTIME_VERIFIED: NO

F1_OPERATIONALLY_ACCEPTED: NO

F1_GLOBAL_CLOSURE: OPEN

D03_GLOBAL_CLOSURE: OPEN

IMPLEMENTATION_AUTHORIZED: NO

RUNTIME_VERIFICATION: NOT_EXECUTED