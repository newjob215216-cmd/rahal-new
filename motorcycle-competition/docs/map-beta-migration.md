# RAHAL beta map migration boundary

The map transition is **in progress, not complete**. Keep the working map and native Google guidance available until a provider-neutral replacement has passed actual iOS and Android device checks. Do not combine two guidance providers in one active route session.

## Current and target stacks

| Capability | Active now | Target beta path |
| --- | --- | --- |
| Basemap | OpenStreetMap raster tiles | MapLibre renderer with OpenFreeMap or an equivalent configured vector source |
| Search/nearby | Nominatim and Overpass through the API | Photon through the same provider contract |
| Route preview | OSRM through the API | Valhalla through the same provider contract, with validated motorcycle costing |
| Native guidance | Existing Google Navigation SDK | Replace only after motorcycle guidance, rerouting, and device behavior are proven |
| Curated Golden Roads | Server-owned, published-only geometry | Unchanged canonical RAHAL data, independent of basemap/routing provider |
| Rides/mileage | Existing background-ride and server finalization path | Unchanged; the map must not create a second GPS/mileage authority |

Photon/Valhalla is currently **opt-in**, not the active stack. Its route adapter requests motorcycle costing and provider-derived road geometry; a request parameter and fixture response are not proof of real motorcycle restrictions or regional route quality. Ordinary city/address forward and reverse geocoding now use a separate authenticated provider-neutral contract, without mislabeling destinations as motorcycle services. Nearby service discovery remains Overpass. Live Photon probes checked response shape, not multilingual relevance or regional coverage. Do not label the active router motorcycle-aware until real restrictions and route quality have been validated.

## Provider-neutral contracts to preserve

The map domain should identify locations, waypoints, routes, route geometry, distance, ETA, maneuver instructions, route progress, reroutes, map-matched position, and nearest suitable endpoint without exposing provider-specific response shapes to the mobile app. Search and nearby results must retain provenance and must not infer an official manufacturer branch or verified workshop from a provider label. Traffic and satellite stay explicitly unavailable until a configured provider can supply them.

Before switching a capability on, validate the configured service's actual response format, geometry limits, timeout/error behavior, throttling, coverage, and motorcycle-specific restrictions. The Valhalla adapter accepts bounded waypoints and normalizes valid maneuver structure, but the app does not offer waypoint planning or turn-by-turn guidance. Nearest-suitable-endpoint routing, end-to-end cancellation, rerouting, and map matching are **unsupported**. Provider-side cancellation tests do not establish end-to-end HTTP or device cancellation.

Golden Road overlays must come only from independently verified, server-published, real road-following LineString geometry. Zero research candidates should be published merely to make a map look complete. The gold layer is optional and must not alter the ordinary basemap when disabled.

## Opt-in development status

- `MAP_PROVIDER_STACK=photon-valhalla` selects the API adapter. With the variable unset, the server still uses the OSM/Nominatim/Overpass/OSRM stack. Unknown selections and explicitly invalid HTTPS endpoint configuration fail rather than silently selecting another provider.
- On native, `RAHAL_NATIVE_PROFILE=maplibre-beta` selects a separate clean Expo prebuild profile without the Google Navigation config plugin, and embeds the beta renderer selection in app configuration. The normal `google-default` profile retains the Google plugin and requires restricted platform keys. `EXPO_PUBLIC_MAP_STACK=beta` remains a web preview opt-in; a stray runtime flag cannot turn a Google-default native binary into the beta profile. Native MapLibre is installed in the mobile workspace; Expo Go cannot load its native module. The web renderer uses a pinned MapLibre GL JS version and OpenFreeMap's HTTPS Liberty vector style.
- `MAP_PROVIDER_STACK=photon-valhalla` selects the server search/router independently. The API's `/map/config` exposes explicit active search, nearby, and routing identities plus implementation capabilities; the client combines them with its own renderer and basemap rather than guessing from a stack name. A MapLibre renderer with an OSM/OSRM server is an explicit mismatch, **not** a claim that MapLibre implies Photon/Valhalla. The older web preview overrides never select the native renderer. A beta rollout must configure both sides deliberately and verify the reported configuration.
- The clean MapLibre beta prebuild succeeded for iOS and Android without Google keys. This validates native project generation, **not** a signed development build, device launch, tile rendering, GPS, or guidance. The unchanged Google-enabled profile still needs `GOOGLE_MAPS_IOS_API_KEY` and `GOOGLE_MAPS_ANDROID_API_KEY` from the secure environment; neither was supplied here. See `artifacts/rahal/docs/maplibre-beta-native-build.md` for the profile-specific commands. The beta view is rendering and server route **preview** only, not replacement guidance.
- Bounded development requests to a public Valhalla endpoint returned motorcycle-costed urban samples and a roughly 182 km intercity sample with 5,126 provider-derived points. The API requests provider-side map-scale geometry generalization and retains a hard 6,000-coordinate limit; longer/dense routes beyond that limit fail explicitly. Deterministic tests cover waypoint and maneuver normalization, malformed/oversized responses, and provider aborts; live checks cover response shape, not real turn/roundabout correctness, motorcycle restrictions, regional coverage, production capacity, or navigation on a device. The optional roundabout candidate was not supplied. A development-only unverified road-shape sample can be loaded for native overlay testing without publishing a Golden Road; it is not evidence of motorcycle access.

See `docs/map-device-validation.md` for the physical iOS and Android acceptance checklist.

## Release gates

1. Keep the existing path as the fallback while validating the separate beta renderer, vector tiles, search, and routing adapters. Do not silently switch production defaults.
2. Test a real Valhalla endpoint with motorcycle costing, turns, roundabouts, restrictions, waypoints, and failure responses; check that route geometry is not a straight endpoint line. Test Photon search/nearby provenance and request bounds.
3. Validate native map, GPS-follow behavior, navigation/rerouting, background ride continuity, offline recovery, Golden Roads overlay, and unchanged authoritative ride finalization on physical iOS and Android devices.
4. Switch guidance only when the replacement meets those gates. If it does not, keep native Google guidance and accurately label the beta stack as incomplete.

## Native build preparation

This is an Expo prebuild/CNG project. The scoped dependency installation is `pnpm --filter @workspace/rahal add @maplibre/maplibre-react-native` (not a root install); the app config registers its Expo plugin alongside `./plugins/withGoogleMapsNavigation`. Once the existing Google iOS and Android build keys are available, run `pnpm --filter @workspace/rahal exec expo prebuild --no-install --platform all` and verify both native integrations, then create signed development builds on appropriately equipped build machines. A web export and a Metro/TypeScript build do not prove native linking, and Expo Go does not contain either SDK. Do not enable `EXPO_PUBLIC_MAP_STACK=beta` for release users until both device checklists pass. Public OpenFreeMap, Photon and Valhalla endpoints have usage limits; choose an appropriately configured provider/hosting plan before beta traffic.