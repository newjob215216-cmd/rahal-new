# Health V2 — D03 claim-level authentication gate for T-N5

## 1. Scope

**Read-only gate, checked 28 September 2026.** One target only: repository ID `global-kawasaki-ninja-500-2024`, manifest Kawasaki / Ninja 500 / 2024 / 451cc / Standard / `GLOBAL` / `en` (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:59,77-96`). Evaluate the existing [pilot packet](health-v2-d01-evidence-packet-pilot.md)'s **P1, P2, P2F, P3, P3F, P4 and P5**. The [earlier K4 listing](health-v2-d01-external-source-discovery.md) is consulted **only** to test the ABS-label discrepancy; it is not an acquired service manual. All below are *public document observations*, not bike-specific evidence. The pilot's `PILOT_PACKET_PARTIALLY_AUTHENTICATED` was a preparation state, **not** a D03 authentication result.

## 2. Claim-level authentication matrix

Each row retains a **discovery status** of `OFFICIAL_CANDIDATE`; `NOT_FULLY_AUTHENTICATED` in the last column means the claim has **not** passed independent D03 source/issuer authentication. `OBSERVED_LINK` confirms a live hyperlink between same-site pages, **not** OEM applicability. All `UNKNOWN` metadata is explicitly unproven, not a wildcard.

| Source / narrow claim | Exact origin / URL | Issuer, code, year, market, variant, engine | Identifier, revision/effective date, integrity/access | Independent verification and D03 claim outcome |
| --- | --- | --- | --- | --- |
| **P1**: a parts index is headed “2024 Ninja 500” and links front-brake and master-cylinder drawings | [Kawasaki Owners Center index](https://www.kawasaki.com/en-us/owner-center/parts/2024/ex500grfal) | Page identifies Kawasaki context; URL code `ex500grfal`; year **2024** and model **Ninja 500** stated; market **NOT_STATED** (portal `/en-us/` is regional context); variant **NOT_STATED**; 451cc **NOT_STATED**; English displayed. | Parts index, edition/revision/effectivity **UNKNOWN**; direct shell HTTP check self-redirected; public page reader extracted headings/links. | Page text and outgoing links independently *re-readable via public reader*, but publisher control/edition **not independently authenticated**. `OFFICIAL_CANDIDATE` / `NOT_FULLY_AUTHENTICATED`. |
| **P2**: separate “Front Brake” **drawing title**, not a physical-component decision | [Kawasaki page, figure 347314](https://www.kawasaki.com/en-us/owner-center/parts/347314/2024/ex500grfal) | Same portal; URL `ex500grfal`; heading “2024 Ninja 500 - Front Brake”; **market/variant/engine NOT_STATED**; English. | Figure ID `347314`; revision/effectivity **UNKNOWN**; HTML extraction showed no item-number rows. | P1→P2 `OBSERVED_LINK`; direct curl still loops. Claims limited to title/link, **not** fitment or assembly unit. `OFFICIAL_CANDIDATE` / `NOT_FULLY_AUTHENTICATED`. |
| **P2F**: front-brake **figure title/callout headings**, not a verified installed part list | [P2's downloadable PDF](https://www.kawasaki.com/en-us/ownercenter/downloaddiagrampdf/347314?modelcode=ex500grfal&modelyear=2024) | PDF text names Kawasaki Motors Corp., U.S.A.; URL model code `ex500grfal`, heading “2024 Ninja 500 / PARTS DIAGRAM Front Brake”; **market/variant/engine NOT_STATED**; English. | Linked ID `347314`, visible ©2026 (not edition/effective date); returned extract has callout numbers and empty item/part/qty list; complete bytes/visual figure **not independently validated**; curl self-redirect. | P2→P2F `OBSERVED_LINK`, title re-readable; no signed file/digest or independently established publisher control. `OFFICIAL_CANDIDATE` / `NOT_FULLY_AUTHENTICATED`. |
| **P3**: separate “Front Master Cylinder” **drawing title**, not replaceability proof | [Kawasaki page, figure 347313](https://www.kawasaki.com/en-us/owner-center/parts/347313/2024/ex500grfal) | Same portal; URL `ex500grfal`; heading “2024 Ninja 500 - Front Master Cylinder”; **market/variant/engine NOT_STATED**; English. | Figure ID `347313`; revision/effectivity **UNKNOWN**; HTML item table extraction empty; curl self-redirect. | P1→P3 `OBSERVED_LINK`; no independently verified publication edition or actual unit boundary. `OFFICIAL_CANDIDATE` / `NOT_FULLY_AUTHENTICATED`. |
| **P3F**: front-master-cylinder figure title; parts-list content **not stable across reader extractions** | [P3's downloadable PDF](https://www.kawasaki.com/en-us/ownercenter/downloaddiagrampdf/347313?modelcode=ex500grfal&modelyear=2024) | PDF text names Kawasaki Motors Corp., U.S.A.; code `ex500grfal` in linked URL, heading “2024 Ninja 500 / PARTS DIAGRAM Front Master Cylinder”; **market/variant/engine NOT_STATED**; English. | Linked ID `347313`; visible ©2026 only; revision/effective date **UNKNOWN**; current extraction includes headings/callouts but **no rows**, whereas prior pilot reader extraction included some rows (`docs/health-v2-d01-evidence-packet-pilot.md:37-38`). Direct PDF bytes inaccessible to curl due loop; cannot tell if PDF changed or extractor varied. | P3→P3F `OBSERVED_LINK`; **part-list completeness/integrity UNRESOLVED**, no authenticated part-number claim. `OFFICIAL_CANDIDATE` / `NOT_FULLY_AUTHENTICATED`. |
| **P4**: US press release describes **2024 Ninja 500, 451cc**, with ABS on ABS variants | [Kawasaki-hosted PDF](https://content2.kawasaki.com/ContentStorage/KMC/PressReleases/765/2055db99-775c-4aed-977e-01e12a0a1c8e.pdf) | PDF self-identifies Kawasaki Motors Corp., U.S.A.; **no `ex500grfal` stated**; model/year printed; 451cc in “2024 NINJA 500 HIGHLIGHTS”; ABS variants in “BRAKES AND WHEELS”; US publisher, **GLOBAL NOT_STATED**; English. | Dated **2024-01-23**; URL release folder `765`, formal document ID/revision/effectivity **UNKNOWN**; direct GET returned **HTTP 200 application/pdf, 802499 bytes**, SHA-256 `eff14ea9292be7a3cfcf9615b244d403bf2e9ee35285f0d4916bb9232709de3d` at check; Last-Modified **2024-01-18** (earlier than printed date). Hash establishes *these fetched bytes*, not authorship or timeless edition. | Public download and exact-byte fingerprint independently repeatable **for this retrieval**, but no validated Kawasaki publication-navigation/signature/issuer chain to this PDF. Scope to model family, **not code**. `OFFICIAL_CANDIDATE` / `NOT_FULLY_AUTHENTICATED`. |
| **P5**: corporate-policy page self-identifies site operator | [Kawasaki legal policy](https://www.kawasaki.com/en-us/about/legal-policies) | Says Kawasaki Motors Corp., U.S.A. is policy issuer for its services; **model code/year/market/variant/engine NOT_STATED**; English. | Policy effective **2026-06-30**, **not** a parts-source revision; legal text visible in public reader, shell curl self-redirect. Access/reuse terms require separate review. | Self-identification helps explain site context, **does not independently establish** origin, editorial control or technical truth for P1–P4. `OFFICIAL_CANDIDATE` / `NOT_FULLY_AUTHENTICATED`. |

The P1/P2/P2F/P3/P3F links are one **source family**, not five independent manufacturer attestations. P4's digest, P5's policy and matching branding are separate *observations*, not a D03-authenticated three-source consensus.

## 3. Publisher/source chain

Public reader traversal reproduced **P1 → P2 → P2F** and **P1 → P3 → P3F**: P1 directly advertises the two named section links; P2/P3 expose the respective PDF download URL. The PDFs self-label Kawasaki and figure subjects; P5 claims the site's operator is Kawasaki Motors Corp., U.S.A. This is a **partially corroborated website-to-document referral**, not an independently authenticated publisher identity or signed revision. P4 comes from `content2.kawasaki.com` and self-identifies that corporation in its release text; **no independently verified publisher-controlled page linking this exact PDF** was established in this pass. No outside retail fiche or search snippet was promoted into the chain. To complete it, an accountable D03 verifier must confirm corporate domain/source ownership by an authorized channel, edition and source issuance for each figure/PDF, access terms and any claimed technical scope (`docs/health-v2-d03-evidence-verification-closure-audit.md:5-17,133-155`).

## 4. Seven-field configuration verification

The field states below concern whether **`ex500grfal` maps to the repository's complete target**, not whether P4 independently describes a similarly named model. Allowed states only: `CONFIRMED`, `UNRESOLVED`, `CONTRADICTED`, `NOT_STATED`. `CONFIRMED` for year/model/language is **limited to this source text/URL context**, not D03 authentication of the complete configuration.

| Repository target field | State | Precise basis and limit |
| --- | --- | --- |
| Manufacturer = Kawasaki | **CONFIRMED** (self-described source context) | P1 and linked pages identify Kawasaki; P5 identifies site operator. External issuer verification still outstanding. |
| Model = Ninja 500 | **CONFIRMED** (page label only) | P1/P2/P3 and figures explicitly say Ninja 500 at URL code; not a global fitment certificate. |
| Year = 2024 | **CONFIRMED** (page label only) | P1/P2/P3 headings and PDF titles, code URL year; revision/effective year unknown. |
| Engine = 451cc | **UNRESOLVED** for this code | P4 says 451cc for the model family but **does not name `ex500grfal`**; P1–P3F do not state displacement. |
| Variant = Standard | **UNRESOLVED** | P1 generic model heading; K4 same-code listing says ABS; P4 separates available ABS/SE versions without mapping code. No official code→Standard statement found. |
| Market = `GLOBAL` | **UNRESOLVED** | US portal/issuer and some regional qualifiers are not a worldwide homologation or multi-market declaration. `GLOBAL` not stated for this code. |
| Language = `en` | **CONFIRMED** (publication language only) | Inspected P1–P5 excerpts in English; does not establish equivalence to all translated specifications. |

**Composite mapping `ex500grfal → 2024 / Ninja 500 / 451cc / Standard / GLOBAL / en = UNRESOLVED`.** None of these text confirmations alone makes the catalog identity manufacturer-verified or accepted.

## 5. Model-code interpretation

P1/P2/P3 URLs explicitly use `ex500grfal` as a selector, and the PDF download query repeats it; this proves the site's **request/context label**, not a manufacturer-authenticated translation to engine, trim, market or installed assembly. P4 does **not** print that code. The repository builds `global-kawasaki-ninja-500-2024` from a curated slug/year, **not** from Kawasaki's model-code mapping (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:59,77-96`). A later reviewer needs an OEM model-code/VIN or official catalog edition mapping code→specific year/engine/variant/market, plus explicit broader-country effectivity if claiming `GLOBAL`. Similar appearance or third-party code listings cannot fill this gap.

