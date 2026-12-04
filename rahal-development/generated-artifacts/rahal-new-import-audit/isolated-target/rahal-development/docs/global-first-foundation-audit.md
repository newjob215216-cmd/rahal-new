# RAHAL — Global-first / localization / regional foundation audit

## 1. Executive summary

**PARTIALLY_SUPPORTED:** RAHAL has a real, catalog-backed application, three-language resources, Saudi Arabic presentation, stable physical-motorcycle identifiers, ownership epochs, provider adapters and server authorization. It does **not** yet have a coherent global regional-context contract. Turkey can be a first beta market; it cannot safely be implemented by turning catalog `market`, display language or device location into the product's country authority.

**BLOCKING:** Separate operating country/market is absent; catalog configuration keys include market and language; money records lack consistent currency semantics; user-selectable unit conversion is absent; date-only versus instant/timezone semantics are incomplete. These are architecture gaps, not authorization to implement changes. See sections 5–10 and 22.

**EXPLICITLY_SUPPORTED:** The currently observable development catalog is **383 supported configurations, 25 manufacturers, 48 manufacturer/model pairs**, not an independently verified worldwide catalog. All configurations have `market=GLOBAL`, `language=en`; every specification row is `UNAVAILABLE`. Catalog membership must not be described as manufacturer verification. Runtime evidence is in section 3.

**NEEDS_VERIFICATION:** Production counts, native Arabic/Turkish visual behavior, real store regional offers, provider availability by country and legal/data-residency suitability were not demonstrated. A passing string scanner is not proof of linguistic or visual quality.

Scope: audit only. Product principles supplied for this gate are “Other apps know the rider. RAHAL knows the motorcycle,” “Simple on the surface. Deep underneath,” and “AI explains. Core decides. Evidence proves. History remembers. Catalog defines. Algorithms calculate.” Turkey is the first beta market, not the core boundary. Only this document is added. No implementation or data repair is authorized by a finding below.

Classification convention: each finding uses the requested vocabulary. `BLOCKING` means blocking a defensible global-first foundation, not that this audit could not finish; `ABSENT` is limited to the inspected implementation, not external vendor capabilities; `UNKNOWN` is used where repository evidence cannot establish an answer. Recommendations are explicitly proposals, not existing functionality.

## 2. Exact repository revision inspected

**EXPLICITLY_SUPPORTED — R01:** Inspected clean `main` at:

`d8db0f40d968e13d9c0048827e2a8aa8bc48e02e`

Evidence: `git rev-parse HEAD`, `git status --short` before inspection. No uncommitted application changes were present. The previous closure work is part of this revision. No remote fetch, deployment or production-parity inference was made.

All line references below refer to this revision. Important evidence is code, schema, tests and observed read-only runtime results—not older handoff documents.

## 3. Current runtime/environment verification

**EXPLICITLY_SUPPORTED — R02:** Development PostgreSQL was inspected using read-only SQL. Its timezone setting is `GMT`, and the migration ledger has 64 rows. This audit did not apply migrations, seed/import catalog data, create users, invoke recalculation or run write-route probes.

Observed catalog counts:

| Measurement | Result | Definition |
|---|---:|---|
| Total configurations | 383 | All `motorcycle_configurations` rows |
| Supported configurations | 383 | `supported=true` |
| Manufacturers | 25 | Distinct manufacturer strings |
| Models | 48 | Distinct `(manufacturer,model)` pairs, not bare model names |
| Variant labels | 3 | `Standard` 367, `Tour` 9, `Adventure Sports` 7 |
| Model/variant pairs | 49 | Distinct `(manufacturer,model,variant)` |
| Markets | 1 | `GLOBAL`: 383 |
| Catalog languages | 1 | `en`: 383 |
| Catalog source rows | 2 | Both provider `RAHAL`, status `IMPORTED` |
| Configuration/source links | 408 | Join rows, not independent sources |
| Specification verification | 383 `UNAVAILABLE` | Zero `IMPORTED` or `MANUFACTURER_VERIFIED` spec rows returned |
| Knowledge-profile status distribution | No rows | No status groups returned; not “all verified” |

**NEEDS_VERIFICATION — R03:** The discussion's “very large catalog” is not a verified count. This snapshot shows 383, not an assumed import target or a production total. No other environment was queried; there is no demonstrated cross-environment parity or a known alternate count to substitute.

Reproducible read-only SQL used:

```sql
SELECT count(*) total, count(*) FILTER (WHERE supported) supported,
       count(DISTINCT manufacturer) manufacturers,
       count(DISTINCT (manufacturer,model)) models,
       count(DISTINCT variant) variant_labels,
       count(DISTINCT (manufacturer,model,variant)) model_variants,
       count(DISTINCT market) markets
FROM motorcycle_configurations;
SELECT market,language,count(*) n
FROM motorcycle_configurations GROUP BY market,language ORDER BY n DESC;
SELECT provider,status,count(*) n FROM catalog_sources GROUP BY provider,status;
SELECT verification_status,count(*) n
FROM motorcycle_configuration_specs GROUP BY verification_status;
SELECT count(*) source_links FROM motorcycle_configuration_sources;
SELECT status,count(*) n FROM motorcycle_knowledge_profiles GROUP BY status;
SELECT variant,count(*) n FROM motorcycle_configurations GROUP BY variant;
SHOW timezone;
SELECT count(*) migrations FROM drizzle.__drizzle_migrations;
```

**EXPLICITLY_SUPPORTED — R04:** Development `/api/readyz` returned HTTP 200, `{"status":"ready"}` through the proxied URL and in the preview screenshot. Anonymous GET `/api/catalog/manufacturers` returned 25 names. Resolving Honda / Gold Wing / 2024 returned `UNIQUE`, ID `global-honda-gold-wing-tour-2024`, `1833cc`, `Tour`, `GLOBAL`, `en`, manufacturer-origin metadata Japan. Adding `market=TR&locale=tr` returned the **same** result. Calling resolve without required dimensions returned 400 / `INVALID_CATALOG_QUERY`. These are four read-only public API contract probes, not authenticated workflow testing.

