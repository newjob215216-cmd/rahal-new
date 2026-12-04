import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/Screen';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import { useGarage } from '@/context/GarageContext';
import { useSale } from '@/context/SaleContext';
import { SALE_SECTION_KEYS, buildSaleMutation, emptySaleSections, guardDisplayedSaleCredential, isSaleConflict, statusAllowsEditing, statusAllowsContact, statusAllowsTransition, SaleSectionKey } from '@/lib/salePhase11';
import type { SaleListingStatus } from '@workspace/api-client-react';

const statusKey = (status: SaleListingStatus) => ({
  DRAFT: 'sale.draft',
  ACTIVE: 'sale.active',
  SOLD: 'sale.soldStatus',
  ARCHIVED: 'sale.archivedStatus',
}[status]);

export function SaleListingScreen({ createOnly = false }: { createOnly?: boolean }) {
  const { bikeId } = useLocalSearchParams<{ bikeId: string }>();
  const { motorcycles } = useGarage();
  const { stateFor, refresh, isLoading, isOffline, identityKey } = useSale();
  const { t, rtl } = useLocalization();
  const colors = useColors();
  const listing = stateFor(bikeId);
  const motorcycle = motorcycles.find(bike => bike.id === bikeId);

  const [resolvedRequestKey, setResolvedRequestKey] = useState<string | null>(null);
  const requestKey = `${identityKey}:${bikeId}`;
  useEffect(() => {
    let active = true;
    void refresh(bikeId).then(() => { if (active) setResolvedRequestKey(requestKey); }).catch(() => { if (active) setResolvedRequestKey(requestKey); });
    return () => { active = false; };
  }, [bikeId, refresh, requestKey]);

  if (resolvedRequestKey !== requestKey || (isLoading && listing === undefined)) {
    return <Screen><View style={styles.center}><ActivityIndicator color={colors.primary} /><Text style={[styles.body, { color: colors.mutedForeground }]}>{t('sale.loading')}</Text></View></Screen>;
  }
  if (createOnly) {
    const editorListing = listing ?? null;
    return <SaleEditor key={`${editorListing?.listingId ?? 'new'}:${editorListing?.revision ?? 0}`} bikeId={bikeId} existing={editorListing} />;
  }
  if (isLoading && listing === undefined) {
    return <Screen><View style={styles.center}><ActivityIndicator color={colors.primary} /><Text style={[styles.body, { color: colors.mutedForeground }]}>{t('sale.loading')}</Text></View></Screen>;
  }
  if (!listing) {
    return <Screen contentContainerStyle={styles.container}><Header title={t('sale.title')} rtl={rtl} onBack={() => router.back()} /><Text style={[styles.body, { color: colors.mutedForeground }]}>{t('sale.noListing')}</Text><Button title={t('sale.create')} onPress={() => router.push({ pathname: '/sale/[bikeId]/create', params: { bikeId } } as never)} disabled={isOffline} /></Screen>;
  }
  const status = listing.status;
  const canEdit = statusAllowsEditing(status);
  return (
    <Screen contentContainerStyle={styles.container}>
      <Header title={t('sale.title')} rtl={rtl} onBack={() => router.back()} />
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>{t('sale.subtitle')}</Text>
      <Notice text={t('sale.relationship')} />
      {isOffline && <Notice text={t('sale.offlineReadOnly')} />}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.rowBetween}><Text style={[styles.heading, { color: colors.foreground }]}>{motorcycle ? `${motorcycle.manufacturer} ${motorcycle.model}` : t('sale.preview')}</Text><Text style={[styles.badge, { color: colors.primary }]}>{t(statusKey(status) as any)}</Text></View>
        <Text style={[styles.meta, { color: colors.mutedForeground }]}>{t('sale.revision', { revision: listing.revision })}</Text>
        {listing.sellerDescription ? <Text style={[styles.body, { color: colors.foreground }]}>{listing.sellerDescription}</Text> : null}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('sale.preview')}</Text>
        <Text style={[styles.meta, { color: colors.mutedForeground }]}>{t('sale.previewHint')}</Text>
        <View style={styles.chips}>{SALE_SECTION_KEYS.filter(key => listing.sections?.[key]).map(key => <View key={key} style={[styles.chip, { backgroundColor: colors.secondary }]}><Text style={[styles.chipText, { color: colors.foreground }]}>{t(`passport.setting.${key}`)}</Text></View>)}</View>
        {status === 'SOLD' && <Notice text={t('sale.soldNotice')} />}
        {listing.contactEnabled && statusAllowsContact(status) && <Text style={[styles.meta, { color: colors.foreground }]}>{t('sale.contact')}: {t(`sale.method${listing.contactMethod === 'EMAIL' ? 'Email' : listing.contactMethod === 'PHONE' ? 'Phone' : 'Form'}` as any)}</Text>}
      </View>
      {canEdit && <Button title={t('sale.edit')} onPress={() => router.push({ pathname: '/sale/[bikeId]/create', params: { bikeId } } as never)} disabled={isOffline} />}
    </Screen>
  );
}

