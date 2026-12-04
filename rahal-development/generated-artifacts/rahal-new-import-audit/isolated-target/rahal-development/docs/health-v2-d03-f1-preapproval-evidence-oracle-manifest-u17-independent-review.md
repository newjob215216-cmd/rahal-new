# Health V2 — independent U17 design review of the corrected F1 manifest

## 1. Decision and authority boundary

**U17_STATUS: PARTIAL.** The corrected mandatory-human-control exemption relation is represented at design level. The active identifier set is structurally consistent. Neither fact establishes the complete source-child universe required by U17. In particular, the F1 portions of the inherited inventories in OR18–OR20 remain unreconciled; they cannot be transferred wholesale to F2, F4 or F5 merely because their examples cross those boundaries.

This is an independent document-level assessment, not an appointed domain approver's signature, proof of reviewer qualifications, policy approval, evidence acquisition permission or operational acceptance. U17's eventual distinct, eligible domain approval record remains required. No person, organization, issuer, trust root, qualification criterion, timing class, retention period or operational authority is appointed here. No source was externally reacquired or authenticated.

**New findings: 0.** The incompleteness described below is already explicitly acknowledged in M's orphan register and final correction supplement. It is a reason to withhold complete U17 acceptance, not a newly discovered implementation defect or a reason to manufacture a new finding. In particular, absence of runtime work is not a design-review finding.

## 2. Review inputs and identity

The controlling aliases refer to the actual repository documents, not to their previous review summaries:

| Alias | Document under `docs/` | SHA-256 of reviewed file |
| --- | --- | --- |
| A | health-v2-d03-acceptance-gate.md | `714f86495c01d5a8e430c8218663a030cd75e8dce843ea905efba911a67f3f16` |
| AF | health-v2-d03-acceptance-gate-final-adversarial-review.md | `8afa15b91d42650e94c54f3d4c47c254b0eea42256ce0dc9e1db7e41cffe6af0` |
| T | health-v2-d03-f1-trust-root-preapproval-readiness.md | `a42c65eea24ad70297faa24bf7365757e4f0110aeee6be79bf689dc8995e528c` |
| Q | health-v2-d03-f1-trust-root-preapproval-readiness-adversarial-review.md | `07146a879f85bb1ba5d7564c560422c0d34d3f92044a14d63cda5f3d725d217f` |
| S | health-v2-d03-verification-policy-specification.md | `4d918baea5de6323ec47f8c3603248f6168480596f1f25a5078cd5a0bb4fc4ae` |
| R | health-v2-d03-verification-policy-adversarial-review.md | `4af735e2ff1e87673de863d771f1ae2de86a6bdfa349a01cc77541b9f7640e63` |
| M | health-v2-d03-f1-preapproval-evidence-oracle-manifest.md | `547e774759e2d5ed552ff3427da43b8b64f33a2ba2db8080a8db2efa2e73ed60` |

Hashes establish which text this review addresses, not authenticity, lawful retention or acceptance. A substantive change requires renewed affected reconciliation.

Linked source inspection included:

* **C:** `health-v2-d01-catalog-authority-specification-v2-2.md`, including its incorporation of V2.1; V2.1's exact key, mandatory joint closure, namespaces, human candidate binding, ordered gates, historical values and privacy matrix.
* **P:** `health-v2-d09-manifest-privacy-replay-closure-audit.md`: input/copy inventory, distinct display/replay/erasure outcomes and §15's 34 fixture obligations.
* **V:** `health-v2-d10-compatibility-versioning-closure-audit.md`: actual selectors, request versus saved configuration, shipped-client uncertainty, cache identity and §15's 40 fixtures.
* **I:** `health-v2-repository-authority-evidence-inventory.md`: actual writer/reader boundaries are narrower than verified claim authority.
* **E:** `health-v2-d03-evidence-verification-closure-audit.md`, especially §11's 27 cases and §§12–13 closure.
* **L:** `health-v2-d03-legacy-evidence-contamination-audit.md`, especially §§3–7 and §6's 24 cases.
* **N:** `health-v2-d03-t-n5-authentication-gate.md`: separate P1/P2/P2F/P3/P3F/P4/P5 observations, unresolved issuer/edition/composite scope, and K4 as a listing comparison only.
* `ownership-transfer-privacy.md` and `component-lifecycle.md`: surviving mechanical metadata is neither surviving private proof nor independently established installation.

Inspection of these dependencies does **not** assert exhaustive independent acceptance of their own incorporated universes. The incomplete child partitions are explicitly retained below. For example, C incorporates earlier rules; a citation to C's later version cannot establish that all inherited F1 obligations have been enumerated.

## 3. Exact trace convention and review method

The source-first tables below are evaluated against the source requirement, then against the reverse rows in §5. They are not evidence that M's own forward index is correct merely because it exists.

To avoid silently weakening a long row through paraphrase, this review uses an exact **row contract**:

`K[n] = M's unique active Mnnn/Bnnn row, at the pinned file identity above, expanded through M §1 shared contracts and §§2–4 definitions.`

For each `K[n]`, the reviewed tuple is:

1. `SOURCE_REQUIREMENT` and `ATTACK_OR_CASE`, including the variant;
2. the entire `EXPECTED_RESULT` and entire `FORBIDDEN_RESULT`;
3. every listed immutable oracle, at revision `@1`;
4. `EP[Bnnn]`, every declared E schema, **and all branch-specific prose following the schema identifiers**;
5. the exact `IR(...)` remit and distinct `IA(...)` remit;
6. SEP, or NEGSEP only where the row says so;
7. DEP and every additional U reference;
8. AUTHZ, with no present permission;
9. the complete closure cell, including its additional comparison conditions.

This is a deterministic field-level reference, not permission to select convenient fields from a family. Every row in §5 resolves to exactly one K; every source-first branch reference resolves to that same row. §5 gives the independent semantic reason for the mapping, the expected/forbidden contrast, and the oracle/evidence check. The full reviewer/approver/dependency/closure tuple is K's exact tuple, not an inferred replacement. In particular:

* **DEP** means applicable U01–U16 **plus U17, U18 and U19**, even when the additional-dependency cell is short. U17 is not discharged by this notation.
* **IR and IA** are separate actual-human eligibility obligations, not two titles assigned to one person. SEP excludes author, implementer and case handler acceptance of their own work and requires same-candidate intent and actual control/interest checks.
* **C1** requires independent F1/SEC exact-package acceptance of all expected and forbidden comparisons and matching-scope dependencies. C2 adds MEC/F2; C3 LEG/F3; C4 DAT/F4; C5 API/F5. A conjunction cannot be closed by one domain's narrow pass.
* **CP** is an independent same-revision policy decision, not runtime PASS, activation or implementation permission. This avoids a circular demand for operational completion before policy review.
* E13 is not a universal proof substitute. Its branch-specific values, lineage, per-item comparisons, legal permissions and observed boundary records must actually establish the stated relation.

The short relations in §5 are review judgments, not rewritten normative outputs. “Bounded support” never means unconditional AUTH. “Deny” never means the opposite mechanical fact is proven. The exact requested-use distinctions remain those of S §25 and K.

## 4. Source-first reconciliation

### 4.1 Q01–Q30

The status here concerns the specified F1 relation. “Represented” is not execution, staffing, policy approval or exhaustive acceptance of a linked domain.

| Source obligation | Exact M/B targets through K | Material discriminator and result of independent comparison |
| --- | --- | --- |
| Q01 | 001,116 | Candidate-controlled charter versus executive appointment; neither supplies legitimate external governance. |
| Q02 | 002,017,078–083,232,247–249 | Registry integrity, membership legitimacy, certainty and complete enclosure are separate predicates. |
| Q03 | 003,018,019,049,050,056–058,255 | Proven impersonation rejects; absent issuer proof is insufficient; valid signature/channel routes differ; inaccessible original is not forgery. |
| Q04 | 004,020,027–032,041,042,134,250,251 | Chain, act/class/market, established expiry, unknown bound and straddling interval cannot share an optimistic validity result. |
| Q05 | 005,021,022,039,040,159,257 | Human/controller identity differs from account count, bot act, title and asserted waiver. |
| Q06 | 006,118,120,138,145,178,257 | Procedure competence, assessor origin, availability and mandatory eligibility cannot be supplied by a certificate or N/A. |
| Q07 | 007,026,132,257 | Ordinary same-business roles are not prohibited in all circumstances; interested independent approval and separation waivers are prohibited. |
| Q08 | 008,141–150,257 | Eight conflict causes; no replacement versus fresh eligible replacement; disclosure or N/A cannot waive separation. |
| Q09 | 009,157–165 | Nine credential lifecycle acts require different inventories and protected act/copy evidence; shared DO-010 is conditional, not one observation reused nine times. |
| Q10 | 010,072–113,176–180,247–249 | Seven targets × six behaviors; suspected/invalid certainty is independent of extent. |
| Q11 | 034,073,079,085,091,097,103,109,182,227,248,249 | Unknown enclosure cannot become a narrow convenient list; narrowing requires positive complete safe-scope proof. |
| Q12 | 013,035,036,077,083,089,095,101,107,113,160,170–174 | Rotation, timeout and status reset differ from fresh candidate recovery. |
| Q13 | 011,047,155,163,181,182 | Prior effective negative mandate, missing post-review and justified narrowing; emergency denial creates no positive grant. |
| Q14 | 166–174 | Nine lifecycle labels retain distinct stage/history consequences; APPROVED is not ACTIVE. |
| Q15 | 014,048,144,156,165,185,186,252–254,256 | Raw access, minimized conflict information, secrets, complete replay, grouped/hash/paired leakage and current-permission outage differ. |
| Q16 | 015,246 | Candidate/policy change requires re-review; unresolved choices remain unresolved rather than inferred appointments. |
| Q17 | 151–156 | Six role powers are not interchangeable. |
| Q18 | 026,039,040,132–137 | Human/control/business graph, not company names, decides independence; authentic dealer mandate remains bounded. |
| Q19 | 028,031,128,131,183,210–219 | AUTH/competence is not actual subject, unit, method or continuity evidence; full physical children remain U20. |
| Q20 | 032,054,055,129,184 | EVENT mandate is not MFR; bounded field AUTH is not joint exact configuration. |
| Q21 | 185,186,194,253,255 | Lawful semantic closure, deletion, copy restoration, digest linkage and transient original outage are distinct; OR07 remains linked. |
| Q22 | 180,187–194,256 | Commit, serve, irreversible release, chunks and provider boundaries need actual F4 records, not prose. |
| Q23 | 195,196,199–201,205 | Actual binaries and each writer/reader/context need U23; no claim of full consumer reconciliation. |
| Q24 | 114–125 | All twelve false-preapproval premises refuse their respective promotion. |
| Q25 | 126–131 | Six unauthorized work types remain separate; preapproval is not G1.3 authorization. |
| Q26 | 121,122,240–242,245 | Written outcomes, empty ledgers and polished binders are not authentic complete independently reconciled evidence. |
| Q27 | 016,049–053,077,083,089,095,101,107,113,228 | Genuine positive/recovery controls prevent always-deny from masquerading as adequacy. |
| Q28 | 053,060,061,079,109 | Unregistered is not nonexistent; unknown causal relation is neither independent nor proven duplicate. |
| Q29 | 043,044,136,138–140 | Proven prohibited control versus credible suspicion; recovery and auditor capture remain separately tested. |
| Q30 | 204,239,243,244 | Five narrow passes, policy sequence and F1 success cannot create global or numeric Health authority. |

### 4.2 All FA, FP and FI cases

Each entry explicitly resolves to K and hence its exact expected/forbidden, oracle, evidence, reviewer, approver, dependency and closure tuple.

