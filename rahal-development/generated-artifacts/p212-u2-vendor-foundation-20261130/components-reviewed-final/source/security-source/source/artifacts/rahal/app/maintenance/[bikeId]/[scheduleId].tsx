import { Feather, Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGarage } from '@/context/GarageContext';
import { maintenanceKnowledgeKey, maintenanceStatusKey, useMaintenance } from '@/context/MaintenanceContext';
import { completionDisabledReason, conditionsForBike, supportedSevereUseConditions } from '@/lib/maintenancePhase7';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';

export default function MaintenanceDetailScreen() {
  const { bikeId, scheduleId, eventKey } = useLocalSearchParams<{ bikeId: string; scheduleId: string; eventKey: string }>();
  const { motorcycles } = useGarage();
  const { overviewFor, itemFor, completeSchedule, pendingFor, conflictsFor, retryCompletion, acknowledgeCompletion, discardCompletion, severeUseConditionsFor, setSevereUseConditions } = useMaintenance();
  const { t, rtl, formatNumber, formatDate } = useLocalization();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const bike = motorcycles.find((item) => item.id === bikeId);
  const cached = bike ? overviewFor(bike.id) : undefined;
  const item = bike && eventKey ? itemFor(bike.id, scheduleId, eventKey) : undefined;
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [mileage, setMileage] = useState(String(Math.round(bike?.mileage ?? 0)));
  const [work, setWork] = useState('');
  const [notes, setNotes] = useState('');
  const [parts, setParts] = useState('');
  const [saving, setSaving] = useState(false);
  if (!bike || !item || !cached) return null;
  const disabledReason = completionDisabledReason(item.status);
  const supportedConditions = conditionsForBike(undefined, cached.overview.items)
    .concat(cached.overview.items.flatMap((currentItem) => supportedSevereUseConditions(currentItem)))
    .filter((condition, index, all) => all.indexOf(condition) === index)
    .sort();
  const selectedConditions = conditionsForBike(severeUseConditionsFor(bike.id), cached.overview.items);
  const save = async () => {
    if (disabledReason) return;
    const completedMileage = Number(mileage);
    if (!Number.isFinite(completedMileage) || completedMileage < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !work.trim()) {
      Alert.alert(t('maintenance.invalidTitle'), t('maintenance.invalidCompletion'));
      return;
    }
    setSaving(true);
    try {
      const outcome = await completeSchedule(bike.id, item.ruleId, item.eventKey, {
        completedAt: new Date(`${date}T12:00:00.000Z`).toISOString(),
        completedMileage,
        work: work.trim(),
        notes: notes.trim() || undefined,
        parts: parts.split(',').map((value) => value.trim()).filter(Boolean),
      });
      if (outcome === 'queued') { Alert.alert(t('maintenance.offlineTitle'), t('maintenance.offlineCompletion')); router.back(); return; }
      if (outcome === 'duplicate') { Alert.alert(t('maintenance.duplicateTitle'), t('maintenance.duplicateBody')); return; }
      if (outcome === 'conflict') { Alert.alert(t('maintenance.conflictTitle'), t('maintenance.conflictBody')); return; }
      if (outcome === 'unsupported') { Alert.alert(t('maintenance.severeUseUpdateTitle'), t('maintenance.severeUseUpdateBody')); return; }
      if (outcome === 'error' || outcome === 'missing') { Alert.alert(t('maintenance.errorTitle'), t('maintenance.completionError')); return; }
      router.back();
    } catch {
      Alert.alert(t('maintenance.errorTitle'), t('maintenance.durableSaveFailed'));
    } finally {
      setSaving(false);
    }
  };
  return <KeyboardAwareScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={[styles.content, { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 30 }]} keyboardShouldPersistTaps="handled">
    <View style={styles.header}><Pressable onPress={() => router.back()} hitSlop={12}><Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={23} color={colors.foreground} /></Pressable><Text style={[styles.title, { color: colors.foreground }]}>{item.item.label}</Text><View style={styles.spacer} /></View>
    <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>{bike.nickname} · {bike.manufacturer} {bike.model}</Text>
    {(cached.stale || pendingFor(bike.id) > 0) && <Text style={[styles.notice, { color: colors.warning }]}>{t('maintenance.offlineCached')}</Text>}
     {conflictsFor(bike.id, item.ruleId, item.eventKey).map((entry) => <View accessibilityRole="alert" key={entry.request.operationId} style={[styles.conflict, { borderColor: colors.warning }]}><Text style={[styles.notice, { color: colors.warning }]}>{entry.lastErrorCode === 'unsupported-severe-use' ? t('maintenance.severeUseUpdateBody') : entry.lastErrorMessage ?? t('maintenance.completionError')}</Text><View style={styles.actions}><Pressable accessibilityRole="button" accessibilityLabel={t('maintenance.retry')} onPress={() => void retryCompletion(entry.request.operationId)}><Text style={[styles.action, { color: colors.primary }]}>{t('maintenance.retry')}</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel={t('maintenance.acknowledge')} onPress={() => void acknowledgeCompletion(entry.request.operationId)}><Text style={[styles.action, { color: colors.primary }]}>{t('maintenance.acknowledge')}</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel={t('maintenance.discard')} onPress={() => void discardCompletion(entry.request.operationId)}><Text style={[styles.action, { color: colors.destructive }]}>{t('maintenance.discard')}</Text></Pressable></View></View>)}
    <View accessibilityRole="summary" accessibilityLiveRegion="polite" style={[styles.status, { backgroundColor: colors.secondary }]}><Feather name={item.status === 'OVERDUE' ? 'alert-circle' : 'check-circle'} size={17} color={item.status === 'OVERDUE' ? colors.warning : colors.success} /><View style={styles.flex}><Text style={[styles.statusTitle, { color: colors.secondaryForeground }]}>{t(maintenanceStatusKey(item.status))}</Text><Text style={[styles.statusBody, { color: colors.mutedForeground }]}>{t(maintenanceKnowledgeKey(cached.overview.knowledgeStatus))}</Text><Text style={[styles.statusBody, { color: colors.mutedForeground }]}>{t(`maintenance.action.${item.action}`)} · {item.provenance.sourceTitle}</Text>{item.dueMileage !== undefined && <Text style={[styles.statusBody, { color: colors.mutedForeground }]}>{t('maintenance.dueAt', { mileage: formatNumber(item.dueMileage) })}</Text>}{item.dueDate && <Text style={[styles.statusBody, { color: colors.mutedForeground }]}>{t('maintenance.dueDate', { date: formatDate(new Date(item.dueDate)) })}</Text>}</View></View>
    <View style={[styles.evidence, { borderColor: colors.border }]}><Text style={[styles.section, { color: colors.foreground }]}>{t('maintenance.evidence')}</Text><Text style={[styles.statusBody, { color: colors.mutedForeground }]}>{item.provenance.sourceTitle}</Text><Text style={[styles.statusBody, { color: colors.mutedForeground }]}>{t('maintenance.sourceVersion', { version: item.provenance.sourceVersionId })}</Text><Text style={[styles.statusBody, { color: colors.mutedForeground }]}>{t('maintenance.applicability')}: {item.provenance.applicability.manufacturer} · {item.provenance.applicability.model} · {item.provenance.applicability.modelYear}</Text></View>
    <Text style={[styles.section, { color: colors.foreground }]}>{t('maintenance.complete')}</Text>
    {disabledReason ? <Text accessibilityRole="alert" style={[styles.notice, { color: colors.warning }]}>{t('maintenance.completionDisabled', { reason: t(maintenanceStatusKey(disabledReason)) })}</Text> : <>
      <Field label={t('maintenance.date')} value={date} onChangeText={setDate} placeholder={t('maintenance.datePlaceholder')} colors={colors} />
      <Field label={t('maintenance.mileage')} value={mileage} onChangeText={setMileage} keyboardType="numeric" colors={colors} />
      <Field label={t('maintenance.work')} value={work} onChangeText={setWork} placeholder={t('maintenance.workPlaceholder')} colors={colors} />
      <Field label={t('maintenance.parts')} value={parts} onChangeText={setParts} colors={colors} />
      {supportedConditions.length ? <View style={styles.field}><Text style={[styles.label, { color: colors.foreground }]}>{t('maintenance.severeUse')}</Text><Text style={[styles.help, { color: colors.mutedForeground }]}>{t('maintenance.severeUseHelp')}</Text><View style={styles.conditionRow}>{supportedConditions.map((condition) => { const selected = selectedConditions.includes(condition); return <Pressable key={condition} accessibilityRole="button" accessibilityLabel={t('maintenance.severeCondition', { condition })} accessibilityState={{ selected }} onPress={() => void setSevereUseConditions(bike.id, selected ? selectedConditions.filter((value) => value !== condition) : [...selectedConditions, condition]).catch(() => Alert.alert(t('maintenance.errorTitle'), t('maintenance.durableSaveFailed')))} style={[styles.condition, { borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.accent : colors.card }]}><Text style={{ color: colors.foreground }}>{t('maintenance.severeCondition', { condition })}</Text></Pressable>; })}</View></View> : null}
      <Field label={t('maintenance.notes')} value={notes} onChangeText={setNotes} multiline colors={colors} />
      <Pressable accessibilityRole="button" accessibilityLabel={t('maintenance.saveCompletion')} accessibilityState={{ disabled: saving }} testID="maintenance-complete" onPress={() => void save()} disabled={saving} style={[styles.save, { backgroundColor: colors.primary }]}><Text style={[styles.saveText, { color: colors.primaryForeground }]}>{saving ? t('maintenance.saving') : t('maintenance.saveCompletion')}</Text></Pressable>
    </>}
  </KeyboardAwareScrollView>;
}

