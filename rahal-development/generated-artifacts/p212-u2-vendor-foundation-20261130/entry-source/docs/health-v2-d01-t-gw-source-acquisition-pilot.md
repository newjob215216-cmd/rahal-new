# Health V2 — T-GW exact identity and source-acquisition pilot

## 1. Scope

**Read-only, bounded public-source inspection, 28 September 2026.** This examines **T-GW only**, following the [next-target selection](health-v2-d01-next-target-selection.md). Honda-authored/controlled material is preferred; a public listing, owner manual or family specification is not an installed-component claim. No catalog, D03, Health, schema or production behavior is changed. The newly inspected Honda News source introduces a **material identifier discrepancy** that was not resolved in the target-selection report; this pilot records it rather than retroactively editing that earlier selection.

## 2. Exact T-GW target

The imported repository row `global-honda-gold-wing-tour-2024` is **Honda / Gold Wing / 2024 / 1833cc / Tour / `GLOBAL` / `en`** (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:53,77-96`). Its stored `GLOBAL` value and division of “Gold Wing” (model) from “Tour” (variant) are **RAHAL catalog values**, not automatically manufacturer-certified dimensions (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:22-36`). A Honda sheet calls a product “Gold Wing Tour”; the name overlap is useful for search, not proof that Honda endorses RAHAL's exact seven-field representation.

## 3. G1 source identity

**G1** is Honda Powersports' [“2024 GOLD WING TOUR SPECIFICATIONS*”](https://powersports.honda.com/api/custom/downloads/specs?category=touring&segment=motorcycle&trim=GL1800R&year=2024), served through the `powersports.honda.com` specifications-download endpoint. The publicly readable extraction has a **HONDA** mark; under ENGINE it gives **1833cc**, under DRIVETRAIN **six-speed manual**, and under OTHER **Model ID `GL1800R`**. These are **on the same sheet**, not a code inferred from the query string alone. Title/model year **2024**; text language **English**; US EPA/CARB emissions statement, but **no express GL1800R market or worldwide-effectivity statement**. Specific publication ID beyond the URL/printed title, issue date, revision, effective date, author signature and immutable edition **UNKNOWN**. Direct shell `curl -I` and GET to G1 returned **HTTP 403 text/html** at inspection, while the public page/PDF reader extracted the sheet's text. **No direct byte hash or normal-shell HTTP 200 confirmation is available**; the 403/readable discrepancy limits integrity/authentication, not the fact that text was observable by the reader. The query's `trim=GL1800R&year=2024` and the PDF's “Model ID” row agree, but a matching parameter is not a cryptographic proof of issuance.

## 4. GL1800R configuration mapping