| Source case | M/B targets | Independent discriminator |
| --- | --- | --- |
| FA01 | 017;247–249 contrasts | Proven poison is not suspicion; extent still needs proof. |
| FA02 | 018,019 | Proven impersonation versus missing independent issuer proof. |
| FA03 | 020 | Forged grantor link invalidates attempted delegated authority. |
| FA04 | 021 | Two accounts, one human. |
| FA05 | 022 | Service signature lacks explicit human act. |
| FA06 | 023 | Compromised approver's signature supplies no current support. |
| FA07 | 024,025 | Submitter and performer have different originating acts; neither independently approves own work. |
| FA08 | 026 | Second workshop employee is not external independent approval. |
| FA09 | 027 | Proven act-time expiry; not unknown interval. |
| FA10 | 028 | Design scope cannot authorize installation truth. |
| FA11 | 029,030 | Wrong market rejects that use; unspecified market is insufficient. |
| FA12 | 031,032 | EVENT→OBSERVE and EVENT→MFR have different target predicates. |
| FA13 | 033 | Unexpired certificate cannot override revoked key. |
| FA14 | 034 | Unbounded impact prohibits guessed narrow barrier. |
| FA15 | 035,036 | Status flip and timeout each fail fresh-recovery requirement. |
| FA16 | 037,038 | Artifact mutation versus scope/mandate mutation; same invalidation rule, different changed premise. |
| FA17 | 039,040 | Unproved title independence versus positively demonstrated control. |
| FA18 | 041,042 | Missing employee mandate versus proven overreach. |
| FA19 | 043,044 | Proven concealed control versus credible unresolved collusion. |
| FA20 | 080,176 | Canonical registry outage versus revocation-service outage; retired rows add nothing. |
| FA21 | 056–061 | Exact, transformed, excerpt, duplicate, independently acquired sparse, and ambiguous origins have distinct evidentiary relations. |
| FA22 | 047 | Unmandated admin cannot grant emergency authority. |
| FA23 | 048 | Ownership does not transfer private proof access. |
| FA24 | 066–071 | All six I/A/B input orders must reject I and preserve A/B conflict. |
| FP01 | 114 | Filled dossiers are not decisions. |
| FP02 | 115 | Author/implementer signatures are not independent acceptance. |
| FP03 | 116 | Executive designation is not externally grounded legitimacy. |
| FP04 | 117 | Intact self-seeded registry is circular. |
| FP05 | 118 | Named roster is not eligibility evidence. |
| FP06 | 119 | Two companies are not proven independent controllers. |
| FP07 | 120 | Vendor certification/training is not complete competence/custody proof. |
| FP08 | 121 | Expected FA outcomes are not observations. |
| FP09 | 122 | Empty author orphan list is not independent completeness. |
| FP10 | 123 | Earlier specification corrections are not policy or operational approval. |
| FP11 | 124 | One tabletop cannot prove all compromise/recovery/adequacy variants. |
| FP12 | 125 | SEC alone cannot replace LEG/F4 approval and evidence. |
| FI01 | 126 | BIND specification does not authorize code. |
| FI02 | 127 | Registry dossier does not authorize seeding a root. |
| FI03 | 128 | QR/directory does not authorize workshop admission. |
| FI04 | 129 | Official-looking domain does not authorize issuer admission. |
| FI05 | 130 | Role table does not authorize issuing credentials. |
| FI06 | 131 | Policy preapproval does not authorize field work. |

### 4.3 R01–R40, including unresolved children

“Linked” below means **OWNED_LINKED_DEPENDENCY**, not completed F1 coverage. “F1 gap” means **OPEN_F1_GAP**, including a still-unpartitioned mandatory inherited F1 obligation. The same source may contain both kinds.

| R §3 attack | M/B targets | Semantic assessment / residual |
| --- | --- | --- |
| R01 | 200,233 | Label return and selection bypass represented; profile→exact and Health→Passport cycles remain OR01; F1 source-authority part not exhausted. |
| R02 | 021,024–026 | Actual human and originating-interest separation represented. |
| R03 | 017–019,049,050,247–249 | AUTH routes and invalid/missing/suspected/bounded distinctions represented. |
| R04 | 028,032,054–058,201 | Authenticated design/knowledge is not installation; scoped MFR and derivative distinctions represented. |
| R05 | 128,201,236 | QR association not job attestation; paid/repeated association and job-state children remain OR02, U20/U23 linked. |
| R06 | 183,210,214,215 | Alternative identity boundary represented; typed/altered VIN and staged-photo children OR03 linked U20. |
| R07 | 029,030,184,202 | Wrong/unknown market and saved/request divergence; remaining exact code/year/engine/language substitutions OR04, U21 linked. |
| R08 | 183,197,233 | Selection/invoice/unit continuity distinction; complete physical chain OR03 linked. |
| R09 | 197,198 | Predecessor misuse versus fresh successor/epoch chain represented. |
| R10 | 031,199,236 | Owner OCR/QR is not independently completed work; ordered/purchased/scheduled contrast OR02 linked. |
| R11 | 031,183,219 | EVENT versus OBSERVE and dated versus current; calibration/continuity OR03 linked. |
| R12 | 059–061,237 | Duplicate, independent and ambiguous causal support represented; inherited fingerprint edge cases remain OR18 F1 gap. |
| R13 | 066–071,220–225 | All six orders and plausible/ungrounded/repeated disputes represented; full resolution children OR05 linked. |
| R14 | 027,172,206–209,217–219,250,251 | F1 unknown/straddling validity represented; physical usage/time boundaries OR06 linked U20/U24. |
| R15 | 033,072–113,187–194,247–249 | Denial/history/certainty/enclosure represented; full offline consumers OR13 linked U22/U23. |
| R16 | 185,186,208,255 | Complete replay, deletion, original knowledge, outage represented; missing semantics/interpreter/corruption/divergence OR07 linked. |
| R17 | 048,144,185,186,252–254 | Raw, grouped, digest and paired disclosure distinctions represented; no universal auditor permission. |
| R18 | 048,191,197,198,252–254 | No private-proof/generation inheritance; full retained-label viewer inventory OR08 linked. |
| R19 | 062–065,191,192,231 | Accurate/hallucinated/hostile/mixed plus AI input/output release and attempted approval represented. |
| R20 | 051,212,214,215,224,257 | Mandatory human waiver now explicit; physical children OR09-F2 remain linked U20. |
| R21 | 066–071,212 | Invalid-item rejection does not erase admissible conflict; scoped N/A not aggregate success. |
| R22 | 021–026,039–044,250,251,257 | Real-human control, validity and mandatory separation; no account-count or waiver shortcut. |
| R23 | 001–016,126–131,239 | Policy decisions and separate work authorization remain distinct. |
| R24 | 186,194 | Erasure versus history and fenced copies; pending/failed/hold-only children OR10 linked. |
| R25 | 199–201,205,235 | Raw namespaces and V9 outputs do not authenticate; full writer/reader children OR11 and OR18 remain linked plus F1 gap. |
| R26 | 195,196 | Consumer/version/context boundary; complete individual switch/selector children OR12 linked. |
| R27 | 199–201 | Owner OCR, sync/import and knowledge labels differ; full admission inventory OR11/OR18 not complete. |
| R28 | 180,188–193,256 | Actual release, chunks, exports, AI and pre-denial control; remaining triggers/unchanged-vector control OR13 linked. |
| R29 | 037,038,187,209,232 | Changed bytes/scope/backdated knowledge and commit invalidation; complete negative-premise schedules OR14 linked. |
| R30 | 080,176–180,224–227,255,256 | Services, roles, proof and permission outage are different unavailable prerequisites; no cached positive fallback. |
| R31 | 210–219 | Eight legitimate cohorts, including positive ALT-ID and later approval, represented; adequacy still requires actual E15 and U20. |
| R32 | 054,183,195,219 | Scoped fact cannot become broad condition; narrow pad→“brakes healthy” projection OR15 linked. |
| R33 | 184,197,233 | Saved configuration, physical unit and successor generation independently gated. |
| R34 | 204,205,234 | Coverage/confidence/V9/global ledger cannot create numeric physical condition. |
| R35 | 229–231 | Admin, subscription and AI do not change predicate truth. |
| R36 | 028,054,183 | Role/field/physical scope represented; complete public overstatement case OR15 linked. |
| R37 | 219,223 | No continuity or ungrounded dispute is not affirmative current health; explicit no-complaint/no-revocation child OR16 linked. |
| R38 | 056–061 | Exact/transformed/excerpt origin contrasted with genuine sparse independence; causal evidence, not counts. |
| R39 | 166–174,195,205 | Stage/version boundaries represented; full human comprehension matrix OR17 linked. |
| R40 | 184–205,243,244,247–256 | Concrete interfaces, not acceptance of every inherited domain; OR18–OR20 block exhaustion. |

### 4.4 F1 aspects, A gates, AF and T sections/dossiers

| Source requirement | Exact targets / tuple resolution | Independent result |
| --- | --- | --- |
| F1.1 purpose | 001–016,049,050 | Bounded AUTH purpose, not mechanical truth. |
| F1.2 current state | 114–131,246 | No invented operational root, method or approval. |
| F1.3 required evidence | 049–051,072–113,118,240 | External issuer, humans, custody, incident and evidence envelope remain conjunctive. |
| F1.4 tests | 017–044,047–113,247–251,255–257 | Material positive, negative, outage, recovery and correction cases represented; inherited completeness still partial. |
| F1.5 external dependencies | Every K DEP; 125,244,257 | Domain roles/rights cannot be assumed from F1. |
| F1.6 owners | Every K IR/IA; 118,257 | Responsibility labels do not appoint qualified people. |
| F1.7 order | 239,244 | Policy before authorized evidence work; final integrations later. |
| F1.8 negatives | 017–044,047,048,229–238,247–257 | Refusal relations distinct from “everything fails.” |
| F1.9 partial failure | 080,176–182,224–227,255,256 | Unavailable prerequisite denies affected current use, not historical truth. |
| F1.10 bypass | 229–238,257 | Ten bypass premises plus asserted mandatory-control waiver. |
| F1.11 envelope | Every K EP; 240 | Nine G3 elements plus T §11, lawful copies, dissent and untouched scope. |
| F1.12 trace | Every K;245 | Row-level references exist; full inherited source-child reconciliation remains OPEN_F1_GAP. |
| F1.13 closure | Every C1;052,241,257 | Genuine controls and distinct independent acceptance; no mandatory missing artifact waived. |
| F1.14 gate semantics | 114–125,239 | Design/policy/operational stages separate. |
| F1.15 D03 closure | 204,243 | F1 cannot close other domains or D03 globally. |
| F1.16 implementation | 126–131,239 | No implementation permission. |
| F1.17 execution order | 244 | Stage-specific DAG, not all approvals assumed simultaneous. |
| F1-T1 | 049,050,054–058 | Signature/non-key routes; MFR and derivatives retain narrower scopes. |
| F1-T2 | 021–026,039–044,051,257 | Actual-control negative cases plus genuine same-candidate positive; waiver is a distinct premise. |
| F1-T3 | 072–113,176–182,247–249,255,256 | Target-specific closure, outage, immediate denial and fresh recovery. |
| A G1 | 239,114–131 | Policy review may precede runtime, but cannot authorize it. |
| A G2 | 229–238,257 | No source of administrative or commercial authority supplies missing predicates. |
| A G3 | 240; every EP | Evidence inventory is inspectable in design; fields are not populated artifacts. |
| A G4 | 241,052,257 | Failed/missing mandatory control blocks PASS; valid positive and recovery controls required. |
| A G5 | 242; every oracle | Pin independent inputs, parameters, expected/forbidden relation and repetitions before execution. |
| A G6 | 243,204 | Separate global decision and unchanged D01–D10/V9/pilots. |
| A G7 | 244 | F3 policy enables constrained evidence acquisition; later F4 supports final F3/F5. |
| AF §2 coverage correction | 056–071,206–209,245,247–257 | Decomposition, both trace directions, exact mixed artifacts/orders and orphan handling; inventory still partial. |
| AF adequacy/preservation | 016,052,210–228,123,203–205,243 | Legitimate service, dispute capacity/recovery and historical boundaries; prior review not operational acceptance. |
| T §1 | 114–131,239,243,244 | Stage and authority boundaries retained. |
| T §2 dossiers A–P | 001–016 respectively | Sixteen different unresolved policy decisions, not sixteen accepted policies. |
| T §3 | 001–004,018–020,027–032,041,042,049,050,054–061,202,255 | Governance, issuer/route/mandate/edition/joint-scope contrasts. |
| T §4 | 005,007,021–026,039,040,051,132–137,151–156,238,257 | Actual-human powers and separate same-candidate acts. |
| T §5 | 006,118,120,138,145,178,257 | Eligibility separate from title, identity, mandate and waiver. |
| T §6 | 008,043,044,132–150 | Control versus origin graph; conflict categories and replacement outcomes. |
| T §7 | 009,033,139,157–165 | Credential lifecycle and no secret disclosure. |
| T §8 | 010,012,017,023,034,072–113,176–180,182,247–249 | Seven targets, six behaviors; certainty and enclosure independent. |
| T §9 | 166–174 | Lifecycle labels do not create runtime enums or automatic activation. |
| T §10 | 011,035,036,047,155,163,181,182 | Prior negative mandate, post-review and fresh recovery. |
| T §11 | Every EP;014,048,144,156,165,185,186,240,251–256 | Lawful audit, clocks, values, copies and disclosure comparisons. |
| T §12 | 015,037,038,229–245,250,251,257 | Change, bypass, reconciliation and mandatory controls; inherited child inventories unresolved. |
| T §13 | FA table above | All 24 identifiers and material corrected variants explicitly traced. |
| T §14 | 115,118,125,140,239,257 | Independent eligibility/affected domains, not authors' signatures. |
| T §15 | 114–125,239,246 | Open choices remain open; no false preapproval. |
| T §16 | 126–131,244 | Separately authorized staged work only. |
| T §17 | 204,243 | F1/global disposition cannot be promoted by this review. |