**EXPLICITLY_SUPPORTED — R05:** Verification commands/results:

```sh
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache \
  src/lib/localization.test.ts src/lib/motorcycleCatalog.test.ts \
  src/lib/curatedCatalogMigration.test.ts src/lib/catalogQuality.test.ts \
  src/lib/vpicCatalogImporter.test.ts src/lib/mapProviders.test.ts \
  src/lib/billingProviders.test.ts
# One execution: 66 tests, 7 files, all passed.

cd artifacts/rahal
node --experimental-strip-types --test tests/*localization*.test.ts \
  tests/saudi-locale.test.ts tests/add-bike-catalog-flow.test.ts \
  tests/hardcoded-strings.test.ts
# One execution: 43 tests, all passed. Node module-type warnings only.

# From workspace root:
pnpm --filter @workspace/api-server run typecheck
pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/rahal run typecheck
# All exited 0; API bundler emitted large-bundle warnings.

cd artifacts/rahal-control-center
node scripts/check-localization.mjs
# Passed: 0 static visible strings requiring review,
# 311 keys, 294 static references; EN/AR/TR parity checked.
```

The admin checker initially failed because it was invoked from the workspace root and looked for root `src/pages`; rerunning from its package directory passed without changes. No test expectation was edited. The API unit count comprises localization 9, catalog helper 2, curated migration static assertions 4, catalog quality 3, importer 5, maps 38, billing adapters 5. Do not label 109 as one combined execution.

**NEEDS_VERIFICATION — R06:** No production database, paid provider, native emulator, physical device, signed-in UI, full mobile bundle, DST/timezone matrix or cross-country end-to-end journey was exercised. DB-writing integration suites were deliberately not run under this read-only gate. Their existing assertions may inform code inspection but are not reported as executed evidence. Build generated ignored output only; no source/runtime configuration was changed.

## 4. Locale architecture

| Finding | Classification | Repository evidence and result |
|---|---|---|
| L01 Consumer resolution | EXPLICITLY_SUPPORTED | `artifacts/rahal/localization/index.ts:9–28,1451–1535`, `normalizeLocale`, `LocalizationProvider`: selectable `en`, `ar`, `ar-SA`, `tr`; legacy `sa` normalizes to `ar-SA`; device locale when no stored preference; unsupported languages become English. Guest default can become Arabic without persisting it. |
| L02 Persistence | PARTIALLY_SUPPORTED | Same provider uses device-global AsyncStorage key `rahal.selected-language`, not account-scoped storage. `artifacts/rahal/app/language.tsx:13–29` persists choice and submits account preference; `app/_layout.tsx:476–583` hydrates it from bootstrap. `app/account.tsx:158` and language selection send `sa` for Saudi Arabic despite canonical client `ar-SA`. `artifacts/api-server/src/routes/account.ts:84–126` validates/stores preference; `lib/db/src/schema/rahal.ts:46–60` defaults it to `en`. Shared-device/account-switch precedence is not a formal global contract. |
| L03 Server negotiation | PARTIALLY_SUPPORTED | `artifacts/api-server/src/lib/localization.ts`, `negotiateLocale`, `direction`, `text`, `enumText`: query `locale`, then `lang`, then weighted Accept-Language; region subtags discarded; fallback English. `ar-SA` becomes `ar`; legacy `sa` is not a supported server language. Server text falls back English/key, unlike consumer missing-key visibility. |
| L04 RTL/LTR | PARTIALLY_SUPPORTED | Consumer provider calls `I18nManager.allowRTL/forceRTL`; web sets document lang/dir. `artifacts/rahal-control-center/src/lib/i18n.tsx:152–184` sets admin direction. Public Passport/sale HTML uses `direction(locale)` and isolated values; renderer assertions in server localization tests pass. Native immediate switching/restart behavior, mixed-script layout and assistive technology remain unverified. |
| L05 Interpolation/plurals | BLOCKING | Consumer `replaceValues/translate`, `localization/index.ts:1459–1471`, performs string substitution only; no plural-rule engine in that module. `account.syncQuestion` and `account.synced` at line 47 use `{plural}`. Arabic plural categories cannot be established by English suffix interpolation. Existing placeholder tests check selected resources, not all plural categories. |
| L06 Formatters | PARTIALLY_SUPPORTED | Consumer `formatNumber/formatDate/formatCurrency`, lines 1473–1479,1548–1550, use Intl; currency defaults USD. Date options can accept a timezone but no preference resolver supplies one consistently. Server `localizedDate` omits timezone. Admin `formatDate`, `i18n.tsx:199–204`, likewise uses host defaults. |

**EXPLICITLY_SUPPORTED — L07:** Inspected locale setters store display preference, not owner identity or country. No claim that selecting Turkish proves residence in Turkey. The risk is a future conflation, compounded by the existing *catalog* `language` dimension; these are not interchangeable.

## 5. Market architecture

**PARTIALLY_SUPPORTED — M01:** `lib/db/src/schema/rahal.ts:20–43`, `motorcycleConfigurationsTable`, stores free-text market and language, defaults `UNKNOWN`, and indexes all seven identity dimensions. `artifacts/api-server/src/routes/motorcycleCatalog.ts:14–22`, `configurationKey`, includes both in the normalized key. This is an exact configuration/source-context identifier, not a rider's mutable market preference.

**ABSENT — M02:** A separate current operating-market entity/history is not present on the inspected users/motorcycles/ownership schema (`rahal.ts:46–60,163–219`). Workshop country and catalog-request market are different concepts (`rahal.ts:723,1764–1773`). There is no safe “move this motorcycle's operating market” command in the inspected Garage profile update; `routes/garage.ts:466` instead treats market as immutable identity.

