import { Feather, Ionicons } from '@expo/vector-icons';
import { useCreateMotorcycleTransferCredential, useListMotorcycleTransferCredentials, useRevokeMotorcycleTransferCredential } from '@workspace/api-client-react';
import { useAuth } from '@clerk/expo';
import React, { useState } from 'react';
import { Alert, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/Screen';
import { useGarage } from '@/context/GarageContext';
import { useMaintenance } from '@/context/MaintenanceContext';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import { MotorcycleImage } from '@/lib/motorcycleImage';
import { useCapabilities, useCapabilityRouter } from '@/hooks/useCapabilities';

export default function BikeDetailScreen() {
  const router = useCapabilityRouter();
  const { canSaveMotorcycle } = useCapabilities();
  const colors = useColors();
  const { t, rtl, formatNumber, language } = useLocalization();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { motorcycles, selectedId, selectMotorcycle, deleteMotorcycle, refreshHistory } = useGarage();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const { overviewFor, isLoading: maintenanceLoading } = useMaintenance();
  const motorcycle = motorcycles.find((bike) => bike.id === id);
  const sections = [
    { icon: 'heart', label: t('health.title'), detail: t('health.detail'), route: 'health' },
    { icon: 'tool', label: t('bike.maintenance'), detail: t('bike.maintenanceDetail'), route: 'maintenance' },
    { icon: 'activity', label: t('bike.rideHistory'), detail: t('bike.rideDetail'), route: 'rides' },
    { icon: 'archive', label: t('bike.fullHistory'), detail: t('bike.fullHistoryDetail'), route: 'history' },
    { icon: 'package', label: t('bike.parts'), detail: t('bike.historyUnavailable') },
    { icon: 'file-text', label: t('bike.documents'), detail: t('bike.historyUnavailable') },
    { icon: 'book', label: t('bike.passport'), detail: t('bike.passportDetail'), route: 'passport' },
    { icon: 'tag', label: t('sale.title'), detail: t('sale.subtitle'), route: 'sale' },
  ];
  if (!motorcycle) {
    return <Screen scroll={false}><View style={styles.empty}><Text style={[styles.title, { color: colors.foreground }]}>{t('bike.notFound')}</Text><Pressable accessibilityRole="button" accessibilityLabel={t('bike.back')} onPress={() => { if (router.canGoBack()) { router.back(); } else { router.replace('/(tabs)/garage' as never); } }}><Text style={[styles.link, { color: colors.primary }]}>{t('bike.back')}</Text></Pressable></View></Screen>;
  }
  const overview = overviewFor(motorcycle.id)?.overview;
  const nextMaintenance = overview?.nextMaintenance;
  const scheduleAvailable = !!nextMaintenance;
  const remaining = nextMaintenance?.remainingKm ?? 0;
  const trashCopy = !canSaveMotorcycle ? {
    title: 'حذف الدراجة المؤقتة؟',
    body: 'ستُحذف هذه الدراجة من الجلسة الحالية.',
    confirm: 'حذف',
  } : {
    en: {
      title: 'Move to Recently Deleted?',
      body: 'This motorcycle will leave your garage. You can restore it for 30 days. Public shares and transfer codes will be revoked immediately.',
      confirm: 'Move to Recently Deleted',
    },
    ar: {
      title: 'تنقل الدراجة إلى المحذوفة مؤخراً؟',
      body: 'بتختفي الدراجة من الكراج، وتقدر تسترجعها خلال 30 يوم. الروابط العامة وأكواد النقل بتنلغي فوراً.',
      confirm: 'نقل إلى المحذوفة مؤخراً',
    },
    sa: {
      title: 'تنقل الدراجة إلى المحذوفة مؤخراً؟',
      body: 'بتختفي الدراجة من الكراج، وتقدر تسترجعها خلال 30 يوم. الروابط العامة وأكواد النقل بتنلغي فوراً.',
      confirm: 'نقل إلى المحذوفة مؤخراً',
    },
    tr: {
      title: 'Son Silinenler’e taşınsın mı?',
      body: 'Motosiklet garajdan kaldırılır. 30 gün içinde geri yükleyebilirsiniz. Herkese açık bağlantılar ve transfer kodları hemen iptal edilir.',
      confirm: 'Son Silinenler’e taşı',
    },
  }[language.code as 'en' | 'ar' | 'sa' | 'tr'] ?? {
    title: 'Move to Recently Deleted?',
    body: 'This motorcycle will leave your garage. You can restore it for 30 days. Public shares and transfer codes will be revoked immediately.',
    confirm: 'Move to Recently Deleted',
  };
  const executeDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteMotorcycle(motorcycle.id, motorcycle.revision ?? 1);
      router.replace('/(tabs)/garage' as never);
    } catch (error) {
      const status = error && typeof error === 'object' && 'status' in error
        ? Number((error as { status?: unknown }).status)
        : undefined;
      const data = error && typeof error === 'object' && 'data' in error
        ? (error as { data?: unknown }).data
        : undefined;
      const code = data && typeof data === 'object' && 'code' in data
        ? String((data as { code?: unknown }).code)
        : error instanceof Error ? error.message : '';
      if (status === 409 || code === 'REVISION_CONFLICT') {
        refreshHistory();
        Alert.alert(
          t('bike.deleteErrorTitle'),
          language.code === 'tr'
            ? 'Motosiklet başka bir cihazda değiştirildi. Garaj yenilendi; tekrar deneyin.'
            : rtl
              ? 'تم تحديث الدراجة من جهاز آخر. حدّثنا الكراج، حاول مرة ثانية.'
              : 'This motorcycle changed on another device. The Garage was refreshed; try again.',
        );
      } else if (status === 423 || code === 'GARAGE_MOTORCYCLE_LOCKED') {
        Alert.alert(
          t('bike.deleteErrorTitle'),
          language.code === 'tr'
            ? 'Bu motosiklet mevcut garaj erişiminiz tarafından kilitlendi.'
            : rtl
              ? 'هذه الدراجة مقفلة حسب صلاحية الكراج الحالية.'
              : 'This motorcycle is locked by your current Garage access.',
        );
      } else {
        Alert.alert(
          t('bike.deleteErrorTitle'),
          language.code === 'tr'
            ? 'Silme işlemi tamamlanamadı. Bağlantınızı kontrol edip tekrar deneyin.'
            : rtl
              ? 'ما قدرنا نحذف الدراجة. تأكد من الاتصال وحاول مرة ثانية.'
              : t('bike.deleteError'),
        );
      }
    } finally {
      setIsDeleting(false);
    }
  };
  const confirmDelete = () => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`${trashCopy.title}\n\n${trashCopy.body}`)) {
        void executeDelete();
      }
      return;
    }
    Alert.alert(
      trashCopy.title,
      trashCopy.body,
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: trashCopy.confirm, style: 'destructive', onPress: () => void executeDelete() },
      ],
    );
  };
  return (
    <Screen contentContainerStyle={styles.content}>
      <View style={styles.topLine}>
         <Pressable testID="back-bike" accessibilityRole="button" accessibilityLabel={t('bike.back')} onPress={() => { if (router.canGoBack()) { router.back(); } else { router.replace('/(tabs)/garage' as never); } }} hitSlop={12}><Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={23} color={colors.foreground} /></Pressable>
         <Text style={[styles.topTitle, { color: colors.foreground }]}>{t('bike.profile')}</Text>
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
          <Pressable testID="edit-bike" accessibilityRole="button" accessibilityLabel={t('garage.edit.title') || 'Edit Profile'} onPress={() => router.push({ pathname: '/bike/[id]/edit', params: { id: motorcycle.id } } as never)} hitSlop={12}>
            <Feather name="edit-2" size={21} color={colors.foreground} />
          </Pressable>
           <Pressable testID="switch-bike" accessibilityRole="button" accessibilityLabel={t('garage.selectMotorcycle')} accessibilityState={{ disabled: isSelecting, selected: selectedId === motorcycle.id }} disabled={isSelecting} onPress={() => {
            setSelectionError(null);
            setIsSelecting(true);
            void selectMotorcycle(motorcycle.id)
              .catch(() => setSelectionError(t('garage.syncError') || 'Could not select this motorcycle.'))
              .finally(() => setIsSelecting(false));
          }} hitSlop={12}><Feather name={selectedId === motorcycle.id ? 'check-circle' : 'circle'} size={21} color={selectedId === motorcycle.id ? colors.success : colors.mutedForeground} /></Pressable>
        </View>
       </View>
       {selectionError ? <Text accessibilityRole="alert" style={[styles.transferBody, { color: colors.destructive }]}>{selectionError}</Text> : null}
      <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
         <MotorcycleImage motorcycle={motorcycle} metadata={motorcycle.motorcycleImageMetadata} style={styles.profileImage} />
         <View style={[styles.profileCopy, { direction: rtl ? 'rtl' : 'ltr' }]}>
           <Text numberOfLines={1} style={[styles.nickname, { color: colors.primary, textAlign: rtl ? 'right' : 'left' }]}>{motorcycle.nickname}</Text>
            <View style={styles.nameLine}><Text numberOfLines={2} style={[styles.name, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{motorcycle.manufacturer} {motorcycle.model}</Text>{motorcycle.manufacturerMetadata ? <Text accessibilityLabel={`${motorcycle.manufacturerMetadata.countryName} manufacturer`} style={styles.flag}>{motorcycle.manufacturerMetadata.flag}</Text> : null}</View>
            <Text style={[styles.meta, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{motorcycle.year} · {motorcycle.engineSize}</Text>
            {motorcycle.description ? <Text numberOfLines={3} style={[styles.description, { color: colors.foreground, marginTop: 4, textAlign: rtl ? 'right' : 'left' }]}>{motorcycle.description}</Text> : null}
            <Text style={[styles.mileage, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{formatNumber(motorcycle.mileage)} <Text style={[styles.mileageUnit, { color: colors.mutedForeground }]}>KM</Text></Text>
        </View>
      </View>
      <View style={[styles.serviceCard, { backgroundColor: colors.accent }]}>
        <View style={styles.serviceIcon}><Feather name="tool" size={17} color={colors.accentForeground} /></View>
          <View style={styles.flex}>
            <Text style={[styles.serviceEyebrow, { color: colors.accentForeground }]}>{t('bike.nextService')}</Text>
            <Text style={[styles.serviceName, { color: colors.accentForeground }]}>
              {maintenanceLoading ? t('common.loading') : (scheduleAvailable ? nextMaintenance?.item.label : t('maintenance.scheduleUnavailable'))}
            </Text>
          </View>
          <Text style={[styles.serviceDistance, { color: colors.accentForeground }]}>
            {maintenanceLoading ? '...' : (scheduleAvailable ? `${formatNumber(remaining)} KM` : '—')}
          </Text>
      </View>
       <TransferPanel motorcycleId={motorcycle.id} />
       <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('bike.history')}</Text>
      <View style={styles.sectionList}>
         {sections.map((section) => (
            section.route ? <Pressable key={section.label} testID={`bike-section-${section.label.toLowerCase().replaceAll(' ', '-')}`} accessibilityRole="button" accessibilityLabel={section.label} onPress={() => section.route === 'health' ? router.push({ pathname: '/health/[bikeId]', params: { bikeId: motorcycle.id } } as never) : section.route === 'maintenance' ? router.push({ pathname: '/maintenance/[bikeId]', params: { bikeId: motorcycle.id } } as never) : section.route === 'rides' ? router.push({ pathname: '/ride-history/[id]', params: { id: motorcycle.id } } as never) : section.route === 'history' ? router.push({ pathname: '/history/[bikeId]', params: { bikeId: motorcycle.id } } as never) : section.route === 'passport' ? router.push({ pathname: '/passport/[bikeId]', params: { bikeId: motorcycle.id } } as never) : section.route === 'sale' ? router.push({ pathname: '/sale/[bikeId]', params: { bikeId: motorcycle.id } } as never) : undefined} style={({ pressed }) => [styles.sectionRow, { backgroundColor: colors.card, borderColor: colors.border }, pressed && styles.pressed]}>
            <View style={[styles.sectionIcon, { backgroundColor: colors.secondary }]}><Feather name={section.icon as keyof typeof Feather.glyphMap} size={17} color={colors.primary} /></View>
            <View style={styles.flex}><Text style={[styles.sectionLabel, { color: colors.foreground }]}>{section.label}</Text><Text style={[styles.sectionDetail, { color: colors.mutedForeground }]}>{section.detail}</Text></View>
             <Feather name={rtl ? "chevron-left" : "chevron-right"} size={17} color={colors.mutedForeground} />
            </Pressable> : <View key={section.label} testID={`bike-section-unavailable-${section.label.toLowerCase().replaceAll(' ', '-')}`} accessibilityRole="text" accessibilityLabel={`${section.label}, unavailable`} accessibilityState={{ disabled: true }} style={[styles.sectionRow, { backgroundColor: colors.card, borderColor: colors.border, opacity: 0.72 }]}>
             <View style={[styles.sectionIcon, { backgroundColor: colors.secondary }]}><Feather name={section.icon as keyof typeof Feather.glyphMap} size={17} color={colors.mutedForeground} /></View>
             <View style={styles.flex}><Text style={[styles.sectionLabel, { color: colors.foreground }]}>{section.label}</Text><Text style={[styles.sectionDetail, { color: colors.mutedForeground }]}>{section.detail}</Text></View>
            </View>))}
      </View>
       <Pressable
         testID="delete-motorcycle"
         accessibilityRole="button"
         accessibilityLabel={t('bike.delete')}
         accessibilityState={{ disabled: isDeleting }}
         onPress={confirmDelete}
         disabled={isDeleting}
         style={({ pressed }) => [styles.deleteButton, { borderColor: colors.destructive, opacity: isDeleting ? 0.55 : 1 }, pressed && styles.pressed]}
       >
         <Feather name="trash-2" size={17} color={colors.destructive} />
         <Text style={[styles.deleteText, { color: colors.destructive }]}>{isDeleting ? t('bike.deleting') : t('bike.delete')}</Text>
       </Pressable>
    </Screen>
  );
}

function transferOperationId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function TransferPanel({ motorcycleId }: { motorcycleId: string }) {
  const { isSignedIn } = useAuth();
  if (!isSignedIn) return null;
  return <AuthenticatedTransferPanel motorcycleId={motorcycleId} />;
}

function AuthenticatedTransferPanel({ motorcycleId }: { motorcycleId: string }) {
  const { t, rtl, formatDate } = useLocalization();
  const colors = useColors();
  const [shownCredential, setShownCredential] = useState<string | null>(null);
  const [message, setMessage] = useState<string>('');
  const credentials = useListMotorcycleTransferCredentials(motorcycleId);
  const createCredential = useCreateMotorcycleTransferCredential();
  const revokeCredential = useRevokeMotorcycleTransferCredential();
  const activeCredential = credentials.data?.find((credential) => credential.status === 'ACTIVE');

  const create = async () => {
    setMessage('');
    setShownCredential(null);
    try {
      const result = await createCredential.mutateAsync({
        motorcycleId,
        data: { operationId: transferOperationId(), expiresInMinutes: 60 },
      });
      setShownCredential(result.credential ?? null);
      setMessage(result.credentialAvailable ? '' : t('bike.transferAlreadyCreated'));
      await credentials.refetch();
    } catch {
      setMessage(t('bike.transferError'));
    }
  };

  const revoke = async () => {
    if (!activeCredential) return;
    setMessage('');
    try {
      await revokeCredential.mutateAsync({
        motorcycleId,
        credentialId: activeCredential.credentialId,
        data: { operationId: transferOperationId() },
      });
      setShownCredential(null);
      setMessage(t('bike.transferRevoked'));
      await credentials.refetch();
    } catch {
      setMessage(t('bike.transferError'));
    }
  };

  const shareCode = async () => {
    if (!shownCredential) return;
    try {
      await Share.share({ message: `${t('bike.transferShareCode')}\n${shownCredential}` });
    } catch {
      setMessage(t('bike.transferError'));
    }
  };

  return (
    <View style={[styles.transferCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.transferHeading}>
        <View style={[styles.sectionIcon, { backgroundColor: colors.secondary }]}><Feather name="send" size={17} color={colors.primary} /></View>
        <View style={styles.flex}>
          <Text style={[styles.transferTitle, { color: colors.foreground }]}>{t('bike.transfer')}</Text>
          <Text style={[styles.transferBody, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{t('bike.transferBody')}</Text>
        </View>
      </View>
      {credentials.isLoading ? (
        <Text style={[styles.transferBody, { color: colors.mutedForeground }]}>{t('common.loading')}</Text>
      ) : activeCredential ? (
        <View style={[styles.transferStatus, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.transferStatusText, { color: colors.secondaryForeground, textAlign: rtl ? 'right' : 'left' }]}>{t('bike.codeExpires', { date: activeCredential.expiresAt ? formatDate(new Date(activeCredential.expiresAt)) : '' })}</Text>
          <Pressable accessibilityRole="button" testID="revoke-transfer-code" onPress={() => void revoke()} disabled={revokeCredential.isPending} hitSlop={8}>
            <Text style={[styles.revokeText, { color: colors.destructive }]}>{revokeCredential.isPending ? t('bike.transferRevoking') : t('bike.transferRevoke')}</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable accessibilityRole="button" testID="create-transfer-code" onPress={() => void create()} disabled={createCredential.isPending || credentials.isLoading} style={[styles.transferButton, { backgroundColor: colors.primary, opacity: createCredential.isPending ? 0.6 : 1 }]}>
          <Text style={[styles.transferButtonText, { color: colors.primaryForeground }]}>{createCredential.isPending ? t('bike.transferCreating') : t('bike.transferCreate')}</Text>
        </Pressable>
      )}
      {shownCredential ? <>
        <Text style={[styles.transferBody, { color: colors.mutedForeground }]}>{t('bike.transferPrivateHint')}</Text>
        <Text selectable accessibilityLabel={t('bike.transferCreate')} style={[styles.credential, { color: colors.foreground, borderColor: colors.border }]}>{shownCredential}</Text>
        <Pressable accessibilityRole="button" testID="share-transfer-code" onPress={() => void shareCode()} style={[styles.transferButton, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.transferButtonText, { color: colors.secondaryForeground }]}>{t('bike.transferShareCode')}</Text>
        </Pressable>
      </> : null}
      {message ? <Text accessibilityRole={message === t('bike.transferError') ? 'alert' : undefined} style={[styles.transferBody, { color: message === t('bike.transferError') ? colors.destructive : colors.mutedForeground }]}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  topLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 28 },
  topTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
  profileCard: { borderWidth: 1, borderRadius: 20, padding: 12, flexDirection: 'row', gap: 15, alignItems: 'center' },
  profileImage: { width: 118, height: 118, borderRadius: 15, backgroundColor: '#23282b' },
  profileCopy: { flex: 1, minWidth: 0, gap: 5 },
  nickname: { fontFamily: 'Inter_700Bold', fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase' },
  name: { flex: 1, minWidth: 0, fontFamily: 'Inter_700Bold', fontSize: 19, letterSpacing: -0.4, lineHeight: 24 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 7, minWidth: 0 },
  flag: { fontSize: 18 },
  meta: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  description: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18 },
  mileage: { fontFamily: 'Inter_700Bold', fontSize: 24, marginTop: 7, letterSpacing: -0.7 },
  mileageUnit: { fontFamily: 'Inter_600SemiBold', fontSize: 11, letterSpacing: 1 },
  serviceCard: { borderRadius: 17, padding: 14, flexDirection: 'row', gap: 11, alignItems: 'center' },
  serviceIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  serviceEyebrow: { fontFamily: 'Inter_700Bold', fontSize: 9, letterSpacing: 1.2, opacity: 0.72 },
  serviceName: { fontFamily: 'Inter_600SemiBold', fontSize: 14, marginTop: 4 },
  serviceDistance: { fontFamily: 'Inter_700Bold', fontSize: 14 },
  transferCard: { borderWidth: 1, borderRadius: 17, padding: 14, gap: 11 },
  transferHeading: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  transferTitle: { fontFamily: 'Inter_700Bold', fontSize: 15 },
  transferBody: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
  transferButton: { minHeight: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  transferButtonText: { fontFamily: 'Inter_700Bold', fontSize: 12 },
  transferStatus: { minHeight: 44, borderRadius: 13, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  transferStatusText: { fontFamily: 'Inter_600SemiBold', fontSize: 11, flex: 1 },
  revokeText: { fontFamily: 'Inter_700Bold', fontSize: 12 },
  credential: { fontFamily: 'Inter_600SemiBold', fontSize: 12, letterSpacing: 0.2, borderWidth: 1, borderRadius: 10, padding: 11 },
  sectionTitle: { fontFamily: 'Inter_700Bold', fontSize: 18, marginTop: 5 },
  sectionList: { gap: 9 },
  sectionRow: { minHeight: 66, borderRadius: 16, borderWidth: 1, padding: 11, flexDirection: 'row', alignItems: 'center', gap: 11 },
  sectionIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sectionLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  sectionDetail: { fontFamily: 'Inter_400Regular', fontSize: 11, marginTop: 4 },
  pressed: { opacity: 0.78, transform: [{ scale: 0.985 }] },
  deleteButton: { minHeight: 50, borderWidth: 1, borderRadius: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  deleteText: { fontFamily: 'Inter_700Bold', fontSize: 13 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 24 },
  link: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
});