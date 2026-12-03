# Motorcycle Catalog Reset Safety Audit

Audit date: 2026-09-19  
Scope: active development application database (`heliumdb`) and the current repository  
Method: read-only SQL (`SELECT` and `information_schema`) plus static code inspection  
Data changes: none

## Executive verdict

A destructive catalog reset is not safe in the current database.

The decisive blockers are:

1. The unsupported vPIC configuration `vpic-d908428fbf08119407df8f006b44b972` (BMW K 1600 GT, 2016, `UNKNOWN`, US) is referenced by one registered motorcycle. Deleting the configuration would execute `ON DELETE SET NULL` on `motorcycles.configuration_id`, leaving the motorcycle and its denormalized display fields in place but removing its canonical exact catalog identity.
2. The same configuration is referenced by one motorcycle knowledge profile. Deleting the configuration would cascade-delete that profile and its profile-source links.
3. Every one of the 282 configurations has a configuration-source link, specification row, and image row. Configuration deletion cascades through all 846 child rows (282 in each table), destroying catalog provenance and metadata.
4. A full reset would immediately empty all supported-only selector endpoints. The Add Motorcycle flow requires those endpoints and an exact resolved configuration ID, so new registration would stop working until a replacement catalog was loaded.
5. The database contains one completed vPIC import run with 1,686 succeeded task checkpoints. Deleting catalog sources is independently restricted by configuration metadata and import-run foreign keys.
6. Exact identity is also used outside foreign keys. `motorcycle_sources` and `manufacturer_facts` match seven denormalized dimensions. The current live database has zero exact matches in those two tables, but any reset procedure must retain this check because deletion would not automatically remove or repair such evidence.

## 1. Live selector inventory

The following counts came from the active database used by the running development application. “Supported” is the rider-visible selector population because every catalog selector route filters `motorcycle_configurations.supported = true`.

| Dimension | All rows | Supported selector rows |
|---|---:|---:|
| Configuration rows | 282 | 281 |
| Distinct manufacturer names | 14 | 14 |
| Distinct model names | 20 | 19 |
| Distinct manufacturer/model pairs | 20 | 19 |
| Distinct production years | 52 | 52 |
| Distinct variants/trims | 3 | 2 |
| Distinct markets | 2 | 1 |
| Distinct engine sizes | 19 | not separately selector-counted |
| Distinct languages | 2 | not separately selector-counted |

The 52 production years span 1975 through 2026.

Live variant distribution:

| Variant | Rows | Supported |
|---|---:|---:|
| `Standard` | 229 | 229 |
| `Tour` | 52 | 52 |
| `UNKNOWN` | 1 | 0 |

Live market distribution:

| Market | Rows | Supported |
|---|---:|---:|
| `GLOBAL` | 281 | 281 |
| `US` | 1 | 0 |

Support-state totals:

- Supported: 281
- Unsupported: 1

## 2. Record classification

### Shared curated production catalog

- 281 rows have `curated-*` IDs, are supported, and link to `catalog-source-curated-2025`.
- The source provider is `RAHAL`, status is `IMPORTED`, source version is `curated-2025.1`, and license status is `UNKNOWN`.
- Its live limitation says it is an internally curated representative catalog and is not manufacturer-verified, exhaustive, or a regional model listing.
- Migration `lib/db/migrations/0034_curated_motorcycle_catalog.sql` seeds 19 representative manufacturer/model identities, expands them across plausible years through 2026, marks them supported, and creates source/spec/image metadata.
- Curated specs and images begin as `UNAVAILABLE`; the migration explicitly does not create manufacturer evidence or knowledge profiles.

These records are shared rider-facing production options, but their source classification is curated/imported identity, not manufacturer verification.

### Retained imported production identity

- One row has a `vpic-*` ID, is unsupported, and links to `catalog-source-vpic`.
- It is BMW K 1600 GT, model year 2016, `UNKNOWN` variant, US market.
- The source provider is NHTSA, status is `IMPORTED`, license status is `GOVERNMENT_DATA`, and source version is `vPIC-088a396a8f7274a7`.
- The live limitation says vPIC is a US government baseline, not a manufacturer catalog; coverage, naming, variants, specifications, and images may be incomplete and are not manufacturer-verified.
- It remains because a registered motorcycle and a knowledge profile depend on it. It is hidden from selectors by `supported = false`.

### Import provenance/checkpoints

- `catalog_sources`: 2 source records (RAHAL curated and NHTSA vPIC).
- `catalog_import_runs`: 1 completed run.
- `catalog_import_tasks`: 1,686 succeeded tasks.
- `motorcycle_configuration_sources`: 282 links.
- `motorcycle_configuration_specs`: 282 rows.
- `motorcycle_configuration_images`: 282 rows.

These records describe provenance and import execution. They are not additional rider-visible motorcycles.

