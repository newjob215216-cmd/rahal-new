import { Feather, Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { resolveWorkshopQr } from '@workspace/api-client-react';
import { useGarage } from '@/context/GarageContext';
import { useMaintenance } from '@/context/MaintenanceContext';
import { completionDisabledReason } from '@/lib/maintenancePhase7';
import {
  clearWorkshopCredential,
  createWorkshopFlowState,
  isCurrentWorkshopIdentity,
  normalizeWorkshopCredential,
  type WorkshopFlowIdentity,
  type WorkshopFlowState,
} from '@/lib/workshopPhase12';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import { getSyncUserId, subscribeSyncUserId } from '@/lib/syncIdentity';

type Step = 'workshop' | 'confirm' | 'services' | 'mileage';

const STEP_KEYS: Array<{ key: Step; label: string }> = [
  { key: 'workshop', label: 'maintenance.add.stepWorkshop' },
  { key: 'confirm', label: 'maintenance.add.stepConfirm' },
  { key: 'services', label: 'maintenance.add.stepServices' },
  { key: 'mileage', label: 'maintenance.add.stepMileage' },
];

export default function AddMaintenanceScreen() {
  const { bikeId } = useLocalSearchParams<{ bikeId: string }>();
  const normalizedBikeId = useMemo(() => {
    if (!bikeId) return undefined;
    try {
      return decodeURIComponent(bikeId);
    } catch {
      return bikeId;
    }
  }, [bikeId]);
  const { motorcycles } = useGarage();
  const { overviewFor, completeSchedule } = useMaintenance();
  const { t, rtl } = useLocalization();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const bike = motorcycles.find((candidate) => candidate.id === normalizedBikeId);
  const cached = bike ? overviewFor(bike.id) : undefined;
  const overview = cached?.overview;
  const [step, setStep] = useState<Step>('workshop');
  const [workshopState, setWorkshopState] = useState<WorkshopFlowState>(() =>
    createWorkshopFlowState({ userId: getSyncUserId(), generation: 0 }),
  );
  const [selectedItemKey, setSelectedItemKey] = useState('');
  const [mileage, setMileage] = useState(() => String(Math.round(bike?.mileage ?? 0)));
  const [saving, setSaving] = useState(false);
  const [resolving, setResolving] = useState(false);
  const identityRef = useRef<WorkshopFlowIdentity>({ ...workshopState.identity, bikeId: normalizedBikeId });

  useEffect(() => subscribeSyncUserId((userId) => {
    const nextIdentity = { userId, generation: identityRef.current.generation + 1, bikeId: normalizedBikeId };
    if (isCurrentWorkshopIdentity(nextIdentity, identityRef.current)) return;
    identityRef.current = nextIdentity;
    setWorkshopState((current) => clearWorkshopCredential(current, nextIdentity));
    setSelectedItemKey('');
    setStep('workshop');
  }), [normalizedBikeId]);

  useEffect(() => {
    const nextIdentity = { userId: identityRef.current.userId, generation: identityRef.current.generation + 1, bikeId: normalizedBikeId };
    identityRef.current = nextIdentity;
    setWorkshopState((current) => clearWorkshopCredential(current, nextIdentity));
    setSelectedItemKey('');
    setMileage(String(Math.round(bike?.mileage ?? 0)));
    setStep('workshop');
  }, [bike?.mileage, normalizedBikeId]);

  const availableItems = useMemo(
    () => (overview?.items ?? []).filter((item) => !completionDisabledReason(item.status)),
    [overview?.items],
  );
  const selectedItem = availableItems.find((item) => `${item.ruleId}:${item.eventKey}` === selectedItemKey);

  if (!bike) {
    return <View style={[styles.center, { backgroundColor: colors.background }]}><Text style={[styles.title, { color: colors.foreground }]}>{t('bike.notFound')}</Text></View>;
  }

  const goToServices = () => {
    setStep('services');
  };

  const resolveManualCredential = async () => {
    const normalized = normalizeWorkshopCredential(workshopState.credential);
    if (!normalized) {
      if (workshopState.credential.trim()) {
        Alert.alert(t('maintenance.add.validationTitle'), t('maintenance.add.invalidCredential'));
        return;
      }
      setStep('confirm');
      return;
    }
    const capturedIdentity = identityRef.current;
    setResolving(true);
    try {
      const resolution = await resolveWorkshopQr(normalized);
      if (!isCurrentWorkshopIdentity(capturedIdentity, identityRef.current)) return;
      if (resolution.associationProvenance !== 'WORKSHOP_ASSOCIATED') {
        Alert.alert(t('maintenance.add.validationTitle'), t('maintenance.add.resolveFailed'));
        return;
      }
      setWorkshopState((current) => ({
        ...current,
        credential: normalized,
        workshop: resolution.workshop,
        provenance: resolution.associationProvenance,
      }));
      setStep('confirm');
    } catch {
      if (isCurrentWorkshopIdentity(capturedIdentity, identityRef.current)) {
        Alert.alert(t('maintenance.add.validationTitle'), t('maintenance.add.resolveFailed'));
      }
    } finally {
      if (isCurrentWorkshopIdentity(capturedIdentity, identityRef.current)) setResolving(false);
    }
  };

  const save = async () => {
    if (!selectedItem) {
      Alert.alert(t('maintenance.add.validationTitle'), t('maintenance.add.selectService'));
      setStep('services');
      return;
    }
    const completedMileage = Number(mileage.trim());
    if (!Number.isInteger(completedMileage) || completedMileage < 0) {
      Alert.alert(t('maintenance.invalidTitle'), t('maintenance.add.invalidMileage'));
      return;
    }
    setSaving(true);
    const capturedIdentity = identityRef.current;
    try {
      const outcome = await completeSchedule(bike.id, selectedItem.ruleId, selectedItem.eventKey, {
        completedAt: new Date().toISOString(),
        completedMileage,
        work: `${selectedItem.action}: ${selectedItem.item.label}`,
        workshopQrCredential: workshopState.provenance === 'WORKSHOP_ASSOCIATED' ? workshopState.credential : undefined,
      });
      if (!isCurrentWorkshopIdentity(capturedIdentity, identityRef.current)) return;
      if (outcome === 'queued') {
        Alert.alert(t('maintenance.offlineTitle'), t('maintenance.offlineCompletion'));
      } else if (outcome === 'duplicate') {
        Alert.alert(t('maintenance.duplicateTitle'), t('maintenance.duplicateBody'));
      } else if (outcome === 'conflict') {
        Alert.alert(t('maintenance.conflictTitle'), t('maintenance.conflictBody'));
      } else if (outcome === 'error' || outcome === 'missing' || outcome === 'unsupported') {
        Alert.alert(t('maintenance.errorTitle'), t('maintenance.completionError'));
      } else {
        setWorkshopState((current) => clearWorkshopCredential(current, identityRef.current));
        router.back();
        return;
      }
      if (outcome === 'queued') router.back();
    } catch {
      Alert.alert(t('maintenance.errorTitle'), t('maintenance.durableSaveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const stepIndex = STEP_KEYS.findIndex((item) => item.key === step);
  return (
    <KeyboardAwareScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: insets.bottom + 30 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.cancel')} onPress={() => router.back()} hitSlop={12}>
          <Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={23} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>{t('maintenance.addMaintenance')}</Text>
        <View style={styles.spacer} />
      </View>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>{bike.nickname} · {bike.manufacturer} {bike.model}</Text>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: STEP_KEYS.length, now: stepIndex + 1 }} style={[styles.progress, { backgroundColor: colors.muted }]}>
        <View style={[styles.progressFill, { backgroundColor: colors.primary, width: `${((stepIndex + 1) / STEP_KEYS.length) * 100}%` }]} />
      </View>
      <View style={styles.stepLabels}>
        {STEP_KEYS.map((item, index) => <Text key={item.key} style={[styles.stepLabel, { color: index <= stepIndex ? colors.primary : colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{t(item.label)}</Text>)}
      </View>

      {step === 'workshop' && <WorkshopStep
        credential={workshopState.credential}
        onCredentialChange={(credential) => setWorkshopState((current) => ({ ...current, credential }))}
        onContinue={() => void resolveManualCredential()}
        resolving={resolving}
        rtl={rtl}
        colors={colors}
        t={t}
      />}
      {step === 'confirm' && <ConfirmWorkshopStep
        workshop={workshopState.workshop}
        onContinue={goToServices}
        colors={colors}
        t={t}
      />}
      {step === 'services' && <View style={styles.section}>
        <Text style={[styles.heading, { color: colors.foreground }]}>{t('maintenance.add.selectServiceItems')}</Text>
        <Text style={[styles.help, { color: colors.mutedForeground }]}>{t('maintenance.add.selectServiceHint')}</Text>
        {!availableItems.length ? <Text style={[styles.help, { color: colors.mutedForeground }]}>{t('maintenance.unavailableBody')}</Text> : availableItems.map((item) => {
          const key = `${item.ruleId}:${item.eventKey}`;
          const selected = selectedItemKey === key;
          return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected }} testID={`add-maintenance-item-${item.ruleId}`} onPress={() => setSelectedItemKey(key)} style={[styles.item, { backgroundColor: colors.card, borderColor: selected ? colors.primary : colors.border }]}>
            <View style={[styles.itemIcon, { backgroundColor: selected ? colors.primary : colors.secondary }]}><Feather name={selected ? 'check' : 'tool'} size={16} color={selected ? colors.primaryForeground : colors.foreground} /></View>
            <View style={styles.flex}><Text style={[styles.itemTitle, { color: colors.foreground }]}>{item.item.label}</Text><Text style={[styles.help, { color: colors.mutedForeground }]}>{t(`maintenance.action.${item.action}`)}</Text></View>
          </Pressable>;
        })}
        <Pressable accessibilityRole="button" accessibilityLabel={t('maintenance.add.continue')} onPress={() => selectedItem ? setStep('mileage') : Alert.alert(t('maintenance.add.validationTitle'), t('maintenance.add.selectService'))} style={[styles.primaryButton, { backgroundColor: colors.primary }]}><Text style={[styles.primaryButtonText, { color: colors.primaryForeground }]}>{t('maintenance.add.continue')}</Text></Pressable>
      </View>}
      {step === 'mileage' && <View style={styles.section}>
        <Text style={[styles.heading, { color: colors.foreground }]}>{t('maintenance.add.confirmMileage')}</Text>
        <Text style={[styles.help, { color: colors.mutedForeground }]}>{t('maintenance.add.mileageHint')}</Text>
        {selectedItem && <View style={[styles.summary, { backgroundColor: colors.secondary }]}><Text style={[styles.itemTitle, { color: colors.foreground }]}>{selectedItem.item.label}</Text><Text style={[styles.help, { color: colors.mutedForeground }]}>{t(`maintenance.action.${selectedItem.action}`)}</Text></View>}
        <Text style={[styles.label, { color: colors.foreground }]}>{t('maintenance.mileage')}</Text>
        <TextInput accessibilityLabel={t('maintenance.mileage')} value={mileage} onChangeText={setMileage} keyboardType="numeric" style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card, textAlign: rtl ? 'right' : 'left' }]} />
        <Pressable accessibilityRole="button" accessibilityLabel={t('maintenance.saveCompletion')} testID="add-maintenance-save" onPress={() => void save()} disabled={saving} style={[styles.primaryButton, { backgroundColor: colors.primary }, saving && styles.disabled]}><Text style={[styles.primaryButtonText, { color: colors.primaryForeground }]}>{saving ? t('maintenance.saving') : t('maintenance.saveCompletion')}</Text></Pressable>
        <Text style={[styles.disclaimer, { color: colors.mutedForeground }]}>{t('maintenance.add.provenanceNotice')}</Text>
      </View>}
    </KeyboardAwareScrollView>
  );
}

function WorkshopStep({
  credential,
  onCredentialChange,
  onContinue,
  resolving,
  rtl,
  colors,
  t,
}: {
  credential: string;
  onCredentialChange: (value: string) => void;
  onContinue: () => void;
  resolving: boolean;
  rtl: boolean;
  colors: ReturnType<typeof useColors>;
  t: (key: string, values?: Record<string, string | number>) => string;
}) {
  return <View style={styles.section}>
    <Text style={[styles.heading, { color: colors.foreground }]}>{t('maintenance.add.selectWorkshop')}</Text>
    <Text style={[styles.help, { color: colors.mutedForeground }]}>{t('maintenance.add.workshopHint')}</Text>
    <View style={[styles.notice, { borderColor: colors.border, backgroundColor: colors.card }]}>
      <Feather name="camera-off" size={20} color={colors.mutedForeground} />
      <View style={styles.flex}><Text style={[styles.itemTitle, { color: colors.foreground }]}>{t('maintenance.add.cameraUnavailable')}</Text><Text style={[styles.help, { color: colors.mutedForeground }]}>{t('maintenance.add.cameraUnavailableBody')}</Text></View>
    </View>
    <Text style={[styles.label, { color: colors.foreground }]}>{t('maintenance.add.manualCredential')}</Text>
    <TextInput accessibilityLabel={t('maintenance.add.manualCredential')} value={credential} onChangeText={onCredentialChange} autoCapitalize="none" autoCorrect={false} placeholder={t('maintenance.add.manualCredentialPlaceholder')} placeholderTextColor={colors.mutedForeground} style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card, textAlign: rtl ? 'right' : 'left' }]} />
    <Text style={[styles.disclaimer, { color: colors.mutedForeground }]}>{t('maintenance.add.credentialPrivacy')}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={t('maintenance.add.continue')} testID="add-maintenance-workshop-continue" onPress={onContinue} disabled={resolving} style={[styles.primaryButton, { backgroundColor: colors.primary }, resolving && styles.disabled]}><Text style={[styles.primaryButtonText, { color: colors.primaryForeground }]}>{resolving ? t('maintenance.add.resolving') : t('maintenance.add.continue')}</Text></Pressable>
  </View>;
}