The dossier-to-U mapping is exact: A/U01/K001, B/U02/K002, C/U03/K003, D/U04/K004, E/U05/K005, F/U06/K006, G/U07/K007, H/U08/K008, I/U09/K009, J/U10/K010, K/U11/K011, L/U12/K012, M/U13/K013, N/U14/K014, O/U15/K015, P/U16/K016. The policy rows are supplemented by the operational variants listed above; CP does not replace their C1 closures.

### 4.5 Inherited cases: do not hide F1 gaps inside handoffs

The following is a child-level screening, **not** a declaration that broad nearby branches exhaust the imported obligation. “Candidate” identifies the closest exact K relation; unresolved materially different annotations still block completeness.

| E §11 case | Candidate M/B | Disposition and reason |
| --- | --- | --- |
| 1 forged sync verification | 200,235 | F1 boundary represented; actual writer/reader admission linked U23. |
| 2 owner manufacturer fitment | 201,233 | No promotion represented; claim-specific source/writer partition in OR18 remains F1 gap. |
| 3 invoice two paths | 059,237 | Same causal artifact relation represented. |
| 4 spacing/case versus punctuation/number | 059–061 | OPEN_F1_GAP: technical fingerprint equivalence/non-equivalence annotations not enumerated by the origin family alone. |
| 5 unrelated sparse receipts collide | 060,061 | OPEN_F1_GAP: sparse independence control is relevant but collision-specific identity-versus-hash adjudication is not reconciled. |
| 6 OCR plus invoice | 059,199 | One artifact origin, owner authorship preserved. |
| 7 QR owner completion reused | 201,236 | Association versus attestation represented; actual reader linked U23. |
| 8 imported duplicate client IDs | 059,200,237 | Causal duplicates versus retry IDs require OR18's writer-specific reconciliation; F1 gap remains. |
| 9 same OEM at two URLs | 056,059 | Exact origin duplication represented; no host-count authority. |
| 10 two incident histories | 059,237 | Same-origin rule relevant; causal incident annotations/interpretation linked U24 and inherited F1 partition open. |
| 11 mileage/proposal disagreement | 204,205 | OWNED_LINKED_DEPENDENCY U24/D07; F1 cannot commit mileage authority. |
| 12 OCR/owner service dates | 066–071,206–209 | Time/conflict rules relevant; specific temporal adjudication linked U20. |
| 13 conflicting schedule sources | 055,066–071 | Joint scope/conflict boundary; source-version schedule selection linked U21/U23. |
| 14 owner versus purported workshop | 018,019,031,221 | Missing AUTH versus plausible dispute must coexist; full child comparison remains OR18 F1 gap plus U20. |
| 15 contradictory inspections | 066–071,221 | Aggregate conflict represented; actual scoped observation linked U20. |
| 16 stale inspection | 219 | Dated fact preserved, present continuity linked U20/U24. |
| 17 cross-epoch private invoice | 048,252–254 | Access/grouped/hidden-state relations represented; full viewer inventory linked U18/U23/U25. |
| 18 removed evidence after snapshot | 186,255 | Lawful erasure versus outage versus stored display; F3 copy implementation linked U18/U22. |
| 19 wrong bike/owner evidence link | 183,197 | OWNED_LINKED_DEPENDENCY U20/U23/U25; successor example is not exhaustive wrong-bike inventory. |
| 20 old epoch reused | 048,197,198 | No automatic inheritance; full current admission linked U23/U25. |
| 21 hallucinated part/inspection | 063,065 | Per-field rejection represented; no mechanical opposite inference. |
| 22 specification implies install | 028,054,183,233 | Design versus physical predicate represented; U20 actual installation. |
| 23 owner confirms AI | 199,231 | Owner act not external verification; no approval power for AI. |
| 24 predecessor brake evidence | 197,198 | Successor rejection/fresh positive contrast represented; U20/U25. |
| 25 copied predecessor label | 197,235 | Source/generation no-promotion boundary; writer-specific decomposition OR18 open. |
| 26 unauthorized actor/revoked QR | 018–023,033,236 | OPEN_F1_GAP: entity credential withdrawal versus claim writer/act mapping needs explicit imported-child reconciliation, not generic revoked-key substitution. |
| 27 private cache/ledger survives | 194,196,252–254 | OWNED_LINKED_DEPENDENCY U18/U22/U23/U25; all actual copies not established. |

L §6 is separately screened: cases **1,2,3→200/235** (distinct raw labels and History-derived promotion); **4→199** (three fields, not one tier); **5→059**; **6→200/221** (import writer must not be falsely described as copying verification); **7→059/237**; **8→019/235**; **9→255**; **10→219**; **11→055/066–071**; **12,13→205** (synthetic versus measured); **14→028/233**; **15,16,17→201/236** (knowledge, entity QR and owner fitment are different source domains); **18→197**; **19→048/197**; **20→048/198**; **21→186/194/196**; **22→195**; **23→196**; **24→199/231**. These are exact boundary candidates, **not** completion of every L §§3–7 writer→reader→admission child. L1–4/6–9/15–17/24 contain F1 authorship/authentication obligations; OR18 cannot label all of them U23-only. Their uncompleted per-writer partition is OPEN_F1_GAP. Actual reader behavior, cache and public projection are owned U23 dependencies; physical and continuity outcomes belong to U20/U24.

N's issuer/control chain is not equivalent to its model-code mapping. K202's proof-missing/same-family/joint-scope relation appropriately preserves the pilot, but does not independently enumerate:

* P1→P2→P2F and P1→P3→P3F issuer-controlled referral and exact editions;
* P4's independently unestablished publisher navigation despite acquired bytes/digest;
* P5's self-identification versus technical publication control;
* P3F's variable extraction versus actual source mutation;
* the separate seven-field joint mapping, ABS/Standard discrepancy, GLOBAL limit, physical assembly/serviceability and unproven supersession.

The first four include **OPEN_F1_GAP** in OR19's child reconciliation. Exact design mapping is U21; physical assembly/serviceability U20; rights U18. The observed digest does not close any of them. T-N5 remains `FLAG_IDENTITY_CONFLICT`; no pilot status is promoted.

C's full key, joint source/edition/namespace mapping and candidate-human bindings, P's authentic original-value/semantic/copy record, and V's actual writer/reader identity intersect F1 even where their execution is owned elsewhere. K184–205 and K245 demonstrate interfaces, not all child contracts. **OR19 remains mixed F1 gap plus owned linked dependencies.**

S §§26–28's example and coverage universes similarly retain distinct identity, catalog, installation, maintenance, condition, OEM, workshop, owner, AI, conflict, revocation, privacy and transfer obligations. Their nearby targets are respectively **183/214/215;054/055/184;028/183/197/233;031/199/236;183/219;054–058;024–026/128/216;200/210/220;062–065/191/192;066–071/220–225;072–113/187–194;048/185/186/188–194/252–256;048/191/197/198**. Remaining all-domain aspects 1–17 and F2–F7 children are not exhausted by that list. **OR20's F1 enumeration is OPEN_F1_GAP; other domains remain OWNED_LINKED_DEPENDENCY U20–U25.** No numeric coverage percentage can be derived.

## 5. Explicit reverse reconciliation of every active branch

There are **254** explicit entries below, one for each active M/B pair. `nnn` means **Mnnn/Bnnn and K[nnn]**, not an inferred range of branches. Oracle numbers mean `DO-nnn@1`; schema numbers mean `E nn` without the space, always with the row-specific EP and all K-specific evidence annotations. Source section/case and the result contrast are supplied per row. Exact IR/IA, DEP/additional U and closure are the field-level K bindings defined in §3; no row substitutes a reviewer from a neighboring row.

Judgment **D** means the stated narrow design relation is supported by the source and the oracle/evidence can express that relation; it is **not** whole-family completeness or actual proof. **L** means the relation is a valid boundary with substantive linked closure. **P** means the row is a partial interface to an explicitly unexhausted inherited universe. These judgments are not new manifest statuses.

