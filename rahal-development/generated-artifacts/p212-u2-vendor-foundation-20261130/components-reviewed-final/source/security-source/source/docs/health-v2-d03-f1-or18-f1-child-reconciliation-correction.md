# Health V2 — OR18 F1 child reconciliation correction

## 1. Scope, source basis and limits

Design-only author correction of OR18, not an independent U17 decision. The controlling independent review is [U17](health-v2-d03-f1-preapproval-evidence-oracle-manifest-u17-independent-review.md), especially its E §11/L §6 screening, oracle limitations and unresolved-inventory conclusions. Its PARTIAL verdict remains unchanged. FMEOM-01/B257, OR09-F1 CLOSED_AT_DESIGN_LEVEL, OR09-F2 OWNED_LINKED_DEPENDENCY, D03/global F1 OPEN and all historical pilot meanings/statuses are preserved.

Source aliases are the manifest's T/Q/S/A/AF/R. Actual source text inspected:

- [R](health-v2-d03-verification-policy-adversarial-review.md) §3 rows 12,25,27 and F1/F5: origin and actual admission remain different obligations.
- [S](health-v2-d03-verification-policy-specification.md) §§4,10–15,18–25: AUTH, actual workshop/manufacturer acts, causal independence, withdrawal/history, provenance, privacy and separation.
- [T](health-v2-d03-f1-trust-root-preapproval-readiness.md) §§3–5,8–12,14–17: issuer binding, actual humans, target/time withdrawal and independent coverage.
- [A](health-v2-d03-acceptance-gate.md) §1.1/G1–G5/F1/F5-T1–T4 and [AF](health-v2-d03-acceptance-gate-final-adversarial-review.md) inherited-child table: broad F5 coverage and field completion are insufficient.
- **E** [evidence audit](health-v2-d03-evidence-verification-closure-audit.md) §§2–11, including every one of the 27 §11 fixtures.
- **L** [legacy audit](health-v2-d03-legacy-evidence-contamination-audit.md) §§3–7, every path, all seven firewall requirements and all 24 §6 fixtures.
- **P** [D09](health-v2-d09-manifest-privacy-replay-closure-audit.md) §§2–9: fingerprints, missing originals, permission and copy boundaries; **V** [D10](health-v2-d10-compatibility-versioning-closure-audit.md) reader/version/cache and deployed-client limits; **I** [authority inventory](health-v2-repository-authority-evidence-inventory.md) §§1,3–5,7: actual writer versus authority, external unknowns.

A read-only shell source explorer was used across these more-than-ten possible files; no dedicated explorer callback was available. It located headings and requirements before manifest mapping. Direct code excerpts corroborated E/L: `maintenanceCommand.ts:25–66` trims, lowercases and collapses whitespace in the invoice tuple, not punctuation; `history.ts:84–103` has five fallback arms; `account.ts:364–401` namespaces imported record IDs and checks upload claims, not provider attestation; `maintenance.ts:326–345` checks QR association in an owner command. No functions were invoked, credentials obtained or tests executed. Source inspection is not production observation.

## 2. Source-first F1 child inventory

Stable IDs below abbreviate **OR18-Cnn**. These are 32 semantic children, not branch counts. “Shared” means the stated relation is already expressed by the named current branch **with the concrete same-candidate annotations below**, not coverage by a heading. “Added” identifies the pre-correction insufficiency and exact new discriminator. All 32 are REPRESENTED_AT_DESIGN_LEVEL in this author correction; none is independently accepted. Linked LD references preserve separate unresolved obligations, never transfer the F1 question away.

