# Health V2 — T-MT exact identity and source-acquisition pilot

## 1. Scope

**Read-only, bounded public Yamaha-source inspection, 28 September 2026.** This is the final candidate pilot for **T-MT**. It tests exact identity, region and inspectable official parts/service sources, **not** Health, wear, component domains, supersession or actual installation. Manufacturer-controlled pages and their linked official portals were inspected; indexed snippets, third-party fiche/dealer sites, forums, unofficial decoders and marketplaces were not used as evidence. No catalog, schema, component profile, D03 or production code is changed.

## 2. Exact T-MT target

Repository ID `global-yamaha-mt-07-2024`: **Yamaha / MT-07 / 2024 / 689cc / Standard / `GLOBAL` / `en`** (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:56,77-96`). Those are **imported RAHAL fields**, not an OEM-approved seven-field identity. The earlier [candidate comparison](health-v2-d01-next-target-selection.md) deferred T-MT for lack of an inspected code/variant/market bridge; this report tests those gaps without rewriting that decision.

## 3. Primary Yamaha specification source

**Y1:** [Yamaha Motorsports USA, “2024 MT-07 — Specifications”](https://yamahamotorsports.com/models/24-mt-07/specs). The readable Yamaha-hosted page's **2024 MT-07** section gives **“Engine Type | 689cc liquid-cooled …”**, **“Transmission | 6-speed; wet multiplate clutch”**, and **ABS** on both brake entries. It provides **no printed OEM model ID, VIN/effective range, “Standard” trim declaration or all-market statement**. Its current sitewide navigation and offers can feature newer years; the **2024 MT-07 specification section**, not that dynamic surrounding content, is the scoped observation. At inspection, direct shell HEAD returned **HTTP 200 text/html**; no signed/immutable edition, revision date or page hash is attested here. The 2024 value is the stated model year, not a source effective date.

## 4. Exact model-code evidence

Y1's printed specification table contains **no model-code field**. Yamaha's [2024 MT-07 product page](https://yamahamotorsports.com/models/24-mt-07) links to Y1 but likewise did not yield an inspected printed exact code. A `24-mt-07` URL slug is **not a model ID**; neither are image filenames containing `MTN690`, which identify media paths but are **not a manufacturer-issued model-code/effectivity declaration**. Official Yamaha Motor Europe 2024 regional product-page leads did not provide a readable code/year/engine/trim crosswalk in this bounded pass. [Yamaha Motor UK's official parts-catalogue entry](https://www.yamaha-motor.eu/gb/en/service-support/parts-catalogue) links to an official application, but its inspected landing view did not display a **2024 MT-07 code tied to 689cc and region**. **MODEL_IDENTIFIER for the exact target: UNRESOLVED.** Do not attach Y1's family-level 689cc to a code guessed from a portal or URL.

## 5. Seven-field configuration matrix

| RAHAL field | Inspected Yamaha evidence | Disposition for exact target |
| --- | --- | --- |
| Manufacturer: **Yamaha** | Y1 is Yamaha Motorsports USA; UK parts portal on Yamaha Motor Europe. | **STATED issuer**, scoped to those publications. |
| Model: **MT-07** | Y1 section explicitly says **2024 MT-07**. | **STATED** product name; no exact code. |
| Year: **2024** | Y1 section and product-page heading. | **STATED** model year; VIN/effectivity unknown. |
| Engine: **689cc** | Y1's engine row states **689cc** for its 2024 US offering. | **STATED at product-page scope**, not at a verified exact OEM code. |
| Variant: **Standard** | Y1 names **MT-07** without a separate Standard trim designation; it lists ABS as brake equipment. | Literal **“Standard” UNRESOLVED**. Plain name ≠ approved trim; ABS equipment ≠ separately identified MT-07 ABS model code. |
| Market: **`GLOBAL`** | Y1 is a **US** publication; the parts entry is **UK**. | Literal **`GLOBAL` NOT ESTABLISHED**; no exact-code cross-market equivalence. |
| Language: **`en`** | Inspected Y1 and UK portal text is English. | **Source language stated**; exact configuration/language mapping **UNRESOLVED**. |

**Composite exact seven-field OEM configuration: UNRESOLVED.** Absence of a published field is not evidence that the motorcycle or its parts do not exist.

## 6. Standard/variant analysis

Y1 calls the US product **MT-07**, not **MT-07 Standard**. Its brakes specify ABS, but without a printed model ID, a separate official “MT-07 ABS” trim table, or a base-versus-special crosswalk. The phrase **“standard equipment”** in Y1's wet-weight footnote means included equipment for weighing, **not a trim named Standard**. Yamaha's other regional 2024 MT-07 page leads and the UK parts portal do not license transferring US ABS equipment or a presumed non-ABS option to a `GLOBAL` “Standard” identity. **Neither the existence nor the absence of a distinct regional ABS variant was established as an exact-code fact in the inspected material.** No special edition, country, emission-version or equipment configuration is silently merged with Y1.

## 7. Market/effectivity

Y1 is published by **Yamaha Motorsports USA** and describes a US-facing 2024 MT-07; that supports **regional publication context**, not a code-specific production/registration territory list. [Yamaha Motor UK's parts portal](https://www.yamaha-motor.eu/gb/en/service-support/parts-catalogue) is an official **UK** entry and cannot make Y1's US configuration worldwide. Yamaha Motor Europe country-site 2024 MT-07 page leads show **regional web presence**, but the pages read during this bounded inspection did not expose a verified common code or homologation/equipment equivalence. **Exact-code region, model-year/VIN applicability, ABS/equipment effectivity and `GLOBAL` remain UNKNOWN / NOT ESTABLISHED.** English-language presentation and a shared model-family name are not a worldwide-fitment certificate.

## 8. Official parts-source search

The Yamaha UK [“Parts Catalogue” page, Y2](https://www.yamaha-motor.eu/gb/en/service-support/parts-catalogue) describes Yamaha's **Online Parts Catalogue** and links to Yamaha's [YPEC public parts-search application](https://ypec-sss.yamaha-motor.co.jp/ypec/ypec/b2c/html5/app/en_GB/parts-search/index.html). The portal advises contacting a Yamaha dealer if identification or parts selection is difficult; its user path is for a regional catalog, not a `GLOBAL` certificate. The directly fetched YPEC application exposed only **“Processing…”** in the public text inspection (shell HEAD **HTTP 200** for the app shell). **No 2024 MT-07 year/model-code selection, VIN-specific result, diagram, part number, edition or territory/effectivity record was inspected.** A live portal's existence is **not** an inspectable exact-code component source for this gate. Do not substitute dealer/third-party diagrams or an unverified media filename. **DESIGN_FITMENT: NOT ESTABLISHED**, with the narrower finding **official portal found; exact-target figure not inspected**.

## 9. Official service-source search

Yamaha Motor Europe's [owner-manual library entry](https://www.yamaha-motor.eu/rs/sr/service-support/owner-manuals/library) advertises PDFs selectable by category, model, year and language, but the public text read displayed **“No found items”** for its selectors; **no exact 2024 MT-07 manual edition was opened there**. An owner's manual would not automatically be a workshop service/replacement manual even if found. Targeted Yamaha Motorsports and Yamaha Motor Europe searches did not yield an inspected **exact-code 2024 repair, replacement or installation procedure** for this configuration. This is a bounded **not inspected**, not a claim that Yamaha provides no manuals or replacement documentation. Unofficial download/mirror results were not used.

## 10. Source authentication/provenance

| Source | What is observed | What remains unproven |
| --- | --- | --- |
| **Y1, Yamaha Motorsports USA 2024 MT-07 specs** ([URL](https://yamahamotorsports.com/models/24-mt-07/specs)) | Manufacturer-domain, readable 2024 section; direct-shell HEAD **200**; 689cc, six-speed and ABS equipment printed. | No signed/immutable edition, revision, model ID, VIN, Standard or worldwide applicability. |
| **Yamaha USA product page** ([URL](https://yamahamotorsports.com/models/24-mt-07)) | Manufacturer-hosted model/year page linking Y1. | Media-file tokens and URL slugs not authenticated as code or code-to-region crosswalk. |
| **Y2 UK parts entry / Yamaha YPEC shell** ([entry](https://www.yamaha-motor.eu/gb/en/service-support/parts-catalogue), [application](https://ypec-sss.yamaha-motor.co.jp/ypec/ypec/b2c/html5/app/en_GB/parts-search/index.html)) | Manufacturer-hosted portal link; direct shell HEAD **200** for both landing page and application; app text **“Processing…”**. | No inspected model-specific result, catalog edition, diagram, code, part, VIN or market scope. |
| **Yamaha Motor Europe owner-manual library** ([URL](https://www.yamaha-motor.eu/rs/sr/service-support/owner-manuals/library)) | Yamaha-hosted manual-selection entry. | No specific 2024 MT-07 service/replacement contents or code. |

`SOURCE_AUTHENTICITY = Yamaha-hosted publication provenance for pages inspected; individual edition/integrity not independently signed`; `CONFIGURATION_APPLICABILITY = Y1's US 2024 MT-07 product scope only`; `MODEL_IDENTIFIER = UNRESOLVED`; `MARKET_EFFECTIVITY = no exact-code scope`; `DESIGN_FITMENT = NOT ESTABLISHED`; `PHYSICAL_IDENTITY = not investigated`; `ACTUAL_INSTALLATION = not investigated`.

## 11. Copyright/access constraints

Only URLs, publication descriptions and short factual observations are recorded. **No copyrighted Yamaha manual, diagram, fiche, application assets or PDFs are copied to the repository.** HTTP 200 for a JavaScript app shell does not prove lawful access to a specific diagram, permit bulk extraction, or grant redistribution rights. A future exact-code figure must have its market, version and permitted access verified separately; do not work around site access restrictions or promote screenshots, cached snippets or seller data into OEM evidence.

## 12. Remaining UNKNOWN fields

Manufacturer-issued exact **2024 MT-07 model code** tied to Y1's **689cc** and equipment; whether Yamaha labels a distinct literal **Standard** trim; whether/how “MT-07 ABS” varies by market and what Y1's ABS-equipped model corresponds to; exact code-to-country, revision, VIN/model-year and `GLOBAL` scope; accessible exact-code YPEC catalog selection and core diagram/part-number effectivity; official exact-code workshop/installation/replacement edition and lawful access terms. No code is filled from a URL or photo filename. No physical installation is assessed.

## 13. D01 readiness assessment

Y1 establishes **the basic 2024 MT-07 / 689cc US publication-level configuration**, so T-MT is not identity-free. But no exact code, unique Standard semantics, explicit worldwide/effective market, or **inspected official exact-code parts diagram** closes the D01 gate. The UK YPEC portal is a possible future official path, **not an accepted source packet**. Do not extend Y1's 689cc/ABS claims to an unknown regional code, approve domains or infer any installed part. A follow-on gate would require a Yamaha-authored code/year/variant/market crosswalk and a lawfully inspectable code-specific catalog edition; if unavailable, preserve unknown.

## 14. Final pilot decision

**`TMT_IDENTITY_PARTIALLY_ESTABLISHED`**. The 2024 model name and 689cc are directly supported by Y1, but **exact code, literal Standard mapping, market/`GLOBAL` and official inspectable exact-code component source remain unresolved**. `TMT_IDENTITY_NOT_ESTABLISHED` would discard the basic Yamaha specs; `TMT_IDENTITY_ESTABLISHED_BUT_PARTS_SOURCE_MISSING` would hide the identity gaps; `TMT_READY_FOR_D01_COMPONENT_EVIDENCE` fails exact configuration, market and figure access requirements. No catalog identity is rewritten.

T-N5: FLAG_IDENTITY_CONFLICT

T-GW: TGW_CODE_CONFLICT_UNRESOLVED

T-AT: TAT_EXACT_CODE_PARTIALLY_CONFIRMED

D01 global closure: OPEN

D02: OPEN

D03: D03_PARTIALLY_VERIFIED

No catalog row changed.

No production code changed.

No component profile created.

No primary domain approved.

No actual installation accepted.