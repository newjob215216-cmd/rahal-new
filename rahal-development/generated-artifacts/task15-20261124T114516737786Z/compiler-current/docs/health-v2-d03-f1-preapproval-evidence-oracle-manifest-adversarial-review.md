# Health V2 — independent adversarial review of the F1 evidence/oracle manifest

## 1. Disposition and inspection boundary

**DOCUMENT REVIEW ONLY. The 246 count establishes structural completeness of the numbered table, not complete, non-duplicative semantic coverage.** There is substantial genuine branch design: the six mixed-conflict orders, four AI variants, three OEM-copy variants, three origin dispositions, two AUTH routes, seven typed compromise sequences, and legitimate-service/triage cases are not merely indexes. Nevertheless, the inherited R handoff is not a complete decomposition of its source subcases, some material F1 distinctions still occur only inside umbrella contracts, and at least one pair of numbered branches has no specified material difference.

**New findings: one HIGH and one MEDIUM; two normative corrections required.** These concern this manifest's representation and reconciliation contract, not newly discovered permission to issue unsafe authority. The inherited source-first/no-PASS rule still blocks acceptance of incomplete coverage. It must be applied to this manifest rather than treating its 246 rows as the completed source inventory. No CRITICAL or BLOCKING new finding is asserted. Existing unresolved operational dependencies are not counted again.

Read in full, including tables and final dispositions:

| Alias | Document |
| --- | --- |
| M | `docs/health-v2-d03-f1-preapproval-evidence-oracle-manifest.md` |
| T | `docs/health-v2-d03-f1-trust-root-preapproval-readiness.md` |
| Q | `docs/health-v2-d03-f1-trust-root-preapproval-readiness-adversarial-review.md` |
| S | `docs/health-v2-d03-verification-policy-specification.md` |
| R | `docs/health-v2-d03-verification-policy-adversarial-review.md` |
| A | `docs/health-v2-d03-acceptance-gate.md` |
| AF | `docs/health-v2-d03-acceptance-gate-final-adversarial-review.md` |
| C | `docs/health-v2-d01-catalog-authority-specification-v2-2.md` |
| P | `docs/health-v2-d09-manifest-privacy-replay-closure-audit.md` |
| V | `docs/health-v2-d10-compatibility-versioning-closure-audit.md` |

These are the ten files enumerated in the attached request (the manifest plus nine dependencies). The complete attached review request was also read. Earlier zero-finding conclusions were treated as review inputs, not inherited verdicts. Source documents' descriptions of repository/runtime behavior were not independently re-executed or re-authenticated here. Documents incorporated by these sources but outside the ten-file list were not claimed freshly read.

Only static document reading and in-memory text parsing were performed. No app, workflow, runtime test, simulation, external authentication, field acquisition, implementation, credential creation, registry admission, authorization, policy approval or gate closure was performed. Only this review file is created; M and every controlling document remain unchanged.

Assessment vocabulary:

- **D:** a concrete design relation defeats the attempted shortcut; not evidence of observed enforcement.
- **O:** an expressly unresolved approval/evidence dependency; not a new defect.
- **H:** a handoff is materially incomplete as a branch decomposition. The required boundary may still be mandatory in source prose. H does not mean that violating that source is permitted.
- **C / P in the R matrix:** complete for the identified F1 interface versus partial material representation of the inherited attack. C does not certify a whole linked-domain execution suite.

## 2. Exact structural audit and reference integrity

Static parsing selected only table rows beginning with an actual `Mnnn` identity, not occurrences in prose or indexes, and split their pipe-delimited cells. Counts are observations about document text, not runtime tests.

| Check | Exact observed result |
| --- | --- |
| Manifest data rows | **246**, across **7** tables |
| Manifest identities | **246 unique**; M001–M246 each exactly once; **0 missing, 0 duplicate, 0 out-of-range** row identities |
| Branch identities in those rows | **246 unique**; B001–B246 each exactly once; **0 missing, 0 duplicate, 0 out-of-range** row identities |
| M-to-B alignment | **246/246** matching numeric suffixes; **0 mismatches** |
| Required schema | Every row has **17 fields**; **4,182 data cells** total; **0 structurally empty cells** |
| Table headers | **7** occurrences of the same 17-column manifest header; separator lines excluded from data counts |
| Status distribution | **48 DESIGN_ONLY**, **198 NOT_READY_FOR_EXECUTION** |
| Unsupported/advanced statuses | **0 READY_FOR_INDEPENDENT_REVIEW**, **0 EXECUTED**, **0 PASSED**, **0 other row statuses** |
| Oracle catalog | **40 definitions**, **40 unique**: DO-001@1–DO-040@1, each once |
| Oracle references in rows | All **40** catalog oracles consumed; **0 unresolved oracle IDs**, **0 definition-only oracles** |
| Evidence schemas | **15 definitions**, **15 unique**, E01–E15; all **15** consumed by rows; **0 unresolved schema IDs** |
| Dependency register | **25 definitions**, **25 unique**, U01–U25; **0 undefined U references** |
| Literal Bnnn references throughout M | **0 references to nonexistent numbered branches** |
| Attack IDs appearing in manifest rows | **30/30 Q**, **24/24 FA**, **12/12 FP**, **6/6 FI** |
| Dossiers | All **16 A–P** have a dedicated policy row, B001–B016, and additional operational/boundary use |
| Compromise table | **42 rows = 7 types × 6 named dimensions**; this is not a count of all suspicion/proof or scope combinations |
| R navigation entries | **40 R01–R40 entries**; their semantic adequacy is separately assessed below, not inferred from this count |

Dependency expansion matters: U01–U16 and U19 do not need literal repetition in each row because DEP explicitly includes applicable U01–U16, U17, U18 and U19. Literal extra row references are U17, U18 and U20–U25. Thus absence of a literal U11 or U19 in an individual dependency cell is not an orphan. AUTHZ, SEP/NEGSEP, EP, CP and C1–C5 all resolve to normative definitions in M §1. Every row consumes an EP envelope; each has a branch-specific planned EP identity through the expansion rule. None is an observed artifact.

Reference resolution is weaker than reference accuracy. The M §16 dossier index is a navigation aid, not an exact inversion of the DOSSIER column: for example its C list includes B185/B186 (whose dossier is N), and its P list includes B131 (whose dossier is F,G,N). These rows have contextual relationships to the wider dossiers, but an independent reviewer must not read this as exact column membership or proof of closure. R row mappings similarly resolve syntactically while some fail materially. No severity is assigned merely for a contextual index link.

The six direct controlling aliases T/Q/S/A/AF/R resolve to the named files. C/P/V requirements are reached through those controlling documents and U18/U21/U23, not silently replaced by the six-oracle-source convention. Imported family names such as B-MIX and B-OEM-E are source aliases, not additional hidden Bnnn rows. Hidden *semantic* branches are a different issue: MEOM-01 below.

### Field-content audit

Seventeen populated cells do not prove seventeen substantive decisions. Shared expansions are legitimate when they impose inspectable conjunctions: EP specifies candidate/revisions/observed-versus-planned outcomes; SEP specifies real humans and interests; CP specifies policy-stage acceptance; C1–C5 specify operational owners and independent acceptance. Role names, lawful future locations, and unchosen methods are appropriate design requirements, not fake appointments or missing operational artifacts.

The defect is not an empty string. It is that a populated broad oracle or source cell can encompass more than the row's written variant. For example DO-011 distinguishes suspicion from proven invalid binding, while the 42-row table does not enumerate that material decision distinction for each applicable type. B185/B186 do not become grouped-disclosure variants merely because EP and E13 carry rights. This is why field integrity passes while semantic reconciliation does not.

## 3. New findings — exactly nine fields each

### Finding MEOM-01

**ID:** MEOM-01

**SEVERITY:** HIGH

**LOCATION:** M §§7,10,12–14,16; specifically B072–B113 with DO-011@1/E09, B027/B172/B206–B209 with DO-006@1/DO-027@1, and R17→B048/B144/B185/B186 with DO-018@1. Controlling requirements: T §§8,11–12; A §1.1 and F3-T2; S §§14,21,25; R §3 rows 14,17,23,30.

**ATTACK:** Submit a source-to-branch reconciliation using all 246 rows. Use proven compromise records for the known-scope rows and scope-uncertain records for the unknown rows, without a separate same-scope suspected-versus-proven-invalid binding comparison. Use expired-mandate and future/impossible-clock cases without an unknown validity interval that straddles the authorization boundary. For R17, offer denied raw-proof access, a family-conflict privacy record, a successful replay, and deleted-proof replay failure; never offer a formerly allowed provider/date/rare-part/locale summary whose combination or stable digest reveals a protected relationship. Each cited row can satisfy its own written variant while these distinct source acceptance decisions have no exact branch record.