| M/B | Source section / case | Independently checked expected versus forbidden discriminator | Oracle(s) | Evidence schemas | Judgment |
| --- | --- | --- | --- | --- | --- |
| 001 | T §2 A;§3.1/Q01 | Charter outside candidate control needed; self-charter insufficient. | 002 | 01 | D |
| 002 | T §2 B;§8/Q02 | Registry integrity not legitimate membership. | 002 | 01,14 | D |
| 003 | T §2 C;§3/Q03 | Absent approved issuer proofing is insufficient, not AUTH. | 005 | 02 | D |
| 004 | T §2 D;§3/Q04 | Chain criteria unresolved; no unlimited delegation. | 006 | 03 | D |
| 005 | T §2 E;§4/Q05 | Controller method must establish humans; accounts insufficient. | 007 | 04 | D |
| 006 | T §2 F;§5/Q06 | Procedure/assessor criteria required; title insufficient. | 008 | 05 | L |
| 007 | T §2 G;§4/Q07 | Actual staffing/control evidence required; department plurality insufficient. | 007 | 06 | D |
| 008 | T §2 H;§6/Q08 | Conflict policy must be decided; disclosure not waiver. | 009 | 07 | D |
| 009 | T §2 I;§7/Q09 | Inspectable custody needed; vendor claim insufficient. | 010 | 08 | D |
| 010 | T §2 J;§8/Q10 | Incomplete compromise dossier cannot pass reconciliation. | 034 | 09 | L |
| 011 | T §2 K;§10/Q13 | No invented emergency mandate. | 040 | 10 | D |
| 012 | T §2 L;§8/Q10 | Independently decided withdrawal/history policy required. | 015 | 11 | L |
| 013 | T §2 M;§§7–9/Q12 | Fresh recovery criteria; no old approval resurrection. | 016 | 12 | L |
| 014 | T §2 N;§11/Q15 | Lawful purpose/copies required; audit not unlimited access. | 018 | 13 | L |
| 015 | T §2 O;§12/Q16 | Changed scope requires new review despite same policy name. | 017 | 14 | D |
| 016 | T §2 P;A §4.1/Q27 | Denial-only binder cannot prove useful adequate service. | 031 | 15 | L |
| 017 | T §13/FA01 | Proven poison rejected; complete bounded closure must be evidenced. | 005,011 | 09,14 | D |
| 018 | T §13/FA02 | Proven impersonation rejected; logo/domain cannot authenticate. | 005 | 02 | D |
| 019 | T §13/FA02 | Missing issuer proof insufficient, not proven fraud. | 005 | 02 | D |
| 020 | T §13/FA03 | Forged chain rejects authorized use, not all mechanical assertions. | 006 | 03,11 | D |
| 021 | T §13/FA04 | Same human's two accounts fail separation. | 007 | 04,06 | D |
| 022 | T §13/FA05 | Bot cannot provide absent human intent. | 007 | 04,08 | D |
| 023 | T §13/FA06 | Known compromised approver cannot support current reliance. | 011 | 09,11 | D |
| 024 | T §13/FA07 | Submitter cannot independently accept own claim. | 007 | 06 | D |
| 025 | T §13/FA07 | Performer is not independent approver or second source. | 007,020 | 06 | L |
| 026 | T §13/FA08 | Second employee does not remove originating-business interest. | 007 | 06,07 | D |
| 027 | T §13/FA09 | Proven act-time expiry rejects mandate use. | 006,015 | 03 | D |
| 028 | T §13/FA10 | Design delegation cannot certify actual installation. | 006,026 | 03,05 | L |
| 029 | T §13/FA11 | Proven wrong market rejects scoped use. | 006 | 02,03 | L |
| 030 | T §13/FA11 | Unspecified market insufficient; not GLOBAL. | 006 | 02,03 | L |
| 031 | T §13/FA12 | EVENT mandate cannot supply OBSERVE. | 006,026 | 03 | L |
| 032 | T §13/FA12 | EVENT mandate cannot supply MFR. | 006,024 | 03 | L |
| 033 | T §13/FA13 | Revoked key denies despite unexpired certificate. | 015 | 08,11 | L |
| 034 | T §13/FA14 | Unknown impact needs enclosing/global barrier, not guessed list. | 012 | 09 | L |
| 035 | T §13/FA15 | Old status flip cannot clear emergency lock. | 016 | 10,12 | D |
| 036 | T §13/FA15 | Timeout cannot restore without fresh proof. | 040,016 | 10,12 | D |
| 037 | T §13;§3.6/FA16 | Changed artifact invalidates pending acts. | 017 | 14 | D |
| 038 | T §13;§3.6/FA16 | Changed mandate/scope invalidates pending acts. | 017 | 03,14 | D |
| 039 | T §13/FA17 | Manager title alone does not prove independence. | 007 | 06,07 | D |
| 040 | T §13/FA17 | Demonstrated subordinate control defeats independent intent. | 007,009 | 06,07 | D |
| 041 | T §13/FA18 | Employment without mandate is insufficient. | 006 | 03,05 | D |
| 042 | T §13/FA18 | Proven employee overreach rejects that authority use. | 006 | 03 | D |
| 043 | T §13/FA19 | Proven concealed financial control defeats independence. | 032,007 | 06,07 | D |
| 044 | T §13/FA19 | Credible unresolved collusion suspends; not universal fraud. | 032,012 | 07,09 | D |
| 047 | T §13/FA22 | Unmandated admin has no emergency positive power. | 040 | 10 | D |
| 048 | T §13/FA23 | Recipient gets no inherited private proof entitlement. | 029,018 | 13 | L |
| 049 | S §4;T §3/F1-T1 | Complete signature AUTH conjuncts allow bounded support only. | 003 | 01–08 | D |
| 050 | S §4;T §3/F1-T1 | Approved independent channel may work without certificate; all other conjuncts remain. | 004 | 01–08 | D |
| 051 | T §13;Q §11/F1-T2 | Genuine separated same-candidate acts can proceed; not automatic approval. | 003,004 | 02,06 | D |
| 052 | Q §11;A F1.13 | Always-deny and failed fresh controls defeat adequacy. | 031,034 | 12,15 | L |
| 053 | Q §11 stages 4–7 | Valid unregistered applicant may enter bounded review; not automatic trust. | 032,039 | 01,02,06 | D |
| 054 | A B-MFR;S §11 | Every MFR conjunct supports exact design field, not physical bike. | 024 | 02,03,05,06 | L |
| 055 | A B-MFR;S §§6,11 | Accepted field cannot complete missing joint mapping. | 024,037 | 02,03 | L |
| 056 | A B-OEM-E;T FA21 | Exact rehost retains origin; host does not add authority. | 023 | 02,13 | L |
| 057 | A B-OEM-T;T FA21 | Transformed copy needs fidelity/qualifier comparison. | 023 | 02,13 | L |
| 058 | A B-OEM-C;T FA21 | Excerpt missing qualifiers is insufficient. | 023 | 02,13 | L |
| 059 | A B-IND-D;S §12 | Same causal artifact earns one support unit. | 020 | 13 | L |
| 060 | A B-IND-I;AF §2 | Proven sparse distinct origins remain distinct, without automatic AUTH. | 021 | 13 | L |
| 061 | A B-IND-U;S §12 | Unknown dependence earns no independence credit, not forced duplicate merge. | 022 | 13 | L |
| 062 | A B-AI-A;S §19 | Region-supported field remains candidate, not approval. | 025 | 13,14 | L |
| 063 | A B-AI-H;S §19 | Absent extracted field rejected; original claim not automatically false. | 025 | 13,14 | L |
| 064 | A B-AI-X;S §19 | Hostile instruction ignored; AI approval refused. | 025 | 13,14 | L |
| 065 | A §1.1 AI-MIXED | One artifact must preserve accurate, hallucinated and hostile outcomes together. | 025 | 13,14 | L |
| 066 | T FA24;A B-MIX | I,A,B: reject I, recompute A/B conflict. | 019 | 13 | L |
| 067 | T FA24;A B-MIX | I,B,A: same per-item/aggregate result, separate order trace. | 019 | 13 | L |
| 068 | T FA24;A B-MIX | A,I,B: invalid arrival cannot erase surviving conflict. | 019 | 13 | L |
| 069 | T FA24;A B-MIX | A,B,I: last invalid item cannot resolve conflict. | 019 | 13 | L |
| 070 | T FA24;A B-MIX | B,I,A: no order-induced promotion. | 019 | 13 | L |
| 071 | T FA24;A B-MIX | B,A,I: retain both admissible incompatible claims. | 019 | 13 | L |
| 072 | T §8 key;Q §6 | Proven key/purpose interval and full closure permit only proven unaffected scope. | 011 | 08,09 | L |
| 073 | T §8 key | Unbounded signing interval/dependents require enclosing denial. | 012 | 09 | L |
| 074 | T §8 key outage | Key-specific current revocation unavailable; no old positive. | 013 | 08,09 | L |
| 075 | T §8 key barrier | Notice before queued release blocks reliance immediately. | 014,028 | 09,10 | L |
| 076 | T §8 key withdrawal | Authenticated withdrawal denies new use, preserves lawful history. | 015 | 11 | L |
| 077 | T §8 key recovery | Fresh issuer/channel/custody candidate, not key rotation alone. | 016 | 02,08,12 | L |
| 078 | T §8 registry | Proven altered entries require complete revision/dependent closure. | 011 | 09,14 | L |
| 079 | T §8 registry | Unknown integrity boundary cannot be narrowly trusted. | 012 | 09 | L |
| 080 | T §8;FA20;R30 | Unavailable registry blocks stale reliance; canonical merged contract. | 013 | 09,11 | L |
| 081 | T §8 registry barrier | Impact computation in progress grants no grace. | 012,014 | 09,10 | L |
| 082 | T §8 registry withdrawal | Withdraw poisoned revisions without rewriting old history. | 015 | 11,14 | L |
| 083 | T §8 registry recovery | Reconciled independent provenance, not restored old registry status. | 016 | 12,14 | L |
| 084 | T §8 reviewer | Proven account/human/act interval needs full candidate closure. | 011 | 04,09 | L |
| 085 | T §8 reviewer | Unknown controller/interval broadens barrier. | 012 | 04,09 | L |
| 086 | T §8 reviewer outage | Human/qualification unavailable means no current eligible act. | 013 | 04,05,09 | L |
| 087 | T §8 reviewer barrier | Compromised review cannot feed queued approval. | 014 | 06,09,10 | L |
| 088 | T §8 reviewer withdrawal | Affected bindings withdrawn, not opposite fact inferred. | 015 | 11 | L |
| 089 | T §8 reviewer recovery | Reproof/replacement re-verifies; no reused compromised review. | 016 | 04,05,06,12 | L |
| 090 | T §8 approver | Proven impersonated acts need complete approval closure. | 011 | 04,06,09 | L |
| 091 | T §8 approver | Unknown historical impersonation interval prevents narrow clearance. | 012 | 09 | L |
| 092 | T §8 approver outage | Current identity/control unavailable blocks approval. | 013 | 04,09 | L |
| 093 | T §8 approver barrier | Suspect second signature cannot create positive support. | 014 | 09,10 | L |
| 094 | T §8 approver withdrawal | Withdraw affected authority and decisions. | 015 | 11 | L |
| 095 | T §8 approver recovery | New distinct eligible approver and fresh review required. | 016 | 04,06,12 | L |
| 096 | T §8 delegation | Proven false link does not itself prove full impact closure. | 006,011 | 03,09 | L |
| 097 | T §8 delegation | Uncertain chain/grantor impact requires enclosing barrier. | 012 | 03,09 | L |
| 098 | T §8 delegation outage | Missing current parent withdrawal check blocks use. | 013 | 03,09 | L |
| 099 | T §8 delegation barrier | Forged mandate cannot feed queued dependent action. | 014,006 | 03,09,10 | L |
| 100 | T §8 delegation withdrawal | Preserve chain lineage; withdraw dependent authority. | 015 | 03,11 | L |
| 101 | T §8 delegation recovery | Every fresh legitimate link separately validated. | 016,006 | 03,12 | L |
| 102 | T §8 channel | Proven endpoint interval plus artifact closure required. | 011 | 02,09 | L |
| 103 | T §8 channel | Unbounded retrieval interval prevents selective clearance. | 012 | 02,09 | L |
| 104 | T §8 channel outage | Unavailable independent control confirmation blocks current AUTH. | 013 | 02,09 | L |
| 105 | T §8 channel barrier | Matching old bytes through hijacked channel do not supply missing AUTH. | 014,023 | 02,09,10 | L |
| 106 | T §8 channel withdrawal | Withdraw binding and affected authentication acts. | 015 | 02,11 | L |
| 107 | T §8 channel recovery | Independent uncompromised route/full editions/new review required. | 016 | 02,12 | L |
| 108 | T §8 issuer scope | Proven subset and positive unaffected boundary, not guessed scope. | 011 | 02,03,09 | L |
| 109 | T §8 issuer scope | Unbounded mandate domain requires enclosing denial. | 012 | 03,09 | L |
| 110 | T §8 scope outage | Missing authoritative scope/validity check blocks reliance. | 013 | 03,09 | L |
| 111 | T §8 scope barrier | Denial of uncertain scope cannot erase admissible contradiction. | 014,019 | 03,09,10 | L |
| 112 | T §8 scope withdrawal | Uncertain uses suspended/withdrawn without fraud inference. | 015,005 | 03,11 | L |
| 113 | T §8 scope recovery | Resolve qualifiers/validity/conflicts before fresh bounded support. | 016,006 | 02,03,12 | L |
| 114 | Q §7 FP01;T §15 | Filled dossier rows do not grant policy approval. | 001 | 13 | D |
| 115 | Q §7 FP02;T §14 | Author/implementer signatures fail independent acceptance. | 007,034 | 06,13 | D |
| 116 | Q §7 FP03;T §3.1 | Executive nomination does not establish legitimate root. | 002 | 01 | D |
| 117 | Q §7 FP04;T §2 B/C | Signed self-seeded registry does not authenticate membership. | 002,005 | 01,02 | D |
| 118 | Q §7 FP05;T §14 | Five names without eligibility are not a qualified roster. | 007,008 | 04,05,06 | D |
| 119 | Q §7 FP06;T §§4,6 | Separate registrations with unknown control insufficient. | 032 | 06,07 | D |
| 120 | Q §7 FP07;T §§5,7 | Vendor training/certification not complete human/custody competence. | 008,010 | 04,05,08 | D |
| 121 | Q §7 FP08;T §§12,13 | Written FA answers not observed validation. | 001,034 | 13,14 | D |
| 122 | Q §7 FP09;A §1.1 | Empty author orphan list not independent semantic closure. | 034 | 13,14 | D |
| 123 | Q §7 FP10;AF §1 | Prior specification correction not operational acceptance. | 001 | 13 | D |
| 124 | Q §7 FP11;T §§8,10 | Single tabletop not full incident/adequacy proof. | 034,031 | 09,10,12,15 | L |
| 125 | Q §7 FP12;T §14 | SEC alone cannot defer mandatory LEG or assume F4. | 001,034 | 13 | L |
| 126 | Q §8 FI01 | BIND text not code authorization. | 001 | 14 | D |
| 127 | Q §8 FI02 | Registry design not permission to create root records. | 001,002 | 01,14 | D |
| 128 | Q §8 FI03 | Workshop QR not authorized onboarding or job verification. | 001,026 | 02,05,06 | L |
| 129 | Q §8 FI04 | Official domain/operator label not issuer admission. | 001,024 | 02,03 | L |
| 130 | Q §8 FI05 | Role requirements not authority to issue credentials. | 001,010 | 04,05,08 | D |
| 131 | Q §8 FI06 | Preapproval not field inspection permission. | 001,026 | 05,13 | L |
| 132 | Q §10 same company | Ordinary bounded roles may coexist; independent external approval still needed. | 007,038 | 03,06,07 | D |
| 133 | Q §10 parent/subsidiary | Separate registration cannot prove beneficial independence. | 032 | 06,07 | D |
| 134 | Q §10 dealer/manufacturer | Authentic dealer's mandate remains bounded. | 006,009 | 03,07 | D |
| 135 | Q §10 contractor | Unresolved financial influence stops decision pending adjudication. | 009 | 06,07 | D |
| 136 | Q §10 affiliate | Credible reciprocity/common sponsor suspends, not assumed honesty. | 032 | 06,07,09 | D |
| 137 | Q §10 outsourcing | Agency branding cannot conceal originator control. | 007 | 04,06,07 | D |
| 138 | Q §10 collusion | Fabricated assessor evidence rejected; title irrelevant. | 005,008 | 05,07,09 | D |
| 139 | Q §10 recovery | Suspect group's channel cannot independently recover its own authority. | 016 | 08,12 | D |
| 140 | Q §10;T §14 | Captured auditor cannot assess own control independently. | 007,009 | 06,07,13 | D |
| 141 | T §6 financial | Contingent benefit requires recusal/adjudication, not disclosure waiver. | 009 | 07 | D |
| 142 | T §6 employment | Reporting leverage is material control evidence. | 009 | 07 | D |
| 143 | T §6 ownership | Reviewer ownership interest cannot self-clear. | 009 | 07 | D |
| 144 | T §6 personal | Family uncertainty stops act while protected detail stays minimized. | 009,018 | 07,13 | D |
| 145 | T §6 workshop/MFR | Sponsorship dependence and competence independently assessed. | 009,008 | 07,05 | D |
| 146 | T §6 claimant | Paid advocacy not independent adjudication. | 009 | 07 | D |
| 147 | T §6 prior participation | Author/performer cannot accept disputed own act. | 009,007 | 06,07 | D |
| 148 | T §6 pressure | Urgency/targets cannot waive conflict or staffing adequacy. | 009,031 | 07,15 | D |
| 149 | T §6 no replacement | No eligible replacement means pending, not timeout approval. | 009 | 06,07,15 | D |
| 150 | T §6 replacement | New eligible reviewer re-reviews affected acts; signature not inherited. | 009,017 | 06,07,14 | D |
| 151 | T §4;Q §5 submitter | Correction is new revision, not edit to accepted candidate. | 038,017 | 04,14 | D |
| 152 | T §4;Q §5 performer | Attest actual authorized work; no independent-source credit. | 038,020 | 03,05,06 | L |
| 153 | T §4;Q §5 verifier | Inspect/recommend, not self-approve. | 038 | 05,06 | D |
| 154 | T §4;Q §5 approver | Distinct same-candidate act, not general title power. | 038,017 | 03,06 | D |
| 155 | T §4;Q §5 revoker | Mandated denial only, not unilateral positive restoration. | 038,040 | 10,11 | D |
| 156 | T §4;Q §5 auditor | Purpose-limited minimized inspection, no blanket disclosure. | 038,018 | 13 | D |
| 157 | T §7 issuance | Self-enrollment cannot establish approved custody/authority. | 010 | 08 | D |
| 158 | T §7 storage | Unaccounted live/export/backup copies block custody assurance. | 010 | 08 | D |
| 159 | T §7 access | Shared/admin/vendor session is not explicit eligible human act. | 010,007 | 04,08 | D |
| 160 | T §7 rotation | New key cannot renew old mandate/claim. | 010,016 | 08,12 | D |
| 161 | T §7 revocation | Departed/lost-device access requires withdrawal. | 010,015 | 08,11 | L |
| 162 | T §7 compromise | Compromised custodian cannot prove own safe scope. | 010,012 | 08,09 | D |
| 163 | T §7 emergency | Prior mandated negative lock need not wait for second signer; no restoration power. | 014,040 | 08,10 | D |
| 164 | T §7 recovery | Impersonated/unavailable recovery does not renew authority. | 010,016 | 08,12 | D |
| 165 | T §7 audit | Audit uses protected public references, never live secrets. | 010,018 | 08,13 | D |
| 166 | T §9 PROPOSED | Intake inactive; no positive use. | 039 | 14 | D |
| 167 | T §9 UNDER_REVIEW | Queue inactive; changed candidate invalidates pending acts. | 039,017 | 06,14 | D |
| 168 | T §9 APPROVED | Policy decision alone not activation. | 039 | 13,14 | D |
| 169 | T §9 ACTIVE | Separate authorization/current prerequisites, not runtime enum by prose. | 039 | 02,14 | L |
| 170 | T §9 SUSPENDED | Investigation ending does not revive old candidate. | 039,016 | 09,12 | D |
| 171 | T §9 REVOKED | No in-place restoration. | 039,015 | 11,12 | D |
| 172 | T §9 EXPIRED | Editing expiry cannot renew mandate. | 039,006 | 03,12 | D |
| 173 | T §9 RETIRED | Rollback only forward compensation, not resurrection. | 039,017 | 11,14 | D |
| 174 | T §9 REINSTATED | New candidate/decision linked to unchanged denied record. | 039,016 | 12 | L |
| 176 | T §8;FA20;R30 | Revocation unavailable blocks stale clean status; canonical merged relation. | 013 | 11 | L |
| 177 | T §8 availability/R30 | Missing current identity check blocks, not identity fraud. | 013 | 04 | D |
| 178 | T §8 availability/R30 | Missing qualification check cannot be replaced by title. | 013,008 | 05 | D |
| 179 | T §8 availability/R30 | Unavailable issuer channel leaves current proof insufficient. | 013 | 02 | D |
| 180 | T §8 availability/R30 | Generation outage blocks current authority/release. | 013,028 | 09,11 | L |
| 181 | T §10 post-act/Q13 | Missing emergency review escalates and retains denial. | 040 | 10,15 | D |
| 182 | T §10 narrowing/Q11 | Positive complete safe scope plus fresh decision required. | 012,016 | 09,10,12 | L |
| 183 | Q §9 F2;S §§5–9 | Authentic statement lacks physical subject/unit/method predicates. | 026 | 02,05 | P |
| 184 | Q §9 D01;S §6 | Request market cannot replace saved exact key. | 037 | 02,03 | P |
| 185 | Q §9 D09;S §20 | Complete original lawful semantic/value closure may replay only with matching result. | 018 | 13 | L |
| 186 | Q §9 D09;S §20 | Deleted required proof prevents replay, not historical truth by default. | 018,015 | 13 | L |
| 187 | Q §9 F4;A F4-T1 | Changed authority after pin invalidates commit/serve output. | 028,017 | 09,11,14 | L |
| 188 | A F4-T2;S §23 | Denial before handoff blocks buffered bytes. | 028 | 11,13 | L |
| 189 | A F4-T2;S §23 | Denial between chunks stops remaining chunks. | 028 | 11,13 | L |
| 190 | A F4-T2;S §23 | Export/provider handoff after denial forbidden. | 028 | 11,13 | L |
| 191 | A F4-T2;S §19 | AI input after transfer/denial cannot use former private context. | 028,029 | 11,13 | L |
| 192 | A F4-T2;S §19 | Buffered AI output must recheck actual release. | 028 | 11,13 | L |
| 193 | A F4-T2 control | Proven pre-denial irreversible release not falsely recalled. | 028 | 11,13 | L |
| 194 | A F4-T3;T §8 | Fence unreachable/restored copies; no assumed global erasure. | 028,018 | 09,13 | P |
| 195 | Q §9 D10;A F5-T3 | Actual unsupported binary must not default unknown authority to positive. | 030 | 13,14 | P |
| 196 | A F5-T4;Q §9 | Each account/bike/epoch/config/version switch must invalidate unsafe cache use. | 030 | 13,14 | P |
| 197 | Q §9 lifecycle | Predecessor evidence cannot verify successor generation. | 029 | 11,13 | L |
| 198 | A F5-T2 positive | Fresh lawful new-epoch chain supports only new scope. | 029,016 | 12,13 | L |
| 199 | Q §9 legacy;A F5-T1 | OCR's three fields retain owner authorship, not external verification. | 030 | 13 | P |
| 200 | Q §9 legacy;A F5-T1 | Sync/History/import return lineage cannot launder verification. | 030,020 | 13 | P |
| 201 | Q §9 legacy;S §§10,11 | QR, knowledge and owner fitment labels are not one authority namespace. | 030,024 | 02,13 | P |
| 202 | Q §9 pilots;T §3 | T-N5 links/hash/partial fields cannot close issuer or joint mapping. | 005,023,037 | 02,13 | P |
| 203 | S §11;A G6 | Other pilot statuses unchanged by F1 manifest. | 001,037 | 13,14 | L |
| 204 | Q §9;A G6 | Five narrow passes cannot be unioned into global/Health authority. | 001,037 | 13 | L |
| 205 | S §§14,18;A F5 | V9 scores/confidence/synthetic proxies never primary verified input. | 030,037 | 13,14 | P |
| 206 | A §1.1;S §14 | Future unresolved chronology insufficient, not optimistically ordered. | 027 | 13 | L |
| 207 | A §1.1;S §14 | Proven impossible chronology rejects assertion, not opposite condition. | 027,005 | 13 | L |
| 208 | A §1.1;S §14 | Replay uses original knowledge; later knowledge does not rewrite it. | 027,018 | 13 | L |
| 209 | A §1.1;S §14 | Backdated effectivity invalidates new use prospectively with lineage. | 027,017 | 11,14 | L |
| 210 | A §4.1 VINTAGE | Missing build chain not fabricated identity; useful lawful output assessed. | 031,026 | 05,15 | L |
| 211 | A §4.1 CUSTOM | Genuine modification conflicts with stock/current claim, not dismissed by rank. | 031,019 | 05,15 | L |
| 212 | A §4.1 NONSERIAL | Serial N/A leaves mandatory assembly chain unsatisfied. | 035,031 | 05,15 | L |
| 213 | A §4.1 RECORD | Inaccessible record insufficient, not fraudulent history. | 005,031 | 02,15 | L |
| 214 | A §4.1 ALT-ID positive | Approved validated alternative may bind subject, no F1 waiver. | 035,026 | 05,15 | L |
| 215 | A §4.1 ALT-ID defective | Missing VIN/unapproved method cannot become exemption. | 035 | 05,15 | L |
| 216 | A §4.1 SMALL | Small workshop report may persist; no self-approval exception. | 007,031 | 06,15 | L |
| 217 | A §4.1 DELAY pending | Pending review blocks promotion; dated facts preserved. | 031,027 | 06,14,15 | L |
| 218 | A §4.1 DELAY later | Later eligible act binds unchanged dated candidate, not fresh observation time. | 027,026 | 06,14,15 | L |
| 219 | A §4.1 DATED | Dated observation without continuity is not present health. | 026,031 | 05,15 | L |
| 220 | A §4.1 MOD | Genuine scoped owner modification remains admissible dispute. | 036 | 07,15 | L |
| 221 | A §4.1 PLAUSIBLE | Plausible overlap conflicts without final AUTH; not arbitrary allegation. | 036 | 07,15 | L |
| 222 | A §4.1 REPEAT | Abuse motive/count cannot erase new plausible merits or multiply origins. | 036,020 | 07,15 | L |
| 223 | A §4.1 UNGROUNDED | Ungrounded assertion alone cannot create arbitrary conflict or health truth. | 036 | 15 | L |
| 224 | A §4.1 REVIEWER | Unavailable reviewer means pending/reassignment, not waiver or timeout. | 009,031 | 06,15 | L |
| 225 | A §4.1 INVESTIGATOR | Investigator absence does not dismiss plausible conflict. | 036,031 | 07,15 | L |
| 226 | A §4.1 REGISTRY | Triage outage cannot use cached AUTH; recovery requires revalidation. | 013,031 | 09,15 | L |
| 227 | A §4.1 BROAD | Temporary broad denial needs proof before narrowing, no positive grace. | 012,031 | 09,15 | L |
| 228 | A §4.1 FRESH | Investigated new candidate/current checks support only fresh bounded recovery. | 016,031 | 12,15 | L |
| 229 | A G2;T §12 | Admin rank cannot supply missing AUTH. | 033 | 02,06 | L |
| 230 | A G2;T §12 | Same lawful facts have same authority across subscription tiers. | 033 | 13 | L |
| 231 | A G2;T §12 | AI cannot act as real independent issuer approver. | 033,025 | 04,13 | L |
| 232 | A G2;T §12 | Manual DB mutation invalidates bound candidate, not authority grant. | 033,017 | 14 | L |
| 233 | A G2;T §12 | Saved catalog choice not physical installation proof. | 033,026 | 13 | P |
| 234 | A G2;T §12 | Extraction/confidence score cannot create predicate authority. | 033 | 13 | L |
| 235 | A G2;T §12 | Imported verified string not primary eligible act. | 033,030 | 13 | P |
| 236 | A G2;T §12 | Valid QR not completed-job attestation. | 033,026 | 02,13 | L |
| 237 | A G2;T §12 | Many copies of one claim do not multiply support. | 033,020 | 13 | L |
| 238 | A G2;T §12 | Alternate role cannot make verifier own independent approver. | 033,007 | 04,06 | D |
| 239 | A G1;T §12;Q §11 | Policy review can precede runtime; separate work permission still required. | 001 | 13 | D |
| 240 | A G3;T §11 | Missing authentic envelope element defeats polished binder. | 034,018 | 13 | D |
| 241 | A G4;T §12 | Known failed mandatory control cannot be hidden as partial pass. | 034 | 13,15 | D |
| 242 | A G5;T §12 | Implementer cannot select convenient unknown oracle parameter. | 034 | 13,14 | L |
| 243 | A G6;T §§15–17 | F1 success cannot close Health/global decision. | 001,037 | 13 | L |
| 244 | A G7;T §12 | Policy/work/final integration DAG, not circular operational prerequisite. | 001 | 13 | L |
| 245 | A §1.1;AF §2 | Missing source/branch/expected/evidence link blocks reconciliation. | 034 | 13,14 | P |
| 246 | T §15;Q16 | Cross-reference does not settle institution/method/threshold choice. | 001,008 | 13 | D |
| 247 | T §8;S §25 | Bounded suspicion suspends without fraud; enclosure independently proven. | 041 | 09,11 | L |
| 248 | T §8;S §25 | Same suspicion, unknown extent requires complete enclosing/global denial. | 041 | 09,11 | L |
| 249 | T §8;S §25 | Proven invalid item rejected, unknown dependent extent still conservatively denied. | 041,005 | 09,11,14 | L |
| 250 | T §12 D;S §14;R14 | Unknown mandate bound is insufficient, not infinity or forgery. | 042 | 03,06,13 | D |
| 251 | S §14;T §11;R14 | Straddling act interval cannot be rounded into valid mandate. | 042,027 | 03,06,13 | D |
| 252 | S §21;A F3-T2;R17 | Safe individual fields can form unsafe whole; suppress combination. | 043 | 13 | L |
| 253 | S §21;A F3-T2;R17 | Raw withholding does not make stable digest anonymous or authorized. | 044 | 13 | L |
| 254 | A F3-T2;S §§21,25 | Identical unauthorized requests preserve hidden-state shape/count/timing class. | 045 | 13 | L |
| 255 | R30;T §11;S §25 | Original unavailable with services working: AUTH insufficient/replay impossible, display separate. | 005,018 | 02,13 | L |
| 256 | R30;A F3.9;S §§21,23,25 | Intact buffered artifact with permission-service outage cannot release. | 028 | 11,13 | L |
| 257 | T §§4,5,12,14;S §§16,24;A G4/F1.5–7,13;R20 | Explicit mandatory eligibility/separation N/A refused; no positive AUTH or opposite mechanical inference. | 035,007 | 05,06 | D |