function ConfirmWorkshopStep({
  workshop,
  onContinue,
  colors,
  t,
}: {
  workshop: import('@workspace/api-client-react').WorkshopProfile | null;
  onContinue: () => void;
  colors: ReturnType<typeof useColors>;
  t: (key: string, values?: Record<string, string | number>) => string;
}) {
  return <View style={styles.section}>
    <Text style={[styles.heading, { color: colors.foreground }]}>{t('maintenance.add.confirmWorkshop')}</Text>
    <View style={[styles.notice, { borderColor: workshop ? colors.primary : colors.border, backgroundColor: colors.card }]}>
      <Feather name={workshop ? 'check-circle' : 'info'} size={20} color={workshop ? colors.success : colors.primary} />
      <View style={styles.flex}>{workshop ? <>
        <Text style={[styles.itemTitle, { color: colors.foreground }]}>{workshop.name}</Text>
        <Text style={[styles.association, { color: colors.primary }]}>{t('maintenance.add.workshopAssociatedNotVerified')}</Text>
      </> : <><Text style={[styles.itemTitle, { color: colors.foreground }]}>{t('maintenance.add.workshopNotResolved')}</Text><Text style={[styles.help, { color: colors.mutedForeground }]}>{t('maintenance.add.noWorkshopSelected')}</Text></>}</View>
    </View>
    <Text style={[styles.disclaimer, { color: colors.mutedForeground }]}>{workshop ? t('maintenance.add.associationConfirmed') : t('maintenance.add.associationDeferred')}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={t(workshop ? 'maintenance.add.continueWithWorkshop' : 'maintenance.add.continueWithoutWorkshop')} onPress={onContinue} style={[styles.primaryButton, { backgroundColor: colors.primary }]}><Text style={[styles.primaryButtonText, { color: colors.primaryForeground }]}>{t(workshop ? 'maintenance.add.continueWithWorkshop' : 'maintenance.add.continueWithoutWorkshop')}</Text></Pressable>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  header: { paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: 'Inter_700Bold', fontSize: 20 },
  subtitle: { marginHorizontal: 20, marginTop: 10, fontFamily: 'Inter_400Regular', fontSize: 13 },
  spacer: { width: 23 },
  progress: { height: 5, marginHorizontal: 20, marginTop: 22, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  stepLabels: { paddingHorizontal: 20, marginTop: 8, flexDirection: 'row', justifyContent: 'space-between', gap: 5 },
  stepLabel: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 10 },
  section: { padding: 20, gap: 14 },
  heading: { fontFamily: 'Inter_700Bold', fontSize: 23 },
  help: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontFamily: 'Inter_400Regular', fontSize: 14 },
  notice: { borderWidth: 1, borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'flex-start', gap: 11 },
  flex: { flex: 1, gap: 4 },
  item: { minHeight: 66, borderWidth: 1, borderRadius: 16, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 11 },
  itemIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  itemTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  summary: { borderRadius: 16, padding: 14, gap: 4 },
  primaryButton: { minHeight: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 5 },
  primaryButtonText: { fontFamily: 'Inter_700Bold', fontSize: 14 },
  disclaimer: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
  association: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  disabled: { opacity: 0.65 },
});