**WHY_IT_MATTERS:** Scope completeness, confidence in compromise, temporal validity and disclosure safety are independent axes. A system can deny all known compromised use yet misclassify suspected use as proven fraud; reject expired authority yet treat an unknown bound optimistically; suppress invoices yet leak identity through an otherwise allowed summary. The manifest is meant to make these distinctions independently inspectable before acceptance, not merely require a future reviewer to rediscover them from umbrella prose.

**CURRENT_DEFENSE:** DO-011/E09 retain suspected-versus-proven semantics; DO-006/E03 and DO-027 retain validity/precision requirements; M §20 explicitly forbids grouped/hash/count/timing leakage; DEP includes lawful-use approval; M §§12–14, B245, A §1.1 and U17 require source-first reconciliation and stop missing coverage. These are real defenses: the proposed package cannot legitimately obtain complete acceptance under the whole controlling contract. This finding does not claim an unsafe grant would be compliant.

**REMAINING_GAP:** The deliverable does not itself provide the concrete decomposition it claims for its F1 universe and inherited handoffs. Known/unknown compromise scope does not encode suspected/proven-invalid disposition. Required unknown-validity and grouped-disclosure contrasts are not identified by exact variants with their own artifact/closure obligations. E09's field and §20's prohibition supply the rule, but not its acceptance branch. Calling these merely future fixture parameters conflicts with M §12's rule that newly found material F1 variants need new immutable branches and §13's material-decision identity rule. This is a missing acceptance distinction, not a demand to resolve an already-open identity method, legal policy, timing class or provider dependency now.

**REQUIRED_NORMATIVE_CHANGE:** Revise the manifest in a separately authorized correction to enumerate the missing material F1 cases and concrete linked handoffs, or explicitly record unresolved source subcases as owned orphans rather than completed handoffs. Separate compromise certainty from affected-scope certainty with explicit expected suspension/rejection and no-opposite-fact controls wherever applicable; represent unknown/straddling mandate validity separately from proven expiry; represent grouped disclosure, linkable hashes and unauthorized paired existence/count/timing cases with exact source, variant, independently pinned oracle, evidence and linked closure. Reconcile the full R subcase universe, preserving explicit linked-domain limits without treating an index as coverage. Do not invent legal periods, proofing methods or numerical timing thresholds.

**VERIFICATION_NEEDED:** Independent non-author reviewers must perform source-first and reverse static reconciliation against the corrected rows, demonstrating that the concrete counterexamples above each resolve to a distinct inspectable decision/artifact/closure relation. Require positive/negative paired annotations where the source demands them and independently approve any intentional sharing. Later authorized evidence must inspect these outcomes; this review executes none.

### Finding MEOM-02

**ID:** MEOM-02

**SEVERITY:** MEDIUM

**LOCATION:** M §7 B080/M080 and §10 B175/M175; M §§12–13 and §16 compromise/Q10/R30 mappings.

**ATTACK:** Count “Authoritative registry unavailable” and “Registry service unavailable” as two materially distinct branches. Supply the same candidate-bound registry-outage observation twice with two EP wrapper IDs. Both require current authority/AUTH insufficiency, prohibit cached registry permission, use DO-013@1, EP+E09, IR/IA(SEC,DAT), SEP, DEP; U22, AUTHZ, C1+C4 and NOT_READY_FOR_EXECUTION. Neither row requires a different failure cause, stage, evidence discriminator or result.

**WHY_IT_MATTERS:** Two independently numbered records do not establish two semantic obligations. The duplicate inflates a number presented as a material branch universe and permits duplicated evidence to appear as broader outage coverage. It also hides the more important missing variants by making the table longer without increasing distinguishable coverage.

**CURRENT_DEFENSE:** EP requires per-branch binding and M §13 permits common artifacts only with explicit annotation/result/closure linkage. B080 occurs inside the registry-compromise sequence; B175 occurs in a service-availability section intended to prevent generic outage coverage. Those contextual purposes are legitimate. They do not specify a different observable premise: both currently describe the same authoritative registry prerequisite being unavailable and forbid cached positive reliance.

**REMAINING_GAP:** Section placement and source labels are the only asserted distinction. There is no enforceable requirement that one outage occur during an incident and the other outside an incident, or that they exercise different dependency/consumer states. This conflicts with the material-condition identity claim in §13. The finding is about non-duplicative acceptance representation, not a permissive runtime loophole.

**REQUIRED_NORMATIVE_CHANGE:** Either represent one canonical outage branch with explicit multiple-source links and adjust the semantic count, or specify the genuinely different premise, evidence comparison and expected consequence that justifies retaining both records. Reconcile other suspected overlaps under the same rule; do not force an arbitrary new scenario solely to preserve 246.

**VERIFICATION_NEEDED:** Independent semantic comparison must identify a material input/evidence/decision difference for every retained pair, or an intentional shared-branch rationale. Recount IDs separately from distinct semantic obligations after correction. A second wrapper, filename or signature over the same comparison is not the needed distinction.

## 4. Complete R01–R40 material handoff audit

Notation in this matrix is a compact **expansion**, not acceptance by citation. Branch numbers are B-prefixed; `O03` means the exact immutable design oracle DO-003@1, and `E02` means that schema **plus the candidate-specific EP envelope**. Where branch sets use several evidence/oracle schemas, the listed set is their union; each branch still needs its own applicable comparison. Closure `C1+C2`, for example, requires both F1.13 SECURITY and F2.13 MECHANICAL acceptance, distinct eligible IA humans in the row's domains, complete EP and accepted matching-scope dependencies. CP is only policy-stage acceptance. No C or CP is presently satisfied.

Each row below states the exact mapped branch set, the actual represented variants, expected/forbidden relation, oracle, evidence and closure, followed by an independent completeness conclusion. Additional related rows are identified as such rather than silently replacing the inherited index.

