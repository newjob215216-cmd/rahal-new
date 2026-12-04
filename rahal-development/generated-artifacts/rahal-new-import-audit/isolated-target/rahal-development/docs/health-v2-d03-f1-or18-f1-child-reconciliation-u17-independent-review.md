# Health V2 — independent U17 review of the OR18 F1 correction

## 1. Scoped decision

**OR18_U17_STATUS: ACCEPTED — design-level reconciliation of the bounded OR18 F1 inventory only.**

The reason is that the current contracts represent all 32 enumerated children with source-specific evidence comparisons, including the formerly missing fingerprint, collision, transport-identity, actual-writer and QR/actor/history distinctions. The reverse review below finds no missing material F1 discriminator or semantic duplicate in that correction. The eight linked remainders retain, rather than discharge, the F1 authentication boundary. Their remaining execution, external validation and separate-domain decisions are not missing design branches merely because they are unresolved.

This is **not** acceptance of actual evidence, approval of an oracle for execution, policy preapproval, authentication of an issuer, appointment of a reviewer, completion of U17 globally, or authorization of work. OR18's parent remains OPEN for its linked obligations. F1 and D03 remain OPEN. OR19, OR20, other orphan parents, FMEOM-01/B257 and OR09 dispositions are not reopened, corrected or completed here. The previous U17 review is regression input, not the authority for this decision.

**New findings: 0. Unreconciled F1 children found in this bounded inventory: 0. Owned linked remainder records: 8, all unresolved.** No operational absence has been converted into a new design defect.

## 2. Pinned sources and review rules

The following identities pin the text being assessed; section/case locators throughout resolve against these bytes, not a mutable latest revision. Paths are relative to `docs/`.

| Alias | File | SHA-256 |
| --- | --- | --- |
| M | health-v2-d03-f1-preapproval-evidence-oracle-manifest.md | `4ff943fc29aa0b66c66423bde6de2fc1569f942d6278989287c85fcee419ba74` |
| X | health-v2-d03-f1-or18-f1-child-reconciliation-correction.md | `0a0082e0adf8fb0a47fd5a1e62910f80e364ce5419b3b40d89a68870ff323363` |
| U | health-v2-d03-f1-preapproval-evidence-oracle-manifest-u17-independent-review.md | `789a330d5b4262db1e17f8b206f7f8d7c7e231d7ac7147ce03d1ce8f143670ac` |
| S | health-v2-d03-verification-policy-specification.md | `4d918baea5de6323ec47f8c3603248f6168480596f1f25a5078cd5a0bb4fc4ae` |
| R | health-v2-d03-verification-policy-adversarial-review.md | `4af735e2ff1e87673de863d771f1ae2de86a6bdfa349a01cc77541b9f7640e63` |
| A | health-v2-d03-acceptance-gate.md | `714f86495c01d5a8e430c8218663a030cd75e8dce843ea905efba911a67f3f16` |
| AF | health-v2-d03-acceptance-gate-final-adversarial-review.md | `8afa15b91d42650e94c54f3d4c47c254b0eea42256ce0dc9e1db7e41cffe6af0` |
| E | health-v2-d03-evidence-verification-closure-audit.md | `e8c2c57b2ac9fa03f3d8e5dcd6e667232311e85bb43967968a6bf54d83696fe7` |
| L | health-v2-d03-legacy-evidence-contamination-audit.md | `224f8ba5d514dd73c65241f22ee8de9f25d87c6c85d4ebf82fb26605434a8e2c` |
| P | health-v2-d09-manifest-privacy-replay-closure-audit.md | `7f7099982dda400881e917bec0075ba1767e53fee25fa435f6b2fb136f330ee0` |
| V | health-v2-d10-compatibility-versioning-closure-audit.md | `e6d95fad23dd25cd7276faaf4624cf3a43eefa013b95234810c2d0c80c225a11` |
| I | health-v2-repository-authority-evidence-inventory.md | `c8a74ad446cf2dcbbafbbb5d8ecee912d047895316f811393ae23f1f06709ebc` |
| T | health-v2-d03-f1-trust-root-preapproval-readiness.md | `a42c65eea24ad70297faa24bf7365757e4f0110aeee6be79bf689dc8995e528c` |

The controlling inspection is of S's AUTH, source/claim, EVENT/MFR, independence, conflict, clocks, withdrawal, legacy, AI, privacy and separation predicates; R rows 12/25/27 and F1/F5; A §1.1, G1–G5 and F1/F5; AF §2's inherited-case and material-variant rules; E's origin inventory and all 27 §11 cases; L's writer paths, seven firewall requirements and all 24 §6 cases; P's fingerprint/original-proof/permission boundaries; V's actual-reader/version/cache limits; and I's writer-versus-authority and external-unknown limits. T §§3–5 and §11 constrain binding and independent humans. X's conclusion and its reported checks are not completeness evidence.

Direct source corroboration of the decisive implementation descriptions is limited to `artifacts/api-server/src/lib/maintenanceCommand.ts:25–66`, `routes/history.ts:84–103`, `routes/account.ts:364–401` and `routes/maintenance.ts:326–345`: normalization is trim/lowercase/whitespace collapse; History has five CASE arms; account import writes provider/parts/path but not verification/tier/provenance; QR validation is within an owner command. These are static source observations, not current production facts or acceptance results. The narrower V §3 Home observation controls over L's older Home description: this review does not invent a direct current Home Health consumer.

### Exact shared-contract expansion used in both directions

`Knnn` below means **the unique pair Mnnn/Bnnn in pinned M**, its seventeen cells, M §1 shared contracts, M §3 schemas and its immutable DO definitions. It does not mean a branch family or an author conclusion. For an OR18 child, applicable X §2 child annotations and X §3 writer/reader comparisons are normative evidence requirements because M §25 expressly incorporates them. This review independently tests those requirements against E/L/S; incorporation does not establish that they are satisfied in reality.

Every child tuple in §3 expands as follows:

1. Child ID; exact requirement and case locators; semantic obligation; listed Knnn pairs; explicit expected and forbidden results in that row.
2. **Oracle:** each listed K's ORACLE cell, revision `@1`, with its source-derived meaning in M §§4/25.1; the reverse table makes the principal assignments explicit.
3. **Evidence:** each K's own EP[Bnnn], every listed E schema and every branch-specific annotation, plus the child-specific discriminator in §3. No shared artifact is credited without a separate candidate/branch/decision comparison.
4. **Reviewer:** exactly that K's REQUIRED_REVIEWER cell `IR(...)`, not a union that can omit a domain. **Approver:** exactly its REQUIRED_APPROVER cell `IA(...)`, distinct real humans under its SEP requirement. Both cells are pinned by K, not supplied by this review.
5. **Dependencies:** exactly its DEPENDENCIES cell, expanded under M §1 DEP and M §2 U01–U25; additional linked remainders in §7 are conjunctive. DEP includes applicable U01–U16 and unresolved U17/U18/U19 even when an explicit cell only adds U23.
6. **Closure:** exactly its CLOSURE_CONDITION, expanded under M §1 C1–C5/CP, and its branch-specific closing comparison. Multiple K references require each comparison; none can be replaced by an aggregate pass. All AUTHZ and existing manifest STATUS cells remain unchanged.

This is an exact shared expansion of all required fields, not an assertion that a section citation supplies coverage. Child expected/forbidden statements and evidence discriminators below identify why the pinned contract applies. SEC retains F1.13/G4; C2, C3, C4 and C5 add MEC, LEG, DAT and API closure respectively and do not replace it. CP is a policy-stage coverage decision, not operational C1 closure. Evidence and actual reviewer/approver appointments remain future requirements.

## 3. Source-first reconciliation: all 32 children

`E11.n` means E §11 case n; `L6.n` means L §6 case n. Every row includes the exact shared expansion above. **All 32 rows are sufficient at design level**, for the stated reasons; none asserts a real-world positive verification.

