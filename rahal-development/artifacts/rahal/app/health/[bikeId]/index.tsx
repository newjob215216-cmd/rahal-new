import { Feather, Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Screen } from '@/components/Screen';
import { useGarage } from '@/context/GarageContext';
import { useHealth } from '@/context/HealthContext';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import type { HealthSnapshot, HealthCategory } from '@workspace/api-client-react';
import { shouldRefreshHealth, mapHealthStatusToSemantic, getFactorLabelKey, getDisplayScore } from '@/lib/healthPhase9';

function CircularProgress({ score, color, size = 120, strokeWidth = 10 }: { score: number; color: string; size?: number; strokeWidth?: number }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (score / 100) * circumference;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(0,0,0,0.1)" strokeWidth={strokeWidth} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={[{ fontFamily: 'Inter_700Bold', fontSize: 32, letterSpacing: -1 }, { color }]}>{score}</Text>
      </View>
    </View>
  );
}

function getFactorLabel(code: string, t: any) {
  const key = getFactorLabelKey(code);
  const translation = t(key);
  return translation === key || !translation ? t('health.code.UNKNOWN_FACTOR') : translation;
}

export default function HealthScreen() {
  const { bikeId } = useLocalSearchParams<{ bikeId: string }>();
  const colors = useColors();
  const { t, rtl, formatDate, formatPercent } = useLocalization();
  const { motorcycles } = useGarage();
  const { snapshotFor, recalculateHealth, refreshSnapshot, loadHistory, isLoading, isOffline, lastError, presentationIdentity, releaseResource } = useHealth();
  const [recalculation, setRecalculation] = useState<string | null>(null);
  const [historyState, setHistory] = useState<{ key: string; snapshot: HealthSnapshot; rows: HealthSnapshot[] } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const motorcycle = motorcycles.find(m => m.id === bikeId);
  const healthCache = snapshotFor(bikeId);
  const snapshot = healthCache?.snapshot;
  const displayScore = snapshot ? getDisplayScore(snapshot.overallStatus, snapshot.overallScore) : null;
  const isStale = healthCache?.stale ?? false;
  const screenKey = `${presentationIdentity}/${bikeId}`;
  const screen = useRef({ key: screenKey, generation: 0 });
  if (screen.current.key !== screenKey) screen.current = { key: screenKey, generation: screen.current.generation + 1 };
  const screenGeneration = screen.current.generation;
  const visitKey = `${screenKey}/${screenGeneration}`;
  const recalculating = recalculation === visitKey;
  const history = historyState?.key === visitKey && historyState.snapshot === snapshot ? historyState.rows : [];
  const attempted = useRef<string | null>(null);
  useEffect(() => {
    return () => { attempted.current = null; releaseResource(bikeId); };
  }, [screenKey]);

  useEffect(() => {
    let active = true;
    // Evaluate existing initial-load eligibility once per visit. Later cache
    // invalidation/failure is not permission to dispatch another calculation.
    if (bikeId && !isLoading && attempted.current !== visitKey) {
      attempted.current = visitKey;
      if (shouldRefreshHealth(healthCache)) refreshSnapshot(bikeId).catch((error) => {
        if (active && screen.current.generation === screenGeneration) setLoadError(error instanceof Error ? error.message : 'health-unavailable');
      });
    }
    return () => { active = false; };
  }, [screenKey, healthCache, isLoading, refreshSnapshot]);

  useEffect(() => {
    let active = true;
    if (bikeId && snapshot) {
      setLoadError(null);
      loadHistory(bikeId).then(rows => {
        if (active && screen.current.generation === screenGeneration) setHistory({ key: visitKey, snapshot, rows });
      }).catch((error) => {
        if (active && screen.current.generation === screenGeneration) setLoadError(error instanceof Error ? error.message : 'health-history-unavailable');
      });
    }
    return () => { active = false; };
  }, [screenKey, snapshot, loadHistory]);

  if (!motorcycle) {
    return (
      <Screen scroll={false}>
        <View style={styles.empty}>
          <Text style={[styles.title, { color: colors.foreground }]}>{t('bike.notFound')}</Text>
          <Pressable onPress={() => router.back()}>
            <Text style={[styles.link, { color: colors.primary }]}>{t('bike.back')}</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  const handleRecalculate = async () => {
    setRecalculation(visitKey);
    try {
      await recalculateHealth(bikeId);
    } finally {
      if (screen.current.generation === screenGeneration) setRecalculation(null);
    }
  };

  const getStatusColor = (status: string | undefined) => colors[mapHealthStatusToSemantic(status)];

  const statusColor = getStatusColor(snapshot?.overallStatus);

  return (
    <Screen contentContainerStyle={styles.content}>
      <View style={[styles.topLine, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <Pressable testID="back-health" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={23} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.foreground }]}>{t('health.title')}</Text>
        <View style={{ width: 23 }} />
      </View>

      <Text style={[styles.disclaimer, { color: colors.mutedForeground }]}>
        {t('health.disclaimer')}
      </Text>

      {(!snapshot || displayScore === null) ? (
        <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="alert-circle" size={32} color={isOffline ? colors.mutedForeground : colors.warning} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{isOffline ? t('health.offline') : t('health.insufficient')}</Text>
          <Text style={[styles.emptyBody, { color: colors.mutedForeground }]}>{t('health.insufficientBody')}</Text>
          {lastError && !snapshot && (
            <>
              <Text style={[styles.emptyBody, { color: colors.destructive }]}>{t('health.unavailable')}</Text>
              <Pressable testID="health-retry" onPress={() => refreshSnapshot(bikeId).catch((error) => {
                if (screen.current.generation === screenGeneration) setLoadError(error instanceof Error ? error.message : 'health-unavailable');
              })}>
                <Text style={[styles.link, { color: colors.primary }]}>{t('common.retry')}</Text>
              </Pressable>
            </>
          )}
        </View>
      ) : (
        <>
          <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.heroTop, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <CircularProgress score={displayScore} color={statusColor} />
              <View style={[styles.heroDetails, { alignItems: rtl ? 'flex-end' : 'flex-start' }]}>
                <Text style={[styles.kicker, { color: colors.mutedForeground }]}>{t('health.score')}</Text>
                <Text style={[styles.statusText, { color: statusColor }]}>{t(`health.status.${snapshot.overallStatus}`)}</Text>
                
                <View style={[styles.metricsRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                  <View style={[styles.metric, { alignItems: rtl ? 'flex-end' : 'flex-start' }]}>
                    <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>{t('health.confidence')}</Text>
                    <Text style={[styles.metricValue, { color: colors.foreground }]}>{formatPercent(snapshot.confidence)}</Text>
                  </View>
                  <View style={[styles.metric, { alignItems: rtl ? 'flex-end' : 'flex-start' }]}>
                    <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>{t('health.coverage')}</Text>
                    <Text style={[styles.metricValue, { color: colors.foreground }]}>{formatPercent(snapshot.evidenceCoverage)}</Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={[styles.heroFooter, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <View style={[styles.footerBlock, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                {isStale && (
                  <View style={[styles.stalePill, { backgroundColor: colors.secondary }]}>
                    <Text style={[styles.staleText, { color: colors.secondaryForeground }]}>{isOffline ? t('health.offline') : t('health.cached')}</Text>
                  </View>
                )}
                <Text style={[styles.footerText, { color: colors.mutedForeground }]}>
                  {t('health.lastCalculated')}: {formatDate(new Date(snapshot.calculatedAt), { dateStyle: 'short', timeStyle: 'short' })}
                </Text>
              </View>
              <Text style={[styles.footerText, { color: colors.mutedForeground }]}>{t('health.version')}: {snapshot.calculationVersion}</Text>
            </View>
          </View>

          {(snapshot.warnings.length > 0 || snapshot.missingEvidence.length > 0) && (
            <View style={[styles.warningsCard, { backgroundColor: colors.destructive + '15', borderColor: colors.destructive + '30' }]}>
              {snapshot.warnings.length > 0 && (
                <View style={[styles.warningSection, { alignItems: rtl ? 'flex-end' : 'flex-start' }]}>
                  <Text style={[styles.warningSectionTitle, { color: colors.destructive }]}>{t('health.warnings')}</Text>
                  {snapshot.warnings.map((w, i) => <Text key={i} style={[styles.warningText, { color: colors.destructive, textAlign: rtl ? 'right' : 'left' }]}>• {getFactorLabel(w, t)}</Text>)}
                </View>
              )}
              {snapshot.missingEvidence.length > 0 && (
                <View style={[styles.warningSection, { alignItems: rtl ? 'flex-end' : 'flex-start' }, snapshot.warnings.length > 0 && { marginTop: 12 }]}>
                  <Text style={[styles.warningSectionTitle, { color: colors.warning }]}>{t('health.missingEvidence')}</Text>
                  {snapshot.missingEvidence.map((m, i) => <Text key={i} style={[styles.warningText, { color: colors.warning, textAlign: rtl ? 'right' : 'left' }]}>• {getFactorLabel(m, t)}</Text>)}
                </View>
              )}
            </View>
          )}

          <Text style={[styles.sectionTitle, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{t('health.categories')}</Text>
          <View style={styles.categoriesList}>
            {snapshot.categories.map((cat: HealthCategory) => (
              <View key={cat.id} style={[styles.catCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.catHeader, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                  <Text style={[styles.catTitle, { color: colors.foreground }]}>{t(`health.cat.${cat.id}`)}</Text>
                  {getDisplayScore(cat.status, cat.score) !== null ? (
                    <Text style={[styles.catScore, { color: getStatusColor(cat.status) }]}>{cat.score}</Text>
                  ) : (
                    <Text style={[styles.catScore, { color: colors.mutedForeground }]}>—</Text>
                  )}
                </View>
                <Text style={[styles.catStatus, { color: getStatusColor(cat.status), textAlign: rtl ? 'right' : 'left' }]}>{getDisplayScore(cat.status, cat.score) !== null ? t(`health.status.${cat.status}`) : t('health.insufficient')}</Text>
                <View style={[styles.catMetrics, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                  <Text style={[styles.catMetric, { color: colors.mutedForeground }]}>{t('health.cov')}: {formatPercent(cat.evidenceCoverage)}</Text>
                  <Text style={[styles.catMetric, { color: colors.mutedForeground }]}>{t('health.conf')}: {formatPercent(cat.confidence)}</Text>
                </View>
              </View>
            ))}
          </View>

          {history.length > 1 && (
            <>
              <Text style={[styles.sectionTitle, { color: colors.foreground, marginTop: 12, textAlign: rtl ? 'right' : 'left' }]}>{t('health.trend')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                {history.map((h, i) => (
                  <View key={i} style={[styles.historyItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={[styles.historyDate, { color: colors.mutedForeground }]}>{formatDate(new Date(h.calculatedAt), { dateStyle: 'short' })}</Text>
                    <Text style={[styles.historyScore, { color: h.overallScore !== null ? getStatusColor(h.overallStatus) : colors.mutedForeground }]}>
                      {h.overallScore !== null ? h.overallScore : '—'}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </>
          )}
        </>
      )}

      <Pressable 
        testID="recalculate-health" 
        onPress={handleRecalculate}
        disabled={recalculating || (!!lastError && !snapshot)}
        style={[styles.recalcButton, { backgroundColor: colors.primary, opacity: recalculating ? 0.7 : 1 }]}
      >
        {recalculating ? (
          <ActivityIndicator color={colors.primaryForeground} />
        ) : (
          <Text style={[styles.recalcText, { color: colors.primaryForeground }]}>{t('health.recalculate')}</Text>
        )}
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  topLine: { alignItems: 'center', justifyContent: 'space-between', minHeight: 28 },
  topTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
  disclaimer: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 18, textAlign: 'center', paddingHorizontal: 12 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 24 },
  link: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  
  emptyState: { borderWidth: 1, borderRadius: 16, padding: 24, alignItems: 'center', gap: 12 },
  emptyTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 18 },
  emptyBody: { fontFamily: 'Inter_400Regular', fontSize: 14, textAlign: 'center' },
  
  heroCard: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 16 },
  heroTop: { alignItems: 'center', gap: 24 },
  heroDetails: { flex: 1, gap: 4 },
  kicker: { fontFamily: 'Inter_700Bold', fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase' },
  statusText: { fontFamily: 'Inter_700Bold', fontSize: 22, letterSpacing: -0.5 },
  metricsRow: { gap: 16, marginTop: 8 },
  metric: { gap: 2 },
  metricLabel: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  metricValue: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  
  heroFooter: { justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.05)', paddingTop: 12, marginTop: 4 },
  footerBlock: { alignItems: 'center', gap: 8 },
  stalePill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  staleText: { fontFamily: 'Inter_700Bold', fontSize: 10, textTransform: 'uppercase' },
  footerText: { fontFamily: 'Inter_400Regular', fontSize: 11 },
  
  warningsCard: { borderWidth: 1, borderRadius: 16, padding: 16 },
  warningSection: { gap: 6 },
  warningSectionTitle: { fontFamily: 'Inter_700Bold', fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.5 },
  warningText: { fontFamily: 'Inter_500Medium', fontSize: 13, lineHeight: 18 },
  
  sectionTitle: { fontFamily: 'Inter_700Bold', fontSize: 18, marginTop: 8 },
  categoriesList: { gap: 10 },
  catCard: { borderWidth: 1, borderRadius: 16, padding: 14 },
  catHeader: { justifyContent: 'space-between', alignItems: 'center' },
  catTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  catScore: { fontFamily: 'Inter_700Bold', fontSize: 18 },
  catStatus: { fontFamily: 'Inter_500Medium', fontSize: 13, marginTop: 2 },
  catMetrics: { gap: 12, marginTop: 8 },
  catMetric: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  
  historyItem: { borderWidth: 1, borderRadius: 12, padding: 12, minWidth: 90, alignItems: 'center', gap: 6 },
  historyDate: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  historyScore: { fontFamily: 'Inter_700Bold', fontSize: 18 },
  
  recalcButton: { minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  recalcText: { fontFamily: 'Inter_700Bold', fontSize: 15 },
});
