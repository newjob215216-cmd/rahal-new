# Motorcycle Catalog Source Feasibility Audit

Audit date: 2026-09-19  
Scope: read-only research and repository inspection  
Data changes: none

## Executive conclusion

No single comprehensive, official, machine-readable global motorcycle catalog was found.

The strongest practical strategy is:

1. Use **NHTSA vPIC** as a free, reproducible US-oriented manufacturer/model/year baseline.
2. Add **official manufacturer model pages, manuals, and parts portals** as field-level, market-specific enrichment after rights and access review.
3. Use **official registration aggregates** from Australia, the UK, Eurostat, and UNECE only to measure market presence and coverage; they are not canonical product catalogs.
4. Use **Wikidata** only for CC0 identity discovery and cross-references, never as manufacturer verification.
5. Evaluate a licensed commercial catalog only if its contract provides materially better global trim/displacement coverage and permits storage and rider-facing reuse.

vPIC is the recommended baseline because it is public, stable enough for bounded read-only querying, already fits RAHAL's resumable make/year importer, and has broad coverage of the priority manufacturers. It does not establish displacement, trim, market, language, imagery, or manufacturer verification. Those dimensions must remain `UNKNOWN` until supported by exact official evidence.

No source should replace or renumber existing configurations. Any future import must be additive, preserve exact configuration IDs and registrations, and require separate approval.

## Evidence labels and limitations

- **Fact** means observed in repository code, an official page, or an API/download response on 2026-09-19.
- **Measured** means counted from a dated read-only response or download. Counts are response rows, not necessarily unique retail configurations.
- **Vendor claim** means a supplier's published statement that was not independently verified.
- **Estimate/assessment** means an inference from available documentation or samples.
- Dynamic APIs and sites can change after the audit date.
- Public search cannot prove that a private partner API does not exist. “No public API found” means no documented public bulk API was located.
- Rights assessments are feasibility screening, not legal advice. Copyrighted manuals and product pages require permission or a license before bulk copying or redistribution.

## 1. Current RAHAL baseline

The live-count evidence below comes from the development database audit dated 2026-09-19, not from production and not from a new query performed for this report.

| Measure | Current evidence |
|---|---:|
| Configurations | 282 |
| Rider-visible supported configurations | 281 |
| Manufacturers | 14 |
| Manufacturer/model pairs | 20 total, 19 supported |
| Years | 1975–2026 (52 distinct years) |
| Variants | `Standard`, `Tour`, one unsupported `UNKNOWN` |
| Markets | 281 `GLOBAL`, one unsupported `US` |
| Provenance | 281 internally curated rows; one retained vPIC row |
| Import checkpoints | One completed run; 1,686 succeeded make/year tasks |

The 281 curated records are generated from 19 representative model identities across plausible years. They are expressly not exhaustive, region-specific, or manufacturer verified. Specs and images are unavailable. The retained vPIC BMW identity is unsupported but referenced by a registered motorcycle and knowledge profile.

### Exact identity and selector contract

RAHAL's canonical identity is exactly:

`manufacturer | model | modelYear | engineSize | variant | market | language`

`UNKNOWN` is a literal value, never a wildcard. `normalized_key` is unique. Rider-visible endpoints select only `supported = true`; registration requires an existing supported configuration ID and validates submitted dimensions against it.

The selector order is manufacturer, year, model, then exact resolution. Multiple matches are disambiguated by engine size, variant, and market. A broad source can therefore improve make/model/year coverage while safely retaining `UNKNOWN` in dimensions it cannot prove.

### Existing safety properties

The current vPIC importer already provides useful design constraints:

- bounded make/year tasks;
- explicit concurrency and throttling;
- per-task response checksums;
- resumable failed/running tasks;
- normalized-key conflict avoidance;
- additive source links;
- `UNKNOWN` for unproven engine size, variant, market, and language.

A destructive reset remains unsafe. Deleting a referenced configuration can null a motorcycle's canonical link, cascade-delete knowledge profiles and metadata, and empty all registration selectors. Non-FK evidence also matches all seven dimensions. The safe design is additive enrichment and retirement, not replacement.

## 2. Ranked source recommendations

### Summary matrix