**BLOCKING — M03:** The product's variable market cannot simply overwrite saved configuration market. That would alter lookup identity, applicability and potentially future calculation inputs. Proposal: preserve existing configuration pins, and design independent operating-market context before regional implementation. No schema is changed here.

**PARTIALLY_SUPPORTED — M04:** Markets are extensible strings, not a restrictive Saudi/Turkey enum. But arbitrary strings are not a validated market vocabulary. `routes/motorcycleCatalog.ts:60–66` bounds requests; it does not establish legal jurisdiction or eligibility.

## 6. Country architecture

**PARTIALLY_SUPPORTED — C01:** Manufacturer-origin country metadata exists in `artifacts/api-server/src/lib/manufacturerMetadata.ts` (`manufacturerMetadata` lookup); resolution exposes it at `routes/motorcycleCatalog.ts:134–145`. The live Honda result says Japan. That is brand-origin display metadata, not country of manufacture of this particular bike, current registration country, rider residence or market availability.

**PARTIALLY_SUPPORTED — C02:** Workshop `country` is free-text (`lib/db/src/schema/rahal.ts:723`; API contract `lib/api-spec/openapi.yaml:4827,4867`). Golden-road `region/city/governorate` is route geography (`openapi.yaml:2453–2459`), not an account jurisdiction.

**ABSENT — C03:** No independent, consistently validated country-of-operation/residence/registration contract was found in users/motorcycles schema or Garage commands. Proposal: define distinct purposes and provenance; do not make device GPS, manufacturer flags, locale or a country header authoritative.

## 7. Currency architecture

**BLOCKING — CU01:** There is no consistent persisted money object. `lib/db/src/schema/rahal.ts:763–792` stores maintenance `cost`; `:896–903` fuel `price`; `:919–925` part `price`. These numeric fields have no companion currency. `artifacts/api-server/src/lib/syncPrimitives.ts:27–29` allows raw price fields in fuel/part sync. Reformatting them as TRY/SAR/USD on market change would invent monetary meaning.

**PARTIALLY_SUPPORTED — CU02:** Consumer `formatCurrency` supports an explicit code, but defaults to `"USD"` (`localization/index.ts:1550`). This is presentation only; no account/market currency resolver or exchange conversion was found in these money paths. There is no basis to infer stored prices' currency from interface language.

**PARTIALLY_SUPPORTED — CU03:** Receipt currency is persisted inside OCR evidence as text. `artifacts/api-server/src/lib/receiptOcr.ts:11–28` trims it to 12 characters and requires nonempty content; it does not validate ISO 4217, decimal separators or monetary scale. `lib/maintenanceCommand.ts:25–65`, invoice fingerprint, includes normalized textual total/currency. Equivalent localized amounts/date spellings may fingerprint differently; that is an evidence-deduplication risk, not an exchange-rate mechanism.

**EXPLICITLY_SUPPORTED — CU04:** Client receipt currency is not a purchase-entitlement credential. `artifacts/api-server/src/lib/billingProviders.ts:4–44` defines signed/verified purchase identifiers, product, provider timestamps and status; no client amount/currency determines entitlement in that contract. Native `artifacts/rahal/lib/storeBilling.ts:8–13,45–58` submits product/token/transaction evidence, not a user-selected price.

**NEEDS_VERIFICATION — CU05:** Real storefront localized offers/prices were not exercised. `storeBilling.ts:39–43` fetches platform products; `app/monetization.tsx:114–154` renders access/plan information but has no complete price/currency presentation contract. No FX provider is selected and no pricing decision is proposed. Repository searches found the explicit USD formatter default and receipt currency path, not a demonstrated SAR/TRY regional pricing engine.

## 8. Units architecture

**PARTIALLY_SUPPORTED — U01:** Distance/speed use metric conventions: GPS calculations in `artifacts/rahal/lib/gps.ts:1–45`; public unit formatter in server `localization.ts` accepts `kilometer`/`celsius`; ride detail renders literal `km/h` at `artifacts/rahal/app/ride-history/[id]/[rideId].tsx:362`. Consumer translation labels `ride.distanceKm`, `ride.speedKmh`, `ride.summary` (`localization/index.ts:55`) are metric. Scanner UI hardcodes `KM` at `app/(tabs)/ai.tsx:818`.

**BLOCKING — U02:** No unit-system preference/conversion boundary was found in consumer localization context or user schema. Numeric values and English metric suffixes are not equivalent to a reversible, explicit unit contract. A US odometer entry must not silently become kilometers. Existing V9 mileage semantics must remain frozen.

**PARTIALLY_SUPPORTED — U03:** Fuel is canonical `liters` with numeric mileage (`rahal.ts:896–904`). No user-selectable MPG / US-vs-imperial gallon / L-per-100km contract was found there or in the localization provider. Engine displacement is a string exact identity dimension (`rahal.ts:27`), e.g. `1833cc`; presentation must not rename this stored identity to localize the suffix.

**ABSENT — U04:** A general presentation converter for temperature, weight, torque and power was not found in the audited localization/unit paths. Source facts can carry units (`rahal.ts`, `manufacturerFactsTable`), but that is not selectable °C/°F, kg/lb, Nm/lb-ft or kW/hp presentation. The separate research `artifacts/api-server/src/lib/mileageEvidenceBoundary.ts::unitFor` declares canonical quantities, including temperature K; it must not be misrepresented as shipped global UI or permission to alter V9.

## 9. Time/timezone architecture

**EXPLICITLY_SUPPORTED — T01:** Persisted domain instants generally use PostgreSQL `timestamp with time zone`: ownership `rahal.ts:203–219`; maintenance `:770,779,792`; rides `:809–890`; history `:949–962`; component lifecycle `:1254–1259`. This preserves instants, **not** the original user timezone or the date-only intention. Development DB currently reports GMT.

