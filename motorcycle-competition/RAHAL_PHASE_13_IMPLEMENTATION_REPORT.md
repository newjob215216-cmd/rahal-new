# RAHAL Phase 13 — Map & Location Intelligence

## Status

Phase 13 is complete. The backend/API foundation and mobile/web map experience
are implemented. No database schema, production configuration, or Phase 14 work
was added.

## Architecture

- Added a provider-neutral `MapProvider` contract and normalized coordinate, place,
  category, and route types in `artifacts/api-server/src/lib/mapProviders.ts`.
- Added fixed-origin OSM adapters for Nominatim search, Overpass nearby lookup,
  and OSRM route preview. Callers cannot provide upstream URLs.
- Map API handlers validate coordinates, categories, query lengths, radius, route
  distance, result count, and ownership context before making upstream requests.
- Added bounded per-user search caching and bounded, expiring per-user/IP rate
  limits. Location-dependent nearby and route results are not cached.
- All map endpoints require authentication. Motorcycle context is resolved only
  after current-owner authorization.

## Mobile and web experience

- Added all six category filters, bounded search and nearby requests,
  selected-place details, truthful workshop verification labels, and
  manufacturer-aware dealer/branch context.
- Added explicit idle/loading/granted/denied/unavailable foreground-location
  states without location persistence or background permission.
- Added route distance, duration, and native polyline preview with a safe
  external-maps fallback.
- Async request tokens prevent stale search, location, selection, route, or
  motorcycle-context results from replacing current state.
- Preserved the platform-specific native map boundary and Expo web fallback.
- English, Arabic RTL, and Turkish map copy has exact tested parity.

## API

- `GET /api/map/search`
- `GET /api/map/nearby`
- `GET /api/map/routes` (and compatibility alias `GET /api/map/route`)

The canonical categories are `fuel`, `motorcycle_workshop`, `motorcycle_wash`,
`motorcycle_dealer`, `parts_store`, and `manufacturer_branch`. Legacy aliases
are accepted at the validation boundary and normalized to canonical values.

## Workshop and manufacturer behavior

Nearby motorcycle workshops are merged from the authoritative Phase 12
`workshops` table and external results are deduplicated without creating map
records. The existing verification status is surfaced truthfully; map
visibility does not upgrade a workshop to verified. Dealer/branch filtering
uses manufacturer data only after the requested motorcycle is confirmed to
belong to the authenticated owner. Private motorcycle and workshop database
identifiers are not exposed.

## Privacy and security

- No location history or map-place database records are created.
- No owner identity, private garage, ride history, transfer credential, or
  motorcycle-private fields are returned by map responses.
- Provider URLs are constants in the adapter; arbitrary proxy/SSRF input is
  rejected by design.
- Provider failures and timeouts return stable safe 503 responses.
- Radius, route distance, result count, query length, timeout, cache size, and
  request rate are bounded.

## Tests and validation

- Added focused provider/category/bounds/failure/routing/cache/rate-limit tests:
  `src/lib/mapProviders.test.ts` — **8 tests passed**, including streaming
  response cancellation and explicit official-branch evidence.
- Real HTTP/disposable-PostgreSQL Phase 13 security tests cover authentication,
  ownership-scoped manufacturer context, authoritative workshop provenance and
  privacy, input bounds, provider failures, SSRF-style URL rejection, and rate
  limiting: `src/test/phase13.integration.test.ts` — **4 tests passed**.
- Full Phase 1–13 PostgreSQL regression — **120/120 tests passed**.
- Full mobile regression — **64/64 tests passed**.
- Workspace API/mobile/library typechecks — **passed**.
- OpenAPI code generation and library typecheck — **passed**.
- API build — **passed**.
- Expo static iOS and Android bundles — **passed**.
- `git diff --check` — **passed**.
- No migration was required; the existing 18-migration chain is unchanged.

## Known limitations

OSM data quality and coverage vary by region, and public services can be
temporarily unavailable or rate-limited. Route preview is not turn-by-turn
navigation. No background GPS or rider-density feature was introduced.

## Completion

**Phase 13 is complete. Phase 14 was not started.**