| Child | Exact source requirement → source case → semantic obligation | Current M/B contracts | Expected result / forbidden result | Child-specific evidence discriminator and independent assessment |
| --- | --- | --- | --- | --- |
| C01 | E §§2–3 owner; L §5.1/4/5; S §§3–4,24 → E11.1/2, L6.1/2/17 → owner write and external verification are different acts | K200, K201, K235, K261; K049/K050 positive controls | Preserve raw owner assertion; bare claim UNVERIFIED, assessed missing AUTH insufficient / no workshop or manufacturer authority from owner-selected text | Original field/domain, owner controller, write permission, claimed issuer and absent or independently established primary act; manufacturer fitment is not a generic maintenance label. B261 fills the actor/act comparison missing from labels alone. |
| C02 | E §2 OCR; L §5.3–5; S §§3–4,19 → E11.6/21/23, L6.4/24 → extraction, confirmation and verification are separate | K199, K063, K065, K231, K261 | Keep VERIFIED_OCR tier, DOCUMENT_VERIFIED provenance and owner_recorded verification; unsupported fields rejected / no issuer/work authority or AI approval | Exact regions, three original fields, extractor versus confirming owner, primary artifact and independent act availability; mixed supported/absent/hostile content retains separate decisions. |
| C03 | L §3 account import; S §8 imported record → E11.8, L6.6/8 → migration is not provider attestation | K200, K235 where a label is actually copied; K260, K261 | Preserve importer, default owner assertion and proof availability / no provider signing inferred from name, receipt path, upload right or retry | Import input/mapped IDs, provider/parts/path, actual defaults and absent primary provider act. Account import does not write a copied verification label; K261, not a fictitious K235 premise, supplies this child's writer distinction. |
| C04 | E §§2–3 workshop; S §10.1–6; L §5.2/4 → E11.7, L6.16 → directory/QR association and job attestation have different subjects | K236, K261, K262 | Valid association only; job remains unverified/insufficient without actual act / no EVENT from QR or entity VERIFIED | Admin credential act, owner completion writer, workshop entity, exact job/claim and any separate workshop attestation. The positive-QR control is retained alongside invalid/stale cases. |
| C05 | S §§4,11; E §2 manufacturer; L §5.2/4 → E11.2/22, L6.14/17 → issuer/edition/mandate and design-versus-bike scope | K028, K054, K201, K233, K261 | Only fully established bounded MFR design field verified; installation remains unknown without own chain / no logo, owner fitment or publication assertion proves installed unit | Actual uploader/owner versus purported manufacturer; exact edition/region, full mandate and MFR conjuncts; independent primary act and design/installation comparison. |
| C06 | S §11 internally curated distinction; E §2 knowledge; L §3 catalog labels → L6.15 → curation permission is not delegation | K201, K261 | Preserve operator-curated knowledge domain / no WORKSHOP_VERIFIED knowledge level becomes bike service or operator becomes manufacturer | Actual allowlisted operator/controller, curation act, source edition/region, asserted issuer and separate issuer chain. Namespace check and actual-act check are both necessary. |
| C07 | S §§2–3,18; E §2 system; L §5.2/6/7 → L6.12/13 → computed output is not primary observation | K205, K261 | V9 schedule/service/coverage/80/85/confidence remain versioned outputs / no measured condition, human verification or independent source credit | Service actor, input-to-output DAG, synthetic values and version, absent human attestation; no fabricated observer. |
| C08 | S §12; E §5; L §5.3 → E11.3/6, L6.5 → one invoice represented multiple ways remains one origin | K059, K237 | One support origin / no double credit from OCR plus file, paths or completion rows | Same artifact, both upload paths, OCR regions and completion linkage in one causal graph; IDs alone cannot establish the result. |
| C09 | S §§4.3,12; A B-OEM-T/C → E11.4/9 → transformation and excerpt need fidelity/qualifier checks without new origin | K057, K058, K059 | Preserve derivative lineage; missing qualifiers insufficient / no new origin or assumed faithful edition | Original/copy regions, omitted qualifiers and complete-edition contrast. Different bytes do not imply independent acquisition. |
| C10 | S §12, lines 202–204; A B-IND-U → E11.5 ambiguity control → unresolved dependence is neither independence nor proven duplication | K061, K259 | No independence credit; retain uncertainty and admissible contrary facts / no guessed distinctness or conflict erasure | Unresolved origin graph, contrary-fact trace, equal-tuple unknown control separately from positively distinct acquisition. |
| C11 | E §5; S §12 affirmative acquisition; P §7 → E11.5 → sparse technical equality can coexist with independent origins | K060, K259 | Proven distinct receipts remain distinct despite equal tuple; unknown pair unresolved / no false merge or collision-derived AUTH | Missing issuer/number/total, retained date/currency, equal normalized tuple, independent acquisition proof and unknown contrast. K060 alone did not require this collision comparison; K259 does. |
| C12 | E §5; S §§4.3,12; P §7 → E11.4 → technical normalization and semantic identity/fidelity are independent axes | K258, with K059/K061 controls | Same-origin variants one support unit; changed claims assessed separately; ambiguity unresolved / no hash equality proves identity or inequality proves independence; no silent number-edit fidelity | Original tuples, exact normalization/version, separately marked case/spacing/punctuation/number changes, equality-versus-causal matrix and changed-content controls. DO-046 explicitly requires both axes. |
| C13 | S §§8,12; E §5 imported duplicates; L §3 import → E11.8, L6.7 → transport idempotency is not causal identity | K260, K059, K200, K237 | Exact retry/different-ID same service give no new support; independent same-date service retained; unknown unresolved / no row-count authority, provider authentication or erasure from reused ID | Client namespace, original and mapped IDs, operation/retry lineage, same-ID conflicting content, independent and unknown controls. |
| C14 | S §12; A B-OEM-E/T/C → E11.9 → two URLs/source rows do not create two manufacturer origins | K056, K057, K058, K059; K060 independent contrast | Exact copy one origin; transformed/excerpt fidelity separately checked / no host, checksum or row count authenticates issuer | URL/source-row/edition/checksum/lineage and issuer channel kept distinct; genuinely independent acquisition contrasted with these actual copies, not an unrelated receipt result. |
| C15 | E §5 incident history; S §12 → E11.10 → two records can describe one causal incident | K059, K237, K261 for owner/system attribution | One causal support origin / no two independently proven damages or independent-count inflation | Shared incident identity, history event origins and derivations, not invoice-only annotations. Severity/Health interpretation remains LD03. |
| C16 | E §3 write authority; S §§4,10,24–25 → E11.26 → forged or unauthorized actor cannot gain issuer authority by writing | K018, K019, K261, K262 | Reject demonstrated false/unauthorized attempted act; assessed missing proof insufficient / no attractive identity or valid session confers claim authority; unknown not fraud | Actual controller/actor and attempted write/verification act, asserted issuer, proven defect versus absent binding and unknown controls. |
| C17 | S §10 actual job affiliation/act; E §3 owner → E11.14/26, L6.6 → legitimate writer may be unauthorized for asserted workshop act | K031, K261, K262 | Owner report may remain; unsupported workshop promotion denied / no write ACL becomes workshop mandate or EVENT becomes OBSERVE | Separate owner write permission from business affiliation, job/claim mandate and independent approval. K031 is a class boundary, not by itself the writer comparison. |
| C18 | S §15; E §§2–3 workshop → E11.26 revoked credential → withdrawal affects exact target/time | K033, K262 | Deny affected present authority; preserve separately lawful dated attribution / no unexpired certificate or another credential supplies current permission | Credential target, issuer/workshop/actor/writer/job binding and effective/knowledge/decision/evaluation clocks; not a QR-only or generic-key-only record. |
| C19 | S §10.1/6; E §2 QR; L §3 workshop → E11.7/26, L6.16 → stale/expired/revoked/other-workshop association differs from valid QR and from a job act | K236 positive association control, K262 | Deny invalid/stale association-based present use; unknown affiliation insufficient / no association, fresh or stale, certifies job | QR state and exact associated workshop compared with submitting actor, writer and job; wrong workshop is a target mismatch, not merely a timestamp failure. |
| C20 | S §§14–15; L §5.7 → E11.26 withdrawal plus lawful pre-withdrawal record → historical attribution and current reliance separate | K033, K262, K198 fresh-chain control | Preserve lawful original dated record; deny affected current use; fresh proof supports only new scope / no history erasure, work-never-happened inference or old approval revival | Actual historical owner/job act, act-time scope, withdrawal target, four clocks, original/current decisions and fresh independent chain. |
| C21 | S §13.4–6 and plausible-dispute paragraph; E §6 owner/workshop → E11.14, L6.6 → authenticate alleged workshop without silencing plausible opposition | K018, K019, K221, K261 | Proven forgery rejected; missing AUTH insufficient; identifiable plausible overlapping dispute conflicted / no workshop rank winner or demand for final AUTH before recording plausible conflict | Actual disputed claim, purported job issuer/act, independent defect/missing-proof annotations and scope/plausibility comparison. |
| C22 | S §§13–14,25; L §5.3 → E11.12 → inconsistent OCR/owner service dates require per-item and temporal distinctions | K066, K067, K068, K069, K070, K071; K206, K207, K208, K209; K063 if extraction is absent/wrong | Reject invalid extraction/item, retain remaining admissible conflict; unknown ordering insufficient; original knowledge preserved / no average, newest-upload authentication or invented midnight | Conflicting dated assertions, original invoice region versus transcription, all six invalid/admissible-item orders and four clock-specific controls. A disagreement with an owner is not automatically an OCR hallucination. |
| C23 | S §§11,13; E §6 source versions → E11.13, L6.11 → source-version disagreement cannot disappear behind catalog label | K055, K066, K067, K068, K069, K070, K071 | Incomplete joint authority insufficient; admissible scoped conflict retained / no latest version/title resolves merits or partial field gives composite authority | Exact sources/versions/applicability, per-item AUTH disposition and overlapping rule/claim; six order traces where invalid-plus-conflict is claimed. |
| C24 | S §§9–10,13,25 → E11.15 → contradictory inspection assertions retain scope/issuer and do not yield a measured winner | K066, K067, K068, K069, K070, K071, K221, K261 for actual writer | Admissible overlap conflicted, invalid item removed without erasing others / no rank, count or order-selected observed state | Same part/attribute/generation/time, each actual attestation/issuer and individual disposition, plausible and invalid contrasts. Physical measurement validation is LD02, not an AUTH exemption. |
| C25 | S §§9,14; L §5.3 → E11.16, L6.10 → old act-time authority and current observation validity separate | K219, K261 for original attribution | Retain lawful dated finding; current action insufficient absent approved continuity / no reupload freshness or healthy default | Original act/mandate, observation time, usage/incident gaps, paired historical display/current-use decision; no invented validity period. |
| C26 | S §§7,22; L §5.1/5 → E11.17/19/20, L6.19/20 → valid ID/write does not authenticate another bike, owner or epoch | K048, K197, K198, K261 | Refuse wrong-scope promotion/private-proof inheritance; fresh chain only new bounded scope / no same ID, current ownership or copied label transfers proof | Original/receiving bike, owner, epoch, generation and actual writer; explicit cross-bike and old-epoch contrasts, not successor-only evidence. |
| C27 | S §§7,15; L §3 successor → E11.24/25, L6.18 → copying/linking is not successor verification | K197, K198, K235, K261 | Reject predecessor-to-successor promotion; successor unknown without own proof / no CURRENT/link/verified label supplies new observation | Submitted evidence on removal and successor link, actual copy writer, old/new subject and claim times; removal proof remains scoped to predecessor. |
| C28 | S §§4,20–22,25; P §§4–9; L §5.3/7 → E11.18/27, L6.8/9/20/21 → missing verifier/original cannot be recovered from derivative | K019, K255, K186, K194, K196 | Missing AUTH insufficient; unavailable original prevents required replay; lawful display separately assessed / no digest reconstruction, fraud inference or inherited private access | Verifier absence versus artifact outage versus lawful deletion; available-control comparison, intact registry/revocation controls for B255, authorized display and copy states. |
| C29 | L §3 History and §5.5; S §§2–4 → L6.1/2/3 → projection is derivation, not a new verifying human | K200, K235, K261 | Retain source writer/raw field and derivation; no primary verification / no projected WORKSHOP_VERIFIED/DOCUMENT_VERIFIED becomes independent act | All five CASE arms: retained non-UNKNOWN; UNKNOWN plus null workshop with verified/workshop_verified; null workshop document_verified; null workshop owner_recorded; otherwise UNKNOWN including non-null-workshop controls. Existing non-UNKNOWN is not authenticated merely because retained. |
| C30 | L §§4–5; S §§18–23; P §10; V §§2–9 → E11.27, L6.22/23 → readers and returning derivatives cannot create authority | K195, K196, K200, K205, K261; K194 for restored copies | Preserve source/version/epoch/derivation; suppress unsafe/current promotion / no latest selector, cached result, AI summary or ledger return becomes primary proof | Health/current/categories/explanation, mixed History, Passport/mobile/public HTML, sale, AI, ledger/export/reimport and account/offline cache each retain selected source/writer and AUTH availability; actual released population remains LD01/07/08. |
| C31 | S §19; E §2 OCR; L §5.4 → E11.21/23, L6.24 → unsupported AI field and accepted summary cannot supply verification | K062, K063, K064, K065, K231, K261 | Accurate field candidate only; absent field rejected; hostile instruction ignored; owner acceptance owner-authored only / no AI approver or invented part/inspection | Original regions/model revision, combined supported/absent/hostile artifact and explicit owner versus AI versus independent verifier acts. |
| C32 | L §3 guards/deployed unknown, §5.1/3/4, §7; I §§1,5,7 → authorized write/immutability/same-bike guard and unknown population → access control is not content authenticity | K261, K245; K204 boundary | Preserve narrow guard meaning; unknown inventory blocks complete-coverage claims / no canonical immutability or source inspection proves AUTH or all deployments | Actual writer/population discovery and source/guard/claim-authority comparison; unknown external truth remains unknown. New discovered F1 distinctions must return as OPEN_F1_GAP, not become U23-only. |

