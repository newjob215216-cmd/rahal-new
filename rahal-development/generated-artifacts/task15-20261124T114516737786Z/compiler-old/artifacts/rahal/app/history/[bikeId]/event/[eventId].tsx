import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Pressable, TextInput } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import { useHistory } from '@/context/HistoryContext';
import { Screen } from '@/components/Screen';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { HistoryEventInputEventType } from '@workspace/api-client-react';

const YYYY_MM_DD_REGEX = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;

export default function HistoryEventDetailScreen() {
  const { bikeId, eventId } = useLocalSearchParams<{ bikeId: string; eventId: string }>();
  const colors = useColors();
  const { t, rtl, formatDate, formatNumber } = useLocalization();
  const { pagesFor, outboxFor, correctEvent, isOffline } = useHistory();

  const pages = pagesFor(bikeId);
  const outbox = outboxFor(bikeId);
  
  // Find in local pages
  let event = pages.flatMap(p => p.events).find(e => e.eventId === eventId);
  let pendingState = '';
  
  // Fallback to outbox (for offline creation)
  if (!event) {
    const entry = outbox.find(o => o.operationId === eventId || o.eventId === eventId);
    if (entry) {
      event = {
        eventId: entry.eventId || entry.operationId,
        eventType: entry.request.eventType,
        sourceType: 'MANUAL',
        eventAt: entry.request.eventAt ?? null,
        mileage: entry.request.mileage ?? null,
        title: entry.request.title,
        summary: entry.request.description ?? null,
        provenance: 'OWNER_REPORTED',
        createdAt: entry.createdAt,
        details: {},
      } as any;
      pendingState = entry.state;
    }
  }

  const [correcting, setCorrecting] = useState(false);
  const [desc, setDesc] = useState('');
  const [date, setDate] = useState('');
  const [mileage, setMileage] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!event) {
    return (
      <Screen scroll={false}>
        <View style={styles.center}>
          <Text style={[styles.errorTitle, { color: colors.foreground }]}>{t('bike.notFound')}</Text>
          <Pressable onPress={() => router.back()} style={{ marginTop: 16 }}>
            <Text style={{ color: colors.primary, fontFamily: 'Inter_600SemiBold' }}>{t('bike.back')}</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  const isManual = event.sourceType === 'MANUAL_HISTORY';

  const handleCorrect = async () => {
    if (!desc.trim()) {
      setError(t('history.add.descriptionRequired'));
      return;
    }
    if (!reason.trim()) {
      setError(t('history.detail.correctionReasonRequired'));
      return;
    }

    let parsedDate: string | undefined = undefined;
    if (date.trim()) {
      const dateStr = date.trim();
      if (!YYYY_MM_DD_REGEX.test(dateStr)) {
        setError(t('history.add.invalidDate'));
        return;
      }
      parsedDate = new Date(dateStr).toISOString();
    }

    let parsedMileage: number | undefined = undefined;
    if (mileage.trim()) {
      const m = Number(mileage.trim());
      if (!Number.isInteger(m) || m < 0) {
        setError(t('history.add.invalidMileage'));
        return;
      }
      parsedMileage = m;
    }

    setSaving(true);
    setError('');

    const input = {
      operationId: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      eventType: event.eventType as HistoryEventInputEventType,
      title: event.title,
      description: desc.trim(),
      eventAt: parsedDate,
      mileage: parsedMileage,
      expectedRevision: (event.details as any)?.revision ? Number((event.details as any).revision) : 1,
      correctionReason: reason.trim(),
    };

    try {
      await correctEvent(bikeId, event.eventId, input as any);
      router.back();
    } catch (e: any) {
      setError(e.message || t('error.unknown'));
      setSaving(false);
    }
  };

  return (
    <Screen scroll={false}>
      <KeyboardAwareScrollViewCompat>
        <ScrollView contentContainerStyle={styles.container}>
          <View style={[styles.header, rtl && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.badge, { backgroundColor: colors.secondary }]}>
              <Text style={[styles.badgeText, { color: colors.primary }]}>
                {t(`history.event.${event.eventType.toLowerCase()}`)}
              </Text>
            </View>
            <Text style={[styles.dateText, { color: colors.mutedForeground }]}>
              {event.eventAt ? formatDate(new Date(event.eventAt)) : '—'}
            </Text>
          </View>

          <Text style={[styles.title, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>
            {event.title}
          </Text>

          {pendingState ? (
            <View style={[styles.pendingBox, { backgroundColor: pendingState === 'conflict' ? colors.destructive : colors.muted }]}>
              <Text style={[styles.pendingText, { color: pendingState === 'conflict' ? '#FFF' : colors.foreground }]}>
                {pendingState === 'conflict' ? t('maintenance.syncConflict') : t('history.offlineCached')}
              </Text>
            </View>
          ) : null}

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.row, rtl && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>{t('history.detail.provenance')}</Text>
              <Text style={[styles.value, { color: colors.foreground }]}>
                {t(`history.provenance.${event.provenance.toLowerCase()}`)}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={[styles.row, rtl && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>{t('history.detail.source')}</Text>
              <Text style={[styles.value, { color: colors.foreground }]}>
                {t(`history.source.${event.sourceType.toLowerCase()}`)}
              </Text>
            </View>
            {event.mileage !== null && (
              <>
                <View style={styles.divider} />
                <View style={[styles.row, rtl && { flexDirection: 'row-reverse' }]}>
                  <Text style={[styles.label, { color: colors.mutedForeground }]}>{t('history.detail.mileage')}</Text>
                  <Text style={[styles.value, { color: colors.foreground }]}>
                    {formatNumber(event.mileage)} {t('maintenance.km')}
                  </Text>
                </View>
              </>
            )}
          </View>

          {event.summary && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>
                {t('history.detail.notes')}
              </Text>
              <Text style={[styles.notes, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>
                {event.summary}
              </Text>
            </View>
          )}

          {isManual && !pendingState && !correcting && (
            <Pressable
              style={[styles.actionBtn, { borderColor: colors.primary }]}
              onPress={() => {
                setDesc(event.summary || '');
                setDate(event.eventAt ? event.eventAt.split('T')[0] : '');
                setMileage(event.mileage ? String(event.mileage) : '');
                setCorrecting(true);
              }}
            >
              <Text style={[styles.actionText, { color: colors.primary }]}>
                {t('history.detail.correctRecord')}
              </Text>
            </Pressable>
          )}

          {correcting && (
            <View style={styles.correctionForm}>
              <Text style={[styles.sectionTitle, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>
                {t('history.detail.correctRecord')}
              </Text>
              
              <TextInput
                style={[styles.textArea, { color: colors.foreground, borderColor: colors.border, textAlign: rtl ? 'right' : 'left' }]}
                value={desc}
                onChangeText={setDesc}
                placeholder={t('history.add.descriptionPlaceholder')}
                placeholderTextColor={colors.mutedForeground}
                multiline
              />

              <TextInput
                style={[styles.input, { color: colors.foreground, borderColor: colors.border, textAlign: rtl ? 'right' : 'left' }]}
                value={date}
                onChangeText={setDate}
                placeholder={t('history.add.datePlaceholder')}
                placeholderTextColor={colors.mutedForeground}
              />

              <TextInput
                style={[styles.input, { color: colors.foreground, borderColor: colors.border, textAlign: rtl ? 'right' : 'left' }]}
                value={mileage}
                onChangeText={setMileage}
                placeholder={t('history.add.mileagePlaceholder')}
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
              />

              <TextInput
                style={[styles.input, { color: colors.foreground, borderColor: colors.border, textAlign: rtl ? 'right' : 'left' }]}
                value={reason}
                onChangeText={setReason}
                placeholder={t('history.detail.correctionReason')}
                placeholderTextColor={colors.mutedForeground}
              />

              {error ? (
                <View style={[styles.errorBox, { backgroundColor: colors.destructive }]}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <View style={[styles.row, { marginTop: 8, gap: 12 }, rtl && { flexDirection: 'row-reverse' }]}>
                <Pressable
                  style={[styles.cancelBtn, { borderColor: colors.border }]}
                  onPress={() => setCorrecting(false)}
                >
                  <Text style={[styles.cancelText, { color: colors.foreground }]}>{t('maintenance.discard')}</Text>
                </Pressable>
                
                <Pressable
                  style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                  onPress={handleCorrect}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color={colors.primaryForeground} />
                  ) : (
                    <Text style={[styles.saveText, { color: colors.primaryForeground }]}>{t('history.add.save')}</Text>
                  )}
                </Pressable>
              </View>
            </View>
          )}

        </ScrollView>
      </KeyboardAwareScrollViewCompat>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 40, gap: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorTitle: { fontFamily: 'Inter_700Bold', fontSize: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  badgeText: { fontFamily: 'Inter_600SemiBold', fontSize: 12, textTransform: 'uppercase' },
  dateText: { fontFamily: 'Inter_500Medium', fontSize: 14 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 24, marginTop: 4 },
  pendingBox: { padding: 12, borderRadius: 8 },
  pendingText: { fontFamily: 'Inter_500Medium', fontSize: 14, textAlign: 'center' },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontFamily: 'Inter_500Medium', fontSize: 14 },
  value: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  divider: { height: 1, backgroundColor: 'rgba(0,0,0,0.05)', marginVertical: 4 },
  section: { gap: 8 },
  sectionTitle: { fontFamily: 'Inter_700Bold', fontSize: 18 },
  notes: { fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 24 },
  actionBtn: { borderWidth: 1, borderRadius: 25, height: 50, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
  correctionForm: { gap: 12, marginTop: 12 },
  input: { height: 48, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, fontFamily: 'Inter_400Regular' },
  textArea: { minHeight: 100, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12, fontFamily: 'Inter_400Regular' },
  cancelBtn: { flex: 1, height: 48, borderWidth: 1, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  saveBtn: { flex: 1, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  saveText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  errorBox: { padding: 12, borderRadius: 8 },
  errorText: { color: '#FFF', fontFamily: 'Inter_500Medium', fontSize: 14, textAlign: 'center' },
});