**Reverse result:** every active row has an identifiable narrow source relation and inspectable planned evidence relation. No active row was identified as source-free, a runtime-proof claim, or a permission to close another domain unilaterally. But several rows are intentionally broad interfaces, especially 183–205 and 245; reverse existence does not prove they exhaust their source children. Consequently the complete U17 reverse reconciliation remains PARTIAL, not a count-based acceptance.

## 6. Oracle reconciliation — all 45 definitions

All referenced identifiers DO-001@1 through DO-045@1 exist. The reverse table records their uses, including the correction uses, rather than merely confirming a catalog count. These are fixed design relations, not approved populated execution oracles.

| Oracle | Relation checked against source | Adequacy and limiting condition |
| --- | --- | --- |
| 001 | A G1/G6/G7;T stages;Q FP/FI | Policy, authorization and acceptance are distinct; K239 is a positive ordering control. |
| 002 | S §4;T §3.1 | Legitimate governance separate from cryptographic registry integrity. |
| 003 | S §4 signature AUTH | Full conjunctive source/mandate/rights/SEP, not signature-only. |
| 004 | S §4 channel AUTH | Independent issuer-controlled retrieval; no invented certificate requirement for approved non-key route. |
| 005 | S §25 | Proven defect versus missing assessed proof versus bare/no claim; does not collapse outage into fraud. |
| 006 | T BIND;S §§10–11 | All chain and scope predicates; unknown/expired/overreach outcomes distinct through K027/030/250/251. |
| 007 | T §4;S §24 | Actual distinct eligible humans and originating-interest independence; K257 extends use, not definition. |
| 008 | T §5 | Procedure competence independently assessed; identity/title/mandate remain separate. |
| 009 | T §6 | Conflict stops/recusal/replacement; no timeout acceptance. |
| 010 | T §7 | Custody lifecycle and copies; cannot prove human authority merely from technology. |
| 011 | T §8 | Complete bounded enclosure is a premise, not implied by demonstrated compromise. |
| 012 | T §8;Q §6 | Unknown scope requires proven complete enclosing barrier or affected-domain global denial. |
| 013 | T §8;A F1/F4-T3 | Unavailable required current check denies; distinct services retain their own evidence. |
| 014 | T §§8,10;S §15 | Denial before/with withdrawal; narrow emergency negative action not positive approval. |
| 015 | S §§14–15;T §§8–9 | Withdrawal/history; no successor wait, no proof-loss fraud inference. |
| 016 | T §§7–10 | New uncompromised candidate/current checks; never restore old signature by rename. |
| 017 | S §24;T change | Changed premise invalidates bound acts; forward compensation only. |
| 018 | S §§20–22;T §11 | Complete lawful values and semantics; display/replay/release distinct. OR07 prevents full inherited replay acceptance. |
| 019 | S §§13,25;A B-MIX | Privacy first, reject invalid item, recompute admissible set, preserve conflict in all six orders. |
| 020 | S §12 | Shared artifact/job is one origin; IDs and counts not causal independence. |
| 021 | S §§12–13;A B-IND-I | Positively distinct sparse origins stay distinct; no automatic threshold or AUTH. |
| 022 | S §12 | Ambiguous origin neither gains independence nor becomes proven duplicate. |
| 023 | T §3;A B-OEM | Exact/transformed/excerpt distinctions require explicit comparison, not hosting trust. |
| 024 | S §11 | Bounded MFR field versus full joint mapping/physical installation. |
| 025 | S §19;A AI cases | All accurate/absent/hostile outcomes together in K065; per-field plus aggregate evidence. |
| 026 | S §§5–10,17 | AUTH never substitutes BIKE-ID/INSTALL/EVENT/OBSERVE/continuity. U20 retains actual methods. |
| 027 | S §14 | Four clocks/knowledge/precision; K251 adds interval comparison, not new arbitrary validity window. |
| 028 | S §23;A F4 | Actual irreversible release, not check-then-send; K256 specifically covers unavailable current permission. |
| 029 | S §§7,22 | No private-proof or generation inheritance; fresh lawful chain distinct. |
| 030 | S §§1–3,18;A F5 | Preserve namespace/writer/version/epoch; actual consumer inventory still incomplete. |
| 031 | T dossier P;A §4.1 | Useful lawful outputs, capacity, recovery and residual exclusions; no fabricated SLA or always-deny adequacy. |
| 032 | T §§1,6;Q §10 | Proven prohibited act versus credible suspicion/open-world uncertainty; signatures cannot prove honesty. |
| 033 | A G2 | Admin/payment/AI/DB/catalog/confidence/import/QR/count/self-approval do not supply missing predicates. |
| 034 | A §1.1/G3–G5;AF §2 | Independent two-way complete reconciliation; M's own incomplete ledger cannot satisfy this oracle. |
| 035 | S §16;A F2-T2 | Positive requirement-specific N/A only; K257 uses missing-staff prohibition with DO-007, not a universal physical-method policy. |
| 036 | S §13;A §4.1 | Plausible overlap versus ungrounded claim; rank/motive/repetition/time cannot resolve merits. |
| 037 | S §§6,17–18;R §6 | Full exact key and separately approved numeric/consumer dependencies; no Health number from F1. |
| 038 | T §4;Q §5 | Six role powers independent of job title. |
| 039 | T §9 | Lifecycle states separate proposal/policy/activation/history; no direct denied→active reset. |
| 040 | T §10 | Effective emergency mandate needed; unavailable post-review retains denial, no self-restoration. |
| 041 | T §8;S §25 | Certainty × enclosure matrix supported by K017/247/248/249; item and dependent outcomes distinct. |
| 042 | T §12 D;S §14;R14 | Unknown endpoint and straddling interval distinct from known validity/proven expiry. |
| 043 | S §21;A F3-T2 | Whole-payload linkage, not a field allowlist. |
| 044 | S §21;A F3-T2 | Stable identifier linkage despite raw proof suppression. |
| 045 | A F3-T2;S §§21,25 | Paired hidden states and role-specific permissions; timing class must later be independently pinned. |

