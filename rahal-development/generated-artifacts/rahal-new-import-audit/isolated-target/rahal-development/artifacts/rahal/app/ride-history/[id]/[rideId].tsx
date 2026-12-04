import { Feather, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { SavedRideRouteMap } from '@/components/SavedRideRouteMap';
import { Screen } from '@/components/Screen';
import { formatRideClock } from '@/components/ride/ridePresentation';
import { useGarage, type SavedRide } from '@/context/GarageContext';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import { getSyncUserId, subscribeSyncUserId } from '@/lib/syncIdentity';
import { listLocalSavedRideTombstones } from '@/lib/rideTrash';
import {
  listPendingSavedRides,
  readLocalSavedRide,
  trashLocalSavedRide,
  type PendingSavedRide,
  type RidePersistence,
} from '@/lib/activeRide';

const storage = AsyncStorage as unknown as RidePersistence;

const copy = {
  en: {
    ride: 'RIDE RECORD', route: 'THE ROUTE', overview: 'AT A GLANCE',
    export: 'Export GPX', shareSummary: 'Share ride', maxSpeed: 'Max speed',
    retry: 'Try again',
    exportError: 'The GPX file could not be shared from this device.',
    saveLocal: 'Saved on this device',
    syncing: 'Waiting for connection to sync',
    synced: 'Synced',
    share: 'Share GPX route',
    trash: 'Move to Trash',
    trashTitle: 'Move this ride to Trash?',
    trashBody: 'This ride will be hidden now and can be restored for 7 days.',
    cancel: 'Cancel',
    confirm: 'Move to Trash',
    mapUnavailable: 'There are not enough route points to show a map.',
    routeMissing: 'This server Ride has no GPS route data, so it cannot be archived for offline Trash or exported as GPX.',
    archivePending: 'This server Ride must be verified and saved on this device before it can be moved to offline Trash.',
    error: 'This ride could not be loaded from this device.',
  },
  ar: {
    ride: 'سجل الرحلة', route: 'المسار', overview: 'نظرة سريعة',
    export: 'تصدير GPX', shareSummary: 'مشاركة الرحلة', maxSpeed: 'السرعة القصوى',
    retry: 'حاول مجددًا',
    exportError: 'تعذرت مشاركة ملف GPX من هذا الجهاز.',
    saveLocal: 'محفوظة على هذا الجهاز',
    syncing: 'بانتظار الاتصال للمزامنة',
    synced: 'تمت المزامنة',
    share: 'مشاركة مسار GPX',
    trash: 'نقل إلى سلة المحذوفات',
    trashTitle: 'نقل الرحلة إلى سلة المحذوفات؟',
    trashBody: 'سيتم إخفاء الرحلة الآن ويمكن استرجاعها لمدة ٧ أيام.',
    cancel: 'إلغاء',
    confirm: 'نقل إلى السلة',
    mapUnavailable: 'لا توجد نقاط كافية لعرض المسار.',
    routeMissing: 'لا يحتوي سجل الرحلة على بيانات GPS، لذلك لا يمكن حفظه في سلة المحذوفات دون اتصال أو تصديره كملف GPX.',
    archivePending: 'يجب التحقق من الرحلة وحفظها على هذا الجهاز قبل نقلها إلى سلة المحذوفات دون اتصال.',
    error: 'تعذر تحميل الرحلة من هذا الجهاز.',
  },
  tr: {
    ride: 'SÜRÜŞ KAYDI', route: 'ROTA', overview: 'GENEL BAKIŞ',
    export: 'GPX dışa aktar', shareSummary: 'Sürüşü paylaş', maxSpeed: 'En yüksek hız',
    retry: 'Yeniden dene',
    exportError: 'GPX dosyası bu cihazdan paylaşılamadı.',
    saveLocal: 'Bu cihaza kaydedildi',
    syncing: 'Eşitleme için bağlantı bekleniyor',
    synced: 'Eşitlendi',
    share: 'GPX rotasını paylaş',
    trash: 'Çöp Kutusuna Taşı',
    trashTitle: 'Bu sürüş Çöp Kutusuna taşınsın mı?',
    trashBody: 'Sürüş şimdi gizlenir ve 7 gün boyunca geri yüklenebilir.',
    cancel: 'İptal',
    confirm: 'Çöp Kutusuna Taşı',
    mapUnavailable: 'Harita göstermek için yeterli rota noktası yok.',
    routeMissing: 'Bu sunucu sürüşünde GPS rotası yok; çevrimdışı Çöp Kutusuna alınamaz veya GPX olarak dışa aktarılamaz.',
    archivePending: 'Sunucudaki sürüş, çevrimdışı Çöp Kutusuna taşınmadan önce doğrulanıp bu cihaza kaydedilmelidir.',
    error: 'Bu sürüş bu cihazdan yüklenemedi.',
  },
} as const;

function gpxForRide(ride: SavedRide): string {
  const points = ride.route.filter((point) =>
    Number.isFinite(point.latitude) &&
    Number.isFinite(point.longitude) &&
    point.latitude >= -90 && point.latitude <= 90 &&
    point.longitude >= -180 && point.longitude <= 180,
  );
  const track = points.map((point) =>
    `      <trkpt lat="${point.latitude}" lon="${point.longitude}"><time>${new Date(point.timestamp).toISOString()}</time></trkpt>`,
  ).join('\n');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="RAHAL" xmlns="http://www.topografix.com/GPX/1/1">',
    '  <trk><name>RAHAL saved ride</name><trkseg>',
    track,
    '    </trkseg></trk>',
    '</gpx>',
  ].join('\n');
}