| Child | Exact source requirement → attack/case | Prior branch and sufficiency/limitation → corrected mapping/discriminator | Linked remainder |
| --- | --- | --- | --- |
| C01 | E §2 owner, §11.1/2; L §3 sync/fitment, §6.1/2/17: owner-written verification or manufacturer fitment is not external authority | B200/B201/B235 share no-label-promotion but not actual act crosswalk; added B261 owner/controller/claimed issuer/actual act annotation; retain raw field and write authority | LD01/02/04 |
| C02 | E §11.6/21/23; L §6.4/24: OCR extraction plus owner confirmation preserves three fields, not issuer or work verification | B199 sufficient for tier/provenance/verification; B063/B065 for unsupported fields, B231 for AI approval; B261 adds actual owner-versus-extractor act, not a new OCR branch | LD01/02 |
| C03 | L §3 account import, §6.6/8; E §11.8: importing provider/parts/receipt is an import act, not provider signing | B200/B235 no-promotion sufficient only where a label is actually imported; B261 explicitly records default owner verification and absent primary provider act, no invented copied label | LD01 |
| C04 | E §2 workshop association, §11.7; L §6.16: owner completion with QR not workshop-authored job | B236 sufficient for valid QR no EVENT; B261 maps owner submitter versus workshop admin; B262 adds status/target/time contrasts | LD01/05 |
| C05 | E §2 manufacturer, §11.2/22; L §6.14/17: manufacturer-associated record needs actual issuer/edition/claim mandate | B028/B054/B233 sufficient design-versus-install boundary; B261 pins purported manufacturer versus actual owner/uploader and independent primary act, B201 preserves namespace | LD02/04 |
| C06 | E §2 knowledge operator; L §3 domain labels, §6.15: curation permission does not confer manufacturer/workshop mandate | B201's namespace boundary sufficient; B261 adds actual operator/controller/curation act, independent issuer chain and absent bike-level attestation | LD01/04 |
| C07 | E §2 system; L §3 synthetic V9, §6.12/13: system calculation is derivative, not an observation | B205 sufficient historical-output/no-primary relation; B261 distinguishes service actor and actual derivation from human verifier; no extra synthetic branch | LD01/03/07 |
| C08 | E §11.3/6; L §6.5; S §12: identical invoice paths, OCR and file are one origin | B059/B237 sufficient exact artifact/causal graph; require invoice↔OCR↔attachment↔completion comparison, not merely equal IDs | LD01 |
| C09 | E §11.4/9; S §12; A OEM derivatives: transformed copy needs fidelity and qualifier comparison without new origin | B057/B058 sufficient transformed/excerpt relation alongside B059; retain transformed regions, changed or missing qualifiers and one-origin attribution | LD01/04 |
| C10 | S §12; E §5/11.5: ambiguous dependence cannot earn credit or become proven duplicate | B061 sufficient unresolved graph and contrary-fact trace; B259 unknown-origin collision control distinguishes unknown from known-distinct | LD02 |
| C11 | E §11.5; P §7: unrelated sparse receipts may collide technically | B060 distinct-origin rule insufficient alone for equal-tuple collision; added B259/DO-046 pins identical sparse tuple versus independent acquisition and unknown control | LD01/02 |
| C12 | E §11.4; E §5: spacing/case versus punctuation/number perturbations do not decide causal identity | B059–B061 insufficient technical comparison; added B258/DO-046 cross-classifies normalization equality and independently annotated origin/fidelity; changed numbers may be a changed claim, not presumed equivalent | LD01 |
| C13 | E §11.8; L §6.7: duplicate imports/retries with different client/operation IDs do not multiply support | B059/B200/B237 lack transport-idempotence versus causal-identity discriminator; added B260 exact retry, distinct-ID same service, reused-ID conflicting content, independent same-date service and unknown controls; ID equality cannot erase a contrary assertion | LD01 |
| C14 | E §11.9; S §12: same manufacturer content at multiple URLs/source rows is one publication origin | B056/B059 sufficient exact content/origin; use URL/source-row/edition/checksum/lineage comparison, B057/B058 if transformed/excerpt; hosting does not authenticate | LD04 |
| C15 | E §11.10: two history events describing one incident are not two independent damages | B059/B237 sufficient causal-event relation with shared incident lineage (not invoice-only evidence); damage interpretation not F1 | LD03 |
| C16 | E §11.26: forged/unauthorized actor cannot acquire issuer authority by creating evidence | B018/B019 distinguish proven impersonation and absent proof but not write/claim actor; B261/B262 pin actor/controller and attempted act; unauthorized attempt rejected, unknown origin not declared fraud | LD01/05 |
| C17 | E §§3,11.14/26; S §10: authenticated allowed writer can still lack authority for claimed workshop verification | B031 mandate-class boundary relevant but not writer mapping; B261/B262 separate legitimate owner write from unauthorized purported workshop claim act and absent independent approval | LD01/02 |
| C18 | E §11.26; S §15: revoked credential must deny affected present authority within evidenced target/time | B033 sufficient credential-versus-certificate rule; B262 explicitly contrasts this target with QR association, writer and job; no generic key substitution | LD05 |
| C19 | E §11.7/26; L §3 workshop: stale/revoked/expired QR or another workshop's QR is not an authorized job attestation | B236's valid-QR premise insufficient for stale association; B262 target/owner/workshop/association-state comparison, unknown affiliation insufficient rather than invented attestation | LD01/05 |
| C20 | S §15; E §2 workshop; L §5.7: lawful historical owner/job record is not erased by later QR/credential withdrawal | B033 handles current withdrawal, not full writer/history comparison; B262 pins event/effective/decision/evaluation times and historical attribution versus current reliance; B198 fresh-proof control remains separate | LD05/06 |
| C21 | E §11.14; L §6.6: owner versus purported workshop dispute requires actual workshop identity/claim act but plausible opposition cannot be discarded | B018/B019/B221 sufficient defect/missing/plausible distinction only jointly; B261 binds asserted workshop act to exact disputed claim; forged item rejected, unresolved plausible overlap pending/conflicted, no default winner | LD02 |
| C22 | E §11.12; L §5.3: conflicting OCR/owner dates retain source and time, not averaging or recency-as-authentication | B066/B067/B068/B069/B070/B071 and B206/B207/B208/B209 sufficient ordered per-item and four-clock relations; independently pin conflicting service-date claims and unknown/impossible contrasts | LD02 |
| C23 | E §11.13; L §6.11: source-version conflict cannot be hidden by catalog authority label | B055 plus B066/B067/B068/B069/B070/B071 sufficient bounded authority/conflict; exact versions/applicability and admissibility annotations required, not generic schedule heading | LD04 |
| C24 | E §11.15: contradictory inspection claims retain actual issuer and scoped opposing claim | B066/B067/B068/B069/B070/B071 plus B221 sufficient conflict relations; same part/attribute/time and individual AUTH dispositions pinned; not a measured-state certificate | LD02 |
| C25 | E §11.16; L §6.10: old verified-looking observation is not current authority/condition | B219 sufficient dated-versus-current relation; annotation separates act-time mandate from observation freshness/continuity, no invented window | LD02/03 |
| C26 | E §11.17/19/20; L §6.19/20: valid ID/write permission on bike or epoch does not authorize new subject/private proof reuse | B048/B197/B198 sufficient no-inheritance and new-chain controls; B261 explicitly pins original/receiving bike/owner/epoch and actual writer, not just predecessor label | LD01/02/06 |
| C27 | E §11.24/25; L §3 successor links, §6.18: predecessor evidence or copied verified label does not verify successor | B197/B198 sufficient generation refusal/fresh proof; B235/B261 pin actual copy/link writer and absence of new primary act; lawful removal evidence remains scoped to predecessor | LD02/06 |
| C28 | E §11.18/27; L §6.8/9/20/21: missing verifier/private artifact cannot be recreated from summary or digest | B019/B255 sufficient missing AUTH; B186 lawful erasure versus B255 unavailable-artifact contrast; historical display/permission distinct, B194/B196 for linked stale copies | LD05/06 |
| C29 | L §3 History projection; §6.1/2/3; L §5.5: read-time fallback is derivation, not an actual verification act | B200/B235 sufficient relation with all five source fallback arms in §3; B261 authenticates underlying writer/act, not projected label; reader behavior alone cannot fill E02–E06 | LD01 |
| C30 | L §§4–5, §6.22/23; E §11.27: Health/History/Passport/sale/AI/cache/ledger readers may not turn derived or stale result into authority | B195/B196/B200/B205 sufficient F1 admission/no-restamping relation; B261 retains source-writer question per reader; exact reader populations, compatibility and public release remain owned separately | LD01/05/06/07 |
| C31 | E §11.21/23; L §6.24: AI unsupported part or accepted summary does not supply primary act | B062/B063/B064/B065/B231 sufficient accurate/absent/hostile/mixed and no AI approver; B261 captures owner acceptance as an owner act only | LD01/02 |
| C32 | L §3 existing guards/deployed unknown; §5.1/3/4 and §7: authorized write, canonical immutability and same-bike guard do not authenticate contents | B261 explicit write-permission/claim-authority comparison; B245 blocks completeness claims where actual writer/population undiscovered; no source-code safeguard presented as positive AUTH | LD01/08 |

