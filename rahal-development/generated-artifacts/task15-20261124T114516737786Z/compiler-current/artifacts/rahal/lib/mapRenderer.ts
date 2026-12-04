export type MapRenderer = 'raster' | 'maplibre';

export type MapLibreErrorCode =
  | 'WEBGL_UNAVAILABLE'
  | 'PROVIDER_STYLE_UNAVAILABLE'
  | 'TILE_UNAVAILABLE'
  | 'INITIALIZATION_FAILURE'
  | 'NETWORK_FAILURE';

/**
 * Keep MapLibre failures deterministic and actionable. This intentionally only
 * inspects error text/resource metadata, so it can be tested without a browser.
 */
export function classifyMapLibreError(error: unknown, resource = ''): MapLibreErrorCode {
  const text = `${resource} ${error instanceof Error ? error.message : typeof error === 'string' ? error : JSON.stringify(error ?? '')}`.toLowerCase();
  if (/webgl|context lost|gpu|hardware acceleration/.test(text)) return 'WEBGL_UNAVAILABLE';
  if (/style|sprite|glyph|openfreemap|basemap provider|provider/.test(text)) return 'PROVIDER_STYLE_UNAVAILABLE';
  if (/\btile\b|tiles?\/|source.*(?:404|403)|(?:404|403).*source/.test(text)) return 'TILE_UNAVAILABLE';
  if (/network|failed to fetch|load failed|cors|timeout|offline|connection|dns|http request/.test(text)) return 'NETWORK_FAILURE';
  return 'INITIALIZATION_FAILURE';
}

/** Raster remains the safe default; MapLibre is deliberately opt-in. */
export function getMapRenderer(value?: unknown): MapRenderer {
  if (value === 'maplibre') return 'maplibre';
  if (typeof process !== 'undefined' && process.env.EXPO_PUBLIC_MAP_STACK === 'beta') return 'maplibre';
  // The explicit stack flag works in signed beta builds too. The older web
  // renderer flag and query parameter remain development-only overrides.
  if (typeof window === 'undefined' || typeof __DEV__ === 'undefined' || !__DEV__) return 'raster';
  const configured = typeof process !== 'undefined' ? process.env.EXPO_PUBLIC_MAP_RENDERER : undefined;
  if (configured === 'maplibre') return 'maplibre';
  if (value === undefined && new URLSearchParams(window.location.search).get('mapRenderer') === 'maplibre') return 'maplibre';
  return 'raster';
}

export type GeoJsonPoint = { latitude: number; longitude: number };

export function geoJsonBounds(points: GeoJsonPoint[]): [[number, number], [number, number]] | null {
  const valid = points.filter((point) =>
    Number.isFinite(point.latitude) && Number.isFinite(point.longitude) &&
    Math.abs(point.latitude) <= 90 && Math.abs(point.longitude) <= 180);
  if (!valid.length) return null;
  const longitudes = valid.map((point) => point.longitude);
  const latitudes = valid.map((point) => point.latitude);
  return [[Math.min(...longitudes), Math.min(...latitudes)], [Math.max(...longitudes), Math.max(...latitudes)]];
}