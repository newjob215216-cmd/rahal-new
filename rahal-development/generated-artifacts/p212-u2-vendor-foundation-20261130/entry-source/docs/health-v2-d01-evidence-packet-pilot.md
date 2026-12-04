# Health V2 — D01 one-target evidence packet pilot

**Read-only pilot, inspected 28 September 2026.** This is a bounded *manufacturer-publication observation packet*, not accepted D01 fitment, an installation record, a component profile or a global cohort decision. Source IDs below are **document-local**, not database IDs. The [discovery ledger](health-v2-d01-external-source-discovery.md) and [D01 acceptance rules](health-v2-d01-evidence-intake-package.md) remain distinct from this pilot. Every claimed observation below is scoped to its cited page, figure or section; no motorcycle-specific work record was inspected.

## 1. Pilot target identity

**Exactly one target: T-N5**, the migration-generated `global-kawasaki-ninja-500-2024`. The repository's seven-field manifest row is Kawasaki / Ninja 500 / 2024 / 451cc / Standard / `GLOBAL` / `en` (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:59,77-96`; `docs/health-v2-d01-external-source-discovery.md:9-18`). This is an internally curated, `IMPORTED`, explicitly **not manufacturer-verified** catalog identity (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:22-36`). No other catalog target is in this packet.

## 2. Why this target was selected

Selection concerns **inspectability only**, not motorcycle, brand, part or product quality. Compared with the other three limited search targets, T-N5 had a publicly readable manufacturer-site model/year **parts index** linking to named front-brake and front-master-cylinder pages and downloadable figures. A separate manufacturer-branded US press release describes the 2024 Ninja 500 and states 451cc, while distinguishing an ABS-equipped variant (`docs/health-v2-d01-external-source-discovery.md:26-33,118-122`). This is enough to pilot a link-chain and source-scope check. It is **not** enough to prove that the public site's `ex500grfal` is the repository's Standard / `GLOBAL` configuration, that the parts are actually installed, or that either assembly has a D01 domain.

## 3. Seven-field configuration matrix