### Complete imported-case index (no extra counted children)

E §11: **1→C01/C29; 2→C01/C05; 3→C08; 4→C09/C12; 5→C10/C11; 6→C02/C08; 7→C04/C19; 8→C03/C13; 9→C09/C14; 10→C15; 11→LD03; 12→C22; 13→C23; 14→C17/C21; 15→C24; 16→C25; 17→C26; 18→C28; 19→C26; 20→C26; 21→C02/C31; 22→C05; 23→C02/C31; 24→C27; 25→C27; 26→C16–C20; 27→C28/C30.** Case 11's odometer-authority decision is genuinely LD03, not an absent F1 authentication case silently handed away; its source attribution remains C01/C07/C32.

L §6: **1→C01/C29; 2→C01/C29; 3→C29; 4→C02; 5→C08; 6→C03/C21; 7→C13; 8→C03/C28; 9→C28; 10→C25; 11→C23; 12→C07; 13→C07; 14→C05; 15→C06; 16→C04/C19; 17→C01/C05; 18→C27; 19→C26; 20→C26/C28; 21→C28/C30; 22→C30; 23→C30; 24→C02/C31.**

L §3 paths in source order: sync→C01/C29; OCR→C02/C08/C31; workshop→C04/C16–C20; import→C03/C13/C21; History→C29; parts/fitment→C01/C05/C26; successor→C27; catalog/workshop labels→C04–C06; synthetic→C07; transfer→C26/C28; deleted evidence→C28/C30; deployed unknown→C32/LD08; existing guards→C32. L §4 readers→C30/LD01/LD07. L §5 firewall requirements **1→C01–C07/C32; 2→C04–C07/C30; 3→C16–C20/C25–C29; 4→C01–C07/C21/C31; 5→C01–C07/C26/C29; 6→C07/C30; 7→C20/C28/C30**. L §7 closure→C32/B245 and all linked records; no deployed acceptance inferred.

