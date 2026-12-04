/**
 * MapLibre native map surface.
 *
 * This component intentionally renders provider data only.  MapLibre is used
 * for visualization and camera/location presentation; it is not a routing or
 * navigation authority. Development fixture geometry is provider-sourced and
 * explicitly unverified; no synthetic Golden Road geometry is rendered.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
} from '@maplibre/maplibre-react-native';
import type { CameraRef } from '@maplibre/maplibre-react-native';
import type { MapMetadata, MapPlace } from '@workspace/api-client-react';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import type { Coordinates, GoldenStreet } from '@/constants/goldenStreets';
import { roadCoordinates, type GoldenRoad } from '@/lib/goldenRoads';
import { loadDevGoldenRoadFixture, type DevGoldenRoadFixture } from '@/lib/goldenRoadDevFixture';
import { getMapStyleUrl, type MapVisualTheme } from '@/lib/mapStyles';

/** Name used by MapLibre v11's TurboModuleRegistry availability probe. */
export const MAPLIBRE_NATIVE_MODULE_NAME = 'MLRNMapViewModule';

export type RahalMapProps = {
  theme: MapVisualTheme;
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
  routeRequest?: { key: number; origin: Coordinates | null; destination: Coordinates; comparison?: { start: Coordinates; end: Coordinates } } | null;
  onPlacesResult?: (places: MapPlace[]) => void;
  onPlacesLoading?: (loading: boolean) => void;
  onPlacesError?: (status: string) => void;
  onRouteResult?: (summary: { key: number; origin: Coordinates | null; distanceMeters: number; durationSeconds: number; coordinates: Coordinates[] }) => void;
  onRouteError?: () => void;
  onRoutePrepared?: (summary: { key: number; origin: Coordinates | null; destination?: Coordinates; status: string; providerManaged: true; coordinates: Coordinates[]; travelMode: 'motorcycle' | 'driving'; distanceMeters?: number; durationSeconds?: number; fallbackReason?: 'unsupported' | 'unavailable' }) => void;
  trafficEnabled?: boolean;
  guidanceActive?: boolean;
  onGuidanceStateChange?: (active: boolean) => void;
  guidanceAction?: 'start' | 'stop' | null;
  onArrival?: () => void;
  onRerouting?: () => void;
};

type FeatureCollection = GeoJSON.FeatureCollection;
const point = (c: Coordinates): [number, number] => [c.longitude, c.latitude];
const valid = (c: Coordinates | null | undefined): c is Coordinates =>
  Boolean(c && Number.isFinite(c.latitude) && Number.isFinite(c.longitude));

function lines(coords: Coordinates[], id: string, properties: Record<string, string>): GeoJSON.Feature {
  return { type: 'Feature', id, properties, geometry: { type: 'LineString', coordinates: coords.map(point) } };
}
function marker(c: Coordinates, id: string, properties: Record<string, string>): GeoJSON.Feature {
  return { type: 'Feature', id, properties, geometry: { type: 'Point', coordinates: point(c) } };
}