| Dimension | Checked-in T-N5 value | What inspected public material actually states | Match state |
| --- | --- | --- | --- |
| Manufacturer | Kawasaki | Parts index/page and press release visibly identify Kawasaki; company identity is self-described in its [legal policy](https://www.kawasaki.com/en-us/about/legal-policies). | **Publisher context corroborated, not independently certified**. |
| Model | Ninja 500 | [P1](https://www.kawasaki.com/en-us/owner-center/parts/2024/ex500grfal) headings; [P4](https://content2.kawasaki.com/ContentStorage/KMC/PressReleases/765/2055db99-775c-4aed-977e-01e12a0a1c8e.pdf) title. | Text overlap; model-code-to-exact-target bridge **UNRESOLVED**. |
| Year | 2024 | P1/P2/P3 and figure titles state 2024; P4 dated 23 January 2024 and titled 2024. | Text overlap, effectivity **UNKNOWN**. |
| Engine | 451cc | P4 “2024 NINJA 500 HIGHLIGHTS” states 451cc. P1/P2/P3 do **not** themselves state displacement. | **Not established for `ex500grfal` by a scoped engineering/parts cross-reference**. |
| Variant | Standard | P4 separately describes Ninja 500 / SE and *available* ABS; P1 says “Ninja 500,” but no inspected code-to-Standard definition; the discovery ledger's manual **listing** for the same URL model code says “Ninja 500 ABS” (`docs/health-v2-d01-external-source-discovery.md:118-122`). | **UNRESOLVED**, no ABS/SE-to-Standard inheritance. |
| Market | `GLOBAL` | Parts index is a US portal and has some section qualifiers `CA`, `CN`, `US`; P4 identifies Kawasaki Motors Corp., **U.S.A.** | **UNRESOLVED**; regional material cannot prove `GLOBAL`. |
| Language | `en` | Inspected text is in English. | Language of these pages corroborated; other translations/markets **UNKNOWN**. |

No field in the repository is overwritten by this comparison. A partial text match is not accepted manufacturer design fitment.

## 4. Source authentication table

**Discovery status for every retained item = `OFFICIAL_CANDIDATE`** (the same discovery-only category used for K1–K3/K5); **authentication outcome for every item = NOT_FULLY_AUTHENTICATED**. `LINK_CHAIN_OBSERVED` indicates only that a manufacturer-branded page actually linked to the next document during this inspection. `ISSUER_SELF_ASSERTED` is weaker; neither is D03 claim verification. No source is marked `AUTHENTICATED` or `ACCEPTED_FOR_D01`.

| ID / relationship | Source title and public URL | Visible publisher, ID / scope, date / language | Link/integrity observation and authentication gap | Discovery / authentication |
| --- | --- | --- | --- | --- |
| P0 (context) | [Kawasaki Owners Center parts landing](https://www.kawasaki.com/en-us/owner-center/parts) | Kawasaki-branded owner-center landing, US `/en-us/`, English; publication/revision/effective date UNKNOWN. | Describes parts-diagram lookup, not T-N5 itself; site-level context, not independent verification of issuer identity. | `OFFICIAL_CANDIDATE` / `NOT_FULLY_AUTHENTICATED` (`ISSUER_SELF_ASSERTED`). |
| P1 (K1) | [2024 Ninja 500 parts index](https://www.kawasaki.com/en-us/owner-center/parts/2024/ex500grfal) | Heading “2024 Ninja 500”; model-code URL `ex500grfal`; Kawasaki Owners Center; English; publication/revision/effective date UNKNOWN; market `GLOBAL` not stated. | Page exposes direct links to P2/P3 figures and other sections, but this page alone does not identify 451cc or Standard. P0 is navigation context, **not an independently captured exact-model referral**. | `OFFICIAL_CANDIDATE` / `NOT_FULLY_AUTHENTICATED` (`ISSUER_SELF_ASSERTED`). |
| P2 (K2) | [2024 Ninja 500 – Front Brake](https://www.kawasaki.com/en-us/owner-center/parts/347314/2024/ex500grfal) | Figure/page ID `347314`, front-brake position; Kawasaki Owners Center, English; publication/revision/effective date UNKNOWN; exact part numbers not readable in extracted HTML table. | P1's “Front Brake” link resolves to this page; it links directly to P2F. No model-code/market/trim proof beyond the page label. | `OFFICIAL_CANDIDATE` / `NOT_FULLY_AUTHENTICATED` (`LINK_CHAIN_OBSERVED`). |
| P2F (P2 linked figure) | [Front Brake downloadable parts diagram](https://www.kawasaki.com/en-us/ownercenter/downloaddiagrampdf/347314?modelcode=ex500grfal&modelyear=2024) | PDF extract “2024 Ninja 500 / PARTS DIAGRAM Front Brake”; visible ©2026 Kawasaki Motors Corp., U.S.A.; 2024 model year **not** PDF publication year; revision/effective date UNKNOWN; English; ID `347314` via P2 link. | Extracted figure has callout numbers, but extracted “ITEM NAME / PART NUMBER / QUANTITY” list is empty; no accepted part number inferred. Visual/complete-page and origin integrity not independently checked. | `OFFICIAL_CANDIDATE` / `NOT_FULLY_AUTHENTICATED` (`LINK_CHAIN_OBSERVED`). |
| P3 (K3) | [2024 Ninja 500 – Front Master Cylinder](https://www.kawasaki.com/en-us/owner-center/parts/347313/2024/ex500grfal) | Figure/page ID `347313`, front-master-cylinder label; Kawasaki Owners Center, English; publication/revision/effective date UNKNOWN. | P1's “Front Master Cylinder” link resolves to P3; P3 links to P3F. Distinct catalog drawing **does not prove** independent physical replacement of an installed unit. | `OFFICIAL_CANDIDATE` / `NOT_FULLY_AUTHENTICATED` (`LINK_CHAIN_OBSERVED`). |
| P3F (P3 linked figure) | [Front Master Cylinder downloadable parts diagram](https://www.kawasaki.com/en-us/ownercenter/downloaddiagrampdf/347313?modelcode=ex500grfal&modelyear=2024) | PDF “2024 Ninja 500 / PARTS DIAGRAM Front Master Cylinder,” with a parts-list section; visible ©2026 Kawasaki Motors Corp., U.S.A.; revision/effective date UNKNOWN; English; linked figure ID `347313`. | Extracted list contains item/part-number fields, but no item is promoted to *installed* or *verified fit*; full visual layout and file integrity not independently validated. | `OFFICIAL_CANDIDATE` / `NOT_FULLY_AUTHENTICATED` (`LINK_CHAIN_OBSERVED`). |
| P4 (K5) | [New model press release, 2024 Ninja 500](https://content2.kawasaki.com/ContentStorage/KMC/PressReleases/765/2055db99-775c-4aed-977e-01e12a0a1c8e.pdf) | Heading “2024 KAWASAKI NINJA 500 MOTORCYCLE,” dated **23 January 2024**; issuer text Kawasaki Motors Corp., U.S.A.; English; press-folder `765`, formal edition/effective date UNKNOWN; not global. | Public PDF returned HTTP 200/application-pdf in shell; self-identified issuer, but no independently confirmed Kawasaki site→this exact PDF navigation chain or signed/hash-pinned edition. The HTTP Last-Modified observed as **18 January 2024**, preceding the printed release date: metadata difference **requires explanation**, not a finding of forgery. | `OFFICIAL_CANDIDATE` / `NOT_FULLY_AUTHENTICATED` (`ISSUER_SELF_ASSERTED`). |
| P5 (origin context, not a part source) | [Kawasaki Motors Corp., U.S.A. legal policy](https://www.kawasaki.com/en-us/about/legal-policies) | Identifies the site's policy issuer as Kawasaki Motors Corp., U.S.A.; policy effective 30 June 2026; English; this is **policy** date, not a parts-source date. | Corroborates site **self-identification**, not independent domain registrant, PDF authorship, a source revision, or commercial reuse rights. | `OFFICIAL_CANDIDATE` / `NOT_FULLY_AUTHENTICATED` (`ISSUER_SELF_ASSERTED`). |

**URL resolution check:** the public page/PDF reader returned extractable content for **all eight retained URLs** on the inspection date. A separate shell `curl -L` returned HTTP 200 `application/pdf` for P4, but all tested `www.kawasaki.com` URLs (including diagrams and policy) self-redirected with HTTP 302 until curl's 50-redirect limit; a direct shell 200 and stable redirect behavior therefore **could not be independently verified**. Treat this as an **access/validation discrepancy** to reproduce in an ordinary browser/authorized client, not as proof that the pages are absent or that their source is authenticated. Do not hide it behind the reader result. All cited links were reader-resolvable; no source bytes or passwords are committed.

## 5. Source provenance assessment

The chain **P1 → P2 → P2F** and **P1 → P3 → P3F** is directly visible in the fetched Kawasaki Owners Center pages. This is stronger than finding a PDF on an arbitrary mirror: the figure URL and its page ID come from the source page, and its text names Kawasaki Motors Corp., U.S.A. P5 self-identifies the corporate site. However, a same-site link is not an independent publisher/edition signature, and neither P1 nor P4 gives a verified model-code-to-seven-field applicability certificate. P4's `content2.kawasaki.com` and printed corporate name are suggestive but **not an independently verified publication chain**. No cryptographic digest, signed release, archival edition or verifier attestation was retained; HTTP Last-Modified is not a publication date. Therefore the packet has **partial provenance corroboration, not authenticated D01 evidence** (`docs/health-v2-d01-evidence-intake-package.md:123-130`).

## 6. Exact source scope

P1/P2/P2F/P3/P3F say **2024 Ninja 500**, front brake/master-cylinder or other index titles, and use `ex500grfal` in the URL. P4 says **2024 Ninja 500**, **451cc**, and separates some ABS and SE variants in its prose; its issuer is US-based. Neither publication states `GLOBAL` exact applicability or a documented mapping from `ex500grfal` to the repository's Standard variant/engine/market. P2F/P3F ©2026 is a copyright/date-of-rendering observation only, not evidence of a 2026 model or a superseding revision. Part diagrams and press material are different document types: a technical press description is not a slot-specific replacement procedure, and a listed drawing is not a completed installation (`docs/health-v2-d01-evidence-intake-package.md:79-91`).

## 7. Component and assembly observations (not acceptance)

Each row is an **observed publication fact**, not accepted engineering fitment. “Source-text observed, scope unresolved” is a qualitative record of what was visible; it is not a numeric confidence level, independent authentication or a physical-condition claim.

| Observation | Exact source location | Narrow claim actually visible | Scope/status and unresolved ambiguity |
| --- | --- | --- | --- |
| O1 | [P4](https://content2.kawasaki.com/ContentStorage/KMC/PressReleases/765/2055db99-775c-4aed-977e-01e12a0a1c8e.pdf), “2024 NINJA 500 HIGHLIGHTS” (PDF page not asserted from text extraction) | Publication describes 451cc parallel-twin engine. | **Source-text observed; scope unresolved** for `ex500grfal`, Standard and `GLOBAL`; no individual engine identity or measured condition. |
| O2 | [P4](https://content2.kawasaki.com/ContentStorage/KMC/PressReleases/765/2055db99-775c-4aed-977e-01e12a0a1c8e.pdf), “2024 NINJA 500 HIGHLIGHTS” and “BRAKES AND WHEELS” sections | Press material describes a front disc brake and says ABS is available on ABS models; it refers to front master cylinder and Nissin ABS control unit for ABS variants. | **Source-text observed; variant applicability unresolved**; do not assign the ABS unit to the Standard target. Press description is not a serviceable assembly definition. |
| O3 | [P1](https://www.kawasaki.com/en-us/owner-center/parts/2024/ex500grfal), “Front Brake” and “Front Master Cylinder” linked sections; [P2](https://www.kawasaki.com/en-us/owner-center/parts/347314/2024/ex500grfal), figure `347314` | The index separates named front-brake and front-master-cylinder *drawings* and links the front-brake figure. | **Source-text observed; physical assembly boundary unresolved**; two drawings do not prove two independent replaceable installed units. |
| O4 | [P2F](https://www.kawasaki.com/en-us/ownercenter/downloaddiagrampdf/347314?modelcode=ex500grfal&modelyear=2024), “PARTS DIAGRAM Front Brake” heading and figure callouts | Figure identifies a front-brake drawing for a 2024 Ninja 500. | **Source-text observed; figures/parts-list integrity unresolved**; extracted list lacks item/part-number rows. No claimed OEM part ID or actual front-brake fitment. |
| O5 | [P3F](https://www.kawasaki.com/en-us/ownercenter/downloaddiagrampdf/347313?modelcode=ex500grfal&modelyear=2024), “PARTS DIAGRAM Front Master Cylinder” and following “PARTS LIST” section | Download has a labeled front-master-cylinder drawing and a parts-list section. | **Source-text observed; applicability/serviceability unresolved**; printed part-number appearance is not proof of the bike's installed item, aftermarket/OEM state or generation. |
| O6 | [P1](https://www.kawasaki.com/en-us/owner-center/parts/2024/ex500grfal), section headings “Rear Brake,” “Front Wheel,” “Rear Wheel/Chain,” “Generator,” “Radiator,” “Suspension/Shock Absorber” | Additional *catalog index search leads* exist. | **Index-only observation**; those individual figures/procedures were **not** reviewed in this pilot. No conclusion about battery, regulator, cooling fan, steering or their fitment. |

No wear-life number, weight, percentage, quality inference, component-level physical condition or primary-domain score was generated.

## 8. Design-fitment findings

`DESIGN_FITMENT = UNRESOLVED for T-N5`. The chain supplies a plausible **model/year/position drawing lead**, and P4 supplies a **451cc model-family lead**, but no independent claim has reconciled P1's model code with **451cc + Standard + GLOBAL + en** at the figure's effective revision. A catalog figure for a regional bike may eventually support a *scoped design-only* conclusion; it currently cannot establish exact T-N5 fitment. No part-number match, qualified mechanical signoff, authenticated manufacturer effectivity or explicit broader-market statement is recorded (`docs/health-v2-d01-evidence-intake-package.md:79-87`). The PDF's catalog part list is not an installation list.

## 9. Actual-installation status

`ACTUAL_INSTALLATION = NOT_DISCOVERED / NOT_ACCEPTED`. There is no particular motorcycle identity, bike-specific part/serial, authorized inspection, work order, installation date or mileage. A public diagram, spec/press release, OCR rendering or part-number field cannot prove that a component is installed or measure its condition. This packet does not seek owner or workshop private records.

## 10. Physical-identity status

`PHYSICAL_IDENTITY = UNRESOLVED`. The *labels* “front brake” and “front master cylinder” are publication subjects, not an adjudicated physical unit and distinct replacement boundary. Item/part IDs in P3F are **document fields**, not authenticated real-bike identities or OEM status; none is assigned to an installed instance. Need a scoped complete catalog edition, assembly callouts, official service/replacement instructions, verified part identity and qualified boundary review before treating either subject as a D01 physical component.

## 11. Lifecycle-generation status

`LIFECYCLE_GENERATION = UNKNOWN`. No bike instance, slot-assigned installed unit, date/mileage anchor, predecessor removal, successor installation or scoped transition evidence was collected. No generation ordinal is inferred from model year; no predecessor proof can become successor proof (`docs/health-v2-d01-evidence-intake-package.md:89-91`).

## 12. Ambiguous assemblies

- **Brake master cylinder vs brake hydraulics/ABS:** P2/P3 drawings and P4's ABS-variant prose raise separability and hydraulic/electronic boundary questions, but do not answer replaceability or authoritative Health domain. `REQUIRES_MECHANICAL_REVIEW`, subject to validated Standard/ABS scope.
- **Generator vs regulator/charging:** P1 has a “Generator” index heading only; no regulator, stator, charging-controller drawing or procedure inspected. `UNKNOWN`, not an established assembly boundary.
- **Cooling, steering, integrated control:** a “Radiator” and suspension index entry is not evidence for cooling fan, steering electronics, or integrated control. `UNKNOWN`.

No secondary relationship is scored or populated. `PRIMARY DOMAIN = UNDECIDED` (`docs/health-v2-d01-evidence-intake-package.md:38-54,55-73`).

## 13. Supersession evidence

`NO_SCOPED_SUPERSESSION_SOURCE_FOUND_IN_THIS_PILOT`. No old/new OEM notice, effective date, directional substitution or variant/market scope was inspected for these assemblies. Do not infer equivalence from a listed number, visually similar drawing, repository category, marketing wording or a later copyright line. No replacement equivalence is accepted (`docs/health-v2-d01-evidence-intake-package.md:93-96`).

## 14. Conflicts and non-matching claims

**Material unresolved scope mismatch:** repository row `Standard / GLOBAL` versus US-context source pages and a P4 publication that distinguishes ABS versions; P1's `ex500grfal` has no reviewed exact mapping to the row. The earlier discovery also notes [K4](https://www.kawasaki.com/en-us/owner-center/service-manuals/2024/EX500GRFAL), a **listing only** headed “2024 Ninja 500 ABS” at the same model-code URL while P1 says “2024 Ninja 500.” K4 is **not retained as a service manual**, and its title is recorded as a potential variant conflict for later catalog review—**not** resolved in favor of either page. The P2F/P3F ©2026 versus P4's printed 2024 date and P4's HTTP Last-Modified before its printed release date are **metadata differences**, not proven competing part/fitment claims. Preserve all and seek scoped revision/issuer evidence; do not select the newest-looking page (`docs/health-v2-d01-evidence-intake-package.md:103-105`).

## 15. Copyright and licensing constraints

Only URLs, titles, figure IDs, short descriptions and metadata appear here. No full copyrighted diagram, manual or PDF was copied to the repository, reproduced or redistributed. Public fetching is not a license for permanent commercial storage, unbounded reuse or full figure reproduction; relevant site [terms/policy](https://www.kawasaki.com/en-us/about/legal-policies) need a rights review. P4 is a public press release but reuse/archival terms beyond public reading remain UNKNOWN. K4's full service manual is a paid/listed item and was **not** acquired; do not bypass access restrictions.

## 16. D03 verification dependencies

An independent reviewer must confirm the publisher's actual control of each origin, **P1→figure edition and exact URL/model-code scope**, authenticity/integrity of the particular PDF bytes, revision/effective dates, and whether HTML omission of P2F parts rows reflects the underlying PDF or extraction. Verify P4's origin and release metadata separately; explain the Last-Modified/printed-date difference. Reconcile K4's ABS label with P1 model-code scope without treating a label as verifier attestation. D03 must specify verification independence and per-claim eligibility before promoting a parts callout to design fitment; OCR or AI extraction alone cannot do it (`docs/health-v2-open-decision-closure-readiness.md:25-30`).

## 17. D09 privacy and replay dependencies

This packet contains only public-source metadata and **no personal motorcycle/workshop records**. If a later installed-bike packet is collected, restrict access to authorized bike/item/epoch claims and exclude owner/contact/location/payment fields; define lawful retention, transfer/redaction, deletion and whether an older signed decision can still be replayed after source access is lost. Pin the accessible source edition and reviewer decision without saving full restricted manual bytes. D09 remains independently open; a public diagram cannot resurrect removed private prior-owner proof (`docs/health-v2-d09-manifest-privacy-replay-closure-audit.md:33-51`).

## 18. Mechanical-review requirements

Qualified manufacturer/catalog and mechanical reviewers must (a) reconcile `ex500grfal` and all seven migration dimensions, especially Standard versus ABS and US versus `GLOBAL`; (b) inspect lawful complete edition/figures and service/replacement procedures for actual front brake and master-cylinder assembly boundaries; (c) assess whether hydraulic, electrical and ABS units are distinct serviceable subjects; (d) record only one supported proposed primary Health domain per genuine physical item and **non-scoring** secondary links; (e) document conflicts, versions and excluded market/variant scopes. A reviewer must explicitly withhold claims outside the authenticated scope rather than extrapolate (`docs/health-v2-d01-evidence-intake-package.md:38-54,97-105`).

## 19. Explicit UNKNOWN / UNRESOLVED fields

`GLOBAL` scope; `ex500grfal` → repo Standard/451cc mapping; Standard vs ABS identity; exact regional availability; publisher chain independent of site self-description; PDF digest/origin signature; drawing revisions/publication/effective dates; figure page/parts-table completeness for P2F; per-part valid fitment and genuine/aftermarket state; physically separate serviceable hydraulic/control unit; installation evidence and coordinates; bike identity, slot instance and generation; old/new supersession; domain and non-scoring relationships; D03 and D09 approvals. **None** defaults to true from document visibility. An absent installation source is not `NOT_APPLICABLE`.

## 20. Final D01 pilot decision and validation

**`PILOT_PACKET_PARTIALLY_AUTHENTICATED`**: the directly observed manufacturer-branded index→figure link chain and source-specific titles/issuer statements support a reviewable **partial provenance trail**, but issuer/document integrity and exact seven-field scope remain unverified. “Partially authenticated” describes the *packet's preparation state*, **not** that any individual source has met D03 authentication or that design fitment is accepted. The packet is **not fully accepted** and is not yet sufficient for a favorable D01 mapping decision. An independent review could use these pointers to reproduce and then authenticate the chain; it must not reuse them as installed-part facts.

Validation performed: exactly one repository search target; all eight retained public URLs yielded content in the public reader, while direct shell access to `www.kawasaki.com` encountered the disclosed 302 loop and P4 returned HTTP 200; every retained row has **one** discovery status and one explicit authentication outcome; no copyrighted document was copied into the repository. **Exact files changed:** `docs/health-v2-d01-evidence-packet-pilot.md` (new); no production file changed.

- D01 global closure: **OPEN**
- D02: **OPEN**
- D03: **OPEN**
- No production Health V2 formula changed.
- No production component profile created.
- No primary domain approved.
- No actual installation claim accepted without bike-specific evidence.