type Message = { kind: 'error' | 'info'; text: string };

export default function RideDetailsScreen() {
  const { id, rideId } = useLocalSearchParams<{ id: string; rideId: string }>();
  const { rides, motorcycles, sessionUserId } = useGarage();
  const { t, rtl, formatDate, formatNumber, language } = useLocalization();
  const colors = useColors();
  const languageKey = language.code.toLowerCase().slice(0, 2);
  const localized = copy[languageKey === 'ar' || languageKey === 'tr' ? languageKey : 'en'];
  const [localRide, setLocalRide] = useState<PendingSavedRide | null>(null);
  const [locallyTrashed, setLocallyTrashed] = useState(false);
  const [localPrivacyStateUnavailable, setLocalPrivacyStateUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<Message | null>(null);
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const syncUserId = getSyncUserId();
  const cachedRide = syncUserId && sessionUserId === syncUserId
    ? rides.find((item) => item.id === rideId && item.motorcycleId === id) ?? null
    : null;
  const motorcycle = syncUserId && sessionUserId === syncUserId
    ? motorcycles.find((item) => item.id === id) : null;
  const bikeName = motorcycle?.nickname || (motorcycle
    ? `${motorcycle.manufacturer} ${motorcycle.model}` : t('home.bike'));
  const observedCachedRide = useRef(cachedRide);

  const loadLocal = useCallback(async () => {
    const accountId = getSyncUserId();
    const requestId = ++generation.current;
    if (!accountId || !id || !rideId) {
      setLocalRide(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [record, records, tombstones] = await Promise.all([
        readLocalSavedRide(storage, accountId, id, rideId),
        listPendingSavedRides(storage, accountId, id),
        listLocalSavedRideTombstones(storage, accountId, id),
      ]);
      if (requestId === generation.current && getSyncUserId() === accountId) {
        setLocalRide(record);
        setLocallyTrashed(
          records.some((entry) => entry.clientRideId === rideId && entry.localState === 'trashed') ||
          tombstones.some((entry) => entry.clientRideId === rideId),
        );
        setLocalPrivacyStateUnavailable(false);
        setMessage(null);
      }
    } catch {
      if (requestId === generation.current && getSyncUserId() === accountId) {
        setLocalPrivacyStateUnavailable(true);
        setMessage({ kind: 'error', text: localized.error });
      }
    } finally {
      if (requestId === generation.current && getSyncUserId() === accountId) setLoading(false);
    }
  }, [id, localized.error, rideId]);

  useFocusEffect(useCallback(() => { void loadLocal(); }, [loadLocal]));
  useEffect(() => {
    if (cachedRide === observedCachedRide.current) return;
    observedCachedRide.current = cachedRide;
    if (cachedRide) void loadLocal();
  }, [cachedRide, loadLocal]);
  useEffect(() => subscribeSyncUserId(() => {
    generation.current += 1;
    setLocalRide(null);
    setLocallyTrashed(false);
    setLocalPrivacyStateUnavailable(false);
    setLoading(false);
    setMessage(null);
  }), []);
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void loadLocal();
    });
    return () => listener.remove();
  }, [loadLocal]);

  const ride = useMemo<SavedRide | null>(() => {
    if (locallyTrashed || localPrivacyStateUnavailable) return null;
    if (localRide?.localState === 'saved') {
      return {
        ...localRide.ride,
        id: localRide.clientRideId,
        motorcycleId: localRide.motorcycleId,
        syncStatus: localRide.syncStatus,
      };
    }
    return cachedRide;
  }, [cachedRide, localPrivacyStateUnavailable, localRide, locallyTrashed]);
  const coordinates = useMemo(() => (ride?.route ?? [])
    .filter((point) =>
      Number.isFinite(point.latitude) && Number.isFinite(point.longitude) &&
      point.latitude >= -90 && point.latitude <= 90 &&
      point.longitude >= -180 && point.longitude <= 180,
    )
    .map((point) => ({ latitude: point.latitude, longitude: point.longitude })), [ride]);

  const shareRide = useCallback(async () => {
    if (!ride) return;
    if (!Array.isArray(ride.route)) {
      setMessage({ kind: 'error', text: localized.routeMissing });
      return;
    }
    try {
      if (!await Sharing.isAvailableAsync() || !FileSystem.cacheDirectory) {
        throw new Error('local-ride-export-unavailable');
      }
      const safeId = ride.id.replace(/[^a-z0-9_-]/gi, '-');
      const path = `${FileSystem.cacheDirectory}rahal-ride-${safeId}.gpx`;
      await FileSystem.writeAsStringAsync(path, gpxForRide(ride), { encoding: FileSystem.EncodingType.UTF8 });
      await Sharing.shareAsync(path, {
        mimeType: 'application/gpx+xml',
        dialogTitle: localized.share,
        UTI: 'com.topografix.gpx',
      });
    } catch {
      setMessage({ kind: 'error', text: localized.exportError });
    }
  }, [localized.exportError, localized.routeMissing, localized.share, ride]);

  const shareSummary = useCallback(async () => {
    if (!ride) return;
    try {
      await Share.share({
        title: t('ride.details'),
        message: `${bikeName} · ${formatDate(ride.startedAt, { dateStyle: 'medium', timeStyle: 'short' })}\n${formatNumber(Math.round(ride.distanceKm * 100) / 100)} km · ${formatRideClock(ride.durationSeconds)}`,
      });
    } catch {
      // Closing the system sheet never changes the locally saved ride.
    }
  }, [bikeName, formatDate, formatNumber, ride, t]);

  const moveToTrash = useCallback(async () => {
    const accountId = getSyncUserId();
    const requestId = generation.current;
    if (!accountId || !localRide || localRide.localState !== 'saved' || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      await trashLocalSavedRide(storage, accountId, id, rideId);
      if (requestId !== generation.current || getSyncUserId() !== accountId) return;
      setLocalRide(null);
      router.replace('/ride-trash' as never);
    } catch {
      if (requestId === generation.current && getSyncUserId() === accountId) {
        setMessage({ kind: 'error', text: localized.error });
      }
    } finally {
      if (requestId === generation.current && getSyncUserId() === accountId) setBusy(false);
    }
  }, [busy, id, localRide, localized.error, rideId]);

  const confirmTrash = () => Alert.alert(
    localized.trashTitle,
    localized.trashBody,
    [
      { text: localized.cancel, style: 'cancel' },
      { text: localized.confirm, style: 'destructive', onPress: () => { void moveToTrash(); } },
    ],
  );

  const direction = { flexDirection: rtl ? 'row-reverse' as const : 'row' as const };
  const align = { textAlign: rtl ? 'right' as const : 'left' as const };
  const top = (
    <View style={[styles.top, direction]}>
      <Pressable testID="ride-detail-back" accessibilityRole="button" accessibilityLabel={t('bike.back')}
        onPress={() => router.back()} hitSlop={10} style={[styles.back, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={20} color={colors.foreground} />
      </Pressable>
      <Text style={[styles.navTitle, { color: colors.foreground }]}>{t('nav.ride')}</Text>
      <View style={styles.back} />
    </View>
  );
  if (loading) return <Screen contentContainerStyle={styles.content}>
    {top}
    <View testID="ride-detail-loading" style={[styles.loading, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.skeleton, { backgroundColor: colors.muted, width: '50%' }]} />
      <View style={[styles.skeleton, { backgroundColor: colors.muted, width: '78%' }]} />
      <View style={[styles.skeleton, { backgroundColor: colors.muted, width: '60%' }]} />
    </View>
  </Screen>;
  if (!ride) {
    return (
      <Screen contentContainerStyle={styles.content}>
        {top}
        <View style={[styles.intro, { marginBottom: 12 }]}>
          <Text style={[styles.eyebrow, { color: colors.primary }, align]}>{localized.ride}</Text>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.foreground }, align]}>{t('ride.details')}</Text>
        </View>
        <View style={[styles.loading, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="map" size={26} color={colors.primary} />
          <Text accessibilityRole={message?.kind === 'error' ? 'alert' : 'text'} style={[styles.notFound, { color: colors.foreground }]}>
            {message?.text ?? t('ride.notFound')}
          </Text>
          {localPrivacyStateUnavailable ? <Pressable testID="ride-detail-retry" accessibilityRole="button" onPress={() => void loadLocal()}
            style={[styles.primaryAction, { backgroundColor: colors.primary }]}>
            <Text style={[styles.actionText, { color: colors.primaryForeground }]}>{localized.retry}</Text>
          </Pressable> : null}
        </View>
      </Screen>
    );
  }

  const routeMissing = !Array.isArray(ride.route);
  const routePointCount = routeMissing ? 0 : ride.route.length;
  return (
    <Screen contentContainerStyle={styles.content}>
      {top}
      <View style={styles.intro}>
        <Text style={[styles.eyebrow, { color: colors.primary }, align]}>{localized.ride}</Text>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.foreground }, align]}>{t('ride.details')}</Text>
        <Text style={[styles.date, { color: colors.mutedForeground }, align]}>
          {formatDate(ride.startedAt, { dateStyle: 'full', timeStyle: 'short' })}
        </Text>
      </View>
      <View style={[styles.hero, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.heroTop, direction]}>
          <View style={[styles.bikeChip, { backgroundColor: colors.secondary }, direction]}>
            <Feather name="disc" size={15} color={colors.primary} />
            <Text numberOfLines={1} style={[styles.bikeText, { color: colors.foreground }]}>{bikeName}</Text>
          </View>
          <Feather name="navigation" size={19} color={colors.primary} />
        </View>
        <Text style={[styles.heroNumber, { color: colors.foreground }, align]}>
          {formatNumber(Math.round(ride.distanceKm * 100) / 100)} <Text style={styles.heroUnit}>km</Text>
        </Text>
        <Text style={[styles.heroLabel, { color: colors.mutedForeground }, align]}>{t('ride.distanceKm')}</Text>
        <View style={[styles.heroFooter, { borderTopColor: colors.border }, direction]}>
          <Text style={[styles.footerLabel, { color: colors.mutedForeground }]}>{t('ride.duration')}</Text>
          <Text style={[styles.footerValue, { color: colors.foreground }]}>{formatRideClock(ride.durationSeconds)}</Text>
        </View>
      </View>
      {localRide || ride.syncStatus ? <View style={[styles.status, { backgroundColor: localRide?.syncStatus === 'pending' || ride.syncStatus === 'pending' ? colors.accent : colors.secondary }, direction]}>
        <View style={[styles.statusDot, { backgroundColor: ride.syncStatus === 'pending' ? colors.primary : colors.success }]} />
        <Text style={[styles.statusText, { color: ride.syncStatus === 'pending' ? colors.accentForeground : colors.secondaryForeground }]}>
          {localRide?.syncStatus === 'pending' || ride.syncStatus === 'pending'
            ? `${localized.saveLocal} · ${localized.syncing}` : localized.synced}
          </Text>
      </View> : null}
      <Text style={[styles.sectionLabel, { color: colors.primary }, align]}>{localized.route}</Text>
      {coordinates.length > 1 ? (
        <SavedRideRouteMap route={ride.route} />
      ) : (
        <View style={[styles.mapEmpty, { backgroundColor: colors.secondary }]}>
          <Feather name="map" size={21} color={colors.mutedForeground} />
          <Text style={[styles.note, { color: routeMissing ? colors.warning : colors.mutedForeground }]}>
            {routeMissing ? localized.routeMissing : localized.mapUnavailable}
          </Text>
        </View>
      )}
      <Text style={[styles.sectionLabel, { color: colors.primary }, align]}>{localized.overview}</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Metric label={t('ride.averageSpeed')} value={`${formatNumber(ride.averageSpeedKmh)} km/h`} colors={colors} rtl={rtl} icon="activity" />
        <View style={[styles.rule, { backgroundColor: colors.border }]} />
        <Metric label={t('ride.routePoints')} value={formatNumber(routePointCount)} colors={colors} rtl={rtl} icon="map-pin" />
      </View>
      {!localRide && cachedRide && !routeMissing ? (
        <Text style={[styles.note, { color: colors.warning }]}>{localized.archivePending}</Text>
      ) : null}
      {message ? (
        <Text accessibilityRole="alert" style={[styles.note, { color: colors.destructive }]}>{message.text}</Text>
      ) : null}
      {!routeMissing ? (
        <Pressable
          testID="saved-ride-export"
          accessibilityRole="button"
          onPress={() => void shareRide()}
          style={({ pressed }) => [styles.primaryAction, { backgroundColor: colors.primary, opacity: pressed ? 0.78 : 1 }]}
        >
          <Feather name="download" size={17} color={colors.primaryForeground} />
          <Text style={[styles.actionText, { color: colors.primaryForeground }]}>{localized.export}</Text>
        </Pressable>
      ) : null}
      <Pressable testID="saved-ride-share" accessibilityRole="button" onPress={() => void shareSummary()}
        style={({ pressed }) => [styles.action, { borderColor: colors.border, backgroundColor: colors.card, opacity: pressed ? .78 : 1 }]}>
        <Feather name="share-2" size={17} color={colors.foreground} />
        <Text style={[styles.actionText, { color: colors.foreground }]}>{localized.shareSummary}</Text>
      </Pressable>
      {localRide?.localState === 'saved' ? (
        <Pressable
          testID="saved-ride-trash"
          accessibilityRole="button"
          accessibilityLabel={localized.trash}
          disabled={busy}
          onPress={confirmTrash}
          style={({ pressed }) => [
            styles.action,
            styles.destructiveAction,
            { borderColor: colors.destructive, opacity: busy ? 0.5 : pressed ? 0.72 : 1 },
          ]}
        >
          <Feather name="trash-2" size={17} color={colors.destructive} />
          <Text style={[styles.actionText, { color: colors.destructive }]}>{busy ? t('common.loading') : localized.trash}</Text>
        </Pressable>
      ) : null}
    </Screen>
  );
}