| Scope | Classification | Authority / remaining distinction |
|---|---|---|
| History/evidence | PARTIALLY_SUPPORTED | `rahal.ts:949–962`, `motorcycleHistoryEventsTable`, distinguishes eventAt and createdAt; user occurrence time and server creation time are not equivalent. No original-zone contract accompanies all events. |
| Maintenance | PARTIALLY_SUPPORTED | `routes/maintenance.ts:306–347` parses supplied completion/receipt dates with `new Date`, serializes ISO; `lib/maintenanceEngine.ts:144–152` month arithmetic explicitly uses UTC. A naive local string or date-only receipt can lose civil-date intent; localized strings must not be sent back as timestamps. |
| Ownership | EXPLICITLY_SUPPORTED | `routes/ownership.ts:441–468,512–519` uses server `now` for expiry and epoch transition, retaining physical bike ID. Locale is not the ownership clock. |
| Garage | PARTIALLY_SUPPORTED | `lib/garageAccess.ts:46–52` checks paid-period end against server now; bike trash/purge instants live in schema `rahal.ts:163–201`. UI expiry uses `toLocaleString()` without selected locale at `app/account.tsx:455`. |
| Rides | PARTIALLY_SUPPORTED | `lib/gps.ts:5,33–34` consumes device timestamps and rejects nonpositive intervals; ride persistence separately stores lifecycle times. This is mixed device-observation/server-operation authority, not “all timestamps are server generated.” |
| AI / Scanner | PARTIALLY_SUPPORTED | `routes/aiReceipt.ts` proposal lifecycle stores expiry and rechecks ownership/revision; `lib/receiptOcr.ts:18,28` accepts parseable receipt-date text. User/provider observation dates are distinct from server reservation/expiry timestamps. |
| Billing / credits | EXPLICITLY_SUPPORTED | `routes/billing.ts:36–40,80` uses verified provider event time/version; `lib/aiCredits.ts:73–79` free-cycle arithmetic uses UTC. A client timezone is not an entitlement clock. |
| Scheduled/future work | ABSENT | No reusable IANA-zone/civil-time recurrence contract in the audited locale/user schema and maintenance scheduling modules. Future reminders require one; fixed elapsed retention durations are not local calendar appointments. |

**BLOCKING — T02:** Formatters use device/server host timezone unless explicitly overridden (section 4). No proof that one timezone is globally correct exists. GMT in development is a runtime setting, not a user-region policy. No claim of DST correctness is made without offset/date-only/DST tests. Do not repair this by reinterpreting historical instants.

## 10. Motorcycle identity vs market

**EXPLICITLY_SUPPORTED — ID01:** `lib/db/src/schema/rahal.ts:163–219`, motorcycles and ownerships, separates the bike row ID, public RAHAL motorcycle ID, configuration reference and ownership epochs. `routes/ownership.ts:466–468,512–519` ends the prior epoch and changes owner on the same bike. Locale preference lives on the user/device, not in that public identifier.

**PARTIALLY_SUPPORTED — ID02:** Conceptual Turkey → Saudi Arabia → Germany:

| Dimension | Current result |
|---|---|
| Same physical motorcycle/public ID | Can remain stable; no country prefix/clone operation is required by the inspected ownership path |
| Locale changes | Existing presentation selection can change independently |
| Owner changes | Existing transfer changes owner and appends epoch; it does not create a new bike |
| Historical epochs | Retained as historical, not rewritten into current owner |
| Current operating country/market | No separate persisted contract to express the movement |
| Original exact catalog configuration | Pinned identity must remain; overwriting its market/language is not a relocation operation |

**BLOCKING — ID03:** Full coexistence is **not proved** because two required variable dimensions are absent. Reject the shortcut “use a different market configuration row for each move.” Future design must add contextual interpretation without changing physical identity, keys or past epochs. No cross-country transfer was executed in this audit.

## 11. Catalog architecture

**EXPLICITLY_SUPPORTED — CA01:** Existing selectors, exact resolution, sources, specs and profile gates are real. Evidence: `routes/motorcycleCatalog.ts:28–35,118–145` selects supported rows, resolves manufacturer/year/model, returns exact hidden dimensions; `publicProfile` at `:24–25` exposes only `VERIFIED`; schema `rahal.ts:20–43,66–83,128–158,309–346` separates configurations, source links, specs, images and knowledge profiles. Do not rebuild or duplicate them.

**BLOCKING — CA02:** `GLOBAL` currently labels curated configuration scope, not proven worldwide legal availability or identical regional equipment. `lib/db/migrations/0034_curated_motorcycle_catalog.sql:44–54` explicitly seeds GLOBAL/en; current runtime confirms it. Resolve filters supported manufacturer/model/year, not operating market (`motorcycleCatalog.ts:127–133`); the TR query probe leaves its GLOBAL result unchanged. This is *ignoring an unsupported filter*, not proof of worldwide applicability.

**PARTIALLY_SUPPORTED — CA03:** Multiple market/language representations can coexist because they produce separate seven-dimensional keys. Different variants/engines also coexist. But the schema lacks an explicit cross-market equivalence relation proving that two configuration rows represent the same homologated/specification identity. A different key must not imply a different physical motorcycle, and shared labels must not imply identical equipment.

**EXPLICITLY_SUPPORTED — CA04:** Source/provenance/verification are independently represented: sources status check `rahal.ts:66–83`; configuration specs status `:136–143`; manufacturer source/version/fact verification and applicability `:348–489`. Imported curated rows are not promoted by selection. Runtime: two `RAHAL/IMPORTED` sources, all specs unavailable.

The later expansion's source declaration, `lib/db/migrations/0037_expanded_motorcycle_catalog.sql:10–22`, explicitly calls the data internally curated and representative, not manufacturer-verified or exhaustive. Its presence is migration evidence, not a substitute for the runtime counts above.