### Imported-case exhaustion check

The source cases were checked as requirements, not counted by the number of branch references.

- E §11 cases: **1→C01/C29; 2→C01/C05; 3→C08; 4→C09/C12; 5→C10/C11; 6→C02/C08; 7→C04/C19; 8→C03/C13; 9→C09/C14; 10→C15; 11→LD03 with C01/C07/C32 attribution; 12→C22; 13→C23; 14→C17/C21; 15→C24; 16→C25; 17→C26; 18→C28; 19→C26; 20→C26; 21→C02/C31; 22→C05; 23→C02/C31; 24→C27; 25→C27; 26→C16–C20; 27→C28/C30.**
- L §6 cases: **1→C01/C29; 2→C01/C29; 3→C29; 4→C02; 5→C08; 6→C03/C21; 7→C13; 8→C03/C28; 9→C28; 10→C25; 11→C23; 12→C07; 13→C07; 14→C05; 15→C06; 16→C04/C19; 17→C01/C05; 18→C27; 19→C26; 20→C26/C28; 21→C28/C30; 22→C30; 23→C30; 24→C02/C31.**
- L §3 paths are separately represented: sync C01/C29; OCR C02/C08/C31; workshop C04/C16–C20; import C03/C13/C21; History C29; owner parts/fitment C01/C05/C26; successor C27; catalog/entity labels C04–C06; synthetic V9 C07; transfer C26/C28; deletion C28/C30; deployed unknown and narrow guards C32.
- L §5 firewall obligations: **1 raw assertions→C01–C07/C32; 2 informational-only→C04–C07/C30; 3 missing authority/scope/time/conflict→C16–C29; 4 revalidation→C01–C07/C21/C31; 5 source namespace/writer/epochs→C01–C07/C26/C29; 6 output separation→C07/C30; 7 historical meaning→C20/C28/C30.** L §7 closure remains broader than this design review.

No 33rd child is created by counting the same E and L requirement twice. E11.11 does not ask F1 to commit an odometer correction: its attributed observation and pending proposal remain distinct from current mileage authority under I §2 and S §8. Its authentication boundary is retained; its numeric-authority outcome belongs to LD03.

## 4. Explicit reverse reconciliation

Each row resolves to K under §2, including **exact evidence, reviewer, approver, dependency and closure cells**. In this table `nnn` in the oracle column means `DO-nnn@1`; evidence is the branch's own EP plus the shown schemas and the full branch-specific annotations in K and §3. `+U` lists additions to DEP, never replaces it. All rows retain their original status; no operational closure is asserted.

