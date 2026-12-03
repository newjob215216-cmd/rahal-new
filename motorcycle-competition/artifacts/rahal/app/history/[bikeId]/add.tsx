import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import { useHistory } from '@/context/HistoryContext';
import { Screen } from '@/components/Screen';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { HistoryEventInputEventType } from '@workspace/api-client-react';

const YYYY_MM_DD_REGEX = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;

export default function AddHistoryEventScreen() {
  const { bikeId } = useLocalSearchParams<{ bikeId: string }>();
  const colors = useColors();
  const { t, rtl } = useLocalization();
  const { addEvent } = useHistory();

  const [type, setType] = useState<HistoryEventInputEventType>('DAMAGE');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [mileage, setMileage] = useState('');
  
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!title.trim()) {
      setError(t('maintenance.invalidCompletion'));
      return;
    }
    
    if (!description.trim()) {
      setError(t('history.add.descriptionRequired'));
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
      eventType: type,
      title: title.trim(),
      description: description.trim(),
      eventAt: parsedDate,
      mileage: parsedMileage,
    };
    
    try {
      await addEvent(bikeId, input);
      router.back();
    } catch (e: any) {
      setError(e.message || t('error.unknown'));
      setSaving(false);
    }
  };

  return (
    <Screen scroll={false}>
      <KeyboardAwareScrollViewCompat>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>
            {t('history.add.damage')}
          </Text>
          
          <View style={[styles.typeSelector, rtl && { flexDirection: 'row-reverse' }]}>
            {(['DAMAGE', 'INCIDENT', 'NOTE'] as const).map(tOpt => (
              <Pressable
                key={tOpt}
                style={[
                  styles.typeOption, 
                  { borderColor: colors.border },
                  type === tOpt && { backgroundColor: colors.primary, borderColor: colors.primary }
                ]}
                onPress={() => setType(tOpt)}
              >
                <Text style={[
                  styles.typeText, 
                  { color: type === tOpt ? colors.primaryForeground : colors.foreground }
                ]}>
                  {t(`history.event.${tOpt.toLowerCase()}`)}
                </Text>
              </Pressable>
            ))}
          </View>
          
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{t('history.add.titleLabel')}</Text>
            <TextInput
              style={[styles.input, { color: colors.foreground, borderColor: colors.border, textAlign: rtl ? 'right' : 'left' }]}
              value={title}
              onChangeText={setTitle}
              placeholder={t('history.add.titlePlaceholder')}
              placeholderTextColor={colors.mutedForeground}
            />
          </View>
          
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{t('history.add.descriptionLabel')}</Text>
            <TextInput
              style={[styles.textArea, { color: colors.foreground, borderColor: colors.border, textAlign: rtl ? 'right' : 'left' }]}
              value={description}
              onChangeText={setDescription}
              placeholder={t('history.add.descriptionPlaceholder')}
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={4}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{t('history.add.dateLabel')}</Text>
            <TextInput
              style={[styles.input, { color: colors.foreground, borderColor: colors.border, textAlign: rtl ? 'right' : 'left' }]}
              value={date}
              onChangeText={setDate}
              placeholder={t('history.add.datePlaceholder')}
              placeholderTextColor={colors.mutedForeground}
            />
          </View>
          
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{t('history.add.mileageLabel')}</Text>
            <TextInput
              style={[styles.input, { color: colors.foreground, borderColor: colors.border, textAlign: rtl ? 'right' : 'left' }]}
              value={mileage}
              onChangeText={setMileage}
              placeholder={t('history.add.mileagePlaceholder')}
              placeholderTextColor={colors.mutedForeground}
              keyboardType="numeric"
            />
          </View>
          
          {error ? (
            <View style={[styles.errorBox, { backgroundColor: colors.destructive }]}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
          
          <Pressable 
            style={[styles.saveBtn, { backgroundColor: colors.primary }, saving && { opacity: 0.7 }]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={[styles.saveText, { color: colors.primaryForeground }]}>
              {saving ? t('history.add.saving') : t('history.add.save')}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAwareScrollViewCompat>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 40, gap: 20 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 24 },
  typeSelector: { flexDirection: 'row', gap: 12 },
  typeOption: { flex: 1, paddingVertical: 10, borderWidth: 1, borderRadius: 8, alignItems: 'center' },
  typeText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  formGroup: { gap: 8 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
  },
  textArea: {
    minHeight: 100,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
  },
  errorBox: { padding: 12, borderRadius: 8 },
  errorText: { color: '#FFF', fontFamily: 'Inter_500Medium', fontSize: 14, textAlign: 'center' },
  saveBtn: {
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  saveText: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
});