**NONBLOCKING — CA05:** Key generation uses default-locale `toLocaleLowerCase()` and trimmed strings (`routes/motorcycleCatalog.ts:14–22`; importer `lib/vpicCatalogImporter.ts:28–36`). Unicode normalization and explicit locale-independent casing are not a documented invariant in those helpers. Turkish I/İ and alternate normalization forms need future tests **before** introducing new import pipelines. Do not regenerate existing keys to “fix” this.

## 12. Regional extension boundaries

**PARTIALLY_SUPPORTED — RE01:** Existing modules provide some seams (catalog, provider interfaces, localization), but there is no composed regional contract. The following is a **proposal only**, not implemented:

| Responsibility | Proposed home | Must never become |
|---|---|---|
| Physical identity, owner/epoch, evidence, history | Core | Locale-specific IDs or a country-header permission |
| Current operating market / country context | Separate market context with explicit purpose/provenance | Mutation of original configuration |
| Language, text direction, plurals | Locale/presentation | Proof of residence or market applicability |
| Date/number/currency display and unit preferences | Presentation | Mutation of canonical amounts, units or timestamps |
| Manufacturer facts / market applicability | Existing catalog + exact configuration/evidence relationships | “GLOBAL therefore verified worldwide” |
| Payment eligibility, taxation, regional legal policy | Commercial/legal policy boundary | Health branch or stored wallet-value destruction |
| Payment/maps/SMS/push/storage implementation | Provider adapter, server selected | Core truth source by virtue of provider name |
| Regional privacy/retention/provider routing | Explicit legal/operational policy | Unreviewed country inference or automatic data transfer |

Turkey, Saudi Arabia, USA, Germany, Japan, Mexico and China can be candidate contexts in future design. None is asserted supported by the present deployment; the table does not authorize creating a country enum or integrating providers.

## 13. Localization readiness

| Surface | Classification | Evidence / limitation |
|---|---|---|
| Settings/auth/security | PARTIALLY_SUPPORTED | Consumer catalog `localization/index.ts` auth/account keys; `app/language.tsx`; bootstrap persistence. Provider/raw errors can bypass translation (`lib/storeBilling.ts:32–36`). Missing/expired-auth visual states were not interactively checked. |
| Garage/catalog | PARTIALLY_SUPPORTED | `app/add-bike.tsx:17,209–211` carries exact market/language; catalog-flow/localization tests pass. Canonical names/details remain source strings; runtime `distinguishingDetails` contains `Tour · GLOBAL`, even with Turkish query. |
| Passport/sale | PARTIALLY_SUPPORTED | Server `lib/localization.ts` and `routes/passport.ts::renderPassportHtml`, `routes/sale.ts::renderSaleHtml`; tested Arabic/Turkish direction/labels. `enumText` returns unknown raw values; external names/free text are not translated or independently verified. |
| History/maintenance | PARTIALLY_SUPPORTED | Translation resources and date formatter exist; event data remains canonical. No evidence that every dynamic event/error/date rendering follows the selected locale and timezone. See T01–T02. |
| Ride/map | PARTIALLY_SUPPORTED | Locale tests pass; literal speed suffix, English background notification and Riyadh default centers remain (section 20). |
| AI/Scanner | PARTIALLY_SUPPORTED | `lib/aiGrounding.ts:21,105,121` carries output locale separately; `routes/ai.ts:688,861–888` uses conversation context. Scanner preview `app/(tabs)/ai.tsx:818` renders raw mileage/total/currency and KM. No locale-safe parsing contract for extracted amount/date strings. |
| Subscription | PARTIALLY_SUPPORTED | `app/monetization.tsx:114–154` uses translated names and RTL layout; section 14 limits typography/price claims. |
| Notifications | BLOCKING | `lib/rideLocationTask.ts:14–15,66–71` uses English “RAHAL ride in progress” / “RAHAL is recording your active ride.” Headless task does not resolve current language. This reaches Arabic/Turkish riders outside the JSX scanner. |
| Admin | PARTIALLY_SUPPORTED | `rahal-control-center/src/lib/i18n.tsx:3–8,138–204` EN/AR/TR with parity/interpolation/RTL; independent localStorage preference, no Saudi variant. Scanner passed; dynamic provider/source text and native admin-equivalent flows are not covered. |
| Empty states/buttons/errors | PARTIALLY_SUPPORTED | Selected resource and static-reference checks pass. Consumer `translate` returns missing keys; server may fall back English. Raw error text and enums remain escape paths; not a complete end-to-end translation guarantee. |

**NEEDS_VERIFICATION — LQ01:** `artifacts/rahal/tests/hardcoded-strings.test.ts:7–25` explicitly allows startup/Passport English phrases, excludes map paths, and scans only narrow literal JSX patterns. It does not prove all allowlisted phrases still render, nor that expressions, notifications or external error messages are localized. Arabic grammar, Turkish casing and mixed LTR identifiers require human/native visual verification; this audit did not rewrite strings.

## 14. Subscription localization readiness

**PARTIALLY_SUPPORTED — SL01:** Existing `app/monetization.tsx:114–154` renders translation-backed plan labels/details and RTL text alignment; `app/account.tsx:414–425` presents translated plan/access text. Commercial identifiers and display labels can already differ; no reason to rename wire IDs to localize a title.

**ABSENT — SL02:** There is no typed naming contract with primary name, localized secondary name, locale-specific typography and fallback policy in the inspected subscription presentation. Two separate Text elements could support “BASE / الأساسي,” but current general layout capability is not implementation of that product direction. No new tier names are chosen here.

**PARTIALLY_SUPPORTED — SL03:** `artifacts/rahal/app/_layout.tsx:9–12,184–187` loads Inter weights; `app/monetization.tsx:246` uses Inter bold/letter spacing. No dedicated Arabic/Turkish typography policy is established by those font choices. Arabic glyph fallback, shaping, mixed-script line heights and native scaling remain **NEEDS_VERIFICATION**.

