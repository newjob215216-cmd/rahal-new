import { Feather, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { useGarage, type SavedRide } from '@/context/GarageContext';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import { getSyncUserId, subscribeSyncUserId } from '@/lib/syncIdentity';
import {
  listLocalSavedRides,
  listPendingSavedRides,
  type PendingSavedRide,
  type RidePersistence,
} from '@/lib/activeRide';
import { listLocalSavedRideTombstones } from '@/lib/rideTrash';
import { formatRideClock } from '@/components/ride/ridePresentation';

const storage = AsyncStorage as unknown as RidePersistence;

export default function RideHistoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { rides, motorcycles, sessionUserId } = useGarage();
  const { t, rtl, formatDate, formatNumber, language } = useLocalization();
  const colors = useColors();
  const [localRides, setLocalRides] = useState<PendingSavedRide[]>([]);
  const [trashedRideIds, setTrashedRideIds] = useState<string[]>([]);
  const [deletedRideTombstoneIds, setDeletedRideTombstoneIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const generation = useRef(0);
  const bikeRides = useMemo(() => {
    const byId = new Map<string, SavedRide>();
    rides.filter((ride) =>
      ride.motorcycleId === id &&
      !trashedRideIds.includes(ride.id) &&
      !deletedRideTombstoneIds.includes(ride.id),
    ).forEach((ride) => byId.set(ride.id, ride));
    localRides.forEach((record) => {
      if (record.localState !== 'saved' || record.motorcycleId !== id ||
          deletedRideTombstoneIds.includes(record.clientRideId)) return;
      byId.set(record.clientRideId, {
        ...record.ride,
        id: record.clientRideId,
        motorcycleId: record.motorcycleId,
        syncStatus: record.syncStatus,
      });
    });
    return [...byId.values()].sort((left, right) => right.startedAt - left.startedAt);
  }, [deletedRideTombstoneIds, id, localRides, rides, trashedRideIds]);
  const listError = language.code.toLowerCase().startsWith('ar')
    ? 'تعذر تحميل سجل الرحلات من هذا الجهاز.'
    : language.code.startsWith('tr')
      ? 'Sürüş geçmişi bu cihazdan yüklenemedi.'
      : 'Ride history could not be loaded from this device.';

  const loadLocal = useCallback(async () => {
    const accountId = getSyncUserId();
    const requestId = ++generation.current;
    if (!accountId || !id) {
      setLocalRides([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(false);
    try {
      const [saved, records, tombstones] = await Promise.all([
        listLocalSavedRides(storage, accountId, id),
        listPendingSavedRides(storage, accountId, id),
        listLocalSavedRideTombstones(storage, accountId, id),
      ]);
      if (requestId !== generation.current || getSyncUserId() !== accountId) return;
      setLocalRides(saved);
      setTrashedRideIds(records.filter((entry) => entry.localState === 'trashed').map((entry) => entry.clientRideId));
      setDeletedRideTombstoneIds(tombstones.map((entry) => entry.clientRideId));
    } catch {
      if (requestId === generation.current && getSyncUserId() === accountId) setLoadError(true);
    } finally {
      if (requestId === generation.current && getSyncUserId() === accountId) setLoading(false);
    }
  }, [id]);

  useFocusEffect(useCallback(() => { void loadLocal(); }, [loadLocal]));
  useEffect(() => subscribeSyncUserId(() => {
    generation.current += 1;
    setLocalRides([]);
    setTrashedRideIds([]);
    setDeletedRideTombstoneIds([]);
    setLoading(false);
    setLoadError(false);
  }), []);
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void loadLocal();
    });
    return () => listener.remove();
  }, [loadLocal]);

  const visibleRides =
    !loading && !loadError && getSyncUserId() && sessionUserId === getSyncUserId()
      ? bikeRides
      : [];
  const bike = sessionUserId === getSyncUserId()
    ? motorcycles.find((item) => item.id === id) : null;
  const bikeName = bike?.nickname || (bike ? `${bike.manufacturer} ${bike.model}` : t('home.bike'));
  const direction = { flexDirection: rtl ? 'row-reverse' as const : 'row' as const };
  const align = { textAlign: rtl ? 'right' as const : 'left' as const };
  return (
    <Screen contentContainerStyle={styles.content}>
      <View style={[styles.top, direction]}>
        <Pressable
          testID="ride-history-back"
          accessibilityRole="button"
          accessibilityLabel={t('bike.back')}
          onPress={() => router.back()}
          hitSlop={12}
          style={[styles.back, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={20} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.navTitle, { color: colors.foreground }]}>{t('nav.ride')}</Text>
        <View style={styles.back} />
      </View>
      <View style={styles.intro}>
        <Text style={[styles.eyebrow, { color: colors.primary }, align]}>{t('ride.yourRoad')}</Text>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.foreground }, align]}>{t('bike.rideHistory')}</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }, align]}>{bikeName}</Text>
      </View>
      {!loading && !loadError && visibleRides.length > 0 ? (
        <View style={[styles.summary, { backgroundColor: colors.secondary }, direction]}>
          <View style={styles.summaryCopy}>
            <Text style={[styles.summaryNumber, { color: colors.foreground }]}>{formatNumber(visibleRides.length)}</Text>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>{t('ride.savedRides')}</Text>
          </View>
          <Feather name="navigation" size={30} color={colors.primary} />
        </View>
      ) : null}
      {loadError ? (
        <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="alert-circle" size={23} color={colors.destructive} />
          <Text accessibilityRole="alert" style={[styles.message, { color: colors.foreground }]}>{listError}</Text>
          <Pressable testID="ride-history-retry" accessibilityRole="button" onPress={() => void loadLocal()}
            style={[styles.retry, { backgroundColor: colors.primary }]}>
            <Text style={[styles.retryText, { color: colors.primaryForeground }]}>{t('common.retry')}</Text>
          </Pressable>
        </View>
      ) : loading ? (
        <View testID="ride-history-loading" style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.skeleton, { backgroundColor: colors.muted, width: '65%' }]} />
          <View style={[styles.skeleton, { backgroundColor: colors.muted, width: '42%' }]} />
          <View style={[styles.skeleton, { backgroundColor: colors.muted, width: '80%' }]} />
        </View>
      ) : visibleRides.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.secondary }]}>
            <Feather name="navigation" size={22} color={colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{t('ride.savedEmpty')}</Text>
          <Text style={[styles.message, { color: colors.mutedForeground }]}>{t('ride.historyEmpty')}</Text>
        </View>
      ) : visibleRides.map((ride, index) => (
        <Pressable
          testID={`ride-history-${ride.id}`}
          accessibilityRole="button"
          accessibilityLabel={`${formatDate(ride.startedAt, { dateStyle: 'medium', timeStyle: 'short' })}, ${formatNumber(ride.distanceKm)} km`}
          key={ride.id}
          onPress={() => router.push({
            pathname: '/ride-history/[id]/[rideId]',
            params: { id, rideId: ride.id },
          } as never)}
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.82 : 1 },
          ]}
        >
          <View style={[styles.cardTop, direction]}>
            <Text style={[styles.index, { color: colors.primary }]}>
              {formatNumber(index + 1).padStart(2, '0')}
            </Text>
            <Text style={[styles.date, { color: colors.foreground }, align]}>
              {formatDate(ride.startedAt, { dateStyle: 'medium', timeStyle: 'short' })}
            </Text>
            <Feather name={rtl ? 'arrow-up-left' : 'arrow-up-right'} size={17} color={colors.mutedForeground} />
          </View>
          <View style={[styles.cardMiddle, direction]}>
            <View style={styles.cardMetric}>
              <Text style={[styles.distance, { color: colors.foreground }]}>{formatNumber(Math.round(ride.distanceKm * 100) / 100)} <Text style={styles.unit}>km</Text></Text>
              <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>{t('ride.distanceKm')}</Text>
            </View>
            <View style={[styles.cardMetric, { alignItems: 'flex-end' }]}>
              <Text style={[styles.duration, { color: colors.foreground }]}>{formatRideClock(ride.durationSeconds)}</Text>
              <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>{t('ride.duration')}</Text>
            </View>
          </View>
          <View style={[styles.cardBottom, { borderTopColor: colors.border }, direction]}>
            <Text numberOfLines={1} style={[styles.bike, { color: colors.mutedForeground }]}>{bikeName}</Text>
            <View style={[styles.syncPill, { backgroundColor: ride.syncStatus === 'pending' ? colors.accent : colors.secondary }, direction]}>
              <View style={[styles.syncDot, { backgroundColor: ride.syncStatus === 'pending' ? colors.primary : colors.success }]} />
              <Text style={[styles.syncText, { color: ride.syncStatus === 'pending' ? colors.accentForeground : colors.secondaryForeground }]}>
                {t(ride.syncStatus === 'pending' ? 'ride.savedLocalShort' : 'ride.syncedShort')}
              </Text>
            </View>
          </View>
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14 },
  top: { justifyContent: 'space-between', alignItems: 'center' },
  back: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  navTitle: { fontFamily: 'Inter_700Bold', fontSize: 14 },
  intro: { marginTop: 14, marginBottom: 12 },
  eyebrow: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 2.2 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 32, letterSpacing: -1.3, marginTop: 7 },
  subtitle: { fontFamily: 'Inter_500Medium', fontSize: 14, marginTop: 8 },
  summary: { borderRadius: 22, paddingVertical: 20, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  summaryCopy: { gap: 2 }, summaryNumber: { fontFamily: 'Inter_700Bold', fontSize: 36, letterSpacing: -1.5 },
  summaryLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 11, letterSpacing: .7 },
  card: { borderRadius: 20, borderWidth: 1, paddingTop: 17, paddingHorizontal: 17, gap: 15, marginBottom: 3 },
  cardTop: { alignItems: 'center', gap: 10 },
  index: { fontFamily: 'Inter_700Bold', fontSize: 11, letterSpacing: 1 },
  date: { fontFamily: 'Inter_600SemiBold', fontSize: 13, flex: 1 },
  cardMiddle: { justifyContent: 'space-between', alignItems: 'flex-end' },
  cardMetric: { gap: 4 },
  distance: { fontFamily: 'Inter_700Bold', fontSize: 28, letterSpacing: -1 },
  unit: { fontSize: 13, letterSpacing: 0 },
  duration: { fontFamily: 'Inter_700Bold', fontSize: 19, fontVariant: ['tabular-nums'] },
  metricLabel: { fontFamily: 'Inter_700Bold', fontSize: 9, letterSpacing: 1 },
  cardBottom: { borderTopWidth: 1, minHeight: 54, justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  bike: { fontFamily: 'Inter_500Medium', fontSize: 12, flex: 1 },
  syncPill: { alignItems: 'center', gap: 5, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 6, flexShrink: 1 },
  syncDot: { width: 5, height: 5, borderRadius: 3 },
  syncText: { fontFamily: 'Inter_600SemiBold', fontSize: 10, flexShrink: 1 },
  empty: { borderWidth: 1, borderRadius: 20, minHeight: 190, padding: 23, gap: 12, justifyContent: 'center', alignItems: 'center' },
  emptyIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontFamily: 'Inter_700Bold', fontSize: 17 },
  message: { textAlign: 'center', fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 },
  retry: { borderRadius: 12, minHeight: 42, paddingHorizontal: 20, justifyContent: 'center' },
  retryText: { fontFamily: 'Inter_700Bold', fontSize: 13 },
  skeleton: { height: 13, borderRadius: 7 },
});