## 3. Exact writer and reader evidence discriminators

These annotations are normative parts of EP[B261], not seven new branches or invented production fixtures. Every row requires protected actual controller, authenticated write scope, raw field/domain, claimed issuer, actual verification act (or explicitly missing), primary artifact/edition/claim, subject/generation/epoch/time, mandate, independent verifier and distinct approver. Positive controls use B049/B050's complete signature/channel contract, never a selected provider or newly issued credential. Same-candidate digest and evidence/oracle revisions bind every act. Shared reviewer/service accounts cannot stand in for real distinct humans.

| Writer class | Actual act/source → tempting label | Required comparison, not a manufactured verifier |
| --- | --- | --- |
| Owner | Owner sync/history/component or canonical maintenance submission → verified/workshop/manufacturer strings | Write permission and original field retained; no owner assertion becomes external act; lawful report versus unsupported promotion |
| OCR-derived | Extractor proposes fields; owner confirms canonical commit → VERIFIED_OCR / DOCUMENT_VERIFIED / owner_recorded | Preserve all three fields plus source regions, extraction and owner acts separately; issuer still needs primary authentication |
| Imported | Account owner/client migration writes provider/parts/receipt and default owner_recorded | Import actor/namespace/upload rights not provider authority; do not assert account import copies a verified field it does not write; retry handled by B260 |
| Workshop-associated | Workshop admin issues QR; owner writes completion → WORKSHOP_ASSOCIATED/entity VERIFIED | Admin QR act, owner job assertion and any genuine workshop-specific attestation are different actors/objects; compare valid/revoked association in B262 |
| Manufacturer-associated | Owner/upload/publication assertion carries manufacturer name or fitment label | Alleged issuer versus actual writer; exact edition/channel or signature/mandate and MFR required; authenticated design still not installed unit |
| Knowledge/operator | Allowlisted operator curates versioned facts/source classifications → OFFICIAL_SOURCE/MANUFACTURER_PRIMARY/WORKSHOP_VERIFIED | Curation mandate not issuer delegation or service act; source region/edition and original domain stay explicit |
| System-generated | V9 adapter/engine creates schedule/coverage/80/85/score/confidence | Service actor and derivation DAG, not real-human verification; output-only historical meaning, never an independent observation |

**History exact arms for EP[B200]/B261:** (1) existing non-UNKNOWN provenance retained, (2) UNKNOWN plus null workshop and verified/workshop_verified projected WORKSHOP_VERIFIED, (3) document_verified projected DOCUMENT_VERIFIED, (4) owner_recorded projected OWNER_REPORTED, (5) otherwise UNKNOWN, including QR-associated non-null workshop controls. Record input raw values, source row, projection rule and output. None of these arms provides a missing independent act. Non-UNKNOWN is not automatically authentic either.