export function RahalMapLibreView(props: RahalMapProps) {
  const colors = useColors();
  const { t, rtl } = useLocalization();
  const camera = useRef<CameraRef>(null);
  const [styleError, setStyleError] = useState(false);
  useEffect(() => { setStyleError(false); }, [props.theme]);
  const [loadedDevFixture, setLoadedDevFixture] = useState<DevGoldenRoadFixture | null>(null);
  const [fixtureError, setFixtureError] = useState<string | null>(null);
  const initial = valid(props.focusPoint) ? props.focusPoint : valid(props.locationPoint) ? props.locationPoint : null;
  useEffect(() => {
    if (!props.showDevGoldenRoadFixture || !props.devGoldenRoadFixture) {
      setLoadedDevFixture(null); setFixtureError(null); return;
    }
    let active = true;
    void loadDevGoldenRoadFixture().then((fixture) => {
      if (!active) return;
      setLoadedDevFixture(fixture); props.onSelectDevGoldenRoadFixture?.(fixture);
    }).catch((error: unknown) => {
      if (active) setFixtureError(error instanceof Error ? error.message : 'Development fixture provider unavailable');
    });
    return () => { active = false; };
  }, [props.showDevGoldenRoadFixture, props.devGoldenRoadFixture?.id]);
  const devFixture = loadedDevFixture ?? props.devGoldenRoadFixture;

  const roads = useMemo(() => (props.goldenRoads ?? []).filter((r) =>
    r.isPublished && r.verificationStatus === 'PUBLISHED' && r.routeGeometry.type === 'LineString'), [props.goldenRoads]);
  const roadFeatures = useMemo<FeatureCollection>(() => ({
    type: 'FeatureCollection',
    features: props.showGoldenRoads ? roads.map((r) => lines(roadCoordinates(r), `road:${r.id}`, {
      kind: 'golden-road', id: r.id, selected: String(props.focusedGoldenRoad?.id === r.id),
    })) : [],
  }), [roads, props.showGoldenRoads, props.focusedGoldenRoad]);
  const streetFeatures = useMemo<FeatureCollection>(() => ({
    type: 'FeatureCollection',
    features: props.showGoldenStreets ? props.goldenStreets.map((s) => lines(s.coordinates, `street:${s.id}`, {
      kind: 'golden-street', id: s.id, selected: String(props.focusedGoldenStreet?.id === s.id),
    })) : [],
  }), [props.goldenStreets, props.showGoldenStreets, props.focusedGoldenStreet]);
  const roadEndpoints = useMemo<FeatureCollection>(() => ({
    type: 'FeatureCollection',
    features: props.showGoldenRoads ? roads.flatMap((r) => [
      r.startPoint ? marker(r.startPoint, `road-start:${r.id}`, { kind: 'golden-road-start', id: r.id }) : null,
      r.endPoint ? marker(r.endPoint, `road-end:${r.id}`, { kind: 'golden-road-end', id: r.id }) : null,
    ].filter(Boolean) as GeoJSON.Feature[]) : [],
  }), [roads, props.showGoldenRoads]);
  const devFixtureFeatures = useMemo<FeatureCollection>(() => ({
    type: 'FeatureCollection',
    features: props.showDevGoldenRoadFixture && devFixture && devFixture.coordinates.length > 1 ? [
      lines(devFixture.coordinates, `dev-road:${devFixture.id}`, {
        kind: 'dev-golden-road', id: devFixture.id,
      }),
    ] : [],
  }), [devFixture, props.showDevGoldenRoadFixture]);
  const devFixtureEndpoints = useMemo<FeatureCollection>(() => ({
    type: 'FeatureCollection',
    features: props.showDevGoldenRoadFixture && devFixture && devFixture.coordinates.length > 1 ? [
      marker(devFixture.startPoint, `dev-road-start:${devFixture.id}`, { kind: 'dev-golden-road-start', id: devFixture.id }),
      marker(devFixture.endPoint, `dev-road-end:${devFixture.id}`, { kind: 'dev-golden-road-end', id: devFixture.id }),
    ] : [],
  }), [devFixture, props.showDevGoldenRoadFixture]);
  const places = useMemo<FeatureCollection>(() => ({
    type: 'FeatureCollection',
    features: props.places.filter((p) => valid(p)).map((p) => marker(p, `place:${p.id}`, { kind: 'place', id: p.id })),
  }), [props.places]);
  const route = useMemo<FeatureCollection>(() => ({
    type: 'FeatureCollection',
    features: props.routeCoordinates && props.routeCoordinates.length > 1
      ? [lines(props.routeCoordinates, 'route-preview', { kind: 'route' })] : [],
  }), [props.routeCoordinates]);
  const location = useMemo<FeatureCollection>(() => ({
    type: 'FeatureCollection',
    features: valid(props.locationPoint) ? [marker(props.locationPoint, 'current-location', { kind: 'current-location' })] : [],
  }), [props.locationPoint]);

  useEffect(() => {
    if (props.routeRequest) props.onRouteError?.();
  }, [props.routeRequest?.key]); // MapLibre deliberately does not claim beta navigation support.
  useEffect(() => {
    if (props.placeSearchRequest) {
      props.onPlacesLoading?.(false);
      props.onPlacesError?.('NATIVE_PLACES_UNAVAILABLE');
    }
  }, [props.placeSearchRequest?.key]);
  useEffect(() => {
    if (valid(props.focusPoint)) camera.current?.easeTo({ center: point(props.focusPoint), duration: 500 });
  }, [props.focusPoint?.latitude, props.focusPoint?.longitude]);

  const onFeaturePress = (event: any) => {
    const feature = event?.nativeEvent?.features?.[0];
    const id = feature?.properties?.id;
    if (!id) return;
    if (feature.properties.kind === 'place') {
      const place = props.places.find((p) => p.id === id);
      if (place) props.onSelect(place);
    } else if (feature.properties.kind === 'golden-street') {
      const street = props.goldenStreets.find((s) => s.id === id);
      if (street) props.onSelectGoldenStreet(street);
    } else if (feature.properties.kind === 'golden-road' ||
      feature.properties.kind === 'golden-road-start' ||
      feature.properties.kind === 'golden-road-end') {
      const road = roads.find((r) => r.id === id || id.endsWith(`:${r.id}`));
      if (road) props.onSelectGoldenRoad?.(road);
    } else if (feature.properties.kind === 'dev-golden-road' ||
      feature.properties.kind === 'dev-golden-road-start' ||
      feature.properties.kind === 'dev-golden-road-end') {
      const fixture = devFixture;
      if (fixture && (fixture.id === id || id.endsWith(`:${fixture.id}`))) {
        props.onSelectDevGoldenRoadFixture?.(fixture);
      }
    }
  };

  if (styleError) return <View accessibilityRole="alert" style={[styles.fallback, { backgroundColor: colors.background }]}>
    <Text style={{ color: colors.foreground }}>{t('map.error')}</Text>
  </View>;

  return <View accessibilityLabel={t('map.interactive')} style={[styles.container, { direction: rtl ? 'rtl' : 'ltr' }]}>
    <Map mapStyle={getMapStyleUrl(props.theme)} style={StyleSheet.absoluteFill}
      onDidFailLoadingMap={() => setStyleError(true)} logo attribution compass>
      <Camera ref={camera} initialViewState={{ center: initial ? point(initial) : [46.6753, 24.7136], zoom: initial ? 13 : 5 }} trackUserLocation={undefined} />
      <GeoJSONSource id="rahal-places" data={places} onPress={onFeaturePress}><Layer id="rahal-place-circles" type="circle" paint={{ 'circle-color': '#2DD4BF', 'circle-radius': 7, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1 }} /></GeoJSONSource>
      <GeoJSONSource id="rahal-roads" data={roadFeatures} onPress={onFeaturePress}><Layer id="rahal-road-lines" type="line" paint={{ 'line-color': '#D4AF37', 'line-width': ['case', ['==', ['get', 'selected'], 'true'], 7, 4], 'line-opacity': 0.9 }} /></GeoJSONSource>
      <GeoJSONSource id="rahal-road-endpoints" data={roadEndpoints} onPress={onFeaturePress}><Layer id="rahal-road-endpoint-circles" type="circle" paint={{ 'circle-color': '#D4AF37', 'circle-radius': 5 }} /></GeoJSONSource>
      <GeoJSONSource id="rahal-dev-road" data={devFixtureFeatures} onPress={onFeaturePress}><Layer id="rahal-dev-road-lines" type="line" paint={{ 'line-color': '#F97316', 'line-width': 5, 'line-dasharray': [2, 1], 'line-opacity': 0.95 }} /></GeoJSONSource>
      <GeoJSONSource id="rahal-dev-road-endpoints" data={devFixtureEndpoints} onPress={onFeaturePress}><Layer id="rahal-dev-road-endpoint-circles" type="circle" paint={{ 'circle-color': '#F97316', 'circle-radius': 6 }} /></GeoJSONSource>
      <GeoJSONSource id="rahal-streets" data={streetFeatures} onPress={onFeaturePress}><Layer id="rahal-street-lines" type="line" paint={{ 'line-color': '#A855F7', 'line-width': 4, 'line-opacity': 0.75 }} /></GeoJSONSource>
      <GeoJSONSource id="rahal-route" data={route}><Layer id="rahal-route-line" type="line" paint={{ 'line-color': '#2563EB', 'line-width': 6, 'line-opacity': 0.85 }} /></GeoJSONSource>
      <GeoJSONSource id="rahal-location" data={location}><Layer id="rahal-location-circle" type="circle" paint={{ 'circle-color': '#EF4444', 'circle-radius': 8, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 }} /></GeoJSONSource>
    </Map>
     {fixtureError && <Text accessibilityRole="alert" style={[styles.notice, { color: '#F97316' }]}>{fixtureError}</Text>}
  </View>;
}

const styles = StyleSheet.create({
  container: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  fallback: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 24 },
  notice: { position: 'absolute', top: 12, left: 12, right: 12, textAlign: 'center', backgroundColor: 'rgba(0,0,0,.55)', padding: 8 },
});