import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { useGuestSession } from '@/context/GuestSessionContext';
import { useColors } from '@/hooks/useColors';

export default function GuestEntryScreen() {
  const colors = useColors();
  const { enterGuest, isReady, storageError } = useGuestSession();
  const [entryError, setEntryError] = useState<string | null>(null);
  const [entering, setEntering] = useState(false);
  const started = useRef(false);

  const enter = async () => {
    if (entering) return;
    setEntering(true);
    setEntryError(null);
    try {
      await enterGuest();
      router.replace('/(tabs)' as never);
    } catch (error) {
      setEntryError(error instanceof Error ? error.message : 'تعذر بدء وضع الضيف.');
    } finally {
      setEntering(false);
    }
  };

  useEffect(() => {
    if (!isReady || storageError || started.current) return;
    started.current = true;
    void enter();
  }, [isReady, storageError]);

  const visibleError = storageError ?? entryError;
  return (
    <Screen contentContainerStyle={styles.content}>
      <View style={[styles.icon, { backgroundColor: colors.secondary }]}>
        {visibleError ? <Text style={{ color: colors.destructive, fontSize: 24 }}>!</Text> : <ActivityIndicator color={colors.primary} />}
      </View>
      <Text style={[styles.title, { color: colors.foreground }]}>
        {visibleError ? 'تعذر بدء وضع الضيف' : 'جارٍ تجهيز رحالك'}
      </Text>
      {visibleError ? (
        <>
          <Text accessibilityRole="alert" style={[styles.message, { color: colors.mutedForeground }]}>{visibleError}</Text>
          <Pressable accessibilityRole="button" onPress={() => void enter()} style={[styles.retry, { backgroundColor: colors.primary }]}>
            <Text style={[styles.retryText, { color: colors.primaryForeground }]}>حاول مرة أخرى</Text>
          </Pressable>
        </>
      ) : (
        <Text style={[styles.message, { color: colors.mutedForeground }]}>جارٍ فتح الصفحة الرئيسية للضيف…</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 14 },
  icon: { width: 58, height: 58, borderRadius: 29, justifyContent: 'center', alignItems: 'center' },
  title: { fontFamily: 'Inter_700Bold', fontSize: 22, textAlign: 'center' },
  message: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, textAlign: 'center' },
  retry: { minHeight: 46, borderRadius: 12, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, marginTop: 4 },
  retryText: { fontFamily: 'Inter_700Bold', fontSize: 14 },
});