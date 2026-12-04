import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { MapMetadata, MapPlace } from '@workspace/api-client-react';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import type { Coordinates, GoldenStreet } from '@/constants/goldenStreets';
import type { GoldenRoad } from '@/lib/goldenRoads';
import type { DevGoldenRoadFixture } from '@/lib/goldenRoadDevFixture';
import { roadCoordinates } from '@/lib/goldenRoads';
import { getMapRenderer } from '@/lib/mapRenderer';
import { RahalMapLibreView } from './RahalMapLibreView.web';

export type Props = {
  theme: 'night' | 'day' | 'satellite';
  places: MapPlace[];
  goldenStreets: GoldenStreet[];
  showGoldenStreets: boolean;
  focusedGoldenStreet: GoldenStreet | null;
  goldenRoads?: GoldenRoad[];
  showGoldenRoads?: boolean;
  focusedGoldenRoad?: GoldenRoad | null;
  onSelectGoldenRoad?: (road: GoldenRoad) => void;
  devGoldenRoadFixture?: DevGoldenRoadFixture | null;
  showDevGoldenRoadFixture?: boolean;
  onSelectDevGoldenRoadFixture?: (fixture: DevGoldenRoadFixture) => void;
  focusPoint: Coordinates | null;
  routeCoordinates: Coordinates[] | null;
  hasLocation: boolean;
  locationPoint: Coordinates | null;
  metadata: MapMetadata | null;
  configurationState: 'loading' | 'ready' | 'unavailable';
  onSelect: (place: MapPlace) => void;
  onLocate: () => void;
  onSelectGoldenStreet: (street: GoldenStreet) => void;
  placeSearchRequest?: { key: number; type: string; keyword?: string } | null;
  routeRequest?: { key: number; origin: Coordinates | null; destination: Coordinates } | null;
  onPlacesResult?: (places: MapPlace[]) => void;
  onPlacesLoading?: (loading: boolean) => void;
  onPlacesError?: (status: string) => void;
  onRouteResult?: (summary: { key: number; origin: Coordinates | null; distanceMeters: number; durationSeconds: number; coordinates: Coordinates[] }) => void;
  onRouteError?: () => void;
  onRoutePrepared?: (summary: { key: number; origin: Coordinates | null; destination?: Coordinates; status: string; providerManaged: true; coordinates: Coordinates[]; travelMode: 'motorcycle' | 'driving'; distanceMeters?: number; durationSeconds?: number; fallbackReason?: 'unsupported' | 'unavailable' }) => void;
  guidanceAction?: 'start' | 'stop' | null;
  trafficEnabled?: boolean;
  onGuidanceStateChange?: (active: boolean) => void;
  onArrival?: () => void;
  onRerouting?: () => void;
};

const TILE = 256;
const DEFAULT_CENTER = { latitude: 24.7136, longitude: 46.6753 };

