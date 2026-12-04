import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Coordinates } from '@/constants/goldenStreets';
import type { GoldenRoad } from '@/lib/goldenRoads';
import { roadCoordinates } from '@/lib/goldenRoads';
import { classifyMapLibreError, geoJsonBounds, type MapLibreErrorCode } from '@/lib/mapRenderer';
import type { Props } from './RahalMapView.web';

type MapLibreMap = {
  on(event: string, callback: (...args: any[]) => void): void;
  remove(): void;
  addControl(control: unknown, position?: string): void;
  addSource(id: string, source: unknown): void;
  addLayer(layer: unknown): void;
  getSource(id: string): { setData(data: unknown): void } | undefined;
  fitBounds(bounds: [[number, number], [number, number]], options?: unknown): void;
  setCenter(center: [number, number]): void;
  setZoom(zoom: number): void;
  getCanvas(): { style: { cursor: string } };
  queryRenderedFeatures(point: { x: number; y: number }, options?: unknown): Array<{ properties?: { id?: string } }>;
};
type MapLibreClickEvent = { point: { x: number; y: number } };
type MapLibreErrorEvent = { error?: unknown };
type MapLibreModule = { Map: new (options: unknown) => MapLibreMap; NavigationControl: new () => unknown; AttributionControl: new (options?: unknown) => unknown };

const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const SCRIPT_URL = 'https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.js';
const STYLE_CSS = 'https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.css';

const ERROR_COPY: Record<MapLibreErrorCode, string> = {
  WEBGL_UNAVAILABLE: 'This browser does not support WebGL, which MapLibre needs.',
  PROVIDER_STYLE_UNAVAILABLE: 'The map style provider is unavailable right now.',
  TILE_UNAVAILABLE: 'Some map tiles are unavailable right now.',
  INITIALIZATION_FAILURE: 'The interactive map could not be initialized.',
  NETWORK_FAILURE: 'The map could not connect to its tile provider.',
};

function browserHasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
  } catch {
    return false;
  }
}

let modulePromise: Promise<MapLibreModule> | null = null;
function loadMapLibre(): Promise<MapLibreModule> {
  if (modulePromise) return modulePromise;
  modulePromise = new Promise((resolve, reject) => {
    const existing = (window as Window & { maplibregl?: MapLibreModule }).maplibregl;
    if (existing) { resolve(existing); return; }
    if (!document.querySelector(`link[href="${STYLE_CSS}"]`)) {
      const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = STYLE_CSS; document.head.appendChild(link);
    }
    const script = document.createElement('script');
    script.src = SCRIPT_URL; script.async = true;
    script.onload = () => {
      const loaded = (window as Window & { maplibregl?: MapLibreModule }).maplibregl;
      loaded ? resolve(loaded) : reject(new Error('MAPLIBRE_MODULE_UNAVAILABLE'));
    };
    script.onerror = () => reject(new Error('MAPLIBRE_SCRIPT_UNAVAILABLE'));
    document.head.appendChild(script);
  });
  return modulePromise;
}

const point = (value: Coordinates) => [value.longitude, value.latitude] as [number, number];
const lineFeature = (coordinates: Coordinates[]) => ({
  type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coordinates.map(point) },
});
const emptyCollection = () => ({ type: 'FeatureCollection', features: [] });
const collection = (features: unknown[]) => ({ type: 'FeatureCollection', features });