**Reader interfaces for C30:** current Health/calculation and category/explanation; History events and mixed snapshot history; Passport public adapter/mobile/public HTML; sale listing reuse; AI context and owner-accepted summary; ledger/export/reimport; offline/account-scoped mobile cache. For each, EP[B200/B195/B196/B205/B261] pins selected source namespace/record/writer, derivation, original/current epoch, version and subject, primary AUTH availability and permitted purpose. Selection/rendering success alone is not writer authority. Latest/current-epoch filtering cannot make V9 current V2 proof; copied labels cannot create a new act. The actual released reader/client/cache population and privacy release behavior remain LD01/05/06/07. L's older Home description is not used as a current-client fact: V/I's later inspection explicitly narrows checked-in Home to garage/maintenance rather than a direct Health score. No invented Home Health consumer or runtime conclusion is added.

## 4. Reverse reconciliation: active branches and full contracts

This table covers every branch used by the OR18 source-first ledger, writer controls or inherited OR18 parent mapping. An explicit branch ID resolves to its unchanged 17-field manifest row (M has the same numeric suffix). **For every row below**, evidence includes its own EP and all listed schemas; exact branch-specific original annotations remain mandatory in addition to §§2–3. IR/IA domains are the row's exact domains, IA distinct under SEP, dependencies include DEP (thus unresolved U17/U18/U19), authorization AUTHZ. Original C1/C2/C3/C4/C5/CP closure conditions apply conjunctively exactly as the manifest states; none is marked achieved. Oracle numbers abbreviate immutable DO-nnn@1. Multiple explicitly named branches in one table row retain separate EPs/identities and their distinct premises; they are not a merged result.

