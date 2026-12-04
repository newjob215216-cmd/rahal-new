import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Switch, Alert, Platform, Share, ActivityIndicator, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { usePassport } from '@/context/PassportContext';
import { Screen } from '@/components/Screen';
import { useLocalization } from '@/localization';
import { useColors } from '@/hooks/useColors';
import { Ionicons, Feather } from '@expo/vector-icons';
import {
  PassportShareCreateRequest,
  PassportShareIssuedProfile,
  PassportShareMetadataStatus,
  PassportSharePatchRequest
} from '@workspace/api-client-react';
import { validateShareExpiration, passportAvailable, type PassportWork } from '@/lib/passportPhase10';
import QRCode from 'react-native-qrcode-svg';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { copyPassportUrl, passportPublicUrl, type PassportPublicShare } from '@/lib/passportShare';

const SHARE_PROFILES = [
  { value: PassportShareIssuedProfile.PASSPORT_BASIC, labelKey: 'passport.basic', descKey: 'passport.basicDesc' },
  { value: PassportShareIssuedProfile.PASSPORT_FULL, labelKey: 'passport.full', descKey: 'passport.fullDesc' },
  { value: PassportShareIssuedProfile.PRIVATE, labelKey: 'passport.private', descKey: 'passport.privateDesc' },
] as const;

const TOGGLE_SETTINGS = [
  'maintenance',
  'parts',
  'expenses',
  'documents',
  'damageIncidents',
  'health',
  'ownershipHistory',
  'photos'
] as const;