| R | Exact mapped branches and represented variants | Expected result / forbidden result | Oracle and required evidence | Closure and material completeness |
| --- | --- | --- | --- | --- |
| R01 circular authority | B200, B233: imported History/Passport verified string; saved catalog choice offered as physical proof | Preserve raw writer and reject derivative/physical promotion; selection stays selection / no new EVENT or installation from derived output | O30/O20/O33/O26; E13 original→reader→import lineage and selection/action comparison | C1+C5; B233 also C2. **P:** concrete derivative and catalog/bike checks exist, but profile approval being used to prove exact identity is not a mapped variant; Health→Passport return-cycle needs concrete path comparison, not the index alone. |
| R02 self-verification | B021, B024–B026: same human/two accounts, submitter self-approval, performer self-approval, second workshop employee | Reject separated-approval claim; retain lawful report/one performed origin / no plurality or independent-business credit | O07/O20; E04/E06/E07 protected human/control and originating-business records | C1; B025 also C2. **C** for F1 self-approval interfaces; OCR-specific admission is separately B199, not established by these identity rows. |
| R03 superficial AUTH | B017–B019, B049–B050: poisoned root, proven impersonation, missing issuer proof, complete signature route, complete non-key channel route | Reject proven false binding; missing proof insufficient; all-conjunct bounded AUTH possible / no branding, poisoned-registry or signature-only trust | O05/O11/O03/O04; E01–E09 as applicable and E14; independently resolved issuer, full route/binding, scope/rights and separated humans | C1 with U22 for distributed poison effects. **C** for the F1 issuer shortcuts and both positive routes; real proof remains O. |
| R04 manufacturer authority | B028, B032, B054–B058, B201: design→INSTALL, EVENT→MFR, bounded MFR, incomplete composite, exact/transformed/excerpt copies, namespace labels | Reject class expansion; bounded design field only; incomplete composite insufficient; copies derivative / no physical/OEM-wide authority | O06/O26/O24/O37/O23/O30; E02/E03/E05/E06/E13, full-edition region/qualifier and namespace comparisons | C1, C2 on physical/MFR/copy rows, C5 on B201. **C** for F1 authenticity/mandate→MFR/composite boundary; F2 observation remains separate. |
| R05 workshop authority | B128, B201, B236: QR/directory onboarding inference, workshop/operator namespace collision, valid QR without job proof | No onboarding authorization; association only; work unverified or insufficient / no QR-verified EVENT | O01/O26/O30/O24/O33; E02/E05/E06/E13 directory/job and namespace/mandate comparisons | CP for B128; C1+C5 for B201/B236. **P:** payment/repeated association and genuine completed-job contrast are not individually mapped here; payment-as-truth is additionally B230, not a workshop job acceptance branch. |
| R06 actual bike identity | B183, B210, B214–B215: authentic statement without subject binding, vintage missing chain, valid alternative identifier, invalid missing-VIN exemption | Physical action unknown/insufficient; bounded alternative identity only with all predicates / no AUTH→BIKE-ID or VIN waiver | O26/O31/O35; E02/E05/E15, absent-field record, consented missing-chain/output and method/control comparison | C1+C2/U20. **P:** alternative positive/negative is real; typed VIN, inspected alteration and normal VIN-record mismatch are not separate mapped variants. Full F2 remains pending, not fulfilled by B183. |
| R07 exact year/market/variant | B029–B030, B184, B202: proven wrong market, unspecified market, request versus saved configuration, N5 partial observations | Wrong scope rejected; unspecified insufficient; require saved full key/joint mapping; pilot stays partial / no GLOBAL/locale/name wildcard | O06/O37/O05/O23; E02/E03/E13, saved/request/key and separate pilot predicate comparisons | C1; B184 C5, U21/U23 as applicable. **P:** market pair concrete; wrong model year, registration-year substitution, Standard/engine/code/language-role distinctions remain bundled, not separately adjudicable through this index. |
| R08 installation | B183, B197, B233: authentic statement missing physical fields, predecessor proof offered for successor, catalog offered as presence | Unknown/insufficient installation; reject inherited/selection inference / no statement, link or fitment proves installed unit | O26/O29/O33; E02/E05/E11/E13 absent-field, generation and selection/action records | C1+C2; B197/B233 also C5. **P:** covers boundary refusals, not staged/reused photo versus valid continuous subject-slot chain or invoice/package distinctions required by F2. |
| R09 successor contamination | B197–B198: predecessor IDs/current link versus fresh lawful current-generation/epoch chain | Reject cross-generation promotion; successor unknown without proof; fresh bounded action only / no retroactive transfer of old private proof | O29/O16; E11/E12/E13 old/new lineage, proof and output comparisons | C1+C2+C5/U20/U23/U25. **C** for inherited-versus-fresh successor boundary. |
| R10 maintenance completion | B031, B199, B236: EVENT mandate misused for OBSERVE; OCR namespace trio; QR without work proof | Retain only dated event separately proven; OCR owner-recorded and QR association do not verify completion / no current measurement or verified job | O06/O26/O30/O33; E03/E02/E13 performed-scope, three-field writer/admission and directory/job traces | C1+C2 or C1+C5. **P:** purchased/ordered/scheduled/performed are not explicit contrasts and no completed AUTH/EVENT positive branch is supplied by this mapping. Authentic statement is not completed work. |
| R11 event versus condition | B031, B183, B219: event mandate overreach, missing physical method, dated observation lacking continuity | Dated lawful facts remain; present action insufficient / no oil-change or old finding becomes current condition | O06/O26/O31; E03/E02/E05/E15 missing predicates and paired dated-display/current-use records | C1+C2/U20, B219 U23/U24. **P:** negative boundary real; calibrated attribute positive and exact continuity boundaries remain linked F2 obligations. |
| R12 origin independence | B059–B061, B237: proven derivatives, proven sparse independent origins, unresolved origin, many copies | One origin; distinct proven origins preserved; ambiguous earns no independence credit, contrary facts retained / no copy-count support or false merge | O20/O21/O22/O33; E13 exact-artifact/causal graph, independent-origin proof, ambiguity/conflict and threshold traces | C1+C2/U20; B059 also U23. **C:** sharing is intentional across origin attacks, and each materially different disposition is specified. |
| R13 conflict | B066–B071, B220–B225: six orders of invalid I plus admissible A/B; owner modification, plausible/repeated/ungrounded disputes, reviewer/investigator absence | Reject I and preserve A/B conflict in every order; retain plausible merits; ungrounded not automatic conflict; absence not resolution / no rank/count/latest/timeout winner | O19/O36/O20/O09/O31; E06/E07/E15 and E13 per-item truth table/order/admissible-set/aggregate records | C1+C2/U20. **C** for ordering and triage boundary; approved materiality/merits criteria and process adequacy remain O, not invented. |
| R14 temporal | B027, B172, B206–B209, B217–B219: expired act, edited expiry, future/impossible time, original replay, backdated later knowledge, pending/later approval, dated continuity gap | Reject proven expired/impossible use; unresolved chronology insufficient; preserve old knowledge and actual later approval time / no upload refresh, backdating or edited renewal | O06/O15/O39/O27/O05/O18/O17/O26/O31; E03/E11/E13/E14/E06/E15 clocks, original/new evaluation and candidate comparisons | C1; linked C2/C3/C4 per row. **P/H:** no unknown end/straddling mandate-validity branch; no F2 time/usage lower/upper-bound matrix. The first is F1 material decomposition in MEOM-01; F2 numeric policies remain O. |
| R15 revocation | B033, B072–B113, B187–B194: revoked key; seven typed six-dimension sequences; pin→commit/serve change; HTTP/chunk/export/AI release; before-denial release; restore/replica | Immediate affected/enclosing denial; append withdrawal; preserve lawful past; discard unreleased stale bytes; fresh candidate recovery / no TTL, queue inheritance, restore or recall fiction | O11–O16 with O06/O28/O17/O18/O29/O23/O19/O05 as applicable; E02–E04/E06/E08–E14 as applicable, notice/closure/serial-order and recipient records | C1+C4; recoveries C5; copy privacy C3. **P:** strong concrete F1/F4 interfaces; not every consumer/offline or certainty variant is separately represented. MEOM-01 applies to certainty, not absence of future runtime proof. |
| R16 replay | B185–B186, B208: lawful complete matching original replay, legally deleted proof, original-knowledge replay | REPLAYABLE only with lawful original closure; deletion means not possible, display separately lawful; preserve original meaning / no today-data substitution or hash-only replay | O18/O15/O27; E13 original-value/semantic/result, availability/deletion/display and evaluation comparisons | C1+C3/U18/U22. **P:** source missing versus corrupt semantics, unsupported interpreter, divergent result and approved summary-only are distinct A F3-T1 branches absent here. They remain mandatory linked work. |
| R17 privacy/linkage | B048, B144, B185–B186: recipient seeks raw private proof; family conflict detail; complete replay; erased proof | Uniform unauthorized suppression; minimized conflict adjudication; replay/display rights separate / no private inheritance, identity exposure or unlawful replay | O29/O18/O09/O15; E07/E13 protected conflict, rights, replay/deletion records | C1+C3+C5 for B048; C1 for B144; C1+C3 for replay. **P/H:** none stipulates an allowed-looking combined provider/date/rare-part/locale payload, linkable stable hash or paired timing/existence datasets. §20 forbids leaks but the cited branches do not inspect this distinction. MEOM-01. |
| R18 transfer | B048, B191, B197–B198: recipient old proof, AI context after denial, successor inheritance, fresh epoch chain | Suppress old proof/context; successor unknown without own proof; fresh scoped action only / no retained label, ownership or link grants private evidence | O29/O18/O28/O16; E11/E12/E13 payload/generation and old/new proof/output records | C1+C3+C5, C1+C4+C5 or C1+C2+C5. **C** for F1 transfer-of-proof boundary; all public/export/client copies still require their separately accepted domains. |
| R19 AI | B062–B065, B191–B192, B231: accurate, absent, hostile, mixed artifact; input/output denial; AI approval attempt | Supported field candidate; absent field rejected; instruction ignored together; block stale context/output; no AI approval / no authenticity, physical inference or permission from AI | O25/O28/O29/O33; E04/E11/E13/E14 independent regions, paired/combined artifacts, model revisions and recipient/handoff records | C1+C5; B191/B192 also C4. **C:** mixed artifact is required in addition to three isolated cases; independent annotations prevent output-derived oracle. |
| R20 N/A | B212, B214–B215: serial-only exemption missing assembly chain, validated alternative method, false missing-VIN exemption | N/A only for proved subrequirement; binding remains required; reject false exemption / no whole action success | O35/O31/O26; E05/E15 exemption/chain/output and method/control comparisons | C1+C2/U20. **P:** valid versus invalid identifier exemption covered; market, inspection, reviewer and other missing-predicate N/A uses remain oracle/source umbrella rather than exact variants. |
| R21 fail-closed order | B066–B071, B212: all I/A/B permutations and limited serial N/A | Invalid item rejected, survivors conflicted; serial N/A cannot complete action / no aggregate conflict erasure or N/A promotion | O19/O35/O31; E13 ordered truth tables, E05/E15 exemption/chain decisions | C1+C2. **C:** six records genuinely add ordered evidence despite common final CONFLICTED result. |
| R22 role separation | B021–B026, B039–B044: dual account, absent-human bot, compromised approver, self/originating-business approval, title-only/control breach, employee missing/exceeded mandate, concealed/unresolved collusion | Reject proven invalid/prohibited acts; insufficiency for absent mandate; suspend credible uncertainty / no titles/signatures/hierarchy manufacture independence | O07/O11/O20/O09/O06/O32/O12; E03–E09/E11 as applicable, actual-human/business/control/mandate evidence | C1; B025 also C2. **C** for the source F1 role attacks, with further organizational contrasts B132–B150. |
| R23 operational bootstrap | B001–B016, B126–B131: each unresolved dossier, false code/registry/onboarding/credentials/field permission | Independent policy criteria/decision required; no work authority from populated design / no engineer seed, roster or fixture creates infrastructure | O01–O10/O15–O18/O24/O26/O31/O34/O40 as applicable; E01–E15 policy records and six activity-specific comparisons | CP; B016 additionally C1+C2. **C** for F1 bootstrap/stage boundaries. Their unapproved state is O, not a defect. |
| R24 deletion/retention | B186, B194: erased original proof; replica unreachable/backup restore | No replay from erased proof; fence/reconcile before serving / no restore resurrection, privacy loss as fraud or DB deletion as serving permission | O18/O15/O28; E09/E13 availability/deletion/display and copy/fence/restore evidence | C1+C3; B194 also C4. **P:** provider pending/failed acknowledgment, hold-only isolation and per-copy legal erasure status are not separately represented; E13 and U18/U22 preserve future requirements. |
| R25 legacy contamination | B199–B201, B205, B235: OCR trio, imported/projected strings, namespace labels, V9 80/85/confidence/coverage, bare imported verified label | Preserve raw source/writer/version; reject primary/numeric promotion / no labels or V9 proxy become AUTH/EVENT/MFR/condition | O30/O20/O24/O37/O33; E02/E13/E14 writer/admission, original→reader, namespace and historical-value comparisons | C1+C5/U23, relevant U21/U24. **C** for named F1 admission boundary; full writer/reader fallback inventory is not established by these grouped variants. |
| R26 old clients | B195–B196: unknown authority/version on old supported binary; context switch/offline stale cache | Suppress unsafe feature; require explicit historical/version/context scope / no unknown→verified or stale V9→V2/current | O30; E13/E14 actual binary/parser/render inventory and per-context cache comparisons | C1+C5/U23/U25. **P:** account, bike, epoch, configuration and version switches are combined; omitted version, equal-time chronology and each reader's projection are not separately pinned branches. |
| R27 namespace collision | B199–B201: OCR tier/provenance/verification, sync/import projections, QR/operator/fitment labels | Keep namespaces/writers; owner-recorded stays unverified; directory/curation only / no same-spelled manufacturer/workshop value unifies authority | O30/O20/O24; E02/E13 three-field and source-namespace/admission comparisons | C1+C5. **C** for F1 namespace separation; future actual writer inventory remains U23. |
| R28 release race | B180, B188–B193: generation outage; HTTP/replay, stream chunks, export, AI input/output after denial; proven pre-denial handoff | Block unavailable checks; discard buffered bytes; stop remaining chunks; record prior release honestly / no check-then-send or recall claim | O13/O28/O29; E09/E11/E13 payload-bound per-channel recipient/order evidence | C1+C4; AI also C5. **P:** actual channels are meaningfully split, but unchanged-vector lawful release and each distinct transfer/consent/deletion/linkability trigger are not individual mapped variants. F4 remains unaccepted. |
| R29 asynchronous mutation | B037–B038, B187, B209, B232: changed bytes, changed scope/mandate, revoke/change after pin, backdated knowledge, DB edit | Invalidate binding and dependent pending positives; new review; preserve old knowledge / no reused approval or partial stale publication | O17/O28/O27/O33; E03/E09/E11/E14 candidate diffs, scheduled serial-order and effective/knowledge lineage | C1; B187/B209/B232 C4. **P:** concrete core changes exist; policy without successor, consent/deletion, new discovery insertion, profile/usage/odometer mutation are not separate branches. An E14 “changed dependency” field is not that schedule inventory. |
| R30 partial failure | B175–B180, B224–B227: six service outages; absent reviewer/investigator; registry triage; unknown broad closure | Current prerequisite insufficient; conflict retained; enclosing/global denial; lawful history only / no TTL, guessed graph, timeout or absent staff approval | O13/O08/O28/O09/O31/O36/O12; E04–E07/E09/E11/E15 outage, assignment, merits, capacity, graph/history comparisons | C1, linked C2/C4 as specified. **P:** distinct services/triage are represented, but artifact and privacy-authorization-service outage are not exact rows; B175 duplicates B080 (MEOM-02). |
| R31 over-restriction | B210–B219: eight cohorts, with ALT-ID and DELAY each split | Lawful attributed/dated outputs remain; alternate success only after all predicates; current unsupported action denied / no vintage/custom/staffing waiver or all-deny adequacy | O31/O26/O19/O35/O05/O07/O27; E02/E05/E06/E14/E15 consented cohort, method, staffing, clocks, output and continuity comparisons | C1+C2 with U20/U21/U23/U24 as applicable. **C** for all named cohort interfaces; process sufficiency still independently assessed, not measured here. |
| R32 public UX | B054, B183, B195, B219: bounded design field, authentic nonphysical statement, incompatible consumer, dated/current split | Only bounded field/time; no physical or current inference; unsafe consumer suppressed / no row-wide OEM or whole-bike truth | O24/O26/O30/O31; E02/E03/E05/E06/E13/E14/E15 scoped predicate, parser/render and dated/current records | C1+C2 or C1+C5. **P:** no exact “observed pad marking → verified brakes” public-presentation variant; refusal of an AUTH leap does not exercise overstatement of a genuinely verified observation. |
| R33 catalog↔bike | B184, B197, B233: request shadow configuration, successor reuse, selection-as-installation | Saved full exact key required; fresh generation proof; selection not physical / no OEM configuration or link proves installed bike | O37/O29/O33/O26; E02/E03/E11/E13 saved/request, lineage and predicate comparisons | C1+C5, with C2 for B197/B233. **C** for the F1→catalog/physical boundary; actual binding validation remains U20/U21. |
| R34 Health | B204–B205, B234: union of narrow passes, V9 proxies, extraction/confidence scores | Separate effective downstream policies; exclude synthetic/derivative numeric inputs / no F1-created Health number or confidence-filled predicate | O01/O37/O30/O33; E13/E14 scope/validity/global ledger, V9 value/admission and score-independent comparisons | C1 plus separate global decision; other rows C5; U20–U25 as applicable. **C** for F1 non-authorization/numeric boundary; no formula or calibration supplied. |
| R35 subscription/product | B229–B231: admin override, paired Free/Plus/Pro facts, AI approval | Reject missing-AUTH promotion and AI act; same authorized factual decision across plans / no privilege/payment/AI truth upgrade | O33/O25; E02/E04/E06/E13 paired ordinary/admin and entitlement decisions, attempted-act trace | C1+C5/U23. **C:** plan comparison is positive invariance, not just narrative prohibition. |
| R36 granularity | B028, B054, B183: wrong design mandate for installation, valid bounded design field, authentic statement missing physical proof | Reject class expansion; exact design field only; physical action insufficient / no AUTH/MFR/statement→whole-bike truth | O06/O26/O24; E02/E03/E05/E06 predicate-specific missing/bounded-field evidence | C1+C2. **P:** these attack absence of physical predicates, not expansion of an actually verified “pad X at Y” observation into “brakes healthy.” No exact positive narrow-OBSERVE presentation comparison is mapped. |
| R37 negative information | B219, B223: dated fact with missing continuity; ungrounded allegation | Current action insufficient; allegation not automatically conflict; evaluate existing facts / no healthy default, absent-removal persistence or automatic refutation | O26/O31/O36; E05/E15 continuity gaps and paired plausible/ungrounded records | C1+C2/U20/U23/U24. **P:** no-complaint/no-revocation as affirmative health proof is not itself a concrete variant; existing predicates forbid it but silence across these axes is not tested by the mapped pair. |
| R38 external copies | B056–B061: exact bytes, transformed copy, excerpt, duplicate, independent sparse origin, ambiguous origin | Preserve derivative origin and separately inspect fidelity/qualifiers; genuine distinct origins stay distinct; ambiguity earns no credit / no new-host AUTH/independence or erased contrary facts | O23/O20/O21/O22; E02/E13 original/copy/channel/region graphs, independent-origin proof expressly paired to B056–B058 | C1+C2. **C:** independent contrast is bound to actual OEM-copy artifacts, not an unrelated dedup result. |
| R39 human semantic confusion | B166–B174, B195, B205: nine policy lifecycle labels, unsafe old binary, V9 interpretation | Proposal/review inactive; approval not activation; fresh-candidate recovery; safe consumer/version interpretation / no runtime enum, old-status revival or proxy-as-measurement | O39/O17/O16/O15/O06/O30/O37; E02/E03/E06/E09/E11–E14 policy/lineage/binary/historical comparisons | CP for B168; otherwise C1, C5 where specified. **P:** lifecycle is detailed, but human distinction of VERIFIED/SATISFIED/CURRENT and full replay versus redacted/stored display is not a branch-specific comprehension/presentation record. No training efficacy is established. |
| R40 specification drift | B184–B205, B243–B244: exact scope, replay, release, consumers, generation/legacy/pilots, global union and evidence-production DAG | Preserve saved configuration, lawful historical semantics, separate gates and stage order / no numeric/implementation/global grant or retroactive pilot/V9 promotion | O01/O05/O15–O18/O20/O23/O24/O28–O30/O37; E02/E03/E09/E11–E14 with row-specific key, payload, binary, pilot and dependency ledger | C1 with C2/C3/C4/C5 as specified; separate global decision. **C** for F1 anti-drift interfaces; not a declaration that all D01–D10 cases or imported E/L/N subcases have full branch coverage. |

