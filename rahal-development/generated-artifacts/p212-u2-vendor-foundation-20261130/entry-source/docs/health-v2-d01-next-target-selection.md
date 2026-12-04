# Health V2 — D01 next-target selection after T-N5

## 1. Scope and stopping of T-N5

**Read-only comparison, 28 September 2026.** Compare **only** T-GW, T-AT and T-MT as *repository search targets*, not accepted D01 configurations. T-N5 has completed its bounded [final identity gate](health-v2-d01-t-n5-final-identity-gate.md): `EX500GRFAL` is explicitly labeled 2024 Ninja 500 ABS in a scoped OEM notice, while 451cc and `GLOBAL` are not established for that code and the repository row says `Standard`. **T-N5: `FLAG_IDENTITY_CONFLICT`** (advisory only). It is preserved as historical/audit context, **not searched or selected here**; reopen only on a specifically identified authoritative source. The [external-source discovery ledger](health-v2-d01-external-source-discovery.md) supplies initial leads, not authentication. The sole selection criterion is **clearest path to a defensible exact configuration and later D01 evidence packet**—not product quality, performance, price, reliability, reputation or number of web pages.

## 2. Candidate T-GW

Repository target `global-honda-gold-wing-tour-2024`: **Honda / Gold Wing / 2024 / 1833cc / Tour / `GLOBAL` / `en`** (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:53,77-96`). Honda's [2024 Gold Wing Tour specifications, G1](https://powersports.honda.com/api/custom/downloads/specs?category=touring&segment=motorcycle&trim=GL1800R&year=2024) place **“2024 GOLD WING TOUR,” 1833cc, six-speed manual transmission and “Model ID | GL1800R” on the *same manufacturer-issued sheet***. This is the strongest inspected *code/year/engine/trim-name* association among the three; do not create the association by stitching together independent family pages. Honda's [2024 Gold Wing Tour brochure](https://powersports.honda.com/motorcycle/touring/-/media/products/family/gold-wing-tour/brochures/2024/2024-gold-wing-tour-brochure.pdf) separately names Tour, Tour Automatic DCT and Tour Airbag Automatic DCT, supporting a need to **keep those configurations separate**; it does not add a `GLOBAL` claim for GL1800R. G1 mentions US EPA/CARB conditions and Honda's portal is US-context: **neither proves worldwide applicability**. The repository's model-plus-variant split (“Gold Wing” + “Tour”) matches the published combined name as a *search hypothesis*, not an OEM endorsement of RAHAL's internal schema. No obvious **contradicting code-to-trim label** comparable to T-N5 was found in these inspected sources.

## 3. Candidate T-AT

Repository target `global-honda-africa-twin-2024`: **Honda / Africa Twin / 2024 / 1084cc / Standard / `GLOBAL` / `en`** (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:54,77-96`). Honda's [dated 2024 Africa Twin specifications, A1](https://hondanews.com/en-US/powersports/releases/release-6e6146bf6c9f2635d18736e07406e153-2024-honda-africa-twin-specifications) explicitly lays out **four columns**—Africa Twin Adventure Sports ES DCT, Adventure Sports ES, Africa Twin DCT and **Africa Twin**—and gives a common **1,084cc** engine row; the plain Africa Twin column has a **six-speed manual** transmission. That is a *plausible intended base-variant lead*, but A1 **does not call the plain column “Standard”** or publish a reviewed exact model code for it. Its EPA/California caveats indicate US publication scope, not `GLOBAL`. Honda's earlier [Africa Twin owner-manual lead, A3](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.amln2424omen.pdf) is not an inspected code/edition-specific service procedure and does not bridge Standard or worldwide scope (`docs/health-v2-d01-external-source-discovery.md:113-115`). No exact matching official core-parts diagram was publicly inspected. There is no proven contradictory identity, but the **Standard-to-OEM-name and exact-code bridges remain open**.

## 4. Candidate T-MT

