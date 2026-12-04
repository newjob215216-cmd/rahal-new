import { Feather, Ionicons } from '@expo/vector-icons';
import { useAuth } from '@clerk/expo';
import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useGarage, Motorcycle } from '@/context/GarageContext';
import { useColors } from '@/hooks/useColors';
import { Screen } from '@/components/Screen';
import { useLocalization } from '@/localization';
import { MotorcycleImage } from '@/lib/motorcycleImage';
import { GuestDataBanner } from '@/components/guest/GuestDataBanner';

function MotorcycleCard({ motorcycle, isSelected, onSelect }: { motorcycle: Motorcycle; isSelected: boolean; onSelect: () => void }) {
  const colors = useColors();
  const { t, rtl, formatNumber } = useLocalization();

  return (
    <Pressable
      testID={`garage-bike-${motorcycle.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${motorcycle.nickname ? `${motorcycle.nickname}, ` : ''}${motorcycle.manufacturer} ${motorcycle.model}, ${t('garage.openProfile')}`}
      accessibilityState={{ selected: isSelected }}
      onPress={onSelect}
      style={({ pressed }) => [
        styles.bikeCard,
        { backgroundColor: colors.card, borderColor: isSelected ? colors.primary : colors.border },
        pressed && styles.pressed,
      ]}
    >
      <MotorcycleImage motorcycle={motorcycle} metadata={motorcycle.motorcycleImageMetadata} style={styles.bikeThumb} />
       <View style={[styles.bikeCopy, { direction: rtl ? 'rtl' : 'ltr' }]}>
        <View style={styles.cardLine}>
          {motorcycle.nickname ? <Text style={[styles.bikeNickname, { color: colors.primary }]}>{motorcycle.nickname}</Text> : null}
          {isSelected ? <View style={[styles.selectedTag, { backgroundColor: colors.accent }]}><Text style={[styles.selectedTagText, { color: colors.accentForeground }]}>{t('garage.selected')}</Text></View> : null}
        </View>
          <View style={styles.nameLine}><Text numberOfLines={2} style={[styles.bikeName, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{motorcycle.manufacturer} {motorcycle.model}</Text>{motorcycle.manufacturerMetadata ? <Text accessibilityLabel={`${motorcycle.manufacturerMetadata.countryName} ${t('addBike.manufacturer')}`} style={styles.flag}>{motorcycle.manufacturerMetadata.flag}</Text> : null}</View>
         <Text style={[styles.bikeMeta, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{motorcycle.year} · {formatNumber(motorcycle.mileage)} KM · {motorcycle.engineSize}</Text>
      </View>
      <Ionicons name={rtl ? "chevron-back" : "chevron-forward"} size={18} color={colors.mutedForeground} />
    </Pressable>
  );
}

export default function GarageScreen() {
  return <AuthenticatedGarageScreen />;
}

function AuthenticatedGarageScreen() {
  const colors = useColors();
  const { t, rtl } = useLocalization();
  const { motorcycles, selectedId, selectMotorcycle, syncError, isLoading, refreshHistory } = useGarage();
  const [selectionError, setSelectionError] = useState<string | null>(null);
  return (
    <Screen contentContainerStyle={styles.content}>
      <GuestDataBanner />
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.kicker, { color: colors.primary }]}>{t('garage.kicker')} · {motorcycles.length}</Text>
          <Text style={[styles.title, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{t('garage.title')}</Text>
        </View>
        <Pressable
          testID="add-bike"
          accessibilityRole="button"
          accessibilityLabel={t('addBike.title')}
          onPress={() => router.push('/add-bike' as never)}
          style={({ pressed }) => [styles.addButton, { backgroundColor: colors.primary }, pressed && styles.pressed]}
        >
          <Feather name="plus" size={21} color={colors.primaryForeground} />
        </Pressable>
      </View>
      {syncError && motorcycles.length > 0 ? (
        <View style={styles.syncErrorRow}>
          <Text testID="garage-sync-error" accessibilityRole="alert" style={[styles.syncErrorText, { color: colors.warning }]}>{t('garage.syncError')}</Text>
          <Pressable testID="garage-sync-retry" accessibilityRole="button" accessibilityLabel={t('common.retry')} onPress={refreshHistory}>
            <Text style={[styles.linkText, { color: colors.primary }]}>{t('common.retry')}</Text>
          </Pressable>
        </View>
      ) : null}
      {selectionError ? <Text testID="garage-selection-error" accessibilityRole="alert" style={{ color: colors.warning }}>{selectionError}</Text> : null}
       <Text style={[styles.subtitle, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{t('garage.subtitle')}</Text>
      <FlatList
        data={motorcycles}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <MotorcycleCard
            motorcycle={item}
            isSelected={item.id === selectedId}
            onSelect={() => {
              // Selection is persisted before entering the profile. Navigating
              // first races the account-scoped write and can leave the profile
              // showing a stale active motorcycle after a rapid tap.
              setSelectionError(null);
              void selectMotorcycle(item.id).then(() => {
                router.push({ pathname: '/bike/[id]', params: { id: item.id } } as never);
              }).catch((error: unknown) => {
                // Keep the error out of the rider-facing UI; server messages can contain internal details.
                void error;
                setSelectionError(t('garage.syncError'));
              });
            }}
          />
        )}
        ListEmptyComponent={
          isLoading ? (
            <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <ActivityIndicator color={colors.primary} />
              <Text style={{ color: colors.mutedForeground, marginTop: 8 }}>{t('common.loading')}</Text>
            </View>
          ) : syncError ? (
            <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text testID="garage-sync-error" accessibilityRole="alert" style={{ color: colors.warning, textAlign: 'center' }}>{t('garage.syncError')}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('common.retry')} onPress={refreshHistory} style={[styles.emptyCta, { backgroundColor: colors.primary }]}>
                <Text style={[styles.emptyCtaText, { color: colors.primaryForeground }]}>{t('common.retry')}</Text>
              </Pressable>
            </View>
          ) : (
            <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="inbox" size={24} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{t('garage.empty')}</Text>
              <Text style={[styles.emptyBody, { color: colors.mutedForeground }]}>{t('garage.emptyBody')}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('addBike.title')} onPress={() => router.push('/add-bike' as never)} style={[styles.emptyCta, { backgroundColor: colors.primary }]}>
                <Text style={[styles.emptyCtaText, { color: colors.primaryForeground }]}>{t('addBike.title')}</Text>
              </Pressable>
            </View>
          )
        }
      />
      <View style={[styles.garageNote, { backgroundColor: colors.secondary }]}>
        <Feather name="shield" size={17} color={colors.primary} />
         <Text style={[styles.noteText, { color: colors.secondaryForeground }]}>{t('garage.localNote')}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { fontFamily: 'Inter_700Bold', fontSize: 11, letterSpacing: 1.8 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 25, letterSpacing: -0.7, marginTop: 6, maxWidth: 270 },
  subtitle: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, marginBottom: 8, maxWidth: 330 },
  addButton: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  list: { gap: 12 },
  bikeCard: { minHeight: 130, borderRadius: 18, borderWidth: 1, padding: 9, flexDirection: 'row', alignItems: 'center', gap: 12 },
  bikeThumb: { width: 112, height: 110, borderRadius: 13, backgroundColor: '#23282b' },
  guestBikeIcon: { alignItems: 'center', justifyContent: 'center' },
  bikeCopy: { flex: 1, minWidth: 0, gap: 4 },
  cardLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bikeNickname: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 1.1, textTransform: 'uppercase' },
  selectedTag: { borderRadius: 5, paddingHorizontal: 5, paddingVertical: 3 },
  selectedTagText: { fontFamily: 'Inter_700Bold', fontSize: 8, letterSpacing: 0.7 },
  bikeName: { flex: 1, minWidth: 0, fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 18 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  flag: { fontSize: 16 },
  bikeMeta: { fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 16 },
  pressed: { opacity: 0.78, transform: [{ scale: 0.985 }] },
  empty: { minHeight: 180, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  emptyTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 16, marginTop: 4 },
  emptyBody: { fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center', lineHeight: 19 },
  emptyCta: { marginTop: 12, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
  emptyCtaText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  garageNote: { padding: 14, borderRadius: 16, flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 4 },
  noteText: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 17 },
  syncErrorRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  syncErrorText: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18 },
  linkText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
});