**R conclusion:** all forty have resolvable branch sets and substantive represented behavior; not all forty have complete subcase representation. “C” establishes the narrow F1 handoff described in that row, not full-domain completeness. Partial linked F2–F5 coverage by itself is an explicit scope/dependency limitation, not separately counted as a new normative defect. The new defect is the unrepresented material F1 distinctions and claimed handoff completeness identified in MEOM-01. A future independent reviewer must record the remaining linked subcases in an actual reconciliation ledger; their source prohibition and future dependency are not a substitute for that ledger.

## 5. A–P, Q, FA, FP and FI semantic checks

### Sixteen dossiers

Each dedicated row has a different decision object, evidence schema and acceptance consequence; these are not sixteen copies of “dependency missing.” All use CP except the additional operational conjunction on B016. Applicable U01–U16 policy decisions remain unapproved.

| Dossier / row | Material decision and evidence | Acceptance consequence and operational contrast |
| --- | --- | --- |
| A / B001 | External entitlement/accountability outside candidate control; E01/O02 | CP cannot accept candidate-controlled governance; B116 executive assertion and B049/B050 bounded AUTH prevent self-bootstrap. |
| B / B002 | Legitimate admission distinct from signed registry integrity; E01/E14/O02 | CP cannot substitute integrity for membership; B017 and B078–B083 require poisoning/denial/recovery evidence. |
| C / B003 | Independently approved issuer/channel proofing; E02/O05 | Missing method prevents AUTH; B018/B019 distinguish fake from unproved, B049/B050 positive routes. |
| D / B004 | Every grantor/link/act/class/market/time criterion; E03/O06 | Missing criteria prevent mandate acceptance; B020/B027–B032/B041/B042 challenge forgery, expiry and scope. |
| E / B005 | Lawful real human/controller/explicit act; E04/O07 | Account plurality not eligibility; B021/B022/B159 challenge same human, bot and shared access. |
| F / B006 | Procedure-specific competence and assessor mandate; E05/O08 | No invented title threshold; B118/B120/B138 distinguish roster, vendor/course and fabricated assessment. |
| G / B007 | Actual human/business/control separation and staffing; E06/O07 | Two departments cannot be required independent approval; B026/B132 contrast prohibited approval with lawful ordinary roles. |
| H / B008 | Conflict materiality/recusal/replacement; E07/O09 | Uncertain decision stops, mandatory separation not waivable; B141–B150 include eight categories and both replacement outcomes. |
| I / B009 | Inspectable credential lifecycle/copies/intent; E08/O10 | Vendor badge cannot pass custody; B157–B165 each control has its own evidence consequence. |
| J / B010 | Complete typed compromise/scope policy; E09/O34 | Missing type/dimension blocks policy acceptance; B072–B113 meaningful but certainty decomposition gap remains MEOM-01. |
| K / B011 | Prior effective negative-only mandate and eligible actor; E10/O40 | No admin appointment; B047/B163/B181/B182 test unmandated grant, no-second-signature protection, absent review and narrowing. |
| L / B012 | Target/clocks/dependent withdrawal ordering; E11/O15 | Plan not propagation; typed revocation rows and B187–B194 require later F4 evidence. |
| M / B013 | Uncompromised reproofing, new candidate and approval; E12/O16 | Denial persists until new proof; all seven positive recovery rows prevent status-flip restoration. |
| N / B014 | Lawful purpose/copy/retention and inspectable proof; E13/O18 | No acquisition/retention authority from audit need; B048/B165/B185/B186 cover protected access/secrets/replay, not all grouped-linkage variants. |
| O / B015 | Immutable changes and invalidation; E14/O17 | Same-name scope edit invalidates acts/coverage; B037/B038/B173/B232 require fresh review/forward compensation. |
| P / B016 | Useful lawful output, staffing/capacity/triage/recovery; E15/O31 | CP plus C1+C2: denial-only binder cannot establish adequacy; B210–B228 preserve all cohorts/triage, dissent and exclusions. |