Repository target `global-yamaha-mt-07-2024`: **Yamaha / MT-07 / 2024 / 689cc / Standard / `GLOBAL` / `en`** (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:56,77-96`). Yamaha Motorsports USA's [2024 MT-07 specification page, Y1](https://yamahamotorsports.com/models/24-mt-07/specs) explicitly gives **2024 MT-07** and **689cc** in the same manufacturer page; it does **not** give a reviewed OEM model code or call that specific offering “Standard.” Yamaha Motor UK's [genuine-parts catalogue portal, Y2](https://www.yamaha-motor.eu/gb/en/service-support/parts-catalogue) advertises a parts lookup (including VIN-oriented identification) and links onward to a catalogue, but **no 2024 MT-07 code-specific diagram/edition was inspected**; a UK entry point cannot prove `GLOBAL` fitment. The US specification is a regional product page, not an exact-code/effectivity certificate. No obvious *affirmative* contradiction to the import row was found, but the identifier, variant semantics and market are **not established**.

## 5. Seven-field evidence matrix

`STATED` means only that inspected OEM publication text contains the value **at the specified scope**; `UNRESOLVED` does not mean false. In particular an English document is not a manufacturer's declaration of a globally uniform `en` configuration.

| RAHAL target field | T-GW (G1 / Tour brochure) | T-AT (A1) | T-MT (Y1) |
| --- | --- | --- | --- |
| Manufacturer | Honda stated by issuer; **STATED** | Honda stated by issuer; **STATED** | Yamaha stated by issuer; **STATED** |
| Model | G1 says **Gold Wing Tour**; repo's “Gold Wing” + Tour split needs internal interpretation | A1 explicitly says **Africa Twin** as a plain column among four | Y1 explicitly says **MT-07** |
| Year | **2024 STATED** on G1 | **2024 STATED** on A1 | **2024 STATED** on Y1 |
| Engine | **1833cc STATED** on same G1 sheet as GL1800R | **1,084cc STATED** in A1's multi-variant engine row; **no code mapping** | **689cc STATED** on Y1; **no code mapping** |
| Variant | **Tour STATED** with manual transmission and model ID **GL1800R**; keep DCT/Airbag distinct | **Standard UNRESOLVED**: plain “Africa Twin” manual column is not labeled Standard | **Standard UNRESOLVED**: Y1 page does not define RAHAL's literal label |
| Market | US site/EPA/CARB context; **exact GL1800R territorial effectivity UNRESOLVED** | US news/EPA/California context; exact market **UNRESOLVED** | USA publication; exact code-specific effectivity **UNRESOLVED** |
| `GLOBAL` | **NOT ESTABLISHED** | **NOT ESTABLISHED** | **NOT ESTABLISHED** |
| Language | Sources in English; code/configuration→`en` **UNRESOLVED** as a literal product field | Source in English; code/configuration→`en` **UNRESOLVED** | Source in English; code/configuration→`en` **UNRESOLVED** |

All three retain a decisive `GLOBAL` gap. **This matrix is selection evidence, not a seven-field acceptance certificate.**

## 6. Exact model-code availability

- **T-GW:** G1 explicitly prints **`Model ID | GL1800R` on the same 2024 Gold Wing Tour/1833cc/manual sheet**. It is a manufacturer-issued model identifier, not a VIN or an independently authenticated worldwide type approval. This materially reduces the risk of joining a model-family engine value to an unrelated trim or code.
- **T-AT:** no exact code for the *plain Africa Twin column* appears in inspected A1. A model-family `CRF1100` label from an owner manual does not itself map the repo's Standard/`GLOBAL` target to an exact 2024 OEM code.
- **T-MT:** no inspected 2024 MT-07 official product page or UK portal extract supplies an exact code linked to the **689cc / Standard / market** row. A product-page URL slug is not a model code.

## 7. Market/effectivity evidence

G1 states US EPA and California CARB standards; A1 says EPA standards and notes California models may differ; Y1 is a Yamaha **USA** specification page. These are **regional publication and compliance contexts**, not effective market lists for each code. The UK Y2 parts portal covers its own entry context; it is not a worldwide applicability declaration. None of the inspected OEM sources explicitly establishes the repository's literal `GLOBAL`, enumerates all destinations or supplies versioned cross-market equivalence. **No US/EU/Canada source is promoted to GLOBAL**. A later T-GW packet must still obtain a GL1800R-specific market/effectivity statement, or record a limited regional finding and withhold an exact `GLOBAL` match.

## 8. Variant/trim ambiguity

T-GW has a **positive Tour/manual-vs-DCT/Airbag distinction** supported by G1 and the brochure, but RAHAL's model/variant split and the code's effective market still need review. T-AT's OEM page says plain **Africa Twin** (manual) alongside DCT and Adventure Sports versions; it does not explicitly call the plain offering **Standard**. T-MT's US page says MT-07 without defining **Standard**, so an unqualified title does not prove the internal variant. None has a verified Standard↔OEM-code equivalence; do not infer absence of another trim from a generic heading. No **already observed exact-code trim contradiction** analogous to T-N5 appears for these three, because only T-GW currently has a same-sheet exact identifier to test.

## 9. Parts/service-source availability

| Candidate | Official parts/catalog diagrams publicly inspectable **for this exact target**? | Official service/installation/replacement contents publicly accessible **for this exact target**? |
| --- | --- | --- |
| T-GW | **NOT YET DEMONSTRATED**: G1 is specs, not a parts fiche; targeted public Honda search did not yield an inspected `GL1800R` exact-edition core diagram. | [2024 Gold Wing owner's manual, G2](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.amlj2424omen.pdf) is publicly readable but **not** a service/replacement manual; its Tour/GL1800R coverage needs edition/scope review. No exact-target official service contents inspected. |
| T-AT | **NOT YET DEMONSTRATED**: A1 is multi-variant specifications, not an exact-code diagram. The [Honda Canada installation directory, A2](https://powersports.honda.ca/en/parts-and-accessories/installation-instructions/motorcycle) is **accessory-only** in the prior discovery, not core assembly evidence (`docs/health-v2-d01-external-source-discovery.md:113-115`). | A3 is an owner manual, with exact edition/variant scope unreviewed; no covered core replacement procedure inspected. |
| T-MT | **PORTAL ONLY**: [Yamaha UK Y2](https://www.yamaha-motor.eu/gb/en/service-support/parts-catalogue) links to an official parts catalogue, but no VIN/code-specific 2024 MT-07 figure was inspected. | No exact-target official service or installation/replacement procedure inspected. |

These are **inspection outcomes**, not claims that official parts/service publications do not exist. Public access and reuse rights for any later source must be checked; no restricted document was acquired or copied.

## 10. Major D01 blockers

1. **All three:** exact `GLOBAL` manufacturer effectivity, source authentication/edition/integrity and actual bike installation evidence remain open. Regional specifications cannot prove installed physical identity or Health domains (`docs/health-v2-d01-evidence-intake-package.md:79-91`).
2. **T-GW:** no inspectable exact `GL1800R` official core-parts/replacement edition yet; GL1800R market scope and RAHAL model/variant normalization unapproved. Potential later ambiguous boundaries include integrated touring controls/suspension/braking; these are **review questions**, not component assignments.
3. **T-AT:** no exact OEM model code matched to the plain manual variant/Standard label; four variant columns create DCT/Adventure Sports carry-over risks. Potential integrated/ABS/electronic-suspension boundaries need separate physical-source review **later**.
4. **T-MT:** no exact code, no explicit “Standard” definition and no inspected model-specific official fiche despite a UK catalogue portal. Potential brake/charging boundaries would need later mechanical evidence; none is decided here.

## 11. Target-selection rule

Select one **search target**, not an accepted configuration, only if manufacturer-controlled evidence creates a **materially clearer path** for exact code/year/engine/variant than for the other two **without an already observed direct contradiction**. `GLOBAL` and parts/service gaps remain mandatory *future stop gates* for all. A same-source code and spec association weighs more than a page count or a possible parts portal. If no candidate had this distinguishing evidence, the result would be `NO_TARGET_READY`; the existence of G1's `GL1800R` same-sheet association makes the relative path materially clearer here.

## 12. Final target decision

**`NEXT_TARGET_TGW`** — choose only **T-GW** for the **next bounded D01 evidence-acquisition search**. G1 places 2024 Gold Wing Tour, 1833cc, a manual Tour offering and **GL1800R** together in one Honda-issued specification. That is more precise than A1's unnamed exact-code plain Africa Twin and Y1's code-free MT-07. **This does not accept a `GLOBAL` configuration, authenticate D01 parts/service evidence, or close D01.** The next inquiry should first pin GL1800R's publication version and region/effectivity, then seek a lawful official exact-code parts catalog/service source; stop and preserve unknown if no appropriate source can be inspected. A later explicit code/trim or market contradiction would require reevaluation, not silent remapping.

## 13. Why the other two are deferred

- **T-AT:** A1's multi-variant engine table is useful, but plain “Africa Twin”→RAHAL “Standard” and the exact OEM code for that column are **not yet established**. The source also has a regional scope and no inspected exact-core diagram. Defer until a manufacturer code/variant/market statement can pin that precise manual configuration.
- **T-MT:** Y1 directly describes a 2024 MT-07/689cc at model-page level and Y2 offers a real official parts-lookup entry, but neither supplies an inspected **exact code + Standard + market** bridge or model-specific fiche. Defer until an OEM code/versioned figure and variant/market scope can be inspected.

Deferral is **not rejection** of either motorcycle or their source publishers; it only prioritizes the clearer current evidence route.

## 14. D01 implications

Selection affects **search order only**. T-GW enters a follow-on evidence search with the hypothesis “GL1800R = the 2024 Gold Wing Tour manual offering in G1,” not an approved seven-field RAHAL configuration. Do not treat an official model ID or part drawing as proof of actual installed parts; keep regional, trim, revision and serviceability limits visible. T-N5's conflict remains flagged, not deleted. No D03 result is changed.

T-N5: FLAG_IDENTITY_CONFLICT

D01 global closure: OPEN

D02: OPEN

D03: D03_PARTIALLY_VERIFIED

No catalog row changed.

No production code changed.

No component profile created.

No primary domain approved.

No actual installation accepted.