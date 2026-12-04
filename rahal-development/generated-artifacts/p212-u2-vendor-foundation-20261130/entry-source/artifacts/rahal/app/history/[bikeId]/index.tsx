import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, FlatList, ActivityIndicator, ScrollView, TextInput } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import { useHistory } from '@/context/HistoryContext';
import { useGarage } from '@/context/GarageContext';
import { Screen } from '@/components/Screen';
import { GetMotorcycleHistoryParams, HistoryEventTypesParameterItem, HistoryProvenanceParameter } from '@workspace/api-client-react';
import { historyFailureDetail } from '@/lib/historyFailure';

export default function HistoryIndexScreen() {
  const { bikeId } = useLocalSearchParams<{ bikeId: string }>();
  const colors = useColors();
  const { t, rtl, formatNumber, formatDate } = useLocalization();
  const { 
    summaryFor, 
    pagesFor, 
    loadFirstPage, 
    loadNextPage, 
    refreshSummary,
    isLoading,
    isOffline,
    outboxFor
  } = useHistory();
  const { motorcycles, isLoading: garageLoading } = useGarage();
  
  const motorcycle = motorcycles.find(m => m.id === bikeId);
  const summary = summaryFor(bikeId);
  const pages = pagesFor(bikeId);
  const outbox = outboxFor(bikeId);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [paginationError, setPaginationError] = useState(false);
  const visibleLoadError = loadError
    ? loadError === 'AUTHENTICATION_REQUIRED'
      ? t('auth.signInIntro')
      : `${t('history.loadFailed')}${loadError.startsWith('HTTP ') ? ` (${loadError.split(' · ')[0]})` : ''}`
    : null;
  
  const [activeFilters, setActiveFilters] = useState<GetMotorcycleHistoryParams>({});
  const [draftFilters, setDraftFilters] = useState<GetMotorcycleHistoryParams>({});

  useEffect(() => {
    let active = true;
    setLoadingInitial(true);
    setLoadError(null);
    if (garageLoading) return () => { active = false; };
    Promise.all([
      refreshSummary(bikeId),
      loadFirstPage(bikeId, activeFilters),
    ]).catch((error) => {
      if (active) setLoadError(historyFailureDetail(error));
    }).finally(() => {
      if (active) setLoadingInitial(false);
    });
    return () => { active = false; };
  }, [bikeId, activeFilters, garageLoading, loadFirstPage, refreshSummary]);

  const handleEndReached = () => {
    if (loadingMore || !pages.length) return;
    const lastPage = pages[pages.length - 1];
    if (!lastPage.nextCursor) return;
    
    setLoadingMore(true);
    setPaginationError(false);
    loadNextPage(bikeId).catch(() => setPaginationError(true)).finally(() => setLoadingMore(false));
  };

  const retryHistory = () => {
    setLoadError(null);
    setLoadingInitial(true);
    Promise.all([refreshSummary(bikeId), loadFirstPage(bikeId, activeFilters)])
      .catch((error) => setLoadError(historyFailureDetail(error)))
      .finally(() => setLoadingInitial(false));
  };

  if (garageLoading) {
    return <Screen scroll={false}>
      <View style={styles.empty} accessibilityRole="progressbar" accessibilityLabel={t('history.title')}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    </Screen>;
  }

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

  const allEvents = pages.flatMap(p => p.events);
  
  // Mix in outbox pending/conflict entries
  const outboxEvents = outbox.map(entry => {
    return {
      eventId: entry.operationId,
      eventType: entry.request.eventType,
      sourceType: 'manual',
      eventAt: entry.request.eventAt ?? null,
      mileage: entry.request.mileage ?? null,
      title: entry.request.title,
      summary: entry.request.description ?? null,
      provenance: 'OWNER_REPORTED',
      createdAt: entry.createdAt,
      details: {},
      _pendingState: entry.state
    };
  });

  const renderItem = ({ item }: { item: any }) => {
    const isPending = !!item._pendingState;
    
    return (
      <Pressable 
        style={[
          styles.eventCard, 
          { backgroundColor: colors.card, borderColor: colors.border },
          isPending && { opacity: 0.7 },
          rtl && { flexDirection: 'row-reverse' }
        ]}
        onPress={() => {
          if (!isPending) router.push(`/history/${bikeId}/event/${item.eventId}`);
        }}
      >
        <View style={[styles.eventHeader, rtl && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.eventTypeBadge, { backgroundColor: colors.secondary }]}>
            <Text style={[styles.eventTypeText, { color: colors.primary }]}>
              {t(`history.event.${item.eventType.toLowerCase()}`)}
            </Text>
          </View>
          <Text style={[styles.eventDate, { color: colors.mutedForeground }]}>
            {item.eventAt ? formatDate(new Date(item.eventAt)) : '—'}
          </Text>
        </View>
        
        <View style={rtl ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }}>
          <Text style={[styles.eventTitle, { color: colors.foreground }]}>{item.title}</Text>
          {item.mileage !== null && (
            <Text style={[styles.eventMileage, { color: colors.mutedForeground }]}>
              {formatNumber(item.mileage)} {t('maintenance.km')}
            </Text>
          )}
          {item._pendingState === 'conflict' && (
            <Text style={[styles.conflictText, { color: colors.destructive }]}>
              {t('maintenance.syncConflict')}
            </Text>
          )}
        </View>
      </Pressable>
    );
  };

  const hasActiveFilters = Object.keys(activeFilters).length > 0;

  return (
    <Screen scroll={false}>
      <View style={[styles.topLine, rtl && { flexDirection: 'row-reverse' }]}>
        <Text style={[styles.topTitle, { color: colors.foreground }]}>{t('history.title')}</Text>
        
        <View style={[styles.headerControls, rtl && { flexDirection: 'row-reverse' }]}>
          <Pressable 
            testID="filter-button"
            accessibilityLabel={t('history.toggleFilters')}
            onPress={() => setFiltersVisible(!filtersVisible)} 
            hitSlop={12}
            style={styles.headerButton}
          >
            <Feather name="filter" size={20} color={hasActiveFilters ? colors.primary : colors.foreground} />
          </Pressable>
          <Pressable 
            testID="add-button"
            accessibilityLabel={t('history.addAccessibility')}
            disabled={!!loadError && !pages.length && !outbox.length}
            onPress={() => router.push(`/history/${bikeId}/add`)} 
            hitSlop={12}
            style={styles.headerButton}
          >
            <Feather name="plus" size={21} color={!!loadError && !pages.length && !outbox.length ? colors.mutedForeground : colors.foreground} />
          </Pressable>
        </View>
      </View>

      {filtersVisible && (
        <View style={[styles.filterPanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.filterLabel, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{t('history.filters.title')}</Text>
          
          <ScrollView style={{ maxHeight: 250 }} showsVerticalScrollIndicator={false}>
            <View style={{ gap: 12 }}>
              <TextInput
                style={[styles.input, { color: colors.foreground, borderColor: colors.border, textAlign: rtl ? 'right' : 'left' }]}
                placeholder={t('history.filters.dateFrom')}
                placeholderTextColor={colors.mutedForeground}
                value={draftFilters.dateFrom || ''}
                onChangeText={v => setDraftFilters(prev => ({ ...prev, dateFrom: v || undefined }))}
              />
              <TextInput
                style={[styles.input, { color: colors.foreground, borderColor: colors.border, textAlign: rtl ? 'right' : 'left' }]}
                placeholder={t('history.filters.dateTo')}
                placeholderTextColor={colors.mutedForeground}
                value={draftFilters.dateTo || ''}
                onChangeText={v => setDraftFilters(prev => ({ ...prev, dateTo: v || undefined }))}
              />
              <TextInput
                style={[styles.input, { color: colors.foreground, borderColor: colors.border, textAlign: rtl ? 'right' : 'left' }]}
                placeholder={t('history.filters.minMileage')}
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
                value={draftFilters.minMileage ? String(draftFilters.minMileage) : ''}
                onChangeText={v => setDraftFilters(prev => ({ ...prev, minMileage: v ? Number(v) : undefined }))}
              />
              <TextInput
                style={[styles.input, { color: colors.foreground, borderColor: colors.border, textAlign: rtl ? 'right' : 'left' }]}
                placeholder={t('history.filters.maxMileage')}
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
                value={draftFilters.maxMileage ? String(draftFilters.maxMileage) : ''}
                onChangeText={v => setDraftFilters(prev => ({ ...prev, maxMileage: v ? Number(v) : undefined }))}
              />
              
              <Text style={[styles.filterSubLabel, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{t('history.category')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.filterScroll, rtl && { flexDirection: 'row-reverse' }]}>
                {Object.values(HistoryEventTypesParameterItem).map(type => {
                  const isActive = draftFilters.eventType?.includes(type);
                  return (
                    <Pressable
                      key={type}
                      style={[styles.filterChip, { 
                        backgroundColor: isActive ? colors.primary : 'transparent',
                        borderColor: isActive ? colors.primary : colors.border
                      }]}
                      onPress={() => {
                        const current = draftFilters.eventType || [];
                        const next = isActive ? current.filter(t => t !== type) : [...current, type];
                        setDraftFilters(prev => ({ ...prev, eventType: next.length ? next : undefined }));
                      }}
                    >
                      <Text style={[styles.filterChipText, { color: isActive ? colors.primaryForeground : colors.foreground }]}>
                        {t(`history.event.${type.toLowerCase()}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={[styles.filterSubLabel, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{t('history.detail.provenance')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.filterScroll, rtl && { flexDirection: 'row-reverse' }]}>
                {Object.values(HistoryProvenanceParameter).map(prov => {
                  const isActive = draftFilters.provenance === prov;
                  return (
                    <Pressable
                      key={prov}
                      style={[styles.filterChip, { 
                        backgroundColor: isActive ? colors.primary : 'transparent',
                        borderColor: isActive ? colors.primary : colors.border
                      }]}
                      onPress={() => setDraftFilters(prev => ({ ...prev, provenance: isActive ? undefined : prov }))}
                    >
                      <Text style={[styles.filterChipText, { color: isActive ? colors.primaryForeground : colors.foreground }]}>
                        {t(`history.provenance.${prov.toLowerCase()}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </ScrollView>

          <View style={[styles.filterActions, rtl && { flexDirection: 'row-reverse' }]}>
            <Pressable 
              style={[styles.filterActionBtn, { borderColor: colors.border }]} 
              onPress={() => {
                setDraftFilters({});
                setActiveFilters({});
                setFiltersVisible(false);
              }}
            >
              <Text style={[styles.filterActionText, { color: colors.foreground }]}>{t('history.filters.clear')}</Text>
            </Pressable>
            <Pressable 
              style={[styles.filterActionBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]} 
              onPress={() => {
                setActiveFilters(draftFilters);
                setFiltersVisible(false);
              }}
            >
              <Text style={[styles.filterActionText, { color: colors.primaryForeground }]}>{t('history.filters.apply')}</Text>
            </Pressable>
          </View>
        </View>
      )}

      {summary && !filtersVisible && (
        <View style={[styles.summaryCard, { backgroundColor: colors.accent, borderColor: colors.border }, rtl && { alignItems: 'flex-end' }]}>
          <Text style={[styles.summaryTitle, { color: colors.accentForeground }]}>{t('history.summary')}</Text>
          <Text style={[styles.summaryText, { color: colors.accentForeground }]}>
            {t('history.totalEvents').replace('{count}', String(summary.totalEvents))}
          </Text>
        </View>
      )}

      {isOffline && (
        <View style={[styles.offlineBanner, { backgroundColor: colors.warning }]}>
          <Text style={[styles.offlineText, { color: colors.foreground }]}>{t('history.offlineCached')}</Text>
        </View>
      )}
      {loadError && (allEvents.length > 0 || outboxEvents.length > 0) ? (
        <View style={[styles.errorState, { marginTop: 0 }]} accessibilityRole="alert">
          <Text style={[styles.errorDetail, { color: colors.mutedForeground }]}>{visibleLoadError}</Text>
          <Pressable testID="history-retry" onPress={retryHistory}>
            <Text style={[styles.link, { color: colors.primary }]}>{t('common.retry')}</Text>
          </Pressable>
        </View>
      ) : null}

      {loadingInitial ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : loadError && !allEvents.length && !outboxEvents.length ? (
        <View style={styles.errorState}>
          <Feather name="alert-circle" size={28} color={colors.destructive} />
           <Text style={[styles.emptyText, { color: colors.foreground }]}>{t('history.unavailable')}</Text>
          <Text style={[styles.errorDetail, { color: colors.mutedForeground }]}>{t('error.message')}</Text>
          <Pressable testID="history-retry" onPress={retryHistory}>
            <Text style={[styles.link, { color: colors.primary }]}>{t('common.retry')}</Text>
          </Pressable>
           {visibleLoadError ? <Text accessibilityRole="alert" style={[styles.errorDetail, { color: colors.mutedForeground }]}>{visibleLoadError}</Text> : null}
        </View>
      ) : (
        <FlatList
          data={[...outboxEvents, ...allEvents]}
          keyExtractor={(item) => item.eventId}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>{t('history.noEvents')}</Text>
            </View>
          }
          ListFooterComponent={loadingMore ? <ActivityIndicator size="small" color={colors.primary} /> : null}
        />
      )}
      {paginationError && (
        <Pressable testID="history-pagination-retry" onPress={handleEndReached}>
          <Text style={[styles.link, { color: colors.primary }]}>{t('common.retry')}</Text>
        </Pressable>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 16 },
  topLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  headerControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 24 },
  link: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  summaryCard: { padding: 16, borderRadius: 16, borderWidth: 1, gap: 8, marginBottom: 8 },
  summaryTitle: { fontFamily: 'Inter_700Bold', fontSize: 16 },
  summaryText: { fontFamily: 'Inter_500Medium', fontSize: 14 },
  offlineBanner: { padding: 12, borderRadius: 8, marginBottom: 8 },
  offlineText: { fontFamily: 'Inter_500Medium', fontSize: 12, textAlign: 'center' },
  listContent: { gap: 12, paddingBottom: 24 },
  eventCard: { padding: 16, borderRadius: 16, borderWidth: 1, gap: 8, flexDirection: 'column' },
  eventHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eventTypeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  eventTypeText: { fontFamily: 'Inter_600SemiBold', fontSize: 11, textTransform: 'uppercase' },
  eventDate: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  eventTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 16, marginTop: 4 },
  eventMileage: { fontFamily: 'Inter_500Medium', fontSize: 14 },
  conflictText: { fontFamily: 'Inter_600SemiBold', fontSize: 12, marginTop: 4 },
  emptyState: { alignItems: 'center', marginTop: 40 },
  emptyText: { fontFamily: 'Inter_400Regular', fontSize: 14 },
  errorState: { alignItems: 'center', marginTop: 40, gap: 10 },
  errorDetail: { fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center' },
  filterPanel: { padding: 16, borderRadius: 16, borderWidth: 1, gap: 16, marginBottom: 8 },
  filterLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  filterSubLabel: { fontFamily: 'Inter_500Medium', fontSize: 12, marginTop: 4 },
  input: { height: 44, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, fontFamily: 'Inter_400Regular' },
  filterScroll: { gap: 8 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1 },
  filterChipText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  filterActions: { flexDirection: 'row', gap: 12, paddingTop: 8 },
  filterActionBtn: { flex: 1, height: 44, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  filterActionText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
});