function Metric({ label, value, colors, rtl, icon }: {
  label: string; value: string; colors: ReturnType<typeof useColors>; rtl: boolean; icon: keyof typeof Feather.glyphMap;
}) {
  return <View style={[styles.metric, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
    <View style={[styles.metricIdentity, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      <Feather name={icon} size={16} color={colors.primary} />
      <Text style={[styles.label, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
    <Text style={[styles.value, { color: colors.foreground }]}>{value}</Text>
  </View>;
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  top: { justifyContent: 'space-between', alignItems: 'center' },
  back: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  navTitle: { fontFamily: 'Inter_700Bold', fontSize: 14 },
  intro: { marginTop: 15, marginBottom: 5 },
  eyebrow: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 2.1 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 32, letterSpacing: -1.3, marginTop: 7 },
  date: { fontFamily: 'Inter_500Medium', fontSize: 13, marginTop: 8 },
  hero: { borderWidth: 1, borderRadius: 23, paddingTop: 19, paddingHorizontal: 20, overflow: 'hidden' },
  heroTop: { justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  bikeChip: { borderRadius: 14, paddingHorizontal: 10, paddingVertical: 8, gap: 7, alignItems: 'center', flexShrink: 1 },
  bikeText: { fontFamily: 'Inter_600SemiBold', fontSize: 12, flexShrink: 1 },
  heroNumber: { fontFamily: 'Inter_700Bold', fontSize: 52, letterSpacing: -2.8, marginTop: 23 },
  heroUnit: { fontSize: 20, letterSpacing: 0 },
  heroLabel: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 1.1, marginTop: 2, marginBottom: 26 },
  heroFooter: { borderTopWidth: 1, height: 57, alignItems: 'center', justifyContent: 'space-between' },
  footerLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  footerValue: { fontFamily: 'Inter_700Bold', fontSize: 19, fontVariant: ['tabular-nums'] },
  status: { minHeight: 38, borderRadius: 13, paddingHorizontal: 12, alignItems: 'center', alignSelf: 'flex-start', gap: 7 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontFamily: 'Inter_600SemiBold', fontSize: 11, flexShrink: 1 },
  sectionLabel: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 2, marginTop: 9 },
  mapEmpty: { minHeight: 127, borderRadius: 18, justifyContent: 'center', alignItems: 'center', padding: 18, gap: 11 },
  card: { borderWidth: 1, borderRadius: 19, paddingHorizontal: 17, paddingVertical: 7 },
  metric: { minHeight: 59, justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  metricIdentity: { alignItems: 'center', gap: 10, flexShrink: 1 },
  rule: { height: 1 },
  label: { fontFamily: 'Inter_500Medium', fontSize: 12, flexShrink: 1 },
  value: { fontFamily: 'Inter_700Bold', fontSize: 13 },
  note: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 19, textAlign: 'center' },
  action: { minHeight: 53, borderWidth: 1, borderRadius: 15, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 9 },
  primaryAction: { minHeight: 54, borderRadius: 15, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 9, paddingHorizontal: 16 },
  destructiveAction: { backgroundColor: 'transparent' },
  actionText: { fontFamily: 'Inter_700Bold', fontSize: 14 },
  notFound: { textAlign: 'center', fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 21 },
  loading: { minHeight: 180, borderRadius: 20, borderWidth: 1, padding: 23, justifyContent: 'center', alignItems: 'center', gap: 15 },
  skeleton: { height: 14, borderRadius: 7 },
});