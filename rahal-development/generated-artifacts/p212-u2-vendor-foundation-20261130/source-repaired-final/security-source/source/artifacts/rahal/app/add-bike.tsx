import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, TextInput, View, Modal, Platform, KeyboardAvoidingView, FlatList, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { useGarage } from '@/context/GarageContext';
import { useColors } from '@/hooks/useColors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalization } from '@/localization';
import { createMotorcycleCatalogRequest, listCatalogManufacturers, listCatalogModels, listCatalogYears, resolveCatalogConfiguration } from '@workspace/api-client-react';
import { candidateLabel, configurationMatchesSelection, isCurrentGeneration, parseMileage, resetSelection, selectionTuple } from '@/lib/catalogFlow';
import { isGarageCapacityExceeded } from '@/lib/garageCapacity';
import { MotorcycleColorPicker } from '@/components/garage/MotorcycleColorPicker';
import { useCapabilityRouter } from '@/hooks/useCapabilities';

type Configuration = { id: string; manufacturer: string; model: string; modelYear: number; engineSize: string; variant: string; market: string; language: string; distinguishingDetails?: string; manufacturerMetadata?: { countryCode: string; countryName: string; flag: string } | null };
type Resolution = { status: 'UNIQUE' | 'AMBIGUOUS'; configuration?: Configuration | null; candidates: Configuration[] };
type Selection = { manufacturer: string; year: string; model: string };
type Stage = 'manufacturers' | 'years' | 'models' | 'resolve';
type InitialService = { date?: string; mileage?: string; work?: string; notes?: string };