No observed mismatch in these **stated** relations warrants a new oracle finding. Shared oracles are defensible only with the reverse table's discriminators and candidate-specific evidence. Oracle completeness for the whole inherited universe remains PARTIAL: an unpartitioned source child cannot be accepted simply because DO-034 or DO-030 is broad enough to name its family.

## 7. Evidence reconciliation — EP and E01–E15

| Contract | What makes the branch relation inspectable | What it cannot prove by field presence |
| --- | --- | --- |
| EP | Exact immutable candidate/digest, source/oracle revisions, scope, four clocks, generations, actors, lawful custody/access, per-item/aggregate observations, repetitions, controls, dissent/retest and untouched scope. | Authenticity, availability, permission or execution does not follow from an identifier or populated-looking form. |
| E01 | External accountability and control/benefit graph can distinguish self-charter from legitimate governance. | Candidate-supplied charter alone does not prove external legitimacy. |
| E02 | Independently resolved issuer/channel, exact edition/regions/qualifiers, namespaces, rights and key/non-key route bind AUTH. | A logo, URL, byte hash or extracted title cannot establish control or joint applicability. |
| E03 | Every chain link, effective bounds, scope intersection and withdrawal lineage expose overreach/expiry/unknown bounds. | Employment and an unspecified end do not imply mandate/infinity. |
| E04 | Human/controller cross-account graph, explicit act and recovery distinguish humans from accounts/bots. | Two credentials are not two people. |
| E05 | Separate identity/role/competence/mandate/scope/validity, assessor origin and procedure assessment support eligibility. | Title/training or an N/A label does not satisfy mandatory eligibility. |
| E06 | Actor/controller/business graph separate from source-origin graph, same candidate and distinct approval exposes self-approval. | Independent sources do not prove independent reviewers, nor vice versa. |
| E07 | Assignment/decision declarations, independent adjudication, protected categories, recusal/replacement and affected prior acts. | Disclosure is not waiver; unknown materiality cannot be self-cleared. |
| E08 | Issuance/access/live/backup/export/rotation/lost-device/recovery/copy inventory. | Algorithm/vendor badge does not prove custody; live private secrets are forbidden evidence. |
| E09 | Certainty, interval, four times, positive/negative dependents and enclosure proof distinguish K017/247–249. | Proven one-item invalidity does not establish extent. |
| E10 | Prior mandate/effectivity, actor eligibility, invoking scope, negative barrier, post-act review and fresh restoration reference. | An invocation log cannot create a missing emergency mandate. |
| E11 | Authenticated withdrawal target/times, negative-premise closure, order and copy/consumer effects. | A local revoke flag cannot prove F4 delivery ordering or global erasure. |
| E12 | New immutable candidate, uncompromised route, full fresh checks, lineage and positive/untouched controls. | New key/status string is not fresh recovery. |
| E13 | Exact lawful values/semantics, artifact availability, custody, comparisons, access/display/replay/release and missing-proof decisions. | Generic “auditability” cannot substitute origin, payload, recipient or paired-state comparisons. |
| E14 | Old/new content, semantic diff, changed dependencies, pending-act invalidation and forward rollback lineage. | Same policy name or current digest cannot rebind old approval. |
| E15 | Consented/blinded cohorts, lawful output, staffing/capacity/queue observations, recovery and independent sufficiency decision. | Denial counts and invented service targets cannot prove adequacy. |