function Field({ label, colors, ...props }: { label: string; colors: ReturnType<typeof useColors>; value: string; onChangeText: (value: string) => void; placeholder?: string; keyboardType?: 'numeric' | 'decimal-pad'; multiline?: boolean }) {
  return <View style={styles.field}><Text style={[styles.label, { color: colors.foreground }]}>{label}</Text><TextInput accessibilityLabel={label} {...props} placeholderTextColor={colors.mutedForeground} style={[styles.input, props.multiline && styles.multiline, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card }]} /></View>;
}

const styles = StyleSheet.create({ container: { flex: 1 }, content: { paddingHorizontal: 20, gap: 14 }, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, spacer: { width: 23 }, title: { fontFamily: 'Inter_700Bold', fontSize: 19 }, subtitle: { fontFamily: 'Inter_400Regular', fontSize: 13 }, notice: { fontFamily: 'Inter_600SemiBold', fontSize: 12 }, conflict: { borderWidth: 1, borderRadius: 12, padding: 10, gap: 8 }, actions: { flexDirection: 'row', gap: 14, flexWrap: 'wrap' }, action: { fontFamily: 'Inter_600SemiBold', fontSize: 13 }, status: { borderRadius: 16, padding: 14, flexDirection: 'row', gap: 10 }, flex: { flex: 1 }, statusTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14 }, statusBody: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 4 }, evidence: { borderTopWidth: 1, paddingTop: 15, gap: 3 }, section: { fontFamily: 'Inter_700Bold', fontSize: 18, marginTop: 5 }, field: { gap: 6 }, label: { fontFamily: 'Inter_600SemiBold', fontSize: 13 }, help: { fontFamily: 'Inter_400Regular', fontSize: 12 }, conditionRow: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' }, condition: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 8 }, input: { borderWidth: 1, borderRadius: 12, minHeight: 46, paddingHorizontal: 12, fontFamily: 'Inter_400Regular', fontSize: 14 }, multiline: { minHeight: 90, paddingTop: 12, textAlignVertical: 'top' }, save: { minHeight: 51, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 4 }, saveText: { fontFamily: 'Inter_700Bold', fontSize: 14 } });