## 15. Provider abstraction findings

| Provider family | Classification | Existing boundary / regional limitation |
|---|---|---|
| Payments | PARTIALLY_SUPPORTED | `lib/billingProviders.ts:4–44,48–65` has a verify/restore/readiness/notification adapter, but provider union and product mappings are Apple/Google-specific. New regional payment means adapter **and** contract work, not just a locale switch. Verified provider time/status/account binding remain authoritative. |
| Maps | PARTIALLY_SUPPORTED | `lib/mapProviders.ts:17–42,84–119` defines neutral coordinates/places/routes and configurable providers/endpoints/flags; source union contains nominatim/photon/overpass/workshop. Native Google/MapLibre and web map components have separate operational behavior. Regional licensing, coverage and host restrictions are not established. |
| Storage | PARTIALLY_SUPPORTED | `lib/storage/types.ts:1–24` abstracts metadata/read/upload/delete/seal; `lib/storage/replitAdapter.ts:49–98` encapsulates signing and generation semantics. Data residency/region choice is not a locale feature; alternate providers must preserve seal/read/delete guarantees. |
| Catalog/source | PARTIALLY_SUPPORTED | `lib/vpicCatalogImporter.ts:28–36,145–150` preserves unknown dimensions on imported data; schema has provider/provenance. It is a concrete NHTSA ingestion path, not a universal regional-source adapter or manufacturer verification service. |
| SMS | ABSENT | No RAHAL-owned SMS adapter was found in the audited route/lib provider inventory. Authentication SDK capabilities must not be mistaken for a repository-level regional SMS contract. |
| Notifications | PARTIALLY_SUPPORTED | Expo background ride service is implemented (`lib/rideLocationTask.ts`); no general market-selected notification adapter was found in that path. Regional push delivery/compliance remains unverified. |

**EXPLICITLY_SUPPORTED — P01:** Provider selection is not presently an ownership credential in these interfaces. **UNKNOWN:** whether deployed vendor contracts, quotas, geographic availability or account settings meet each target country's needs; no external integration was configured or tested.

## 16. Security/privacy findings

**EXPLICITLY_SUPPORTED — S01:** `artifacts/api-server/src/lib/authenticatedUser.ts:11–24` derives production identity from authenticated claims; test signed headers are guarded by NODE_ENV=test. `lib/garageAccess.ts` uses owner locks, stored entitlements and server time. No country or Accept-Language header is consumed as identity in these inspected authority functions. This is a bounded code finding, not proof that all future regional paths are safe.

**EXPLICITLY_SUPPORTED — S02:** Catalog-backed create/sync checks and immutable profile fields constrain spoofed configuration dimensions (`routes/garage.ts:334–377,466`; `routes/sync.ts:388–407,433–450`). Locale query negotiation affects public presentation, not private ownership. Free-text catalog requests are requests, not automatic verification (`routes/motorcycleCatalog.ts:38–81`).

**PARTIALLY_SUPPORTED — S03:** Receipt currency is client/provider evidence, not billing authority (CU03–CU04), but text normalization affects duplicate evidence fingerprints. That indirect truth path deserves a dedicated evidence contract before localized inputs are normalized; do not silently rewrite stored fingerprints.

**EXPLICITLY_SUPPORTED — S04:** Credits/entitlement expiry use server/provider instants, not selected display timezone (`aiCredits.ts:73–79`; `garageAccess.ts:46–52`; `billing.ts:36–40,80`). User-event timestamps remain separately validated inputs, so this does not prove immunity to all malicious observation dates.

**ABSENT — S05:** There is no regional authorization policy/cache contract to validate yet. `artifacts/rahal/lib/billingCache.ts` is not a server authorization source; existing server rechecks must remain authoritative. A future country flag must neither unlock a bike nor grandfather stale client permissions.

**NEEDS_VERIFICATION — S06:** Cross-market privacy enforcement cannot be demonstrated when current catalog data is only GLOBAL and no independent operating-market policy exists. Private owner checks are stronger evidence than geography, but do not prove future data-residency/legal separation. No regional leakage attack simulation or security scanner was run.

**EXPLICITLY_SUPPORTED — S07:** Existing map availability flags are checked server-side, not merely hidden by the client: `artifacts/api-server/src/lib/mapProviders.ts:118–125` resolves configured availability; `artifacts/api-server/src/routes/map.ts:202,344–347` rejects disabled geocoding/search with 503. These are operational provider flags, not country-based permissions. They do not establish a regional feature-authorization system.

## 17. Offline/sync findings

**EXPLICITLY_SUPPORTED — O01:** `artifacts/rahal/lib/historySync.ts:120–179` serializes saved entity values, including configuration market, rather than rereading UI locale to create motorcycle identity. Server `routes/sync.ts:388–407` compares immutable identity with authoritative configuration and rejects conflicting values; `:433–450` checks catalog-backed creates. Locale changes alone need not rewrite pending domain commands.

**PARTIALLY_SUPPORTED — O02:** No dedicated locale/timezone/market-change envelope/versioning contract accompanies those operations. Existing revisions/idempotency and canonical values help, but do not prove date-only inputs, localized numeric input or future country-context updates replay correctly.

**BLOCKING — O03:** A future UI must not rebuild a queued command with the newest operating country/locale and treat it as original evidence. Proposal: keep canonical payload, original interpretation metadata where actually captured, expected revision and idempotency identity; presentation can change independently. Missing historical context remains absent, not inferred.

**NEEDS_VERIFICATION — O04:** Existing add-bike catalog tests prove saved selection dimensions/stale response rejection at their tested boundaries; they are not cross-timezone offline-replay tests. No such journey was executed. `rahal.selected-language` is device-global, so display preference on account switches is also separate from account-scoped command authority.

## 18. Health boundary verification