## 6. Standard versus ABS versus SE

P1 titles `ex500grfal` “2024 Ninja 500,” with **no trim assertion**. [K4's official-site manual **listing**](https://www.kawasaki.com/en-us/owner-center/service-manuals/2024/EX500GRFAL) titles the same URL-code context “2024 Ninja 500 ABS,” while listing a shared “EX500G/H/J” service manual; the manual's *contents were not accessed* (`docs/health-v2-d01-external-source-discovery.md:121`). P4 explicitly mentions Ninja 500 and SE as different packages and says an ABS control unit applies to **ABS models**, but does not map either to `ex500grfal`. These are a real **label/scope discrepancy**, not proof that P1 is non-ABS or that K4 definitively determines the code. The generic title could omit trim or the manual listing could cover multiple versions; **neither hypothesis is established**. Official same-code parts diagrams for brakes and master cylinder cannot tell whether an ABS modulator is present on the target bike. `Standard = UNRESOLVED`; `ABS/SE status = UNRESOLVED`; do not inherit ABS or SE parts to the repository row. Keep K4 as comparison only, not a retained service-manual source.

## 7. Market applicability

`GLOBAL` is a literal value in RAHAL's **internally curated** 0035 row; it is not an OEM assertion (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:22-36,59`). P1's US URL and labels such as “Frame(CN,US)” and “Fuel Evaporative System(CA)” show **regional variation inside the catalog**, not uniform global fitment. P4 is a US-corporation release. Exact market(s) for `ex500grfal` and effectivity of P2/P3F are **UNRESOLVED**; other countries, standards and language variants are **NOT_STATED**. Do not substitute US for GLOBAL, or the reverse, without a scoped OEM declaration.

## 8. Front-brake assembly boundary

The **catalog drawing subject** is explicitly “2024 Ninja 500 - Front Brake” in [P2, figure `347314`](https://www.kawasaki.com/en-us/owner-center/parts/347314/2024/ex500grfal); [P2F](https://www.kawasaki.com/en-us/ownercenter/downloaddiagrampdf/347314?modelcode=ex500grfal&modelyear=2024) repeats the title and callouts. The **physical assembly identity** is not settled: incomplete part-list extraction and lack of independently verified model-code/market/variant mapping prevent saying which precise physical brake item belongs to T-N5. The **serviceability/replacement boundary** is also unknown: no scoped official procedure, replacement unit definition or bike work record was inspected. A drawing's heading alone cannot prove an independently replaceable component or one primary Health domain. `DESIGN_FITMENT = UNRESOLVED`; `PHYSICAL_IDENTITY = UNRESOLVED`.

## 9. Front-master-cylinder boundary

The **catalog drawing subject** is explicitly “2024 Ninja 500 - Front Master Cylinder” in [P3, figure `347313`](https://www.kawasaki.com/en-us/owner-center/parts/347313/2024/ex500grfal); [P3F](https://www.kawasaki.com/en-us/ownercenter/downloaddiagrampdf/347313?modelcode=ex500grfal&modelyear=2024) repeats it. The pilot once saw extracted parts-list items; repeat extraction returned **headings without item/part rows**. This is an **integrity/completeness uncertainty in the observed extraction**, not evidence the manufacturer changed the underlying publication. Its **physical assembly boundary versus hydraulic reservoir, sensor, front brake and ABS system** is unreviewed. Its **independent serviceability/replacement boundary** is not established by a separate drawing. No part number, OEM/aftermarket state or actual installed generation is authenticated from this PDF. `DESIGN_FITMENT = UNRESOLVED`; `PHYSICAL_IDENTITY = UNRESOLVED`.

## 10. Source integrity and access findings

All **seven focused URLs** (P1, P2, P2F, P3, P3F, P4, P5) returned readable public-reader content during this gate. Direct shell `curl -I` to P1 returned **302 Location equal to the same HTTPS URL**; `curl -L` previously reached a **50-redirect limit** for `www.kawasaki.com` pages/diagrams/policy. Cause is **UNKNOWN** (do not assert a server, proxy, or authentication cause). This prevents direct shell byte capture/hash for P2F/P3F and independent normal-client 200 confirmation; it **does not** erase what was read in the public reader, but **does block a completed integrity/authentication finding** for those sources. P3F extraction varied between prior pilot and this gate; compare complete bytes in an authorized browser or official publisher copy before relying on any part-number line.

P4, unlike `www` pages, returned **HTTP 200 `application/pdf`, 802499 bytes**, with retrieval SHA-256 `eff14ea9292be7a3cfcf9615b244d403bf2e9ee35285f0d4916bb9232709de3d`; this pins **one obtained byte sequence**, not its authorized authorship or future editions. Its HTTP Last-Modified **2024-01-18** predates the PDF's printed **2024-01-23** release date. Preserve both metadata claims; do not declare a forgery or silently prefer either timestamp. P2F/P3F ©2026 is not a verified revision/effective date. No full copyrighted PDF/manual is added to the repository; URLs and short observations only. Public access does not grant redistribution or production-corpus rights. Reproduction/access restrictions and independent issuance checks remain open.

## 11. Supersession findings

Neither the focused drawings, press release nor legal policy states an authenticated **old part → new part** directional supersession with effective date, part identities and market/variant scope. `SUPERSESSION = NOT_ESTABLISHED`, not “no supersession exists.” Do not treat repeated callouts, a PDF copyright, part-number appearance or apparent sameness between drawings as an official replacement/equivalence notice (`docs/health-v2-d01-evidence-intake-package.md:93-96`).

## 12. Conflicts

1. **Trim label conflict/potential scope difference:** P1 “Ninja 500” vs K4 “Ninja 500 ABS” for same code context; P4 says ABS exists on particular variants, but no mapping. Keep both titles as issued; adjudication requires official model-code mapping, not newest-page selection.
2. **Document/extraction discrepancy:** prior P3F reader returned parts-list entries; current reader only headings. No byte-level comparison of those two observations is possible here. Do not infer publisher revision or authenticity failure from text extraction alone.
3. **Metadata date discrepancy:** P4 printed release date versus earlier HTTP Last-Modified; these may describe different events but their relationship is unverified. ©2026 figures do not automatically supersede a 2024 press release.
4. **Scope mismatch rather than direct factual contradiction:** RAHAL `GLOBAL / Standard / 451cc` and US-context publisher material that does not bind those values to `ex500grfal`. Preserve absence of scope; no `GLOBAL` promotion.

## 13. Remaining UNKNOWN / UNRESOLVED fields

Issuer independence for P1–P5 and P4's exact publication chain; P2F/P3F complete bytes and revision; PDF extraction variability; effective market and date; official `ex500grfal`→451cc/Standard/ABS/SE mapping; GLOBAL applicability; each exact part's design fitment/OEM state; physical assembly identity and replacement/serviceability of brake and master cylinder; ABS controller applicability; directional supersession; particular bike/owner epoch; installation date/mileage; generation/predecessor/successor; expert-reviewed one-domain mapping and non-scoring links; D03 verifier eligibility, legal rights and D09 replay permissions. Missing facts stay unknown, not `NOT_APPLICABLE` or positive condition.

## 14. D03 decision

**`D03_PARTIALLY_VERIFIED`** — only the *public reader's repeatable source-text/link observations* and P4's present-time downloaded-byte fingerprint are corroborated. No P1–P5 source is individually D03-`AUTHENTICATED` for exact manufacturer applicability, and P4's digest does not establish issuer origin. `D03_AUTHENTICATED_FOR_SCOPED_CLAIMS` is **not** asserted: publisher/edition independence, `www` PDF integrity and claim scope remain unresolved. `D03_NOT_AUTHENTICATED` would obscure the reproducible partial link/byte checks, but this middle state must never be used as a permission to promote the claims. Independent catalog/verification reviewers must reproduce normal-client access, pin issuer-controlled editions/digests, investigate the PDF-list variance and reconcile official model-code/market/variant applicability before a subsequent gate.

**Separate outcome ledger:** `SOURCE_AUTHENTICITY = PARTIAL_LINK/SELF_ASSERTION_ONLY`; `CONFIGURATION_APPLICABILITY = UNRESOLVED`; `DESIGN_FITMENT = UNRESOLVED`; `PHYSICAL_IDENTITY = UNRESOLVED`; `ACTUAL_INSTALLATION = NOT_DISCOVERED`; `LIFECYCLE_GENERATION = UNKNOWN`; `PRIMARY_DOMAIN = UNDECIDED`. None inherits D03's partial decision.

## 15. D01 implications

The T-N5 pilot can be used as an **audit trail of candidate publications**, not as an accepted configuration or authoritative component map. Since `ex500grfal → Standard + 451cc + GLOBAL` remains **UNRESOLVED**, the explicit D01 acceptance gate is not met (`docs/health-v2-d01-evidence-intake-package.md:79-91,153-174`). Distinct “Front Brake” and “Front Master Cylinder” catalog headings cannot yet establish two separately replaceable installed items, nor support primary-domain approval. No source proves actual bike installation or measured condition; no subscription, AI, V9 or production Health behavior changes.

D01 global closure: OPEN

D02: OPEN

D03: D03_PARTIALLY_VERIFIED

No production formula changed.

No component profile created.

No actual installation accepted.

No primary domain accepted unless explicitly supported.