import { Feather } from "@expo/vector-icons";
import { bootstrapAccount } from "@workspace/api-client-react";
import { useAuth, useUser } from "@clerk/expo";
import { router } from "expo-router";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Screen } from "@/components/Screen";
import { LocaleCode, SUPPORTED_LANGUAGES, useLocalization } from "@/localization";
import { useColors } from "@/hooks/useColors";

export default function LanguageScreen() {
  const colors = useColors();
  const { locale, language, rtl, setLocale, t } = useLocalization();
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const [saving, setSaving] = useState<LocaleCode | null>(null);

  const chooseLanguage = async (nextLocale: LocaleCode) => {
    if (nextLocale === locale || saving) return;
    setSaving(nextLocale);
    await setLocale(nextLocale);
    if (isSignedIn && user?.primaryEmailAddress?.emailAddress) {
      await bootstrapAccount({
        email: user.primaryEmailAddress.emailAddress,
        fullName: [user.firstName, user.lastName].filter(Boolean).join(" ") || undefined,
        preferredLocale: nextLocale === "ar-SA" ? "sa" : nextLocale,
      }).catch(() => undefined);
    }
    setSaving(null);
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable testID="close-language" onPress={() => router.back()} hitSlop={12}>
          <Feather name={rtl ? "arrow-right" : "arrow-left"} size={22} color={colors.foreground} />
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={[styles.kicker, { color: colors.primary }]}>{t("language.settings")}</Text>
          <Text style={[styles.title, { color: colors.foreground }]}>{t("language.title")}</Text>
        </View>
      </View>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>{t("language.choose")}</Text>
      <View style={[styles.list, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {SUPPORTED_LANGUAGES.map((item) => {
          const selected = item.code === locale;
          return (
            <Pressable
              key={item.code}
              testID={`language-${item.code}`}
              onPress={() => void chooseLanguage(item.code)}
              style={({ pressed }) => [styles.row, { opacity: pressed || saving === item.code ? 0.7 : 1 }]}
            >
              <View style={styles.languageCopy}>
                <Text style={[styles.nativeName, { color: colors.foreground }]}>{item.nativeName}</Text>
                 {locale === "en" || locale === "tr" ? <Text style={[styles.englishName, { color: colors.mutedForeground }]}>{item.englishName}</Text> : null}
              </View>
              {selected ? <Feather name="check" size={20} color={colors.primary} /> : null}
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.note, { backgroundColor: colors.secondary }]}>
        <Feather name={rtl ? "align-right" : "globe"} size={17} color={colors.primary} />
        <Text style={[styles.noteText, { color: colors.secondaryForeground }]}>{t("language.note")}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 15 },
  headerCopy: { gap: 5 },
  kicker: { fontFamily: "Inter_700Bold", fontSize: 11, letterSpacing: 1.8 },
  title: { fontFamily: "Inter_700Bold", fontSize: 28, letterSpacing: -0.8 },
  subtitle: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 21 },
  list: { borderRadius: 18, borderWidth: 1, paddingHorizontal: 15 },
  row: { minHeight: 62, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: "rgba(127, 127, 127, 0.12)" },
  languageCopy: { gap: 3 },
  nativeName: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  englishName: { fontFamily: "Inter_400Regular", fontSize: 11 },
  note: { padding: 15, borderRadius: 17, flexDirection: "row", alignItems: "flex-start", gap: 10 },
  noteText: { flex: 1, fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 18 },
});