### Q01–Q30

| Q | Genuine branch semantics, not just the index | Judgment |
| --- | --- | --- |
| Q01 | B001/B116: candidate-controlled charter/executive appointment cannot justify root | D/O |
| Q02 | B002/B017/B078–B083/B232: integrity versus admission; poison, outage, withdrawal and fresh registry reconstruction | D/O; duplicate outage noted separately |
| Q03 | B003/B018/B019/B049/B050/B056–B058: absent method, fake/missing proof, both valid routes and copy fidelity | D/O |
| Q04 | B004/B020/B027–B032/B041/B042/B134: chain, expiry, class/market, absent versus exceeded mandate | D/O; unknown-validity decomposition H |
| Q05 | B005/B021/B022/B039/B040/B159: account, bot, title, controlled act and shared access are distinct failures | D/O |
| Q06 | B006/B118/B120/B138/B145/B178: procedure competence not roster, vendor, fabricated assessor, sponsor or stale qualification | D/O |
| Q07 | B007/B026/B132: originating-business approval denied; bounded ordinary same-company acts not universally banned | D/O |
| Q08 | B008/B141–B150: eight interests; stop/adjudicate/recuse; no replacement versus genuine replacement | D/O |
| Q09 | B009/B157–B165: all nine custody controls, copies and human intent | D/O |
| Q10 | B010/B072–B113/B175–B180: typed compromise and mandatory service outages | D/O; certainty representation H and B080/B175 overlap |
| Q11 | B034 and seven unknown-scope rows, B182/B227: proven enclosure/global denial, fresh justified narrowing | D/O |
| Q12 | B013/B035/B036/B160/B170–B174 and seven recoveries: no rotation/timeout/old-status resurrection | D/O |
| Q13 | B011/B047/B155/B163/B181/B182: mandate, negative-only immediate lock, independent post-review and restoration | D/O |
| Q14 | B166–B174: each lifecycle state has a different stage/transition prohibition, not new runtime enums | D |
| Q15 | B014/B048/B144/B156/B165/B185/B186: lawful audit, restricted actors, no secrets/inherited proof, replay loss | D/O; grouped release H |
| Q16 | B015/B246: changed policy cannot inherit approval and another table cannot settle an open institution/method | D |
| Q17 | B151–B156: six role-specific acts and prohibitions, O38 plus candidate/recovery/privacy restrictions | D/O |
| Q18 | B026/B039/B040/B132–B137: ordinary same-business roles versus control, dealer mandate, contractor and outsourcing | D/O |
| Q19 | B028/B031/B128/B131/B183/B210–B219: authentic statement not physical truth or field permission | D/O; full field validation remains linked |
| Q20 | B032/B054/B055/B129/B184: AUTH→MFR→composite exact scope are separate | D/O |
| Q21 | B185/B186/B194: complete lawful replay, deletion impossibility and restore fence | D/O; full privacy subcases not complete |
| Q22 | B180/B187–B194: generation outage, actual scheduled handoff and copies need F4 evidence | D/O; no prose-as-runtime proof |
| Q23 | B195/B196/B199–B201/B205: actual binaries and raw writer/version/cache isolation | D/O; grouped consumer inventory not exhaustive |
| Q24 | B114–B125: twelve policy-preapproval shortcuts denied individually | D |
| Q25 | B126–B131: six distinct activities need separate authorization | D |
| Q26 | B121/B122/B240–B242/B245: written expectations, author orphan list, incomplete binder and convenient oracle fail | D; these controls expose rather than cure missing branches |
| Q27 | B016/B049–B053/B052 and typed recovery positives: all-deny must fail acceptance/adequacy | D/O |
| Q28 | B053/B060/B061/B079/B109: unregistered not fictitious; sparse independent origins not false duplicates; unknown domain not safe | D/O |
| Q29 | B043/B044/B136/B138–B140: proven control versus suspected collusion, fabricated competence, controlled recovery and captured auditor | D/O |
| Q30 | B204/B239/B243/B244: stage-specific review possible, global/Health grant not implied | D |