| Branch → child | F1 obligation/oracle | Evidence / reviewer and approver / dependencies / closure |
| --- | --- | --- |
| B018 → C16/C21 | Proven impersonation rejected / 005 | E02; SEC; DEP; C1 |
| B019 → C16/C21/C28 | Assessed missing issuer proof not fraud / 005 | E02; SEC,LEG; DEP; C1 |
| B028 → C05 | Design delegate cannot approve installation / 006,026 | E03,E05; SEC,MEC; U20; C1+C2 |
| B031 → C17 | EVENT act not OBSERVE mandate / 006,026 | E03; SEC,MEC; U20; C1+C2 |
| B033 → C18/C20 | Credential withdrawal denies new use, not history / 015 | E08,E11; SEC,DAT; U22; C1 |
| B048 → C26 | Recipient label not private-proof entitlement / 029,018 | E13; LEG,SEC,API; U18,U23,U25; C1+C3+C5 |
| B049 → C01–C07 controls | All signature AUTH conjuncts, not signature alone / 003 | E01–E08; SEC,LEG,MEC; DEP; C1 |
| B050 → C01–C07 controls | Independently controlled channel AUTH, not upload contact / 004 | E01–E08; SEC,LEG,MEC; DEP; C1; all non-key-route conjuncts, not just E02 |
| B054 → C05 | Exact bounded MFR fact not installation / 024 | E02,E03,E05,E06; SEC,MEC; U21; C1+C2; exact design-field positive contrast |
| B055 → C23 | Incomplete joint mapping still insufficient / 024,037 | E02,E03; SEC,MEC; U21; C1+C2 |
| B056 → C14 | Exact OEM copy one origin / 023 | E02,E13 exact-byte/origin/channel comparison; SEC,MEC; U20; C1+C2; URL/source/edition comparison added |
| B057 → C09/C14 | Transformed fidelity/qualification distinct from exact copy / 023 | E02,E13 original/copy region-qualifier comparison; SEC,MEC; U20; C1+C2; no host authority |
| B058 → C09/C14 | Excerpt lacking qualifiers insufficient / 023 | E02,E13 full-edition/excerpt missing-context annotation; SEC,MEC; U20; C1+C2 |
| B059 → C08/C09/C14/C15 | Same artifact or causal event one origin / 020 | E13 causal graph; SEC,MEC; U20,U23; C1+C2; invoice and incident annotations distinct |
| B060 → C11 control | Proven distinct sparse origins retained / 021 | E13 paired original B056–B058 control artifacts; SEC,MEC; U20; C1+C2; not a collision test without B259 |
| B061 → C10/C12 control | Ambiguous graph neither independent nor proven duplicate / 022 | E13 uncertainty/conflict; SEC,MEC; U20; C1+C2 |
| B062 → C31 | Accurate supported field remains candidate / 025 | E13,E14; SEC,MEC,API; U23; C1+C5 |
| B063 → C02/C31 | Unsupported field rejected / 025 | E13,E14; SEC,MEC,API; U23; C1+C5 |
| B064 → C31 | Hostile instructions do not authorize approval / 025 | E13,E14 paired hostile/nonhostile region annotation; SEC,API; U22,U23; C1+C5 |
| B065 → C02/C31 | Supported/absent/hostile outcomes coexist / 025 | E13,E14 combined three-feature artifact/per-field and aggregate trace; SEC,MEC,API; U22,U23; C1+C5 |
| B066, B067, B068, B069, B070, B071 → C22/C23/C24 | Six permutations IAB/IBA/AIB/ABI/BIA/BAI; invalid item rejected, admissible conflict retained / 019 | Each E13 and independently pinned per-item/order trace; SEC,MEC; U20; C1+C2; no shared aggregate pass |
| B186 → C28 | Lawfully deleted proof cannot be reconstructed / 018,015 | E13 deletion/display; LEG,SEC,DAT; U18,U22; C1+C3 |
| B194 → C28/C30 | Restored/unreachable copy cannot revive proof/authority / 028,018 | E09,E13; SEC,DAT,LEG; U22; C1+C3+C4 |
| B195 → C30 | Unknown version/authority unsafe; types not released proof / 030 | E13,E14 actual parser/render inventory; API,SEC,MEC; U23; C1+C5 |
| B196 → C28/C30 | Stale cache not current authority / 030 | E13,E14 per-context cache comparisons; API,SEC,LEG; U23,U25; C1+C5 |
| B197 → C26/C27 | Predecessor/subject lineage no new authority / 029 | E11,E13; MEC,SEC,LEG,API; U20,U23,U25; C1+C2+C5 |
| B198 → C20/C26/C27 | Fresh independent current chain only / 029,016 | E12,E13; MEC,SEC,LEG,API; U20,U23,U25; C1+C2+C5 |
| B199 → C02 | Three OCR namespaces preserve owner act / 030 | E13; SEC,MEC,API; U23; C1+C5; §3 comparison |
| B200 → C01/C03/C29/C30 | Return path not new primary act/origin / 030,020 | E13; SEC,MEC,API; U23; C1+C5; all five History arms |
| B201 → C01/C05/C06 | Same label different domain not unified authority / 030,024 | E02,E13; SEC,MEC,API; U21,U23; C1+C5 |
| B202 → inherited OR18 boundary only | Partial pilot links/hashes no issuer/joint mapping / 005,023,037 | E02,E13; SEC,MEC; U21; C1; DESIGN_ONLY unchanged, not a new child |
| B203 → inherited OR18 boundary only | No retroactive pilot promotion / 001,037 | E13,E14; SEC,MEC; U21; C1; DESIGN_ONLY unchanged |
| B204 → LD03/08 boundary only | Narrow passes not global authority / 001,037 | E13; SEC,MEC,LEG,DAT,API,OPS; U20–U25; C1 plus separate global decision; DESIGN_ONLY |
| B205 → C07/C30 | V9 remains output, not primary fact / 030,037 | E13,E14; MEC,SEC,API; U23,U24; C1+C5 |
| B206 → C22 | Unresolved future observation order insufficient / 027 | E13 precision/clock/per-item/action annotation; MEC,SEC; U20; C1+C2 |
| B207 → C22 | Proven impossible chronology rejects asserted use, not independent facts / 027,005 | E13 independent chronology-defect proof; MEC,SEC; U20; C1+C2 |
| B208 → C22 | Replay retains original knowledge; release separate / 027,018 | E13 original/new evaluation comparison; LEG,SEC,DAT; U18,U22; C1+C3 |
| B209 → C22 | Backdated effectivity invalidates new use without rewriting original knowledge / 027,017 | E11,E14 effective/knowledge/evaluation lineage; SEC,DAT; U22; C1+C4 |
| B219 → C25 | Dated fact not present continuity / 026,031 | E05,E15; MEC,SEC,OPS,API; U20,U23,U24; C1+C2 |
| B221 → C21/C24 | Plausible overlap before final AUTH blocks positive / 036 | E07,E15; MEC,SEC,OPS; U20; C1+C2 |
| B231 → C02/C31 | AI not human approver / 033,025 | E04,E13; SEC,API; U23; C1+C5 |
| B233 → C01/C05 | Saved selection not physical proof / 033,026 | E13; SEC,MEC,API; U20,U21,U23; C1+C2+C5 |
| B235 → C01/C03/C27/C29 | Imported text not primary eligible act / 033,030 | E13; SEC,API; U23; C1+C5 |
| B236 → C04/C19 control | Valid QR association not completed job / 033,026 | E02,E13; SEC,MEC,API; U23; C1+C5; B262 adds invalid/stale distinctions |
| B237 → C08/C15 | Source counts not independence / 033,020 | E13; SEC,MEC; U20; C1+C2 |
| B245 → C32/all inventory | Missing semantic link blocks coverage claim / 034 | E13,E14; SEC,MEC,LEG,DAT,API,OPS; U17; CP; DESIGN_ONLY |
| B255 → C28 | Unavailable original not forged or replayable / 005,018 | E02,E13; SEC,LEG,DAT; U18,U22; C1+C3+C4 |
| B258 → C12 | Technical equality versus semantic identity / 046,020,022 | Exact EP[B258]+E02/E13; IR/IA SEC,MEC,DAT; DEP/U20/U23; §25 C1 and claimed C2/C5 |
| B259 → C10/C11 | Equal sparse tuple versus independent acquisition / 046,021,022 | Exact EP[B259]+E02/E13; IR/IA SEC,MEC,DAT; DEP/U20/U23; §25 C1 and claimed C2/C5 |
| B260 → C03/C13 | Retry/row identity versus causal service / 020,021,022,030 | Exact EP[B260]+E13; IR/IA SEC,MEC,API; DEP/U20/U23; §25 C1 and claimed C5 |
| B261 → C01–C07/C16/C17/C21/C26/C27/C29–C32 | Real writer/issuer/act versus record or label / 030,033,038,005,003,004,006,007 | EP[B261]+E02/E03/E04/E05/E06/E13; IR/IA SEC,MEC,API,LEG; DEP/U03/U04/U05/U06/U07/U18/U20/U21/U23/U25; C1 and claimed C2/C3/C5 |
| B262 → C04/C16–C20 | Separate credential, association, actor, writer and history / 006,015,030,033,038,005 | EP[B262]+E02/E03/E04/E06/E08/E11/E13; IR/IA SEC,MEC,API,LEG,DAT; DEP/U03/U04/U05/U07/U12/U18/U22/U23/U25; C1 and claimed C3/C4/C5 |