**EXPLICITLY_SUPPORTED — H01:** No frozen file changed; SHA-256 at inspection:

| Exact path | Hash |
|---|---|
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

**EXPLICITLY_SUPPORTED — H02:** `routes/healthIntelligence.ts:80–99` loads through `loadMaintenance`; `routes/maintenance.ts:61–76` resolves saved configuration and fails for unresolved configuration instead of treating request locale as identity. `healthIntelligence.ts:149–159` fingerprints authoritative evidence and calculation version with a UTC time bucket. No display-currency, residence-country or UI-language scoring branch is established in that input path. Subscription controls access through the shared resolver, not a numerical premium score (`healthIntelligence.ts:175–190`).

**BLOCKING — H03:** A real **indirect** catalog coupling exists: maintenance fact applicability includes saved market/language (`routes/maintenance.ts:80–105,124–132`); maintenance results feed V9 (`healthIntelligence.ts:92–120`). Therefore changing catalog identity or fact applicability to “localize” a bike could change future Health inputs even without editing the calculator. Protecting only the pure formula is insufficient. Do not use operating-country movement to substitute these dimensions.

**BLOCKING — H04:** `healthIntelligence.ts:105` derives a category from item key/label/service group. Localizing canonical fact labels upstream is not demonstrably presentation-only. Translate output codes/labels after calculation, not canonical evidence strings in the frozen pipeline.

**EXPLICITLY_SUPPORTED — H05:** Historical result DTOs do not automatically manufacture context when absent (`healthIntelligence.ts:56–65`, conditional context). This audit performed no recalculation, no snapshot mutation and no reinterpretation of old snapshots. Future localization contracts must preserve version, authority, fingerprints and historical absence; no market-specific V9 branch is proposed.

## 19. Catalog data-safety findings

**PARTIALLY_SUPPORTED — DS01:** An additive context layer is architecturally feasible because physical IDs, configuration IDs and source links already exist separately (`rahal.ts:20–43,128–143,163–219`). Feasibility is not proof of a safe migration: no migration is designed/executed here.

**BLOCKING — DS02:** Changing existing normalized keys, replacing GLOBAL with TR, translating stored language/engine strings, repointing motorcycle configuration IDs or “deduplicating” market rows would risk Garage references and Health applicability. Exact-key compatibility must survive future design; historical rows must not be backfilled with guessed market/country.

**BLOCKING — DS03:** New market rows can change search cardinality: `/catalog/configurations/resolve` currently returns UNIQUE/AMBIGUOUS based on all matching supported rows (`motorcycleCatalog.ts:118–145`), without an operating-market filter. Adding a Turkish counterpart could turn an existing unique selection into a chooser. This is an observable compatibility risk, not permission to silently hide alternatives.

**PARTIALLY_SUPPORTED — DS04:** Legacy/unresolved motorcycles are explicitly handled by existing paths rather than proven exact fits (`maintenance.ts:68–75`; `garage.ts`, catalog registration branches). A future context layer must preserve that uncertainty. Never promote curated/imported source membership or legacy loose fields into manufacturer-verified installation/configuration truth.

## 20. Hardcoded assumptions found

This inventory covers concrete assumptions found in the audited paths. It is not a claim that static search can prove the absence of all runtime/vendor-generated strings.

| Assumption / literal | Classification | Exact evidence |
|---|---|---|
| USD default | BLOCKING | `artifacts/rahal/localization/index.ts:1550`, `formatCurrency` |
| GLOBAL/en curated identity | BLOCKING | `lib/db/migrations/0034_curated_motorcycle_catalog.sql:44–54`; runtime 383/383 |
| Unsupported locale → en; guest default ar | PARTIALLY_SUPPORTED | `localization/index.ts:22–28,1522–1526` |
| Legacy Saudi wire `sa` vs client `ar-SA` vs server base `ar` | NONBLOCKING | `app/language.tsx:26`; server `localization.ts::negotiateLocale` |
| English suffix plural placeholder | BLOCKING | Consumer `localization/index.ts:47,1459–1471` |
| English ride notification title/body | BLOCKING | `artifacts/rahal/lib/rideLocationTask.ts:14–15,66–71` |
| Riyadh fallback map center 24.7136,46.6753 | NONBLOCKING | `components/map/RahalMapView.web.tsx:50`; `RahalMapView.legacy-webview.tsx:17`; `RahalMapLibreView.web.tsx:123`; `RahalMapLibreView.native.tsx:198` |
| KM / km/h in dynamic UI | BLOCKING | `app/(tabs)/ai.tsx:818`; `app/ride-history/[id]/[rideId].tsx:362` |
| Host-default datetime rendering | BLOCKING | `app/account.tsx:455`; consumer/server/admin date formatters in sections 4/9 |
| English fallback provider error | NONBLOCKING | `lib/storeBilling.ts:32`, “Purchase verification failed”; other errors passed through |
| Raw GLOBAL/variant details in chooser | NONBLOCKING | `routes/motorcycleCatalog.ts:134–145`; live Turkish-query probe |
| Inter weights/spacing without locale typography policy | NONBLOCKING | `app/_layout.tsx:9–12,184–187`; `app/monetization.tsx:246` |
| Apple/Google-only provider union/mappings | NONBLOCKING | `api-server/src/lib/billingProviders.ts:4,48–65` |
| Missing-key display vs server English fallback | PARTIALLY_SUPPORTED | Consumer `translate`, server `text/enumText` |
| Country-of-brand as English metadata | NONBLOCKING | `api-server/src/lib/manufacturerMetadata.ts`; live Honda/Japan result |
| Default-locale key lowercasing | NONBLOCKING | `routes/motorcycleCatalog.ts:14–22`; `lib/vpicCatalogImporter.ts:28–36` |

No explicit Asia/Riyadh/Asia/Istanbul accounting timezone or automatic FX conversion was found in the audited accounting/formatting paths. This negative finding does not establish geographic neutrality: implicit host timezone and unspecified currencies are themselves gaps.

