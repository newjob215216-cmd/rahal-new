import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { PendingSavedRide } from '../../lib/activeRide.ts';
import type { RideViewState } from './ridePresentation.ts';
import { formatRideClock, recentSavedRides, rideControls } from './ridePresentation.ts';
import { useColors } from '../../hooks/useColors';

type Colors = ReturnType<typeof useColors>;
type Props = {
  colors: Colors; rtl: boolean; t: (key: string) => string;
  formatNumber: (value: number) => string;
  formatDate: (value: number, options?: Intl.DateTimeFormatOptions) => string;
  bike: string; state: RideViewState; elapsed: number; distanceKm: number;
  speed: number | null; gps: string; notice: string | null;
  records: PendingSavedRide[]; loadingRecords: boolean; recordsError: boolean;
  discardState: string; discardRemaining: number; saving: boolean;
  busy: boolean; retryTracking: boolean; canRetryTracking: boolean;
  completion: 'saved' | 'discarded' | null;
  onReset: () => void; onAction: (action: string) => void;
  onMap: () => void; onHistory: () => void; onDetail: (id: string) => void;
  onRetryRecords: () => void; onRetryTracking: () => void;
};

export function RideDashboard(p: Props) {
  const { colors: c, rtl, t } = p;
  const direction = { flexDirection: rtl ? 'row-reverse' as const : 'row' as const };
  const align = { textAlign: rtl ? 'right' as const : 'left' as const };
  const status = p.state === 'riding' ? t('ride.riding') : p.state === 'paused' ? t('ride.paused')
    : p.state === 'stopped' ? t('ride.stopped') : t('ride.idle');
  const actions = rideControls(p.state, p.discardState);
  const saved = recentSavedRides(p.records);
  return <>
    <View style={[s.header, direction]}>
      <View style={s.headerText}>
        <Text style={[s.eyebrow, { color: c.primary }, align]}>{t('ride.kicker')}</Text>
        <Text accessibilityRole="header" style={[s.title, { color: c.foreground }, align]}>{t('nav.ride')}</Text>
        <View style={[s.bikeLine, direction]}>
          <Feather name="disc" size={14} color={c.primary} />
          <Text numberOfLines={1} style={[s.bike, { color: c.mutedForeground }, align]}>{p.bike}</Text>
        </View>
        <Text style={[s.gps, { color: c.mutedForeground }, align]}>{p.gps}</Text>
      </View>
      <Pressable testID="ride-reset" accessibilityRole="button" accessibilityLabel={t('ride.refresh')}
        onPress={p.onReset} disabled={p.busy}
        style={({ pressed }) => [s.refresh, { backgroundColor: c.card, borderColor: c.border, opacity: pressed || p.busy ? .55 : 1 }]}>
        <Feather name="rotate-cw" size={19} color={c.foreground} />
      </Pressable>
    </View>

    <View style={[s.hero, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={[s.heroTop, direction]}>
        <View style={[s.stateBadge, { backgroundColor: p.state === 'riding' ? c.accent : c.secondary }, direction]}>
          <View style={[s.dot, { backgroundColor: p.state === 'riding' ? c.primary : c.mutedForeground }]} />
          <Text style={[s.stateText, { color: p.state === 'riding' ? c.accentForeground : c.secondaryForeground }]}>{status}</Text>
        </View>
        <Text style={[s.liveLabel, { color: c.mutedForeground }]}>{t('ride.current')}</Text>
      </View>
      <Text testID="ride-elapsed" adjustsFontSizeToFit numberOfLines={1} style={[s.clock, { color: c.foreground }]}>
        {formatRideClock(p.elapsed)}
      </Text>
      <Text style={[s.clockCaption, { color: c.mutedForeground }]}>{t('ride.duration')}</Text>
      <View style={[s.metricRow, { borderTopColor: c.border }, direction]}>
        <View style={s.metricBlock}>
          <Text testID="ride-distance" style={[s.metricValue, { color: c.foreground }]}>{p.formatNumber(Math.round(p.distanceKm * 100) / 100)}</Text>
          <Text style={[s.metricLabel, { color: c.mutedForeground }]}>{t('ride.distanceKm')}</Text>
        </View>
        <View style={[s.metricSeparator, { backgroundColor: c.border }]} />
        <View style={s.metricBlock}>
          <Text testID="ride-speed" style={[s.metricValue, { color: c.foreground }]}>{p.speed === null ? '--' : p.formatNumber(Math.round(p.speed))}</Text>
          <Text style={[s.metricLabel, { color: c.mutedForeground }]}>{t('ride.speedKmh')}</Text>
        </View>
      </View>
    </View>

    {p.notice ? <Text accessibilityRole="alert" style={[s.notice, { color: c.mutedForeground }]}>{p.notice}</Text> : null}
    {p.canRetryTracking ? <Pressable accessibilityRole="button" testID="ride-restart-tracking" onPress={p.onRetryTracking} disabled={p.retryTracking}
      style={[s.retryTracking, { backgroundColor: c.secondary }]}>
      <Feather name="navigation" size={16} color={c.primary} />
      <Text style={[s.retryText, { color: c.foreground }]}>{t('ride.restartTracking')}</Text>
    </Pressable> : null}

    <View style={[s.actions, direction]}>
      {actions.map((action) => {
        const primary = action === 'start' || action === 'resume' || action === 'save';
        const disabled = p.busy || (p.saving && action === 'save') ||
          (action === 'save' && p.discardState !== 'none');
        const label = action === 'undo'
          ? `${t('ride.undo')} · ${p.discardRemaining}s`
          : t(action === 'stop' ? 'ride.stop' : action === 'start' ? 'ride.start' : `ride.${action}`);
        const icon: keyof typeof Feather.glyphMap = action === 'pause' ? 'pause' : action === 'stop' ? 'square'
          : action === 'save' ? 'check' : action === 'discard' ? 'trash-2'
            : action === 'undo' ? 'rotate-ccw' : 'play';
        return <Pressable key={action} testID={`ride-${action}`} accessibilityRole="button" accessibilityLabel={label}
          disabled={disabled} onPress={() => p.onAction(action)}
          style={({ pressed }) => [s.action, { backgroundColor: primary ? c.primary : c.secondary, opacity: disabled ? .45 : pressed ? .75 : 1 }]}>
          <Feather name={icon} size={17} color={primary ? c.primaryForeground : c.secondaryForeground} />
          <Text numberOfLines={1} style={[s.actionLabel, { color: primary ? c.primaryForeground : c.secondaryForeground }]}>{label}</Text>
        </Pressable>;
      })}
    </View>
    {p.completion ? <View testID={`ride-${p.completion}-confirmation`} style={[s.confirmation, { backgroundColor: c.accent }]}>
      <Feather name={p.completion === 'saved' ? 'check-circle' : 'info'} size={18} color={c.accentForeground} />
      <Text style={[s.confirmText, { color: c.accentForeground }]}>{t(p.completion === 'saved' ? 'ride.savedLocalShort' : 'ride.discardedShort')}</Text>
    </View> : null}

    <Pressable testID="ride-open-map" accessibilityRole="link" accessibilityLabel={t('ride.openMap')} onPress={p.onMap}
      style={({ pressed }) => [s.location, { backgroundColor: c.secondary, opacity: pressed ? .7 : 1 }, direction]}>
      <View style={[s.locationIcon, { backgroundColor: c.card }]}><Feather name="navigation" size={19} color={c.primary} /></View>
      <View style={s.locationCopy}>
        <Text style={[s.locationTitle, { color: c.foreground }, align]}>{t('ride.liveLocation')}</Text>
        <Text style={[s.locationHint, { color: c.mutedForeground }, align]}>{t('ride.openMap')}</Text>
      </View>
      <Feather name={rtl ? 'arrow-left' : 'arrow-right'} size={18} color={c.foreground} />
    </Pressable>

    <View style={s.savedSection}>
      <View style={[s.sectionHeading, direction]}>
        <View>
          <Text style={[s.sectionKicker, { color: c.primary }, align]}>{t('ride.yourRoad')}</Text>
          <Text accessibilityRole="header" style={[s.sectionTitle, { color: c.foreground }, align]}>{t('ride.savedRides')}</Text>
        </View>
        <Pressable testID="ride-show-more" accessibilityRole="link" onPress={p.onHistory} hitSlop={8}
          style={[s.more, direction]}>
          <Text style={[s.moreText, { color: c.primary }]}>{t('ride.showMore')}</Text>
          <Feather name={rtl ? 'arrow-left' : 'arrow-right'} size={15} color={c.primary} />
        </Pressable>
      </View>
      {p.loadingRecords ? <View testID="ride-saved-loading" style={[s.empty, { backgroundColor: c.card, borderColor: c.border }]}>
        <View style={[s.skeleton, { backgroundColor: c.muted, width: '55%' }]} />
        <View style={[s.skeleton, { backgroundColor: c.muted, width: '75%' }]} />
      </View> : p.recordsError ? <View style={[s.empty, { backgroundColor: c.card, borderColor: c.border }]}>
        <Text style={[s.emptyText, { color: c.mutedForeground }]}>{t('ride.savedLoadError')}</Text>
        <Pressable testID="ride-retry-saved" accessibilityRole="button" onPress={p.onRetryRecords}>
          <Text style={[s.moreText, { color: c.primary }]}>{t('common.retry')}</Text>
        </Pressable>
      </View> : !saved.length ? <View style={[s.empty, { backgroundColor: c.card, borderColor: c.border }]}>
        <Feather name="map" size={22} color={c.primary} />
        <Text style={[s.emptyText, { color: c.foreground }]}>{t('ride.savedEmpty')}</Text>
        <Text style={[s.emptyHint, { color: c.mutedForeground }]}>{t('ride.savedEmptyHint')}</Text>
      </View> : saved.map((record) => <Pressable key={record.clientRideId} testID={`ride-recent-${record.clientRideId}`}
        accessibilityRole="button" accessibilityLabel={`${p.formatDate(record.ride.startedAt, { dateStyle: 'medium', timeStyle: 'short' })}, ${p.formatNumber(record.ride.distanceKm)} km`}
        onPress={() => p.onDetail(record.clientRideId)}
        style={({ pressed }) => [s.savedCard, { backgroundColor: c.card, borderColor: c.border, opacity: pressed ? .7 : 1 }, direction]}>
        <View style={s.savedMain}>
          <Text style={[s.savedDate, { color: c.foreground }, align]}>{p.formatDate(record.ride.startedAt, { dateStyle: 'medium', timeStyle: 'short' })}</Text>
          <Text style={[s.savedBike, { color: c.mutedForeground }, align]} numberOfLines={1}>{p.bike}</Text>
          <Text style={[s.sync, { color: record.syncStatus === 'synced' ? c.success : c.mutedForeground }, align]}>
            {t(record.syncStatus === 'synced' ? 'ride.syncedShort' : 'ride.savedLocalShort')}
          </Text>
        </View>
        <View style={s.savedNumbers}>
          <Text style={[s.savedDistance, { color: c.foreground }]}>{p.formatNumber(Math.round(record.ride.distanceKm * 100) / 100)} <Text style={s.unit}>km</Text></Text>
          <Text style={[s.savedDuration, { color: c.mutedForeground }]}>{formatRideClock(record.ride.durationSeconds)}</Text>
        </View>
      </Pressable>)}
    </View>
  </>;
}

const s = StyleSheet.create({
  header: { alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, paddingTop: 5 },
  headerText: { flex: 1 }, eyebrow: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 2.3 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 36, letterSpacing: -1.7, marginTop: 3 },
  bikeLine: { alignItems: 'center', gap: 7, marginTop: 7 }, bike: { fontFamily: 'Inter_600SemiBold', fontSize: 14, flexShrink: 1 },
  gps: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 5 },
  refresh: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  hero: { borderRadius: 25, borderWidth: 1, paddingTop: 20, paddingHorizontal: 22, paddingBottom: 0, overflow: 'hidden' },
  heroTop: { alignItems: 'center', justifyContent: 'space-between' },
  stateBadge: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 30, alignItems: 'center', gap: 7 },
  dot: { width: 7, height: 7, borderRadius: 4 }, stateText: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 1.2 },
  liveLabel: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 1.4 },
  clock: { fontFamily: 'Inter_700Bold', fontSize: 51, letterSpacing: -2.5, fontVariant: ['tabular-nums'], textAlign: 'center', marginTop: 31 },
  clockCaption: { fontFamily: 'Inter_600SemiBold', fontSize: 11, textAlign: 'center', marginTop: 4, marginBottom: 27 },
  metricRow: { borderTopWidth: 1, height: 101, alignItems: 'center' },
  metricBlock: { flex: 1, alignItems: 'center', gap: 5 }, metricSeparator: { height: 35, width: 1 },
  metricValue: { fontFamily: 'Inter_700Bold', fontSize: 27, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  metricLabel: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: .7 },
  notice: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 19, textAlign: 'center' },
  retryTracking: { flexDirection: 'row', minHeight: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 9 },
  retryText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  actions: { gap: 10 }, action: { flex: 1, minHeight: 58, borderRadius: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 7 },
  actionLabel: { fontFamily: 'Inter_700Bold', fontSize: 14, flexShrink: 1 },
  confirmation: { padding: 14, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  confirmText: { fontFamily: 'Inter_600SemiBold', fontSize: 13, flex: 1 },
  location: { minHeight: 76, borderRadius: 19, paddingHorizontal: 16, alignItems: 'center', gap: 12 },
  locationIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  locationCopy: { flex: 1, gap: 4 }, locationTitle: { fontFamily: 'Inter_700Bold', fontSize: 14 },
  locationHint: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  savedSection: { gap: 11, marginTop: 10 }, sectionHeading: { alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 5 },
  sectionKicker: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 2 }, sectionTitle: { fontFamily: 'Inter_700Bold', fontSize: 23, letterSpacing: -.7, marginTop: 5 },
  more: { alignItems: 'center', gap: 5, minHeight: 40 }, moreText: { fontFamily: 'Inter_700Bold', fontSize: 12 },
  savedCard: { borderWidth: 1, borderRadius: 18, padding: 16, justifyContent: 'space-between', gap: 8 },
  savedMain: { flex: 1, gap: 5 }, savedDate: { fontFamily: 'Inter_700Bold', fontSize: 14 },
  savedBike: { fontFamily: 'Inter_400Regular', fontSize: 12 }, sync: { fontFamily: 'Inter_600SemiBold', fontSize: 11, marginTop: 5 },
  savedNumbers: { alignItems: 'flex-end', justifyContent: 'center', gap: 5 },
  savedDistance: { fontFamily: 'Inter_700Bold', fontSize: 21, letterSpacing: -.6 }, unit: { fontSize: 12 },
  savedDuration: { fontFamily: 'Inter_500Medium', fontSize: 12, fontVariant: ['tabular-nums'] },
  empty: { borderWidth: 1, borderRadius: 18, padding: 20, gap: 11, alignItems: 'flex-start' },
  emptyText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 }, emptyHint: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  skeleton: { height: 15, borderRadius: 7 },
});