function project(point: Coordinates, zoom: number) {
  const scale = TILE * 2 ** zoom;
  const latitude = Math.max(-85.0511, Math.min(85.0511, point.latitude));
  const sin = Math.sin(latitude * Math.PI / 180);
  return {
    x: (point.longitude + 180) / 360 * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

function unproject(x: number, y: number, zoom: number): Coordinates {
  const scale = TILE * 2 ** zoom;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  return {
    latitude: 180 / Math.PI * Math.atan(Math.sinh(n)),
    longitude: x / scale * 360 - 180,
  };
}

function isValidCoordinate(value: unknown): value is Coordinates {
  if (!value || typeof value !== 'object') return false;
  const point = value as Partial<Coordinates>;
  return Number.isFinite(point.latitude) &&
    Number.isFinite(point.longitude) &&
    Math.abs(point.latitude ?? 91) <= 90 &&
    Math.abs(point.longitude ?? 181) <= 180;
}

function fitCoordinates(points: Coordinates[], size: { width: number; height: number }) {
  const projected = points.map((point) => project(point, 0));
  const minX = Math.min(...projected.map((point) => point.x));
  const maxX = Math.max(...projected.map((point) => point.x));
  const minY = Math.min(...projected.map((point) => point.y));
  const maxY = Math.max(...projected.map((point) => point.y));
  const scaleX = Math.max(1, size.width - 144) / Math.max(maxX - minX, 1 / 256);
  const scaleY = Math.max(1, size.height - 300) / Math.max(maxY - minY, 1 / 256);
  const fittedZoom = Math.max(2, Math.min(17, Math.floor(Math.log2(Math.min(scaleX, scaleY)))));
  return {
    center: unproject((minX + maxX) / 2, (minY + maxY) / 2, 0),
    fittedZoom,
  };
}

export function RahalMapView(props: Props) {
  // Provider selection happens in a hook-free wrapper. The raster implementation
  // below owns all hooks, so toggling the opt-in flag cannot change hook order.
  if (getMapRenderer() === 'maplibre') return <RahalMapLibreView {...props} />;
  return <RahalRasterMapView {...props} />;
}

function RahalRasterMapView({
  theme,
  places,
  goldenStreets,
  showGoldenStreets,
  focusedGoldenStreet,
  focusPoint,
  routeCoordinates,
  hasLocation,
  locationPoint,
  metadata,
  configurationState,
  onSelect,
  onSelectGoldenStreet,
  goldenRoads = [],
  showGoldenRoads = false,
  focusedGoldenRoad,
  onSelectGoldenRoad,
}: Props) {
  const colors = useColors();
  const { t, rtl } = useLocalization();
  const host = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; center: { x: number; y: number } } | null>(null);
  const lastFittedRoute = useRef<string | null>(null);
  const lastFittedGoldenStreet = useRef<string | null>(null);
  const [center, setCenter] = useState<Coordinates>(DEFAULT_CENTER);
  const [zoom, setZoom] = useState(11);
  const [size, setSize] = useState({ width: 800, height: 260 });

  const safePlaces = useMemo(() => places.filter(isValidCoordinate), [places]);
  const safeGoldenStreets = useMemo(
    () => goldenStreets
      .map((street) => ({ ...street, coordinates: street.coordinates.filter(isValidCoordinate) }))
      .filter((street) => street.coordinates.length >= 2 && isValidCoordinate(street.markerLocation)),
    [goldenStreets],
  );
  const safeRoute = useMemo(() => routeCoordinates?.filter(isValidCoordinate) ?? [], [routeCoordinates]);
  const safeGoldenRoads = useMemo(() => goldenRoads.map((road) => ({
    road, coordinates: roadCoordinates(road).filter(isValidCoordinate),
  })).filter(({ coordinates }) => coordinates.length >= 2), [goldenRoads]);

  useEffect(() => {
    if (!host.current) return;
    const observer = new ResizeObserver(([entry]) => setSize({
      width: entry.contentRect.width,
      height: entry.contentRect.height,
    }));
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isValidCoordinate(focusPoint)) return;
    setCenter(focusPoint);
    setZoom((value) => Math.max(value, 13));
  }, [focusPoint]);

  useEffect(() => {
    if (safeRoute.length < 2) {
      lastFittedRoute.current = null;
      return;
    }
    const first = safeRoute[0];
    const last = safeRoute[safeRoute.length - 1];
    const key = `${safeRoute.length}:${first.latitude}:${first.longitude}:${last.latitude}:${last.longitude}`;
    if (lastFittedRoute.current === key || size.width <= 0 || size.height <= 0) return;
    lastFittedRoute.current = key;
    const fitted = fitCoordinates(safeRoute, size);
    setCenter(fitted.center);
    setZoom(fitted.fittedZoom);
  }, [safeRoute, size]);

  useEffect(() => {
    if (!focusedGoldenStreet || safeRoute.length >= 2) return;
    const street = safeGoldenStreets.find((candidate) => candidate.id === focusedGoldenStreet.id);
    if (!street || lastFittedGoldenStreet.current === street.id) return;
    lastFittedGoldenStreet.current = street.id;
    const fitted = fitCoordinates(street.coordinates, size);
    setCenter(fitted.center);
    setZoom(fitted.fittedZoom);
  }, [focusedGoldenStreet, safeGoldenStreets, safeRoute.length, size]);

  const centerPx = project(center, zoom);
  const tiles = useMemo(() => {
    if (!metadata) return [];
    const minX = Math.floor((centerPx.x - size.width / 2) / TILE) - 1;
    const maxX = Math.floor((centerPx.x + size.width / 2) / TILE) + 1;
    const minY = Math.max(0, Math.floor((centerPx.y - size.height / 2) / TILE) - 1);
    const maxY = Math.min(2 ** zoom - 1, Math.floor((centerPx.y + size.height / 2) / TILE) + 1);
    const values: Array<{ key: string; url: string; left: number; top: number }> = [];
    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const wrappedX = ((x % 2 ** zoom) + 2 ** zoom) % 2 ** zoom;
        values.push({
          key: `${zoom}:${x}:${y}`,
          url: metadata.tileUrlTemplate.replace('{z}', String(zoom)).replace('{x}', String(wrappedX)).replace('{y}', String(y)),
          left: x * TILE - centerPx.x + size.width / 2,
          top: y * TILE - centerPx.y + size.height / 2,
        });
      }
    }
    return values;
  }, [centerPx.x, centerPx.y, metadata, size.height, size.width, zoom]);

  const screenPoint = (point: Coordinates) => {
    const value = project(point, zoom);
    return { x: value.x - centerPx.x + size.width / 2, y: value.y - centerPx.y + size.height / 2 };
  };
  const route = safeRoute.map(screenPoint).map((point) => `${point.x},${point.y}`).join(' ');
  const zoomBy = (delta: number) => setZoom((value) => Math.max(2, Math.min(18, value + delta)));

  if (!metadata) {
    return (
      <div
        data-testid="web-map-configuration-state"
        role={configurationState === 'unavailable' ? 'alert' : 'status'}
        style={{ flex: 1, display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center', background: theme === 'night' ? '#121212' : '#f5f5f5', color: colors.mutedForeground }}
      >
        {configurationState === 'unavailable' ? t('map.configurationUnavailable') : t('map.configurationLoading')}
      </div>
    );
  }

  const themeFilter = theme === 'night'
    ? 'invert(100%) hue-rotate(180deg) brightness(95%) contrast(80%)'
    : 'none';

  return (
    <div
      ref={host}
      data-testid="web-interactive-map"
      role="application"
      aria-label={t('map.interactive')}
      dir={rtl ? 'rtl' : 'ltr'}
      style={{ flex: 1, position: 'relative', overflow: 'hidden', background: theme === 'night' ? '#121212' : '#f5f5f5', cursor: drag.current ? 'grabbing' : 'grab', touchAction: 'none' }}
      onWheel={(event) => { event.preventDefault(); zoomBy(event.deltaY < 0 ? 1 : -1); }}
      onPointerDown={(event) => {
        drag.current = { x: event.clientX, y: event.clientY, center: project(center, zoom) };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!drag.current) return;
        setCenter(unproject(
          drag.current.center.x - (event.clientX - drag.current.x),
          drag.current.center.y - (event.clientY - drag.current.y),
          zoom,
        ));
      }}
      onPointerUp={() => { drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
    >
      <div style={{ position: 'absolute', inset: 0, filter: themeFilter }}>
        {metadata.availability.tiles ? tiles.map((tile) => (
          <img key={tile.key} src={tile.url} alt="" draggable={false} width={TILE} height={TILE} style={{ position: 'absolute', left: tile.left, top: tile.top, userSelect: 'none' }} />
        )) : null}
      </div>

      <svg width={size.width} height={size.height} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {showGoldenStreets && safeGoldenStreets.map((street) => (
          <polyline key={street.id} points={street.coordinates.map(screenPoint).map((point) => `${point.x},${point.y}`).join(' ')} fill="none" stroke="#FFD700" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {showGoldenRoads && safeGoldenRoads.map(({ road, coordinates }) => (
          <polyline key={`road:${road.id}`} points={coordinates.map(screenPoint).map((point) => `${point.x},${point.y}`).join(' ')}
            fill="none" stroke="#D4AF37" strokeWidth={focusedGoldenRoad?.id === road.id ? 8 : 5}
            strokeLinecap="round" strokeLinejoin="round" opacity={focusedGoldenRoad?.id === road.id ? 1 : .8} />
        ))}
        {route ? <polyline points={route} fill="none" stroke="#E53935" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /> : null}
        {hasLocation && isValidCoordinate(locationPoint) ? (() => {
          const point = screenPoint(locationPoint);
          return <><circle cx={point.x} cy={point.y} r="12" fill={colors.primary} opacity=".2" /><circle cx={point.x} cy={point.y} r="6" fill={colors.primary} stroke="#fff" strokeWidth="2" /></>;
        })() : null}
      </svg>

      {showGoldenStreets && safeGoldenStreets.map((street) => {
        const point = screenPoint(street.markerLocation);
        if (point.x < -30 || point.y < -30 || point.x > size.width + 30 || point.y > size.height + 30) return null;
        return (
          <button
            key={`star-${street.id}`}
            type="button"
            aria-label={street.street_name}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => onSelectGoldenStreet(street)}
            style={{ position: 'absolute', left: point.x - 15, top: point.y - 15, width: 30, height: 30, background: 'transparent', border: 'none', fontSize: 24, cursor: 'pointer', display: 'grid', placeItems: 'center', filter: 'drop-shadow(1px 1px 2px rgba(0,0,0,0.5))' }}
          >
            ⭐
          </button>
        );
      })}
      {showGoldenRoads && safeGoldenRoads.map(({ road, coordinates }) => {
        const point = screenPoint(coordinates[0]);
        if (point.x < -30 || point.y < -30 || point.x > size.width + 30 || point.y > size.height + 30) return null;
        return <button key={`road-marker:${road.id}`} type="button" aria-label={road.nameEn}
          onPointerDown={(event) => event.stopPropagation()} onClick={() => onSelectGoldenRoad?.(road)}
          style={{ position: 'absolute', left: point.x - 14, top: point.y - 14, width: 28, height: 28, borderRadius: 14, border: '2px solid #fff', background: '#D4AF37', color: '#111', cursor: 'pointer', fontWeight: 700 }}>R</button>;
      })}
      {showGoldenRoads && safeGoldenRoads.map(({ road }) => {
        if (!road.endPoint) return null;
        const point = screenPoint(road.endPoint);
        if (point.x < -30 || point.y < -30 || point.x > size.width + 30 || point.y > size.height + 30) return null;
        return <button key={`road-end:${road.id}`} type="button" aria-label={`${road.nameEn} end`}
          onPointerDown={(event) => event.stopPropagation()} onClick={() => onSelectGoldenRoad?.(road)}
          style={{ position: 'absolute', left: point.x - 11, top: point.y - 11, width: 22, height: 22, borderRadius: 11, border: '2px solid #fff', background: '#111', color: '#D4AF37', cursor: 'pointer', fontWeight: 700 }}>E</button>;
      })}

      {safePlaces.map((place) => {
        const point = screenPoint(place);
        if (point.x < -30 || point.y < -30 || point.x > size.width + 30 || point.y > size.height + 30) return null;
        return (
          <button
            key={place.id}
            type="button"
            aria-label={place.name}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => onSelect(place)}
            style={{ position: 'absolute', left: point.x - 15, top: point.y - 30, width: 30, height: 30, borderRadius: '50% 50% 50% 0', transform: 'rotate(-45deg)', border: `2px solid ${colors.primaryForeground}`, background: colors.primary, cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,.35)' }}
          />
        );
      })}

      <div style={{ position: 'absolute', right: 16, top: 120, display: 'grid', gap: 12 }}>
        <button type="button" aria-label={t('map.zoomIn')} onClick={() => zoomBy(1)} style={controlStyle(colors.card, colors.foreground)}>+</button>
        <button type="button" aria-label={t('map.zoomOut')} onClick={() => zoomBy(-1)} style={controlStyle(colors.card, colors.foreground)}>−</button>
      </div>

      <div style={{ position: 'absolute', right: 7, bottom: 20, padding: '2px 5px', borderRadius: 4, background: 'rgba(255,255,255,.88)', color: '#17212b', fontSize: 10 }}>
        {metadata.attribution}
      </div>
    </div>
  );
}

function controlStyle(background: string, color: string): React.CSSProperties {
  return { width: 60, height: 60, borderRadius: 30, border: 0, background, color, fontSize: 24, display: 'grid', placeItems: 'center', cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,.3)' };
}