## 21. Existing strengths

**EXPLICITLY_SUPPORTED:** Existing catalog/source/spec separation (CA01/CA04); owner/epoch separation (ID01); server-verified billing (CU04/S04); locale-aware Intl primitives (L06); canonical locale aliases and explicit missing keys (L01/L03); public RTL HTML tests (R05/L04); admin parity checks (R05); frozen V9 hashes and saved configuration resolution (H01/H02); server sync identity guards (O01).

These are reusable foundations, not evidence to replace the catalog or grant worldwide legal/market support.

## 22. Blocking gaps

All entries below are **BLOCKING**, with evidence IDs pointing to the corresponding exact paths and observations:

1. **M02–M03 / ID02–ID03:** No independent variable operating-country/market contract; mutating catalog identity is unsafe.
2. **CA02 / DS03:** GLOBAL semantics and regional search compatibility are undefined for market expansion.
3. **CU01–CU03:** Currencyless money plus locale-sensitive receipt representations cannot safely support regional input/display.
4. **U02–U04:** No explicit conversion/preference boundary for nonmetric riders; do not let displayed units alter canonical mileage.
5. **T02 / O02–O03:** Instant/date-only/timezone and offline interpretation contracts are incomplete.
6. **H03–H04:** Catalog/source localization can indirectly change V9 inputs; the regional design must explicitly isolate it.
7. **L05 / localization table:** Plural rules and background notifications are insufficient for Arabic/Turkish readiness despite green selected tests.

Blocking foundation gaps are not requests to fix unrelated defects in this audit.

## 23. Nonblocking gaps

**NONBLOCKING:** Saudi alias inconsistency, brand-origin metadata translation, map fallback geography, dedicated tier typography/naming, broader vendor adapter vocabularies and deterministic Unicode/casing tests can be separately scoped after the regional contract. Evidence: L02–L03, C01, SL01–SL03, P01, CA05, section 20.

**NEEDS_VERIFICATION:** Production parity, external legal/provider suitability, native RTL/typography, cross-country offline replay and real localized store offers are explicit unproven items (R03/R06, CU05, LQ01, S06). They must not silently become “supported” because the code compiles.

## 24. Proposed foundation contract

**ABSENT as a unified contract — proposal only.** Existing pieces in sections 4–19 should be composed, not replaced.

1. **Identity:** stable physical motorcycle ID; immutable reference to the saved exact configuration; owner and historical epoch remain their existing authorities.
2. **Context separation:** distinguish original configuration/source market, current operating market, registration country, account/legal context, manufacturer origin and UI locale. A value in one does not prove another.
3. **Display preferences:** explicit supported locale, direction, timezone and unit preferences with documented precedence. UI formatting never mutates canonical quantities, timestamps, IDs, currency codes or fact text.
4. **Market semantics:** define GLOBAL and UNKNOWN explicitly; neither is proof of jurisdictional eligibility. Preserve existing keys/results; design additive applicability and ambiguity handling before imports.
5. **Money:** future explicit amount/currency/scale contracts; unknown legacy currency stays unknown. No exchange conversion, repricing or inferred migration from language.
6. **Time:** distinguish observed instant, recorded instant, civil date and scheduled local time. Capture zone/offset only where truly known; server/provider time remains authoritative for access/accounting.
7. **Authority:** authenticated owner/epoch/revision and verified provider events decide. Client locale/country headers, market choice and cached permissions do not.
8. **Offline:** preserve original canonical payload and idempotency identity. A preference/context change is not permission to reinterpret pending evidence.
9. **History/Health:** frozen V9 and historical results unchanged. Future context must not relabel source facts before frozen classification, repoint saved configuration, rewrite fingerprints or infer absent history.
10. **Provider/legal policies:** selected by explicit reviewed policy; adapters retain truth/verification boundaries. Regional provider coverage is a separately verified deployment fact.

Proposed future acceptance scenarios—not tests run here: same motorcycle TR→SA→DE with and without owner transfer; en/ar/ar-SA/tr locale switches without catalog change; Arabic zero/one/two/few/many plurals; Turkish I/İ identifiers; metric/imperial round-trip without odometer rewrite; decimal/grouping receipt variants; date-only receipts and DST transitions; queued operations across timezone/locale changes; forged region headers; stale commercial cache; GLOBAL plus regional candidate ambiguity; unavailable provider fails closed; unchanged V9 hashes and input interpretation throughout.

## 25. Explicit “DO NOT IMPLEMENT YET” list

**EXPLICITLY_SUPPORTED — scope constraint:** Do not implement Turkey catalog records, imports/scraping, catalog replacement/duplication, new market enums, identity/key normalization, source-verification promotion, historical rewrites, schema changes, migrations, operating-country moves, Garage lifecycle changes, ownership changes, Passport changes, Health recalculation/formula/version/authority changes, V2 activation, Capability Registry, Entitlement Registry, subscription semantics, tier renaming, final pricing, quotas, payment/FX providers, broad translation rewrites or production changes.

No corrective implementation is included in this audit. Preserve payment-independent truth, evidence provenance and existing uncertainty. Only the audit document is added.

## 26. Recommended next Gate

**BLOCKING foundation decision; one bounded topic:** **Regional Context Separation Contract — design only.** Define the boundary between saved catalog configuration market/language and variable operating market/country/display preferences, with existing-ID/search/history/V9 compatibility acceptance criteria. Do not implement the contract or start other gates automatically.

The audit is complete for the observable repository/development scope: it records evidence, runtime counts, executed checks, explicit absence and unverified external behavior. Global-first implementation is not ready to be claimed because independent operating context and safe regional interpretation contracts are missing, and current catalog applicability feeds frozen Health inputs. Existing catalog, identity and localization infrastructure should be retained.

PARTIALLY READY — BLOCKERS REMAIN