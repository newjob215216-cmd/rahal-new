import React from 'react';
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useGuestSession } from '@/context/GuestSessionContext';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';

export function GuestDataBanner() {
  const colors = useColors();
  const { t, rtl } = useLocalization();
  const { session, exitGuest } = useGuestSession();
  if (!session) return null;
  return (
    <View style={[styles.banner, { backgroundColor: colors.secondary, direction: rtl ? 'rtl' : 'ltr' }]}>
      <Feather name="smartphone" size={16} color={colors.primary} />
      <Text style={[styles.text, { color: colors.secondaryForeground, textAlign: rtl ? 'right' : 'left' }]}>
        {t('guest.temporaryNotice')}
      </Text>
      <Pressable testID="guest-language" accessibilityRole="button" accessibilityLabel={t('language.title')} onPress={() => router.push('/language')}>
        <Feather name="globe" size={20} color={colors.primary} />
        <Text style={{ color: colors.primary }}>{t('language.title')}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => void exitGuest().then(() => router.replace('/auth'))}>
        <Text style={{ color: colors.primary, textAlign: 'center' }}>{t('guest.exit')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { borderRadius: 14, padding: 13, flexDirection: 'row', alignItems: 'center', gap: 9 },
  text: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 19, textAlign: 'right' },
});