| Rank | Source | Authority and scope | Years / breadth | Seven-dimension fit | Access, rights, cost | Recommendation |
|---:|---|---|---|---|---|---|
| 1 | NHTSA vPIC | US government; US import/sale registration context | Strong 1995+, queryable by model year; broad priority-make coverage | Make, model, year only; other four dimensions unknown | Public JSON/API and downloadable database; free; no registration; no SLA | Baseline |
| 2 | Official manufacturer portals | Manufacturer authoritative, market/localized | Current and uneven legacy; announced models only when published | Best source for displacement, trim, market, language and documents | Usually public pages/PDFs but copyrighted; no public bulk API found; permission may be required | Authoritative enrichment |
| 3 | Licensed commercial catalog | Vendor-aggregated, contract-defined | Vendor claims up to 1894–2026 and 40,000+ models | Potentially strong make/model/year/trim/displacement | Paid/contract; public quotas and reuse rights unclear | Trial only after contract review |
| 4 | Australia BITRE road vehicles | Official registered-fleet aggregate | January 2024 snapshot | Make/model/motive power; no trim/displacement identity | CC BY 2.5 AU CSV; free | Coverage validation |
| 5 | UK MOT/DVLA/VCA | Official observed vehicles and type-approval context, GB | Historical registered/tested vehicles | Make/model/engine size, but noisy observed strings and no canonical trim universe | Official API/bulk access; credentials/terms vary | Coverage validation, not seed |
| 6 | Wikidata | Community structured data | Uneven global/legacy coverage | Optional manufacturer, displacement and IDs; not reliably model-year/trim complete | CC0 structured data; free SPARQL/dumps | Alias and discovery supplement |
| 7 | Eurostat / UNECE | Official international aggregates | Country/year series | Category, country, year, engine-size bands; no models | Public APIs; attribution/terms apply | Gap measurement only |
| 8 | EU type-approval register pointer | Official legal/type-approval context | Portal record had zero distributions | Potentially authoritative if distributions become available | No usable public distribution found | Monitor |
| 9 | Japan MLIT recalls | Official recall evidence | Recall-dependent only | Make/model and recall documents; not catalog complete | Public pages/PDFs; reuse terms unclear | Corroboration only |
| Reject | Bikez/Kaggle scrapes and small GitHub datasets | Community or scraped | Large claims, unclear provenance | Often rich specs but weak rights and authority | Licenses do not necessarily cover upstream data | Do not ingest |

## 3. NHTSA vPIC

### Verified facts

Primary documentation:

