import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import { knownMotorcycleColor, MOTORCYCLE_COLORS, selectableMotorcycleColor } from '@/lib/motorcycleColors';

type Props = {
  value: string;
  onChange: (value: string) => void;
  label: string;
  testID?: string;
  disabled?: boolean;
};

export function MotorcycleColorPicker({ value, onChange, label, testID, disabled }: Props) {
  const colors = useColors();
  const { t, rtl } = useLocalization();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const known = knownMotorcycleColor(value);
  const displayed = known
    ? t(MOTORCYCLE_COLORS.find((item) => item.value === known)!.key)
    : value || t('catalog.optional');

  const choose = (next: string) => {
    if (!selectableMotorcycleColor(next)) return;
    onChange(next);
    setOpen(false);
  };

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{label}</Text>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: displayed }}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, flexDirection: rtl ? 'row-reverse' : 'row', opacity: disabled ? 0.5 : 1 }]}
      >
        <Text style={{ flex: 1, color: value ? colors.foreground : colors.mutedForeground, textAlign: rtl ? 'right' : 'left', fontSize: 14 }}>{displayed}</Text>
        <Feather name="chevron-down" size={18} color={colors.mutedForeground} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.sheet, { backgroundColor: colors.background, paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={[styles.header, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <Text style={[styles.title, { color: colors.foreground }]}>{label}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => setOpen(false)} hitSlop={12}>
                <Feather name="x" size={24} color={colors.foreground} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              {[{ value: '', label: t('catalog.optional') }, ...MOTORCYCLE_COLORS.map((item) => ({ value: item.value, label: t(item.key) }))].map((item) => (
                <Pressable
                  key={item.value}
                  testID={`color-option-${item.value || 'none'}`}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  onPress={() => choose(item.value)}
                  style={[styles.option, { borderBottomColor: colors.border, flexDirection: rtl ? 'row-reverse' : 'row' }]}
                >
                  <Text style={{ color: item.value === value ? colors.primary : colors.foreground, fontWeight: item.value === value ? '700' : '400', fontSize: 16 }}>{item.label}</Text>
                  {item.value === value && <Feather name="check" size={20} color={colors.primary} />}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { fontWeight: '600', fontSize: 12 },
  input: { minHeight: 50, borderWidth: 1, borderRadius: 12, alignItems: 'center', paddingHorizontal: 14, gap: 8 },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%', minHeight: '50%' },
  header: { padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontWeight: '700', fontSize: 18 },
  option: { paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'space-between' },
});