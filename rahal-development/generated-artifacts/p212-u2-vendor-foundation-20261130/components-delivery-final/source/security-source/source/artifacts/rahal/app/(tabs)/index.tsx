import { Feather, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { useGarage } from '@/context/GarageContext';
import { maintenanceStatusKey, useMaintenance } from '@/context/MaintenanceContext';
import { useHealth } from '@/context/HealthContext';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import { MotorcycleImage } from '@/lib/motorcycleImage';
import { useCapabilityRouter } from '@/hooks/useCapabilities';

function ActionButton({
  icon,
  label,
  onPress,
  accent = false,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  accent?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      testID={`home-action-${label.toLowerCase().replaceAll(' ', '-')}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        { backgroundColor: accent ? colors.primary : colors.card, borderColor: colors.border },
        pressed && styles.pressed,
      ]}
    >
      <Feather name={icon} size={18} color={accent ? colors.primaryForeground : colors.foreground} />
      <Text style={[styles.actionLabel, { color: accent ? colors.primaryForeground : colors.foreground }]}>{label}</Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  return <AuthenticatedHomeScreen />;
}

function AuthenticatedHomeScreen() {
  const router = useCapabilityRouter();
  const colors = useColors();
  const { t, rtl, formatNumber } = useLocalization();
  const { selectedMotorcycle, motorcycles, isLoading } = useGarage();
  const { overviewFor, isLoading: maintenanceLoading } = useMaintenance();
  const { snapshotFor } = useHealth();
  if (isLoading || maintenanceLoading) {
    return (
      <Screen scroll={false}>
        <View style={styles.loadingState}>
          <Text style={[styles.kicker, { color: colors.primary }]}>RAHAL</Text>
          <Text style={[styles.loadingTitle, { color: colors.foreground }]}>{t('home.loading')}</Text>
        </View>
      </Screen>
    );
  }

  if (!selectedMotorcycle) {
    return (
      <Screen contentContainerStyle={styles.homeContent}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.kicker, { color: colors.primary }]}>RAHAL</Text>
            <Text style={[styles.greeting, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>
              {t('home.greeting')}
            </Text>
          </View>
          <Pressable
            testID="home-profile"
            onPress={() => router.push('/account' as never)}
            style={({ pressed }) => [styles.avatar, { backgroundColor: colors.accent }, pressed && styles.pressed]}
          >
            <Text style={[styles.avatarText, { color: colors.accentForeground }]}>RA</Text>
          </Pressable>
        </View>
        <Pressable testID="home-language" accessibilityRole="button" onPress={() => router.push('/language')} style={{ alignSelf: 'flex-start', paddingVertical: 8 }}>
          <Text style={{ color: colors.primary }}>{t('language.title')}</Text>
        </Pressable>
        <View style={[styles.emptyGarage, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="inbox" size={25} color={colors.mutedForeground} />
          <Text style={[styles.emptyGarageTitle, { color: colors.foreground }]}>{t('garage.empty')}</Text>
          <Text style={[styles.emptyGarageBody, { color: colors.mutedForeground }]}>{t('garage.emptyBody')}</Text>
        </View>
      </Screen>
    );
  }

  const overview = overviewFor(selectedMotorcycle.id)?.overview;
  const healthCache = snapshotFor(selectedMotorcycle.id);
  const healthSnapshot = healthCache?.snapshot;
  const nextMaintenance = overview?.nextMaintenance;
  const scheduleAvailable = !!nextMaintenance;
  const remaining = nextMaintenance?.remainingKm ?? 0;
  const statusKey = overview?.status ?? 'INSUFFICIENT_EVIDENCE';
  const statusColor = statusKey === 'OVERDUE' || statusKey === 'CONFLICTING_EVIDENCE' ? colors.destructive : statusKey === 'DUE' || statusKey === 'APPROACHING' ? colors.warning : colors.primary;

  return (
    <Screen contentContainerStyle={styles.homeContent}>
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.kicker, { color: colors.primary }]}>RAHAL</Text>
           <Text style={[styles.greeting, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{t('home.greeting')}</Text>
        </View>
        <Pressable
          testID="home-profile"
          onPress={() => router.push('/account' as never)}
          style={({ pressed }) => [styles.avatar, { backgroundColor: colors.accent }, pressed && styles.pressed]}
        >
          <Text style={[styles.avatarText, { color: colors.accentForeground }]}>RA</Text>
        </Pressable>
      </View>

      <Pressable testID="home-language" accessibilityRole="button" onPress={() => router.push('/language')} style={{ alignSelf: 'flex-start', paddingVertical: 8 }}>
        <Text style={{ color: colors.primary }}>{t('language.title')}</Text>
      </Pressable>
      <Pressable
        testID="selected-bike-card"
        onPress={() => router.push({ pathname: '/bike/[id]', params: { id: selectedMotorcycle.id } } as never)}
        style={({ pressed }) => [styles.heroCard, pressed && styles.pressed]}
      >
         <MotorcycleImage motorcycle={selectedMotorcycle} metadata={selectedMotorcycle.motorcycleImageMetadata} style={styles.heroImage} />
        <LinearGradient
          colors={['transparent', 'rgba(12, 15, 17, 0.25)', 'rgba(12, 15, 17, 0.96)']}
          locations={[0, 0.42, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.heroTop, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          <View style={[styles.statusPill, { backgroundColor: 'rgba(135, 189, 141, 0.18)' }]}>
            <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
            <Text style={[styles.statusText, { color: colors.success }]}>{selectedMotorcycle.status === 'Ready to ride' ? t('home.statusReady') : t('home.statusNeedsAttention')}</Text>
          </View>
          <Ionicons name={rtl ? "chevron-back" : "chevron-forward"} size={19} color="#f6f4ef" />
        </View>
        <View style={styles.heroBottom}>
          <Text style={styles.heroNickname}>{selectedMotorcycle.nickname}</Text>
          <Text style={styles.heroBikeName}>{selectedMotorcycle.manufacturer} {selectedMotorcycle.model}</Text>
          <View style={styles.heroMeta}>
            <Text style={styles.heroMetaText}>{selectedMotorcycle.year}</Text>
            <View style={styles.metaDivider} />
            <Text style={styles.heroMetaText}>{selectedMotorcycle.engineSize}</Text>
            <View style={styles.metaDivider} />
            <Text style={styles.heroMetaText}>{formatNumber(selectedMotorcycle.mileage)} KM</Text>
          </View>
        </View>
      </Pressable>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('home.nextMove')}</Text>
        <Text style={[styles.sectionHint, { color: colors.mutedForeground }]}>{formatNumber(motorcycles.length)} {motorcycles.length === 1 ? t('home.bike') : t('home.bikes')}</Text>
      </View>
      <View style={styles.actionsGrid}>
        <ActionButton icon="play" label={t('home.startRide')} accent onPress={() => router.push('/ride' as never)} />
        <ActionButton icon="tool" label={t('home.maintenance')} onPress={() => router.push({ pathname: '/maintenance/[bikeId]', params: { bikeId: selectedMotorcycle.id } } as never)} />
        <ActionButton icon="map-pin" label={t('home.openMap')} onPress={() => router.push('/map' as never)} />
        <ActionButton icon="message-circle" label={t('home.ask')} onPress={() => router.push('/ai' as never)} />
      </View>

      <Pressable
        testID="health-details"
        onPress={() => router.push({ pathname: '/health/[bikeId]', params: { bikeId: selectedMotorcycle.id } } as never)}
        style={({pressed}) => [styles.maintenanceCard, { backgroundColor: colors.card, borderColor: colors.border }, pressed && styles.pressed]}
      >
        <View style={[styles.cardHeader, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          <View style={[styles.iconCircle, { backgroundColor: healthSnapshot ? (healthSnapshot.overallScore !== null ? (healthSnapshot.overallScore >= 80 ? colors.success : healthSnapshot.overallScore >= 60 ? colors.warning : colors.destructive) : colors.secondary) : colors.secondary }]}>
            <Feather name="heart" size={17} color={healthSnapshot ? (healthSnapshot.overallScore !== null ? '#fff' : colors.secondaryForeground) : colors.secondaryForeground} />
          </View>
          <View style={[styles.flex, { alignItems: rtl ? 'flex-end' : 'flex-start' }]}>
            <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[styles.cardEyebrow, { color: colors.mutedForeground }]}>{t('health.kicker')}</Text>
              {healthCache?.stale && (
                <View style={{ backgroundColor: colors.secondary, paddingHorizontal: 4, paddingVertical: 2, borderRadius: 4 }}>
                  <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 9, color: colors.secondaryForeground, textTransform: 'uppercase' }}>{t('health.stale')}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>{healthSnapshot ? (healthSnapshot.overallScore !== null ? `${healthSnapshot.overallScore}/100` : t('health.insufficient')) : t('health.unavailable')}</Text>
          </View>
          <Text accessibilityRole="text" style={[styles.remaining, { color: colors.primary }]}>{t('home.details')}</Text>
        </View>
      </Pressable>

      <View style={[styles.maintenanceCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconCircle, { backgroundColor: colors.accent }]}>
            <Feather name="tool" size={17} color={colors.accentForeground} />
          </View>
          <View style={styles.flex}>
            <Text style={[styles.cardEyebrow, { color: colors.mutedForeground }]}>{t('home.upNext')}</Text>
             <Text style={[styles.cardTitle, { color: colors.foreground }]}>{scheduleAvailable ? nextMaintenance?.item.label : t('maintenance.scheduleUnavailable')}</Text>
          </View>
          <Text accessibilityRole="text" style={[styles.remaining, { color: statusColor }]}>{scheduleAvailable ? `${formatNumber(remaining)} KM` : '—'}</Text>
        </View>
        <View style={styles.maintenanceFooter}>
           <View><Text style={[styles.smallText, { color: colors.mutedForeground }]}>{t('maintenance.currentMileage', { mileage: formatNumber(overview?.currentMileage ?? selectedMotorcycle.mileage) })}</Text><Text style={[styles.smallText, { color: colors.mutedForeground }]}>{scheduleAvailable && nextMaintenance?.dueMileage !== undefined ? t('home.dueAt', { mileage: formatNumber(nextMaintenance.dueMileage) }) : t('maintenance.dueUnavailable')}</Text></View>
          <Pressable
            testID="maintenance-details"
            onPress={() => router.push({ pathname: '/maintenance/[bikeId]', params: { bikeId: selectedMotorcycle.id } } as never)}
            hitSlop={10}
          >
             <Text style={[styles.linkText, { color: colors.primary }]}>{t('home.details')}</Text>
          </Pressable>
        </View>
      </View>

      <View accessibilityRole="summary" accessibilityLiveRegion="polite" style={[styles.tipCard, { backgroundColor: colors.secondary }]}>
        <View style={styles.tipIcon}><Feather name={statusKey === 'OVERDUE' || statusKey === 'CONFLICTING_EVIDENCE' ? 'alert-circle' : 'check-circle'} size={19} color={statusKey === 'OVERDUE' || statusKey === 'CONFLICTING_EVIDENCE' ? colors.warning : colors.success} /></View>
        <View style={styles.flex}>
           <Text style={[styles.tipTitle, { color: colors.secondaryForeground }]}>{t(maintenanceStatusKey(statusKey))}</Text>
           <Text style={[styles.tipBody, { color: colors.mutedForeground }]}>{t('maintenance.homeStatusBody')}</Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  homeContent: { gap: 20 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kicker: { fontSize: 12, fontFamily: 'Inter_700Bold', letterSpacing: 2.3 },
  greeting: { fontSize: 22, fontFamily: 'Inter_600SemiBold', marginTop: 5, letterSpacing: -0.4 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: 'Inter_700Bold', fontSize: 12, letterSpacing: 0.5 },
  heroCard: { height: 312, borderRadius: 24, overflow: 'hidden', backgroundColor: '#23282b', position: 'relative' },
  heroImage: { width: '100%', height: '100%', position: 'absolute' },
  heroTop: { padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusPill: { borderRadius: 20, paddingHorizontal: 11, paddingVertical: 7, flexDirection: 'row', alignItems: 'center', gap: 7 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  heroBottom: { position: 'absolute', left: 20, right: 20, bottom: 18 },
  heroNickname: { color: '#ff624f', fontFamily: 'Inter_700Bold', fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase' },
  heroBikeName: { color: '#f6f4ef', fontFamily: 'Inter_700Bold', fontSize: 25, letterSpacing: -0.7, marginTop: 5 },
  heroMeta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  heroMetaText: { color: '#d7d4cc', fontFamily: 'Inter_500Medium', fontSize: 12 },
  metaDivider: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#7d817f' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 2 },
  sectionTitle: { fontFamily: 'Inter_700Bold', fontSize: 18, letterSpacing: -0.35 },
  sectionHint: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  actionButton: { width: '48%', minHeight: 64, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  actionLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  pressed: { opacity: 0.78, transform: [{ scale: 0.985 }] },
  maintenanceCard: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 16 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  iconCircle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  cardEyebrow: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 1.2 },
  cardTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15, marginTop: 4 },
  remaining: { fontFamily: 'Inter_700Bold', fontSize: 14 },
  maintenanceFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  smallText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  linkText: { fontFamily: 'Inter_700Bold', fontSize: 12 },
  tipCard: { padding: 15, borderRadius: 17, flexDirection: 'row', gap: 12, alignItems: 'center' },
  tipIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(135, 189, 141, 0.15)' },
  tipTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  tipBody: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 4 },
  loadingState: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  loadingTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 18 },
  emptyGarage: { minHeight: 180, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  emptyGarageTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 16, marginTop: 4 },
  emptyGarageBody: { fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center', lineHeight: 19, maxWidth: 300 },
});