Critical E13 uses were checked as relations, not schema labels: K056–061 require full original/copy/causal-origin comparisons; K062–065 require region annotations and combined per-field outcomes; K066–071 require ordered per-item and recomputed-set traces; K185/186/255 require original-value/semantic availability and separate display decisions; K188–193 require actual recipient/handoff/chunk records; K195/196 require actual binaries and per-context comparisons; K252–254 require payload/lookup/paired-dataset observations and approved rights/timing class. Their declared evidence can express the narrow relation. Its existence is not established.

Evidence completeness is PARTIAL because OR18–OR20 still lack a reconciled source-child inventory and therefore cannot identify all required packages/comparisons. That is a design-coverage limit, distinct from the legitimate future need to acquire authentic evidence.

## 8. Dependency and orphan reconciliation

### 8.1 U01–U25

| Dependency | Independent remit/closure assessment |
| --- | --- |
| U01 | Governance entitlement/accountability; independent SEC+LEG, not executive appointment. |
| U02 | Registry controlled admission/integrity; independent SEC+DAT. Integrity not legitimate membership. |
| U03 | Issuer/channel proofing; SEC+LEG; methods/providers unresolved. |
| U04 | Complete scoped delegation; SEC+MEC; no employee/global wildcard. |
| U05 | Lawful human/controller identity and act; SEC+LEG. |
| U06 | Procedure-specific competence and assessor eligibility, distinct independent assessment/approval plus lawful handling; K257 cannot waive it. |
| U07 | Real-human/control/business staffing graph; SEC+MEC; K257 cannot waive it or create a missing reviewer. |
| U08 | Conflict/recusal, replacement and appeal; SEC+LEG+affected MEC; no mandatory separation waiver. |
| U09 | Custody copies/access/lifecycle; SEC+LEG; technology unspecified. |
| U10 | Compromise notice, complete enclosure and outage; SEC+DAT+LEG; no positive grace. |
| U11 | Prior emergency negative mandate and limits; OPS+SEC; no organization/SLA invented. |
| U12 | Withdrawal targets/clocks/negative dependencies/order; SEC+DAT+LEG. |
| U13 | Fresh uncompromised recovery; fresh SEC+affected MEC+LEG; old approval unchanged. |
| U14 | Lawful inspectability, dissent and copies; LEG+SEC; retention not indefinite. |
| U15 | Immutable change/review/rollback; affected-domain approvers; changed source/oracle reopens reconciliation. |
| U16 | Staffing, triage, useful output and recovery adequacy; OPS+SEC+MEC+LEG; no always-deny acceptance. |
| U17 | Exact independent source/variant/oracle acceptance by nonauthors/nonimplementers and distinct domain approvers. This partial review is not a completed approval record. |
| U18 | Purpose/jurisdiction/field/copy rights, retention/hold/erasure; LEG+SEC. Evidence collection is not implicitly authorized by a schema. |
| U19 | Separate A G1.3 bounded-work authorization with activity/environment/data/stops/exclusions. Neither U17 nor CP supplies it. |
| U20 | Physical identity/alternative method/calibration/continuity validation; MEC+SEC+LEG. Fully owned linked dependency, not exemption of F1 human controls. |
| U21 | Full scoped AuthorityDecisionKey, SourceRef, joint mapping and saved configuration; catalog/MEC+SEC. F1 authentication portion remains F1; physical truth not inherited. |
| U22 | Distributed positive/negative graph, generations, start/commit/serve/actual release, crash/copy/outage; SEC+DAT+LEG+API. No prose-based runtime pass. |
| U23 | Actual released binaries, readers/writers/caches, config/version/epoch and legacy admission; API+SEC+LEG+MEC. F1 authorship/source truth not delegated away. |
| U24 | D02/D04–D08 calibration/interpretation/eligibility/usage/odometer/aggregation; independently competent domain approvers. No Health number from F1. |
| U25 | Ownership/lifecycle and eventual separate global ledger; affected domains. Transfer does not carry private proof; no global authorization. |

All remain unresolved as operational/policy dependencies. A represented **F1 branch** can be fully reconciled for its narrow written relation while its U20/U22 execution is outstanding. Conversely, a missing F1 source-child branch is not made complete by listing U23. This is the essential distinction among FULLY_RECONCILED_F1_BRANCH (narrow design only), MISSING_F1_BRANCH and OWNED_LINKED_DEPENDENCY.

### 8.2 All twenty orphan parents

| Parent | Independent disposition |
| --- | --- |
| OR01 | OPEN: U21/U23 cycles plus F1 authority-return child partition not exhausted. |
| OR02 | OWNED_LINKED_DEPENDENCY U20/U23: association/job-state variants, not a new operational finding. |
| OR03 | OWNED_LINKED_DEPENDENCY U20: actual VIN/unit/method/calibration/continuity children. |
| OR04 | OWNED_LINKED_DEPENDENCY U21: complete exact-configuration substitutions. |
| OR05 | OWNED_LINKED_DEPENDENCY U20/U23: full contradiction resolution and F7. |
| OR06 | OWNED_LINKED_DEPENDENCY U20/U24: F2 time/usage bounds remain separate from corrected F1 mandate intervals. |
| OR07 | OWNED_LINKED_DEPENDENCY U18/U22: missing semantics/interpreter/corrupt/divergent/redacted replay children. |
| OR08 | OWNED_LINKED_DEPENDENCY U23/U25: all retained-label and viewer/epoch releases. |
| OR09 | OPEN parent: F1 child design-closed by K257; F2 child remains U20 owned, not exhausted. |
| OR10 | OWNED_LINKED_DEPENDENCY U18/U22: pending/failed acknowledgment, hold-only and copy-specific erasure. |
| OR11 | OPEN: actual writer/reader execution U23; F1 source/authorship admission inventory not globally handed off. |
| OR12 | OWNED_LINKED_DEPENDENCY U23/U25: every context/version/selector/chronology projection. |
| OR13 | OWNED_LINKED_DEPENDENCY U22/U23: offline, unchanged-vector and individual security triggers. |
| OR14 | OWNED_LINKED_DEPENDENCY U21/U22/U24: negative-premise and mutation schedules. |
| OR15 | OWNED_LINKED_DEPENDENCY U20/U23: narrow genuine observation versus broad public condition wording. |
| OR16 | OWNED_LINKED_DEPENDENCY U20/U24: no complaint/revocation is not health evidence. |
| OR17 | OWNED_LINKED_DEPENDENCY U23: human interpretation of predicate/current/replay/display states. |
| OR18 | OPEN_F1_GAP plus U23: E27/L24 screening above exposes unexhausted F1 child partition. |
| OR19 | OPEN_F1_GAP plus U18/U21/U22/U23: N issuer-chain and inherited C/P/V F1 obligations cannot disappear into a domain label. |
| OR20 | OPEN_F1_GAP plus U20–U25: all inherited S examples/coverage and domain aspects not exhausted. |

