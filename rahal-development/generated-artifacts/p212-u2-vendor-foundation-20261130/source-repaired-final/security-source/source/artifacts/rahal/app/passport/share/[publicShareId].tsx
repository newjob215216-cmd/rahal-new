import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import { passportPublicUrl } from '@/lib/passportShare';
import { getPublicMotorcyclePassportByPublicShareId, type Passport } from '@workspace/api-client-react';

/**
 * Native deep-link target for the public Passport action. The public share id
 * is not a motorcycle id and never enters private garage state. This route
 * loads the same read-only public JSON representation as the browser page.
 */
export default function PublicPassportDeepLink() {
  const { publicShareId } = useLocalSearchParams<{ publicShareId: string }>();
  const colors = useColors();
  const { t } = useLocalization();
  const url = passportPublicUrl({ publicShareId });
  const [passport, setPassport] = useState<Passport | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    setPassport(null);
    setUnavailable(false);
    if (!publicShareId || !url) {
      setUnavailable(true);
      return () => { active = false; };
    }
    void getPublicMotorcyclePassportByPublicShareId(publicShareId)
      .then((value) => {
        if (active) setPassport(value);
      })
      .catch(() => {
        if (active) setUnavailable(true);
      });
    return () => { active = false; };
  }, [publicShareId, url]);

  if (!passport && !unavailable) {
    return (
      <Screen contentContainerStyle={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 14 }}>
        <ActivityIndicator color={colors.primary} />
        <Text style={{ color: colors.foreground, fontSize: 18, fontWeight: '700', textAlign: 'center' }}>
          {t('passport.opening')}
        </Text>
      </Screen>
    );
  }

  const identity = passport?.identity;
  const visibleSections = passport
    ? Object.entries(passport.sections ?? {}).filter(([, value]) => value != null)
    : [];
  const sectionLabels: Record<string, string> = {
    maintenance: t('passport.setting.maintenance'),
    parts: t('passport.setting.parts'),
    expenses: t('passport.setting.expenses'),
    documents: t('passport.setting.documents'),
    damageIncidents: t('passport.setting.damageIncidents'),
    health: t('passport.setting.health'),
    ownershipHistory: t('passport.setting.ownershipHistory'),
    photos: t('passport.setting.photos'),
    history: t('passport.setting.history'),
  };

  return (
    <Screen contentContainerStyle={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
        {passport && identity ? (
          <>
            <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 20, backgroundColor: colors.card, gap: 6 }}>
              <Text style={{ color: colors.primary, fontSize: 14, fontWeight: '700' }}>{t('passport.title')}</Text>
              <Text style={{ color: colors.foreground, fontSize: 26, fontWeight: '800' }}>
                {identity.manufacturer} {identity.model}
              </Text>
              <Text style={{ color: colors.mutedForeground }}>
                {t('passport.motorcycleIdentity')}: {identity.publicId} · {identity.year}{identity.engine ? ` · ${identity.engine}` : ''} · {identity.currentMileage} km
              </Text>
              <Text style={{ color: colors.mutedForeground, marginTop: 6 }}>{passport.attribution}</Text>
            </View>
            {visibleSections.map(([name, value]) => (
              <View key={name} style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 18, backgroundColor: colors.card, gap: 8 }}>
                <Text style={{ color: colors.foreground, fontSize: 17, fontWeight: '700', textTransform: 'capitalize' }}>
                  {sectionLabels[name] ?? t('passport.publicSection')}
                </Text>
                {Array.isArray(value) ? (
                  value.length ? value.map((item, index) => (
                    <Text key={index} style={{ color: colors.mutedForeground }}>
                      {typeof item === 'object' ? Object.values(item as Record<string, unknown>).filter((entry) => entry != null && typeof entry !== 'object').join(' · ') : String(item)}
                    </Text>
                  )) : <Text style={{ color: colors.mutedForeground }}>—</Text>
                ) : (
                  <Text style={{ color: colors.mutedForeground }}>
                    {typeof value === 'object' ? Object.values(value as Record<string, unknown>).filter((entry) => entry != null && typeof entry !== 'object').join(' · ') : String(value)}
                  </Text>
                )}
              </View>
            ))}
          </>
        ) : (
          <View style={{ alignItems: 'center', paddingVertical: 80, gap: 10 }}>
            <Text style={{ color: colors.foreground, fontSize: 20, fontWeight: '700', textAlign: 'center' }}>
              {t('passport.linkUnavailable')}
            </Text>
          </View>
        )}
        {url ? (
          <Pressable onPress={() => void Linking.openURL(url)} accessibilityRole="button" style={{ alignItems: 'center', padding: 14 }}>
            <Text style={{ color: colors.primary, fontWeight: '600' }}>{t('passport.openInBrowser')}</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => router.back()} accessibilityRole="button" style={{ alignItems: 'center', padding: 10 }}>
          <Text style={{ color: colors.mutedForeground }}>{t('common.cancel')}</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}