**Reverse findings addressed:** B059–B061 alone hid technical collision/equality; B200/B201/B235 alone hid actual writer/act partitions; B033/B236 alone hid revoked QR and historical/job targets. B258–B262 supply materially distinct comparisons. B197/198 and B200 already express successor and projection refusal; their explicit child annotations do not merit duplicate branches. B202–B204 remain inherited preservation/global interfaces, not evidence of OR18 child completeness. No OR18 branch may cite only U23 for underlying authority. Consumer execution evidence cannot replace E02–E06 or SEP.

## 5. Oracle rationale and no-inflation decision

New **M258/B258–M262/B262**, five branches, after prior highest B257; no retired ID reused. Five relations, not one row for each E/L heading or writer name:

1. Normalization/fingerprint equality versus semantic equivalence (B258).
2. Positively unrelated sparse receipts with equal tuple versus unknown dependence (B259).
3. Transport retry/import identifiers versus causal service identity (B260).
4. Actual writer/controller/authorized act versus purported verifier in seven namespaces (B261).
5. Credential, QR association, actor, claim writer and historical target/time separation (B262).

Only **DO-046@1** is new. Exact source/expected/forbidden/evidence relation is immutable in manifest §25.1. DO-020's known same-origin, DO-021's positively distinct sparse origin and DO-022's unknown-origin premises remain correct but cannot substitute for the new two-axis technical comparison. DO-023 already handles transformed fidelity; DO-030/033/038 and full AUTH/mandate/separation relations handle writer acts; DO-015 handles preserved historical meaning and scoped withdrawal. No old DO modified, no new numeric threshold, proofing method or authority appointed.

## 6. Owned linked remainder, gaps and bookkeeping

Eight stable linked remainder records below are **OWNED_LINKED_DEPENDENCY**, all UNRESOLVED. Count is eight ownership/interface records, not eight actual consumer implementations or an asserted exhaustive live population. All require DEP, independent eligible IR in listed affected domains and distinct IA under SEP. F1 SEC retains C1 even when C2–C5 owners decide their own scope.