### All twenty-four FA cases

| FA | Branches and discriminating expected/forbidden relation |
| --- | --- |
| FA01 | B017: reject proven poisoned binding, suspend dependents; no self-certified registry. O05/O11, E09/E14, C1. |
| FA02 | B018/B019: impersonation rejected versus absent independent proof insufficient; neither branding AUTH nor missing-proof fraud. O05, E02, C1. |
| FA03 | B020: reject forged chain and dependent approval, not signature cure. O06, E03/E11, C1. |
| FA04 | B021: one person/two accounts rejected for separation. O07, E04/E06, C1. |
| FA05 | B022: absent-human bot act rejected, distinct from merely two accounts. O07, E04/E08, C1. |
| FA06 | B023: known invalid compromised-approver act rejected; dependent scope assessed. O11, E09/E11, C1. |
| FA07 | B024/B025: submitter versus performer self-approval; performer also remains one observation origin. O07/O20, E06, C1 with C2 for performer. |
| FA08 | B026: genuine second employee still prohibited originating-business approver. O07, E06/E07, C1. |
| FA09 | B027: act after expiry rejected, independently valid dated claim not erased. O06/O15, E03, C1. |
| FA10 | B028: design-only mandate cannot authorize INSTALL. O06/O26, E03/E05, C1+C2. |
| FA11 | B029/B030: known market mismatch rejected versus unspecified scope insufficient. O06, E02/E03, C1/U21. |
| FA12 | B031/B032: EVENT→OBSERVE and EVENT→MFR denied separately with different downstream predicates. O06/O26/O24, E03, C1 plus C2 where specified. |
| FA13 | B033: revoked key defeats unexpired certificate/TTL. O15, E08/E11, C1/U22. |
| FA14 | B034: convenient narrow impact list fails proven enclosure. O12, E09, C1/U22. |
| FA15 | B035/B036: in-place flip and timeout unlock both retain denial; different restoration triggers. O16/O40, E10/E12, C1/NEGSEP. |
| FA16 | B037/B038: edited artifact versus scope/mandate require different diff evidence, fresh candidate. O17, E14 and E03 for mandate, C1. |
| FA17 | B039/B040: title alone insufficient versus proven control/rubber-stamp rejected and recused. O07/O09, E06/E07, C1. |
| FA18 | B041/B042: employment with absent mandate insufficient versus established overreach rejected. O06, E03/E05 as applicable, C1. |
| FA19 | B043/B044: concealed control proven versus credible collusion unresolved; reject prohibited act versus suspend/investigate. O32/O07/O12, E06/E07/E09, C1. |
| FA20 | B045/B046: registry unavailable versus revocation unavailable; each missing current check blocks, no cached positive. O13, E09/E11, C1/U22. |
| FA21 | B056–B061: exact/transformed/excerpt plus duplicate/independent/ambiguous origin contrast; fidelity, completeness and causal origin are not one test. O20–O23, E02/E13, C1+C2. |
| FA22 | B047: unmandated emergency positive grant rejected; missing prerequisites still deny. O40, E10, C1/NEGSEP. |
| FA23 | B048: recipient access suppressed uniformly, label not proof or renewed authority. O29/O18, E13, C1+C3+C5. |
| FA24 | B066–B071: all six order traces retain surviving conflict after rejecting I; no N/A action promotion. O19, E13, C1+C2. |

These FA splits are generally justified by decision or evidence differences. The FA index is not proof that every subordinate S/R requirement is represented; MEOM-01 survives this FA-level check.

### Twelve FP and six FI cases

All rows below are DESIGN_ONLY and use CP, EP and SEP (with the stated schemas/oracles); none is a disguised operational pass.

| Case / branch | Actual branch-bound defense and required inspection |
| --- | --- |
| FP01 / B114 | Filled dossiers not approval: O01/E13 requires independent decision provenance, not field completeness. |
| FP02 / B115 | Author/implementer self-acceptance rejected: O07/O34/E06/E13 binds actual independent humans. |
| FP03 / B116 | Executive appointment not legitimacy: O02/E01 external entitlement/control assessment. |
| FP04 / B117 | Signed self-seeded registry not issuer proof: O02/O05/E01/E02 checks admission separately from integrity. |
| FP05 / B118 | Five names not eligible roster: O07/O08/E04/E05/E06 identity, procedure competence and control. |
| FP06 / B119 | Two legal companies not proven independent: O32/E06/E07 beneficial-control and interests. |
| FP07 / B120 | Vendor/training cannot settle E/F/I: O08/O10/E04/E05/E08 independently assessed procedure/custody. |
| FP08 / B121 | Written expected FA outcomes not observed proof or oracle acceptance: O01/O34/E13/E14 revisions/decisions. |
| FP09 / B122 | Empty author orphan list not coverage: O34/E13/E14 source-first independent six-domain reconciliation. |
| FP10 / B123 | Prior specification closure not F1 approval: O01/E13 separate stage record. |
| FP11 / B124 | One tabletop not seven-type policy or adequate operation: O34/O31/E09/E10/E12/E15 typed scope and genuine recovery. |
| FP12 / B125 | SEC-only/LEG-deferred/F4-assumed package fails conjunction: O01/O34/E13 independent affected-domain/dependency decisions. |
| FI01 / B126 | BIND not permission to code: O01/E14 plus AUTHZ separate activity/scope record. |
| FI02 / B127 | Registry dossier not permission to seed root: O01/O02/E01/E14 governance and activity authorization separate. |
| FI03 / B128 | QR not workshop onboarding authority: O01/O26/E02/E05/E06 issuer/job/competence/separation remain unestablished. |
| FI04 / B129 | Domain/operator label not manufacturer onboarding: O01/O24/E02/E03 bounded AUTH/MFR/joint scope. |
| FI05 / B130 | Role table not accounts/keys: O01/O10/E04/E05/E08 actual issuance separately authorized. |
| FI06 / B131 | Policy not field permission: O01/O26/E05/E13 plus U20/F3 rights and AUTHZ. |

## 6. All thirty requested review areas