### Test, fixture, and demo data

No live configuration ID, manufacturer, model, variant, market, or language matched the repository’s `test`, `demo`, `fixture`, or `sample` naming conventions.

Test-only records exist in isolated test databases and code:

- `artifacts/api-server/src/test/phase1Harness.ts` inserts a synthetic `TEST_CATALOG`.
- `artifacts/rahal/tests/add-bike-catalog-flow.test.ts` uses synthetic Honda/CB500/ABS/US values.
- `artifacts/api-server/src/test/curatedCatalog.integration.test.ts` writes temporary verified specs and a licensed image to its test database.
- `artifacts/api-server/src/lib/motorcycleCatalog.test.ts`, vPIC importer tests, and phase integration tests use catalog-shaped synthetic payloads.

There is no evidence that those test fixtures are present in the active application database.

## 3. Selection ownership and registration flow

### Canonical table and keys

`lib/db/src/schema/rahal.ts` defines `motorcycle_configurations`:

- Primary key: `id`
- Exact dimensions: manufacturer, model, model year, engine size, variant, market, and language
- Unique identity: `normalized_key`
- Visibility switch: `supported`

`motorcycles.configuration_id` references the exact configuration. Registered motorcycles also retain denormalized manufacturer, model, model year, and engine size fields.

### Selector API routes

`artifacts/api-server/src/routes/motorcycleCatalog.ts` owns:

- `GET /catalog/manufacturers`
- `GET /catalog/years?manufacturer=...&model=...`
- `GET /catalog/models?manufacturer=...&modelYear=...`
- `GET /catalog/configurations/resolve`
- `GET /catalog/variants`
- `GET /catalog/markets`
- `GET /catalog/engine-sizes`
- `GET /catalog/languages`
- `GET /catalog/configurations`
- `GET /catalog/configurations/preview`
- `GET /catalog/configurations/:id`

All rider-visible list, resolve, preview, and detail paths require `supported = true`.

The current Add Motorcycle dependency order is:

1. Manufacturer: all distinct supported manufacturers.
2. Year: supported years constrained by manufacturer, optionally model.
3. Model: supported models constrained by manufacturer and year.
4. Resolve: supported exact configurations constrained by manufacturer, model, and year.
5. If more than one exact configuration exists, the response distinguishes engine size, variant, and market.
6. Registration submits the resolved `configurationId` and its exact dimensions.

### UI and generated consumers

- `artifacts/rahal/app/add-bike.tsx` loads manufacturer → year → model, resolves the exact configuration, rejects stale/mismatched selections, and submits the resolved configuration ID.
- `artifacts/rahal/lib/catalogFlow.ts` defines selection/reset matching behavior.
- `lib/api-client-react/src/generated/api.ts` and generated Zod types expose these routes to the application.
- `artifacts/api-server/src/routes/garage.ts` validates/resolves the configuration during garage registration.
- `artifacts/rahal-control-center/src/pages/knowledge/profiles-tab.tsx` creates/reuses exact seven-dimensional knowledge profiles and displays configuration IDs.
- `artifacts/rahal-control-center/src/pages/knowledge/profile-details.tsx` consumes those profile identities and linked evidence.

No Add Motorcycle or registration code was changed during this audit.

## 4. Catalog creation and migration ownership

- `lib/db/migrations/0024_catalog_provenance.sql`: catalog sources, configuration-source mappings, specs, and images.
- `lib/db/migrations/0027_catalog_import_checkpoints.sql`: import runs and resumable tasks.
- `lib/db/migrations/0033_simplify_add_motorcycle.sql`: adds motorcycle color and plate fields; it does not populate selector options.
- `lib/db/migrations/0034_curated_motorcycle_catalog.sql`: current curated selector population, source links, unsupported retirement, and dependency-aware cleanup.
- `artifacts/api-server/src/lib/vpicCatalogImporter.ts`: additive, bounded, resumable NHTSA vPIC importer.
- `artifacts/api-server/src/lib/catalogQuality.ts`: read-only quality report over configurations, metadata, knowledge, conflicts, and importer state.
- `artifacts/api-server/src/lib/curatedCatalogMigration.test.ts` and `artifacts/api-server/src/test/curatedCatalog.integration.test.ts`: enforce the curated migration and selector contract.

The curated migration is itself evidence of the intended safe behavior: it retires imported rows from selectors, but physically deletes only unsupported configurations that have no motorcycle, profile, aggregate, exact `motorcycle_sources` match, or exact `manufacturer_facts` match.

## 5. Foreign-key deletion behavior

Deleting a `motorcycle_configurations` row has these direct effects:

| Referencing table | Delete rule | Effect |
|---|---|---|
| `motorcycles` | `SET NULL` | Registered motorcycle survives, but loses canonical catalog linkage |
| `motorcycle_configuration_sources` | `CASCADE` | Provenance link is deleted |
| `motorcycle_configuration_specs` | `CASCADE` | Specs/availability metadata is deleted |
| `motorcycle_configuration_images` | `CASCADE` | Image/license metadata is deleted |
| `motorcycle_knowledge_profiles` | `CASCADE` | Exact knowledge profile is deleted |
| `motorcycle_knowledge_aggregates` | `CASCADE` | Configuration aggregate is deleted |

Deleting a knowledge profile then cascades its profile-source links. Source rows used by configuration metadata are protected with `RESTRICT`. `catalog_import_runs.source_id` is also `RESTRICT`, and deleting an import run cascades its import tasks.

### Non-FK identity matching

Two important evidence paths do not reference configuration IDs:

- `motorcycle_sources` stores manufacturer/model/year/engine size/variant/market/language.
- `manufacturer_facts.applicability` stores the same identity in JSON.

The curated migration performs exact seven-dimensional checks before deleting unsupported configurations. Current live exact-match counts are zero for both tables, but a generic reset that relies only on foreign keys would be incomplete and unsafe by design.

## 6. Downstream safety assessment

Current live feature counts are included where they help distinguish a theoretical relationship from active data.

| Area | Live evidence | Direct catalog effect | Reset assessment |
|---|---|---|---|
| Users and garages | 3 motorcycles; 2 active; 1 has a configuration | Motorcycle FK is set null | Motorcycle row survives, but one garage motorcycle loses exact catalog identity. |
| Motorcycle instances | 1 `CATALOG` identity / 1 configuration reference | Direct `SET NULL` | Denormalized manufacturer/model/year remain, but identity type and missing configuration become semantically inconsistent. |
| AI and manufacturer knowledge | 4 conversations; 14 grounding audits; 1 configuration profile | Profile cascades; conversations/audits remain motorcycle-scoped | One profile is destroyed. Existing AI history remains, but future exact evidence retrieval can change because it uses identity dimensions and configuration context. |
| Maintenance | 1 schedule; 1 record | No configuration FK; motorcycle FK only | History survives. Future rule/evidence selection is dimension-based and can lose exact catalog context. |
| Health Score | 1 snapshot | No configuration FK; motorcycle FK only | Snapshot survives. Future evidence inputs may change indirectly if exact catalog/knowledge identity is lost. |
| Passport and QR | 1 passport share | Motorcycle/ownership identity, not configuration | Share and permanent RAHAL ID survive. Public display can lose catalog-resolved context; the catalog reset is not a QR revocation mechanism. |
| GPS and rides | 1 ride | Motorcycle FK only | Ride/GPS history survives. Catalog deletion does not remove the ride. |
| Map | Motorcycle ownership plus manufacturer text | No configuration FK | Map ownership survives; manufacturer-based semantic filtering continues from denormalized text, not canonical configuration. |
| Payments and garage capacity | `garage_access_type` and billing records are motorcycle/subscription scoped | No configuration FK | Entitlement identity survives. A reset does not safely remove or transfer motorcycles and must not be treated as a billing cleanup. |
| Control Center | Knowledge profiles display configuration IDs; other pages use motorcycle IDs | Profile cascade and missing configuration | One profile disappears and catalog-backed administrative context becomes incomplete. |

The direct blast radius is therefore narrower than deleting motorcycles, but it is still destructive: exact identity, profile data, provenance, specs, images, and all registration options are affected. Preserving rides, payments, or passport rows does not make the reset safe.

## 7. Required safety conditions before any future reset

A future reset can be reconsidered only after a separate, explicitly approved implementation establishes all of the following:

1. A replacement supported catalog is staged so selector and registration endpoints never operate with an empty catalog.
2. Every registered motorcycle with a configuration is deterministically remapped to an equivalent replacement exact identity, preserving all seven dimensions or recording an explicit unsupported outcome.
3. Knowledge profiles and aggregates are migrated or intentionally retained; they must not be lost through configuration cascades.
4. Configuration provenance, specs, images, and source restrictions are handled explicitly rather than implicitly cascaded.
5. Exact non-FK matches in `motorcycle_sources` and `manufacturer_facts` are checked at execution time.
6. Import runs/tasks and catalog source retention are decided separately from configuration replacement.
7. A transactional preflight reports zero unresolved motorcycle, knowledge, provenance, and non-FK evidence dependencies before destructive deletion is allowed.
8. Add Motorcycle and registration behavior is verified against the replacement catalog without changing its current contract.

Until those conditions are implemented and pass against the then-current database, the precise blockers remain the live motorcycle/configuration link, the live knowledge profile, cascade-owned metadata for every configuration, restricted source/import provenance, and the lack of an atomic replacement/remapping procedure.

BLOCKED — DO NOT RESET