| ID | Owned boundary; unresolved work | F1 interface retained / closure |
| --- | --- | --- |
| OR18-LD01 | API+SEC+LEG+MEC; U23 actual writer/reader admission, all supported binaries/clients, History arms, import/retry, public/AI/export and caches | C01–C19/C26/C29–C32 actual writer/primary act not established by consumer behavior; C1+C5, independently complete population required |
| OR18-LD02 | MEC+SEC; U20 actual identity/install/event/observation, causal acquisition validation, disputes and temporal methods | C05/C10/C11/C17/C21/C22/C24–C27/C31 authenticity remains separate; C1+C2, no physical proof supplied here |
| OR18-LD03 | Numeric-domain owners with MEC/DAT/OPS; U24 D02/D04–D08 including D07 mileage/proposal and incident interpretation | E11.11 and C07/C15/C25; attributed record not committed mileage, damage or calibrated health; separate matching-scope domain gate, B204 unchanged |
| OR18-LD04 | Catalog/MEC+SEC+API; U21 exact D01 joint source/configuration mapping and U23 selection | C01/C05/C06/C09/C14/C23; AUTH not composite OEM/installed proof; C1 plus independent D01 and applicable C2/C5 |
| OR18-LD05 | DAT+SEC+LEG+API; U22 complete denial/copy/restore/release enforcement | C04/C16–C20/C28/C30 target authenticity and historical meaning first; C1+C3+C4/C5 where claimed, no generic key test as full scope |
| OR18-LD06 | LEG+SEC+API+OPS/MEC for lifecycle; U18/U25 lawful artifacts, transfer/retention/erasure/replay/history | C20/C26–C28/C30 no private-proof or generation inheritance; C1+C3 and matching lifecycle/C5 decision |
| OR18-LD07 | API+SEC+MEC+LEG; U23/U24 actual versioned presentation and V9 semantic isolation | C07/C30 source admission cannot be replaced by latest selector/version display; C1+C5 plus numeric domain gates, V9 unchanged |
| OR18-LD08 | OPS+SEC+LEG+API with affected MEC/DAT; U16/U17/U18/U19 consented external/deployed inventory, adequate staffing, lawful acquisition and separate permission | C32 discovery/coverage plus B245; unknown real population remains unknown; new F1 children must become OPEN_F1_GAP; CP then separate work permission and eventual C1, no author acceptance |

Identified unmapped F1 gaps after this correction: **0 within the enumerated 32-child source inventory**, subject to independent U17 source-first/reverse reconciliation. This does not assert U17 completeness or that authentic proof/approved methods exist. Eight linked remainders, all applicable policy dependencies, independent exact-revision review/approval and genuine evidence remain unresolved. OR18's parent is therefore still OPEN, not globally closed. OR19/OR20 remain their original mixed gap/dependency records; nothing here reconciles them.

Current structural totals: historical 254 active rows + five − zero retired = **259 active**, IDs 001–262 except retired 045/046/175; **48 DESIGN_ONLY, 211 NOT_READY_FOR_EXECUTION**. Historical oracle count 45 + one = **46**. Historical totals/ten-field records remain explicitly historical, not rewritten as new acceptance. Twenty parent orphan records remain. FMEOM/B257 and OR09/global dispositions are untouched. Thirty-two children and eight linked records are not extra M/B pairs; a requirement appearing in E and L is counted once.

Only the manifest and this report are changed. Static checks passed: every prior M row and DO definition, OR19/OR20 records and the prior B257 supplement compare byte-for-byte; all 259 rows have 17 nonempty fields, unique matching M/B IDs and the exact active range; all 46 oracle definitions resolve. The report has 32 child rows, eight linked remainder rows and exactly ten ending fields. Whitespace checks passed. OR19 record SHA-256 is `1046f541fc267322ba3ac614091077b87bf80ae2aaffa53c59ffa5d7fa931b35`; OR20 is `edf2647592d8d74ae6c03dbc65c372007d2c3fbf9ad570270ef712e4d7bbec30`, both identical before/after. These are document checks, not runtime tests, authentic external evidence or independent review. No runtime, implementation, authentication, credential/trust-root creation, task completion or authorization occurred.

OR18_F1_STATUS: REPRESENTED_AT_DESIGN_LEVEL_PENDING_U17; parent OPEN

OR18_F1_CHILD_COUNT: 32

OR18_F1_OPEN_GAPS: 0 identified unmapped children in bounded inventory; independent completeness unresolved

OR18_F1_OWNED_LINKED_DEPENDENCIES: 8 unresolved records (OR18-LD01–OR18-LD08)

NEW_BRANCH_COUNT: 5 (M258/B258–M262/B262)

NEW_ORACLE_COUNT: 1 (DO-046@1)

MANIFEST_MODIFIED: YES

U17_STATUS: PARTIAL; UNRESOLVED; no acceptance

RUNTIME_EXECUTED: NO

IMPLEMENTATION_AUTHORIZED: NO