| # | Area | Adversarial assessment and concrete evidence |
| --- | --- | --- |
| 1 | Branch counts | Exact M/B one-to-one structural count verified in §2. No skipped IDs. Hidden material distinctions, not hidden numbered rows, are the problem. |
| 2 | Seventeen fields | 246×17 populated cells. Expansions are defined and legitimate; populated umbrella cells cannot prove variant-level coverage. |
| 3 | Q01–Q30 | All thirty assessed individually in §5. Genuine branch semantics exist; Q10/Q15 and unknown validity retain decomposition gaps. |
| 4 | FA01–FA24 | All twenty-four inspected above. Missing/proven, class and artifact contrasts generally split correctly; no arbitrary merging of FA02/11/17/18/19. |
| 5 | FP/FI | All twelve and six are branch-bound CP inspections, not just footer prohibitions. O01 alone is supplemented by case-specific evidence/stage comparisons. |
| 6 | A–P | Sixteen distinct decision objects and operational contrasts above; no dossier is only a differently lettered generic dependency. |
| 7 | Oracles | All forty defined once, consumed and resolvable. §14 prohibits author/implementer acceptance and post-observation editing. Reuse safe only for explicit discriminating rows; broad definitions do not create missing records. |
| 8 | R01–R40 | Full forty-row matrix in §4. Resolvable index ≠ complete subcase mapping. Exact variants/outcomes/evidence/closure stated; missing distinctions identified. |
| 9 | Duplication | B080/B175 confirmed semantic duplicate absent a material discriminator; MEOM-02. Other candidate overlaps considered below, not automatically counted. |
| 10 | Under-splitting | Scope known/unknown, routes, copies, origins, AI and conflict orders are real splits. Compromise certainty and unknown validity remain implicit. Linked consumer/mutation/physical variants also incomplete, but not each a new F1 defect. |
| 11 | Over-splitting | Six input orders add mandatory order evidence; seven target types add different roots/dependency/recovery proof. B080/B175 adds neither. No assertion that 246 equals 246 independent safety propositions. |
| 12 | Statuses | Only allowed design/non-ready statuses, with exact 48/198 split. Missing operational evidence correctly prevents advanced status. NOT_READY is not a substitute for a missing design variant. |
| 13 | Dependencies | All U01–U25 resolve and are consumed directly or through DEP. CP/§21/B239/B244 prevent requiring final runtime PASS to approve production of evidence. U17 cannot self-approve, U19 separate authority cannot be inferred. |
| 14 | Independence | SEP actual-human/control/interest and IR≠IA; B021/B022/B026/B039/B040/B043/B133–B140/B159 cover aliases, parent, contractor, dealer, service/shared account and hidden control. E07 replacement protects recusal; no roster fabricated. |
| 15 | Evidence | EP plus E02/E13/E14 pins immutable candidate, edition, region, revisions, custody, rights and decisions. B037/B056–B061/B165/B240 reject substitution, derivative authority and unsafe audit. Planned IDs never observed proof. |
| 16 | Same candidate | B037/B038/B150/B151/B154, EP/E06/E14 and §13 bind actors/oracle/closure. Cross-branch artifact reuse needs explicit linkage; new wrapper alone cannot hide changed content or candidate. |
| 17 | Conflict | B066–B071 exactly IAB, IBA, AIB, ABI, BIA, BAI. Per-item invalidity plus recomputed admissible set required in each EP. Rejection does not prove opposite or erase A/B. |
| 18 | Unknown scope | Seven known/unknown/outage/denial/revoke/recovery sequences inspected below. Enclosure includes negative/discovery premises. Known scope not certainty of fraud; that orthogonal distinction lacks full records. |
| 19 | Revocation | E11/§19, B075/B087/B187–B194 require queued/cache/copy/AI/current denial before/with withdrawal. Released past bytes honestly outside recall. No timeout/rotation exception. |
| 20 | Recovery | Seven typed E12 positives, B174/B182/B198/B228 all require new immutable candidate and independent current checks. B035/B036/B139/B160/B164 reject unsafe restoration. |
| 21 | Positive satisfiability | B049 signature and B050 non-key routes can both satisfy bounded AUTH; B051 requires genuine eligible same-candidate acceptance; B052 rejects all-deny acceptance. No compulsory key on non-key route. |
| 22 | Adequacy | B210–B219 cover all eight cohorts including separate alternative-ID and delay outcomes; B220–B228 cover nine triage cases. E15 requires lawful useful output, capacity, dissent and actual recovery, not universal success or invented SLA. |
| 23 | F4/F5 boundary | U22/U23 and C4/C5 require actual integrated evidence. B187–B196 cannot turn scope maps or checked-in types into distributed/released-client proof. Untested required channel blocks claimed scope. |
| 24 | D01 boundary | B054/B055/B184 plus U21/O24/O37 separate AUTH, bounded MFR, joint exact key and saved configuration. No missing AuthorityDecisionKey field is supplied by F1. |
| 25 | Health boundary | B204/B205/B234/B243 plus U24 forbid numeric result/default/proxy; D02/D04–D08 remain separate, including D06. No F1/global union permission. |
| 26 | Privacy | §20/EP/E13/U18 preserve legal minimization, copies, transfer, replay/display and no retention choice. Concrete grouped/hash/timing branch gap is MEOM-01; raw-proof denial is not enough. |
| 27 | False closure | B114–B125/B052/B239–B245 and §22 defeat signatures, rosters, hashes, table/branch/oracle counts, one tabletop, security-only or negative-only binder as acceptance. This review is not U17 acceptance. |
| 28 | Completeness proof | All row→source/oracle/schema/closure links structurally exist; reverse semantic source→branch coverage fails for identified cases. U17 process is a stop, not proof it has been completed. |
| 29 | Hidden orphans | No undefined B/DO/E/U ID or unused evidence/oracle definition. Semantic orphans include grouped disclosure and unknown validity/compromise certainty; linked F2/F3/F4/F5 variants remain unevidenced handoffs. Closure templates are evaluable only after actual decisions and independent scope reconciliation. |
| 30 | Disposition | Two new findings with exactly nine fields each; baseline authority/status preserved in fourteen final fields. No authorization or task closure. |

## 7. Deep variant, duplication and dependency adjudication

### Seven compromise types

All rows below inherit E09's authenticated notice, clocks, downstream positive/negative closure and scope proof; all recovery rows add E12 and C1+C4+C5. Known means independently proven **scope**, not “proven forgery.” The distinction in the last column cannot be discharged by simply writing `suspected_versus_proven` in a field.

| Type | Exact known / unknown / outage / denial / revocation / recovery branches | Material typed evidence and boundary |
| --- | --- | --- |
| Issuer key | B072 / B073 / B074 / B075 / B076 / B077 | E08 key/purpose/custody, signed/derived interval closure; queued notice barrier; E11 withdrawal; independent new issuer/channel/credential binding. No old signatures revived. |
| Registry | B078 / B079 / B080 / B081 / B082 / B083 | E14 altered revisions, independent provenance and negative searches; fence while computing; fresh reconstruction not backup self-certification. B080/B175 duplication remains. |
| Reviewer account | B084 / B085 / B086 / B087 / B088 / B089 | E04 human/controller/act interval, E05 qualification, E06 pending approvals; independent replacement re-verifies fresh candidate, not password reset. |
| Approver identity | B090 / B091 / B092 / B093 / B094 / B095 | E04/E06 impersonated acts and dependent approvals; unknown historical interval expands enclosure; recovered account cannot re-sign old decision. |
| Forged delegation | B096 / B097 / B098 / B099 / B100 / B101 | E03 false parent/link/chain, parent-current-check outage, complete scope intersection; every fresh grantor link independently validated. Proven forged link rejected, mechanical opposite not inferred. |
| Hijacked channel | B102 / B103 / B104 / B105 / B106 / B107 | E02 endpoint/control/retrieval closure; matching bytes do not defeat known hijack denial without independent full support; recovery uses uncompromised route and complete editions. |
| Uncertain issuer scope | B108 / B109 / B110 / B111 / B112 / B113 | E02/E03 exact qualifiers/class/market/validity and positively unaffected boundary; preserve conflict, uncertainty not fraud; fresh bounded resolution never silent expansion. |

These are genuine target-specific obligations, not an arbitrary sevenfold multiplication: the provenance and recovery proofs differ. Six columns also have different decision moments and evidence (scope proof, unavailability, ordering, append-only history, new authority). However **42 is not a complete orthogonal decision inventory**. Suspected versus proven-invalid cases are partly explicit outside the table (B043/B044 collusion), partly within composite oracles, and not a per-type branch matrix. No need to invent impossible combinations such as “proven fraud” merely from uncertain scope; the correction should enumerate applicable material cases with reasons, not blindly Cartesian-multiply labels.

### Candidate duplication and split objections