function SaleEditor({ bikeId, existing }: { bikeId: string; existing: any }) {
  const colors = useColors();
  const { t, rtl } = useLocalization();
  const { create, update, activate, archive, markSold, isOffline, identityKey } = useSale();
  const [description, setDescription] = useState(existing?.sellerDescription ?? '');
  const [displayName, setDisplayName] = useState(existing?.sellerDisplayName ?? '');
  const [showName, setShowName] = useState(existing?.showSellerName === true);
  const [contactEnabled, setContactEnabled] = useState(existing?.contactEnabled === true);
  const [contactConsent, setContactConsent] = useState(existing?.contactConsent === true);
  const [contactValue, setContactValue] = useState(existing?.contactValue ?? '');
  const [contactMethod, setContactMethod] = useState<'FORM' | 'EMAIL' | 'PHONE'>(existing?.contactMethod === 'EMAIL' || existing?.contactMethod === 'PHONE' ? existing.contactMethod : 'FORM');
  const [sections, setSections] = useState<Record<SaleSectionKey, boolean>>(() => {
    const base = emptySaleSections();
    for (const key of SALE_SECTION_KEYS) base[key] = existing?.sections?.[key] === true;
    return base;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdCredential, setCreatedCredential] = useState<string | null>(null);
  const [credentialIdentityKey, setCredentialIdentityKey] = useState<string | null>(null);
  useEffect(() => {
    setCreatedCredential(null);
    setCredentialIdentityKey(null);
  }, [bikeId, identityKey]);
  const visibleCredential = guardDisplayedSaleCredential(createdCredential, credentialIdentityKey, identityKey);
  const sold = existing?.status === 'SOLD';
  const editable = !existing?.listingId || statusAllowsEditing(existing.status);
  const hasContactError = contactEnabled && (!contactConsent || !contactValue.trim());

  const submit = async () => {
    if (!editable) return;
    if (hasContactError) { setError(t('sale.requiredContact')); return; }
    setBusy(true); setError(null);
    try {
      const input = buildSaleMutation({ operationId: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`, sellerDescription: description, sellerDisplayName: displayName, showSellerName: showName, contactEnabled: contactEnabled && !sold, contactConsent: contactConsent && !sold, contactValue, contactMethod, sections });
      if (existing?.listingId) {
        await update(bikeId, existing.listingId, input);
      } else {
        const result = await create(bikeId, input);
        if (result.credential) {
          setCreatedCredential(result.credential);
          setCredentialIdentityKey(identityKey);
          setBusy(false);
          return;
        }
      }
      router.replace({ pathname: '/sale/[bikeId]', params: { bikeId } } as never);
    } catch (value) {
      setError(isSaleConflict(value) ? t('sale.conflict') : t('sale.error'));
    } finally { setBusy(false); }
  };
  const transition = async (kind: 'activate' | 'archive' | 'sold') => {
    if (!existing?.listingId) return;
    setBusy(true); setError(null);
    try {
      if (kind === 'activate') await activate(bikeId, existing.listingId);
      if (kind === 'archive') await archive(bikeId, existing.listingId);
      if (kind === 'sold') await markSold(bikeId, existing.listingId);
      router.replace({ pathname: '/sale/[bikeId]', params: { bikeId } } as never);
    } catch (value) { setError(isSaleConflict(value) ? t('sale.conflict') : t('sale.error')); } finally { setBusy(false); }
  };
  return (
    <Screen contentContainerStyle={styles.container}>
      <Header title={existing ? t('sale.edit') : t('sale.create')} rtl={rtl} onBack={() => router.back()} />
      <Notice text={t('sale.relationship')} />
      {isOffline && <Notice text={t('sale.offline')} />}
      <Text style={[styles.label, { color: colors.foreground }]}>{t('sale.description')}</Text>
      <TextInput value={description} onChangeText={setDescription} multiline placeholder={t('sale.descriptionHint')} placeholderTextColor={colors.mutedForeground} style={[styles.input, styles.multiline, { color: colors.foreground, borderColor: colors.border }]} />
      <Text style={[styles.label, { color: colors.foreground }]}>{t('sale.displayName')}</Text>
      <TextInput value={displayName} onChangeText={setDisplayName} placeholder={t('sale.displayName')} placeholderTextColor={colors.mutedForeground} style={[styles.input, { color: colors.foreground, borderColor: colors.border }]} />
      <Toggle label={t('sale.showName')} value={showName} onChange={setShowName} colors={colors} />
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('sale.contact')}</Text>
      <Toggle label={t('sale.contactEnable')} value={contactEnabled && !sold} onChange={setContactEnabled} disabled={sold} colors={colors} />
      {contactEnabled && !sold && <>
        <TextInput value={contactValue} onChangeText={setContactValue} placeholder={t('sale.contactValue')} placeholderTextColor={colors.mutedForeground} style={[styles.input, { color: colors.foreground, borderColor: colors.border }]} />
        <Toggle label={t('sale.contactConsent')} value={contactConsent} onChange={setContactConsent} colors={colors} />
        <View style={styles.methodRow}>{(['FORM', 'EMAIL', 'PHONE'] as const).map(method => <Pressable key={method} onPress={() => setContactMethod(method)} style={[styles.method, { borderColor: contactMethod === method ? colors.primary : colors.border }]}><Text style={[styles.meta, { color: colors.foreground }]}>{t(`sale.method${method[0] + method.slice(1).toLowerCase()}` as any)}</Text></Pressable>)}</View>
      </>}
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('sale.sections')}</Text>
      <Text style={[styles.meta, { color: colors.mutedForeground }]}>{t('sale.sectionsHint')}</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>{SALE_SECTION_KEYS.map(key => <Toggle key={key} label={t(`passport.setting.${key}`)} value={sections[key]} onChange={value => setSections(current => ({ ...current, [key]: value }))} colors={colors} />)}</View>
      {error && <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text>}
      {visibleCredential && <View style={[styles.card, { backgroundColor: colors.secondary, borderColor: colors.border }]}><Text style={[styles.label, { color: colors.foreground }]}>{t('sale.credentialNotice')}</Text><Text selectable style={[styles.meta, { color: colors.foreground }]}>{visibleCredential}</Text><Button title={t('sale.back')} onPress={() => router.replace({ pathname: '/sale/[bikeId]', params: { bikeId } } as never)} /></View>}
      <Button title={busy ? t('sale.saving') : t('sale.save')} onPress={() => void submit()} disabled={busy || isOffline || sold || !editable} />
      {existing?.listingId && statusAllowsTransition(existing.status, 'ACTIVE') && <Button title={t('sale.activate')} onPress={() => void transition('activate')} disabled={busy || isOffline} />}
      {existing?.listingId && statusAllowsTransition(existing.status, 'SOLD') && <Button title={t('sale.sold')} onPress={() => void transition('sold')} disabled={busy || isOffline} />}
      {existing?.listingId && statusAllowsTransition(existing.status, 'ARCHIVED') && <Button title={t('sale.archive')} onPress={() => void transition('archive')} disabled={busy || isOffline} />}
    </Screen>
  );
}

function Header({ title, rtl, onBack }: { title: string; rtl: boolean; onBack: () => void }) {
  const colors = useColors();
  return <View style={styles.header}><Pressable onPress={onBack} hitSlop={12}><Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={24} color={colors.foreground} /></Pressable><Text style={[styles.heading, { color: colors.foreground }]}>{title}</Text><View style={{ width: 24 }} /></View>;
}
function Button({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  const colors = useColors();
  return <Pressable onPress={onPress} disabled={disabled} style={[styles.button, { backgroundColor: colors.primary, opacity: disabled ? 0.5 : 1 }]}><Text style={[styles.buttonText, { color: colors.primaryForeground }]}>{title}</Text></Pressable>;
}
function Notice({ text }: { text: string }) {
  const colors = useColors();
  return <View style={[styles.notice, { backgroundColor: colors.secondary }]}><Feather name="info" size={15} color={colors.primary} /><Text style={[styles.meta, { color: colors.foreground, flex: 1 }]}>{text}</Text></View>;
}
function Toggle({ label, value, onChange, disabled, colors }: { label: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean; colors: ReturnType<typeof useColors> }) {
  return <View style={styles.toggle}><Text style={[styles.meta, { color: colors.foreground, flex: 1 }]}>{label}</Text><Switch value={value} onValueChange={onChange} disabled={disabled} trackColor={{ false: colors.border, true: colors.primary }} /></View>;
}

const styles = StyleSheet.create({
  container: { gap: 14, paddingBottom: 36 }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }, center: { minHeight: 240, alignItems: 'center', justifyContent: 'center', gap: 12 }, heading: { fontFamily: 'Inter_700Bold', fontSize: 19 }, subtitle: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20 }, body: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20 }, meta: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 18 }, label: { fontFamily: 'Inter_600SemiBold', fontSize: 14 }, sectionTitle: { fontFamily: 'Inter_700Bold', fontSize: 16, marginTop: 4 }, card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 }, rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, badge: { fontFamily: 'Inter_700Bold', fontSize: 12 }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, chip: { borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6 }, chipText: { fontFamily: 'Inter_500Medium', fontSize: 12 }, input: { minHeight: 46, borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, fontFamily: 'Inter_400Regular', fontSize: 14 }, multiline: { minHeight: 100, paddingTop: 12, textAlignVertical: 'top' }, toggle: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 42 }, methodRow: { flexDirection: 'row', gap: 7 }, method: { borderWidth: 1, borderRadius: 9, padding: 8, flex: 1, alignItems: 'center' }, notice: { borderRadius: 10, padding: 11, flexDirection: 'row', alignItems: 'center', gap: 8 }, error: { fontFamily: 'Inter_500Medium', fontSize: 13 }, button: { minHeight: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }, buttonText: { fontFamily: 'Inter_700Bold', fontSize: 14 },
});