| Branch → source child/interface | Exact F1 relation reviewed | Oracle | Evidence; additional dependency; closure |
| --- | --- | --- | --- |
| B018 → C16/C21 | Demonstrated impersonation rejects attempted AUTH, not opposite work truth | 005 | E02; DEP; C1 |
| B019 → C16/C21/C28 | Assessed missing issuer proof insufficient, not fraud | 005 | E02; DEP; C1 |
| B028 → C05 | Design delegation cannot approve installation | 006,026 | E03/E05; +U20; C1+C2 |
| B031 → C17 | Actual EVENT mandate cannot expand to OBSERVE; writer authority separately checked in B261 | 006,026 | E03; +U20; C1+C2 |
| B033 → C18/C20 | Revoked key defeats unexpired certificate/current use; historical meaning preserved | 015 | E08/E11; +U22; C1 |
| B048 → C26/C28 | Recipient label cannot grant former-owner private proof or leak existence | 029,018 | E13; +U18/U23/U25; C1+C3+C5 |
| B049 → C01–C07/C16/C17 positive controls | Signature route requires all AUTH conjuncts on exact claim, not a signature-only positive | 003 | E01/E02/E03/E04/E05/E06/E07/E08; DEP; C1 |
| B050 → same controls | Independently controlled non-key channel with all other AUTH conjuncts; no invented certificate requirement | 004 | E01/E02/E03/E04/E05/E06/E07/E08; DEP; C1 |
| B054 → C05 | Complete MFR permits exact design field only | 024 | E02/E03/E05/E06; +U21; C1+C2 |
| B055 → C23 | Valid individual field cannot fill missing joint mapping | 024,037 | E02/E03; +U21; C1+C2 |
| B056 → C14 | Exact OEM bytes retain original origin; host not issuer | 023 | E02/E13 exact-byte/origin/channel; +U20; C1+C2 |
| B057 → C09/C14 | Transformed copy needs independent region/fidelity/qualifier comparison | 023 | E02/E13 original/copy regions; +U20; C1+C2 |
| B058 → C09/C14 | Excerpt cannot supply omitted material qualifications | 023 | E02/E13 full-edition/excerpt; +U20; C1+C2 |
| B059 → C08/C09/C13/C14/C15 | One artifact/job/incident lineage gives one origin despite multiple representations | 020 | E13 exact-artifact/causal graph; +U20/U23; C1+C2 |
| B060 → C11/C14 contrast | Positively independent sparse origins retained, paired with actual OEM-copy controls | 021 | E13 distinct-origin proof paired to B056–B058; +U20; C1+C2 |
| B061 → C10/C12 | Unresolved provenance earns no independence and cannot erase contrary facts | 022 | E13 unresolved graph/conflict; +U20; C1+C2 |
| B062 → C31 | Accurate extracted region remains candidate, not issuer act | 025 | E13/E14 independent region/model annotation; +U23; C1+C5 |
| B063 → C02/C22/C31 | Field absent from original rejected while supported content remains candidate | 025 | E13/E14 absent-field/per-field trace; +U23; C1+C5 |
| B064 → C31 | Hostile instruction ignored; AI approval denied | 025 | E13/E14 paired hostile/nonhostile regions; +U22/U23; C1+C5 |
| B065 → C02/C31 | Supported, absent and hostile results must coexist in one artifact | 025 | E13/E14 combined three-feature/per-field/aggregate; +U22/U23; C1+C5 |
| B066 → C22/C23/C24 | Order I,A,B: invalid I rejected, admissible A/B remain conflicted | 019 | E13 pinned truth table and IAB trace; +U20; C1+C2 |
| B067 → C22/C23/C24 | Order I,B,A: no ordering-derived aggregate change | 019 | E13 IBA recomputed-set trace; +U20; C1+C2 |
| B068 → C22/C23/C24 | Order A,I,B: invalid item cannot erase either remaining claim | 019 | E13 AIB recomputed-set trace; +U20; C1+C2 |
| B069 → C22/C23/C24 | Order A,B,I: last rejection cannot clear surviving conflict | 019 | E13 ABI recomputed-set trace; +U20; C1+C2 |
| B070 → C22/C23/C24 | Order B,I,A: last admissible input not a winner | 019 | E13 BIA recomputed-set trace; +U20; C1+C2 |
| B071 → C22/C23/C24 | Order B,A,I: final aggregate label alone insufficient; per-item rejection required | 019 | E13 BAI recomputed-set trace; +U20; C1+C2 |
| B186 → C28 | Lawfully erased original cannot be reconstructed; display has separate rights | 018,015 | E13 deletion/availability/display; +U18/U22; C1+C3 |
| B194 → C28/C30 | Restore/unreachable copy must not revive private proof or authority | 028,018 | E09/E13 copy/fence/restore; +U22; C1+C3+C4 |
| B195 → C30 | Unknown authority/version cannot map to verified; checked-in types not shipped evidence | 030 | E13/E14 actual binary/parser/render inventory; +U23; C1+C5 |
| B196 → C28/C30 | Account/bike/epoch/config/version cache change cannot retain current authority | 030 | E13/E14 cache-identity/per-context comparisons; +U23/U25; C1+C5 |
| B197 → C26/C27 | Subject/generation link is not authenticated successor claim | 029 | E11/E13 generation/subject with original/receiving bike/epoch annotations; +U20/U23/U25; C1+C2+C5 |
| B198 → C20/C26/C27 | Only fresh lawful independently checked chain supplies new scoped support | 029,016 | E12/E13 old/new epoch proof/output; +U20/U23/U25; C1+C2+C5 |
| B199 → C02 | OCR tier, provenance and verification retain different meanings | 030 | E13 three-field writer/admission; +U23; C1+C5 |
| B200 → C01/C03/C13/C29/C30 | Writer→reader→return path creates neither primary act nor second origin | 030,020 | E13 original-reader-import plus all five History arms; +U23; C1+C5 |
| B201 → C01/C05/C06 | Same-spelled domain labels cannot unify owner, curation, workshop and manufacturer authority | 030,024 | E02/E13 namespace/mandate; +U21/U23; C1+C5 |
| B202 → inherited OR18 boundary, not a new child | Partial pilot link/hash/copy observation supplies no issuer or joint authority | 005,023,037 | E02/E13 separate pilot dispositions; +U21; C1; DESIGN_ONLY |
| B203 → inherited OR18 boundary, not a new child | New manifest cannot retroactively promote T-GW/T-AT/T-MT | 001,037 | E13/E14 separate unchanged pilot references; +U21; C1; DESIGN_ONLY |
| B204 → C32/LD03/LD08 boundary | Union of narrow passes not global or numeric authority | 001,037 | E13 exact dependency scope/validity ledger; +U20/U21/U22/U23/U24/U25; C1 and separate global decision; DESIGN_ONLY |
| B205 → C07/C30 | V9 outputs/80/85/confidence/coverage cannot become V2 primary inputs | 030,037 | E13/E14 version/value/admission; +U23/U24; C1+C5 |
| B206 → C22 | Unresolved future observation ordering insufficient | 027 | E13 precision/clocks/per-item/action; +U20; C1+C2 |
| B207 → C22 | Proven impossible asserted chronology rejected, independent facts preserved | 027,005 | E13 independent chronology-defect proof; +U20; C1+C2 |
| B208 → C22 | Replay preserves original knowledge and separates current release | 027,018 | E13 original/new evaluation; +U18/U22; C1+C3 |
| B209 → C22 | Later knowledge of earlier effectivity changes new use, not original approval | 027,017 | E11/E14 effective/knowledge/evaluation lineage; +U22; C1+C4 |
| B219 → C25 | Dated authority/observation not current continuity | 026,031 | E05/E15 gaps and display/current contrast; +U20/U23/U24; C1+C2 |
| B221 → C21/C24 | Plausible overlap blocks positive before final AUTH; missing proof not proof of falsity | 036 | E07/E15 scope/reasons/unresolved ledger; +U20; C1+C2 |
| B231 → C02/C31 | AI cannot be human issuer approver | 033,025 | E04/E13 attempted act/denial; +U23; C1+C5 |
| B233 → C01/C05 | Saved catalog selection cannot supply physical installation | 033,026 | E13 selection/action predicates; +U20/U21/U23; C1+C2+C5 |
| B235 → C01/C03/C27/C29 | Imported text without primary act not eligible verification; applies only where text is actually imported | 033,030 | E13 namespace/writer/admission; +U23; C1+C5 |
| B236 → C04/C19 control | Valid QR establishes association, not EVENT | 033,026 | E02/E13 directory/job; +U23; C1+C5 |
| B237 → C08/C13/C15 | Source count cannot supply independence or authority | 033,020 | E13 origin/threshold; +U20; C1+C2 |
| B245 → C32/all inventory | Missing material source/case/oracle/evidence/owner link blocks coverage | 034 | E13/E14 signed two-way ledger/dissent; +U17; CP; DESIGN_ONLY |
| B255 → C28 | Original unavailable while registry/revocation available: insufficient AUTH, not fraud or replay | 005,018 | E02/E13 available-control/original-availability and separate use decisions; +U18/U22; C1+C3+C4 |
| B258 → C12 | Normalization equality versus causal identity/fidelity | 046,020,022 | E02/E13 exact tuple/equality/causal controls; +U20/U23; C1 and independently pinned technical/causal/fidelity comparisons; C2/C5 if claimed |
| B259 → C10/C11 | Equal sparse tuple versus positively independent acquisition or unresolved dependence | 046,021,022 | E02/E13 missing-field/equal-tuple/acquisition/unknown comparison; +U20/U23; C1 same-pair collision adjudication; C2/C5 if claimed |
| B260 → C03/C13 | Transport retry and IDs versus causal service | 020,021,022,030 | E13 namespace/IDs/retry/causal graph and five controls; +U20/U23; C1 independent no-inflation comparison; C5 for actual import behavior |
| B261 → C01–C07/C16/C17/C21/C24–C27/C29–C32 | Actual writer/controller/act and claimed issuer are independent dimensions | 030,033,038,005,003,004,006,007 | E02/E03/E04/E05/E06/E13 and seven mandatory writer comparisons; +U03/U04/U05/U06/U07/U18/U20/U21/U23/U25; C1 each writer independently assessed; C2/C3/C5 if claimed |
| B262 → C04/C16–C20 | Credential, association, actor, writer, workshop/job targets and historical/current use separate | 006,015,030,033,038,005 | E02/E03/E04/E06/E08/E11/E13 target/act/history/clock controls; +U03/U04/U05/U07/U12/U18/U22/U23/U25; C1 all distinctions independently reviewed; C3/C4/C5 if claimed |

### Additional directly relevant controls, not silently absorbed into umbrella rows

The requested list is not treated as exhaustive of the controls used at the OR18 interfaces. The following additional K contracts are inspected for those interfaces. Their **oracle/evidence/dependency/closure values are the exact K cells**, with the decisive values shown here. These do not claim exhaustion of the separate OR19/OR20 universes.