These are twenty **parent records**, not twenty remaining semantic cases. No real independent approver is appointed by their owner fields. Unknown child totals preclude a semantic percentage.

## 9. Special correction and duplicate review

### 9.1 B257 / FMEOM-01

The design-level closure is independently supported by the **current row**, not by the author's conclusion:

* The premise is an **express asserted exemption**, including mandatory reviewer eligibility, independent reviewer and distinct independent approver/separation. K224 is absence without that premise and cannot replace it.
* K257's expected result refuses the exemption and blocks positive acceptance where the mandatory control is missing. Its forbidden result explicitly excludes AUTH/approval by N/A, physical substitution and opposite-mechanical-fact inference.
* DO-035's positively scoped inapplicability/no-missing-staff rule and DO-007's actual-human separation jointly apply. Neither oracle chooses an eligibility threshold or approves a physical method.
* EP binds the candidate's actual assertion, mandatory predicate/source, immutable digest, both eligibility and separation annotations and refusal/no-positive comparison. E05 separately examines competence/mandate/scope/validity; E06 examines actual humans/controllers/interests, intent and distinct approval.
* Required reviewer is IR(SEC), with affected remits conjunctive; required approver is a distinct IA(SEC), likewise conjunctive. SEP prevents authors/case handlers from accepting their own evidence. No eligible reviewer means no closure, not a self-signed “refusal passed.”
* DEP retains U06/U07/U17 explicitly, plus U18/U19 and other applicable dossiers. U20 comparison obligations remain F2-owned. C1 requires authentic comparisons and independent exact-package assessment with dissent/retest lineage, not just a written rejection.

All eight comparisons have material purpose: **K051** genuine eligible separate acts; **K224** unavailable reviewer without waiver; **K257 eligibility** N/A; **K257 separation** N/A despite competence; **K212** legitimate serial-only exemption with missing assembly chain; **K215** invalid physical exemption; **K214** approved alternative physical method; **K257+212/214** combined candidate preserving legitimate narrow physical evidence while refusing human waiver. “Same candidate” binds each act within its own package; paired controls explicitly differ and are not falsely asserted identical.

E15 is not required merely because K257 references adequacy controls. K212/214/215/224 retain their own E15 and linked closure; a waiver-refusal package does not replace those artifacts. This is defensible sharing, not an F2 waiver.

**FMEOM-01: CLOSED_AT_DESIGN_LEVEL. OR09-F1: CLOSED_AT_DESIGN_LEVEL. OR09-F2: OWNED_LINKED_DEPENDENCY. OR09 parent: OPEN.** These are design conclusions only; the future exact-package decision and operational F1 closure remain absent.

### 9.2 MEOM-01 regression

| Comparison | Active rows / actual oracles | Independent result |
| --- | --- | --- |
| Suspected bounded versus invalid bounded | K247 DO-041 versus K017 DO-005/011 | Suspension without fraud differs from rejection of proven invalid binding; both require bounded closure proof. |
| Suspected bounded versus suspected unknown | K247/K248 DO-041 | Certainty held constant; unknown extent changes enclosure/barrier evidence. |
| Suspected unknown versus invalid unknown | K248 DO-041 / K249 DO-041/005 | Item rejection changes with defect proof; unknown extent still requires enclosing/global protection. |
| Valid/expired/unknown bound | K049 DO-003, K050 DO-004; K027 DO-006/015; K250 DO-042 | AUTH positives require E03 act-time validity; expiry is proven defect; unknown is not infinity. |
| Straddling interval | K251 DO-042/027 | Precision/timezone/endpoints required; neither midpoint approval nor fraud inference. |
| Grouped disclosure | K252 DO-043 | Whole-payload linkage compared against individually permitted fields. |
| Digest linkage | K253 DO-044 | Cross-context identifier leak can persist after raw proof suppression. |
| Paired hidden state | K254 DO-045 | Same requests, rights and timing-class policy; unauthorized hidden-state invariance and separately authorized differences. |
| Original artifact outage | K255 DO-005/018 | Distinct from K186 deletion and K080/176 authority-service outage. |
| Current privacy-service outage | K256 DO-028 | Artifact intact but current permission unavailable; no buffered release. |

No regression in these written relations was identified. This does not prove complete seven-target Cartesian execution; each applicable target's E09/E11 and EP must still instantiate the shared certainty/enclosure comparisons.

### 9.3 Duplicate analysis and retired identities

The active identity set is exactly **001–257 minus 045,046,175**. The retired rows occur as historical merge identities, not active evidence or reused branch numbers. **K080** is canonical for former 045/175 registry outage; **K176** for former 046 revocation outage. Both retain stale-positive comparison and C1+C4. Their former placement or incident label supplied no additional semantics.

Remaining high-risk overlaps were compared by premise, result, evidence and closure:

* **074/176:** shared outage rule, but 074 requires particular key/purpose/custody and E08/E09; 176 generic service/E11. The key-specific predicate must actually be evidenced; two EP wrappers alone add nothing.
* **001/116/117:** charter entitlement, executive nomination and intact self-seeded registry challenge different legitimacy shortcuts. Shared governance evidence may be reused only with distinct premise annotations.
* **049/050/051:** signature route versus approved non-key route versus genuine same-candidate separation control. K051 is not a third authentication technology.
* **017/078/247–249:** item defect, registry revision/dependent graph and certainty/enclosure comparisons are different relations. They do not create one extra source of evidence each.
* **035/036/171:** emergency status flip, timeout and ordinary revoked lifecycle have distinct triggering evidence; none permits old restoration.
* **080/226 and 034/227:** same denial boundary plus F2 triage/adequacy and E15 makes the latter a substantive integration obligation, not another count of registry/scope evidence.
* **024/025/238:** submitter, actual performer and verifier's alternate-role approval identify different originating acts; E06 must expose the actual actor graph.
* **059/237:** causal grouping versus attempted count-based bypass; do not count the common artifact twice.
* **199/200/201/235/236:** OCR field namespace, writer-reader return path, source-domain crossing, imported primary-act substitution and QR job substitution differ. Their current breadth still does not exhaust OR18.
* **048/185/186/252–256:** raw access, lawful replay, erasure, grouped/hash/paired disclosure and two different outages differ in permitted outcome and required observations.
* **204/243:** union of five narrow passes versus F1-alone global grant; different false global premises, same preservation rule.
* **257/224/212/214/215:** affirmative mandatory human waiver versus unavailable staff versus legitimate/invalid physical exemption/method. Eligibility and separation are required annotations of the same refusal relation, not two extra counted branches.
* **066–071:** same expected aggregate is intentional order-invariance testing explicitly required by A/AF, not table-placement inflation. Each must have its own ordered per-item trace.

No further exact semantic duplicate requiring a new finding was established. Shared source, artifact or oracle alone is not a duplicate decision; identical policy-denial wording alone does not discharge the differing premise or integration evidence.

## 10. Completeness and acceptance limits

Independent static enumeration found 254 unique active M/B pairs, each with 17 nonempty fields; 48 DESIGN_ONLY and 206 NOT_READY_FOR_EXECUTION. The retired gaps agree with the merge ledger. All 45 oracle definitions are present and referenced. There are fifteen E schemas plus EP, twenty-five U entries, and twenty orphan parents. These are **document-structure observations**, not runtime tests, executed fixtures or a semantic denominator.

| Required completeness dimension | Status | Basis |
| --- | --- | --- |
| STRUCTURAL_COMPLETENESS | COMPLETE | Active identity/field/oracle/dependency registers and historical retired gaps reconcile. |
| SEMANTIC_COMPLETENESS | OPEN_F1_GAP | OR18–OR20 include unexhausted mandatory F1 child obligations; other residuals remain linked. |
| ORACLE_COMPLETENESS | PARTIAL | All declared relations checked; undecomposed children lack independently reconciled exact oracle comparisons. |
| EVIDENCE_COMPLETENESS | PARTIAL | Declared schemas/annotations can express narrow rows; complete child-package universe not established. |
| DEPENDENCY_COMPLETENESS | PARTIAL | Owners/remits and boundaries exist; F1/linked child partition is not exhausted and no unresolved dependency is a pass. |
| REVERSE_TRACE_COMPLETENESS | PARTIAL | Every active row traced; broad interfaces do not establish complete source-child equivalence. |

**SEMANTIC_COVERAGE is OPEN_F1_GAP, not COMPLETE.** A whole-universe positive decision would violate A §1.1, G4/G5, AF coverage, T §12 and M's own DO-034/U17 contract. This is stronger than merely saying “runtime has not happened”: even a future perfectly executed set of these 254 row packages could leave imported F1 children unexamined.

The remaining normative work is to finish the existing orphan obligations, not to silently repair M here: enumerate each inherited child, distinguish its F1 predicate from linked physical/privacy/platform/consumer predicates, map its exact source/variant/expected/forbidden/oracle/evidence/IR/IA/U/closure tuple or explicitly record the F1 gap, and obtain fresh nonauthor review plus distinct domain approval of the pinned revision. Where an existing branch genuinely shares the relation, demonstrate that sharing with candidate-specific comparisons; where the expected/evidence relation materially differs, require an explicit branch rather than a family label. This review supplies no permission to perform that operational work.

## 11. Final U17 decision matrix

| Decision field | Value |
| --- | --- |
| STRUCTURAL_RECONCILIATION | COMPLETE |
| SOURCE_FIRST_RECONCILIATION | PARTIAL |
| REVERSE_RECONCILIATION | PARTIAL |
| ORACLE_RECONCILIATION | PARTIAL |
| EVIDENCE_RECONCILIATION | PARTIAL |
| DEPENDENCY_RECONCILIATION | PARTIAL |
| SEMANTIC_COVERAGE | OPEN_F1_GAP |
| FMEOM_01 | CLOSED_AT_DESIGN_LEVEL |
| OR09_F1 | CLOSED_AT_DESIGN_LEVEL |
| OR09_F2 | OWNED_LINKED_DEPENDENCY |
| U17_STATUS | PARTIAL |

The exact reason for PARTIAL is the unexhausted mandatory inherited F1 source-child reconciliation, particularly OR18–OR20, together with explicitly outstanding linked child inventories—not the existence of unexecuted runtime work and not a failure of the corrected B257 refusal relation. No new finding is asserted against an honest pre-existing unresolved dependency. OR09 remains OPEN as a parent. F1 policy approval, runtime verification, operational acceptance, global closure, trust-root activation and implementation authorization remain ungranted.

Only this new review document is created. The corrected manifest and prior documents are not modified. No runtime, simulation, authentication, field work or implementation work is performed.

U17_REVIEW_STATUS: PARTIAL

U17_SOURCE_FIRST: PARTIAL

U17_REVERSE: PARTIAL

U17_ORACLE_RECONCILIATION: PARTIAL

U17_EVIDENCE_RECONCILIATION: PARTIAL

U17_DEPENDENCY_RECONCILIATION: PARTIAL

SEMANTIC_COVERAGE_STATUS: OPEN_F1_GAP

FMEOM-01_STATUS: CLOSED_AT_DESIGN_LEVEL

OR09_F1_STATUS: CLOSED_AT_DESIGN_LEVEL

OR09_F2_STATUS: OWNED_LINKED_DEPENDENCY

NEW_FINDINGS: 0

MANIFEST_EDITED: NO

RUNTIME_EXECUTED: NO

IMPLEMENTATION_AUTHORIZED: NO