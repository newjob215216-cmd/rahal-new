import { Feather, Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  listRecentlyDeletedMotorcycles,
  permanentlyDeleteMotorcycle,
  restoreMotorcycle,
  type RecentlyDeletedMotorcycle,
} from '@workspace/api-client-react';
import { Screen } from '@/components/Screen';
import { useColors } from '@/hooks/useColors';
import { useGarage } from '@/context/GarageContext';
import { useLocalization } from '@/localization';
import { getSyncUserId, subscribeSyncUserId } from '@/lib/syncIdentity';

export default function RecentlyDeletedScreen() {
  const colors = useColors();
  const { t, rtl, language } = useLocalization();
  const { refreshHistory } = useGarage();
  const [items, setItems] = useState<RecentlyDeletedMotorcycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<RecentlyDeletedMotorcycle | null>(null);
  const [confirmation, setConfirmation] = useState('');
  const requestGeneration = React.useRef(0);
  const copy = {
    en: {
      title: 'Recently Deleted', body: 'Motorcycles stay recoverable for 30 days. Public links remain revoked.',
      empty: 'No recently deleted motorcycles.', restore: 'Restore', permanent: 'Delete permanently',
      remaining: (days: number) => `${days} day${days === 1 ? '' : 's'} remaining`,
      confirmTitle: 'Delete permanently?', confirmBody: 'This permanently removes private history, photos, documents, rides, and AI conversations. This cannot be undone.',
      typeDelete: 'Type DELETE in the next prompt to confirm.', failed: 'The request could not be completed. Refresh and try again.',
      capacity: 'Your Garage is full. Delete another motorcycle or add a Garage slot before restoring this one.',
    },
    ar: {
      title: 'المحذوفة مؤخراً', body: 'تبقى الدراجة قابلة للاسترجاع لمدة 30 يوم، والروابط العامة تظل ملغية.',
      empty: 'ما عندك دراجات محذوفة مؤخراً.', restore: 'استرجاع', permanent: 'حذف نهائي',
      remaining: (days: number) => `باقي ${days} يوم`,
      confirmTitle: 'حذف نهائي؟', confirmBody: 'هذا يحذف السجل الخاص والصور والمستندات والرحلات ومحادثات الذكاء الاصطناعي نهائياً، وما تقدر تتراجع.',
      typeDelete: 'اكتب DELETE في الخطوة الجاية للتأكيد.', failed: 'ما قدرنا نكمل الطلب. حدّث الصفحة وحاول مرة ثانية.',
      capacity: 'الكراج ممتلئ. احذف دراجة ثانية أو أضف خانة للكراج قبل استرجاع هذه الدراجة.',
    },
    sa: {
      title: 'المحذوفة مؤخراً', body: 'تبقى الدراجة قابلة للاسترجاع لمدة 30 يوم، والروابط العامة تظل ملغية.',
      empty: 'ما عندك دراجات محذوفة مؤخراً.', restore: 'استرجاع', permanent: 'حذف نهائي',
      remaining: (days: number) => `باقي ${days} يوم`,
      confirmTitle: 'حذف نهائي؟', confirmBody: 'هذا يحذف السجل الخاص والصور والمستندات والرحلات ومحادثات الذكاء الاصطناعي نهائياً، وما تقدر تتراجع.',
      typeDelete: 'اكتب DELETE في الخطوة الجاية للتأكيد.', failed: 'ما قدرنا نكمل الطلب. حدّث الصفحة وحاول مرة ثانية.',
      capacity: 'الكراج ممتلئ. احذف دراجة ثانية أو أضف خانة للكراج قبل استرجاع هذه الدراجة.',
    },
    tr: {
      title: 'Son Silinenler', body: 'Motosikletler 30 gün boyunca geri yüklenebilir. Herkese açık bağlantılar iptal edilmiş kalır.',
      empty: 'Son silinen motosiklet yok.', restore: 'Geri yükle', permanent: 'Kalıcı olarak sil',
      remaining: (days: number) => `${days} gün kaldı`,
      confirmTitle: 'Kalıcı olarak silinsin mi?', confirmBody: 'Özel geçmiş, fotoğraflar, belgeler, sürüşler ve AI konuşmaları kalıcı olarak silinir. Bu işlem geri alınamaz.',
      typeDelete: 'Onaylamak için sonraki alana DELETE yazın.', failed: 'İşlem tamamlanamadı. Yenileyip tekrar deneyin.',
      capacity: 'Garajınız dolu. Bu motosikleti geri yüklemeden önce başka bir motosikleti silin veya bir Garaj yuvası ekleyin.',
    },
  }[language.code as 'en' | 'ar' | 'sa' | 'tr'] ?? null;
  const text = copy ?? {
    title: 'Recently Deleted', body: 'Motorcycles stay recoverable for 30 days. Public links remain revoked.',
    empty: 'No recently deleted motorcycles.', restore: 'Restore', permanent: 'Delete permanently',
    remaining: (days: number) => `${days} days remaining`,
    confirmTitle: 'Delete permanently?', confirmBody: 'This permanently removes all private motorcycle data. This cannot be undone.',
    typeDelete: 'Type DELETE in the next prompt to confirm.', failed: 'The request could not be completed. Refresh and try again.',
    capacity: 'Your Garage is full. Delete another motorcycle or add a Garage slot before restoring this one.',
  };

  const load = useCallback(async () => {
    const capturedUserId = getSyncUserId();
    const capturedGeneration = ++requestGeneration.current;
    if (!capturedUserId) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      const next = await listRecentlyDeletedMotorcycles();
      if (capturedGeneration === requestGeneration.current && capturedUserId === getSyncUserId()) setItems(next);
    } catch {
      if (capturedGeneration === requestGeneration.current && capturedUserId === getSyncUserId()) setMessage(text.failed);
    } finally {
      if (capturedGeneration === requestGeneration.current && capturedUserId === getSyncUserId()) setLoading(false);
    }
  }, [text.failed]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => subscribeSyncUserId(() => {
    requestGeneration.current += 1;
    setItems([]);
    setBusyId(null);
  }), []);

  const restore = async (item: RecentlyDeletedMotorcycle) => {
    const capturedUserId = getSyncUserId();
    const capturedGeneration = requestGeneration.current;
    if (!capturedUserId) return;
    setBusyId(item.id);
    setMessage('');
    try {
      await restoreMotorcycle(item.id, { expectedRevision: item.revision });
      if (capturedGeneration === requestGeneration.current && capturedUserId === getSyncUserId()) {
        refreshHistory();
        await load();
      }
    } catch (error) {
      const data = error && typeof error === 'object' && 'data' in error
        ? (error as { data?: unknown }).data
        : undefined;
      const code = data && typeof data === 'object' && 'code' in data
        ? String((data as { code?: unknown }).code)
        : '';
      if (capturedGeneration === requestGeneration.current && capturedUserId === getSyncUserId()) {
        setMessage(code === 'GARAGE_CAPACITY_EXCEEDED' ? text.capacity : text.failed);
      }
    } finally {
      if (capturedGeneration === requestGeneration.current && capturedUserId === getSyncUserId()) setBusyId(null);
    }
  };

  const permanentlyDelete = (item: RecentlyDeletedMotorcycle) => {
    setConfirming(item);
    setConfirmation('');
  };

  const confirmPermanentDeletion = async () => {
    if (!confirming || confirmation !== 'DELETE') return;
    const capturedUserId = getSyncUserId();
    const capturedGeneration = requestGeneration.current;
    if (!capturedUserId) return;
    setBusyId(confirming.id);
    try {
      await permanentlyDeleteMotorcycle(confirming.id, {
        expectedRevision: confirming.revision,
        confirmation: 'DELETE',
      });
      if (capturedGeneration === requestGeneration.current && capturedUserId === getSyncUserId()) {
        setConfirming(null);
        setConfirmation('');
        await load();
      }
    } catch {
      if (capturedGeneration === requestGeneration.current && capturedUserId === getSyncUserId()) setMessage(text.failed);
    } finally {
      if (capturedGeneration === requestGeneration.current && capturedUserId === getSyncUserId()) setBusyId(null);
    }
  };

  return (
    <Screen contentContainerStyle={styles.content}>
      <View style={[styles.header, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <Pressable testID="back-recently-deleted" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={23} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>{text.title}</Text>
        <View style={{ width: 23 }} />
      </View>
      <Text style={[styles.body, { color: colors.mutedForeground }]}>{text.body}</Text>
      {loading ? <Text style={[styles.body, { color: colors.mutedForeground }]}>{t('common.loading')}</Text> : null}
      {message ? <Text accessibilityRole="alert" style={[styles.body, { color: colors.destructive }]}>{message}</Text> : null}
      {confirming ? (
        <View accessibilityRole="alert" style={[styles.confirmCard, { backgroundColor: colors.card, borderColor: colors.destructive }]}>
          <Text style={[styles.name, { color: colors.foreground }]}>{text.confirmTitle}</Text>
          <Text style={[styles.meta, { color: colors.mutedForeground }]}>{text.confirmBody}</Text>
          <Text style={[styles.meta, { color: colors.foreground }]}>{text.typeDelete}</Text>
          <TextInput
            testID="permanent-delete-confirmation"
            value={confirmation}
            onChangeText={setConfirmation}
            autoCapitalize="characters"
            autoCorrect={false}
            placeholder={t('deleted.confirmPlaceholder')}
            placeholderTextColor={colors.mutedForeground}
            style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.input }]}
          />
          <View style={styles.actions}>
            <Pressable onPress={() => { setConfirming(null); setConfirmation(''); }} style={[styles.secondary, { borderColor: colors.border }]}>
              <Text style={{ color: colors.foreground, fontWeight: '700' }}>{t('deleted.cancel')}</Text>
            </Pressable>
            <Pressable testID="confirm-permanent-delete" disabled={confirmation !== 'DELETE' || busyId === confirming.id} onPress={() => void confirmPermanentDeletion()} style={[styles.primary, { backgroundColor: colors.destructive, opacity: confirmation === 'DELETE' ? 1 : 0.45 }]}>
              <Text style={{ color: '#fff', fontWeight: '700' }}>{text.permanent}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      {!loading && !items.length ? (
        <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="trash-2" size={24} color={colors.mutedForeground} />
          <Text style={[styles.body, { color: colors.mutedForeground }]}>{text.empty}</Text>
        </View>
      ) : null}
      {items.map((item) => (
        <View key={item.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.name, { color: colors.foreground }]}>{item.nickname || `${item.manufacturer} ${item.model}`}</Text>
          <Text style={[styles.meta, { color: colors.mutedForeground }]}>{item.manufacturer} {item.model} · {item.modelYear}</Text>
          <Text style={[styles.remaining, { color: colors.primary }]}>{text.remaining(item.daysRemaining)}</Text>
          <View style={[styles.actions, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <Pressable testID={`restore-${item.id}`} disabled={busyId === item.id} onPress={() => void restore(item)} style={[styles.primary, { backgroundColor: colors.primary }]}>
              <Text style={{ color: colors.primaryForeground, fontWeight: '700' }}>{text.restore}</Text>
            </Pressable>
            <Pressable testID={`permanent-delete-${item.id}`} disabled={busyId === item.id} onPress={() => permanentlyDelete(item)} style={[styles.secondary, { borderColor: colors.destructive }]}>
              <Text style={{ color: colors.destructive, fontWeight: '700' }}>{text.permanent}</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  header: { alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: 'Inter_700Bold', fontSize: 21 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 20, textAlign: 'center' },
  empty: { borderWidth: 1, borderRadius: 18, padding: 28, alignItems: 'center', gap: 10 },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 6 },
  name: { fontFamily: 'Inter_700Bold', fontSize: 17 },
  meta: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  remaining: { fontFamily: 'Inter_700Bold', fontSize: 12, marginTop: 4 },
  actions: { gap: 8, marginTop: 8 },
  primary: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  secondary: { flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  confirmCard: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 10 },
  input: { minHeight: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontFamily: 'Inter_600SemiBold' },
});