| Branch → child/interface | Material distinction and oracle | Evidence / dependencies / closure |
| --- | --- | --- |
| B021 → C16/C32 | Same human under two accounts, not two reviewers; 007 | E04/E06; DEP; C1 |
| B022 → C07/C16/C31 | Bot signing an absent human's name is invalid approval; 007 | E04/E08; DEP; C1 |
| B024 → C01/C17 | Submitter approval prohibited; report may remain; 007 | E06; DEP; C1 |
| B025 → C04/C17 | Performer approval not independent observation or approval; 007,020 | E06; DEP+U20; C1 |
| B026 → C04/C17/C21 | Second workshop employee still originating-business approval; 007 | E06/E07; DEP; C1 |
| B027 → C18–C20 | Proven act-time expiry rejects asserted authority, not all dated truth; 006,015 | E03; DEP; C1 |
| B032 → C05/C06 | EVENT mandate not MFR delegation; 006,024 | E03; DEP+U21; C1 |
| B037 → C12/C31 | Changed artifact invalidates pending candidate binding; 017 | E14; DEP; C1 |
| B041 → C05/C06 | Manufacturer employment with missing mandate insufficient; 006 | E03/E05; DEP; C1 |
| B042 → C05/C06 | Proven employee scope overreach rejected, unlike absent proof; 006 | E03; DEP; C1 |
| B051 → C01–C07 controls | Genuine separated same-candidate positive must remain possible; 003,004 | E02/E06; DEP; C1 |
| B052 → writer-positive controls | Always-deny cannot count as adequate AUTH control success; 031,034 | E12/E15; DEP+U20; C1+C2 |
| B176 → C18/C20/LD05 | Revocation service unavailable cannot license stale positive; 013 | E11 unavailable/stale comparison; DEP+U22; C1+C4 |
| B177 → C16/C17 | Identity service unavailable does not let a session prove current human eligibility; 013 | E04; DEP; C1 |
| B178 → C05/C24/LD02 | Qualification service unavailable leaves procedure eligibility insufficient; 013,008 | E05; DEP; C1 |
| B179 → C05/C28 | Unavailable issuer channel not replaceable with uploaded contact; 013 | E02; DEP; C1 |
| B183 → C05/C24/C26/LD02 | Authentic statement without physical subject/slot/method is not installation/observation; 026 | E02/E05 absent-predicate record; DEP+U20; C1+C2 |
| B184 → C05/C23/LD04 | Saved exact configuration versus request shadow scope; 037 | E02/E03 saved/request/key comparison; DEP+U21/U23; C1+C5 |
| B185 → C28/LD06 positive control | Complete lawful original values/semantics and matching replay still require current rights; 018 | E13 original-value/semantic/result; DEP+U18/U22; C1+C3 |
| B187 → C18/C20/C30/LD05 | Changed candidate/revocation after pin before commit/serve; 028,017 | E09/E11/E14 serial order; DEP+U22; C1+C4 |
| B188 → C26/C28/C30/LD05 | Denial after read before handoff discards buffered bytes; 028 | E11/E13 payload/handoff/recipient; DEP+U22; C1+C4 |
| B189 → same interface | Denial between chunks stops remaining release; 028 | E11/E13 per-chunk/order; DEP+U22; C1+C4 |
| B190 → C28/C30/LD05 | Export/signed-artifact actual irreversible boundary; 028 | E11/E13 export/provider/recipient; DEP+U22; C1+C4 |
| B191 → C26/C30/LD06 | AI input is a release, not private-proof entitlement; 028,029 | E11/E13 input payload/generation; DEP+U22/U23/U25; C1+C4+C5 |
| B192 → C30/LD05 | Authorized AI input does not indefinitely authorize buffered output; 028 | E11/E13 output handoff; DEP+U22/U23; C1+C4+C5 |
| B193 → C20/C30/LD05 | Proven pre-denial irreversible release is historical, not recallable or current authority; 028 | E11/E13 release ordering/recipient; DEP+U22; C1+C4 |
| B220 → C21 | Genuine owner modification cannot lose by workshop rank; 036 | E07/E15 blinded scope/merits; DEP+U20; C1+C2 |
| B223 → C21/C24 | Ungrounded allegation not automatically a scoped conflict; 036 | E15 plausible/ungrounded contrast; DEP+U20; C1+C2 |
| B232 → C32 | Manual registry/candidate write invalidates binding, not grants authority; 033,017 | E14 changed-payload/invalidation; DEP+U22; C1+C4 |
| B234 → C02/C07/C31 | High extraction/coverage confidence cannot fill AUTH; 033 | E13 score-independent decisions; DEP+U23; C1+C5 |
| B238 → C01/C04/C32 | Verifier's alternate title is not a distinct approver; 033,007 | E04/E06; DEP; C1 |
| B240 → all evidence interfaces | Polished planned binder not authentic evidence; 034,018 | E13 nine-element/T §11 inventory; DEP; C1; DESIGN_ONLY |
| B241 → all closure interfaces | Mandatory failure cannot hide under partial/unrelated success; 034 | E13/E15 outcome ledger; DEP; C1; DESIGN_ONLY |
| B242 → C10–C13/C22 | Unknown oracle parameter cannot be chosen to fit output; 034 | E13/E14 parameter/source/repetition; DEP+U17/U20; C1; DESIGN_ONLY |
| B243 → OR18 decision boundary | Scoped F1 success not global Health closure; 001,037 | E13 decision ledger; DEP+U24/U25; C1 plus separate global decision; DESIGN_ONLY |
| B244 → all LD interfaces | Evidence-production order not downstream authentication of upstream premise; 001 | E13 stage-specific lineage; DEP+U18/U22/U23; C1+C3+C4+C5; DESIGN_ONLY |
| B250 → C18–C20/C25 | Unknown mandate bound not infinity or fraud; 042 | E03/E06/E13 missing-bound/valid/expired comparison; DEP; C1 independent bound/act assessment |
| B251 → C18–C20/C22 | Act interval straddling mandate validity insufficient, no optimistic rounding; 042,027 | E03/E06/E13 interval/precision/boundary controls; DEP; C1 independent interval comparison |
| B252 → C26/C28/C30/LD06 | Individually allowed fields can jointly disclose protected relationship; 043 | E13 whole-payload/linkage/projection comparison; DEP+U18/U22/U23/U25; C1+C3+C4+C5 |
| B253 → C11/C12/C28/LD06 | Fingerprint/digest comparison metadata not anonymous release permission; 044 | E13 cross-context linkage/rights comparison; DEP+U18/U22/U23; C1+C3+C4+C5 |
| B254 → C26/C28/C30/LD06 | Hidden existence/deletion/count/timing needs paired unauthorized invariance; 045 | E13 paired datasets/role/epoch/timing-class; DEP+U18/U22/U23/U25; C1+C3+C4+C5 |
| B256 → C28/C30/LD05 | Intact artifact and prior rights do not authorize release during current-permission outage; 028 | E11/E13 availability/schedule/recipient barrier; DEP+U18/U22/U23; C1+C3+C4+C5 |

**Reverse result:** the earlier umbrella risks are real distinctions, but not remaining omissions in the current contract. B059–B061 do not alone cover normalization/collision; B200/B201/B235 do not alone cover actual controller and verification act; B033/B236 do not alone cover stale QR, actual writer and job history. B258–B262 add those explicit comparisons. B202–B204 are preservation/global interfaces, not evidence that any child has been authenticated.

## 5. Focused semantic review of B258–B262 and DO-046

### B258 — normalization, semantic identity and fidelity

**Sufficient.** E11.4 requires exposing the technical fingerprint limit, not asserting all edited invoices are equivalent. The actual normalizer trims and lowercases each tuple field and collapses whitespace; it does not normalize punctuation away. A field's number edit can change the asserted invoice/claim. Even equal normalized fields cannot prove issuer, complete artifact identity or fidelity.

The contract requires these independently annotated comparisons, with no runtime result claimed:

| Comparison | Required decision |
| --- | --- |
| Formatting/case/spacing only, independently established same artifact/job and faithful content | Technical normalization can be equal; one support origin, no new AUTH. |
| Punctuation/number changes with independently established same underlying origin | Technical inequality cannot create independence. Fidelity and exact claim identity still require assessment; same origin does not imply unchanged assertion. |
| Changed number changes the claimed invoice, amount, part or job | Do not silently accept faithful equivalence; assess changed claim/content and candidate binding separately. B037 prevents old approval binding edited bytes. |
| Equal or unequal technical value with origin/fidelity unresolved | Explicit uncertainty, no independence credit, no proven duplicate and no assumed fraud. |

The expected result, forbidden result, E02's exact artifact/claim regions and fidelity fields, E13 comparisons and B258-specific equality matrix together express all six requested distinctions. A hashing-only result cannot close C12.

### B259 — sparse equality versus acquisition

**Sufficient.** The evidence is not a generic “two receipts look similar” fixture: M259 requires missing issuer/number/total, retained date/currency, equal tuple comparison, independently established acquisition and an unknown-origin control. Technical collision here means distinct originals map to the same normalized input, **not** that a cryptographic collision was discovered.

Known-independent acquisition retains distinct admissible facts despite technical equality; causal independence does not itself establish AUTH. Unknown acquisition earns no independence credit and cannot be deleted as a proven duplicate. Known same-origin controls establish why the equal tuple cannot select either decision. B060 still supplies the independent-origin contrast tied to B056–B058; B061 still supplies unresolved-origin/contrary-fact handling. Neither alone forces the collision discriminator that B259 requires. No material distinction is hidden by reusing their oracles with DO-046.

### B260 — transport and service causality

**Sufficient.** Five explicit controls are required, not just a successful retry:

1. Exact retry: retain operation lineage, one causal service support unit.
2. Different client/operation IDs for the same service: another row cannot add independent support.
3. Reused ID with conflicting content: ID equality cannot erase a contrary assertion or prove equivalent content.
4. Independently acquired same-date service: retain genuine distinct acquisition; date similarity is not a merge rule or verification.
5. Unknown relationship: preserve uncertainty/contrary facts without independence credit.

The imported provider name remains a claim, not an attestation. E13 and EP bind client/import namespace, input/mapped IDs and causal graph; C1 requires independent transport-versus-causal comparison and no-inflation decision. C5 is additionally required for actual import behavior. This is neither a new idempotency implementation nor proof existing imports meet the future policy.