export default function PassportShareModal() {
  const { bikeId } = useLocalSearchParams<{ bikeId: string }>();
  const { stateFor, refresh, createShare, updateShare, revokeShare, isLoading, lastError, authorizeShare, isCurrent, sessionKey } = usePassport();
  const { t, rtl } = useLocalization();
  const colors = useColors();
  const { width: windowWidth } = useWindowDimensions();
  const qrSize = Math.min(240, Math.max(160, windowWidth - 116));
  
  const state = stateFor(bikeId);
  const shares = state?.shares || [];
  
  const [view, setView] = useState<'list' | 'create' | 'edit'>('list');
  const [editingShareId, setEditingShareId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form state
  const [profile, setProfile] = useState<PassportShareIssuedProfile>(PassportShareIssuedProfile.PASSPORT_BASIC);
  const [settings, setSettings] = useState<Record<string, boolean>>({});
  const [expiresInDays, setExpiresInDays] = useState<number | undefined>(30); // Default 30 days
  const [newShare, setNewShare] = useState<(PassportPublicShare & { cacheContext: PassportWork }) | null>(null);
  const qrRef = React.useRef<{ toDataURL: (callback: (value: string) => void) => void } | null>(null);

  const activeShares = shares.filter(s => s.status === PassportShareMetadataStatus.ACTIVE);
  const inactiveShares = shares.filter(s => s.status !== PassportShareMetadataStatus.ACTIVE);
  const primaryShare = activeShares.find(s => s.canonicalUrl && passportPublicUrl(s as PassportPublicShare));
  const [refreshing, setRefreshing] = useState(true);

  React.useEffect(() => {
    let mounted = true;
    setRefreshing(true);
    refresh(bikeId).catch(() => {
      if (mounted) setErrorMsg(t('passport.error') as string);
    }).finally(() => {
      if (mounted) setRefreshing(false);
    });
    return () => { mounted = false; };
  }, [bikeId, refresh, sessionKey]);

  React.useEffect(() => {
    if (!passportAvailable(state)) {
      setNewShare(null);
      setEditingShareId(null);
      setView('list');
    }
  }, [state?.availability, sessionKey, bikeId]);
  const visibleNewShare = newShare && isCurrent(newShare.cacheContext) ? newShare : null;

  const resetForm = () => {
    setProfile(PassportShareIssuedProfile.PASSPORT_BASIC);
    setSettings({
      maintenance: false,
      parts: false,
      expenses: false,
      documents: false,
      damageIncidents: false,
      health: false,
      ownershipHistory: false,
      photos: false,
    });
    setExpiresInDays(30);
    setErrorMsg(null);
     setNewShare(null);
  };

  const handleCreate = async () => {
    if (profile === PassportShareIssuedProfile.PRIVATE) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const validatedExpires = validateShareExpiration(expiresInDays);
      const request: PassportShareCreateRequest = {
        operationId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        profile: profile as any,
        expiresInDays: validatedExpires,
        sections: {
          maintenance: !!settings.maintenance,
          parts: !!settings.parts,
          expenses: !!settings.expenses,
          documents: !!settings.documents,
          damageIncidents: !!settings.damageIncidents,
          health: !!settings.health,
          ownershipHistory: !!settings.ownershipHistory,
          photos: !!settings.photos,
        }
      };
      const result = await createShare(bikeId, request);
       if (!isCurrent(result.cacheContext)) return;
       const publicShare = {
         publicShareId: result.publicShareId,
         canonicalUrl: result.canonicalUrl,
         shareId: result.shareId,
           permanentPublicId: stateFor(bikeId)?.preview?.identity.publicId,
           cacheContext: result.cacheContext,
        } satisfies PassportPublicShare & { cacheContext: PassportWork };
        if (result.canonicalUrl && passportPublicUrl(publicShare)) {
         setNewShare(publicShare);
      } else {
         setErrorMsg(t('passport.linkUnavailable') as string);
        setView('list');
      }
    } catch (e: any) {
      setErrorMsg(e.message || t('passport.error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingShareId) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const updateSettings: PassportSharePatchRequest = {
        profile: profile as any,
        sections: {
          maintenance: !!settings.maintenance,
          parts: !!settings.parts,
          expenses: !!settings.expenses,
          documents: !!settings.documents,
          damageIncidents: !!settings.damageIncidents,
          health: !!settings.health,
          ownershipHistory: !!settings.ownershipHistory,
          photos: !!settings.photos,
        }
      };
      await updateShare(bikeId, editingShareId, updateSettings);
      setView('list');
    } catch (e: any) {
      setErrorMsg(e.message || t('passport.error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmRevoke = (shareId: string) => {
    if (Platform.OS === 'web') {
      if (window.confirm(t('passport.revokeConfirm') as string)) {
        void execRevoke(shareId);
      }
    } else {
      Alert.alert(
        t('passport.revokeShare') as string,
        t('passport.revokeConfirm') as string,
        [
          { text: t('common.cancel') as string, style: 'cancel' },
          { text: t('passport.revokeShare') as string, style: 'destructive', onPress: () => void execRevoke(shareId) }
        ]
      );
    }
  };

  const execRevoke = async (shareId: string) => {
    setIsSubmitting(true);
    try {
      await revokeShare(bikeId, shareId);
      if (view === 'edit') setView('list');
    } catch (e: any) {
      setErrorMsg(e.message || t('passport.error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const shareNative = async (share: PassportPublicShare) => {
    const url = passportPublicUrl(share);
    if (!url) {
      setErrorMsg(t('passport.linkUnavailable') as string);
      return;
    }
    try {
      const authorized = await authorizeShare(bikeId, share);
      if (!isCurrent(authorized.context)) return;
      if (Platform.OS === 'web') {
        await copyPassportUrl(authorized.url);
        if (isCurrent(authorized.context)) globalThis.alert?.(t('passport.linkCopied') as string);
      } else {
        await Share.share({ url: authorized.url, message: authorized.url });
      }
    } catch { setErrorMsg(t('passport.shareUnavailable') as string); }
  };

  const copyLink = async (share: PassportPublicShare) => {
    const url = passportPublicUrl(share);
    if (!url) { setErrorMsg(t('passport.linkUnavailable') as string); return; }
    try {
      const authorized = await authorizeShare(bikeId, share);
      if (!isCurrent(authorized.context)) return;
      await copyPassportUrl(authorized.url);
      if (!isCurrent(authorized.context)) return;
      if (Platform.OS === 'web') globalThis.alert?.(t('passport.linkCopied') as string);
      else Alert.alert(t('passport.copyLink') as string, t('passport.linkCopied') as string);
    } catch { setErrorMsg(t('passport.shareUnavailable') as string); }
  };

  const saveQr = async (share: PassportPublicShare) => {
    const url = passportPublicUrl(share);
    if (!url) { setErrorMsg(t('passport.linkUnavailable') as string); return; }
    let temporaryPath: string | undefined;
    try {
      const preparedContext = stateFor(bikeId)?.context;
      if (!isCurrent(preparedContext)) return;
      const png = await new Promise<string>((resolve, reject) => {
        if (!qrRef.current) { reject(new Error('QR unavailable')); return; }
        qrRef.current.toDataURL(resolve);
      });
      if (!isCurrent(preparedContext)) return;
      const authorized = await authorizeShare(bikeId, share);
      if (authorized.url !== url || !isCurrent(authorized.context)) return;
      if (Platform.OS === 'web') {
        const anchor = document.createElement('a');
        anchor.href = `data:image/png;base64,${png}`;
        anchor.download = 'rahal-passport-qr.png';
        anchor.click();
        return;
      }
      if (!await Sharing.isAvailableAsync()) throw new Error('Sharing unavailable');
      if (!isCurrent(authorized.context)) return;
      const path = `${FileSystem.cacheDirectory}rahal-passport-${share.publicShareId ?? 'share'}.png`;
      temporaryPath = path;
      await FileSystem.writeAsStringAsync(path, png, { encoding: FileSystem.EncodingType.Base64 });
      if (!isCurrent(authorized.context)) return;
      await Sharing.shareAsync(path, { mimeType: 'image/png', dialogTitle: t('passport.saveQr') as string });
    } catch { setErrorMsg(t('passport.qrSaveUnavailable') as string); }
    finally {
      if (temporaryPath) {
        try { await FileSystem.deleteAsync(temporaryPath, { idempotent: true }); }
        catch { setErrorMsg(t('passport.qrSaveUnavailable') as string); }
      }
    }
  };

  const applyProfileTemplate = (newProfile: PassportShareIssuedProfile) => {
    setProfile(newProfile);
    if (newProfile === PassportShareIssuedProfile.PASSPORT_FULL) {
      setSettings({
        maintenance: true,
        parts: true,
        expenses: true,
        documents: true,
        damageIncidents: true,
        health: true,
        ownershipHistory: true,
        photos: true,
      });
    } else if (newProfile === PassportShareIssuedProfile.PASSPORT_BASIC) {
      setSettings({
        maintenance: false,
        parts: false,
        expenses: false,
        documents: false,
        damageIncidents: false,
        health: false,
        ownershipHistory: false,
        photos: false,
      });
    }
  };

  const renderForm = () => {
    return (
      <View style={styles.formContainer}>
        <Text style={[styles.sectionHeading, { color: colors.foreground }]}>{t('passport.profileType')}</Text>
        <View style={styles.profileList}>
          {SHARE_PROFILES.map(p => (
            <Pressable
              key={p.value}
              onPress={() => applyProfileTemplate(p.value)}
              style={[
                styles.profileOption,
                { backgroundColor: colors.card, borderColor: profile === p.value ? colors.primary : colors.border }
              ]}
            >
              <View style={styles.profileOptionHeader}>
                <Feather name={profile === p.value ? 'check-circle' : 'circle'} size={18} color={profile === p.value ? colors.primary : colors.mutedForeground} />
                <Text style={[styles.profileLabel, { color: profile === p.value ? colors.primary : colors.foreground }]}>
                  {t(p.labelKey)}
                </Text>
              </View>
              <Text style={[styles.profileDesc, { color: colors.mutedForeground }]}>{t(p.descKey)}</Text>
            </Pressable>
          ))}
        </View>

        {profile !== PassportShareIssuedProfile.PRIVATE ? (
          <>
            <Text style={[styles.sectionHeading, { color: colors.foreground, marginTop: 16 }]}>{t('passport.settings')}</Text>
            <View style={[styles.settingsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {TOGGLE_SETTINGS.map((key, idx) => (
                <View key={key} style={[styles.settingRow, idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
                  <Text style={[styles.settingLabel, { color: colors.foreground }]}>
                    {t(`passport.setting.${key}` as any)}
                  </Text>
                  <Switch
                    value={!!settings[key]}
                    onValueChange={(val) => setSettings(s => ({ ...s, [key]: val }))}
                    trackColor={{ false: colors.border, true: colors.primary }}
                  />
                </View>
              ))}
            </View>
            
            {view === 'create' && (
              <>
                <Text style={[styles.sectionHeading, { color: colors.foreground, marginTop: 16 }]}>{t('passport.expiration')}</Text>
                <View style={[styles.settingsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.settingRow}>
                    <Text style={[styles.settingLabel, { color: colors.foreground }]}>{t('passport.days30')}</Text>
                    <Switch
                      value={expiresInDays === 30}
                      onValueChange={(val) => setExpiresInDays(val ? 30 : undefined)}
                      trackColor={{ false: colors.border, true: colors.primary }}
                    />
                  </View>
                </View>
              </>
            )}
          </>
        ) : (
          <Text style={[styles.errorText, { color: colors.mutedForeground, marginTop: 16 }]}>
            {t('passport.privateNotShareable')}
          </Text>
        )}

        {errorMsg && (
          <Text style={[styles.errorText, { color: colors.destructive, marginTop: 16 }]}>{errorMsg}</Text>
        )}

        <Pressable
          style={[
            styles.primaryBtn, 
            { backgroundColor: colors.primary, opacity: isSubmitting || profile === PassportShareIssuedProfile.PRIVATE ? 0.6 : 1 }
          ]}
          disabled={isSubmitting || (view === 'create' && profile === PassportShareIssuedProfile.PRIVATE)}
          onPress={view === 'create' ? handleCreate : handleUpdate}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color={colors.primaryForeground} />
          ) : (
            <Text style={[styles.primaryBtnText, { color: colors.primaryForeground }]}>
              {view === 'create' ? t('passport.createShare') : t('passport.updateShare')}
            </Text>
          )}
        </Pressable>
        
        {view === 'edit' && editingShareId && (
          <Pressable
            style={[styles.secondaryBtn, { borderColor: colors.destructive }]}
            disabled={isSubmitting}
            onPress={() => confirmRevoke(editingShareId)}
          >
            <Text style={[styles.secondaryBtnText, { color: colors.destructive }]}>{t('passport.revokeShare')}</Text>
          </Pressable>
        )}
      </View>
    );
  };

  const renderPassportLink = (share: PassportPublicShare) => {
    const url = share.canonicalUrl && passportPublicUrl({ ...share, permanentPublicId: state?.preview?.identity.publicId });
    if (!url) return <Text style={{ color: colors.destructive }}>{t('passport.linkUnavailable')}</Text>;
    return (
      <View style={styles.resultContainer}>
        <View style={[styles.statusBadge, { backgroundColor: colors.success + '20' }]}>
          <Text style={[styles.statusText, { color: colors.success }]}>{t('passport.active')}</Text>
        </View>
        <Text style={[styles.resultDesc, { color: colors.mutedForeground }]}>{t('passport.shareWarning')}</Text>
        <View style={[styles.linkBox, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
          <Text accessibilityLabel={url} style={[styles.linkText, { color: colors.foreground }]} selectable>
            {url}
          </Text>
        </View>
        <Pressable testID="passport-share-link" accessibilityRole="button"
          style={[styles.primaryBtn, { backgroundColor: colors.primary }]} onPress={() => void shareNative(share)}>
          <Feather name="share" size={16} color={colors.primaryForeground} />
          <Text style={[styles.primaryBtnText, { color: colors.primaryForeground, marginStart: 8 }]}>{t('passport.shareNow')}</Text>
        </Pressable>
        <View style={[styles.qrCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.qrBrand, { color: colors.primary }]}>{t('passport.qrBrand')}</Text>
          <View accessibilityLabel={t('passport.qrCode') as string} style={[styles.qrImage, { width: qrSize + 36, height: qrSize + 36 }]}>
            <QRCode value={url} size={qrSize} backgroundColor="#ffffff" color="#000000" getRef={(ref) => { qrRef.current = ref; }} />
          </View>
          <Text style={[styles.qrCaption, { color: colors.mutedForeground }]}>{t('passport.qrCaption')}</Text>
          <View style={styles.qrActions}>
            <Pressable testID="passport-copy-link" style={[styles.secondaryBtn, styles.inlineBtn, { borderColor: colors.border }]} onPress={() => void copyLink(share)}>
              <Feather name="copy" size={16} color={colors.foreground} />
              <Text style={[styles.secondaryBtnText, { color: colors.foreground }]}>{t('passport.copyLink')}</Text>
            </Pressable>
            <Pressable testID="passport-save-qr" style={[styles.secondaryBtn, styles.inlineBtn, { borderColor: colors.border }]} onPress={() => void saveQr(share)}>
              <Feather name="download" size={16} color={colors.foreground} />
              <Text style={[styles.secondaryBtnText, { color: colors.foreground }]}>{t('passport.saveQr')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  const renderNewShareResult = () => newShare && (
    <View>
      <Text style={[styles.resultTitle, { color: colors.foreground }]}>{t('passport.shareCreated')}</Text>
      {renderPassportLink(newShare)}
      <Pressable style={[styles.secondaryBtn, { borderColor: colors.border }]}
        onPress={() => { setNewShare(null); setView('list'); }}>
        <Text style={[styles.secondaryBtnText, { color: colors.foreground }]}>{t('passport.done')}</Text>
      </Pressable>
    </View>
  );

  const renderList = () => {
    return (
      <View style={styles.listContainer}>
         {primaryShare && !state?.stale && renderPassportLink(primaryShare as PassportPublicShare)}
         {activeShares.length === 0 && <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
           {t('passport.noShares')}
         </Text>}
         <Pressable
          style={[styles.createCard, { backgroundColor: colors.card, borderColor: colors.primary }]}
           testID="passport-create-share"
          onPress={() => {
            resetForm();
            setView('create');
          }}
        >
          <View style={[styles.createIcon, { backgroundColor: colors.primary }]}>
            <Feather name="plus" size={20} color={colors.primaryForeground} />
          </View>
           <Text style={[styles.createTitle, { color: colors.foreground }]}>{activeShares.length ? t('passport.newShare') : t('passport.createShare')}</Text>
        </Pressable>

        <Text style={[styles.sectionHeading, { color: colors.foreground, marginTop: 16 }]}>{t('passport.active')}</Text>
         {activeShares.length > 0 && (
          <View style={styles.sharesList}>
              {activeShares.map(share => (
              <View key={share.shareId} style={[styles.shareItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.shareItemHeader}>
                  <View style={styles.flex}>
                    <Text style={[styles.shareItemTitle, { color: colors.foreground }]}>
                      {t(SHARE_PROFILES.find(p => p.value === share.profile)?.labelKey || 'passport.basic')}
                    </Text>
                    {share.expiresAt && (
                      <Text style={[styles.shareItemMeta, { color: colors.mutedForeground }]}>
                        {t('passport.expires')}: {new Date(share.expiresAt).toLocaleDateString()}
                      </Text>
                    )}
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: colors.success + '20' }]}>
                    <Text style={[styles.statusText, { color: colors.success }]}>{t('passport.active')}</Text>
                  </View>
                </View>
                
                <View style={[styles.shareActions, { borderTopColor: colors.border }]}>
                   {share.canonicalUrl && passportPublicUrl(share as PassportPublicShare) && (
                    <Pressable
                      style={styles.actionBtn}
                      onPress={() => shareNative(share as PassportPublicShare)}
                    >
                      <Feather name="share-2" size={16} color={colors.primary} />
                      <Text style={[styles.actionBtnText, { color: colors.primary }]}>{t('passport.shareLink')}</Text>
                    </Pressable>
                  )}
                  <Pressable
                    style={styles.actionBtn}
                    onPress={() => {
                      resetForm();
                      setProfile(share.profile);
                      setSettings(share.settings as any || {});
                      setEditingShareId(share.shareId);
                      setView('edit');
                    }}
                  >
                    <Feather name="settings" size={16} color={colors.foreground} />
                    <Text style={[styles.actionBtnText, { color: colors.foreground }]}>{t('passport.updateShare')}</Text>
                  </Pressable>
                  <Pressable
                    style={styles.actionBtn}
                    onPress={() => confirmRevoke(share.shareId)}
                    disabled={isSubmitting}
                  >
                    <Feather name="trash-2" size={16} color={colors.destructive} />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        {inactiveShares.length > 0 && (
          <>
            <Text style={[styles.sectionHeading, { color: colors.foreground, marginTop: 24 }]}>{t('passport.history')}</Text>
            <View style={styles.sharesList}>
              {inactiveShares.map(share => (
                <View key={share.shareId} style={[styles.shareItem, { backgroundColor: colors.secondary, opacity: 0.7 }]}>
                  <View style={styles.shareItemHeader}>
                    <View style={styles.flex}>
                      <Text style={[styles.shareItemTitle, { color: colors.foreground }]}>
                        {t(SHARE_PROFILES.find(p => p.value === share.profile)?.labelKey || 'passport.basic')}
                      </Text>
                    </View>
                    <Text style={[styles.shareItemMeta, { color: colors.mutedForeground }]}>
                      {share.status === PassportShareMetadataStatus.REVOKED ? t('passport.revoked') : t('passport.expired')}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}
      </View>
    );
  };

  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => {
          if (view !== 'list' && !newShare) setView('list');
          else router.back();
        }}>
          <Ionicons name={view !== 'list' && !newShare ? (rtl ? 'arrow-forward' : 'arrow-back') : 'close'} size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          {view === 'create' ? t('passport.newShare') : view === 'edit' ? t('passport.updateShare') : t('passport.title')}
        </Text>
        <View style={{ width: 24 }} />
      </View>

       <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {errorMsg && view === 'list' && <Text style={[styles.errorText, { color: colors.destructive }]}>{errorMsg}</Text>}
          {(isLoading || refreshing) && !state ? <ActivityIndicator color={colors.primary} /> :
            !passportAvailable(state) ?
              <Pressable onPress={() => void refresh(bikeId).catch(() => setErrorMsg(t('passport.error') as string))}>
                <Text style={{ color: colors.destructive }}>{t('passport.error')} · {t('common.retry')}</Text>
              </Pressable> :
              visibleNewShare ? renderNewShareResult() : view === 'list' ? renderList() : renderForm()}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 0, gap: 0, flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 16 },
  headerTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 18 },
  scroll: { flex: 1, marginHorizontal: -20, paddingHorizontal: 20 },
  scrollContent: { paddingBottom: 40, paddingTop: 8, gap: 16 },
  
  // List
  listContainer: { gap: 16 },
  createCard: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', gap: 12 },
  createIcon: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  createTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  sectionHeading: { fontFamily: 'Inter_700Bold', fontSize: 16, marginTop: 8 },
  emptyText: { fontFamily: 'Inter_400Regular', fontSize: 14 },
  sharesList: { gap: 12 },
  shareItem: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  shareItemHeader: { flexDirection: 'row', padding: 16, alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  flex: { flex: 1, gap: 4 },
  shareItemTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  shareItemMeta: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusText: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  shareActions: { flexDirection: 'row', borderTopWidth: 1 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12 },
  actionBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  
  // Form
  formContainer: { gap: 16 },
  profileList: { gap: 12 },
  profileOption: { padding: 16, borderRadius: 16, borderWidth: 2, gap: 6 },
  profileOptionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  profileLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  profileDesc: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, marginStart: 26 },
  settingsCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  settingLabel: { fontFamily: 'Inter_500Medium', fontSize: 15 },
  errorText: { fontFamily: 'Inter_500Medium', fontSize: 13, textAlign: 'center' },
  primaryBtn: { height: 48, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 16 },
  primaryBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  secondaryBtn: { height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1, marginTop: 8 },
  secondaryBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  
  // Result
  resultContainer: { alignItems: 'center', gap: 12, paddingVertical: 32 },
  successIcon: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  resultTitle: { fontFamily: 'Inter_700Bold', fontSize: 20, textAlign: 'center' },
  resultDesc: { fontFamily: 'Inter_400Regular', fontSize: 14, textAlign: 'center', paddingHorizontal: 20 },
  linkBox: { width: '100%', padding: 16, borderRadius: 12, borderWidth: 1, marginTop: 16, marginBottom: 8 },
  linkText: { fontFamily: 'Inter_500Medium', fontSize: 13, textAlign: 'center' },
   qrCard: { width: '100%', borderRadius: 16, borderWidth: 1, padding: 18, alignItems: 'center', gap: 10 },
   qrBrand: { fontFamily: 'Inter_700Bold', fontSize: 12, letterSpacing: 2 },
   qrImage: { padding: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  qrCaption: { fontFamily: 'Inter_400Regular', fontSize: 12, textAlign: 'center' },
  qrActions: { flexDirection: 'row', width: '100%', gap: 8 },
  inlineBtn: { flex: 1, flexDirection: 'row', gap: 6, marginTop: 0, height: 44 },
});