- [vPIC API](https://vpic.nhtsa.dot.gov/api/)
- [vPIC API FAQ](https://vpic.nhtsa.dot.gov/api/Home/Index/FAQ)
- [Motorcycle make/model/year endpoint](https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeIdYear/makeId/474/modelyear/2026/vehicleType/motorcycle?format=json)

The FAQ identified version 4.06 and a last code change of 2026-06-13 when checked. The service is public and requires no registration. It states no daily query limit, asks bulk users to run during nights/weekends, and describes capacity around 1,000–2,000 transactions per minute. These are operational statements, not an SLA.

The FAQ describes approximately 99% VIN decoding confidence for model year 1995 onward, 60–65% for 1980–1994, and no pre-1980 VIN data. The model endpoint accepts earlier years, but acceptance is not proof of complete catalog coverage. Foreign makes appear when registered for US import, sale, or use; non-US-only models and regional variants are therefore expected gaps.

The endpoint establishes make ID/name, model ID/name, model year from the request, and motorcycle vehicle type. It does not establish:

- engine displacement;
- retail trim or variant;
- exact sales market;
- language;
- imagery;
- manufacturer verification.

### Measured representative and complete-range coverage

Counts below are `Results.length` from the official endpoint on 2026-09-19. The audit made 616 read-only requests: 22 makes × 28 years (2000–2027). The 2000–2026 totals use all 27 years; the table shows representative legacy, recent, current, and announced-year points. Official upstream make IDs were resolved first, including the three non-obvious aliases.

The API returned one unique model name per row in this run, so raw rows and unique `(make, model-name, year)` pairs were both **12,293** for 2000–2026. There were **1,557 per-make unique model names** after deduplicating names across years. These are vPIC identities, not retail configurations: punctuation/name changes can inflate unique names, while one row can hide multiple trims, engines, and markets.

| Make | 2000 | 2005 | 2010 | 2015 | 2020 | 2024 | 2025 | 2026 | 2027 | 2000–26 pairs | unique names |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Honda | 43 | 53 | 45 | 53 | 69 | 68 | 53 | 57 | 43 | 1,564 | 207 |
| Yamaha | 57 | 52 | 58 | 52 | 58 | 52 | 52 | 49 | 50 | 1,472 | 163 |
| Kawasaki | 69 | 57 | 37 | 35 | 50 | 60 | 58 | 64 | 64 | 1,354 | 158 |
| Suzuki | 88 | 80 | 49 | 32 | 43 | 31 | 31 | 28 | 19 | 1,359 | 126 |
| BMW | 45 | 40 | 25 | 15 | 31 | 32 | 28 | 25 | 29 | 790 | 88 |
| Ducati | 25 | 5 | 8 | 8 | 9 | 10 | 11 | 13 | 13 | 311 | 53 |
| KTM | 21 | 21 | 21 | 15 | 17 | 28 | 30 | 30 | 31 | 592 | 61 |
| Triumph | 47 | 48 | 47 | 46 | 35 | 26 | 31 | 30 | 30 | 1,072 | 97 |
| Aprilia | 23 | 16 | 22 | 10 | 5 | 3 | 6 | 7 | 7 | 313 | 54 |
| Harley-Davidson | 35 | 38 | 44 | 40 | 56 | 32 | 34 | 36 | 36 | 1,108 | 188 |
| Royal Enfield | 0 | 1 | 1 | 2 | 7 | 17 | 17 | 17 | 17 | 103 | 19 |
| CFMOTO | 0 | 0 | 0 | 0 | 0 | 13 | 17 | 14 | 14 | 63 | 21 |
| Benelli | 0 | 0 | 0 | 0 | 4 | 12 | 13 | 13 | 13 | 87 | 13 |
| Kymco | 1 | 5 | 24 | 24 | 14 | 11 | 11 | 12 | 12 | 422 | 42 |
| SYM | 1 | 1 | 13 | 13 | 22 | 5 | 5 | 5 | 5 | 212 | 30 |
| Piaggio | 5 | 5 | 3 | 4 | 5 | 5 | 5 | 4 | 4 | 116 | 7 |
| Vespa | 2 | 2 | 0 | 3 | 5 | 5 | 5 | 6 | 5 | 70 | 9 |
| Husqvarna | 5 | 5 | 11 | 15 | 20 | 23 | 23 | 23 | 23 | 383 | 40 |
| Indian Motorcycle | 6 | 0 | 1 | 4 | 20 | 30 | 33 | 21 | 21 | 287 | 65 |
| Moto Guzzi | 5 | 14 | 14 | 9 | 12 | 6 | 6 | 5 | 5 | 230 | 39 |
| MV Agusta Motor | 2 | 2 | 11 | 11 | 12 | 6 | 6 | 6 | 8 | 242 | 44 |
| Zero Motorcycles | 0 | 0 | 7 | 6 | 8 | 9 | 13 | 11 | 11 | 143 | 33 |
| **All 22** | **480** | **445** | **441** | **397** | **502** | **484** | **488** | **476** | **460** | **12,293** | **1,557** |

All 22 makes had at least one row in 2024–2027. Only 18 had rows in 2000 and 2005, 19 in 2010, 20 in 2015, and 21 in 2020. Zero means an empty official response, not proof that the manufacturer had no motorcycle that year. For example, CFMOTO returns no row until 2022 in this source, although the manufacturer existed earlier. Conversely, 2027 rows are evidence that vPIC currently holds future-year records, not proof of release, production, or availability in any market.

### Read-only reproduction

```sh
base=https://vpic.nhtsa.dot.gov/api/vehicles
curl -s "$base/GetMakesForVehicleType/motorcycle?format=json" |
  jq '.Results[] | select(.MakeName=="HONDA")'

curl -s "$base/GetModelsForMakeIdYear/makeId/474/modelyear/2026/vehicleType/motorcycle?format=json" |
  jq '{count:(.Results|length), rows:.Results}'
```

For each make ID, the audit iterated years 2000 through 2027, recorded `Count`, deduplicated `Model_Name` within each response, then counted distinct `year|Model_Name` and distinct model names across 2000–2026. No database or application write occurred. The first direct shell attempt triggered HTTP 403 after 150 requests; the completed measurement used the same official URLs through the research fetch service in batches of 12–16. This demonstrates that quotas exist even though the FAQ does not publish fixed numbers. Production research should use lower concurrency and backoff. NHTSA's standalone download page expressly says its local database is limited to VIN decoding and that make/model retrieval still requires the APIs.

### Feasibility verdict

Use vPIC as the initial candidate baseline for 2000–2026, with 2027 queried only when the API returns records and clearly labeled future/announced. Keep all unproven dimensions `UNKNOWN`. Never label vPIC rows manufacturer verified or globally available.

## 4. Official manufacturer enrichment

No documented public bulk catalog API was found for the 22 priority manufacturers. Official data is mainly localized product pages, JavaScript selectors, manuals, parts catalogs, and individual PDFs. This is the best authority for exact specifications, but only after source-specific rights review. Store links and metadata rather than copying protected publications unless permission expressly allows storage and use.

“Unknown” below means the portal publishes no durable figure or policy. Model/configuration counts are unknown for every portal because none exposes a documented bulk inventory; counting page links would not prove completeness. Public owner documents are generally no-cost to view, but that does not grant bulk reuse.

| Manufacturer | Primary official source | Years, identity fields, market | Access format | Cadence / limits / stability | Cost, rights, count |
|---|---|---|---|---|---|
| Honda | [MotoPub Europe](https://www.hondamotopub.com/HMEE), [license](https://www.hondamotopub.com/license/NCXCAE) | Regional 2000+ varies; model/year/displacement, locale | Web selector, PDF | Cadence and rate limit unknown; established portal | Public viewing; copying/distribution restricted; count unknown |
| Yamaha | [Owner Manual Library](https://library.ymcapps.net/library/om/app/index.html?baseCode=6150&langId=02) | Current/some legacy; model/manual/VIN, regional locale | Dynamic web, PDF | Says updated as products appear; limit/SLA unknown | Public viewing; reuse unclear; count unknown |
| Kawasaki | [Owner Center](https://www.kawasaki.com/en-us/owner-center/service-manuals) | US current/late legacy; year/model, parts | Dynamic web, PDF/diagrams | Cadence/limit unknown; stable owner portal | Owner docs public; service docs may cost; count unknown |
| Suzuki | [Owner manuals](https://suzukimotorcycles.com/resources/owners-manuals/), [global models](https://www.globalsuzuki.com/motorcycle/) | Current/partial history; regional model/spec | Web, PDF | Launch-driven estimate; limit/SLA unknown; fragmented regions | Public viewing; reuse unclear; count unknown |
| BMW | [Rider manuals](https://manuals.bmw-motorrad.com/en/rider-manual) | Current/historical families; VIN/model, language | Search portal, PDF | Publication-driven estimate; limit/SLA unknown; established | Public viewing; reuse unclear; count unknown |
| Ducati | [Owner manuals](https://www.ducati.com/gb/en/service-maintenance/owner-manuals) | Current/partial history; trim specs, locale | Web, PDF | Launch-driven estimate; limit/SLA unknown; locale URLs change | Public viewing; reuse unclear; count unknown |
| KTM | [Manuals](https://www.ktm.com/en-us/service/manuals.html), [Print on Demand](https://print.ktm.com/) | Current/stronger older archive; model code/year/language | Dynamic web, PDF/print | Publication-driven; limit/SLA unknown; established archive | Some documents paid; reuse controlled; count unknown |
| Triumph | [Owner Handbook Library](https://www.triumphmotorcycles.com/owners/manuals) | Current/some legacy; model/market/language | Dynamic web, PDF | Cadence/limit/SLA unknown; established | Public viewing; reuse unclear; count unknown |
| Aprilia | [Manuals](https://manuals.aprilia.com/) | Current/partial legacy; regional model/language | Web, PDF | Cadence/limit/SLA unknown; availability varies | Public viewing; reuse unclear; count unknown |
| Harley-Davidson | [Service Information Portal](https://serviceinfo.harley-davidson.com/) | Current/substantial legacy; year/model/market | Portal, PDF/HTML | Publication-driven; account/limit/SLA unknown; established | Owner docs public; service data paid/licensed; count unknown |
| Royal Enfield | [Owner manuals](https://www.royalenfield.com/uk/en/support/owners-manual) | Current/recent legacy; regional model/year | Dynamic web, PDF | Cadence/limit/SLA unknown; regional paths change | Public viewing; reuse unclear; count unknown |
| CFMOTO | [US manuals](https://cfmotousa.com/resources/owners-manuals) | Current/recent US; model/spec/market | Web, PDF | Launch-driven estimate; limit/SLA unknown; regional | Public viewing; reuse unclear; count unknown |
| Benelli | [Official site](https://www.benelli.com/) | Current regional models; weak legacy | Dynamic web | Cadence/limit/SLA unknown; regional variability | Public viewing; request license; count unknown |
| Kymco | [Global](https://www.kymco.com/), [US owners](https://kymcousa.com/owners/) | Current/partial legacy; market-specific specs | Regional web, PDF | Cadence/limit/SLA unknown; fragmented | Public viewing; reuse unclear; count unknown |
| SYM | [Official global site](https://www.sym.com.tw/) | Regional current; history incomplete | Regional web | Cadence/limit/SLA unknown; distributor-dependent | Public viewing; request data/license; count unknown |
| Piaggio | [Manuals](https://manuals.piaggio.com/) | Current/partial legacy; model/language/market | Dynamic web, PDF | Cadence/limit/SLA unknown; outage observed | Public viewing; reuse unclear; count unknown |
| Vespa | [Manuals](https://manuals.vespa.com/?lang=en) | Current/partial legacy; model/language/market | Dynamic web, PDF | Cadence/limit/SLA unknown; group portal | Public viewing; reuse unclear; count unknown |
| Husqvarna | [User manuals](https://www.husqvarna-motorcycles.com/en-in/service/user-manuals.html) | Current/recent; model/year/language/region | Dynamic web, PDF | Publication-driven; limit/SLA unknown; established regional sites | Public viewing; reuse unclear; count unknown |
| Indian | [Owner manuals](https://www.indianmotorcycle.com/en-us/owners-manuals) | Recent US archive; explicit type/year/model | Dynamic selector, PDF | Publication-driven; account/limit/SLA unknown | Public viewing; service data separate; count unknown |
| Moto Guzzi | [Manuals](https://manuals.motoguzzi.com/) | Current/partial legacy; model/language/market | Dynamic web, PDF | Cadence/limit/SLA unknown; availability varies | Public viewing; reuse unclear; count unknown |
| MV Agusta | [Official site](https://www.mvagusta.com/en/) | Current/selected manuals; weak public legacy | Dynamic web, PDF where present | Cadence/limit/SLA unknown; no stable archive found | Public viewing; seek license; count unknown |
| Zero | [Owners resources](https://zeromotorcycles.com/owners) | 2006 onward; current/selected prior years; EV specs, market | Web, PDF | Publication-driven; limit/SLA unknown; established | Public viewing; reuse unclear; count unknown |

### Coverage tiers

- **Tier A, permission-first link/metadata enrichment:** Honda, Yamaha, Kawasaki, BMW, Ducati, KTM, Triumph, Harley-Davidson, Indian, Royal Enfield, Husqvarna.
- **Tier B, regional manual review:** Suzuki, Aprilia, Piaggio, Vespa, Moto Guzzi, CFMOTO, Zero, Kymco.
- **Tier C, partnership or explicit license before automation:** Benelli, SYM, MV Agusta.

Product pages and manuals may identify announced 2026+ models, but an announcement is not proof of production, every market, or a final specification. A future design should represent lifecycle separately and must not silently add announced models to rider selectors.

## 5. Other official government and registry sources

### Operational comparison

This table makes unavailable dimensions explicit for every non-manufacturer candidate considered.

| Source | Estimated/measured breadth | Format and fields | Update cadence | Rate limits / stability | Cost and reuse |
|---|---|---|---|---|---|
| vPIC | Measured 22 makes, 12,293 make/model/year pairs, 1,557 per-make names for 2000–26 | Public JSON/XML/CSV API; make/model/year IDs; no trim/displacement/market | Continuously updated; release notes and monthly standalone decoder snapshots | Quotas confirmed but numbers unpublished; 403 observed; established government service, no SLA | Free; US government data; not manufacturer verification |
| Australia BITRE | Measured ~1,706 motorcycle make/model/motive-power combinations in Jan 2024 snapshot | Downloadable CSV/CKAN; aggregate counts, make/model/motive power | No promised cadence; metadata update is not a new observation | Static download, operationally stable; no API quota material | Free, CC BY 2.5 AU |
| UK MOT bulk / DVLA VES | Total motorcycle catalog count unavailable; record universe is registrations/tests | Bulk files and authenticated JSON; observed make/model/engine size, dates | Live VES and periodic bulk, exact promise not established | Credentials and service-specific limits; official/stable, no catalog SLA | Catalogue describes OGL/licence-free data; access terms apply |
| EU type-approval register | Zero downloadable distributions observed | Portal metadata only; proposed approval/manufacturer/CO2 fields | Unknown | No usable endpoint/distribution | License/cost unknown; not currently feasible |
| Eurostat | Aggregate country/year/engine-band dimensions; no model count | Free JSON/SDMX API | Database updated twice daily; latest version only | No universal published RPM found; cache large queries | Free with dataset notices/attribution |
| UNECE statistics | Country/year/category counts vary by table/reporting country; no model count | PXWeb metadata GET and read-only POST | Reporting-cycle dependent; exact cadence varies | Public endpoint; no SLA/quota found | Public; terms/attribution review required |
| Japan MLIT recalls | Recall cases only; catalog count not applicable | HTML/PDF; make/model/recall details | Updated as recalls are published | Public official pages; no SLA/rate policy found | Free viewing; bulk reuse license not found |
| Wikidata | Global but incomplete; catalog/model count not treated as authoritative | CC0 dumps/SPARQL; IDs, aliases, occasional specs | Continuous community edits; dumps periodic | Five parallel queries/IP documented; responsiveness varies | Free CC0 structured data |
| VehicleDatabases | Vendor claim 40,000+ models, 1894–2026 | Paid JSON; claimed trim, displacement and specifications | Unknown/not published | Vendor claims 99.9% uptime; quota/SLA not public | Trial credits; price and storage/display rights require contract |
| MarketCheck | Count/year/schema not published | Commercial API, motorcycle pricing/production claims | Unknown | Limits/SLA not published | Price and reuse require contract |
| J.D. Power/ChromeData | Motorcycle breadth not verified; automotive catalog claim ~30 years | Commercial API/files, normalized features/VIN | Unknown | Sales-led service; motorcycle stability unknown | Paid contract; rights unknown until proposal |
| Bikez/Kaggle | Dataset-card claim 40,000+ specs, 1896–2025; not independently accepted | Download files, likely rich specs | Snapshot/stale; no reliable cadence | Static platform download | Dataset-specific license does not cure upstream scrape rights; reject |
| Small GitHub datasets | Counts generally small/unknown; one proprietary sample claims 35,000+ variants | JSON/CSV samples | Infrequent/unknown | No SLA; low-maintenance repositories | Repository license may not cover upstream data; reject |

### Australia BITRE

The official [Road vehicles Australia, January 2024](https://data.gov.au/data/dataset/road-vehicles-australia-january-2024) dataset is derived from state and territory registration systems and replaces the discontinued ABS Motor Vehicle Census. Metadata showed creation on 2024-08-01 and update on 2025-10-16. The make/model resource is licensed CC BY 2.5 Australia.

Measured from the CSV on 2026-09-19: approximately 1,706 distinct motorcycle make/model/motive-power combinations, depending on unknown/confidentialized row filtering. It provides registered-fleet evidence, not production configurations. It lacks displacement, trim, VIN/type-approval identity, and continuous model-year history.

Use: validate Australian market presence and aliases. Do not seed exact configurations from aggregate strings.

### UK DVSA, DVLA, and VCA

- [DVSA MOT bulk format](https://documentation.history.mot.api.gov.uk/mot-history-api/download-vehicle-mot-history-data/bulk-file-formats)
- [DVLA Vehicle Enquiry API](https://developer-portal.driver-vehicle-licensing.api.gov.uk/apis/vehicle-enquiry-service/v1.2.0-vehicle-enquiry-service.html)
- [Vehicle Certification Agency](https://www.vehicle-certification-agency.gov.uk/vehicle-type-approval/)

MOT bulk data includes make, model, engine size, manufacture/registration dates, and observed registration/test history. The Vehicle Enquiry API requires a registration number and is not a catalog enumeration API. VCA is the UK type-approval authority but does not expose a complete public machine-readable motorcycle model registry.

Use: market corroboration and alias analysis under applicable terms. Do not treat observed registration spellings as canonical trims.

### EU type approval, Eurostat, and UNECE

The [EU type approval register catalog record](https://data.europa.eu/data/datasets/type-approval-register?locale=en) described potentially valuable approval and manufacturer fields but displayed zero distributions when checked. It is a monitor item, not an ingestible source.

[Eurostat motorcycles by engine size](https://ec.europa.eu/eurostat/databrowser/view/road_eqs_motorc/default/table?lang=en) and [UNECE transport tables](https://w3.unece.org/PXWeb2015/pxweb/en/STAT/STAT__40-TRTRANS__03-TRRoadFleet/07_en_TRRoadNewVeh_r.px) provide official country/year/category aggregates. Eurostat documents free API access and twice-daily dataset updates, but retains the latest database version rather than an immutable historical API snapshot. Neither source supplies model/trim identity.

Use: measure country/year/engine-band gaps and prioritize manufacturer enrichment, not catalog rows.

### Japan MLIT

The [MLIT recall register](https://www.mlit.go.jp/en/jidosha/vehicle_recall_17.html) contains official make/model recall evidence and linked documents. Coverage is recall-dependent, not a product universe, and no normalized catalog API or clear bulk reuse license was found.

Use: official corroboration for recalled models only.

## 6. Open, community, and commercial options

### Wikidata

[Wikidata structured data is CC0](https://www.wikidata.org/wiki/Wikidata:Licensing). The SPARQL service and dumps can provide entity IDs, manufacturer relationships, aliases, countries, occasional displacement/power values, and links. Coverage and property completeness are community-maintained and uneven. Public query service limits and responsiveness vary; bulk work should use dated dumps rather than make the live endpoint a production dependency.

Use: aliases, cross-references, and candidate discovery. Never set `MANUFACTURER_VERIFIED` from Wikidata or overwrite a stronger source.

Example:

```sh
curl -G 'https://query.wikidata.org/sparql' \
  --data-urlencode 'query=SELECT ?item ?itemLabel ?make ?disp WHERE {
    ?item wdt:P31/wdt:P279* wd:Q34493; wdt:P176 ?make.
    OPTIONAL {?item wdt:P2067 ?disp}
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
  } LIMIT 20' \
  -H 'Accept: application/sparql-results+json'
```

### Commercial catalogs

[VehicleDatabases](https://vehicledatabases.com/api/motorcycle-data) claims 40,000+ motorcycle models from 1894–2026, JSON access, trim and displacement fields, and 99.9% uptime. It advertises limited trial credits, but durable pricing, quotas, update cadence, and redistribution rights were not publicly established.

[MarketCheck](https://www.marketcheck.com/apis/motorcycles) advertises motorcycle production/pricing data but does not publicly establish the needed counts, schema, quotas, or price. J.D. Power/ChromeData is a sales-led normalized vehicle-data option, but public motorcycle scope was not verified.

Before considering any vendor, require a contract and sample export that establish:

- exact motorcycle manufacturer, model, year, trim, market, and language coverage;
- row counts for all 22 priority manufacturers by year, especially 2000, 2010, 2020, 2024, 2025, 2026, and announced next year;
- canonical IDs and alias history;
- update and correction cadence;
- API/bulk limits, SLA, cost, and termination export;
- rights to persist, transform, display, and retain historical rows;
- field-level provenance and whether “official” means manufacturer-supplied;
- deletion/retirement obligations after contract termination.

### Rejected production sources

- Bikez-derived Kaggle datasets advertise tens of thousands of specifications but are scraped/stale and do not establish upstream commercial reuse rights.
- Generic Kaggle motorcycle datasets have dataset-specific and often unclear provenance/licenses.
- Small GitHub collections may carry an MIT license but cannot grant rights they do not own in upstream specifications.
- CarsDataset samples expressly describe the full dataset as proprietary/evaluation-only.
- Fuelly is user-contributed fuel logging, not a catalog.
- Ergast is Formula 1 race data, not motorcycle product data.
- UNECE's vehicle database is approval/test material, not a complete retail model catalog.

These sources may be used to discover leads manually, but not to create rider-visible identities without an independently permitted source.

## 7. Priority-manufacturer and year-gap assessment

### 2000–2026

- **vPIC:** best reproducible breadth; strongest after 1995 but US-oriented, with no reliable trim/displacement/market.
- **Japanese big four:** vPIC breadth is high; official global/regional portals remain fragmented for legacy trims and market names.
- **European premium/performance brands:** vPIC generally covers US lineups; official manuals improve exact specs but historical portal depth varies.
- **Asian scooter/small-displacement brands:** Kymco, SYM, Piaggio, Vespa, Benelli, and CFMOTO have higher non-US market risk. vPIC cannot represent complete regional lineups.
- **Royal Enfield:** recent vPIC coverage is useful, but legacy/global market depth needs official regional evidence.
- **Zero:** legitimate coverage begins after company formation in 2006; EV-specific variants need official documents.
- **Indian, MV Agusta, Zero:** official vPIC make aliases must be mapped explicitly or exact-name filters miss them.

### 2026 and announced years

vPIC returned 2026 rows for all 22 priority manufacturers when correct make aliases were used. This is evidence of API records, not confirmation of final global availability. Manufacturer pages/manuals are the only authoritative enrichment candidate, and announced lifecycle must stay separate from rider-supported production configurations.

### Dimensions with no global baseline

| Dimension | Best available source | Residual risk |
|---|---|---|
| Manufacturer | vPIC + alias registry + official brand | Corporate/brand aliases and historical ownership |
| Model | vPIC baseline, official regional portal enrichment | Marketing names, homologation names, reused model names |
| Year | vPIC request year, official publication/applicability | Calendar year vs model year and carryover models |
| Engine size | Official specs/manuals; some UK observed records | Rounding, multiple engines per model, EV applicability |
| Variant | Official model/spec/manual pages | Packages, editions, colorways, market-only trims |
| Market | Exact official regional source | Global pages do not prove every sales market |
| Language | Publication/page locale | Document language is not necessarily vehicle-market language |

## 8. Proposed additive ingestion design

This is a design proposal only. It does not authorize implementation or data writes.

### Source hierarchy

1. Existing exact RAHAL configuration and stable ID.
2. Manufacturer-authoritative, exact market/year/variant evidence.
3. Government make/model/year baseline such as vPIC.
4. Licensed commercial data with documented provenance.
5. Official registry observations and aggregates for corroboration.
6. CC0/community data for aliases and discovery only.

Lower tiers must never overwrite stronger field-level evidence.

### Mapping rules

| Source field | RAHAL field | Rule |
|---|---|---|
| make name / ID | manufacturer | Store source ID separately; normalize through reviewed aliases; preserve source spelling |
| model name / ID | model | Do not split model names heuristically into trim or displacement |
| requested/model year | modelYear | Require integer and source applicability; distinguish announced lifecycle outside identity |
| displacement | engineSize | Normalize units only from explicit evidence; otherwise `UNKNOWN`; EV remains `UNKNOWN` unless a future approved vocabulary is introduced |
| trim/version/edition | variant | Exact source value; do not infer `Standard` |
| source region/sales market | market | Use an approved market code only when the source proves applicability; a US endpoint alone does not prove an exact retail market |
| publication locale | language | Use exact locale only when it applies to the configuration; otherwise `UNKNOWN` |

Every proposed identity must include all seven values. Missing values become `UNKNOWN`, not null and not wildcards.

### Stable identity and provenance

- Resolve by exact normalized seven-dimensional key first.
- If the key exists, attach a new source link or proposed enrichment; retain its configuration ID.
- If a richer source would split an existing `UNKNOWN` identity into multiple exact variants, create new proposed configurations. Do not mutate the old identity while motorcycles or knowledge depend on it.
- Record source URL, provider, retrieved timestamp, source version/publication date, rights status, limitations, and content checksum.
- Preserve raw response hashes and normalized record hashes.
- Store field-level evidence in the manufacturer knowledge provenance graph where applicable.
- Government, community, commercial, and internally curated records remain `IMPORTED`, not `MANUFACTURER_VERIFIED`.
- Manufacturer verification requires an exact official source and provenance chain under existing verification rules.

### Resumability and idempotency

- Use one immutable import run per source version/snapshot.
- Bound tasks by source, upstream make ID, market, and year.
- Preserve the existing unique make/year task behavior for vPIC; add market only for sources that actually expose it.
- Before persistence, compute a deterministic source-response checksum and candidate normalized key.
- Replaying the same task/checksum must create no duplicate identity or source link.
- A changed upstream response creates a new source version or run; it must not rewrite historical evidence.
- Failed tasks remain resumable with bounded retries, throttling, and recorded errors.

### Alias and duplicate policy

- Maintain a reviewed alias table or proposal file for brand and model names, including vPIC aliases for Indian, MV Agusta, and Zero.
- Automated normalization may fold case, punctuation, and whitespace only.
- Do not automatically merge names that may represent distinct models or markets.
- Produce candidate duplicate groups based on source IDs, normalized names, year, displacement, and official aliases.
- Require human approval for semantic merges.
- Never repoint registered motorcycles during a catalog import.

### Conflict policy

- Keep conflicting facts as separate immutable evidence.
- Prefer exact market, year, variant, and language applicability over broad evidence.
- Prefer an official manufacturer source for specifications, but do not erase government or historical provenance.
- A newer document supersedes an older source version only when applicability is the same and the source explicitly revises it.
- Unresolved conflicts block manufacturer verification and rider-visible support for the affected exact configuration.

## 9. Non-destructive validation and rollout plan

### Phase 0 — approval and rights

1. User approves the baseline source, target years/markets, and priority manufacturers.
2. Rights review approves each planned access method and stored content.
3. For commercial data, a signed contract confirms persistence, display, archival, and termination rights.
4. No database write or importer execution occurs before these approvals.

### Phase 1 — immutable read-only capture

1. Query a bounded sample: priority makes for 2000, 2005, 2010, 2015, 2020, 2024, 2025, and 2026.
2. Save response metadata, URLs, retrieval timestamps, checksums, and scripts outside the live database.
3. Count raw rows, unique upstream model IDs, normalized make/model/year candidates, aliases, and empty responses.
4. Re-run a sample to confirm deterministic normalization and identify upstream changes.

### Phase 2 — offline staging report

Generate a no-write proposal containing:

- new exact identities;
- matches to existing normalized keys;
- possible aliases and duplicates;
- proposed splits from `UNKNOWN`;
- conflicts against curated values;
- source/rights status;
- manufacturer/year/market coverage;
- rows that would be unsupported or blocked.

The staging report must include existing configuration IDs and dependency counts. It must not use the production tables as a disposable staging area.

### Phase 3 — quality gates

An import proposal passes only if:

- all rows have seven non-empty dimensions;
- years are valid and no later than the approved announced horizon;
- every row has an approved source and checksum;
- no duplicate exact normalized keys are proposed;
- no existing configuration ID changes;
- no registered motorcycle or knowledge profile is deleted, nulled, or repointed;
- `UNKNOWN` remains exact and is never broadened;
- manufacturer verification is limited to exact official evidence;
- ambiguous aliases and conflicts are resolved or quarantined;
- selector volume and the 500-item route limit are assessed;
- representative registrations resolve deterministically.

### Phase 4 — explicitly approved additive pilot

Only after a second user approval:

1. Import one manufacturer, a narrow year range, and one source version.
2. Insert new identities and provenance only; do not delete or reseed.
3. Default newly imported candidates to unsupported until quality review if their exact dimensions remain ambiguous.
4. Verify selectors, exact resolution, registration, provenance, and knowledge-profile behavior.
5. Compare inserted/skipped/failed totals with the approved staging report.

### Phase 5 — controlled expansion

Expand by bounded manufacturer/year/market batches. Pause on count drift, elevated aliases, conflicts, missing provenance, or selector ambiguity. Each run remains independently resumable and auditable.

### Rollback and retirement

Rollback means disabling newly supported rows and retiring a source version, not deleting identities. Preserve configurations referenced by motorcycles, knowledge profiles, aggregates, source evidence, or facts. Preserve source snapshots and checksums. Physical deletion requires a separate dependency-aware plan and explicit approval; the current reset audit remains `BLOCKED — DO NOT RESET`.

## 10. Final recommendation

Proceed, if approved later, with a read-only vPIC sampling/staging proof of concept for 2000–2026 using upstream make IDs and an explicit alias registry. Treat it as a US-oriented model/year baseline and retain `UNKNOWN` for engine size, variant, market, and language.

In parallel, seek permission or partnership access for a limited set of high-value manufacturer portals, starting with manufacturers whose official manuals expose model/year/displacement cleanly. Enrichment must be field-level and exact-market, not a wholesale replacement.

Request a commercial vendor sample only if the business value of rapid global trim/spec coverage justifies contract and licensing work. Score the sample against the same 22-manufacturer/year matrix before purchase.

Do not use scraped specification datasets, do not claim government or community rows are manufacturer verified, and do not reset the current catalog.

## Citation index

Primary sources checked on 2026-09-19:

1. NHTSA, [vPIC API](https://vpic.nhtsa.dot.gov/api/) and [FAQ](https://vpic.nhtsa.dot.gov/api/Home/Index/FAQ).
2. Australian Government, [Road vehicles Australia, January 2024](https://data.gov.au/data/dataset/road-vehicles-australia-january-2024).
3. UK DVSA, [MOT bulk file formats](https://documentation.history.mot.api.gov.uk/mot-history-api/download-vehicle-mot-history-data/bulk-file-formats).
4. UK DVLA, [Vehicle Enquiry Service API](https://developer-portal.driver-vehicle-licensing.api.gov.uk/apis/vehicle-enquiry-service/v1.2.0-vehicle-enquiry-service.html).
5. UK VCA, [Vehicle type approval](https://www.vehicle-certification-agency.gov.uk/vehicle-type-approval/).
6. European Commission, [EU type approval summary](https://eur-lex.europa.eu/EN/legal-content/summary/motor-vehicles-eu-type-approval-system.html) and [register record](https://data.europa.eu/data/datasets/type-approval-register?locale=en).
7. Eurostat, [API introduction](https://ec.europa.eu/eurostat/web/user-guides/data-browser/api-data-access/api-introduction) and [motorcycle table](https://ec.europa.eu/eurostat/databrowser/view/road_eqs_motorc/default/table?lang=en).
8. UNECE, [road transport PXWeb table](https://w3.unece.org/PXWeb2015/pxweb/en/STAT/STAT__40-TRTRANS__03-TRRoadFleet/07_en_TRRoadNewVeh_r.px).
9. Japan MLIT, [vehicle recalls](https://www.mlit.go.jp/en/jidosha/vehicle_recall_17.html).
10. Wikidata, [licensing](https://www.wikidata.org/wiki/Wikidata:Licensing) and [SPARQL](https://query.wikidata.org/sparql).
11. Official manufacturer portals linked in section 4.
12. Vendor pages linked in section 6; their figures remain vendor claims.