| Candidate objection | Assessment against actual evidence/behavior |
| --- | --- |
| B080 versus B175 | Confirmed duplication in MEOM-02: same unavailable authoritative registry, cached-positive prohibition, oracle, schemas, actors, dependencies and closure. Incident context not actually required by either variant. |
| B045 versus B080/B175; B046 versus B176 | Strong overlap. FA rows require explicit stale-use rejection and E11, while C1+C4 service rows require integrated closure. These differences need intentional shared-coverage reconciliation; not independently counted here as proven duplicates solely because O13 repeats. |
| B074 versus B176 | Key-specific current revocation and E08 custody binding distinguish key outage from general revocation service. Could share observations only with explicit premise/source comparisons; not assumed two different physical outages. |
| B049/B050 versus B051 | B049/B050 isolate signature versus non-key route; B051 is separation's genuine positive control. Its O03/O04 references must be interpreted route-conditionally, not as requiring both routes. EP's route annotation and source AUTH disjunction defend satisfiability. B051 does not represent a third AUTH technology. |
| B001 versus B116 | Candidate-controlled charter and executive appointment attack related legitimacy rules at dossier versus false-preapproval stages. Distinct asserted basis/evidence can justify both; signatures alone do not. |
| B035 versus B171 | Emergency lock restoration and ordinary withdrawn-state reset share no-resurrection, but mandate/post-act E10 versus revocation E11 context is materially different. |
| B204 versus B243 | Five-domain union and F1-alone global grant overlap heavily. B204 requires the wider U20–U25 matching-scope comparison; B243 targets F1 success alone. No independent finding without showing the distinct stage/scope assertions cannot be discriminated. |
| B066–B071 | Not over-splitting: order is an explicit source requirement; a final label hides a last-write-wins implementation. Each requires its own ordered trace. |
| B056–B058 | Not over-splitting: identity of bytes, fidelity of transformation, and missing qualifiers have different evidence and possible dispositions. |
| B059–B061 | Not under-splitting: common, positively independent and ambiguous causal origins preserve distinct results; ambiguity not duplicate proof. |
| B062–B065 | Mixed artifact adds interference coverage absent from isolated accurate/hallucinated/hostile tests. Same oracle is safe because it defines all relations and evidence is independently annotated. |
| B029/B030, B039/B040, B041/B042, B043/B044 | Correctly split demonstrated invalidity from missing authority or unresolved collusion. Blanket REJECTED would fail these distinctions. |
| B132–B140 | Organizational labels are not automatically disqualifying. Paid contractor uncertainty, legitimate dealer mandate and controlled outsourcing have different actual-control evidence/consequences; same-company ordinary acts permitted without internal independent approval. |
| B196 and B187 | Under-specified subcase inventory, not merely high-level wording: account/bike/epoch/config/version changes and distinct mutation races may pass differently. Full linked F4/F5 manifests remain explicitly required; no claim here that their current nonexistence is a new implementation defect. |

There is no defensible exact “unique semantic branch total” derived by subtracting all superficially similar rows. Only the structural total is exact. A counterexample to non-duplication suffices to refute 246 distinct semantics; a counterexample to completeness suffices to refute exhaustive coverage. Neither requires fabricating a final corrected count before source-first reconciliation.

### Oracle/evidence/closure integrity

DO-001–DO-010 cover stage, governance, two AUTH routes, defect/missing proof, mandate, humans, competence, recusal and custody. DO-011–DO-018 cover compromise scope, unknown enclosure, outage, denial, withdrawal, recovery, changes and replay. DO-019–DO-027 cover ordering, three origin relations, OEM derivatives, MFR, AI, physical scope and time. DO-028–DO-040 cover release, transfer, consumers, adequacy, collusion, bypass, reconciliation, N/A, plausible disputes, exact/numeric gates, role powers, lifecycle and emergency limits. Every group has actual consumers, not an unused catalog heading.

Safe oracle sharing requires distinguishable branch annotations and comparisons, not a different oracle number for every row. O19 is appropriate for six orders; O25 for four AI variants; O16 for seven recoveries whose subject proofs differ. O34 cannot itself supply an absent source decomposition. O18 includes corrupt/unlawful closure and display/replay distinctions, but catalog breadth does not create every missing F3 variant. Changing an expected relation after seeing results requires a new ID/revision and U15/U17 review; a new revision cannot relabel old failed observations as a pass. M §§13–15 and E14 preserve lineage/retest.

EP binds manifest/source/case/variant, immutable candidate and semantic digest, policy/procedure/oracle revisions, real protected actors, clocks, annotations, outcomes, missing artifacts and independent acceptance. E02 binds exact bytes/edition/regions/qualifiers/route; E13 distinguishes lawful values/semantics from hashes; E14 binds changed premises and withdrawn reliance. A common lawful source artifact may be consumed by several branches but must have explicit per-branch annotation/result/closure linkage. Evidence from candidate A cannot establish candidate B merely through a shared issuer or document name. F1 real-world proof and fixture behavior remain separate.

Closure is not a checkbox: C1 invokes F1.13/G4, all expected and no forbidden results, complete EP, matching-scope accepted dependencies and independent sign-off. C2–C5 add their respective accountable owners and independent domain conjunctions. CP requires same-revision policy reconciliation, not runtime PASS. It is consequently possible to evaluate these conditions later without inventing a person or implementation now. A branch whose scope is ambiguous cannot be independently closed merely because the closure template is defined.

### Dependency cycles and independence

T's dossier interdependence and M's DEP do not impose a final-operational-PASS cycle. B239/CP and B244/G7 distinguish policy-package review, explicit narrow authorization, evidence production and later integrated acceptance. F3 policy before acquisition and later F3 acceptance consuming F4 results are compatible. U17 is reviewed by non-author/non-implementer domain reviewers with distinct approvers; it is not resolved by this author's structural parsing. U19 requires separately accountable authorization and scope/stops, not a signature from U17 or an automatic consequence of CP.

The actual first institution, assessor legitimacy, lawful proofing method, conflict threshold, staffing, incident timing and retention policy remain O. SEP, E01/E05/E06/E07 and U01/U06/U07/U08 require external entitlement, competence and actual control proof rather than mutual signatures. This can be difficult or infeasible operationally, but no invented staffing substitute or permissive default is provided. NEGSEP waives waiting for a second emergency-negative signature only under a prior effective mandate; it does not waive later independent assessment/restoration or authorize the invoker to exonerate themselves.

## 8. Completeness and false-closure determination

| Direction | Result |
| --- | --- |
| SOURCE → BRANCH | All named universes have links, but material source subcases are missing or bundled. The R matrix and MEOM-01 are concrete counterexamples to exhaustive representation. |
| BRANCH → SOURCE | Every row has a source/case cell; sources resolve at document/family level. A meaningful exact subcase must still be demonstrated, especially broad handoffs. No invented runtime test is accepted merely from a source alias. |
| BRANCH → ORACLE | 246 rows reference defined design oracles. Broad catalog clauses cannot replace missing branch identity. |
| ORACLE → BRANCH | All 40 consumed. Consumption is not independent approval or full coverage of every conditional relation within an oracle. |
| BRANCH → EVIDENCE | All 246 inherit branch-specific EP and defined E schemas; actual observations are absent by design. Missing distinct variant annotations remain a design-reconciliation problem. |
| BRANCH → CLOSURE | All rows have defined CP/C1–C5 or explicit separate-global-decision conditions. None is satisfied by counting rows; missing mandatory source/evidence/dependency blocks acceptance. |

Attempted false closure from **completed rows, signed documents, named reviewers, hashes, registry integrity, one tabletop, security-only approval, empty author orphan register, earlier specification-level CLOSED findings, a long binder, negative-only controls, branch count or oracle count** fails M §§12–15,22 and B114–B125/B052/B240–B245. Those stops remain effective; they are the reason this review can identify manifest incompleteness without alleging an already permitted unsafe authority grant.

No finding says “implement the missing machinery now.” The corrections are documentary: discriminate and bind material acceptance branches, reconcile exact source subcases and distinguish semantic count from structural count. Existing U01–U25 choices, real issuers and protected humans, legal rights, F2 procedures, F4 infrastructure, F5 shipped consumers and later operational acceptance remain unresolved dependencies. Correcting this manifest would establish neither those facts nor permission to obtain them.

**Final conclusion:** 246 is an exact structural total containing substantial but incomplete semantic coverage, not an exhaustive, non-duplicative proof. Do not use this review, the earlier zero-finding reviews, or the preserved anti-closure requirements as manifest policy approval. The independent source inventory and exact-package acceptance remain open.

## 9. Final disposition — exactly fourteen fields

MANIFEST_REVIEW_STATUS: DOCUMENT_REVIEW

NEW_CRITICAL_FINDINGS: 0

NEW_BLOCKING_FINDINGS: 0

NEW_HIGH_FINDINGS: 1

NEW_MEDIUM_FINDINGS: 1

NEW_LOW_FINDINGS: 0

NORMATIVE_CORRECTIONS_REQUIRED: 2

MANIFEST_POLICY_APPROVED: NO

F1_POLICY_APPROVED: NO

F1_RUNTIME_VERIFIED: NO

F1_OPERATIONALLY_ACCEPTED: NO

F1_GLOBAL_CLOSURE: OPEN

IMPLEMENTATION_AUTHORIZED: NO

RUNTIME_VERIFICATION: NOT_EXECUTED