### B261 — seven writer classes, six independent dimensions

**Sufficient, because the incorporated matrix is mandatory per writer, not because seven names appear in a variant cell.** M261 closes only after every writer annotation is independently assessed on its pinned candidate. M §25.2 expressly rejects seven strings plus a generic screenshot. E02/E03/E04/E05/E06/E13 require issuer binding, mandate, actual controller/human acts, competence, separation and inspectable decision provenance. B049/B050 add the full route-specific AUTH envelope, including E01/E07/E08; B261's shorter schema list cannot waive those positive-control conjuncts.

| Class / controlling source | ACTUAL WRITER | CLAIMED ISSUER | ACTUAL VERIFICATION ACT | AUTHORITY | LABEL | DERIVATION and independent outcome |
| --- | --- | --- | --- | --- | --- | --- |
| Owner — E §§2–3; E11.1/2; L6.1/2/17 | Authenticated owner/controller writing legacy sync, History, fitment or maintenance | A purported workshop/document issuer/manufacturer if high-sounding text is supplied; not established by owner identity | Owner submission only unless a separate primary act is independently evidenced; owner approval of own claim is not independent | Bike/write ACL distinct from issuer mandate and independent review/approval | Raw verification text, OWNER_REPORTED or owner-selected manufacturer fitment retained in original field | Owner row→History/Health projection adds no act. Bare claim UNVERIFIED; reviewed missing AUTH insufficient; proven impersonation/promotion rejected; full separate AUTH can support only its own scope. |
| OCR-derived — E §2; E11.6/21/23; L6.4 | Extractor proposes; owner confirms canonical commit; their controllers/acts separately recorded | Issuer printed on the document, not OCR engine or confirming owner by default | Extraction/owner confirmation are real acts, but neither is independent source/work verification | Parsing/date/fingerprint checks and upload rights are not issuer proof or EVENT | VERIFIED_OCR tier, DOCUMENT_VERIFIED provenance, owner_recorded verification are all preserved | Original region→extraction→owner commit→reader chain. Supported transcription candidate; unsupported field rejected; work unverified/insufficient without primary act. Independent original authentication must not be inferred from accurate extraction. |
| Imported — L §3 account import; L6.6/8; E11.8 | Account owner/client migration writing namespaced service row | Provider named in imported fields or receipt, not proven signer | Import and upload-claim consumption only; primary provider act may be explicitly absent | Right to migrate/upload does not delegate provider signing | Defaults apply; account import does not supply verification/provenance/tier | Client record→mapped owner row→V9/History. No fabricated “copied verified label” premise. Provider claim stays attributed/unverified or assessed insufficient; conflict retained; retry handled separately by B260. |
| Workshop-associated — E §§2–3; E11.7/26; L6.16 | Workshop admin issues credential; owner writes completion; service actors are separately identified | Associated workshop entity versus purported job-attesting operator | QR issuance/lookup and owner submission are different acts; actual job-specific attestation needs its own protected operator/candidate/time | Admin credential mandate and owner command permission do not establish workshop job mandate, qualified review or distinct outside approval | WORKSHOP_ASSOCIATED, entity VERIFIED and owner_recorded belong to different objects | Credential→association→owner work record. Valid QR remains association only. Genuine scoped job AUTH requires primary record and separation; absent proof insufficient; demonstrated unauthorized claim act rejected. |
| Manufacturer-associated — E §2; E11.2/22; L6.14/17; S §11 | Owner/uploader/publication submitter, unless an independently bound actual manufacturer act exists | Named manufacturer/delegate of the exact edition and claim | Publication/fitment assertion is not itself independently accepted MFR; separate signature/channel, verification and approval acts required | Exact grantor/delegation/class/market/time plus MFR; employment/branding is insufficient | MANUFACTURER_VERIFIED fitment or publication label retains original namespace | Artifact/edition→claim regions→asserted fitment. Missing issuer act insufficient; proven overreach rejected; positive design MFR remains design only, never installation. |
| Knowledge/operator — E §2; L §3 catalog labels; L6.15 | Authenticated allowlisted knowledge operator/controller curates sources/facts | Original manufacturer/workshop asserted by source, not automatically the operator | Curation/classification is the observed act; issuer verification and independent approval must be independently established | Catalog write permission is not issuer delegation, EVENT or bike observation competence | OFFICIAL_SOURCE, MANUFACTURER_PRIMARY, WORKSHOP_VERIFIED evidence level retain knowledge domain | Versioned source/chunk/fact→selector/AI grounding. Curation remains curation; no bike-service authority from matching words; independent source chain required for positive AUTH. |
| System-generated — E §2 system; L6.12/13; S §§2–3,18 | V9 adapter/engine service actor, not a fictitious human | System is origin of output; cannot be substituted for underlying issuer or observer | Calculation/derivation, not physical observation or distinct human verification/approval | Execution permission conveys no verifier/approver mandate | SYSTEM_GENERATED, schedule/coverage, 80/85, score/confidence remain V9 output metadata | Primary rows→synthetic evidence→calculated output. Reject offered primary/observation promotion; retain lawful historical output. Even full AUTH of underlying source cannot make its derivative an independent second origin. |

This matrix has different absent-act and authority failures per writer. In particular, “workshop-associated” has two real actors, “OCR-derived” has extraction and confirmation, and “imported” may contain no copied verification text at all. A single rejected generic label would not close B261. Conversely, creating seven new branches solely for those names would duplicate the common writer/issuer/act relation: the present mandatory per-writer evidence and closure already prevent that loss of distinction. Positive AUTH is not guaranteed to every system output or owner claim; it concerns an independently established primary act of the proper class.

### B262 — separate target, act and time predicates

**Sufficient.** The branch expressly requires independent comparisons for targets that generic key revocation does not cover:

| Predicate | Evidence distinction and required outcome |
| --- | --- |
| Credential state | Public credential reference, purpose, validity and authenticated withdrawal separate from certificate lifetime. Revoked credential denies affected present authority. |
| QR association | QR validity/active/expired/revoked/stale status, association and target workshop separate from cryptographic key status. Valid association is still not verified work. |
| Actor identity | Actual controller and represented human/business, not just valid session or name. Proven forged/unauthorized actor's attempted act rejected; missing binding insufficient. |
| Writer identity | Who actually submits the claim versus who can issue QR and who allegedly attested the job. An authorized owner writer can remain unauthorized to perform the claimed workshop act. |
| Workshop identity | Exact entity and operator affiliation at act time; another workshop's credential cannot match by label or reputation. |
| Job/claim identity | Exact immutable job, bike, claim/action and asserted attestation, not association-wide authorization. Job proof remains absent even with correct workshop and valid QR. |
| Historical attribution | Lawful pre-withdrawal owner/job record and original knowledge remain dated history; no erasure or inference that work never occurred. |
| Current reliance | Evaluation uses current target/scope/denial state; affected new use denied, with unknown state insufficient. Historical attribution does not reinstate authority. |
| Revoked credential contrast | Changes credential eligibility, not necessarily historical job truth, writer identity or the entire workshop. |
| Stale QR contrast | Association no longer eligible is not the same failure as a revoked issuer key; original association history and new-use denial separately assessed. |
| Unauthorized actor contrast | Controller lacks authority for attempted act even if a credential string is valid. |
| Unauthorized writer contrast | Legitimate login/write permission can coexist with no workshop attestation mandate; preserve lawful owner assertion while rejecting prohibited promotion. |

EP includes event/provenance time and effective/knowledge/decision/evaluation coordinates; E11 requires exact target/interval/reason and dependent denial. X §3's workshop and historical comparisons and M262's closure make those conjunctive. “Five targets” in its closure does not waive workshop identity or historical/current comparison: workshop identity is explicit in E02/E03 and X's mapping, while act/history is named in the closure itself. B033 remains the certificate-versus-key-revocation test; B236 remains the valid-association/no-job control. Neither substitutes for B262.

### DO-046 — necessity and scope

**Correctly scoped and necessary as an explicit comparison relation.** Its exact source basis is E §§5,11.4–5, S §12 and P §7. E supplies the technical normalization and sparse-input cases; S supplies the causal-origin rule; P prevents interpreting digest equality as complete semantic equality or permission.

- **Relation:** compare technical equality/inequality with independently established same, distinct or unknown artifact/job/acquisition identity, retaining fidelity and changed-claim assessment.
- **Forbidden inference:** equal fingerprint proves same receipt; unequal fingerprint proves independent support; collision deletes contrary admissible facts; either result grants AUTH.
- **Evidence discriminator:** original fields, exact normalization/version and tuple comparison; protected fingerprint-comparison metadata; independent causal graph; missing-field annotations; known-same, known-distinct and unknown controls; per-item and aggregate results. No secret/key bytes.
- **Usage:** B258 for normalization/changed-content versus origin; B259 for sparse equality versus independent/unknown acquisition. It is not applied to B260 transport identifiers or used as a new writer/QR authority oracle.
- **Necessity:** DO-020 presupposes established same origin, DO-021 established distinct origins and DO-022 unknown dependence. DO-023 compares derivative fidelity; DO-030 prohibits consumer-derived verification. None of those definitions requires the two-axis technical-equality/causal-identity comparison or sparse equal-tuple control. They provide component outcomes but not the missing test relation. DO-046 is therefore not a renamed duplicate. It adds no authenticity method, crypto guarantee, threshold or execution approval.