**G1 explicitly groups** `GL1800R`, **2024**, “Gold Wing Tour,” **1833cc**, and **six-speed manual** in its title/rows. This is a **scoped manufacturer-branded document claim**, not final RAHAL configuration acceptance. A second manufacturer news publication, [Honda News “2024 Honda Gold Wing Specifications,” dated 27 October 2023](https://hondanews.com/en-US/powersports/releases/release-17db0ac392e05757a316a01194022e82-2024-honda-gold-wing-specifications) (**H1**), places **“Gold Wing Tour (GL1800P)”** in its 2024 model table, with **1,833cc** common engine and a six-speed manual Tour column. H1 also names distinct **Tour DCT (`GL1800DP`)** and **Tour Airbag DCT (`GL1800DAP`)** columns. Its Tour/manual identifier **differs from G1's `GL1800R`**. Both are manufacturer-branded publications about a 2024 Gold Wing Tour/manual offering; no checked primary source explains whether the code difference reflects an edition error, regional/year designation, changed effectivity or some other distinction. **Keep G1's and H1's claims separate; do not choose one by apparent recency.** In particular, H1 cannot be treated as a GL1800R-specific parts or market reference.

## 5. Seven-field configuration matrix

“Observed in G1” is a **publication claim**; an exact code mapping remains conditional on resolving G1/H1 and authentication. “UNRESOLVED” never defaults to the repository value.

| Field / RAHAL value | Public material and pilot status |
| --- | --- |
| Manufacturer **Honda** | G1 visibly says HONDA, H1 is on Honda News; issuer/domain independently signed or certified **NOT VERIFIED**. |
| Model **Gold Wing** | G1/H1 call the combined product **Gold Wing Tour**. Parsing “Gold Wing” as the database model is an **internal representation**, not a separately defined Honda identifier. |
| Year **2024** | **STATED** in both G1 and H1 titles/tables; source edition/effective date and code reconciliation **UNRESOLVED**. |
| Engine **1833cc** | **STATED with GL1800R on G1**; H1 also has 1,833cc at its family table level, **not a GL1800R statement**. |
| Variant **Tour** | **OEM name “Gold Wing Tour” STATED** on G1, paired with six-speed manual; “Tour” as a separate RAHAL variant field is a reasonable **internal split**, not an explicit OEM schema rule. DCT/Airbag are not inherited. H1's code mismatch **UNRESOLVED**. |
| Market **`GLOBAL`** | **NOT ESTABLISHED**. G1/H1 have US publication/compliance context; no exact-code world-market/effectivity declaration. |
| Language **`en`** | Inspected text is **English**; GL1800R's global product-language applicability or equivalent translations **NOT STATED**. |

**Composite exact seven-field GL1800R→T-GW mapping: UNRESOLVED**, even though G1 supplies a valuable same-document partial identity.

## 6. Market/effectivity

G1's “Meets current California Air Resources Board (CARB) and EPA standards” is **emissions context**, not an explicit territory table for `GL1800R`. H1 says California models may differ from other US models and identifies `GL1800P` in its Tour column, but cannot establish `GL1800R`'s region. Search of publicly indexed Honda Canada, European and Honda-controlled exact-code material did **not yield an inspected GL1800R/2024 market designation** in this bounded pass. A US product/offer path or regulatory standard neither proves **US-only** nor **`GLOBAL`**. Whether G1's code is valid for a particular country, revision window or VIN remains **UNRESOLVED**. “2024” on a source is its stated model year, not necessarily its publication or effective date.

## 7. Tour versus DCT/Airbag distinction

G1 explicitly gives **Gold Wing Tour with six-speed manual**. Honda's [2024 Tour brochure](https://powersports.honda.com/motorcycle/touring/-/media/products/family/gold-wing-tour/brochures/2024/2024-gold-wing-tour-brochure.pdf) distinguishes **Gold Wing Tour**, **Gold Wing Tour Automatic DCT** and **Gold Wing Tour Airbag Automatic DCT**, with separate manual versus DCT transmission columns. H1 likewise prints separate Tour/manual, Tour DCT and Tour Airbag DCT labels, albeit with **its own differing codes**. Do not inherit a DCT or Airbag code, associated equipment or applicable parts into G1's `GL1800R` or the repository's `Tour` row. “Tour” is a direct **word in Honda's product designation**; using that word as the database variant is an **unverified catalog modeling choice** until an authorized reviewer resolves identity, code/effectivity and the mapping.

## 8. Official parts-source search

Targeted public search of `powersports.honda.com`, Honda News and [Honda MotoPub's publisher-described publications portal](https://www.hondamotopub.com/pc) for **2024 + GL1800R + parts catalogue/diagram** yielded **no inspectable exact-code core-assembly parts figure** during this pilot. Honda MotoPub advertises parts catalogues in general, and its [US listing page](https://www.hondamotopub.com/AHM) lists a broad `GL1800` model-name selector, but neither inspected page is a **2024 `GL1800R` edition/figure or part-number applicability table**. G1 and H1 are *specifications*, not parts publications. Third-party parts sellers, dealer fiches, marketplace entries and indexed snippets were **not** accepted as evidence. This is **NOT DISCOVERED IN THE BOUNDED PUBLIC INSPECTION**, not a claim that Honda has no parts data. `DESIGN_FITMENT = NOT_ESTABLISHED`; no part, assembly boundary or domain conclusion follows.

## 9. Official service-source search

Honda's [2024 Gold Wing owner's manual, G2](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.amlj2424omen.pdf) is publicly reader-accessible and self-labels Honda Motor Co., Ltd. and “2024 GOLD WING.” It covers an owner-level family and **does not establish GL1800R-only applicability or a workshop replacement procedure**. Honda's [public owner's-manual lookup](https://powersports.honda.com/downloads/owners-manuals) and [MotoPub US page](https://www.hondamotopub.com/AHM) offer searches, but **no lawfully publicly inspectable 2024 GL1800R-specific service manual, repair, installation or replacement contents were confirmed** in this pass. No off-domain unofficial “2024 service manual” search result was used, acquired or reproduced. `SERVICE/REPLACEMENT SOURCE = NOT DISCOVERED FOR EXACT CODE`, not proof of nonexistence.

## 10. Source authentication and provenance

| Source | What public inspection supports | What is not authenticated |
| --- | --- | --- |
| **G1, Honda Powersports specification** ([URL](https://powersports.honda.com/api/custom/downloads/specs?category=touring&segment=motorcycle&trim=GL1800R&year=2024)) | Reader-visible Honda mark, titled 2024 Tour sheet, same-source model ID/engine/manual rows; explicit US EPA/CARB emissions language. | No signed issuer/edition/hash, publication/effectivity date or code market; direct-shell **403**, reader-only text. **SOURCE_AUTHENTICITY = PARTIAL PROVENANCE**, not fully D03-authenticated. |
| **H1, Honda News specification** ([URL](https://hondanews.com/en-US/powersports/releases/release-17db0ac392e05757a316a01194022e82-2024-honda-gold-wing-specifications)) | Public reader shows dated **2023-10-27** Honda-branded page, 2024 table with distinct Tour/manual and DCT labels; alternate Tour ID `GL1800P`. | Shell `curl -I` returned **403**; no signed edition, full Honda-authorized reconciliation or GL1800R applicability. **Preserve as conflicting claim**, not an automatic override of G1. |
| **Brochure / G2 / Honda portals** (linked in §§7–9) | Publicly readable Honda-branded Tour trim overview, owner-manual and general publication access routes. | No independently verified exact `GL1800R` figure, repair procedure, market declaration or bike-specific installation. |

The domain/branding and public reader access support **source discovery and partial provenance** but do not alone complete independent authentication. The G1/H1 identifier discrepancy raises a claim-level conflict; do not fuse their separate model ID rows. `CONFIGURATION_APPLICABILITY = UNRESOLVED`; `DESIGN_FITMENT = NOT_ESTABLISHED`; `PHYSICAL_IDENTITY = UNKNOWN`; `ACTUAL_INSTALLATION = NOT_DISCOVERED`; `LIFECYCLE_GENERATION = UNKNOWN`.

## 11. Copyright/access constraints

This report stores only URLs, titles, identifiers, scope and short factual observations. **No Honda manual, diagram, brochure or PDF bytes are copied into the repository.** Public viewing is not a blanket license for redistributing the source or building a permanent unlicensed parts corpus. The `curl` 403 on G1/H1 means shell byte-integrity validation was unavailable; it does **not** authorize bypassing publisher access restrictions. For any future catalog/service publication, confirm lawful access, edition and reuse rights before retention. An owner manual is not repurposed as a service manual.

## 12. Remaining UNKNOWN fields

G1 PDF publication/revision/effective date and publisher-verified bytes; cause of reader-readable versus shell-403 access; G1 `GL1800R` versus H1 `GL1800P` Tour/manual code discrepancy and correct scoped edition; `GL1800R` country/market, effective VIN/year range and possible regional variants; literal `GLOBAL` applicability; whether “Gold Wing” + “Tour” is an authorized separate catalog model/variant mapping; code-specific parts figure, service-manual edition, repair/install/replacement procedure, lawful reuse terms and D03 verification; all installed-bike identities and lifecycle generations. No unknown is filled from family specs, brochure photos or market assumptions.

## 13. D01 readiness assessment

G1 gives a **real same-document partial identity** (2024 Tour/manual/1833cc/`GL1800R`), but a second Honda-issued 2024 specification describes a Tour/manual offering as **`GL1800P`**, with no inspected reconciliation. Exact-code market/effectivity and `GLOBAL` are absent; **no official exact-code parts or service publication was inspected**. Thus the chosen **search target is not yet a ready D01 component packet**. Before revisiting, obtain an authoritative scoped reconciliation of G1/H1 and a lawful exact-code/edition/market-specific parts source; if unavailable, preserve `UNRESOLVED`. Do not advance design fitment, physical identity, installed condition, primary domain or D01 global closure from these observations.

## 14. Final pilot decision

**`TGW_IDENTITY_PARTIALLY_ESTABLISHED`**. G1 itself supports a useful 2024/Gold Wing Tour/1833cc/manual/GL1800R association, but source edition, territorial scope and the H1 code discrepancy prevent full identity acceptance. `TGW_IDENTITY_ESTABLISHED_BUT_PARTS_SOURCE_MISSING` would conceal the material code/effectivity gap; `TGW_READY_FOR_D01_COMPONENT_EVIDENCE` fails both market and exact-parts requirements. This is a **pilot decision only**; no historical catalog record is rewritten, and no code is selected as the definitive Honda identity by publication date.

T-N5: FLAG_IDENTITY_CONFLICT

D01 global closure: OPEN

D02: OPEN

D03: D03_PARTIALLY_VERIFIED

No catalog row changed.

No production code changed.

No component profile created.

No primary domain approved.

No actual installation accepted.