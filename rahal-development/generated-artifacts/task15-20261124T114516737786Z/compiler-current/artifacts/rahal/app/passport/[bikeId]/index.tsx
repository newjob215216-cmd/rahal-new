import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, ActivityIndicator, Platform, Share, Alert, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useAuth } from '@clerk/expo';
import { usePassport } from '@/context/PassportContext';
import { useGarage } from '@/context/GarageContext';
import { Screen } from '@/components/Screen';
import { useLocalization } from '@/localization';
import { useColors } from '@/hooks/useColors';
import { Ionicons, Feather } from '@expo/vector-icons';
import { PassportShareMetadataStatus } from '@workspace/api-client-react';
import { customFetch, type Passport } from '@workspace/api-client-react';
import QRCode from 'react-native-qrcode-svg';
import { copyPassportUrl, passportPublicUrl } from '@/lib/passportShare';
import { passportAvailable } from '@/lib/passportPhase10';

function SignedInPassportPreviewScreen() {
  const { bikeId } = useLocalSearchParams<{ bikeId: string }>();
  const { refresh, stateFor, isLoading, isOffline, lastError, authorizeShare, isCurrent, sessionKey } = usePassport();
  const { motorcycles } = useGarage();
  const { t, rtl } = useLocalization();
  const colors = useColors();
  const [refreshError, setRefreshError] = React.useState(false);
  const [shareError, setShareError] = React.useState(false);
  const { width } = useWindowDimensions();

  const motorcycle = motorcycles.find(m => m.id === bikeId);
  const state = stateFor(bikeId);
  
  useEffect(() => {
    refresh(bikeId).catch(() => setRefreshError(true));
  }, [bikeId, refresh, sessionKey]);

  if (isLoading && !state?.preview) {
    return (
      <Screen>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>{t('passport.loading')}</Text>
        </View>
      </Screen>
    );
  }

  if (!passportAvailable(state)) {
    return <Screen><View style={styles.center} testID="passport-unavailable">
      <Text style={{ color: colors.mutedForeground }}>
        {state?.availability === 'checking' ? t('passport.loading') : isOffline ? t('passport.offline') : t('passport.error')}
      </Text>
      <Pressable testID="passport-retry" onPress={() => {
        setRefreshError(false);
        void refresh(bikeId).catch(() => setRefreshError(true));
      }}><Text style={{ color: colors.primary }}>{t('common.retry')}</Text></Pressable>
    </View></Screen>;
  }

  const preview = state?.preview;
  const shares = state?.shares || [];
  const activeShares = shares.filter(s => s.status === PassportShareMetadataStatus.ACTIVE);
  const authoritativeUnavailable = (!!lastError || refreshError) && !state;
  const activeUrl = !state?.stale ? activeShares.map(s => s.canonicalUrl && passportPublicUrl({
    ...s, permanentPublicId: state?.preview?.identity.publicId,
  })).find((url): url is string => !!url) : undefined;

  const sharePassport = async () => {
    if (!activeUrl) return;
    setShareError(false);
    try {
      const selected = activeShares.find(share => share.canonicalUrl === activeUrl);
      if (!selected) return;
      const authorized = await authorizeShare(bikeId, selected);
      if (!isCurrent(authorized.context)) return;
      if (Platform.OS === 'web') await copyPassportUrl(authorized.url);
      else await Share.share({ url: authorized.url, message: authorized.url });
    } catch { setShareError(true); }
  };
  const copyLink = async () => {
    if (!activeUrl) return;
    setShareError(false);
    try {
      const selected = activeShares.find(share => share.canonicalUrl === activeUrl);
      if (!selected) return;
      const authorized = await authorizeShare(bikeId, selected);
      if (!isCurrent(authorized.context)) return;
      await copyPassportUrl(authorized.url);
      if (isCurrent(authorized.context) && Platform.OS !== 'web') Alert.alert(t('passport.copyLink') as string, t('passport.linkCopied') as string);
    } catch { setShareError(true); }
  };

  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => router.back()}>
          <Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>{t('passport.title')}</Text>
        <View style={{ width: 24 }} />
      </View>

      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>{t('passport.subtitle')}</Text>
      <View style={[styles.relationshipCard, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
        <Feather name="info" size={16} color={colors.primary} />
        <Text style={[styles.relationshipText, { color: colors.mutedForeground }]}>{t('passport.saleRelationship')}</Text>
      </View>

      {isOffline && state?.stale && (
        <View style={[styles.offlineBanner, { backgroundColor: colors.secondary }]}>
          <Feather name="wifi-off" size={14} color={colors.mutedForeground} />
          <Text style={[styles.offlineText, { color: colors.mutedForeground }]}>{t('passport.offline')}</Text>
        </View>
      )}
      {(lastError || refreshError) && !state && (
        <View style={[styles.errorBanner, { backgroundColor: colors.destructive + '15' }]}>
          <Text style={[styles.errorText, { color: colors.destructive }]}>{t('passport.error')}</Text>
          <Pressable testID="passport-retry" onPress={() => {
            setRefreshError(false);
            refresh(bikeId).catch(() => setRefreshError(true));
          }}>
            <Text style={[styles.link, { color: colors.primary }]}>{t('common.retry')}</Text>
          </Pressable>
        </View>
      )}

      <View style={[styles.shareCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.shareCardHeader}>
          <View style={[styles.iconBox, { backgroundColor: colors.secondary }]}>
            <Feather name="share-2" size={18} color={colors.primary} />
          </View>
          <View style={styles.flex}>
            <Text style={[styles.shareCardTitle, { color: colors.foreground }]}>
              {activeShares.length > 0 ? (t('passport.activeSharesCount') as string)?.replace('{count}', activeShares.length.toString()) : t('passport.noShares')}
            </Text>
          </View>
        </View>
        {activeUrl && (
          <View style={{ alignItems: 'center', gap: 12, paddingVertical: 16 }}>
            <View style={{ padding: 18, backgroundColor: '#fff' }} accessibilityLabel={t('passport.qrCode') as string}>
              <QRCode value={activeUrl} size={Math.min(210, Math.max(140, width - 120))} backgroundColor="#ffffff" color="#000000" />
            </View>
            <Text selectable accessibilityLabel={activeUrl} style={{ color: colors.foreground, textAlign: 'center' }}>{activeUrl}</Text>
            <Pressable testID="passport-share-active" accessibilityRole="button" onPress={() => void sharePassport()}
              style={[styles.manageButton, { backgroundColor: colors.primary }]}>
              <Text style={[styles.manageButtonText, { color: colors.primaryForeground }]}>{t('passport.shareNow')}</Text>
            </Pressable>
            <Pressable testID="passport-copy-active" accessibilityRole="button" onPress={() => void copyLink()}>
              <Text style={{ color: colors.primary }}>{t('passport.copyLink')}</Text>
            </Pressable>
          </View>
        )}
        {shareError && <Text style={{ color: colors.destructive }}>{t('passport.shareUnavailable')}</Text>}
        <Pressable
          testID="passport-share"
          accessibilityRole="button"
          accessibilityLabel={activeShares.length > 0 ? t('passport.viewActive') : t('passport.newShare')}
          disabled={authoritativeUnavailable}
          style={[styles.manageButton, { backgroundColor: colors.primary, opacity: authoritativeUnavailable ? 0.5 : 1 }]}
          onPress={() => router.push({ pathname: '/passport/[bikeId]/share', params: { bikeId } } as never)}
        >
          <Text style={[styles.manageButtonText, { color: colors.primaryForeground }]}>
            {activeShares.length > 0 ? t('passport.viewActive') : t('passport.newShare')}
          </Text>
        </Pressable>
      </View>
      <View style={[styles.saleCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.saleHeading}>
          <Feather name="tag" size={17} color={colors.primary} />
          <Text style={[styles.shareCardTitle, { color: colors.foreground }]}>{t('sale.title')}</Text>
        </View>
        <Text style={[styles.relationshipText, { color: colors.mutedForeground }]}>{t('sale.relationship')}</Text>
        <Pressable
          testID="passport-sale"
          accessibilityRole="button"
          accessibilityLabel={t('sale.title')}
          disabled={authoritativeUnavailable}
          style={[styles.manageButton, { backgroundColor: colors.secondary, opacity: authoritativeUnavailable ? 0.5 : 1 }]}
          onPress={() => router.push({ pathname: '/sale/[bikeId]', params: { bikeId } } as never)}
        >
          <Text style={[styles.manageButtonText, { color: colors.foreground }]}>{t('sale.title')}</Text>
        </Pressable>
      </View>

      <Text style={[styles.sectionHeading, { color: colors.foreground }]}>{t('passport.previewDesc')}</Text>
      
      {!preview ? (
        <View style={[styles.emptyPreview, { borderColor: colors.border }]}>
          <Feather name="book" size={24} color={colors.mutedForeground} />
          <Text style={[styles.emptyPreviewText, { color: colors.mutedForeground }]}>{t('passport.emptyPreview')}</Text>
        </View>
      ) : (
        <View style={styles.previewContainer}>
          <View style={[styles.identityCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.identityName, { color: colors.foreground }]}>
              {preview.identity.manufacturer} {preview.identity.model}
            </Text>
            <Text style={[styles.identityMeta, { color: colors.mutedForeground }]}>
              {t('passport.mileage', {
                year: preview.identity.year,
                mileage: preview.identity.currentMileage,
              })}
            </Text>
            {preview.identity.engine && (
              <Text style={[styles.identityMeta, { color: colors.mutedForeground }]}>{preview.identity.engine}</Text>
            )}
            <Text style={[styles.identityId, { color: colors.mutedForeground }]}>{t('passport.motorcycleIdentity')}: {preview.identity.publicId}</Text>
          </View>
          
          <Text style={[styles.sectionHeading, { color: colors.foreground }]}>{t('passport.enabledSections')}</Text>
          {Object.keys(preview.sections || {}).length === 0 ? (
            <Text style={[styles.identityMeta, { color: colors.mutedForeground, marginTop: 8 }]}>{t('passport.noSections')}</Text>
          ) : (
            <View style={styles.sectionsList}>
              {Object.keys(preview.sections || {}).map((sectionKey) => (
                <View key={sectionKey} style={[styles.sectionItem, { backgroundColor: colors.secondary }]}>
                  <Feather name="check" size={14} color={colors.primary} />
                  <Text style={[styles.sectionItemText, { color: colors.foreground }]}>
                    {t(`passport.setting.${sectionKey}` as any)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}
    </Screen>
  );
}

export default function PassportRoute() {
  const { isSignedIn } = useAuth();
  const params = useLocalSearchParams<{ share?: string }>();
  const hasShareQuery = typeof params.share === 'string';
  return Platform.OS === 'web' && (!isSignedIn || hasShareQuery)
    ? <PublicPassportWeb />
    : <SignedInPassportPreviewScreen />;
}

function PublicPassportWeb() {
  const { bikeId, share } = useLocalSearchParams<{ bikeId?: string; share?: string }>();
  const colors = useColors();
  const { t, formatPercent } = useLocalization();
  const [passport, setPassport] = React.useState<Passport | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(false);
  const [loadedKey, setLoadedKey] = React.useState('');
  const publicId = typeof bikeId === 'string' ? bikeId : '';
  const publicShareId = typeof share === 'string' && /^RPS-[A-Za-z0-9_-]{16,32}$/.test(share) ? share : '';

  React.useEffect(() => {
    const requestKey = `${publicId}|${publicShareId}`;
    setPassport(null);
    setLoadedKey('');
    setError(false);
    setLoading(Boolean(publicShareId));
    if (!publicShareId) return;
    let active = true;
    void customFetch<Passport>(`/api/passport/s/${encodeURIComponent(publicShareId)}.json`, { responseType: 'json' })
      .then((value) => {
        if (active && value.identity?.publicId === publicId) {
          setPassport(value);
          setLoadedKey(requestKey);
        }
        else if (active) setError(true);
      })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [publicId, publicShareId]);

  if (!publicShareId) {
    return <PublicPassportShell colors={colors} title={t('passport.publicTitle')} body={t('passport.publicLinkHelp')} />;
  }
  if (loading) return <PublicPassportShell colors={colors} title={t('passport.publicVerifying')} body={t('passport.publicVerifyingBody')} />;
  const visiblePassport = loadedKey === `${publicId}|${publicShareId}` ? passport : null;
  if (error || !visiblePassport) return <PublicPassportShell colors={colors} title={t('passport.publicUnavailable')} body={t('passport.publicUnavailableBody')} />;

  const sections = visiblePassport.sections ?? {};
  const maintenance = Array.isArray(sections.maintenance) ? sections.maintenance : [];
  const health = sections.health && typeof sections.health === 'object' ? sections.health as Record<string, unknown> : null;
  const healthStatusKeys: Record<string, 'health.status.EXCELLENT' | 'health.status.GOOD' | 'health.status.FAIR' | 'health.status.ATTENTION_REQUIRED' | 'health.status.CRITICAL'> = {
    EXCELLENT: 'health.status.EXCELLENT',
    GOOD: 'health.status.GOOD',
    FAIR: 'health.status.FAIR',
    ATTENTION_REQUIRED: 'health.status.ATTENTION_REQUIRED',
    CRITICAL: 'health.status.CRITICAL',
  };
  const healthStatusKey = health && typeof health.overallStatus === 'string' && Object.prototype.hasOwnProperty.call(healthStatusKeys, health.overallStatus)
    ? healthStatusKeys[health.overallStatus]
    : undefined;
  const publicHealthStatus = healthStatusKey
    ? t(healthStatusKey)
    : health?.overallStatus === 'INSUFFICIENT_EVIDENCE' ? t('health.insufficient') : null;
  const publicHealthDetails = health ? [
    publicHealthStatus ? `${t('passport.publicStatus')}: ${publicHealthStatus}` : null,
    typeof health.evidenceCoverage === 'number' && Number.isFinite(health.evidenceCoverage) && health.evidenceCoverage >= 0 && health.evidenceCoverage <= 100
      ? `${t('health.coverage')}: ${formatPercent(health.evidenceCoverage)}`
      : null,
    typeof health.confidence === 'number' && Number.isFinite(health.confidence) && health.confidence >= 0 && health.confidence <= 100
      ? `${t('health.confidence')}: ${formatPercent(health.confidence)}`
      : null,
  ].filter(Boolean).join(' · ') : '';
  return (
    <ScrollView contentContainerStyle={[styles.publicContainer, { backgroundColor: colors.background }]}>
      <View style={[styles.publicCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.publicKicker, { color: colors.primary }]}>{t('passport.publicKicker')}</Text>
        <Text style={[styles.publicTitle, { color: colors.foreground }]}>{visiblePassport.identity.manufacturer} {visiblePassport.identity.model}</Text>
        <Text style={[styles.identityMeta, { color: colors.mutedForeground }]}>{t('passport.motorcycleIdentity')}: {visiblePassport.identity.publicId} · {visiblePassport.identity.year}</Text>
        <Text style={[styles.publicBody, { color: colors.mutedForeground }]}>{t('passport.publicVerifiedBody')}</Text>
      </View>
      {maintenance.length ? <View style={[styles.publicCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.publicSection, { color: colors.foreground }]}>{t('passport.setting.maintenance')}</Text>
        {maintenance.slice(0, 20).map((record: any, index) => <View key={`${String(record.completedAt)}-${index}`} style={styles.serviceRow}>
          <Text style={[styles.publicBody, { color: colors.foreground }]}>{record.work ?? t('passport.publicServiceRecord')}</Text>
          <Text style={[styles.serviceMeta, { color: colors.mutedForeground }]}>{[record.completedAt ? new Date(record.completedAt).toLocaleDateString() : null, record.mileage != null ? `${record.mileage} km` : null, record.provenance === 'OWNER_REPORTED' ? t('passport.provenance.ownerReported') : record.provenance === 'WORKSHOP_VERIFIED' ? t('passport.provenance.workshopVerified') : record.provenance === 'WORKSHOP_ASSOCIATED' ? t('passport.provenance.workshopAssociated') : record.provenance === 'DOCUMENT_VERIFIED' ? t('history.provenance.document_verified') : null, record.workshopId && record.provenance !== 'WORKSHOP_ASSOCIATED' && record.provenance !== 'WORKSHOP_VERIFIED' ? t('passport.provenance.workshopAssociated') : null].filter(Boolean).join(' · ')}</Text>
        </View>)}
      </View> : null}
      {health ? <View style={[styles.publicCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.publicSection, { color: colors.foreground }]}>{t('passport.setting.health')}</Text>
        <Text style={[styles.publicBody, { color: colors.mutedForeground }]}>{publicHealthDetails || t('passport.publicEvidenceBody')}</Text>
      </View> : null}
      {Object.entries(sections).filter(([name, value]) => value != null && name !== 'maintenance' && name !== 'health').map(([name, value]) => (
        <View key={name} style={[styles.publicCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.publicSection, { color: colors.foreground }]}>{t(`passport.setting.${name}`)}</Text>
          <Text style={[styles.publicBody, { color: colors.mutedForeground }]}>{Array.isArray(value) ? t('passport.publicRecordCount', { count: value.length }) : typeof value === 'object' ? t('passport.publicEvidenceBody') : String(value)}</Text>
        </View>
      ))}
      <Text style={[styles.publicFooter, { color: colors.mutedForeground }]}>{visiblePassport.attribution ?? t('passport.publicAttribution')}</Text>
    </ScrollView>
  );
}

function PublicPassportShell({ colors, title, body }: { colors: ReturnType<typeof useColors>; title: string; body: string }) {
  const { t } = useLocalization();
  return <ScrollView contentContainerStyle={[styles.publicContainer, { backgroundColor: colors.background }]}><View style={[styles.publicCard, { backgroundColor: colors.card, borderColor: colors.border }]}><Text style={[styles.publicKicker, { color: colors.primary }]}>{t('passport.publicKicker')}</Text><Text style={[styles.publicTitle, { color: colors.foreground }]}>{title}</Text><Text style={[styles.publicBody, { color: colors.mutedForeground }]}>{body}</Text></View></ScrollView>;
}

const styles = StyleSheet.create({
  container: { paddingBottom: 40, gap: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, minHeight: 200 },
  loadingText: { fontFamily: 'Inter_500Medium', fontSize: 14 },
  link: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 18 },
  subtitle: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20 },
  offlineBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 8 },
  offlineText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  errorBanner: { padding: 12, borderRadius: 8, gap: 8 },
  errorText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  shareCard: { padding: 16, borderRadius: 16, borderWidth: 1, gap: 16 },
  relationshipCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 13, borderRadius: 12, borderWidth: 1 },
  relationshipText: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
  saleCard: { padding: 14, borderRadius: 16, borderWidth: 1, gap: 10 },
  saleHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shareCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  flex: { flex: 1 },
  shareCardTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  manageButton: { height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  manageButtonText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  sectionHeading: { fontFamily: 'Inter_700Bold', fontSize: 16, marginTop: 8 },
  emptyPreview: { padding: 32, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', gap: 12 },
  emptyPreviewText: { fontFamily: 'Inter_500Medium', fontSize: 14 },
  previewContainer: { gap: 16 },
  identityCard: { padding: 16, borderRadius: 16, borderWidth: 1, gap: 4 },
  identityName: { fontFamily: 'Inter_700Bold', fontSize: 18 },
  identityMeta: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  identityId: { fontFamily: 'Inter_400Regular', fontSize: 11, marginTop: 8, opacity: 0.7 },
  sectionsList: { gap: 8 },
  sectionItem: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 12 },
  sectionItemText: { fontFamily: 'Inter_500Medium', fontSize: 14 },
  publicContainer: { flexGrow: 1, paddingTop: 80, paddingBottom: 34, paddingHorizontal: 20, gap: 14, maxWidth: 760, width: '100%', alignSelf: 'center' },
  publicCard: { borderWidth: 1, borderRadius: 16, padding: 18, gap: 8 },
  publicKicker: { fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
  publicTitle: { fontSize: 26, fontWeight: '800' },
  publicSection: { fontSize: 18, fontWeight: '800', textTransform: 'capitalize' },
  publicBody: { fontSize: 15, lineHeight: 22 },
  publicFooter: { fontSize: 13, textAlign: 'center', paddingVertical: 12 },
  serviceRow: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#94A3B8', paddingTop: 9, marginTop: 9 },
  serviceMeta: { fontSize: 13, lineHeight: 19, marginTop: 3 },
});