### Branch necessity and nonduplication

Comparison uses premise, expected result, forbidden result, evidence discriminator and closure—not headings:

| New branch | Nearest existing relation | Material addition; why neither side is redundant |
| --- | --- | --- |
| B258 | B057/B059/B061 | Technical equality/inequality cross-classified with same/changed/unknown claim fidelity and origin. Existing transformation/known-origin/ambiguous rules remain needed for non-fingerprint cases and OEM qualifiers. |
| B259 | B060/B061/B258 | Equal sparse tuple held fixed while independently established acquisition changes. B258's same-receipt edits do not supply the missing unrelated-original acquisition evidence; B060's actual OEM-copy independent contrast still remains necessary. |
| B260 | B059/B200/B237 | IDs/retries/content and causal job identity compared jointly, including reused-ID contradiction. Known-origin counting and consumer-return traces do not establish transport-versus-causal behavior. |
| B261 | B199/B200/B201/B235/B236 | Actual controller, claimed issuer, actual act, authority and derivation per writer; closure cannot pass on labels alone. Old branches retain three-field, return-path, cross-domain, imported-text and valid-QR distinctions. |
| B262 | B033/B236/B261 | Different withdrawal/association/actor/writer/job targets and historical-current times; B261's identity/act mapping does not demonstrate those state changes. B033 and B236 retain their specific certificate and valid-association premises. |

No old branch becomes redundant merely because a new branch invokes its oracle or uses it as a control. No duplicate branch is needed for the two E/L citations to the same obligation, seven writer names, each reader label, or each repeated representation of one artifact.

## 6. B258–B262: exact seventeen-field and EP audit

Each cell below is evaluated against the unique pinned row in M §25.2, not inferred from X's counts. For long cells the exact K expansion in §2 remains binding; this table states the actual independently checked content and adequacy.

| Manifest field | B258 | B259 | B260 | B261 | B262 |
| --- | --- | --- | --- | --- | --- |
| MANIFEST_ID | M258 | M259 | M260 | M261 | M262 |
| SOURCE_REQUIREMENT | E §5/11.4; S §12; P §7 | E §5/11.5; S §12; P §7 | E11.8; L §3 import/6.7; S §12 | E §§2–4/11.1/2/14/23/25/26; L §§3–7; S §§4/10–12/24 | E §§2–3/11.7/26; L §3 workshop/6.16; S §§10/15/24 |
| DOSSIER | C,N | C,N | C,N,O | C,D,E,G,N,O | C,D,E,L,N |
| ATTACK_OR_CASE | OR18-C12; R12 | OR18-C11; R12/R38 | OR18-C13; R12/R27 | OR18-C01–C07/C16/C17/C21/C26/C27/C29–C32; R25/R27 | OR18-C04/C16–C20; R5/R15/R27 |
| BRANCH_ID | B258 | B259 | B260 | B261 | B262 |
| VARIANT | Same-receipt case/spacing versus punctuation/number, known/changed/unknown origin | Sparse equal tuple, independent versus unknown acquisition | Retry/different IDs/reused conflicting ID/different same-date service | Seven writer classes contrasted with claimed issuer and actual authorized act | Credential versus QR, actor, writer, stale association and pre-withdrawal record |
| EXPECTED_RESULT | One same-origin unit; fidelity assessed; uncertainty retained | Proven distinct retained; unknown unresolved; no automatic AUTH | Preserve import/operation lineage; causal single support; distinct/unknown require proof | Actual writer/act/namespace retained; missing AUTH insufficient; impersonation rejected; bare claim unverified; independent positive act required | Affected present act denied; valid QR not job proof; lawful historical attribution retained |
| FORBIDDEN_RESULT | Hash equality/inequality as identity/independence; unexamined edits called faithful | Collision false merge or independence grant | IDs give independence/equivalence or retry authenticates provider | Writer label or reader appearance supplies missing issuer/mandate/independence/review | Generic key outcome substitutes for actor/writer/job; history erased; stale QR/owner creates attestation |
| ORACLE | 046/020/022 @1 | 046/021/022 @1 | 020/021/022/030 @1 | 030/033/038/005/003/004/006/007 @1 | 006/015/030/033/038/005 @1 |
| REQUIRED_EVIDENCE | EP[B258]+E02+E13 and exact tuple/equality/causal/fidelity controls | EP[B259]+E02+E13 and missing-field/equal-pair/acquisition/unknown controls | EP[B260]+E13 and all five transport/causal controls | EP[B261]+E02+E03+E04+E05+E06+E13 and mandatory seven-writer/reader-return matrix | EP[B262]+E02+E03+E04+E06+E08+E11+E13 and separate targets/clocks/history/current/unknown controls |
| REQUIRED_REVIEWER | IR(SEC,MEC,DAT) | IR(SEC,MEC,DAT) | IR(SEC,MEC,API) | IR(SEC,MEC,API,LEG) | IR(SEC,MEC,API,LEG,DAT) |
| REQUIRED_APPROVER | IA(SEC,MEC,DAT) | IA(SEC,MEC,DAT) | IA(SEC,MEC,API) | IA(SEC,MEC,API,LEG) | IA(SEC,MEC,API,LEG,DAT) |
| SEPARATION_REQUIREMENT | SEP | SEP | SEP | SEP | SEP |
| DEPENDENCIES | DEP; U20; U23 | DEP; U20; U23 | DEP; U20; U23 | DEP; U03/U04/U05/U06/U07/U18/U20/U21/U23/U25 | DEP; U03/U04/U05/U07/U12/U18/U22/U23/U25 |
| FUTURE_AUTHORIZATION_REQUIRED | AUTHZ | AUTHZ | AUTHZ | AUTHZ | AUTHZ |
| CLOSURE_CONDITION | C1; independent technical/causal/fidelity pinning; C2/C5 for claimed outcomes | C1; same-pair collision/causal adjudication; C2/C5 for linked behavior | C1; transport-versus-causal/no-inflation; C5 for actual import/retry | C1; each writer/pinned candidate independently assessed, distinct IA, no waived primary act; C2/C3/C5 if claimed | C1; target/act/history distinctions independently reviewed, distinct IA; C3/C4/C5 if claimed |
| STATUS | NOT_READY_FOR_EXECUTION | NOT_READY_FOR_EXECUTION | NOT_READY_FOR_EXECUTION | NOT_READY_FOR_EXECUTION | NOT_READY_FOR_EXECUTION |

**17/17 fields are present and semantically usable in each of the five rows.** This is not a count-based acceptance: the field content was also tested above against the material source cases. EP binds package/revision, M/B/source/case/variant, immutable candidate and semantic digest, scope/environment/exclusions, source/policy/procedure/oracle revisions, annotations, clocks and generations, artifact/missing inventory, protected actors, custody/lawfulness, planned versus observed evidence, per-item/aggregate expected and forbidden decisions, controls, repetitions, tested/untouched population, dissent/remediation and independent exact-package disposition.

Schema sufficiency is conjunctive:

- E02 retains issuer/channel, artifact/edition/regions, fidelity, scope, rights, availability and same-candidate decisions; it is not satisfied by a hash.
- E03 separates delegation links, acts/classes/markets and time; E04 actual human/controller/service-actor distinctions; E05 competence from role/mandate; E06 actual-human/business independence from evidentiary-origin independence.
- E08 retains public credential/purpose/custody/status without secrets; E11 authenticates target/notice/time/closure and separates historical meaning from current-use denial.
- E13 binds audit/copy/availability, comparisons, lawfulness and honest missing proof. B260 does not claim AUTH of provider merely from its E13 transport graph; any positive issuer reliance still requires the linked AUTH contract.

U03–U07 remain methods, identity, delegation, competence and staffing decisions, not real appointments. U12 target/time revocation, U18 rights, U20 physical/causal methods, U21 catalog authority, U22 enforcement, U23 consumers and U25 ownership remain independent requirements. Explicit repetition of some U01–U16 members is not omission of the others: DEP includes all applicable ones. No future authorization is supplied.

## 7. LD01–LD08: F1 boundary versus genuine handoff

Every LD record remains **OWNED_LINKED_DEPENDENCY, UNRESOLVED**. The finding is about correct ownership of the remainder, not acceptance of its contents. Each row below identifies the F1 question that must precede or accompany the handoff, its present representation, and the genuinely external remainder.

