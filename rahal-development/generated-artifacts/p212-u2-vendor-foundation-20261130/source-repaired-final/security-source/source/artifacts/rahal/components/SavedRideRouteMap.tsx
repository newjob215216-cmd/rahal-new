import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import { useLocalization } from '@/localization';
import { useColors } from '@/hooks/useColors';

type RoutePoint = { latitude: number; longitude: number; timestamp: number };

const WIDTH = 360;
const HEIGHT = 210;
const INSET = 25;

export function SavedRideRouteMap({ route }: { route: RoutePoint[] }) {
  const colors = useColors();
  const { t, formatNumber } = useLocalization();
  const drawing = useMemo(() => {
    const valid = route.filter((point) =>
      Number.isFinite(point.latitude) && Number.isFinite(point.longitude) &&
      point.latitude >= -90 && point.latitude <= 90 &&
      point.longitude >= -180 && point.longitude <= 180,
    );
    if (valid.length < 2) return { points: [], path: '' };
    const centerLatitude = valid.reduce((total, point) => total + point.latitude, 0) / valid.length;
    const longitudeScale = Math.max(0.15, Math.cos(centerLatitude * Math.PI / 180));
    const points = valid.map((point) => ({
      x: point.longitude * longitudeScale,
      y: point.latitude,
    }));
    const minX = Math.min(...points.map((point) => point.x));
    const maxX = Math.max(...points.map((point) => point.x));
    const minY = Math.min(...points.map((point) => point.y));
    const maxY = Math.max(...points.map((point) => point.y));
    const spanX = Math.max(maxX - minX, 0.00001);
    const spanY = Math.max(maxY - minY, 0.00001);
    const scale = Math.min((WIDTH - INSET * 2) / spanX, (HEIGHT - INSET * 2) / spanY);
    const offsetX = (WIDTH - spanX * scale) / 2;
    const offsetY = (HEIGHT - spanY * scale) / 2;
    const projected = points.map((point) => ({
      x: offsetX + (point.x - minX) * scale,
      y: HEIGHT - offsetY - (point.y - minY) * scale,
    }));
    const path = projected.map((point, index) =>
      `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`,
    ).join(' ');
    return { points: projected, path };
  }, [route]);

  if (drawing.points.length < 2) return null;
  const start = drawing.points[0];
  const end = drawing.points[drawing.points.length - 1];
  return (
    <View
      testID="saved-ride-map"
      accessibilityLabel={t('ride.routePoints')}
      accessibilityRole="image"
      style={[styles.frame, { backgroundColor: colors.secondary, borderColor: colors.border }]}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMid meet">
        <G stroke={colors.border} strokeWidth={1} opacity={0.62}>
          <Line x1={0} y1={HEIGHT / 3} x2={WIDTH} y2={HEIGHT / 3} />
          <Line x1={0} y1={HEIGHT * 2 / 3} x2={WIDTH} y2={HEIGHT * 2 / 3} />
          <Line x1={WIDTH / 3} y1={0} x2={WIDTH / 3} y2={HEIGHT} />
          <Line x1={WIDTH * 2 / 3} y1={0} x2={WIDTH * 2 / 3} y2={HEIGHT} />
        </G>
        <Path d={drawing.path} fill="none" stroke={colors.primary} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx={start.x} cy={start.y} r={7} fill={colors.success} stroke={colors.card} strokeWidth={3} />
        <Circle cx={end.x} cy={end.y} r={7} fill={colors.primary} stroke={colors.card} strokeWidth={3} />
      </Svg>
      <Text style={[styles.label, { color: colors.mutedForeground }]}>{t('ride.routePoints')} · {formatNumber(route.length)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { height: 225, borderRadius: 18, overflow: 'hidden', borderWidth: 1, padding: 8 },
  label: { position: 'absolute', left: 13, bottom: 10, fontFamily: 'Inter_600SemiBold', fontSize: 10 },
});