export function RahalMapLibreView(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const [error, setError] = useState<MapLibreErrorCode | null>(null);
  const [ready, setReady] = useState(false);
  const safeRoads = useMemo(() => (props.goldenRoads ?? []).filter((road) =>
    road.isPublished && road.verificationStatus === 'PUBLISHED' && road.motorcycleAccess), [props.goldenRoads]);
  const features = useMemo(() => ({
    type: 'FeatureCollection',
    features: props.places.filter((place) => Number.isFinite(place.latitude) && Number.isFinite(place.longitude)).map((place) => ({
      type: 'Feature', properties: { id: place.id }, geometry: { type: 'Point', coordinates: point(place) },
    })),
  }), [props.places]);
  const roadFeatures = useMemo(() => props.showGoldenRoads ? safeRoads.map((road) => ({
    ...lineFeature(roadCoordinates(road)),
    properties: { id: road.id, selected: road.id === props.focusedGoldenRoad?.id },
  })) : [], [props.showGoldenRoads, safeRoads, props.focusedGoldenRoad?.id]);
  const endpointFeatures = useMemo(() => props.showGoldenRoads ? safeRoads.flatMap((road) =>
    [road.startPoint, road.endPoint].filter((endpoint): endpoint is Coordinates => Boolean(endpoint)).map((endpoint) => ({
      type: 'Feature', properties: { id: road.id }, geometry: { type: 'Point', coordinates: point(endpoint) },
    }))) : [], [props.showGoldenRoads, safeRoads]);
  const streetFeatures = useMemo(() => props.showGoldenStreets ? props.goldenStreets
    .filter((street) => street.coordinates.length >= 2)
    .map((street) => ({
      ...lineFeature(street.coordinates),
      properties: { id: street.id, selected: street.id === props.focusedGoldenStreet?.id },
    })) : [], [props.showGoldenStreets, props.goldenStreets, props.focusedGoldenStreet?.id]);
  const streetMarkerFeatures = useMemo(() => props.showGoldenStreets ? props.goldenStreets
    .filter((street) => Number.isFinite(street.markerLocation.latitude) && Number.isFinite(street.markerLocation.longitude))
    .map((street) => ({
      type: 'Feature', properties: { id: street.id },
      geometry: { type: 'Point', coordinates: point(street.markerLocation) },
    })) : [], [props.showGoldenStreets, props.goldenStreets]);
  const routeData = useMemo(() => props.routeCoordinates?.length ? lineFeature(props.routeCoordinates) : emptyCollection(), [props.routeCoordinates]);
  const locationData = useMemo(() => props.hasLocation && props.locationPoint ? collection([{
    type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: point(props.locationPoint) },
  }]) : emptyCollection(), [props.hasLocation, props.locationPoint]);
  useEffect(() => {
    let active = true;
    if (!browserHasWebGL()) {
      setError('WEBGL_UNAVAILABLE');
      return () => { active = false; };
    }
    void loadMapLibre().then(({ Map, NavigationControl, AttributionControl }) => {
      if (!active || !host.current) return;
      const map = new Map({
        container: host.current, style: STYLE_URL,
        center: point(props.focusPoint ?? { latitude: 24.7136, longitude: 46.6753 }), zoom: 11,
        attributionControl: false,
      });
      mapRef.current = map;
      map.addControl(new NavigationControl(), 'top-right');
      map.addControl(new AttributionControl({ compact: true }), 'bottom-right');
      let tileErrors = 0;
      let mapReady = false;
      map.on('error', (event: MapLibreErrorEvent) => {
        if (!active) return;
        const code = classifyMapLibreError(event.error);
        // A failed tile is recoverable and must not blank an otherwise usable map.
        if (code === 'TILE_UNAVAILABLE') {
          tileErrors += 1;
          if (mapReady || tileErrors < 3) return;
        }
        setError(code);
      });
      map.on('load', () => {
        if (!active) return;
        try {
        map.addSource('rahal-places', { type: 'geojson', data: features });
        map.addLayer({ id: 'rahal-place-dots', type: 'circle', source: 'rahal-places',
          paint: { 'circle-radius': 7, 'circle-color': '#E53935', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
          map.addSource('rahal-golden-streets', { type: 'geojson', data: collection(streetFeatures) });
          map.addLayer({ id: 'rahal-golden-street-lines', type: 'line', source: 'rahal-golden-streets',
            paint: { 'line-color': '#FFD700', 'line-width': ['case', ['boolean', ['get', 'selected'], false], 7, 5], 'line-cap': 'round', 'line-join': 'round' } });
          map.addSource('rahal-golden-street-markers', { type: 'geojson', data: collection(streetMarkerFeatures) });
          map.addLayer({ id: 'rahal-golden-street-markers', type: 'circle', source: 'rahal-golden-street-markers',
            paint: { 'circle-radius': 8, 'circle-color': '#FFD700', 'circle-stroke-color': '#111', 'circle-stroke-width': 2 } });
        map.addSource('rahal-route', { type: 'geojson', data: props.routeCoordinates?.length ? lineFeature(props.routeCoordinates) : emptyCollection() });
        map.addLayer({ id: 'rahal-route-line', type: 'line', source: 'rahal-route',
          paint: { 'line-color': '#E53935', 'line-width': 6, 'line-cap': 'round', 'line-join': 'round' } });
        map.addSource('rahal-golden-roads', { type: 'geojson', data: collection(roadFeatures) });
        map.addLayer({ id: 'rahal-golden-road-lines', type: 'line', source: 'rahal-golden-roads',
          paint: { 'line-color': '#D4AF37', 'line-width': ['case', ['boolean', ['get', 'selected'], false], 8, 5], 'line-opacity': .85 } });
        map.addSource('rahal-golden-road-endpoints', { type: 'geojson', data: collection(endpointFeatures) });
        map.addLayer({ id: 'rahal-golden-road-endpoint-dots', type: 'circle', source: 'rahal-golden-road-endpoints',
          paint: { 'circle-radius': 6, 'circle-color': '#D4AF37', 'circle-stroke-color': '#111', 'circle-stroke-width': 2 } });
        map.addSource('rahal-location', { type: 'geojson', data: locationData });
        map.addLayer({ id: 'rahal-location-dot', type: 'circle', source: 'rahal-location',
          paint: { 'circle-radius': 7, 'circle-color': '#42A5F5', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
         mapReady = true;
        setReady(true);
        } catch {
          if (active) setError('INITIALIZATION_FAILURE');
        }
      });
      map.on('click', (event: MapLibreClickEvent) => {
        if (!active) return;
        const current = propsRef.current;
        const hit = map.queryRenderedFeatures(event.point, { layers: ['rahal-place-dots'] })[0]?.properties?.id;
        const place = hit ? current.places.find((candidate) => candidate.id === hit) : undefined;
        if (place) current.onSelect(place);
        const streetId = map.queryRenderedFeatures(event.point, { layers: ['rahal-golden-street-lines', 'rahal-golden-street-markers'] })[0]?.properties?.id;
        const street = streetId ? current.goldenStreets.find((candidate) => candidate.id === streetId) : undefined;
        if (street) current.onSelectGoldenStreet(street);
        const roadId = map.queryRenderedFeatures(event.point, { layers: ['rahal-golden-road-lines', 'rahal-golden-road-endpoint-dots'] })[0]?.properties?.id;
        const road = roadId ? current.goldenRoads?.find((candidate) => candidate.id === roadId) : undefined;
        if (road) current.onSelectGoldenRoad?.(road);
      });
    }).catch((cause) => { if (active) setError(classifyMapLibreError(cause)); });
    return () => { active = false; mapRef.current?.remove(); mapRef.current = null; };
  }, []);
  useEffect(() => { if (ready) mapRef.current?.getSource('rahal-places')?.setData(features); }, [features, ready]);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.getSource('rahal-route')?.setData(routeData);
    const bounds = geoJsonBounds(props.routeCoordinates ?? []);
    if (bounds) map.fitBounds(bounds, { padding: 48, duration: 0 });
  }, [routeData, props.routeCoordinates, ready]);
  useEffect(() => {
    if (!ready) return;
    mapRef.current?.getSource('rahal-golden-streets')?.setData(collection(streetFeatures));
    mapRef.current?.getSource('rahal-golden-street-markers')?.setData(collection(streetMarkerFeatures));
    mapRef.current?.getSource('rahal-golden-roads')?.setData(collection(roadFeatures));
    mapRef.current?.getSource('rahal-golden-road-endpoints')?.setData(collection(endpointFeatures));
  }, [streetFeatures, streetMarkerFeatures, roadFeatures, endpointFeatures, ready]);
  useEffect(() => { if (ready) mapRef.current?.getSource('rahal-location')?.setData(locationData); }, [locationData, ready]);
  useEffect(() => { if (props.focusPoint && ready) mapRef.current?.setCenter(point(props.focusPoint)); }, [props.focusPoint, ready]);
  useEffect(() => {
    if (!ready || !props.focusedGoldenStreet || props.routeCoordinates?.length) return;
    const street = props.goldenStreets.find((candidate) => candidate.id === props.focusedGoldenStreet?.id);
    if (!street) return;
    const bounds = geoJsonBounds(street.coordinates);
    if (bounds) mapRef.current?.fitBounds(bounds, { padding: 48, duration: 0 });
  }, [props.focusedGoldenStreet, props.goldenStreets, props.routeCoordinates, ready]);
  if (error) return <div role="alert" data-testid="maplibre-error" data-error-code={error} style={{ flex: 1, display: 'grid', placeItems: 'center', padding: 24 }}>
    <div><strong>{error}</strong>: {ERROR_COPY[error]} The default raster renderer remains available.</div>
  </div>;
  return <div ref={host} data-testid="maplibre-map" role="application" aria-label="Interactive MapLibre map" style={{ flex: 1, minHeight: 260, background: props.theme === 'night' ? '#121212' : '#f5f5f5' }}>
    <button type="button" aria-label="Locate me" onClick={props.onLocate} style={{ position: 'absolute', right: 16, bottom: 48, zIndex: 2, width: 42, height: 42, borderRadius: 21, border: 0, background: '#fff', color: '#111', fontSize: 20 }}>⌖</button>
    <div style={{ position: 'absolute', left: 8, bottom: 8, zIndex: 2, padding: '2px 5px', borderRadius: 4, background: 'rgba(255,255,255,.9)', color: '#17212b', fontSize: 10 }}>© OpenFreeMap · © OpenStreetMap contributors</div>
  </div>;
}