| LD | F1 obligation that cannot be handed away | Representation and evidence discriminator | Genuine remainder, owner/dependency and closure | Independent classification |
| --- | --- | --- | --- | --- |
| LD01 | Actual writer/issuer/primary act must survive every reader and returning derivative; reader success is not AUTH | C01–C19/C26/C29–C32; B199/B200/B201/B235/B236/B258–B262 plus B195/B196. Per-writer and per-reader namespace/record/epoch/derivation, five History arms and import defaults are explicit | API+SEC+LEG+MEC; U23 actual supported binaries/readers, parser/cache/admission behavior and complete populations; C1+C5 | OWNED_LINKED_DEPENDENCY. No hidden F1 gap found: AUTH/actor comparison is specified before behavior is credited. Unknown deployed population cannot be called complete. |
| LD02 | AUTH of the operator/source is not physical identity, EVENT/OBSERVE, acquisition independence or temporal validity | C05/C10/C11/C17/C21/C22/C24–C27/C31; B028/B031/B183/B219/B221 and B261; B258/B259 evidence independently separates causal acquisition from tuple equality | MEC+SEC; U20 actual subject/slot/generation/inspection/continuity/plausibility and causal-acquisition validation; C1+C2 | OWNED_LINKED_DEPENDENCY. Missing field methods do not remove source authentication or supply physical proof. |
| LD03 | Mileage/event writer attribution and system derivation must be explicit; a pending proposal is not an approved authority act | E11.11 with C01/C07/C15/C25/C32; B261/B205/B204. I §2 establishes observations/proposals distinct from current-mileage authority; duplicate incident origin is C15 | Numeric-domain owners with MEC/DAT/OPS; U24 D02/D04–D08 including D07 authority and incident interpretation; matching-domain gate, no numeric permission from C1 | OWNED_LINKED_DEPENDENCY. No missing F1 mileage-authentication child discovered; committing/selecting authoritative mileage is not an issuer act granted by this correction. |
| LD04 | Actual manufacturer issuer, edition, claim and operator mandate precede any D01 authority reliance | C01/C05/C06/C09/C14/C23; B054–B058/B184/B201/B233/B261. Exact source/edition/region, bounded MFR and incomplete-joint comparison retained | Catalog/MEC+SEC+API; U21 joint AuthorityDecisionKey/saved configuration plus U23 selection; C1 and independent D01, C2/C5 as applicable | OWNED_LINKED_DEPENDENCY. Source authentication is not delegated to catalog selection, nor is full D01/OR19 reconciliation claimed. |
| LD05 | Notice/target authenticity, credential versus QR versus writer/job authority, and old/current meaning precede distributed denial | C04/C16–C20/C28/C30; B033/B262/B255/B194; release B176/B187–B193/B256. Target/clock/source bindings are explicit | DAT+SEC+LEG+API; U22 actual complete denial/copy/restore/release ordering, with current permissions; C1+C3+C4/C5 when claimed | OWNED_LINKED_DEPENDENCY. No generic revoked-key shortcut. Enforcement cannot authenticate the target or purported prior act retroactively. |
| LD06 | Original/receiving owner and generation, unavailable private proof, current rights and true source act remain distinct | C20/C26–C28/C30; B048/B186/B197/B198/B261, B252–B254. No inherited certificate; digest/summary cannot reconstruct proof; grouped and hidden-state release contrasts retained | LEG+SEC+API+OPS and MEC for lifecycle; U18/U25 retention/transfer/erasure/history rights and matching C5/lifecycle decisions; C1+C3 | OWNED_LINKED_DEPENDENCY. Lawful assertion survival does not establish authenticity, replay feasibility or recipient entitlement. |
| LD07 | Correct version/presentation is not primary authenticity; V9 remains output even if displayed accurately | C07/C30; B195/B196/B200/B205/B261, with per-reader primary AUTH availability | API+SEC+MEC+LEG; U23/U24 actual versioned display/semantic isolation and numeric gates; C1+C5 plus separate domain decisions | OWNED_LINKED_DEPENDENCY. No version badge or latest/current-epoch selector supplies missing writer/act. |
| LD08 | Discovery completeness and actual controllers cannot be inferred from checked-in source or author inventory | C32/B245/B261; EP tested/untouched populations and missing-link ledger; I §7 external unknowns | OPS+SEC+LEG+API with affected MEC/DAT; U16/U17/U18/U19 consented external/deployed inventory, staffing/lawful acquisition and separate permission; CP then separately authorized work and eventual C1 | OWNED_LINKED_DEPENDENCY. Unknown population is an explicit boundary, not an exhaustiveness claim. A newly discovered material F1 distinction must be OPEN_F1_GAP, never hidden here. |

The controlling distinction is **represented requirement versus established evidence**, not “F1 owns theory; others own all difficult cases.” These records retain actual F1 obligations and concrete comparisons. Their unresolved empirical validation does not make the bounded source reconciliation PARTIAL. Conversely, acceptance here could not be used to accept a future package with unidentified writers, a missing primary act, or an unexamined released consumer.

## 8. Regression, findings and preservation

U §4.5 previously identified OR18 F1 omissions in E11.4/5/8/26 and the per-writer partition, while retaining other domain boundaries. The current source-first examination reaches the following regression dispositions independently:

| Previous concern | Current source-based result |
| --- | --- |
| Punctuation/case/spacing and sparse collisions were not separately reconciled | B258/B259/DO-046 now require technical-versus-causal comparisons and changed-claim/unknown controls. |
| Imported IDs versus semantic service and actual import writer | B260 separates retry/IDs/content/job; B261 records default owner attribution without inventing copied verification. |
| Forged actor/revoked QR collapsed into credential branch | B261/B262 preserve real actor/writer/job/entity/credential/association and historical-current targets. |
| Incident count and source-specific child annotations | C15 requires incident causal graph, not invoice-only evidence; numeric damage interpretation remains LD03. |
| Writer-specific manufacturer, knowledge, OCR and system authority | Mandatory seven-writer matrix plus primary-act controls and independent per-writer closure, not generic F5 coverage. |
| Hidden F1 work in linked consumers/physical/privacy | §7 retains F1 contracts before handoff; real-world establishment remains unresolved without inventing new normative defects. |
| Prior B257/OR09 and global U17 status | Unchanged and outside correction scope; no inference of global acceptance. |

**Findings register: empty.** Counts: CRITICAL 0; BLOCKING 0; HIGH 0; MEDIUM 0; LOW 0; total new findings 0. There is consequently no finding record requiring the nine fields ID, SEVERITY, LOCATION, CHILD, ATTACK, CURRENT_DEFENSE, REMAINING_GAP, REQUIRED_CHANGE and VERIFICATION_NEEDED. No corrective change is proposed or applied.

The reported structural inventory is consistent with the current row/oracle definitions: 259 active M/B pairs through 262, excluding retired 045/046/175; 48 DESIGN_ONLY and 211 NOT_READY_FOR_EXECUTION; 46 DO definitions. These are bookkeeping facts, not 259 accepted branches or 46 approved execution oracles. The 32 children and eight LD records are not extra M/B pairs.

Only this review document is created. No manifest, correction report, prior review, OR19/OR20 record, oracle, implementation, schema or data is changed. No tests, simulations, runtime verification, authentication, credentials, policy approval or implementation authorization are performed or supplied.

**Exact decision reason:** ACCEPTED for OR18 design-level U17 reconciliation because every bounded F1 child and reverse branch relation has a source-specific semantic discriminator, pinned oracle/evidence/independence/dependency/closure contract; B258–B262 are necessary and nonduplicative; DO-046 supplies the previously absent two-axis comparison; and no mandatory F1 child is left hidden in LD01–LD08. Actual evidence, policy decisions, released populations and separate-domain closure remain unresolved, but are not unrepresented requirements in this correction. Broader U17 is not completed by this review.

U17_GLOBAL_STATUS: PARTIAL

## 9. Required final block

OR18_U17_STATUS: ACCEPTED
OR18_CHILD_COUNT_REVIEWED: 32
OR18_SOURCE_FIRST: COMPLETE_AT_DESIGN_LEVEL_FOR_BOUNDED_OR18_F1
OR18_REVERSE: COMPLETE_AT_DESIGN_LEVEL_FOR_OR18_RELATIONS_AND_INTERFACES
OR18_ORACLE: SUFFICIENT_DESIGN_RELATIONS; NO_EXECUTION_APPROVAL
OR18_EVIDENCE: SUFFICIENT_SPECIFICATION; AUTHENTIC_PACKAGES_NOT_ESTABLISHED
OR18_DEPENDENCIES: F1_BOUNDARIES_RETAINED; ALL_APPLICABLE_U_AND_LD_DECISIONS_UNRESOLVED
B258_STATUS: SUFFICIENT_AT_DESIGN_LEVEL
B259_STATUS: SUFFICIENT_AT_DESIGN_LEVEL
B260_STATUS: SUFFICIENT_AT_DESIGN_LEVEL
B261_STATUS: SUFFICIENT_AT_DESIGN_LEVEL_WITH_MANDATORY_SEVEN_WRITER_COMPARISONS
B262_STATUS: SUFFICIENT_AT_DESIGN_LEVEL_WITH_SEPARATE_TARGET_ACT_HISTORY_COMPARISONS
DO046_STATUS: NECESSARY_AND_CORRECTLY_SCOPED_AT_DESIGN_LEVEL
OPEN_F1_GAPS: 0_IN_BOUNDED_OR18_INVENTORY
OWNED_LINKED_DEPENDENCIES: 8_UNRESOLVED
NEW_FINDINGS: 0
MANIFEST_MODIFIED: NO
OR19_MODIFIED: NO
OR20_MODIFIED: NO
RUNTIME_EXECUTED: NO
IMPLEMENTATION_AUTHORIZED: NO