import React, { ReactNode } from 'react';
import { Platform, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';

export function Screen({
  children,
  scroll = true,
  contentContainerStyle,
}: {
  children: ReactNode;
  scroll?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { rtl } = useLocalization();
  const contentStyle = [
    styles.content,
    { paddingTop: insets.top + 18, paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 108), direction: rtl ? ('rtl' as const) : ('ltr' as const) },
    contentContainerStyle,
  ];
  if (!scroll) {
    return <View style={[styles.container, { backgroundColor: colors.background }, contentStyle]}>{children}</View>;
  }
  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={contentStyle}
      showsVerticalScrollIndicator={false}
      scrollEnabled
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 22 },
});