export default function AddBikeScreen() {
  const router = useCapabilityRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addMotorcycle, isGuestMode, isSessionReady } = useGarage();
  const { t, rtl } = useLocalization();

  const [manufacturers, setManufacturers] = useState<string[]>([]);
  const [years, setYears] = useState<string[]>([]);
  const [models, setModels] = useState<string[]>([]);

  const [manufacturer, setManufacturer] = useState('');
  const [year, setYear] = useState('');
  const [model, setModel] = useState('');

  const [candidates, setCandidates] = useState<Configuration[]>([]);
  const [configuration, setConfiguration] = useState<Configuration | null>(null);

  const [stage, setStage] = useState<Stage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorStage, setErrorStage] = useState<Stage | null>(null);

  const generation = useRef(0);

  const [mileage, setMileage] = useState('');
  const [nickname, setNickname] = useState('');
  const [color, setColor] = useState('');
  const [vin, setVin] = useState('');
  const [plateNumber, setPlateNumber] = useState('');

  const [service, setService] = useState<InitialService>({});
  const [imageUri, setImageUri] = useState<string>();
  const [imageName, setImageName] = useState<string>();
  const [imageMimeType, setImageMimeType] = useState<'image/jpeg' | 'image/png' | 'image/webp'>();
  const [imageSize, setImageSize] = useState<number>();
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [capacityExceeded, setCapacityExceeded] = useState(false);
  const [requestVisible, setRequestVisible] = useState(false);
  const [requestManufacturer, setRequestManufacturer] = useState('');
  const [requestModel, setRequestModel] = useState('');
  const [requestYear, setRequestYear] = useState('');
  const [requestNotes, setRequestNotes] = useState('');
  const [requesting, setRequesting] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState<string | null>(null);

  const [pickerState, setPickerState] = useState<{ visible: boolean; type: 'manufacturer' | 'year' | 'model' | null }>({ visible: false, type: null });

  const selection = { manufacturer, year, model };

  const load = async <T,>(which: Stage, request: () => Promise<T>, apply: (value: T) => void) => {
    const requestGeneration = ++generation.current;
    setStage(which);
    setError(null);
    setErrorStage(null);
    try {
      const value = await request();
      if (isCurrentGeneration(requestGeneration, generation.current)) apply(value);
    } catch {
      if (isCurrentGeneration(requestGeneration, generation.current)) {
        setError(t('catalog.unavailable'));
        setErrorStage(which);
      }
    } finally {
      if (isCurrentGeneration(requestGeneration, generation.current)) setStage(null);
    }
  };

  const loadManufacturers = () => void load('manufacturers', () => listCatalogManufacturers(), setManufacturers);
  useEffect(loadManufacturers, []);

  const pickManufacturer = (value: string) => {
    const next = resetSelection(selection, 'manufacturer');
    setManufacturer(value);
    setYear(next.year);
    setModel(next.model);
    setYears([]);
    setModels([]);
    setCandidates([]);
    setConfiguration(null);
    void load('years', () => listCatalogYears({ manufacturer: value }), (items) => setYears(items.map(String)));
  };

  const pickYear = (value: string) => {
    const next = resetSelection({ ...selection, year: value }, 'year');
    setYear(value);
    setModel(next.model);
    setModels([]);
    setCandidates([]);
    setConfiguration(null);
    void load('models', () => listCatalogModels({ manufacturer, modelYear: Number(value) }), setModels);
  };

  const resolve = (value: string) => {
    const next = { manufacturer, year, model: value };
    setModel(value);
    setCandidates([]);
    setConfiguration(null);
    const requestGeneration = ++generation.current;
    setStage('resolve');
    setError(null);
    void (resolveCatalogConfiguration({
      manufacturer,
      model: value,
      modelYear: Number(year),
    }) as Promise<Resolution>).then((result) => {
      if (!isCurrentGeneration(requestGeneration, generation.current)) return;
      const matches = result.candidates.filter((item) => configurationMatchesSelection(item, next));
      setCandidates(matches);
      if (result.status === 'UNIQUE' && result.configuration && configurationMatchesSelection(result.configuration, next)) {
        setConfiguration(result.configuration);
      }
      if (!matches.length) setError(t('catalog.noOptions'));
    }).catch(() => {
      if (isCurrentGeneration(requestGeneration, generation.current)) {
        setError(t('catalog.unavailable'));
        setErrorStage('resolve');
      }
    }).finally(() => {
      if (isCurrentGeneration(requestGeneration, generation.current)) setStage(null);
    });
  };

  const pickImage = async () => {
    if (isGuestMode) { promptForRealAccount(); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.85 });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const ext = asset.fileName?.split('.').pop()?.toLowerCase() ?? asset.uri.split('.').pop()?.toLowerCase();
      const supportedMime = asset.mimeType === 'image/png' || asset.mimeType === 'image/webp' || asset.mimeType === 'image/jpeg'
        ? asset.mimeType
        : asset.mimeType ? null
        : ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : null;
      if (!supportedMime) {
        setSaveFeedback(t('garage.photo.invalidFormat'));
        return;
      }
      setImageUri(asset.uri);
      setImageName(asset.fileName ?? `motorcycle-photo.${supportedMime.split('/')[1]}`);
      setImageMimeType(supportedMime);
      setImageSize(asset.fileSize);
    }
  };

  const promptForRealAccount = () => {
    const message = t('catalog.loginRequired');
    const openLogin = () => router.push({ pathname: '/auth', params: { entry: 'guest' } });
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(message)) openLogin();
      return;
    }
    Alert.alert(
      t('catalog.accountRequired'),
      message,
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('catalog.login'), onPress: openLogin },
      ],
    );
  };

  const saveBike = async () => {
    if (saving) return;
    setSaveFeedback(null);
    setCapacityExceeded(false);
    if (!isGuestMode && !isSessionReady) {
      setSaveFeedback('Your secure session is still attaching. Try again in a moment.');
      return;
    }
    const parsedMileage = parseMileage(mileage);
    if (!configuration || selectionTuple(selection) !== selectionTuple({ manufacturer: configuration.manufacturer, year: String(configuration.modelYear), model: configuration.model })) {
      setSaveFeedback(t('catalog.identityHelp'));
      return;
    }
    if (!mileage.trim() || parsedMileage === null) {
      setSaveFeedback(t('catalog.mileageRequired'));
      return;
    }
    setSaving(true);
    try {
      await addMotorcycle({
        configurationId: configuration.id,
        manufacturer: configuration.manufacturer,
        model: configuration.model,
        year: String(configuration.modelYear),
        variant: configuration.variant,
        market: configuration.market,
        engineSize: configuration.engineSize,
        language: configuration.language,
        mileage: parsedMileage,
        nickname: nickname.trim() || configuration.model,
        imageUri,
         imageName,
         imageMimeType,
         imageSize,
        color: color.trim() || undefined,
        vin: vin.trim() || undefined,
        plateNumber: plateNumber.trim() || undefined,
        initialService: service
      });
      router.back();
      Alert.alert(t('catalog.added'), isGuestMode ? 'دراجتك متاحة خلال هذه الجلسة فقط.' : t('catalog.addedBody'));
    } catch (saveError: unknown) {
      if (isGarageCapacityExceeded(saveError)) {
        setCapacityExceeded(true);
        setSaveFeedback(t('garage.capacityReached'));
      } else {
        setSaveFeedback(saveError instanceof Error ? saveError.message : t('catalog.unavailable'));
      }
    } finally {
      setSaving(false);
    }
  };

  const openMissingBikeRequest = () => {
    setRequestManufacturer(manufacturer);
    setRequestModel(model);
    setRequestYear(year);
    setRequestNotes('');
    setRequestFeedback(null);
    setRequestVisible(true);
  };

  const submitMissingBikeRequest = async () => {
    if (isGuestMode) { promptForRealAccount(); return; }
    const parsedYear = Number(requestYear);
    if (!requestManufacturer.trim() || !requestModel.trim() || !Number.isInteger(parsedYear)) {
      setRequestFeedback(t('catalog.requestRequired'));
      return;
    }
    setRequesting(true);
    setRequestFeedback(null);
    try {
      await createMotorcycleCatalogRequest({
        requestId: `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
        manufacturer: requestManufacturer.trim(),
        model: requestModel.trim(),
        modelYear: parsedYear,
        notes: requestNotes.trim() || undefined,
      });
      setRequestVisible(false);
      Alert.alert(t('catalog.requestSent'), t('catalog.requestSentBody'));
    } catch (requestError: any) {
      setRequestFeedback(requestError?.message || t('catalog.unavailable'));
    } finally {
      setRequesting(false);
    }
  };

  const inputStyle = { backgroundColor: colors.input, borderColor: colors.border };

  let pickerItems: string[] = [];
  let pickerTitle = '';
  let pickerSelected = '';
  let pickerOnSelect = (val: string) => {};

  if (pickerState.type === 'manufacturer') {
    pickerItems = manufacturers;
    pickerTitle = t('catalog.manufacturer');
    pickerSelected = manufacturer;
    pickerOnSelect = pickManufacturer;
  } else if (pickerState.type === 'year') {
    pickerItems = years;
    pickerTitle = t('catalog.year');
    pickerSelected = year;
    pickerOnSelect = pickYear;
  } else if (pickerState.type === 'model') {
    pickerItems = models;
    pickerTitle = t('catalog.model');
    pickerSelected = model;
    pickerOnSelect = resolve;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top, direction: rtl ? 'rtl' : 'ltr' }]}>
      <View style={styles.header}>
        <Pressable testID="close-add-bike" accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => router.back()} hitSlop={12}>
          <Feather name="x" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>{t('addBike.title')}</Text>
        <View style={{ width: 22 }} />
      </View>

      <KeyboardAwareScrollViewCompat contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + 30 }]} bottomOffset={24}>
        <View style={styles.titleSection}>
          <Text style={[styles.kicker, { color: colors.primary }]}>{t('addBike.kicker')}</Text>
          <Text style={[styles.title, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{t('addBike.heading')}</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{t('addBike.subtitle')}</Text>
        </View>

        {isGuestMode ? (
          <Pressable
            testID="guest-login-guidance"
            accessibilityRole="button"
            onPress={promptForRealAccount}
            style={[styles.card, { backgroundColor: colors.card, borderColor: colors.primary }]}
          >
            <Text style={{ color: colors.foreground, fontWeight: '700', textAlign: rtl ? 'right' : 'left' }}>
              {'دراجتك مؤقتة لهذه الجلسة فقط'}
            </Text>
            <Text style={{ color: colors.primary, fontWeight: '700', marginTop: 8, textAlign: rtl ? 'right' : 'left' }}>
              {t('catalog.login')}
            </Text>
          </Pressable>
        ) : null}

        {stage && <Text testID={`catalog-loading-${stage}`} style={[styles.error, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{t('catalog.loading')}</Text>}
        {error && (
          <View>
            <Text testID="catalog-error" accessibilityRole="alert" style={[styles.error, { color: colors.destructive, textAlign: rtl ? 'right' : 'left' }]}>{error}</Text>
            <Pressable testID="catalog-retry" accessibilityRole="button" accessibilityLabel={t('catalog.retry')} onPress={() => errorStage === 'manufacturers' ? loadManufacturers() : errorStage === 'years' ? pickManufacturer(manufacturer) : errorStage === 'models' ? pickYear(year) : resolve(model)}>
              <Text style={{ color: colors.primary, fontWeight: '700', textAlign: rtl ? 'right' : 'left' }}>{t('catalog.retry')}</Text>
            </Pressable>
          </View>
        )}

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <PickerField
            testID="manufacturer-picker"
            label={t('catalog.manufacturer')}
            value={manufacturer}
            placeholder={t('catalog.searchManufacturers')}
            onPress={() => setPickerState({ visible: true, type: 'manufacturer' })}
            style={inputStyle}
          />
          <PickerField
            testID="year-picker"
            label={t('catalog.year')}
            value={year}
            placeholder="—"
            onPress={() => setPickerState({ visible: true, type: 'year' })}
            disabled={!manufacturer || years.length === 0}
            style={inputStyle}
          />
          <PickerField
            testID="model-picker"
            label={t('catalog.model')}
            value={model}
            placeholder={t('catalog.searchModels')}
            onPress={() => setPickerState({ visible: true, type: 'model' })}
            disabled={!year || models.length === 0}
            style={inputStyle}
          />

          {candidates.length > 1 && (
            <View testID="version-choice" style={{ marginTop: 12 }}>
              <Text style={[styles.label, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left', marginBottom: 8 }]}>{t('catalog.versionQuestion')}</Text>
              <View style={styles.options}>
                {candidates.map((candidate) => (
                  <Pressable
                    key={candidate.id}
                    testID={`version-${candidate.id}`}
                    onPress={() => setConfiguration(candidate)}
                    style={[styles.option, { borderColor: colors.border, backgroundColor: candidate.id === configuration?.id ? colors.accent : colors.input }]}
                  >
                    <Text style={{ color: colors.foreground }}>{candidateLabel(candidate)}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {configuration && (
            <View testID="configuration-confirmation" style={[styles.confirm, { borderColor: colors.border, backgroundColor: colors.background }]}>
              <Text style={{ color: colors.foreground, fontWeight: '700' }}>{configuration.manufacturer} {configuration.model} · {configuration.modelYear}</Text>
            </View>
          )}

          <Pressable
            testID="request-missing-bike"
            accessibilityRole="button"
            onPress={openMissingBikeRequest}
            style={[styles.requestButton, { borderColor: colors.border }]}
          >
            <Feather name="plus-circle" size={18} color={colors.primary} />
            <Text style={{ color: colors.primary, fontWeight: '700', textAlign: rtl ? 'right' : 'left' }}>{t('catalog.requestBike')}</Text>
          </Pressable>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Pressable testID="bike-photo" accessibilityRole="button" accessibilityLabel={t('catalog.photo')} onPress={() => void pickImage()} style={[styles.photoPicker, { backgroundColor: colors.input, borderColor: colors.border }]}>
            {imageUri ? <Image source={{ uri: imageUri }} style={styles.photo} /> : (
              <View style={styles.photoPlaceholder}>
                <Feather name="camera" size={24} color={colors.mutedForeground} />
                <Text style={{ color: colors.foreground, marginTop: 8 }}>{t('catalog.photoShort')}</Text>
              </View>
            )}
          </Pressable>
          <InputField label={t('catalog.mileage')} placeholder={t('catalog.mileagePlaceholder')} value={mileage} onChangeText={setMileage} style={inputStyle} keyboardType="numeric" />
          <InputField label={t('catalog.nickname')} placeholder={t('catalog.nicknamePlaceholder')} value={nickname} onChangeText={setNickname} style={inputStyle} />

          <MotorcycleColorPicker testID="color-picker" label={t('catalog.color')} value={color} onChange={setColor} />

          <InputField label={t('catalog.vin')} helperText={t('catalog.vinHelp')} placeholder={t('catalog.optional')} value={vin} onChangeText={setVin} style={inputStyle} />
          <InputField label={t('catalog.plateNumber')} placeholder={t('catalog.optional')} value={plateNumber} onChangeText={setPlateNumber} style={inputStyle} />
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{t('catalog.initialService')}</Text>
          <InputField label={t('catalog.serviceDate')} placeholder={t('catalog.datePlaceholder')} value={service.date ?? ''} onChangeText={(value: string) => setService((current) => ({ ...current, date: value }))} style={inputStyle} />
          <InputField label={t('catalog.serviceMileage')} placeholder={t('catalog.optional')} value={service.mileage ?? ''} onChangeText={(value: string) => setService((current) => ({ ...current, mileage: value }))} style={inputStyle} keyboardType="numeric" />
          <InputField label={t('catalog.serviceWork')} placeholder={t('catalog.optional')} value={service.work ?? ''} onChangeText={(value: string) => setService((current) => ({ ...current, work: value }))} style={inputStyle} />
          <InputField label={t('catalog.serviceNotes')} placeholder={t('catalog.optional')} value={service.notes ?? ''} onChangeText={(value: string) => setService((current) => ({ ...current, notes: value }))} style={inputStyle} />
        </View>

        {saveFeedback && <Text testID="save-bike-feedback" accessibilityRole="alert" style={[styles.error, { color: colors.destructive, textAlign: rtl ? 'right' : 'left' }]}>{saveFeedback}</Text>}
        {capacityExceeded && (
          <Pressable
            testID="garage-capacity-action"
            accessibilityRole="button"
            accessibilityLabel={t('garage.viewCapacity')}
            onPress={() => router.push('/monetization' as never)}
            style={[styles.requestButton, { borderColor: colors.border }]}
          >
            <Text style={{ color: colors.primary, fontWeight: '700', textAlign: rtl ? 'right' : 'left' }}>{t('garage.viewCapacity')}</Text>
          </Pressable>
        )}

        <Pressable
          testID="save-bike"
          accessibilityRole="button"
          accessibilityState={{ disabled: !configuration || saving }}
          accessibilityLabel={saving ? t('catalog.registering') : t('catalog.register')}
          onPress={saveBike}
          disabled={!configuration || saving}
          style={[styles.button, { backgroundColor: colors.primary, shadowColor: colors.foreground }, (!configuration || saving) && styles.disabled]}
        >
          {saving ? (
            <ActivityIndicator color={colors.primaryForeground} />
          ) : (
            <Text style={{ color: colors.primaryForeground, fontWeight: '700', fontSize: 16 }}>{t('catalog.register')}</Text>
          )}
        </Pressable>
      </KeyboardAwareScrollViewCompat>

      <SearchablePicker
        visible={pickerState.visible}
        onClose={() => setPickerState({ visible: false, type: null })}
        onSelect={pickerOnSelect}
        items={pickerItems}
        selectedValue={pickerSelected}
        title={pickerTitle}
        searchPlaceholder={t('catalog.search')}
      />

      <Modal visible={requestVisible} animationType="slide" transparent onRequestClose={() => setRequestVisible(false)}>
        <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.kav}>
            <View style={[styles.requestSheet, { backgroundColor: colors.background, paddingBottom: Math.max(insets.bottom, 24) }]}>
              <View style={styles.sheetHeader}>
                <Text style={[styles.sheetTitle, { color: colors.foreground }]}>{t('catalog.requestBike')}</Text>
                <Pressable testID="close-bike-request" onPress={() => setRequestVisible(false)} hitSlop={12}>
                  <Feather name="x" size={24} color={colors.foreground} />
                </Pressable>
              </View>
              <View style={styles.requestForm}>
                <Text style={[styles.helperText, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{t('catalog.requestHelp')}</Text>
                <InputField label={t('catalog.manufacturer')} placeholder={t('catalog.manufacturer')} value={requestManufacturer} onChangeText={setRequestManufacturer} style={inputStyle} />
                <InputField label={t('catalog.model')} placeholder={t('catalog.model')} value={requestModel} onChangeText={setRequestModel} style={inputStyle} />
                <InputField label={t('catalog.year')} placeholder="2024" value={requestYear} onChangeText={setRequestYear} style={inputStyle} keyboardType="number-pad" />
                <InputField label={t('catalog.requestNotes')} placeholder={t('catalog.optional')} value={requestNotes} onChangeText={setRequestNotes} style={inputStyle} />
                {requestFeedback && <Text accessibilityRole="alert" style={[styles.error, { color: colors.destructive, textAlign: rtl ? 'right' : 'left' }]}>{requestFeedback}</Text>}
                <Pressable
                  testID="submit-bike-request"
                  accessibilityRole="button"
                  accessibilityState={{ disabled: requesting }}
                  disabled={requesting}
                  onPress={submitMissingBikeRequest}
                  style={[styles.button, { backgroundColor: colors.primary }, requesting && styles.disabled]}
                >
                  {requesting ? <ActivityIndicator color={colors.primaryForeground} /> : <Text style={{ color: colors.primaryForeground, fontWeight: '700' }}>{t('catalog.sendRequest')}</Text>}
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

function PickerField({ label, value, placeholder, onPress, disabled, style, icon = "chevron-down", testID }: any) {
  const colors = useColors();
  const { rtl } = useLocalization();
  return (
    <View style={styles.choice}>
      <Text style={[styles.label, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{label}</Text>
      <Pressable
        testID={testID}
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        style={[styles.inputContainer, style, { opacity: disabled ? 0.5 : 1, flexDirection: rtl ? 'row-reverse' : 'row' }]}
      >
        <Text style={{ flex: 1, color: value ? colors.foreground : colors.mutedForeground, fontSize: 14, textAlign: rtl ? 'right' : 'left' }}>
          {value || placeholder}
        </Text>
        <Feather name={icon} size={18} color={colors.mutedForeground} style={{ marginHorizontal: 12 }} />
      </Pressable>
    </View>
  );
}

function InputField({ label, helperText, placeholder, value, onChangeText, style, keyboardType }: any) {
  const colors = useColors();
  const { rtl } = useLocalization();
  return (
    <View style={styles.choice}>
      <Text style={[styles.label, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{label}</Text>
      {helperText && <Text style={[styles.helperText, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{helperText}</Text>}
      <View style={[styles.inputContainer, style, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <TextInput
          style={[styles.flexInput, { textAlign: rtl ? 'right' : 'left', color: colors.foreground }]}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
        />
      </View>
    </View>
  );
}

function SearchablePicker({
  visible, onClose, onSelect, items, selectedValue, title, searchPlaceholder
}: {
  visible: boolean; onClose: () => void; onSelect: (val: string) => void;
  items: string[]; selectedValue?: string; title: string; searchPlaceholder?: string;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, rtl } = useLocalization();
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (visible) setSearch('');
  }, [visible]);

  const filtered = useMemo(() => items.filter(i => i.toLowerCase().includes(search.toLowerCase())), [items, search]);

  return (
    <Modal visible={visible} animationType="fade" transparent={true} onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.kav}>
          <View style={[styles.sheet, { backgroundColor: colors.background, paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.foreground }]}>{title}</Text>
              <Pressable
                testID="close-picker"
                onPress={onClose}
                style={styles.closeBtn}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
              >
                <Feather name="x" size={24} color={colors.foreground} />
              </Pressable>
            </View>
            <View style={[styles.searchContainer, { backgroundColor: colors.input, borderColor: colors.border, flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <Feather name="search" size={18} color={colors.mutedForeground} />
              <TextInput
                testID="picker-search"
                style={[styles.searchInput, { color: colors.foreground, textAlign: rtl ? 'right' : 'left', marginStart: 8 }]}
                placeholder={searchPlaceholder}
                placeholderTextColor={colors.mutedForeground}
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
              />
            </View>
            <FlatList
              data={filtered}
              keyExtractor={item => item}
              keyboardShouldPersistTaps="handled"
              renderItem={({item}) => (
                <Pressable
                  testID={`picker-item-${item}`}
                  accessibilityRole="button"
                  accessibilityLabel={item}
                  style={[styles.pickerItem, { borderBottomColor: colors.border, flexDirection: rtl ? 'row-reverse' : 'row' }]}
                  onPress={() => { onSelect(item); onClose(); setSearch(''); }}
                >
                  <Text style={[styles.pickerItemText, { color: item === selectedValue ? colors.primary : colors.foreground, fontWeight: item === selectedValue ? '700' : '400', textAlign: rtl ? 'right' : 'left' }]}>
                    {item}
                  </Text>
                  {item === selectedValue && <Feather name="check" size={20} color={colors.primary} />}
                </Pressable>
              )}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <Text style={{ color: colors.mutedForeground }}>{t('catalog.noResults')}</Text>
                </View>
              }
            />
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { height: 58, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontWeight: '600', fontSize: 16 },
  form: { paddingHorizontal: 20, gap: 20 },
  titleSection: { marginBottom: 4 },
  kicker: { fontWeight: '700', fontSize: 11, letterSpacing: 1.8, marginBottom: 4 },
  title: { fontWeight: '700', fontSize: 28, marginBottom: 8 },
  subtitle: { fontSize: 14, lineHeight: 21 },
  error: { fontSize: 13, lineHeight: 19 },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  choice: { gap: 8 },
  label: { fontWeight: '600', fontSize: 12 },
  helperText: { fontSize: 12, lineHeight: 17 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 11 },
  confirm: { borderWidth: 1, borderRadius: 14, padding: 15, marginTop: 8 },
  requestButton: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  photoPicker: { height: 120, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  photo: { width: '100%', height: '100%' },
  inputContainer: { minHeight: 50, borderWidth: 1, borderRadius: 12, alignItems: 'center', overflow: 'hidden' },
  flexInput: { flex: 1, height: '100%', paddingHorizontal: 14, fontSize: 14 },
  button: { minHeight: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 12, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 3, elevation: 2 },
  disabled: { opacity: 0.5 },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  kav: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%', minHeight: '50%' },
  requestSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  requestForm: { paddingHorizontal: 20, gap: 14 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: 'transparent' },
  sheetTitle: { fontSize: 18, fontWeight: '700' },
  closeBtn: { padding: 4 },
  searchContainer: { alignItems: 'center', marginHorizontal: 20, marginBottom: 10, paddingHorizontal: 12, height: 44, borderRadius: 10, borderWidth: 1 },
  searchInput: { flex: 1, fontSize: 16 },
  pickerItem: { alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: StyleSheet.hairlineWidth },
  pickerItemText: { fontSize: 16 },
  empty: { padding: 40, alignItems: 'center' }
});
